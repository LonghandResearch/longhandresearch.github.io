// Builds weekly/us-2026-11.json, the US close-up of the November 2026 monthly, from frozen files only.
//
// Dow Jones Industrial Average: a price-weighted index, level = sum of the 30 member prices / divisor. The divisor
// is not published here, so it is solved each day as sum / FRED DJIA. A correct member list gives the same divisor
// every day; the script fails if it moves by more than one part in a million over the month. Each stock's points
// over the month are then (close on 27 November - close on 30 October) / divisor, and they add to the index change.
// S&P 500 and Nasdaq 100 levels: FRED, with the S&P 500's 27 November close from the owner's Longhand Office.
// Stocks and funds: unadjusted closes from the owner's Longhand Office (Yahoo Finance data).
// Yields: US Treasury daily par yield curve. VIX and WTI: FRED.
// Run from the repository root: node scripts/build-us-2026-11.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const src = 'weekly/sources-2026-11/';
const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url));
const sha = (p) => createHash('sha256').update(file(p).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex');
const series = (name, col = 1) => Object.fromEntries(file(src + name).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((r) => r[col] && r[col] !== 'N/A').map((r) => [r[0], +r[col]]));
const label = (d) => `${Number(d.slice(8))} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(d.slice(5, 7)) - 1]}`;
const pct = (a, b) => +((b / a - 1) * 100).toFixed(2);
const START = '2026-10-30', END = '2026-11-27';

const P = {};
for (const l of file(src + 'longhand-office-us.csv').toString().trim().split(/\r?\n/).slice(1)) { const [d, t, c] = l.split(','); (P[t] ||= {})[d] = +c; }

// ---- Dow: members, divisor, points ----
const dow = 'AAPL AMGN AMZN AXP BA CAT CRM CSCO CVX DIS GOOGL GS HD HON IBM JNJ JPM KO MCD MMM MRK MSFT NKE NVDA PG SHW TRV UNH V WMT'.split(' ');
const djia = series('DJIA.csv');
const days = Object.keys(djia).filter((d) => d >= START && d <= END).sort();
const divisor = days.map((d) => { const s = dow.reduce((a, t) => { if (!(P[t][d] > 0)) throw new Error(`${t} has no close on ${d}`); return a + P[t][d]; }, 0); return { date: d, sum: s, level: djia[d], divisor: s / djia[d] }; });
const dv = divisor.map((x) => x.divisor), dMean = dv.reduce((a, b) => a + b) / dv.length;
const spread = (Math.max(...dv) - Math.min(...dv)) / dMean;
if (spread > 1e-6) throw new Error(`The Dow divisor moves by ${spread} over the month: the member list or a price is wrong`);
const D = dMean;
const dowStocks = dow.map((t) => ({ ticker: t, close0: P[t][START], close1: P[t][END], pct: pct(P[t][START], P[t][END]), points: +((P[t][END] - P[t][START]) / D).toFixed(2) }))
  .sort((a, b) => b.points - a.points);
const pointsSum = dowStocks.reduce((a, s) => a + (s.close1 - s.close0) / D, 0);
const dowChange = djia[END] - djia[START];
if (Math.abs(pointsSum - dowChange) > 0.05) throw new Error(`Dow points add to ${pointsSum}, the index moved ${dowChange}`);

// ---- Index levels by day ----
const sp = { ...series('SP500-longhand-office.csv'), ...series('SP500.csv') };
const ndx = series('NASDAQ100.csv');
const spDays = Object.keys(sp).filter((d) => d >= START && d <= END).sort();
const spCloses = spDays.map((d) => ({ date: d, label: label(d), close: sp[d] }));

// ---- Funds and large names ----
const fund = (t, name) => ({ ticker: t, name, pct: pct(P[t][START], P[t][END]) });
const sectors = [['XLK', 'Technology'], ['XLE', 'Energy'], ['XLB', 'Materials'], ['XLV', 'Health care'], ['XLU', 'Utilities'], ['XLF', 'Financials'], ['XLRE', 'Real estate'], ['XLP', 'Consumer staples'], ['XLY', 'Consumer discretionary']]
  .map(([t, n]) => ({ ...fund(t, n), name: n })).sort((a, b) => b.pct - a.pct);
const size = [fund('SPY', 'S&P 500 fund (SPY)'), fund('QQQ', 'Nasdaq 100 fund (QQQ)'), fund('DIA', 'Dow fund (DIA)'), fund('IWM', 'Russell 2000 fund (IWM)')];
const large = ['NVDA', 'MSFT', 'AAPL', 'AMZN', 'GOOGL', 'META', 'AVGO', 'TSLA'].map((t) => ({ ticker: t, pct: pct(P[t][START], P[t][END]) }));

// ---- Weekly path, rates, volatility, oil ----
const fridays = ['2026-10-30', '2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27'];
const weeks = fridays.slice(1).map((d, i) => ({ week: d, label: label(d), sp: pct(sp[fridays[i]], sp[d]), ndx: pct(ndx[fridays[i]], ndx[d]), dow: pct(djia[fridays[i]], djia[d]) }));
const y = { '3m': series('treasury-yields.csv', 1), '2y': series('treasury-yields.csv', 2), '10y': series('treasury-yields.csv', 3), '30y': series('treasury-yields.csv', 4) };
const tenHigh = Object.entries(y['10y']).filter(([d]) => d > START && d <= END).reduce((a, b) => (b[1] > a[1] ? b : a));
const yields = Object.fromEntries(Object.entries(y).map(([k, s]) => [k, { start: s[START], end: s[END], changeBp: Math.round((s[END] - s[START]) * 100) }]));
const vix = series('VIXCLS.csv'), vixPeak = Object.entries(vix).filter(([d]) => d > START && d <= END).reduce((a, b) => (b[1] > a[1] ? b : a));
const wti = series('DCOILWTICO.csv'), wtiLast = Object.keys(wti).filter((d) => d <= END).sort().at(-1);

const out = {
  note: 'US close-up for the November 2026 monthly, 30 October to 27 November. See scripts/build-us-2026-11.mjs for the method.',
  files: Object.fromEntries(['longhand-office-us.csv', 'treasury-yields.csv', 'VIXCLS.csv', 'DCOILWTICO.csv', 'DJIA.csv', 'SP500.csv', 'SP500-longhand-office.csv', 'NASDAQ100.csv'].map((f) => [f, sha(src + f)])),
  dow: { start: djia[START], end: djia[END], change: +dowChange.toFixed(2), divisor: +D.toFixed(10), divisorSpread: spread, pointsSum: +pointsSum.toFixed(4), days: divisor.length, stocks: dowStocks,
    rose: dowStocks.filter((s) => s.pct > 0).length, fell: dowStocks.filter((s) => s.pct < 0).length },
  sp500: { start: sp[START], end: sp[END], pct: pct(sp[START], sp[END]), low: spCloses.reduce((a, b) => (b.close < a.close ? b : a)), closes: spCloses },
  weeks, sectors, size, large,
  yields, tenYearHigh: { date: tenHigh[0], value: tenHigh[1] },
  vix: { start: vix[START], peak: { date: vixPeak[0], value: vixPeak[1] } },
  wti: { start: wti[START], end: wti[wtiLast], endDate: wtiLast, pct: pct(wti[START], wti[wtiLast]) },
};
writeFileSync(new URL('../weekly/us-2026-11.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`Dow divisor ${D.toFixed(8)} (spread ${spread.toExponential(2)} over ${divisor.length} days), points add to ${pointsSum.toFixed(3)} vs ${dowChange.toFixed(2)}`);
console.log('Dow top', dowStocks.slice(0, 6).map((s) => `${s.ticker} ${s.points}`).join(', '), '| bottom', dowStocks.slice(-6).map((s) => `${s.ticker} ${s.points}`).join(', '));
console.log('S&P', out.sp500.pct, 'low', out.sp500.low.date, out.sp500.low.close, '| weeks', weeks.map((w) => `${w.label} sp ${w.sp} ndx ${w.ndx} dow ${w.dow}`).join(' ; '));
console.log('sectors', sectors.map((s) => `${s.name} ${s.pct}`).join(', '));
console.log('size', size.map((s) => `${s.ticker} ${s.pct}`).join(', '), '| large', large.map((s) => `${s.ticker} ${s.pct}`).join(', '));
console.log('yields', JSON.stringify(yields), '10y high', tenHigh, '| vix', JSON.stringify(out.vix), '| wti', JSON.stringify(out.wti));
