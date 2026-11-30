import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// The November 2026 monthly edition (weekly/2026-11-27.json): frozen files reconcile with the edition,
// and every derived number in its prose is recomputed here.
const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url));
const read = (name) => JSON.parse(file(`weekly/${name}.json`));
const edition = read('2026-11-27');
const weeks = ['2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27'].map((w) => read(`market-${w}`));
const markets = read('markets-2026-11');
const rows = file('weekly/idx-month-stocks-2026-11-27.csv').toString().trim().split('\n').slice(1).map((l) => l.split(','))
  .map((r) => ({ t: r[0], p: +r[1], ret: r[2] === '' ? null : +r[2], f: +r[3], close0: +r[7], close1: +r[8] }));
const text = JSON.stringify(edition.sections) + JSON.stringify(edition.stats) + edition.deck;
const has = (fragment) => assert.ok(text.includes(fragment), `missing: ${fragment}`);
const fmt = (v, d = 2) => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const daily = weeks.flatMap((w) => w.daily);
const start = 5057.05, end = 5338.457;

test('the four frozen weeks chain into one November and match the edition', () => {
  weeks.forEach((w) => assert.ok(w.checks.length === 23 && w.checks.every((c) => c.ok)));
  assert.equal(daily.length, 20);
  assert.equal(daily[0].previous, start);
  daily.forEach((d, i) => {
    if (i) assert.equal(d.previous, daily[i - 1].close);
    assert.equal(edition.observations.closes[i + 1].close, d.close);
    assert.equal(edition.observations.foreignFlow[i].netBn, d.officialNetBn);
    assert.equal(edition.observations.jisdor[i + 1].rate, d.biUsdIdr);
  });
  assert.equal(daily.at(-1).close, end);
  assert.equal(weeks.at(-1).weekly.ihsg.thisWeek, end);
});

test('IHSG month, range and last-week call', () => {
  has(`${((end / start - 1) * 100).toFixed(2)}%`);
  has(fmt(end - start, 3));
  const low = daily.reduce((a, b) => (b.close < a.close ? b : a)), high = daily.reduce((a, b) => (b.close > a.close ? b : a));
  assert.equal(low.date, '2026-11-03'); has(fmt(low.close, 3));
  assert.equal(high.date, '2026-11-13'); has(fmt(high.close, 3));
  has(`${fmt(5344.406 - end, 3)} points short`);
});

test('every stock: concentration, breadth and the median', () => {
  assert.equal(rows.length, 522);
  rows.forEach((r) => { if (r.close0) assert.equal(((r.close1 / r.close0 - 1) * 100).toFixed(2).replace('-0.00', '0.00'), r.ret.toFixed(2)); });
  const five = ['BBCA', 'BBRI', 'ASII', 'BMRI', 'BBNI'].map((t) => rows.find((r) => r.t === t));
  const fivePts = five.reduce((a, r) => a + r.p, 0);
  has(fmt(fivePts, 3)); has(`${(fivePts / (end - start) * 100).toFixed(2)}%`); has(`+${fmt(fivePts, 2)} points`);
  has(fmt(end - start - fivePts, 3));
  const sorted = [...rows].sort((a, b) => b.p - a.p);
  assert.deepEqual(sorted.slice(0, 5).map((r) => r.t), ['BBCA', 'BBRI', 'ASII', 'BMRI', 'BBNI']);
  assert.deepEqual(sorted.slice(-4).reverse().map((r) => r.t), ['BRPT', 'AMMN', 'EMAS', 'TINS']);
  const up = rows.filter((r) => r.ret > 0).length, down = rows.filter((r) => r.ret < 0).length, flat = rows.filter((r) => r.ret === 0).length;
  assert.deepEqual([up, down, flat], [229, 207, 86]); has('229 rose, 207 fell and 86');
  const rets = rows.map((r) => r.ret).sort((a, b) => a - b);
  assert.equal(rets[Math.floor(rets.length / 2)], 0); assert.equal(rets[Math.floor((rets.length - 1) / 2)], 0);
  const topFlows = [...rows].sort((a, b) => Math.abs(b.f) - Math.abs(a.f)).slice(0, 12).map((r) => r.t);
  ['BBCA', 'ASII', 'TLKM', 'GOTO', 'BRPT', 'BBRI'].forEach((t) => assert.ok(topFlows.includes(t), t));
  const members = rows.reduce((a, r) => a + r.f, 0);
  has(`Rp${fmt(members)}bn of net selling`);
});

