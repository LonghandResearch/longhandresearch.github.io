// Freezes Indonesia's GDP growth for Outlook 2027 from the owner's Longhand Office data folder into
// outlook-2027/data/indonesia-gdp-2026-12-08.json.
//
// Two series, both checked against BPS before they are written:
// - Annual real GDP growth, 1961 to 2025: World Bank World Development Indicators, NY.GDP.MKTP.KD.ZG,
//   as Longhand Office collected it on 7 December 2026 (.pages-data/macro-context.json, wdi-IDN-gdp).
//   The World Bank takes Indonesia's national accounts from BPS.
// - Quarterly growth on a year earlier, 2026 Q1 to Q3: BPS releases (sources/macro-indonesia-reviewed.json).
// The BPS figures below were read on bps.go.id in the built-in browser on 8 December 2026. The run stops if
// any World Bank or Longhand Office figure differs from BPS by more than rounding to two decimals.
//
// Run from the repository root: node scripts/outlook-2027-freeze-gdp.mjs "<Longhand Office folder>"
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const office = process.argv[2];
if (!office) throw new Error('Give the Longhand Office folder');
const read = (p) => readFileSync(join(office, p), 'utf8');
// Hash with line endings normalised, so the Windows copy and a Git checkout agree
const sha = (text) => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');

const BPS = {
  annual: [
    { year: 2022, value: 5.31, released: '2023-02-06', title: 'Ekonomi Indonesia Tahun 2022 Tumbuh 5,31 Persen', url: 'https://www.bps.go.id/id/pressrelease?keyword=Ekonomi%20Indonesia%20Tahun&year=2023' },
    { year: 2024, value: 5.03, released: '2025-02-05', title: 'Ekonomi Indonesia Tahun 2024 Tumbuh 5,03 Persen (C-to-C)', url: 'https://www.bps.go.id/id/pressrelease?keyword=Ekonomi%20Indonesia%20Tahun&year=2025' },
    { year: 2025, value: 5.11, released: '2026-02-05', title: 'Ekonomi Indonesia Tahun 2025 Tumbuh 5,11 Persen', url: 'https://www.bps.go.id/id/pressrelease/2026/02/05/169697/ekonomi-indonesia-tahun-2025-tumbuh-5-11-persen.html' },
  ],
  quarterly: [
    { period: '2026-Q1', value: 5.61, qoq: -0.77, released: '2026-05-05', url: 'https://www.bps.go.id/en/pressrelease/2026/05/05/2575/indonesia-s-economic-growth-in-q1-2026-was-5-61-percent--y-on-y-.html' },
    { period: '2026-Q2', value: 5.29, qoq: 3.73, released: '2026-08-05', url: 'https://www.bps.go.id/en/pressrelease/2026/08/05/2605/indonesia-s-economic-in-q2-2026-was-5-29-percent--y-on-y-.html' },
    { period: '2026-Q3', value: 5.47, qoq: 1.59, released: '2026-11-05', url: 'https://www.bps.go.id/en/pressrelease/2026/11/05/169700/indonesia-s-economic-growth-in-q3-2026-was-5-47-percent--y-on-y-.html' },
  ],
  // BPS table "[Seri 2010] Laju Pertumbuhan PDB Seri 2010", row C. PRODUK DOMESTIK BRUTO, c-to-c Tahunan,
  // read for each year on 8 December 2026 (table last updated 5 November 2026)
  series2010: {
    url: 'https://www.bps.go.id/id/statistics-table/2/MTA0IzI=/laju-pertumbuhan-pdb-seri-2010.html',
    values: { 2011: 6.17, 2012: 6.03, 2013: 5.56, 2014: 5.01, 2015: 4.88, 2016: 5.03, 2017: 5.07, 2018: 5.17, 2019: 5.02, 2020: -2.07, 2021: 3.70, 2022: 5.31, 2023: 5.05, 2024: 5.03, 2025: 5.11 },
  },
  // BPS table "[Seri 1993] 2. PDB Atas Dasar Harga Konstan Menurut Pengeluaran", PRODUK DOMESTIK BRUTO, billion rupiah
  // at 1993 prices, read on 8 December 2026. Growth for 1998 and 1999 is computed from these levels.
  series1993Levels: {
    url: 'https://www.bps.go.id/id/statistics-table/2/MTYzMiMy/-seri-1993--2--pdb-atas-dasar-harga-konstan-menurut-pengeluaran.html',
    values: { 1997: 433245.9, 1998: 376374.9, 1999: 379352.5 },
  },
  // The Q3 release also prints growth for January to September on the same months of 2025
  cumulativeToQ3: { value: 5.45, released: '2026-11-05', note: 'c-to-c, from the Q3 2026 release abstract' },
};

