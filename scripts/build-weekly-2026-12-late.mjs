// Fills the observations of weekly/2026-12-11.json and weekly/2026-12-18.json from the frozen files, so no chart value is
// typed by hand, and prints the derived figures the prose uses.
// Run from the repository root after any change to the frozen files:
//   node scripts/build-weekly-2026-12-late.mjs 2026-12-11          fills the edition
//   node scripts/build-weekly-2026-12-late.mjs 2026-12-11 --facts  only prints the figures
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(read(p));
const label = (d) => `${Number(d.slice(8))} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(d.slice(5, 7)) - 1]}`;
const weekday = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
const r = (v, d) => +v.toFixed(d);
const pct = (a, b) => (b / a - 1) * 100;
const must = (ok, what) => { if (!ok) throw new Error(what); };

const week = process.argv[2];
const PRIOR = { '2026-12-11': '2026-12-04', '2026-12-18': '2026-12-11' };
must(PRIOR[week], 'Give the week: 2026-12-11 or 2026-12-18');
const before = json(`weekly/market-${PRIOR[week]}.json`), market = json(`weekly/market-${week}.json`), pages = json(`weekly/idx-week-pages-${week}.json`);
const flow = json(`weekly/flowless-${week}.json`), world = json(`weekly/world-${week}.json`), band = json('weekly/ihsg-weekly-moves-2026.json');
const last = before.daily.at(-1), prior = { date: last.date, close: last.close, jisdor: last.biUsdIdr }, daily = market.daily;

// IDX closes chain from last week's close, and JISDOR equals IDX's own USD/IDR line every day.
daily.forEach((d, i) => must(Math.abs(d.previous - (i ? daily[i - 1].close : prior.close)) < 0.0015, `Closes do not chain on ${d.date}`));
const jis = Object.fromEntries(world.jisdor.rows);
must(jis[prior.date] === prior.jisdor, 'JISDOR differs on the prior close');
daily.forEach((d) => must(jis[d.date] === d.biUsdIdr, `JISDOR differs on ${d.date}`));

const closes = [{ date: prior.date, close: prior.close, label: label(prior.date) }, ...daily.map((d) => ({ date: d.date, close: d.close, label: label(d.date) }))];
const foreignFlow = daily.map((d) => ({ date: d.date, netBn: d.officialNetBn, label: label(d.date) }));
const jisdor = [{ date: prior.date, rate: prior.jisdor }, ...daily.map((d) => ({ date: d.date, rate: d.biUsdIdr }))];

const pairs = pages.investors.pairsBn.rows.map(([date, ff, df, fd, dd]) => ({ date, ff, df, fd, dd }));
pairs.forEach((p, i) => must(Math.abs(p.df - p.fd - daily[i].officialNetBn) <= 1.5, `Pairs on ${p.date} do not give the net`));
const sum = (k) => pairs.reduce((a, p) => a + p[k], 0), wk = { ff: sum('ff'), df: sum('df'), fd: sum('fd'), dd: sum('dd') }, comp = pages.investors.composition;
[[wk.ff + wk.df, comp.foreignBuy], [wk.ff + wk.fd, comp.foreignSell], [wk.df + wk.dd, comp.domesticSell], [wk.fd + wk.dd, comp.domesticBuy]].forEach(([a, b]) => must(Math.abs(a - b) <= 3, `Pairs ${a} against composition ${b}`));

const dayNotes = {
  '2026-12-11': { '2026-12-11': 'Seoul fell 5.36%, Taipei 5.31%. One block of SOHO shares was Rp1,833.75bn of the foreign figure' },
  '2026-12-18': { '2026-12-15': 'The low of the week, 5,029.603, and a JISDOR record', '2026-12-16': 'Bank Indonesia raised its rate to 6.25% in the afternoon', '2026-12-17': 'Another JISDOR record', '2026-12-18': 'BBCA, BBRI, BMRI and TLKM made most of the gain' },
}[week];
const days = daily.map((d, i) => ({ date: d.date, label: label(d.date), weekday: weekday(d.date), close: d.close, changePct: d.changePct, high: d.high, low: d.low, netBn: d.officialNetBn, valueTn: r(d.markets.RG.valueIdr / 1e12, 2), jisdor: d.biUsdIdr, ffTn: r(pairs[i].ff / 1000, 2), ...(dayNotes[d.date] ? { note: dayNotes[d.date] } : {}) }));