test('foreign flow for the month and by week', () => {
  const month = daily.reduce((a, d) => a + d.officialNetBn, 0);
  has(`Rp${fmt(month)}bn`); has(`Rp${fmt(Math.round(month), 0)}bn`);
  const byWeek = weeks.map((w) => w.daily.reduce((a, d) => a + d.officialNetBn, 0));
  has(`Rp${fmt(weeks[0].weekly.officialNetBn.thisWeek)}bn`); has(`Rp${fmt(byWeek[2])}bn`); has(`Rp${fmt(byWeek[3])}bn`);
  assert.equal(weeks[0].weekly.officialNetBn.thisWeek, -167.11);
  assert.equal(Math.max(...daily.map((d) => d.officialNetBn)), 1007.1);
});

test('sector and size indices chained over four weeks', () => {
  const chain = (get) => ((weeks.reduce((a, w) => a * (1 + get(w) / 100), 1) - 1) * 100).toFixed(2);
  has(`LQ45 rose ${chain((w) => w.sectorIndices.otherIndices.LQ45)}%`);
  has(`IDX30 ${chain((w) => w.sectorIndices.otherIndices.IDX30)}%`);
  has(`fell ${chain((w) => w.sectorIndices.otherIndices['IDX SMC Composite']).replace('-', '')}%`);
  const sec = Object.fromEntries(edition.observations.monthSectors.map((s) => [s.name, s.weekly]));
  for (const name of Object.keys(sec)) assert.equal(String(sec[name]), String(+chain((w) => w.sectorIndices.weeklyPct[name])));
  has(`Industrials rose ${sec.Industrials}%`); has(`Technology fell ${fmt(sec.Technology)}%`);
});

test('seven markets, currencies and dollar returns', () => {
  const by = Object.fromEntries(markets.markets.map((m) => [m.id, m]));
  for (const m of markets.markets) {
    const a = m.path[0].close, b = m.path.at(-1).close;
    assert.equal(m.monthPct, +((b / a - 1) * 100).toFixed(2));
    has(`${fmt(m.monthPct)}%`);
  }
  // Weekly moves named in the prose: market id and the week numbers (1 to 4) the text quotes.
  const week = (id, n) => fmt((by[id].path[n].close / by[id].path[n - 1].close - 1) * 100);
  for (const [id, ns] of Object.entries({ id: [1, 2, 3, 4], tw: [1, 3, 4], kr: [1, 3, 4], jp: [1, 3], cn: [3], eu: [3, 4], us: [3] })) ns.forEach((n) => has(`${week(id, n)}%`));
  for (const id of ['id', 'tw', 'kr', 'jp', 'cn', 'eu']) {
    const k = by[id], usd = ((k.path.at(-1).close / k.path[0].close) / (k.fx.to / k.fx.from) - 1) * 100;
    assert.equal(k.usdPct, +usd.toFixed(2)); has(`${fmt(k.usdPct)}%`);
  }
  assert.equal(by.id.fx.from, 18138); assert.equal(by.id.fx.to, daily.at(-1).biUsdIdr);
  has(`${fmt((18375 / 18138 - 1) * 100)}% weaker`);
  const rank = [...markets.markets].sort((a, b) => b.monthPct - a.monthPct).map((m) => m.id);
  assert.equal(rank[0], 'id'); assert.equal(rank.at(-1), 'kr');
  const usdRank = markets.markets.filter((m) => m.usdPct != null).sort((a, b) => b.usdPct - a.usdPct).map((m) => m.id);
  assert.equal(usdRank[0], 'id'); assert.equal(usdRank.at(-1), 'kr');
  has(`${fmt(markets.usExtra.find((u) => u.series === 'NASDAQ100').pct)}%`);
  const ndx = Object.fromEntries(file('weekly/sources-2026-11/NASDAQ100.csv').toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(',')));
  has(`Nasdaq 100 lost ${fmt((ndx['2026-11-20'] / ndx['2026-11-13'] - 1) * 100)}%`);
  // The other US indices: each to its last FRED close on or before 27 November (the S&P 500 stops on 25 November).
  const fred = (f) => Object.fromEntries(file(`weekly/sources-2026-11/${f}.csv`).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((r) => r[1]).map((r) => [r[0], +r[1]]));
  for (const [series, name] of [['SP500', 'S&P 500'], ['NASDAQCOM', 'Nasdaq Composite'], ['NASDAQ100', 'Nasdaq 100']]) {
    const c = series === 'SP500' ? { ...fred('SP500-longhand-office'), ...fred(series) } : fred(series), last = Object.keys(c).filter((d) => d <= '2026-11-27').sort().at(-1), v = (c[last] / c['2026-10-30'] - 1) * 100;
    const a = edition.observations.markets.find((m) => m.id === 'us').also.find((x) => x.index === name);
    assert.equal(a.pct, +v.toFixed(2), name); assert.equal(a.toDate, last, name); has(`${fmt(v)}%`);
  }
  // The Longhand Office closes (Yahoo data) match FRED on every day both have, and fill only 27 November.
  const fr = fred('SP500'), lo = fred('SP500-longhand-office');
  const shared = Object.keys(fr).filter((dd) => lo[dd] !== undefined);
  assert.ok(shared.length >= 21); shared.forEach((dd) => assert.equal(lo[dd], fr[dd], dd));
  assert.equal(fr['2026-11-27'], undefined); assert.equal(lo['2026-11-27'], 7297.49);
  assert.equal(edition.observations.markets.find((m) => m.id === 'us').also[0].toDate, '2026-11-27');
  has('The S&P 500 fell 3.73%');
});

