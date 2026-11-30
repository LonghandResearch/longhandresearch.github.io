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
  assert.equal(by.us.index, 'S&P 500');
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
  // The headline S&P 500 runs to 27 November with the Longhand Office close. The other US indices run to their
  // last FRED close on or before 27 November.
  const fred = (f) => Object.fromEntries(file(`weekly/sources-2026-11/${f}.csv`).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((r) => r[1]).map((r) => [r[0], +r[1]]));
  const spx = { ...fred('SP500-longhand-office'), ...fred('SP500') };
  assert.equal(by.us.monthPct, +((spx['2026-11-27'] / spx['2026-10-30'] - 1) * 100).toFixed(2));
  for (const [series, name] of [['DJIA', 'Dow Jones'], ['NASDAQCOM', 'Nasdaq Composite'], ['NASDAQ100', 'Nasdaq 100']]) {
    const c = fred(series), last = Object.keys(c).filter((d) => d <= '2026-11-27').sort().at(-1), v = (c[last] / c['2026-10-30'] - 1) * 100;
    const a = edition.observations.markets.find((m) => m.id === 'us').also.find((x) => x.index === name);
    assert.equal(a.pct, +v.toFixed(2), name); assert.equal(a.toDate, last, name); assert.equal(last, '2026-11-27'); has(`${fmt(v)}%`);
  }
  // The Longhand Office closes (Yahoo data) match FRED on every day both have, and fill only 27 November.
  const fr = fred('SP500'), lo = fred('SP500-longhand-office');
  const shared = Object.keys(fr).filter((dd) => lo[dd] !== undefined);
  assert.ok(shared.length >= 21); shared.forEach((dd) => assert.equal(lo[dd], fr[dd], dd));
  assert.equal(fr['2026-11-27'], undefined); assert.equal(lo['2026-11-27'], 7297.49);
  has('The S&P 500 fell 3.73%, after losing 8.61% in the week to 20 November');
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

test('big figures equal the figures they stand for', () => {
  const big = Object.fromEntries(edition.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'bigFigure').map((b) => [b.value, b]));
  assert.equal(Object.keys(big).length, 3);
  const five = ['BBCA', 'BBRI', 'ASII', 'BMRI', 'BBNI'].reduce((a, t) => a + rows.find((r) => r.t === t).p, 0);
  assert.ok(big[`${(five / (end - start) * 100).toFixed(2)}%`], 'five stocks share');
  const week3 = weeks[2].daily.reduce((a, d) => a + d.officialNetBn, 0);
  assert.ok(big[`Rp${fmt(week3)}bn`], 'week to 20 November');
  const us = read('us-2026-11'), nv = us.basket.stocks.find((s) => s.ticker === 'NVDA');
  assert.ok(big[`${Math.round(nv.contrib / us.basket.pct * 100)}%`], 'Nvidia share');
  assert.ok(big['53%'].caption.includes(`${Math.abs(us.basket.pct).toFixed(2)}% fall`));
});

