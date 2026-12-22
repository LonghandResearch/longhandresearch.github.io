// Fills the observations of weekly/2026-12-04.json (IHSG weekly, 30 November to 4 December 2026) from the frozen
// files, so no chart value is typed by hand, and prints the derived figures the prose uses.
// Run from the repository root after any change to the frozen files: node scripts/build-weekly-2026-12-04.mjs
// With --facts it only prints the figures and leaves the edition file alone.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { week as worldWeek } from './world-index-closes.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(read(p));
const label = (d) => `${Number(d.slice(8))} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(d.slice(5, 7)) - 1]}`;
const r = (v, d) => +v.toFixed(d);
const pct = (a, b) => (b / a - 1) * 100;

const market = json('weekly/market-2026-12-04.json');
const pages = json('weekly/idx-week-pages-2026-12-04.json');
const flow = json('weekly/flowless-2026-12-04.json');
const world = json('weekly/world-2026-12-04.json');
const prior = { date: '2026-11-27', close: 5338.457, jisdor: 18375 };

// IDX daily closes, chained from last week's close.
const daily = market.daily;
if (daily[0].previous !== prior.close) throw new Error('The week does not start from the 27 November close');
for (let i = 1; i < daily.length; i++) if (daily[i].previous !== daily[i - 1].close) throw new Error(`Closes do not chain on ${daily[i].date}`);
const jis = Object.fromEntries(world.jisdor.rows);
if (jis[prior.date] !== prior.jisdor) throw new Error('JISDOR on 27 November differs');
daily.forEach((d) => { if (jis[d.date] !== d.biUsdIdr) throw new Error(`JISDOR ${d.date}: BI ${jis[d.date]} against IDX ${d.biUsdIdr}`); });

const closes = [{ date: prior.date, close: prior.close, label: label(prior.date) }, ...daily.map((d) => ({ date: d.date, close: d.close, label: label(d.date) }))];
const foreignFlow = daily.map((d) => ({ date: d.date, netBn: d.officialNetBn, label: label(d.date) }));
const jisdor = [{ date: prior.date, rate: prior.jisdor }, ...daily.map((d) => ({ date: d.date, rate: d.biUsdIdr }))];

// Investor pairs (weekly page 2): seller then buyer. D-F less F-D is each day's official net.
const pairs = pages.investors.pairsBn.rows.map(([date, ff, df, fd, dd]) => ({ date, ff, df, fd, dd }));
pairs.forEach((p, i) => { if (Math.abs(p.df - p.fd - daily[i].officialNetBn) > 1.5) throw new Error(`Pairs on ${p.date} do not give the net`); });
const sum = (k) => pairs.reduce((a, p) => a + p[k], 0);
const wk = { ff: sum('ff'), df: sum('df'), fd: sum('fd'), dd: sum('dd') };
const comp = pages.investors.composition;
if (wk.ff + wk.df !== comp.foreignBuy || wk.ff + wk.fd !== comp.foreignSell || wk.df + wk.dd !== comp.domesticSell || wk.fd + wk.dd !== comp.domesticBuy) throw new Error('Pairs do not add to the composition');

