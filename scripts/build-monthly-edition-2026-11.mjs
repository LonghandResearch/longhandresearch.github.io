// Fills the observations of weekly/2026-11-27.json (the November 2026 monthly edition) from frozen files,
// so no chart value is typed by hand. The prose and structure in the edition file are kept as they are.
// Run from the repository root after any change to the frozen files: node scripts/build-monthly-edition-2026-11.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(read(p));
const label = (d) => `${Number(d.slice(8))} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(d.slice(5, 7)) - 1]}`;

const weeks = ['2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27'];
// The four weekly files, then 30 November, the last trading day, from IDX daily statistics (weekly/idx-day-2026-11-30.json).
const day30 = json('weekly/idx-day-2026-11-30.json');
const daily = [...weeks.flatMap((w) => json(`weekly/market-${w}.json`).daily), day30.daily];
const oct30 = { date: '2026-10-30', close: 5057.05, jisdor: 18138 };
if (daily[0].previous !== oct30.close) throw new Error('The first November day does not start from the 30 October close');
for (let i = 1; i < daily.length; i++) if (daily[i].previous !== daily[i - 1].close) throw new Error(`Closes do not chain on ${daily[i].date}`);

const closes = [{ date: oct30.date, close: oct30.close, label: label(oct30.date) }, ...daily.map((d) => ({ date: d.date, close: d.close, label: label(d.date) }))];
const foreignFlow = daily.map((d) => ({ date: d.date, netBn: d.officialNetBn, label: label(d.date) }));
const jisdor = [{ date: oct30.date, rate: oct30.jisdor }, ...daily.map((d) => ({ date: d.date, rate: d.biUsdIdr }))];

const rows = read('weekly/idx-month-stocks-2026-11-30.csv').trim().split('\n').slice(1).map((l) => l.split(','))
  .map((r) => [r[0], +r[1], r[2] === '' ? null : +r[2], +r[3]]);
const byPts = [...rows].sort((a, b) => b[1] - a[1]);
// The point bridge: from the 30 October close to the 30 November close. The five largest contributors are shown
// alone, the other members are grouped into those that added points and those that took points away, and the
// remainder is the stocks that left the index in mid November plus rounding in the three-decimal stock file.
const bridgeFive = byPts.slice(0, 5);
const others = byPts.slice(5), rise = others.filter((r) => r[1] > 0), fall = others.filter((r) => r[1] < 0);
const sumPts = (rs) => rs.reduce((a, r) => a + r[1], 0);
const closeEnd = daily.at(-1).close, total = closeEnd - oct30.close;
const residual = total - sumPts(rows);
const bridge = {
  unit: 'IHSG points',
  start: { label: label(oct30.date), value: oct30.close },
  end: { label: label(daily.at(-1).date), value: closeEnd },
  steps: [
    ...bridgeFive.map((r) => ({ name: r[0], v: +r[1].toFixed(3) })),
    { name: `${rise.length} others`, sub: 'added', v: +sumPts(rise).toFixed(3), count: rise.length },
    { name: `${fall.length} others`, sub: 'took away', v: +sumPts(fall).toFixed(3), count: fall.length },
    { name: 'Left the index', sub: 'and rounding', v: +residual.toFixed(3) },
  ],
};
if (Math.abs(bridge.steps.reduce((a, s) => a + s.v, 0) - total) > 0.002) throw new Error('The bridge does not add to the month');
const stocks = [...byPts.slice(0, 6), ...byPts.slice(-6)].map((r) => ({ ticker: r[0], points: +r[1].toFixed(2) }));