test('Monday outlook: Wall Street since Jakarta last closed, and the November lean', () => {
  const csv = (f) => Object.fromEntries(file(`weekly/sources-2026-11/${f}`).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((r) => r[1]).map((r) => [r[0], +r[1]]));
  const ndx = csv('NASDAQ100.csv'), dji = csv('DJIA.csv');
  has(`Nasdaq 100 gained ${fmt((ndx['2026-11-27'] / ndx['2026-11-25'] - 1) * 100)}%`);
  has(`Dow ${fmt((dji['2026-11-27'] / dji['2026-11-25'] - 1) * 100)}%`);
  // For each Jakarta session, the Nasdaq 100 move between the last New York closes before it and before the previous session.
  const us = Object.keys(ndx).sort(), before = (d) => us.filter((x) => x < d).pop();
  const pairs = daily.map((d, i) => {
    const a = before(i ? daily[i - 1].date : '2026-10-30'), b = before(d.date);
    return a === b ? null : [(ndx[b] / ndx[a] - 1) * 100, d.changePct];
  }).filter(Boolean);
  assert.equal(pairs.length, 19);
  const same = pairs.filter(([u, j]) => Math.sign(u) === Math.sign(j)).length;
  assert.equal(same, 13); has('only 13 times');
  const big = pairs.filter(([u]) => u > 1);
  assert.equal(big.length, 4); assert.ok(big.every(([, j]) => j > 0)); has('the four Jakarta sessions');
  const n = pairs.length, mx = pairs.reduce((s, p) => s + p[0], 0) / n, my = pairs.reduce((s, p) => s + p[1], 0) / n;
  const cov = pairs.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0);
  const corr = cov / Math.sqrt(pairs.reduce((s, p) => s + (p[0] - mx) ** 2, 0) * pairs.reduce((s, p) => s + (p[1] - my) ** 2, 0));
  has(`a correlation of ${corr.toFixed(2)}`);
});