// Every IHSG member: points over the week and each day, price change, estimated regular-market foreign net.
const csv = read(`weekly/idx-week-stocks-${week}.csv`).trim().split(/\r?\n/), head = csv[0].split(',');
const members = csv.slice(1).map((l) => Object.fromEntries(l.split(',').map((v, i) => [head[i], i ? Number(v || 0) : v])));
const rows = members.map((m) => [m.ticker, r(m.pts, 3), r(m.pct, 2), r(m.foreignEstBn, 2)]);
const total = daily.at(-1).close - prior.close, sumPts = (ms, k = 'pts') => ms.reduce((a, m) => a + m[k], 0);
must(Math.abs(sumPts(members) - total) < 0.02, `Stock points ${sumPts(members)} do not add to the week ${total}`);
const byPts = [...members].sort((a, b) => b.pts - a.pts);
// The bridge names the five stocks that did most in the week's own direction. In a flat week it names three at each end.
const flatWeek = Math.abs(total) < 10;
const named = flatWeek ? [...byPts.slice(0, 4), ...byPts.slice(-3).reverse()] : total < 0 ? byPts.slice(-5).reverse() : byPts.slice(0, 5);
const others = members.filter((m) => !named.includes(m)), rise = others.filter((m) => m.close > m.prevClose), fall = others.filter((m) => m.close < m.prevClose);
const bridge = {
  unit: 'IHSG points', start: { label: label(prior.date), value: prior.close }, end: { label: label(week), value: daily.at(-1).close },
  steps: [...named.map((m) => ({ name: m.ticker, v: r(m.pts, 3) })), { name: `${rise.length} others`, sub: 'added', v: r(sumPts(rise), 3), count: rise.length }, { name: `${fall.length} others`, sub: 'took away', v: r(sumPts(fall), 3), count: fall.length }],
};
const slack = r(total - bridge.steps.reduce((a, s) => a + s.v, 0), 3);
must(Math.abs(slack) < 0.02, `The bridge misses the week by ${slack}`);
bridge.steps.at(-1).v = r(bridge.steps.at(-1).v + slack, 3); // rounding of 520 stocks, at most 0.02 point
const ends = week === '2026-12-11' ? [5, 9] : [8, 8];
const movers = [...byPts.slice(0, ends[0]), ...byPts.slice(-ends[1])].map((m) => ({ ticker: m.ticker, points: r(m.pts, 2) }));

const sectorName = { 'Properties & Real Estate': 'Property', 'Transportation & Logistic': 'Transport and logistics', 'Consumer Non-Cyclicals': 'Consumer non-cyclicals', 'Consumer Cyclicals': 'Consumer cyclicals', 'Basic Materials': 'Basic materials', Infrastructures: 'Infrastructure', Healthcare: 'Health care' };
const sectors = pages.indices.sectors.map(([n, , w]) => ({ name: sectorName[n] || n, weekly: w })).sort((a, b) => b.weekly - a.weekly);

const fred = world.fred.series, fd = world.days, sp = fred.SP500;
const shortName = { 'South Korea': 'South Korea, KOSPI', Taiwan: 'Taiwan, TAIEX', Australia: 'Australia, All Ords', Japan: 'Japan, Nikkei 225', UK: 'UK, FTSE 100', France: 'France, CAC 40', Thailand: 'Thailand, SET', Canada: 'Canada, TSX', Germany: 'Germany, DAX', Indonesia: 'Indonesia, IHSG', India: 'India, Sensex', Vietnam: 'Vietnam, VN-Index', China: 'China, Shanghai', Singapore: 'Singapore, STI', Malaysia: 'Malaysia, KLCI', Philippines: 'Philippines, PSEi', 'Hong Kong': 'Hong Kong, Hang Seng', Brazil: 'Brazil, Ibovespa' };
// IDX prints its global table on Friday afternoon. Markets still open then (India, Europe, the Americas) show a
// price before the close, and the 18 December table starts Thailand, Vietnam and the Philippines from an
// older close than IDX itself printed for 11 December. So the change runs from close to close across IDX's own
// tables: Asia-Pacific from one Friday table to the next, and the late markets from the "previous week" column
// of the next table, which holds their final close. A late market with no later table yet is left out.
const pagesOf = (w) => Object.fromEntries(json(`weekly/idx-week-pages-${w}.json`).global.rows.map((x) => [x[0], x]));
const LATE = ['India', 'Canada', 'Brazil', 'UK', 'Germany', 'France'], beforeTable = pagesOf(PRIOR[week]), nextTable = week === '2026-12-11' ? pagesOf('2026-12-18') : null;
const globalWeek = pages.global.rows.filter(([c]) => c !== 'US' && (nextTable || !LATE.includes(c))).map(([c, , a, b, w]) => {
  must(Math.abs(pct(a, b) - w) <= 0.0061, `${c}: printed ${w} against ${pct(a, b)}`);
  return { name: shortName[c] || c, weekly: LATE.includes(c) ? r(pct(a, nextTable[c][2]), 2) : r(pct(beforeTable[c][3], b), 2) };
});
globalWeek.push({ name: 'United States, S&P 500', weekly: r(pct(sp[0], sp[5]), 2) });
globalWeek.sort((a, b) => b.weekly - a.weekly);

