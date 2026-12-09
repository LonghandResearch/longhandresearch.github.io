// Bundle the fourteen Outlook 2027 model files into one download.
//
// The model scripts keep writing their own files under outlook-2027/data/models/, because later
// models record the SHA-256 of earlier ones. This script copies each file unchanged into
// outlook-2027/data/outlook-2027-models.json, with the file's SHA-256, so a reader downloads one
// file and the page loads one file. Rerun it after any model file changes:
//
//   node scripts/outlook-2027-bundle-models.mjs          write the bundle
//   node scripts/outlook-2027-bundle-models.mjs --check  fail if the bundle is out of date
import fs from 'node:fs';
import crypto from 'node:crypto';

const DIR = 'outlook-2027/data/models/';
const OUT = 'outlook-2027/data/outlook-2027-models.json';
const MODELS = [
  ['scenarios', 'Scenarios and calls: the bad case, the twelve month translation test, the replays and the prediction log'],
  ['garch-ranges', 'Volatility ranges: GARCH and past year variance, tested at one day, a month and a year'],
  ['cape-regression', 'CAPE regression: valuation against forward real returns, with the out of sample test by era'],
  ['sp-bootstrap', 'S&P 500 bootstrap: the twelve month distribution and its forecast test'],
  ['recession-probit', 'Recession probit: yield curve model, check against the New York Fed and the test from 1985'],
  ['var-transmission', 'Wall Street to Jakarta: transmission model, responses and the out of sample test'],
  ['idx-history', 'Jakarta indices in history: IHSG years since 1988, the large caps since 2017, the sectors and the momentum test'],
  ['us-industries', 'US industries: the Kenneth French twelve industries year by year, whether one year’s order carries into the next, and the industry momentum test since 1927'],
  ['growth-market', 'Growth and the IHSG: real GDP growth since 1961 and the same year test against the IHSG'],
  ['indonesia-policy', 'Budget, BI and the rupiah: budget assumptions against the record, BI-Rate decisions, the rupiah and inflation'],
  ['oil-forecast-test', 'Oil forecast test: EIA vintages against no change'],
  ['commodities', 'Commodities: six World Bank price series, the INSG and ICSG balances and the World Gold Council figures'],
  ['stance', 'Stance: the base rate of up years for each market against a coin flip, scored out of sample'],
  ['commodity-forecast', 'Commodity forecasts: four methods against no change since 1985, the band check and the ranges for 2027 and 2028'],
];

const onDisk = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
const listed = MODELS.map(([k]) => k).sort();
if (JSON.stringify(onDisk) !== JSON.stringify(listed)) {
  console.error('Model files on disk and in this script differ:', onDisk, listed);
  process.exit(1);
}

const models = {};
for (const [key, about] of MODELS) {
  const raw = fs.readFileSync(DIR + key + '.json');
  models[key] = { about, file: DIR + key + '.json', sha256: crypto.createHash('sha256').update(raw).digest('hex'), content: JSON.parse(raw) };
}
const bundle = {
  what: 'Every model file behind Longhand Outlook 2027, in one file. Each entry holds the model file unchanged under content, with the SHA-256 of the original file.',
  rebuild: 'node scripts/outlook-2027-bundle-models.mjs',
  models,
};
const text = JSON.stringify(bundle) + '\n';

if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== text) { console.error('Bundle is out of date. Run node scripts/outlook-2027-bundle-models.mjs'); process.exit(1); }
  console.log('Bundle matches the', MODELS.length, 'model files.');
} else {
  fs.writeFileSync(OUT, text);
  console.log('Wrote', OUT, (text.length / 1024).toFixed(0) + ' KB,', MODELS.length, 'models.');
}