const ctxText = read('.pages-data/macro-context.json');
const ctx = JSON.parse(ctxText);
const wdi = ctx.series.find((s) => s.id === 'wdi-IDN-gdp');
if (!wdi || wdi.unit !== '% YoY' || wdi.frequency !== 'A') throw new Error('wdi-IDN-gdp missing or changed shape');
const annual = wdi.observations.filter((o) => o.value !== null).map((o) => ({ year: Number(o.date.slice(0, 4)), value: o.value }));

const revText = read('sources/macro-indonesia-reviewed.json');
const rev = JSON.parse(revText).series.find((s) => s.id === 'id-gdp');

const problems = [];
for (const b of BPS.annual) {
  const w = annual.find((a) => a.year === b.year);
  if (!w || Math.abs(w.value - b.value) > 0.005) problems.push(`WDI ${b.year} ${w && w.value} vs BPS ${b.value}`);
}
for (const b of BPS.quarterly) {
  const r = rev.observations.find((o) => o.period === b.period);
  if (!r || r.value !== b.value) problems.push(`Longhand Office ${b.period} ${r && r.value} vs BPS ${b.value}`);
}
for (const [y, v] of Object.entries(BPS.series2010.values)) {
  const w = annual.find((a) => a.year === Number(y));
  if (!w || Math.abs(w.value - v) > 0.005) problems.push(`WDI ${y} ${w && w.value} vs BPS series 2010 ${v}`);
}
const lv = BPS.series1993Levels.values;
const growth1993 = { 1998: (lv[1998] / lv[1997] - 1) * 100, 1999: (lv[1999] / lv[1998] - 1) * 100 };
for (const [y, v] of Object.entries(growth1993)) {
  const w = annual.find((a) => a.year === Number(y));
  if (!w || Math.abs(w.value - v) > 0.005) problems.push(`WDI ${y} ${w && w.value} vs BPS 1993 levels ${v.toFixed(3)}`);
}
if (annual[0].year !== 1961 || annual[annual.length - 1].year !== 2025 || annual.length !== 65) problems.push('WDI coverage changed');
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

const out = {
  readOn: '2026-12-08',
  note: 'Real GDP growth, percent on the year before. Annual from the World Bank, which takes the national accounts from BPS. Quarterly 2026 from BPS releases. Every BPS figure listed under checks was read on bps.go.id on 8 December 2026.',
  annual: {
    source: 'World Bank, World Development Indicators, NY.GDP.MKTP.KD.ZG (GDP growth, annual %), Indonesia',
    sourceUrl: wdi.sourceUrl,
    retrievedAt: wdi.retrievedAt,
    collectedBy: 'Longhand Office, .pages-data/macro-context.json, series wdi-IDN-gdp',
    fileSha256: sha(ctxText),
    rows: annual.map((a) => [a.year, Number(a.value.toFixed(4))]),
  },
  quarterly2026: {
    source: 'BPS, Berita Resmi Statistik on quarterly GDP',
    rows: BPS.quarterly.map((b) => ({ period: b.period, yoyPct: b.value, qoqPct: b.qoq, released: b.released, url: b.url })),
    cumulativeToQ3Pct: BPS.cumulativeToQ3.value,
    collectedBy: 'Longhand Office, sources/macro-indonesia-reviewed.json, series id-gdp',
    fileSha256: sha(revText),
  },
  checks: {
    worldBankAgainstBps: BPS.annual.map((b) => ({ ...b, worldBank: Number(annual.find((a) => a.year === b.year).value.toFixed(3)) })),
    longhandOfficeQuarterlyAgainstBps: 'All three quarters equal the BPS release pages.',
    worldBankAgainstBpsSeries2010: { url: BPS.series2010.url, years: '2011 to 2025', result: 'every year equal to two decimals', bps: BPS.series2010.values },
    worldBankAgainstBps1993Levels: { url: BPS.series1993Levels.url, levels: lv, growthPct: { 1998: Number(growth1993[1998].toFixed(3)), 1999: Number(growth1993[1999].toFixed(3)) } },
    notChecked: 'World Bank figures for 1961 to 1997 and 2000 to 2010 were not compared with BPS.',
  },
};
writeFileSync(new URL('../outlook-2027/data/indonesia-gdp-2026-12-08.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`froze ${annual.length} annual rows (${annual[0].year} to ${annual[annual.length - 1].year}) and ${BPS.quarterly.length} quarters; WDI matches BPS for 1998, 1999 and 2011 to 2025, and the quarters match BPS`);