const usCloses = fd.map((d, i) => ({ date: d, label: label(d), close: sp[i] })), lo = world.longhandOffice.closes, ch = (t) => r(pct(lo[t][PRIOR[week]], lo[t][week]), 2);
const fundName = { XLE: 'Energy', XLU: 'Utilities', XLB: 'Materials', XLV: 'Health care', XLRE: 'Real estate', XLK: 'Technology', XLY: 'Consumer discretionary', XLP: 'Consumer staples', XLF: 'Financials' };
const usSectors = Object.keys(fundName).map((f) => ({ name: fundName[f], fund: f, weekly: ch(f) })).sort((a, b) => b.weekly - a.weekly);
const megaName = { AVGO: 'Broadcom', META: 'Meta', AMZN: 'Amazon', AAPL: 'Apple', MSFT: 'Microsoft', GOOGL: 'Alphabet', NVDA: 'Nvidia', TSLA: 'Tesla' };
const usMega = Object.keys(megaName).map((t) => ({ name: megaName[t], ticker: t, weekly: ch(t) })).sort((a, b) => b.weekly - a.weekly);
const curve = world.treasury.yieldCurve;
const usDays = fd.slice(1).map((d, j) => ({ date: d, label: label(d), weekday: weekday(d), sp: sp[j + 1], spPct: r(pct(sp[j], sp[j + 1]), 2), nasdaqPct: r(pct(fred.NASDAQCOM[j], fred.NASDAQCOM[j + 1]), 2), dowPct: r(pct(fred.DJIA[j], fred.DJIA[j + 1]), 2), y10: curve[d]['10Y'], hy: fred.BAMLH0A0HYM2[j + 1], note: world.apNotes.days[d] }));

const span = `${Number(daily[0].date.slice(8))} to ${Number(week.slice(8))} December`;
const sankey = {
  unit: 'Rp tn', columns: ['Seller', 'Who traded with whom', 'Buyer'], measure: 'Value traded',
  description: "Ribbons show the week's trading value, from the seller's side, through the type of pair, to the buyer's side.",
  keys: [{ tone: 'hsc', label: 'Foreign side' }, { tone: 'other', label: 'Local side' }], unitNote: `Figures are value traded from ${span}, in Rp tn`,
  calculation: "IDX's weekly page 2 gives value by seller and buyer type for each day. Foreign buying is foreign to foreign plus local to foreign. Foreign selling is foreign to foreign plus foreign to local.",
  nodes: [{ id: 'fsell', label: 'Foreign sellers', col: 0, tone: 'hsc' }, { id: 'dsell', label: 'Local sellers', col: 0, tone: 'other' }, { id: 'ff', label: 'Foreign to foreign', col: 1, tone: 'hsc' }, { id: 'fd', label: 'Foreign to local', col: 1 }, { id: 'df', label: 'Local to foreign', col: 1 }, { id: 'dd', label: 'Local to local', col: 1, tone: 'other' }, { id: 'fbuy', label: 'Foreign buyers', col: 2, tone: 'hsc' }, { id: 'dbuy', label: 'Local buyers', col: 2, tone: 'other' }],
  links: [['fsell', 'ff', 'ff', 'hsc'], ['fsell', 'fd', 'fd', 'hsc'], ['dsell', 'df', 'df', 'other'], ['dsell', 'dd', 'dd', 'other'], ['ff', 'fbuy', 'ff', 'hsc'], ['df', 'fbuy', 'df', 'hsc'], ['fd', 'dbuy', 'fd', 'other'], ['dd', 'dbuy', 'dd', 'other']].map(([source, target, k, tone]) => ({ source, target, value: wk[k] / 1000, tone })),
};