test('frozen source files are the ones recorded', () => {
  for (const [name, hash] of Object.entries(markets.files)) assert.equal(createHash('sha256').update(file(`weekly/sources-2026-11/${name}`).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex'), hash, name);
});

test('United States close-up: S&P 500 basket, sectors, Dow, yields', () => {
  const us = read('us-2026-11');
  const src = (f) => file(`weekly/sources-2026-11/${f}`).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(','));
  const csvOf = (f, col = 1) => Object.fromEntries(src(f).filter((r) => r[col] && r[col] !== 'N/A').map((r) => [r[0], +r[col]]));
  const A = '2026-10-30', B = '2026-11-27';
  const pp = (v) => fmt(Math.abs(v));
  // S&P 500 level: FRED with the Longhand Office close for 27 November.
  const sp = { ...csvOf('SP500-longhand-office.csv'), ...csvOf('SP500.csv') };
  const spPct = (sp[B] / sp[A] - 1) * 100;
  has(`from ${fmt(sp[A])} to ${fmt(sp[B])}`); has(`fell ${pp(spPct)}% in November`);
  has(`down ${pp((sp['2026-11-20'] / sp[A] - 1) * 100)}%`); has(`won back ${fmt((sp[B] / sp['2026-11-20'] - 1) * 100)}%`);
  const low = Object.entries(sp).filter(([d]) => d > A && d <= B).reduce((a, b) => (b[1] < a[1] ? b : a)); assert.equal(low[0], '2026-11-20');
  has(`20 November low of ${fmt(low[1])}`);
  edition.observations.usCloses.forEach((r) => assert.equal(r.close, sp[r.date]));
  const djia = csvOf('DJIA.csv'), ndx = csvOf('NASDAQ100.csv');
  has(`the S&P 500 lost ${pp((sp['2026-11-20'] / sp['2026-11-13'] - 1) * 100)}%, the Nasdaq 100 ${pp((ndx['2026-11-20'] / ndx['2026-11-13'] - 1) * 100)}% and the Dow ${pp((djia['2026-11-20'] / djia['2026-11-13'] - 1) * 100)}%`);

  // The basket: SPDR members with closes and shares, weighted by market value on 30 October.
  const holdings = src('spdr-holdings.csv'); assert.equal(holdings.length, 503);
  // A name filter once dropped Dollar General and Dollar Tree. Both must be in the consumer staples fund.
  assert.ok(['DG', 'DLTR'].every((t) => holdings.some((h) => h[0] === 'XLP' && h[1] === t)));
  const rows = src('longhand-office-basket.csv'); assert.equal(rows.length, 503);
  const priced = rows.filter((r) => r[2] && r[3] && r[4]);
  const v0 = priced.reduce((a, r) => a + r[4] * r[2], 0);
  // Coverage: current market value of the priced members over that of all members, both from the same date.
  const cover = (priced.reduce((a, r) => a + +r[5], 0) / rows.reduce((a, r) => a + +r[5], 0)) * 100;
  const st = priced.map((r) => ({ t: r[0], f: r[1], w: (r[4] * r[2]) / v0, ret: (r[3] / r[2] - 1) * 100 })).map((s) => ({ ...s, c: s.w * s.ret }));
  const total = st.reduce((a, s) => a + s.c, 0), by = Object.fromEntries(st.map((s) => [s.t, s]));
  has(`one of the ${priced.length} S&P 500 stocks`); has(`about ${Math.round(cover)}% of the combined market value`); assert.equal(us.basket.coverage, +cover.toFixed(1));
  has(`For the ${priced.length} of their ${rows.length} stocks`);
  has(`basket fell ${pp(total)}%, against ${pp(spPct)}% for the S&P 500`); assert.ok(Math.abs(total - spPct) < 0.1);
  const rose = st.filter((s) => s.ret > 0).length, fell = st.filter((s) => s.ret < 0).length; has(`${rose} rose and ${fell} fell`);
  const r = st.map((s) => s.ret).sort((a, b) => a - b), n = r.length, med = (r[Math.floor((n - 1) / 2)] + r[Math.ceil((n - 1) / 2)]) / 2;
  has(`median stock rose ${fmt(med)}%`); has(`stocks fell ${pp(r.reduce((a, b) => a + b, 0) / n)}%`);
  // Leaders, named few.
  const sorted = [...st].sort((a, b) => a.c - b.c);
  assert.deepEqual(sorted.slice(0, 4).map((s) => s.t), ['NVDA', 'MU', 'MSFT', 'AMD']);
  assert.deepEqual(sorted.slice(-2).reverse().map((s) => s.t), ['AAPL', 'AMZN']);
  has(`Nvidia alone took ${pp(by.NVDA.c)} points off the basket, about ${Math.round((by.NVDA.c / total) * 100)}% of its ${pp(total)}% fall`);
  has(`Micron took ${pp(by.MU.c)}, Microsoft ${pp(by.MSFT.c)} and AMD ${pp(by.AMD.c)}`); has(`added the most, ${fmt(by.AAPL.c)} and ${fmt(by.AMZN.c)}`);
  edition.observations.usUnits.rows.forEach(([t, c, ret]) => { assert.equal(c, +by[t].c.toFixed(3) + 0); assert.equal(ret, +by[t].ret.toFixed(2) + 0); });
  // Sectors: all eleven, weights, changes and points add up.
  const funds = [...new Set(holdings.map((h) => h[0]))]; assert.equal(funds.length, 11);
  const sec = Object.fromEntries(funds.map((f) => { const g = st.filter((s) => s.f === f), w = g.reduce((a, s) => a + s.w, 0), c = g.reduce((a, s) => a + s.c, 0); return [f, { w: w * 100, ret: (c / w), c }]; }));
  assert.ok(Math.abs(Object.values(sec).reduce((a, s) => a + s.c, 0) - total) < 1e-9);
  edition.observations.usSectors.forEach((s) => { assert.equal(s.pct, +sec[s.fund].ret.toFixed(2) + 0); assert.equal(s.contrib, +sec[s.fund].c.toFixed(2) + 0); assert.equal(s.weight, +sec[s.fund].w.toFixed(2) + 0); });
  has(`Technology took ${pp(sec.XLK.c)} points off a basket that fell ${pp(total)}`);
  has(`Technology is ${fmt(sec.XLK.w)}% of the basket by value and fell ${pp(sec.XLK.ret)}%`);
  has(`other ten sectors together rose ${fmt((total - sec.XLK.c) / (1 - sec.XLK.w / 100))}%`);
  has(`Energy fell ${pp(sec.XLE.ret)}%`); has(`Consumer discretionary rose ${fmt(sec.XLY.ret)}% and consumer staples ${fmt(sec.XLP.ret)}%`);
  has(`Amazon up ${fmt(by.AMZN.ret)}%, Walmart ${fmt(by.WMT.ret)}% and Costco ${fmt(by.COST.ret)}%`);
  // Exhibit 12: in each sector, the largest names by market value until they make half the sector, five to ten,
  // with Alphabet's two classes as one name. Recomputed here from the frozen files.
  const cards = edition.observations.usSectorNames; assert.equal(cards.length, 11);
  for (const card of cards) {
    const merged = {};
    for (const s of st.filter((x) => x.f === card.fund)) { const k = s.t === 'GOOG' ? 'GOOGL' : s.t; const m = (merged[k] ||= { t: k, w: 0, c: 0 }); m.w += s.w; m.c += s.c; }
    const bySize = Object.values(merged).sort((a, b) => b.w - a.w), want = [], secW = sec[card.fund].w / 100;
    for (const m of bySize) { if (want.length >= 10 || (want.length >= 5 && want.reduce((a, x) => a + x.w, 0) >= secW / 2)) break; want.push(m); }
    assert.deepEqual(card.top.map((n) => n.ticker), want.map((m) => m.t), card.name);
    assert.ok(card.top.length >= 5 && card.top.length <= 10, card.name);
    card.top.forEach((n, k) => { assert.equal(n.pct, +(want[k].c / want[k].w).toFixed(2) + 0, n.ticker); assert.equal(n.weight, +(want[k].w * 100).toFixed(2), n.ticker); });
    assert.equal(card.topShare, +((want.reduce((a, x) => a + x.w, 0) / secW) * 100).toFixed(1), card.name);
    assert.equal(card.pct, +sec[card.fund].ret.toFixed(2) + 0, card.name);
  }
  // Size funds, large stocks, Dow.
  const P = {}; for (const [d, t, c] of src('longhand-office-us.csv')) (P[t] ||= {})[d] = +c;
  const ret = (t) => (P[t][B] / P[t][A] - 1) * 100;
  has(`smaller companies fell ${pp(ret('IWM'))}%, less than the Nasdaq 100 fund's ${pp(ret('QQQ'))}%`);
  has(`Nvidia lost ${pp(ret('NVDA'))}% while Amazon gained ${fmt(ret('AMZN'))}% and Apple ${fmt(ret('AAPL'))}%`);
  const members = us.dow.stocks.map((s) => s.ticker), days = Object.keys(djia).filter((d) => d >= A && d <= B);
  const divs = days.map((d) => members.reduce((a, t) => a + P[t][d], 0) / djia[d]), D = divs.reduce((a, b) => a + b) / divs.length;
  assert.ok((Math.max(...divs) - Math.min(...divs)) / D < 1e-6);
  const pts = (t) => (P[t][B] - P[t][A]) / D;
  assert.ok(Math.abs(members.reduce((a, t) => a + pts(t), 0) - (djia[B] - djia[A])) < 0.01);
  has(`The Dow fell ${pp((djia[B] / djia[A] - 1) * 100)}%, or ${fmt(djia[A] - djia[B])} points`);
  assert.equal([...members].sort((a, b) => P[b][A] - P[a][A])[0], 'GS');
  has(`$${fmt(P.GS[A])} on 30 October, took ${pp(pts('GS'))} points with a fall of ${pp(ret('GS'))}%, more than Nvidia's ${pp(pts('NVDA'))} with a fall of ${pp(ret('NVDA'))}%`);
  // Yields, volatility, oil.
  const y2 = csvOf('treasury-yields.csv', 2), y10 = csvOf('treasury-yields.csv', 3), y3m = csvOf('treasury-yields.csv', 1);
  assert.equal(y10[A], y10[B]); has(`at ${y10[B].toFixed(2)}%`);
  const hi = Object.entries(y10).filter(([d]) => d > A && d <= B).reduce((a, b) => (b[1] > a[1] ? b : a)); assert.equal(hi[0], '2026-11-13'); has(`reaching ${hi[1].toFixed(2)}% on 13 November`);
  has(`rose ${Math.round((y2[B] - y2[A]) * 100)} basis points to ${y2[B].toFixed(2)}%`); has(`${Math.round((y3m[B] - y3m[A]) * 100)} basis points to ${y3m[B].toFixed(2)}%`);
  has(`30 October level of ${y2[A].toFixed(2)}%`);
  has(`That 3-month yield sits above the top of the Fed's target range of 3.75% to 4.00%`); assert.ok(y3m[B] > 4.0);
  has("More than the whole month's fall came in one week"); assert.ok(Math.abs((sp['2026-11-20'] / sp['2026-11-13'] - 1) * 100) > Math.abs(spPct));
  const vix = csvOf('VIXCLS.csv'); const vp = Object.entries(vix).filter(([d]) => d > A && d <= B).reduce((a, b) => (b[1] > a[1] ? b : a));
  assert.equal(vp[0], '2026-11-20'); has(`closed at ${vp[1].toFixed(2)} on 20 November, up from ${vix[A].toFixed(2)}`);
  const wti = csvOf('DCOILWTICO.csv'); has(`WTI crude fell ${pp((wti['2026-11-24'] / wti[A] - 1) * 100)}% from 30 October to 24 November`);
  for (const [name, hash] of Object.entries(us.files)) assert.equal(createHash('sha256').update(file(`weekly/sources-2026-11/${name}`).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex'), hash, name);
});
