// Builds weekly/markets-2026-11.json: seven markets from 30 October to 30 November 2026, with the Friday closes between.
// Asia: IDX weekly global table (page 8), whose Asian readings chain week to week (each "last week"
// equals the previous file's "this week"), so they are Friday closes. The 27 November readings were
// read from the rendered page image of ws_261127.pdf and are typed below. The 30 November Asian closes are from
// IDX daily statistics ds_261130.pdf page 7 (collected at 16.00 Jakarta time, after those markets closed), frozen in
// weekly/idx-day-2026-11-30.json. Each chains with the 27 November reading by its printed daily change.
// Europe: Euro Stoxx 50 from STOXX's history file. United States: FRED (DJIA, NASDAQ100, NASDAQCOM, SP500), with the
// closes FRED had not published when read: the S&P 500 on 30 November from Longhand Office, and the two Nasdaq indices
// on 30 November from Nasdaq's own index quote (nasdaq-2026-11-30.json).
// Currencies: ECB euro reference rates, crossed through the dollar. TWD: FRED H.10 (DEXTAUS).
// Run from the repository root: node scripts/build-markets-2026-11.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const file = (p) => readFileSync(new URL(p, root));
const json = (p) => JSON.parse(file(p));
// Hash with line endings normalised, so a Windows checkout and CI agree.
const sha = (p) => createHash('sha256').update(file(p).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex');
const src = 'weekly/sources-2026-11/';

// IDX page 8, 23 to 27 November 2026, "This Week" column, read from the image.
const idx1127 = { Indonesia: 5338.46, Taiwan: 39308.08, Japan: 58711.11, Korea: 4915.68, China: 3606.49 };
const weekFiles = ['2026-11-06', '2026-11-13', '2026-11-20'];
function idxPath(country) {
  const pts = [];
  weekFiles.forEach((w, i) => {
    const g = json(`weekly/market-${w}.json`).globalComparison;
    const ci = g.columns.indexOf('country');
    const row = g.rows.find((r) => r[ci] === country);
    const last = row[row.length - 3], close = row[row.length - 2];
    if (i === 0) pts.push({ date: '2026-10-30', close: last });
    else if (Math.abs(pts.at(-1).close - last) > 0.005) throw new Error(`${country} does not chain in ${w}`);
    pts.push({ date: w, close });
  });
  pts.push({ date: '2026-11-27', close: idx1127[country] });
  pts.push({ date: END, close: day.worldTable[country] });
  return pts;
}
const csv = (name) => Object.fromEntries(file(src + name).toString().trim().split('\n').slice(1).map((l) => l.split(',')).filter((r) => r[1]).map((r) => [r[0], +r[1]]));
const END = '2026-11-30';
const day = json('weekly/idx-day-2026-11-30.json');
// The Friday closes, then the last trading day of the month.
const fridays = ['2026-10-30', '2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27', END];
const fredPath = (name) => fridays.map((d) => ({ date: d, close: csv(name)[d] })).filter((p) => p.close !== undefined);
const stoxx = Object.fromEntries(file(src + 'sx5e.txt').toString().trim().split('\n').slice(1).map((l) => l.split(';')).map((r) => [r[0].split('.').reverse().join('-'), +r[2]]));

// ECB reference rates, units per euro. Currency per dollar = (currency per euro) / (dollars per euro).
const ecb = {};
for (const line of file(src + 'ecb.csv').toString().trim().split('\n').slice(1)) {
  const cells = line.split(',');
  const header = file(src + 'ecb.csv').toString().split('\n')[0].split(',');
  const at = (k) => cells[header.indexOf(k)];
  (ecb[at('TIME_PERIOD')] ||= {})[at('CURRENCY')] = +at('OBS_VALUE');
}
const perUsd = (ccy, d) => (ccy === 'EUR' ? 1 / ecb[d].USD : ecb[d][ccy] / ecb[d].USD);
const fx = (ccy) => ccy && { pair: `${ccy} per USD`, from: +perUsd(ccy, '2026-10-30').toFixed(4), to: +perUsd(ccy, END).toFixed(4), source: 'ECB euro reference rates, crossed through USD' };
const twd = csv('DEXTAUS.csv');
const twdLast = Object.keys(twd).filter((d) => d <= END).sort().at(-1);

const markets = [
  { id: 'id', name: 'Indonesia', index: 'IHSG', path: idxPath('Indonesia'), fx: null, source: 'IDX weekly statistics, page 8' },
  { id: 'tw', name: 'Taiwan', index: 'TAIEX', path: idxPath('Taiwan'), fx: { pair: 'TWD per USD', from: twd['2026-10-30'], to: twd[twdLast], toDate: twdLast, source: `FRED DEXTAUS (Federal Reserve H.10), latest published ${twdLast}` }, source: 'IDX weekly statistics, page 8' },
  { id: 'kr', name: 'South Korea', index: 'KOSPI', path: idxPath('Korea'), fx: fx('KRW'), source: 'IDX weekly statistics, page 8' },
  { id: 'jp', name: 'Japan', index: 'Nikkei 225', path: idxPath('Japan'), fx: fx('JPY'), source: 'IDX weekly statistics, page 8' },
  { id: 'cn', name: 'China', index: 'Shanghai Composite', path: idxPath('China'), fx: fx('CNY'), source: 'IDX weekly statistics, page 8' },
  { id: 'eu', name: 'Euro area', index: 'Euro Stoxx 50', path: fridays.map((d) => ({ date: d, close: stoxx[d] })), fx: fx('EUR'), source: 'STOXX history file h_3msx5e.txt' },
  // The S&P 500 is the US headline. FRED had not published 30 November when read, so that close is from Longhand Office.
  { id: 'us', name: 'United States', index: 'S&P 500', path: fridays.map((d) => ({ date: d, close: { ...csv('SP500-longhand-office.csv'), ...csv('SP500.csv') }[d] })), fx: null, source: 'FRED SP500, 30 November from Longhand Office' },
];
// Indonesia's 30 October, 27 November and 30 November closes at three decimals from IDX daily statistics.
markets[0].path[0].close = 5057.05; markets[0].path[4].close = 5338.457; markets[0].path.at(-1).close = day.daily.close;
for (const m of markets) {
  const a = m.path[0].close, b = m.path.at(-1).close;
  m.monthPct = +((b / a - 1) * 100).toFixed(2);
  m.rebased = m.path.map((p) => ({ date: p.date, value: +(p.close / a * 100).toFixed(3) }));
  // Dollar returns from the raw ratios, not from the rounded percentages.
  if (m.fx) { m.fx.movePct = +((m.fx.to / m.fx.from - 1) * 100).toFixed(2); m.usdPct = +(((b / a) / (m.fx.to / m.fx.from) - 1) * 100).toFixed(2); }
}
const jisdor = { from: 18138, to: day.daily.biUsdIdr, source: 'Bank Indonesia JISDOR, as printed on IDX daily statistics page 1 (USD/IDR BI)' };
markets[0].fx = { pair: 'IDR per USD', from: jisdor.from, to: jisdor.to, movePct: +((jisdor.to / jisdor.from - 1) * 100).toFixed(2), source: jisdor.source };
markets[0].usdPct = +(((markets[0].path.at(-1).close / markets[0].path[0].close) / (jisdor.to / jisdor.from) - 1) * 100).toFixed(2);

// The other US indices run from 30 October to 30 November: FRED, and Nasdaq's quote where FRED had not published.
const usNames = { DJIA: 'Dow Jones', NASDAQCOM: 'Nasdaq Composite', NASDAQ100: 'Nasdaq 100' };
const nq = json(src + 'nasdaq-2026-11-30.json').quotes;
const nasdaq = { NASDAQ100: { [nq.NDX.date]: nq.NDX.close }, NASDAQCOM: { [nq.COMP.date]: nq.COMP.close } };
for (const [s, k] of [['NASDAQ100', 'NDX'], ['NASDAQCOM', 'COMP']]) if (csv(`${s}.csv`)['2026-11-27'] !== nq[k].previousClose) throw new Error(`${s} 27 November does not match Nasdaq's previous close`);
const usExtra = ['NASDAQ100', 'NASDAQCOM', 'DJIA'].map((s) => {
  const c = { ...(nasdaq[s] || {}), ...csv(`${s}.csv`) }, last = Object.keys(c).filter((d) => d <= END).sort().at(-1), a = c['2026-10-30'];
  return { series: s, index: usNames[s], from: a, to: c[last], toDate: last, pct: +((c[last] / a - 1) * 100).toFixed(2) };
});
const out = {
  note: 'Seven markets, 30 October to 30 November 2026, with the Friday closes between. Asian closes are IDX\'s readings. Returns are price returns in local currency. Dollar returns divide by the currency move and leave out dividends and costs.',
  files: Object.fromEntries(['SP500.csv', 'SP500-longhand-office.csv', 'NASDAQCOM.csv', 'NASDAQ100.csv', 'nasdaq-2026-11-30.json', 'DJIA.csv', 'sx5e.txt', 'ecb.csv', 'DEXTAUS.csv'].map((f) => [f, sha(src + f)])),
  idxPage8Nov27: idx1127,
  idxDailyNov30: day.worldTable,
  markets,
  usExtra,
};
writeFileSync(new URL('weekly/markets-2026-11.json', root), JSON.stringify(out, null, 1) + '\n');
for (const m of markets) console.log(m.name.padEnd(14), m.index.padEnd(19), `${m.monthPct}%`, m.fx ? `fx ${m.fx.movePct}% usd ${m.usdPct}%` : '');
console.log(usExtra.map((u) => `${u.series} ${u.pct}% to ${u.toDate}`).join(' | '));