// Official foreign net against our regular-market estimate, day by day. The estimate sums every listed stock's foreign
// shares bought less sold times that day's close.
const est = market.daily.map((d) => ({ date: d.date, v: market.regularEstimateBn?.[d.date] }));
must(est.every((e) => Number.isFinite(e.v)), 'market file needs regularEstimateBn');
must(Math.abs(est.reduce((a, e) => a + e.v, 0) - flow.totals.allStocksForeignNetBn) < 0.05, 'Daily estimates do not add to the week');
const flowSplit = daily.map((d, i) => ({ name: label(d.date), officialBn: d.officialNetBn, regularBn: est[i].v }));

const as = band.asOf[week], moves = band.moves.filter((m) => m.week <= week).map((m) => ({ week: m.week, label: label(m.week), pct: m.pct }));
const weekMoves = { week, p10: as.p10, p90: as.p90, current: moves.at(-1).pct, moves };
must(moves.length === as.weeks && Math.abs(weekMoves.current - pct(prior.close, daily.at(-1).close)) < 0.006, 'Weekly moves do not match the week');

const ic = market.indexCloses.rows, trip = (k) => ic.map((x) => r(pct(ic[0][k], x[k]), 2));
const roundTrip = { labels: ic.map((x) => `${weekday(x[0]).slice(0, 3)} ${label(x[0])}`), series: [{ name: 'IHSG', pct: closes.map((c) => r(pct(closes[0].close, c.close), 2)) }, { name: 'LQ45', pct: trip(1) }, { name: 'SMC Composite', pct: trip(2) }] };

const observations = { closes, foreignFlow, jisdor, days, bridge, movers, sectors, globalWeek, usCloses, usSectors, sankey, flowSplit, weekMoves, units: { note: `IHSG members on ${label(week)}: ticker, IHSG points over the week, price change, estimated regular-market foreign net in Rp bn`, rows }, usDays, usMega };
if (week === '2026-12-11') {
  const dm = Object.fromEntries(pages.dayMoves.rows.map(([p, , v]) => [p, v]));
  observations.front = [
    { place: 'New York', index: 'S&P 500', when: 'Thu 10 Dec', pct: usDays[3].spPct }, { place: 'Tokyo', index: 'Nikkei 225', when: 'Fri 11 Dec', pct: dm.Japan },
    { place: 'Seoul', index: 'KOSPI', when: 'Fri 11 Dec', pct: dm['South Korea'] }, { place: 'Taipei', index: 'TAIEX', when: 'Fri 11 Dec', pct: dm.Taiwan }, { place: 'Jakarta', index: 'IHSG', when: 'Fri 11 Dec', pct: dm.Indonesia },
    { place: 'New York', index: 'S&P 500', when: 'Fri 11 Dec', pct: usDays[4].spPct },
  ];
  must(Math.abs(pct(fred.NIKKEI225[4], fred.NIKKEI225[5]) - dm.Japan) < 0.006, 'Nikkei on 11 December differs from FRED');
} else {
  observations.roundTrip = roundTrip;
  observations.handovers = market.negotiated.map((n) => ({ ticker: n.ticker, day: label(n.date), seller: n.seller, buyer: n.buyer, sharePct: n.sharePct, valueBn: n.valueBn, tag: { BSDE: 'Control unchanged', HERO: 'Same parent, Jardine Matheson', RAJA: 'The controlling holder bought' }[n.ticker] }));
}

