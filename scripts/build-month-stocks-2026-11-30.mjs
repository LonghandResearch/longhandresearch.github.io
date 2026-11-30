// Extends the November 2026 stock file to the last trading day of the month.
// Input: weekly/idx-month-stocks-2026-11-27.csv (30 October to 27 November, rebuilt day by day from IDX's
// stock summary, see audits/RPT-027-2026-11-27.md section 4) and weekly/idx-stocks-2026-11-30.csv (the 522 IHSG
// members in IDX's stock summary for 30 November). Output: weekly/idx-month-stocks-2026-11-30.csv.
// Same method as before: divisor = sum of index shares times close over IDX's IHSG close, and a stock's points for
// the day are its index shares times (close less IDX's previous price) over the divisor.
// Run from the repository root: node scripts/build-month-stocks-2026-11-30.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const csv = (p) => { const [h, ...ls] = read(p).trim().split(/\r?\n/); const k = h.split(','); return ls.map((l) => Object.fromEntries(l.split(',').map((v, i) => [k[i], v]))); };

const day = JSON.parse(read('weekly/idx-day-2026-11-30.json'));
const ihsg = day.index.COMPOSITE;
const today = csv('weekly/idx-stocks-2026-11-30.csv').map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k === 'ticker' ? v : +v])));
const before = csv('weekly/idx-month-stocks-2026-11-27.csv');

if (today.length !== 522 || today.length !== ihsg.stocks) throw new Error(`expected 522 members, got ${today.length}`);
const divisor = today.reduce((a, r) => a + r.weightForIndex * r.close, 0) / ihsg.close;
const pts = Object.fromEntries(today.map((r) => [r.ticker, (r.weightForIndex * (r.close - r.previous)) / divisor]));
const dayPts = Object.values(pts).reduce((a, b) => a + b, 0);
if (Math.abs(dayPts - (ihsg.close - ihsg.previous)) > 0.002) throw new Error(`30 November points ${dayPts} do not add to ${ihsg.close - ihsg.previous}`);

const byT = Object.fromEntries(today.map((r) => [r.ticker, r]));
const names = before.map((r) => r.ticker);
if (names.length !== 522 || names.some((t) => !byT[t])) throw new Error('the 30 November members are not the 27 November members');

const out = ['ticker,pts,retPct,foreignEstBn,mcapTn,valueBn,prevMismatchDays,close1030,close1130'];
for (const r of before) {
  const t = byT[r.ticker];
  const mismatch = +r.prevMismatchDays + (t.previous === +r.close1127 ? 0 : 1);
  const ret = r.close1030 === '' ? '' : ((t.close / +r.close1030 - 1) * 100).toFixed(2).replace('-0.00', '0.00');
  out.push([r.ticker, (+r.pts + pts[r.ticker]).toFixed(3), ret, (+r.foreignEstBn + ((t.foreignBuyShares - t.foreignSellShares) * t.close) / 1e9).toFixed(2),
    ((t.close * t.listedShares) / 1e12).toFixed(2), (+r.valueBn + t.regularValueIdr / 1e9).toFixed(1), mismatch, r.close1030, t.close].join(','));
}
writeFileSync(new URL('weekly/idx-month-stocks-2026-11-30.csv', root), out.join('\n') + '\n');
const mism = out.slice(1).filter((l) => l.split(',')[6] !== '0').length;
console.log(`divisor ${divisor.toFixed(4)}, 30 November points ${dayPts.toFixed(4)} against ${(ihsg.close - ihsg.previous).toFixed(3)}, previous-price mismatches ${mism}`);
console.log('top 30 November points', Object.entries(pts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