// Sector indices for the month: IDX's four weekly changes chained, then 30 November from IDX's index summary
// (close over previous; each previous equals the 27 November close on weekly page 7). Each weekly change is
// printed to two decimals, so the chained month carries a rounding error of a few hundredths of a point.
const idxCode = { Energy: 'IDXENERGY', 'Basic materials': 'IDXBASIC', Industrials: 'IDXINDUST', 'Consumer non-cyclicals': 'IDXNONCYC', 'Consumer cyclicals': 'IDXCYCLIC', Healthcare: 'IDXHEALTH', Financials: 'IDXFINANCE', Property: 'IDXPROPERT', Technology: 'IDXTECHNO', Infrastructure: 'IDXINFRA', 'Transport and logistics': 'IDXTRANS' };
const sectorNames = Object.keys(json('weekly/market-2026-11-27.json').sectorIndices.weeklyPct);
const monthSectors = sectorNames.map((name) => {
  const ix = day30.index[idxCode[name]], wk = json('weekly/market-2026-11-27.json').sectorIndices.closes[name];
  if (ix.previous !== wk) throw new Error(`${name}: 30 November previous ${ix.previous} is not the 27 November close ${wk}`);
  const f = weeks.reduce((acc, w) => acc * (1 + json(`weekly/market-${w}.json`).sectorIndices.weeklyPct[name] / 100), 1) * (ix.close / ix.previous);
  return { name, weekly: +((f - 1) * 100).toFixed(2) };
}).sort((a, b) => b.weekly - a.weekly);

const mk = json('weekly/markets-2026-11.json');
const shortName = { IHSG: 'IHSG', TAIEX: 'TAIEX', KOSPI: 'KOSPI', 'Nikkei 225': 'Nikkei', 'Shanghai Composite': 'Shanghai', 'Euro Stoxx 50': 'Stoxx 50', 'S&P 500': 'S&P 500' };
const markets = mk.markets.map((k) => ({
  id: k.id, name: k.name, index: k.index, short: shortName[k.index], monthPct: k.monthPct, usdPct: k.usdPct ?? null,
  fx: k.fx ? { pair: k.fx.pair, from: k.fx.from, to: k.fx.to, movePct: k.fx.movePct, ...(k.fx.toDate ? { toDate: k.fx.toDate, toLabel: label(k.fx.toDate) } : {}) } : null,
  rebased: k.rebased.map((p) => ({ date: p.date, label: label(p.date), value: p.value })),
  ...(k.id === 'us' ? { also: ['DJIA', 'NASDAQCOM', 'NASDAQ100'].map((s) => mk.usExtra.find((u) => u.series === s)).map((u) => ({ index: u.index, pct: u.pct, toDate: u.toDate, toLabel: label(u.toDate) })) } : {}),
}));

// The US close-up, from weekly/us-2026-11.json (scripts/build-us-2026-11.mjs).
const us = json('weekly/us-2026-11.json');
const usCloses = us.sp500.closes;
const usUnits = { note: 'S&P 500 basket on 30 October: ticker, points of the basket (weight times price change), price change, no foreign column', rows: us.basket.stocks.map((s) => [s.ticker, s.contrib, s.pct, null]) };
const usSectors = us.basket.sectors.map((s) => ({ name: s.name, fund: s.fund, weight: s.weight, pct: s.pct, contrib: s.contrib }));
// The largest names per sector, by the rule in build-us-2026-11.mjs. Alphabet's two share classes are one name.
const usSectorNames = [...us.basket.sectors].sort((a, b) => b.weight - a.weight).map((s) => ({ name: s.name, fund: s.fund, weight: s.weight, pct: s.pct, topShare: s.topShare,
  top: s.top.map((n) => ({ ticker: n.ticker, ...(n.ticker === 'GOOGL' ? { label: 'Alphabet' } : {}), weight: n.weight, pct: n.pct })) }));

const p = new URL('weekly/2026-11-27.json', root);
const edition = JSON.parse(readFileSync(p, 'utf8'));
edition.observations = { closes, foreignFlow, jisdor, stocks, bridge, monthSectors, markets, usCloses, usUnits, usSectors, usSectorNames, units: { note: 'IHSG members on 30 November: ticker, IHSG points over the month, price change from 30 October, estimated foreign net in Rp bn', rows } };
writeFileSync(p, JSON.stringify(edition, null, 1) + '\n');
console.log(`closes ${closes.length}, flows ${foreignFlow.length}, units ${rows.length}, markets ${markets.length}, sectors ${monthSectors.map((s) => `${s.name} ${s.weekly}`).join(', ')}`);
