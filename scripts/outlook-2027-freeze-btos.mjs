// Freezes the national AI answers of the Census Bureau's Business Trends and Outlook Survey (BTOS) for the
// adoption picture in section 08, and puts them next to the St. Louis Fed's Real-Time Population Survey readings
// already in the frozen series file.
//
// BTOS: public API, no key (https://www.census.gov/hfp/btos/api_docs). Each two week collection period is fetched
// whole and only the national rows are kept, the rows with no state, sector, metro area or size class. Census
// changed the wording of its AI question twice, so the file keeps the wording of every period and the page never
// joins readings across a change. The wording of each period is taken from the API's question list for that
// period, because the data rows of one period (8 to 21 March 2026) still print the first wording.
// Periods with no national rows (the collection paused in October and early November 2025) are listed as missing.
//
// Run: node scripts/outlook-2027-freeze-btos.mjs            (fetches about 84 periods, roughly 12 MB each)
//      node scripts/outlook-2027-freeze-btos.mjs --offline  (rebuilds the summary from the saved file)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const OUT = 'outlook-2027/data/btos-ai-2026-12-09.json';
const API = 'https://www.census.gov/hfp/btos/api';
const UA = { 'User-Agent': 'Mozilla/5.0 (generic research client)' };
const FIRST = '2023-09-11'; // first period that asked about AI
const LAST_END = '2026-11-29'; // last period in the Census release of 3 December 2026
const MON = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
const day = (s) => { const [d, m, y] = s.split(' ')[0].split('-'); return `20${y}-${String(MON[m]).padStart(2, '0')}-${d.padStart(2, '0')}`; };
const isAI = (q) => /Artificial Intelligence|Super Intelligence/.test(q);

async function getJSON(url) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return await r.json();
    } catch (e) {
      if (i === 3) throw e;
      await new Promise((ok) => setTimeout(ok, 3000 * (i + 1)));
    }
  }
}

