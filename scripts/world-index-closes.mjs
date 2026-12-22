// World index changes, close to close, from IDX's weekly page 8 tables.
// IDX reads the world table at 16:00 in Jakarta, before India, Europe and the Americas finish Friday. The next table's
// "last week" column holds their finished Friday close, so a week's change runs from one table's "last week" to the next one's.
// Run: node scripts/world-index-closes.mjs   (prints every row, printed against final, and fails if a check breaks)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const data = JSON.parse(readFileSync(new URL('../weekly/idx-global-2026.json', import.meta.url), 'utf8'));
const round = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
export const change = (from, to) => round((to / from - 1) * 100);
export const dates = Object.keys(data.tables);
const early = new Set(data.closedByJakartaAfternoon);
const rowsOf = (date) => new Map(data.tables[date].rows.map(([country, last, now, printed]) => [country, { last, now, printed }]));

// One week: from, to and the change on finished closes, ranked, with what IDX printed.
export function week(date) {
  const next = dates[dates.indexOf(date) + 1];
  if (!next) throw new Error(`${date}: the next weekly table is needed for the finished closes`);
  const after = rowsOf(next);
  return [...rowsOf(date)].map(([country, r]) => {
    // A late market missing from the next table keeps IDX's own figure and is marked unsettled.
    const settled = early.has(country) || after.has(country);
    const to = early.has(country) || !settled ? r.now : after.get(country).last;
    return { country, from: r.last, to, printed: r.printed, final: change(r.last, to), settled };
  }).sort((a, b) => b.final - a.final);
}
export const rank = (rows, country) => rows.findIndex((r) => r.country === country) + 1;

// October on finished closes, for the markets IDX's monthly chart starts from the wrong place.
export function october() {
  const end = new Map(week('2026-10-30').map((r) => [r.country, r.to]));
  const { closes, octoberPrinted } = data.september30;
  return Object.fromEntries(Object.entries(closes).map(([c, from]) => [c, { from, to: end.get(c), printed: octoberPrinted[c], final: change(from, end.get(c)) }]));
}

export function problems() {
  const out = [];
  dates.forEach((date, i) => {
    const now = rowsOf(date), after = i + 1 < dates.length ? rowsOf(dates[i + 1]) : null;
    for (const [country, r] of now) {
      if (Math.abs((r.now / r.last - 1) * 100 - r.printed) > 0.0062) out.push(`${date} ${country}: printed ${r.printed}, levels give ${change(r.last, r.now)}`);
      if (after && early.has(country) && after.has(country) && Math.abs(after.get(country).last - r.now) > 0.02
        && !data.knownConflicts.some((k) => k.country === country && k.week === date)) out.push(`${date} ${country}: ${r.now} here, ${after.get(country).last} in the next table`);
    }
  });
  for (const [country, date, close, source] of data.outsideChecks) {
    const to = week(date).find((r) => r.country === country).to;
    if (Math.abs(to / close - 1) > 0.0001) out.push(`${date} ${country}: IDX ${to}, ${source} ${close}`);
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + '%';
  for (const date of dates.slice(0, -1)) {
    const rows = week(date), printed = [...rows].sort((a, b) => b.printed - a.printed);
    console.log(`\n### Week to ${date}\n\nIndonesia ranked ${rank(printed, 'Indonesia')} of ${rows.length} as printed, ${rank(rows, 'Indonesia')} on finished closes.\n\n| Market | From | To | Printed | Correct |\n| --- | --- | --- | --- | --- |`);
    rows.forEach((r) => console.log(`| ${r.country} | ${r.from} | ${r.to} | ${f(r.printed)} | ${!r.settled ? 'not in the next table' : r.printed === r.final ? 'same' : `**${f(r.final)}**`} |`));
  }
  console.log('\n### October, 30 September to 30 October\n\n| Market | From | To | Printed | Correct |\n| --- | --- | --- | --- | --- |');
  Object.entries(october()).forEach(([c, r]) => console.log(`| ${c} | ${r.from} | ${r.to} | ${f(r.printed)} | ${f(r.final)} |`));
  const bad = problems();
  if (bad.length) { console.error(`\n${bad.join('\n')}`); process.exit(1); }
  console.log(`\nChecked ${dates.length} tables: every printed change recomputes, East Asian closes chain, ${data.outsideChecks.length} outside closes agree.`);
}