// ---------- Derived figures used in the prose and tables ----------
const g = (ts) => { const ms = ts.map((t) => { const m = members.find((x) => x.ticker === t); must(m, `${t} is not an IHSG member`); return m; }); return { pts: r(sumPts(ms), 3), fri: r(sumPts(ms, 'd5'), 3), thu: r(sumPts(ms, 'd4'), 3), foreignEstBn: r(ms.reduce((a, m) => a + m.foreignEstBn, 0), 2), shareOfWeek: r((sumPts(ms) / total) * 100, 2), shareOfFriday: r((sumPts(ms, 'd5') / daily.at(-1).change) * 100, 2), list: ms.map((m) => `${m.ticker} ${r(m.pts, 2)} pts ${r(m.pct, 2)}% fri ${r(m.d5, 2)} f ${m.foreignEstBn}`) }; };
const up = members.filter((m) => m.pct > 0).length, down = members.filter((m) => m.pct < 0).length, sorted = members.map((m) => m.pct).sort((a, b) => a - b), mid = sorted.length / 2;
const b = pages.breadthWeekly, allUp = b.up0to2 + b.upAbove2, allDown = b.downBelow2 + b.down0to2, allN = allUp + allDown + b.unchanged, official = market.weekly.officialNetBn;
const facts = {
  ihsg: { from: prior.close, to: daily.at(-1).close, pts: r(total, 3), pct: r(pct(prior.close, daily.at(-1).close), 2), usdPct: r(((daily.at(-1).close / prior.close) / (daily.at(-1).biUsdIdr / prior.jisdor) - 1) * 100, 2), high: Math.max(...daily.map((d) => d.high)), low: Math.min(...daily.map((d) => d.low)), lowestClose: Math.min(...daily.map((d) => d.close)), highestClose: Math.max(...daily.map((d) => d.close)), toThursday: r(pct(prior.close, daily[3].close), 2), fridayPts: daily.at(-1).change, lowToEndPct: r(pct(Math.min(...daily.map((d) => d.low)), daily.at(-1).close), 2) },
  jisdor: { from: prior.jisdor, to: daily.at(-1).biUsdIdr, pct: r(pct(prior.jisdor, daily.at(-1).biUsdIdr), 2) },
  foreign: { official: official.thisWeek, ytd: daily.at(-1).ytdNetBn, regular: flow.totals.allStocksForeignNetBn, gap: r(official.thisWeek - flow.totals.allStocksForeignNetBn, 2), liquid: flow.totals.foreignNetBn, friGap: r(daily[4].officialNetBn - est[4].v, 2), regularToThu: r(est.slice(0, 4).reduce((a, e) => a + e.v, 0), 2), officialToThu: r(daily.slice(0, 4).reduce((a, d) => a + d.officialNetBn, 0), 2), friShareRegular: r((est[4].v / flow.totals.allStocksForeignNetBn) * 100, 1) },
  pairs: { ...wk, foreignBuyTn: comp.foreignBuy / 1000, foreignSellTn: comp.foreignSell / 1000 },
  members: { n: members.length, up, down, flat: members.length - up - down, median: r(sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2, 2), downShare: r((down / members.length) * 100, 1), risers: r(sumPts(members.filter((m) => m.pts > 0)), 3), fallers: r(sumPts(members.filter((m) => m.pts < 0)), 3), fridayRisers: r(sumPts(members.filter((m) => m.d5 > 0), 'd5'), 2) },
  groups: { banks: g(['BBRI', 'BMRI', 'BBCA', 'BBNI']), barito: g(['TPIA', 'BRPT']), barito3: g(['TPIA', 'BRPT', 'BREN'].filter((t) => members.some((m) => m.ticker === t))), bumi: g(['BUMI', 'BRMS', 'ENRG', 'DEWA', 'VKTR']), friday4: g(['BBCA', 'BBRI', 'BMRI', 'TLKM']), raja: g(['RAJA', 'RATU']), named: g(named.map((m) => m.ticker)) },
  allMarket: { n: allN, up: allUp, down: allDown, flat: b.unchanged, upShare: r((allUp / allN) * 100, 1), downShare: r((allDown / allN) * 100, 1) },
  value: { avg: market.weekly.avgDailyValueBn, chg: r(pct(market.weekly.avgDailyValueBn.lastWeek, market.weekly.avgDailyValueBn.thisWeek), 2) },
  us: Object.fromEntries([['S&P 500', sp], ['Nasdaq Composite', fred.NASDAQCOM], ['Nasdaq 100', fred.NASDAQ100], ['Dow', fred.DJIA]].map(([k, v]) => [k, { to: v[5], days: v.slice(1).map((x, i) => r(pct(v[i], x), 2)), week: r(pct(v[0], v[5]), 2) }])),
  usStocks: Object.fromEntries(Object.keys(lo).map((t) => [t, ch(t)])), usSectors, sectors, globalWeek, band: as,
  roundTrip, bridge: bridge.steps, movers, flowSplit, usDays,
};
if (process.argv.includes('--facts')) { console.log(JSON.stringify(facts, null, 1)); process.exit(0); }

const p = new URL(`weekly/${week}.json`, root), edition = JSON.parse(readFileSync(p, 'utf8'));
edition.observations = observations;
writeFileSync(p, JSON.stringify(edition, null, 1) + '\n');
console.log(`${week}: closes ${closes.length}, units ${rows.length}, bridge ${bridge.steps.length} steps (slack ${slack}), global ${globalWeek.length}, weekly moves ${moves.length}`);