test('frozen source files are the ones recorded', () => {
  for (const [name, hash] of Object.entries(markets.files)) assert.equal(createHash('sha256').update(file(`weekly/sources-2026-11/${name}`).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex'), hash, name);
});

test('United States close-up: Dow points, S&P 500, sectors, size, yields', () => {
  const us = read('us-2026-11');
  const src = (f) => file(`weekly/sources-2026-11/${f}`).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(','));
  const csvOf = (f, col = 1) => Object.fromEntries(src(f).filter((r) => r[col] && r[col] !== 'N/A').map((r) => [r[0], +r[col]]));
  const P = {}; for (const [d, t, c] of src('longhand-office-us.csv')) (P[t] ||= {})[d] = +c;
  const A = '2026-10-30', B = '2026-11-27';
  const ret = (t) => (P[t][B] / P[t][A] - 1) * 100;
  // Dow: one divisor fits FRED every day, and the 30 point changes add to the index change.
  const djia = csvOf('DJIA.csv'), days = Object.keys(djia).filter((d) => d >= A && d <= B);
  const members = us.dow.stocks.map((s) => s.ticker);
  assert.equal(members.length, 30); assert.ok(members.includes('GOOGL') && !members.includes('VZ'));
  const divs = days.map((d) => members.reduce((a, t) => a + P[t][d], 0) / djia[d]);
  const D = divs.reduce((a, b) => a + b) / divs.length;
  assert.ok((Math.max(...divs) - Math.min(...divs)) / D < 1e-6);
  const pts = Object.fromEntries(members.map((t) => [t, (P[t][B] - P[t][A]) / D]));
  const sum = (ts) => ts.reduce((a, t) => a + pts[t], 0);
  assert.ok(Math.abs(sum(members) - (djia[B] - djia[A])) < 0.01);
  has(`lost ${fmt(djia[A] - djia[B])}`); has(`Dow Jones ${fmt((1 - djia[B] / djia[A]) * 100)}%`);
  has(`took ${fmt(-sum(['GS', 'CAT', 'UNH', 'NVDA']))} points off it`);
  has('Fifteen members rose and fifteen fell');
  assert.equal(members.filter((t) => ret(t) > 0).length, 15); assert.equal(members.filter((t) => ret(t) < 0).length, 15);
  const byPrice = [...members].sort((a, b) => P[b][A] - P[a][A]); assert.equal(byPrice[0], 'GS'); has(`$${fmt(P.GS[A])} on 30 October`);
  has(`fell ${fmt(-ret('GS'))}% and took ${fmt(-pts.GS)} points`); has(`Nvidia fell ${fmt(-ret('NVDA'))}%`); has(`took ${fmt(-pts.NVDA)}`);
  const sorted = [...members].sort((a, b) => pts[b] - pts[a]);
  assert.deepEqual(sorted.slice(0, 3), ['HD', 'SHW', 'MCD']); assert.deepEqual(sorted.slice(-4).reverse(), ['GS', 'CAT', 'UNH', 'NVDA']);
  us.dow.stocks.forEach((s) => assert.equal(s.points, +pts[s.ticker].toFixed(2)));
  // S&P 500: FRED with the Longhand Office close for 27 November.
  const sp = { ...csvOf('SP500-longhand-office.csv'), ...csvOf('SP500.csv') };
  has(`from ${fmt(sp[A])} to ${fmt(sp[B])}`); has(`fell ${fmt((1 - sp[B] / sp[A]) * 100)}% in November`);
  has(`down ${fmt((1 - sp['2026-11-20'] / sp[A]) * 100)}%`); has(`won back ${fmt((sp[B] / sp['2026-11-20'] - 1) * 100)}%`);
  const low = Object.entries(sp).filter(([d]) => d > A && d <= B).reduce((a, b) => (b[1] < a[1] ? b : a)); assert.equal(low[0], '2026-11-20');
  has(`20 November low of ${fmt(low[1])}`);
  const ndx = csvOf('NASDAQ100.csv');
  has(`the S&P 500 lost ${fmt((1 - sp['2026-11-20'] / sp['2026-11-13']) * 100)}%, the Nasdaq 100 ${fmt((1 - ndx['2026-11-20'] / ndx['2026-11-13']) * 100)}% and the Dow ${fmt((1 - djia['2026-11-20'] / djia['2026-11-13']) * 100)}%`);
  edition.observations.usCloses.forEach((r) => assert.equal(r.close, sp[r.date]));
  // Sector and size funds, large stocks.
  for (const [t, words] of [['XLK', 'technology fund lost'], ['XLE', 'energy fund'], ['XLY', 'consumer discretionary fund rose'], ['XLP', 'consumer staples']]) has(`${words} ${fmt(Math.abs(ret(t)))}%`);
  ['XLV', 'XLU', 'XLF'].forEach((t) => assert.ok(Math.abs(ret(t)) < 1.2, t));
  edition.observations.usSectors.forEach((s) => assert.equal(s.pct, +ret(s.ticker).toFixed(2)));
  const tbl = edition.sections.flatMap((s) => s.blocks).find((b) => /^Exhibit 12\./.test(b.caption || ''));
  tbl.rows.forEach(([t, , v]) => assert.equal(v, `${ret(t) > 0 ? '+' : '−'}${fmt(Math.abs(ret(t)))}%`, t));
  has(`smaller companies fell ${fmt(-ret('IWM'))}%, less than the Nasdaq 100 fund's ${fmt(-ret('QQQ'))}%`);
  has(`Amazon gained ${fmt(ret('AMZN'))}% and Apple ${fmt(ret('AAPL'))}%`);
  // Yields, volatility, oil.
  const y2 = csvOf('treasury-yields.csv', 2), y10 = csvOf('treasury-yields.csv', 3), y3m = csvOf('treasury-yields.csv', 1);
  assert.equal(y10[A], y10[B]); has(`at ${y10[B].toFixed(2)}%`);
  const hi = Object.entries(y10).filter(([d]) => d > A && d <= B).reduce((a, b) => (b[1] > a[1] ? b : a)); assert.equal(hi[0], '2026-11-13'); has(`reaching ${hi[1].toFixed(2)}% on 13 November`);
  has(`rose ${Math.round((y2[B] - y2[A]) * 100)} basis points to ${y2[B].toFixed(2)}%`); has(`${Math.round((y3m[B] - y3m[A]) * 100)} basis points to ${y3m[B].toFixed(2)}%`);
  has(`30 October level of ${y2[A].toFixed(2)}%`);
  const vix = csvOf('VIXCLS.csv'); const vp = Object.entries(vix).filter(([d]) => d > A && d <= B).reduce((a, b) => (b[1] > a[1] ? b : a));
  assert.equal(vp[0], '2026-11-20'); has(`closed at ${vp[1].toFixed(2)} on 20 November, up from ${vix[A].toFixed(2)}`);
  const wti = csvOf('DCOILWTICO.csv'); has(`WTI crude fell ${fmt((1 - wti['2026-11-24'] / wti[A]) * 100)}% from 30 October to 24 November`);
  for (const [name, hash] of Object.entries(us.files)) assert.equal(createHash('sha256').update(file(`weekly/sources-2026-11/${name}`).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex'), hash, name);
});