// The five day tickets.
const days = daily.map((d, i) => ({
  date: d.date, label: label(d.date), weekday: new Date(`${d.date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }),
  close: d.close, changePct: d.changePct, high: d.high, low: d.low, netBn: d.officialNetBn,
  valueTn: r(d.markets.RG.valueIdr / 1e12, 2), jisdor: d.biUsdIdr, ffTn: r(pairs[i].ff / 1000, 2),
}));

// Every IHSG member: points over the week, price change from 27 November, estimated foreign net.
const csv = read('weekly/idx-week-stocks-2026-12-04.csv').trim().split('\n');
if (csv[0] !== 'ticker,pts,prevClose1127,close1204,foreignEstBn,mcapTn1204,valueBn,days') throw new Error('Unexpected stock file header');
const members = csv.slice(1).map((l) => l.split(',')).map((c) => ({ t: c[0], pts: +c[1], prev: +c[2], close: +c[3], f: +c[4], mcap: +c[5], value: +c[6] }));
members.forEach((m) => { m.pct = m.prev ? pct(m.prev, m.close) : 0; });
const rows = members.map((m) => [m.t, r(m.pts, 3), r(m.pct, 2), r(m.f, 2)]);
const total = daily.at(-1).close - prior.close;
const sumPts = (ms) => ms.reduce((a, m) => a + m.pts, 0);
if (Math.abs(sumPts(members) - total) > 0.005) throw new Error(`Stock points ${sumPts(members)} do not add to the week ${total}`);
const byPts = [...members].sort((a, b) => b.pts - a.pts);
const five = byPts.slice(0, 5), others = byPts.slice(5);
const rise = others.filter((m) => m.pts > 0), fall = others.filter((m) => m.pts < 0);
const bridge = {
  unit: 'IHSG points',
  start: { label: label(prior.date), value: prior.close },
  end: { label: label(daily.at(-1).date), value: daily.at(-1).close },
  steps: [
    ...five.map((m) => ({ name: m.t, v: r(m.pts, 3) })),
    { name: `${rise.length} others`, sub: 'added', v: r(sumPts(rise), 3), count: rise.length },
    { name: `${fall.length} others`, sub: 'took away', v: r(sumPts(fall), 3), count: fall.length },
  ],
};
const stepSum = bridge.steps.reduce((a, s) => a + s.v, 0);
if (Math.abs(stepSum - total) > 0.01) throw new Error('The bridge does not add to the week');
const movers = [...byPts.slice(0, 8), ...byPts.slice(-6)].map((m) => ({ ticker: m.t, points: r(m.pts, 2) }));

const pick = (ts) => ts.map((t) => { const m = members.find((x) => x.t === t); if (!m) throw new Error(`${t} is not an IHSG member`); return m; });
const miners = pick(['AMMN', 'MDKA', 'MBMA', 'ANTM', 'INCO', 'TINS', 'EMAS']);
const msciOut = pick(['BRPT', 'BRMS']);
const msciStay = pick(['BBCA', 'BBRI', 'BMRI', 'TLKM', 'ASII', 'BBNI', 'UNTR']);
const smallOut = pick(['AVIA', 'CTRA', 'EMTK', 'JSMR', 'RAJA', 'WIFI']);
const minerRows = [...miners].sort((a, b) => b.pts - a.pts).map((m) => ({ ticker: m.t, points: r(m.pts, 2) }));

// Sector indices (weekly page 7), names in plain English.
const sectorName = { 'Properties & Real Estate': 'Property', 'Transportation & Logistic': 'Transport and logistics', 'Consumer Non-Cyclicals': 'Consumer non-cyclicals', 'Consumer Cyclicals': 'Consumer cyclicals', 'Basic Materials': 'Basic materials', Infrastructures: 'Infrastructure' };
const sectors = pages.indices.sectors.map(([n, , w]) => ({ name: sectorName[n] || n, weekly: w })).sort((a, b) => b.weekly - a.weekly);

// Global week (weekly page 8), on finished Friday closes. IDX prints the table before India, Europe and the Americas close,
// so scripts/world-index-closes.mjs takes those closes from the next table. The US row is FRED's S&P 500.
const fred = world.fred.series, fd = world.days;
const sp = [...fred.SP500.slice(0, 5), r(world.sp500Close20261204.value, 2)];
fd.slice(0, 5).forEach((d, i) => { if (fred.SP500[i] === null) throw new Error(`FRED SP500 missing ${d}`); });
const spWeek = pct(sp[0], sp[5]);
const shortName = { 'South Korea': 'South Korea, KOSPI', Taiwan: 'Taiwan, TAIEX', Australia: 'Australia, All Ords', Japan: 'Japan, Nikkei 225', UK: 'UK, FTSE 100', France: 'France, CAC 40', Thailand: 'Thailand, SET', Canada: 'Canada, TSX', Germany: 'Germany, DAX', Indonesia: 'Indonesia, IHSG', India: 'India, Sensex', Vietnam: 'Vietnam, VN-Index', China: 'China, Shanghai', Singapore: 'Singapore, STI', Malaysia: 'Malaysia, KLCI', Philippines: 'Philippines, PSEi', 'Hong Kong': 'Hong Kong, Hang Seng', Brazil: 'Brazil, Ibovespa' };
const closed = new Map(worldWeek('2026-12-04').map((row) => [row.country, row]));
const globalWeek = pages.global.rows.filter(([c]) => c !== 'US').map(([c, , a, b, w]) => {
  if (Math.abs(pct(a, b) - w) > 0.006) throw new Error(`${c}: printed ${w} against ${pct(a, b)}`);
  const done = closed.get(c === 'South Korea' ? 'Korea' : c);
  if (!done || done.from !== a || done.printed !== w) throw new Error(`${c}: the world table differs from the page reading`);
  return { name: shortName[c] || c, weekly: done.final };
});
globalWeek.push({ name: 'United States, S&P 500', weekly: r(spWeek, 2) });
globalWeek.sort((a, b) => b.weekly - a.weekly);

const usCloses = fd.map((d, i) => ({ date: d, label: label(d), close: sp[i] }));
const lo = world.longhandOffice.closes;
const fundName = { XLE: 'Energy', XLU: 'Utilities', XLB: 'Materials', XLV: 'Health care', XLRE: 'Real estate', XLK: 'Technology', XLY: 'Consumer discretionary', XLP: 'Consumer staples', XLF: 'Financials' };
const usSectors = Object.keys(fundName).map((f) => ({ name: fundName[f], fund: f, weekly: r(pct(lo[f]['2026-11-27'], lo[f]['2026-12-04']), 2) })).sort((a, b) => b.weekly - a.weekly);
const usIdx = { 'S&P 500': sp, 'Nasdaq Composite': fred.NASDAQCOM, 'Nasdaq 100': fred.NASDAQ100, 'Dow Jones Industrial Average': fred.DJIA };
const usWeek = Object.fromEntries(Object.entries(usIdx).map(([k, v]) => [k, { from: v[0], to: v[5], week: r(pct(v[0], v[5]), 2), friday: r(pct(v[4], v[5]), 2) }]));

// Wall Street day tickets: closes and changes from FRED and the 4 December close, the 10-year from the Treasury curve
// (Friday's row read from the Treasury's HTML table before it reached the CSV). The notes come from the AP market stories, with stock moves from the office closes.
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const usNotes = {
  '2026-11-30': 'Chip and storage stocks led. Broadcom +3.8%, Micron +6.7%. More S&P 500 stocks fell than rose',
  '2026-12-01': 'Nvidia +2.7% as Jensen Huang faced House committees. Strong factory and job openings data and a jump in oil lifted the 10-year above 5%',
  '2026-12-02': 'Nvidia −3.2% after lawmakers called Huang evasive. Most stocks rose and the Dow gained 321.99 points',
  '2026-12-03': 'An NSA warning on AI and encryption sent bitcoin below $52,000. Cybersecurity stocks jumped',
  '2026-12-04': 'Nvidia −7.8% on reports of a delayed quarterly filing and of OpenAI missing revenue targets. Broadcom −7.8%, AMD −8%. Payrolls fell 6,000 and the 10-year eased to 5.01%',
};
const curve = world.treasury.yieldCurve.rows;
const usDays = fd.slice(1).map((d, j) => {
  const i = j + 1, y = curve[d];
  if (y && fred.DGS10[i] != null && y['10Y'] !== fred.DGS10[i]) throw new Error(`10-year on ${d}: Treasury ${y['10Y']} against FRED ${fred.DGS10[i]}`);
  return { date: d, label: label(d), weekday: weekdays[new Date(`${d}T00:00:00Z`).getUTCDay()], sp: sp[i], spPct: r(pct(sp[i - 1], sp[i]), 2), nasdaqPct: r(pct(fred.NASDAQCOM[i - 1], fred.NASDAQCOM[i]), 2), dowPct: r(pct(fred.DJIA[i - 1], fred.DJIA[i]), 2), y10: y ? y['10Y'] : null, note: usNotes[d] };
});
const megaName = { GOOGL: 'Alphabet', TSLA: 'Tesla', AVGO: 'Broadcom', AMZN: 'Amazon', META: 'Meta', AAPL: 'Apple', NVDA: 'Nvidia', MSFT: 'Microsoft' };
const usMega = Object.keys(megaName).map((t) => ({ name: megaName[t], ticker: t, weekly: r(pct(lo[t]['2026-11-27'], lo[t]['2026-12-04']), 2) })).sort((a, b) => b.weekly - a.weekly);

const sankey = {
  unit: 'Rp tn', columns: ['Seller', 'Who traded with whom', 'Buyer'], measure: 'Value traded',
  description: "Ribbons show the week's trading value, from the seller's side, through the type of pair, to the buyer's side.",
  keys: [{ tone: 'hsc', label: 'Foreign side' }, { tone: 'other', label: 'Local side' }],
  unitNote: 'Figures are value traded from 30 November to 4 December, in Rp tn',
  calculation: "IDX's weekly page 2 gives value by seller and buyer type for each day. Foreign buying is foreign to foreign plus local to foreign. Foreign selling is foreign to foreign plus foreign to local.",
  nodes: [
    { id: 'fsell', label: 'Foreign sellers', col: 0, tone: 'hsc' }, { id: 'dsell', label: 'Local sellers', col: 0, tone: 'other' },
    { id: 'ff', label: 'Foreign to foreign', col: 1, tone: 'hsc' }, { id: 'fd', label: 'Foreign to local', col: 1 }, { id: 'df', label: 'Local to foreign', col: 1 }, { id: 'dd', label: 'Local to local', col: 1, tone: 'other' },
    { id: 'fbuy', label: 'Foreign buyers', col: 2, tone: 'hsc' }, { id: 'dbuy', label: 'Local buyers', col: 2, tone: 'other' },
  ],
  links: [
    { source: 'fsell', target: 'ff', value: wk.ff / 1000, tone: 'hsc' }, { source: 'fsell', target: 'fd', value: wk.fd / 1000, tone: 'hsc' },
    { source: 'dsell', target: 'df', value: wk.df / 1000, tone: 'other' }, { source: 'dsell', target: 'dd', value: wk.dd / 1000, tone: 'other' },
    { source: 'ff', target: 'fbuy', value: wk.ff / 1000, tone: 'hsc' }, { source: 'df', target: 'fbuy', value: wk.df / 1000, tone: 'hsc' },
    { source: 'fd', target: 'dbuy', value: wk.fd / 1000, tone: 'other' }, { source: 'dd', target: 'dbuy', value: wk.dd / 1000, tone: 'other' },
  ],
};

// ---------- Derived figures used in the prose and tables ----------
const up = members.filter((m) => m.pct > 0).length, down = members.filter((m) => m.pct < 0).length, flat = members.length - up - down;
const sorted = members.map((m) => m.pct).sort((a, b) => a - b), median = sorted[Math.floor(sorted.length / 2)];
const b = pages.breadthWeekly, allUp = b.up0to2 + b.upAbove2, allDown = b.downBelow2 + b.down0to2, allN = allUp + allDown + b.unchanged;
const usdPct = ((daily.at(-1).close / prior.close) / (daily.at(-1).biUsdIdr / prior.jisdor) - 1) * 100;
const facts = {
  ihsg: { from: prior.close, to: daily.at(-1).close, pts: r(total, 3), pct: r(pct(prior.close, daily.at(-1).close), 2), usdPct: r(usdPct, 2), high: Math.max(...daily.map((d) => d.high)), low: Math.min(...daily.map((d) => d.low)), lowestClose: Math.min(...daily.map((d) => d.close)), highestClose: Math.max(...daily.map((d) => d.close)) },
  jisdor: { from: prior.jisdor, to: daily.at(-1).biUsdIdr, pct: r(pct(prior.jisdor, daily.at(-1).biUsdIdr), 2), max: Math.max(...daily.map((d) => d.biUsdIdr)) },
  foreign: { weekNetBn: r(daily.reduce((a, d) => a + d.officialNetBn, 0), 2), printed: market.weekly.officialNetBn.thisWeek, buyDays: daily.filter((d) => d.officialNetBn > 0).length, ytdBn: daily.at(-1).ytdNetBn },
  pairs: { ...wk, ff30Share: r((pairs[0].ff / wk.ff) * 100, 1), foreignBuyTn: comp.foreignBuy / 1000, foreignSellTn: comp.foreignSell / 1000 },
  members: { n: members.length, up, down, flat, median: r(median, 2), upShare: r((up / members.length) * 100, 1) },
  five: { names: five.map((m) => `${m.t} ${r(m.pts, 3)}`), pts: r(sumPts(five), 3), share: r((sumPts(five) / total) * 100, 2) },
  othersRise: { n: rise.length, pts: r(sumPts(rise), 3) }, othersFall: { n: fall.length, pts: r(sumPts(fall), 3) },
  allRisers: r(sumPts(members.filter((m) => m.pts > 0)), 3), allFallers: r(sumPts(members.filter((m) => m.pts < 0)), 3),
  miners: { pts: r(sumPts(miners), 3), share: r((sumPts(miners) / total) * 100, 1), foreignEstBn: r(miners.reduce((a, m) => a + m.f, 0), 2), list: miners.map((m) => `${m.t} ${r(m.pts, 3)} pts ${r(m.pct, 2)}% f ${m.f}`) },
  msciOut: { pts: r(sumPts(msciOut), 3), foreignEstBn: r(msciOut.reduce((a, m) => a + m.f, 0), 2), list: msciOut.map((m) => `${m.t} ${r(m.pts, 3)} pts ${r(m.pct, 2)}% f ${m.f} value ${m.value}`) },
  msciStay: { pts: r(sumPts(msciStay), 3), foreignEstBn: r(msciStay.reduce((a, m) => a + m.f, 0), 2), list: msciStay.map((m) => `${m.t} ${r(m.pts, 3)} pts ${r(m.pct, 2)}% f ${m.f}`) },
  smallOut: smallOut.map((m) => `${m.t} ${r(m.pct, 2)}% pts ${r(m.pts, 3)} f ${m.f}`),
  memberForeignEstBn: r(members.reduce((a, m) => a + m.f, 0), 2),
  allMarket: { n: allN, up: allUp, down: allDown, flat: b.unchanged, upShare: r((allUp / allN) * 100, 1), downShare: r((allDown / allN) * 100, 1) },
  flowless: { liquidBn: flow.totals.foreignNetBn, allBn: flow.totals.allStocksForeignNetBn, gapBn: r(flow.totals.allStocksForeignNetBn - market.weekly.officialNetBn.thisWeek, 2) },
  value: { avgBn: market.weekly.avgDailyValueBn, rg30Tn: days[0].valueTn, rgAvgTn: r(days.reduce((a, d) => a + d.valueTn, 0) / 5, 2) },
  us: usWeek, nvda: { week: r(pct(lo.NVDA['2026-11-27'], lo.NVDA['2026-12-04']), 2), friday: r(pct(lo.NVDA['2026-12-03'], lo.NVDA['2026-12-04']), 2) }, msft: { week: r(pct(lo.MSFT['2026-11-27'], lo.MSFT['2026-12-04']), 2) },
  nikkei: { week: r(pct(fred.NIKKEI225[0], fred.NIKKEI225[5]), 2), friday: r(pct(fred.NIKKEI225[4], fred.NIKKEI225[5]), 2) },
  vix: { from: fred.VIXCLS[0], to: fred.VIXCLS[4] }, dgs10: { from: fred.DGS10[0], to: fred.DGS10[4] }, dgs2: { from: fred.DGS2[0], to: fred.DGS2[4] },
  sectorsTop: sectors.slice(0, 3), sectorsBottom: sectors.slice(-3),
  idx: Object.fromEntries(pages.indices.featured.map(([n, c, w]) => [n, w])),
};

if (process.argv.includes('--facts')) { console.log(JSON.stringify(facts, null, 1)); process.exit(0); }

const p = new URL('weekly/2026-12-04.json', root);
if (!existsSync(p)) throw new Error('Write weekly/2026-12-04.json first');
const edition = JSON.parse(readFileSync(p, 'utf8'));
edition.observations = {
  closes, foreignFlow, jisdor, days, bridge, movers, minerRows, sectors, globalWeek, usCloses, usSectors, sankey,
  units: { note: 'IHSG members on 4 December: ticker, IHSG points over the week, price change from 27 November, estimated foreign net in Rp bn', rows },
  usDays, usMega,
};
writeFileSync(p, JSON.stringify(edition, null, 1) + '\n');
console.log(`closes ${closes.length}, days ${days.length}, units ${rows.length}, bridge ${bridge.steps.length} steps, global ${globalWeek.length}, US sectors ${usSectors.length}`);