let periods;
if (process.argv.includes('--offline')) {
  if (!existsSync(OUT)) throw new Error(`${OUT} not found`);
  periods = JSON.parse(readFileSync(OUT, 'utf8')).periods;
} else {
  const all = (await getJSON(`${API}/periods`)).map((p) => ({ id: +p.PERIOD_ID, start: day(p.COLLECTION_START), end: day(p.COLLECTION_END) }))
    .filter((p) => p.start >= FIRST && p.end <= LAST_END).sort((a, b) => (a.start < b.start ? -1 : 1));
  periods = [];
  const todo = all.slice();
  const worker = async () => {
    while (todo.length) {
      const p = todo.shift();
      const rows = ((await getJSON(`${API}/periods/${p.id}/data`)) || []) // null when a period has no data
        .filter((x) => isAI(x.QUESTION) && !x.STATE && !x.NAICS2 && !x.NAICS3 && !x.MSA && !x.EMPSIZE)
        .map((x) => ({ question: x.QUESTION, answer: x.ANSWER, pct: x.ESTIMATE_PERCENTAGE === null ? null : +x.ESTIMATE_PERCENTAGE, se: x.STANDARD_ERROR === null ? null : +x.STANDARD_ERROR }));
      periods.push({ ...p, rows });
      process.stdout.write(`${periods.length}/${all.length}\r`);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  periods.sort((a, b) => (a.start < b.start ? -1 : 1));
  // wording of the current-use question, from the question list of each period
  const qa = await getJSON(`${API}/questions/answers`);
  for (const p of periods) {
    const q = qa.find((x) => +x.PERIOD_ID === p.id && /In the last two weeks, did this business use (Artificial|Super) Intelligence/.test(x.QUESTION));
    p.wordingText = q ? q.QUESTION : null;
  }
}

// The question on current use, in each of its three wordings
const WORDINGS = [
  { key: 'goods', match: /did this business use Artificial Intelligence \(AI\) in producing goods or services/, label: 'used AI in producing goods or services' },
  { key: 'functions', match: /did this business use Artificial Intelligence \(AI\) in any of its business functions/, label: 'used AI in any of its business functions' },
  { key: 'si', match: /did this business use Super Intelligence or SI \(formerly referred to as Artificial Intelligence or AI\) in any of its business functions/, label: 'used AI, which Census now calls Super Intelligence, in any business function, with wider examples' },
];
const NEXT = /During the next six months, do you think this business will be using/;
const missing = periods.filter((p) => !p.rows.length).map((p) => ({ start: p.start, end: p.end }));
const labelMismatch = [];
const use = periods.filter((p) => p.rows.length).map((p) => {
  const yes = p.rows.find((r) => r.answer === 'Yes' && /In the last two weeks, did this business use/.test(r.question));
  const w = WORDINGS.find((x) => x.match.test(p.wordingText || ''));
  if (yes && w && !w.match.test(yes.question)) labelMismatch.push(p.start);
  const next = p.rows.find((r) => r.answer === 'Yes' && NEXT.test(r.question));
  return { start: p.start, end: p.end, wording: w ? w.key : null, pct: yes ? yes.pct : null, se: yes ? yes.se : null, nextSixMonthsPct: next ? next.pct : null };
});
if (use.some((u) => !u.wording || u.pct === null)) throw new Error('a period has no national answer to the AI use question');
const segments = WORDINGS.map((w) => {
  const s = use.filter((u) => u.wording === w.key);
  return { key: w.key, label: w.label, from: s[0].start, to: s[s.length - 1].end, periods: s.length, first: s[0].pct, last: s[s.length - 1].pct, max: Math.max(...s.map((u) => u.pct)) };
});

// People: the Real-Time Population Survey series in the frozen series file
const series = JSON.parse(readFileSync('outlook-2027/data/series-2026-12-07.json', 'utf8')).series;
const rps = (id) => series[`fred.${id}`];
const people = {
  source: rps('RPSGENAIUSAGESHAREALL').source,
  all: rps('RPSGENAIUSAGESHAREALL').rows, work: rps('RPSGENAIUSAGESHAREWORK').rows, nonwork: rps('RPSGENAIUSAGESHARENONWORK').rows,
  note: 'Share of working-age adults who used generative AI, overall and outside work; for work, share of employed adults. FRED gives no error margins for these readings.',
};

const latest = use[use.length - 1];
const out = {
  what: 'How many American firms and adults use AI. Firms from the Census Bureau BTOS (national, two week periods), adults from the St. Louis Fed Real-Time Population Survey.',
  readOn: '2026-12-09',
  source: { label: 'US Census Bureau, Business Trends and Outlook Survey, API', url: 'https://www.census.gov/hfp/btos/api_docs', release: 'Updated 3 December 2026, data to 29 November 2026', status: 'Experimental data product' },
  method: 'National rows only (no state, sector, metro area or employment size). Estimates are percentages of businesses, weighted by Census. The question changed wording on 6 October 2025 and on 19 October 2026, so readings are compared only within one wording.',
  firms: { latest, segments, missing, labelMismatch, periods: use },
  people,
  // The picture compares like with like: firms on one wording (the longest run, November 2025 to October 2026),
  // adults on one survey (July 2024 to the latest reading).
  label: 'Two grids of 100 crayon dots: how many American firms use AI, and how many American adults use generative AI',
  tally: (() => {
    const f = use.filter((u) => u.wording === 'functions');
    const a = people.all;
    const mon = (ym) => new Date(`${ym}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    return [
      { key: 'firms', colour: '#3b74c2', title: ['of American firms used AI', 'in the last two weeks'], then: f[0].pct, thenLabel: mon(f[0].start.slice(0, 7)), now: f[f.length - 1].pct, nowLabel: mon(f[f.length - 1].start.slice(0, 7)) },
      { key: 'people', colour: '#e07a2c', title: ['of American adults used', 'generative AI'], then: a[0][1], thenLabel: mon(a[0][0]), now: a[a.length - 1][1], nowLabel: mon(a[a.length - 1][0]) },
    ];
  })(),
  periods,
};
writeFileSync(OUT, JSON.stringify(out) + '\n');
console.log(`${periods.length} periods, latest ${latest.start} to ${latest.end}: ${latest.pct}% (se ${latest.se}), next six months ${latest.nextSixMonthsPct}%`);
console.log('missing', missing.map((m) => m.start).join(' '), 'label mismatch', labelMismatch.join(' '));
for (const s of segments) console.log(s.key, s.from, s.to, s.periods, 'first', s.first, 'last', s.last, 'max', s.max);
