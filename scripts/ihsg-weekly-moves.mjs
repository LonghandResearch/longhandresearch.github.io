// How large is a normal week for the IHSG? Weekly moves of 2026 from IDX's own daily closes (weekly/ihsg-closes-2026.csv,
// the composite chart on idx.co.id, read 22 December 2026). A week's move runs from the last close of one calendar week to the last
// close of the next one with trading. The band is the 10th to 90th percentile of those moves (linear interpolation), nothing is fitted.
// Run from the repository root: node scripts/ihsg-weekly-moves.mjs  (writes weekly/ihsg-weekly-moves-2026.json)
import { readFileSync, writeFileSync } from 'node:fs';
const rows = readFileSync('weekly/ihsg-closes-2026.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).map(([d, c]) => [d, +c]);
for (const w of ['2026-12-04', '2026-12-11', '2026-12-18']) for (const x of JSON.parse(readFileSync(`weekly/market-${w}.json`, 'utf8')).daily) {
  const r = rows.find(([d]) => d === x.date); if (!r || r[1] !== x.close) throw new Error(`${x.date}: chart ${r?.[1]} against IDX ${x.close}`);
}
const monday = (d) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
const last = new Map(); rows.forEach(([d, c]) => last.set(monday(d), [d, c]));
const wk = [...last.values()], moves = [];
for (let i = 1; i < wk.length; i++) if (wk[i][0] <= '2026-12-18') moves.push({ week: wk[i][0], pct: (wk[i][1] / wk[i - 1][1] - 1) * 100 });
const q = (a, p) => { const s = [...a].sort((x, y) => x - y), k = (s.length - 1) * p, f = Math.floor(k); return s[f] + ((s[f + 1] ?? s[f]) - s[f]) * (k - f); };
const r = (v, n = 2) => +v.toFixed(n);
const stat = (end) => {
  const m = moves.filter((x) => x.week <= end), v = m.map((x) => x.pct), close = wk.find(([d]) => d === end)[1], lo = q(v, 0.1), hi = q(v, 0.9);
  const after = (f) => { const a = v.slice(1).filter((_, i) => f(v[i])); return { weeks: a.length, fell: a.filter((x) => x < 0).length }; };
  return { weeks: v.length, fell: v.filter((x) => x < 0).length, medianAbsPct: r(q(v.map(Math.abs), 0.5)), p10: r(lo), p90: r(hi), fallsOf4PctOrMore: v.filter((x) => r(x) <= -4).length, movesOf4PctOrMore: v.filter((x) => Math.abs(r(x)) >= 4).length,
    close, bandLow: Math.round(close * (1 + lo / 100)), bandHigh: Math.round(close * (1 + hi / 100)), afterFall: after((x) => x < 0), afterRise: after((x) => x > 0) };
};
const out = { source: 'IDX composite chart data (GetIndexChart, 1Y), read in the idx.co.id page on 22 December 2026. Closes match IDX daily statistics on all 15 sessions of 30 November to 18 December.', method: 'Last close of each calendar week against the last close of the previous one. Band is the 10th to 90th percentile of 2026 weekly moves so far.',
  asOf: Object.fromEntries(['2026-12-04', '2026-12-11', '2026-12-18'].map((d) => [d, stat(d)])), moves: moves.map((x) => ({ week: x.week, pct: r(x.pct) })) };
writeFileSync('weekly/ihsg-weekly-moves-2026.json', JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out.asOf, null, 1));
