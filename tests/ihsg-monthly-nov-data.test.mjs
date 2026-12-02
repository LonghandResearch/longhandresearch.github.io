import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// The November 2026 monthly edition (weekly/2026-11-27.json, covering 30 October to 30 November): frozen files
// reconcile with the edition, and every derived number in its prose is recomputed here.
const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url));
const read = (name) => JSON.parse(file(`weekly/${name}.json`));
const edition = read('2026-11-27');
const weeks = ['2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27'].map((w) => read(`market-${w}`));
const day30 = read('idx-day-2026-11-30');
const markets = read('markets-2026-11');
const csvRows = (p) => file(p).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(','));
const rows = csvRows('weekly/idx-month-stocks-2026-11-30.csv')
  .map((r) => ({ t: r[0], p: +r[1], ret: r[2] === '' ? null : +r[2], f: +r[3], close0: +r[7], close1: +r[8] }));
const today = csvRows('weekly/idx-stocks-2026-11-30.csv')
  .map(([t, prev, close, w, fb, fs, val, nrv, listed]) => ({ t, prev: +prev, close: +close, w: +w, fb: +fb, fs: +fs, val: +val, nrv: +nrv, listed: +listed }));
const text = JSON.stringify(edition.sections) + JSON.stringify(edition.stats) + edition.deck;
const has = (fragment) => assert.ok(text.includes(fragment), `missing: ${fragment}`);
const fmt = (v, d = 2) => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const daily = [...weeks.flatMap((w) => w.daily), day30.daily];
const start = 5057.05, fri = 5338.457, end = 5394.297;
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

test('the four frozen weeks and 30 November chain into one November and match the edition', () => {
  weeks.forEach((w) => assert.ok(w.checks.length === 23 && w.checks.every((c) => c.ok)));
  assert.equal(daily.length, 21);
  assert.equal(daily[0].previous, start);
  daily.forEach((d, i) => {
    if (i) assert.equal(d.previous, daily[i - 1].close);
    assert.equal(edition.observations.closes[i + 1].close, d.close);
    assert.equal(edition.observations.foreignFlow[i].netBn, d.officialNetBn);
    assert.equal(edition.observations.jisdor[i + 1].rate, d.biUsdIdr);
  });
  assert.equal(weeks.at(-1).weekly.ihsg.thisWeek, fri);
  assert.equal(daily.at(-1).date, '2026-11-30'); assert.equal(daily.at(-1).close, end);
  // 30 November: the YTD foreign net chains from 27 November, and the stock summary matches IDX's market totals.
  assert.equal(+(weeks.at(-1).daily.at(-1).ytdNetBn + day30.daily.officialNetBn).toFixed(2), day30.daily.ytdNetBn);
  assert.equal(today.reduce((a, r) => a + r.val, 0) <= day30.allStocks.regularValueIdr, true);
  assert.equal(day30.daily.markets.RG.valueIdr, day30.allStocks.regularValueIdr);
  assert.ok(Math.abs(day30.daily.markets.NG.valueIdr + day30.daily.markets.TN.valueIdr - day30.allStocks.nonRegularValueIdr) < 1);
  assert.equal(day30.index.COMPOSITE.close, end); assert.equal(day30.index.COMPOSITE.previous, fri);
  // The frozen member file is the one hashed in the page when it was read.
  const joined = file('weekly/idx-stocks-2026-11-30.csv').toString().trim().split(/\r?\n/).slice(1).join(';');
  assert.equal(sha(joined), day30.sources.stockSummary.membersSha256);
  // The 30 November Asian closes chain with IDX's 27 November weekly readings by their printed daily change.
  for (const [c, pctPrinted] of [['Taiwan', 4.61], ['Korea', 6.21], ['Japan', 2.32], ['China', 1.89]]) {
    assert.equal(+((day30.worldTable[c] / markets.idxPage8Nov27[c] - 1) * 100).toFixed(2), pctPrinted, c);
  }
});

test('30 November rebuilt from index shares adds to IDX change and matches the printed leaders', () => {
  assert.equal(today.length, 522);
  const D = today.reduce((a, r) => a + r.w * r.close, 0) / end;
  const pts = Object.fromEntries(today.map((r) => [r.t, (r.w * (r.close - r.prev)) / D]));
  assert.ok(Math.abs(Object.values(pts).reduce((a, b) => a + b, 0) - (end - fri)) < 0.002);
  for (const [t, v] of Object.entries(day30.topLeaders).filter(([k]) => k !== 'page' && k !== 'note')) assert.ok(Math.abs(pts[t] - v) < 0.011, t);
  // Every 30 November previous price equals the 27 November close in the month file.
  const before = Object.fromEntries(csvRows('weekly/idx-month-stocks-2026-11-27.csv').map((r) => [r[0], +r[8]]));
  today.forEach((r) => assert.equal(r.prev, before[r.t], r.t));
  // The month file adds 30 November to the 27 November file.
  const prior = Object.fromEntries(csvRows('weekly/idx-month-stocks-2026-11-27.csv').map((r) => [r[0], +r[1]]));
  rows.forEach((r) => assert.ok(Math.abs(r.p - (prior[r.t] + pts[r.t])) < 0.0006, r.t));
  // MSCI day: foreign estimates in BRPT and BRMS, BRPT's fall, BMRI's buying.
  const est = (t) => { const r = today.find((x) => x.t === t); return ((r.fb - r.fs) * r.close) / 1e9; };
  const chg = (t) => { const r = today.find((x) => x.t === t); return (r.close / r.prev - 1) * 100; };
  has(`sold Rp${fmt(est('BRPT'))}bn of BRPT and Rp${fmt(est('BRMS'))}bn of BRMS`); has(`BRPT fell ${fmt(chg('BRPT'))}%`);
  has(`foreigners bought Rp${fmt(est('BMRI'))}bn of it`);
  has(`every listed stock was a sale of Rp${fmt(day30.allStocks.foreignEstimateIdr / 1e9)}bn`);
});

test('IHSG month, range and last-week call', () => {
  has(`${((end / start - 1) * 100).toFixed(2)}%`);
  has(fmt(end - start, 3));
  const low = daily.reduce((a, b) => (b.close < a.close ? b : a)), high = daily.reduce((a, b) => (b.close > a.close ? b : a));
  assert.equal(low.date, '2026-11-03'); has(fmt(low.close, 3));
  assert.equal(high.date, '2026-11-30'); has('its highest close of the month');
  const before = daily.slice(0, -1).reduce((a, b) => (b.close > a.close ? b : a));
  assert.equal(before.date, '2026-11-13'); assert.equal(before.close, 5344.406); has('5,344.406, the 13 November close');
  has(`${fmt(5344.406 - fri, 3)} points short`);
  has('Not tested. Our data do not show the level before the closing auction');
  has(`IHSG rose ${fmt(day30.daily.changePct)}% to ${fmt(end, 3)}`);
});

test('every stock: concentration, breadth and the median', () => {
  assert.equal(rows.length, 522);
  rows.forEach((r) => { if (r.close0) assert.equal(((r.close1 / r.close0 - 1) * 100).toFixed(2).replace('-0.00', '0.00'), r.ret.toFixed(2)); });
  const five = ['BBCA', 'BBRI', 'ASII', 'BMRI', 'BBNI'].map((t) => rows.find((r) => r.t === t));
  const fivePts = five.reduce((a, r) => a + r.p, 0);
  has(fmt(fivePts, 3)); has(`${(fivePts / (end - start) * 100).toFixed(2)}%`); has(`+${fmt(fivePts, 2)} points`);
  has(`added ${fmt(end - start - fivePts, 3)} points`);
  const sorted = [...rows].sort((a, b) => b.p - a.p);
  assert.deepEqual(sorted.slice(0, 5).map((r) => r.t), ['BBCA', 'ASII', 'BBRI', 'BMRI', 'BBNI']);
  has(`BBCA added ${fmt(sorted[0].p, 3)} points, ASII ${fmt(sorted[1].p, 3)}, BBRI ${fmt(sorted[2].p, 3)}, BMRI ${fmt(sorted[3].p, 3)} and BBNI ${fmt(sorted[4].p, 3)}`);
  const drags = sorted.slice(-4).reverse();
  assert.deepEqual(drags.map((r) => r.t), ['BRPT', 'EMAS', 'AMMN', 'TINS']);
  has(`BRPT fell ${fmt(drags[0].ret)}% and took ${fmt(drags[0].p, 3)} points off the index. EMAS took ${fmt(drags[1].p, 3)}, AMMN ${fmt(drags[2].p, 3)} and TINS ${fmt(drags[3].p, 3)}`);
  const up = rows.filter((r) => r.ret > 0).length, down = rows.filter((r) => r.ret < 0).length, flat = rows.filter((r) => r.ret === 0).length;
  assert.deepEqual([up, down, flat], [245, 190, 87]); has('245 rose, 190 fell and 87');
  const rets = rows.map((r) => r.ret).sort((a, b) => a - b);
  assert.equal(rets[Math.floor(rets.length / 2)], 0); assert.equal(rets[Math.floor((rets.length - 1) / 2)], 0);
  const topFlows = [...rows].sort((a, b) => Math.abs(b.f) - Math.abs(a.f)).slice(0, 12).map((r) => r.t);
  ['BBCA', 'ASII', 'BRPT', 'TLKM', 'BRMS', 'BBRI'].forEach((t) => assert.ok(topFlows.includes(t), t));
  const sellers = [...rows].sort((a, b) => a.f - b.f).slice(0, 4).map((r) => r.t);
  assert.deepEqual(sellers, ['BRPT', 'TLKM', 'BRMS', 'BBRI']); has('sold BRPT, TLKM, BRMS and BBRI');
  const by = Object.fromEntries(rows.map((r) => [r.t, r]));
  has(`bought Rp${fmt(by.BBCA.f)}bn of BBCA and Rp${fmt(by.ASII.f)}bn of ASII`);
  has(`sold Rp${fmt(by.BBRI.f)}bn of it by our estimate while it gained ${fmt(by.BBRI.ret)}%`);
  has(`Rp${fmt(by.BMRI.f)}bn bought over the month`); has(`Rp${fmt(by.BBNI.f)}bn of buying on a gain of ${fmt(by.BBNI.ret)}%`);
  for (const r of edition.sections.find((s) => s.id === 'stocks').blocks.find((b) => b.type === 'table').rows) {
    const s = by[r[0]];
    assert.deepEqual(r.slice(1), [`+${fmt(s.ret)}%`, `+${fmt(s.p)}`, `${s.f < 0 ? '−' : '+'}Rp${fmt(s.f)}bn`], r[0]);
  }
  const members = rows.reduce((a, r) => a + r.f, 0);
  has(`Rp${fmt(members)}bn of net selling`);
});

test('foreign flow for the month and by week', () => {
  const month = daily.reduce((a, d) => a + d.officialNetBn, 0);
  has(`Rp${fmt(month)}bn`); has(`Rp${fmt(Math.round(month), 0)}bn`);
  const byWeek = weeks.map((w) => w.daily.reduce((a, d) => a + d.officialNetBn, 0));
  has(`Rp${fmt(byWeek[0])}bn`); has(`Rp${fmt(byWeek[2])}bn`); has(`Rp${fmt(byWeek[3])}bn`);
  // Exhibit 07: each row is that week's daily nets, so the rows add to the month.
  const ex7 = edition.sections.find((s) => s.id === 'flow').blocks.find((b) => b.type === 'table').rows;
  [...byWeek, day30.daily.officialNetBn].forEach((v, i) => assert.equal(ex7[i][1], `${v < 0 ? '−' : '+'}Rp${fmt(v)}bn`, ex7[i][0]));
  assert.equal(fmt(ex7.reduce((a, r) => a + (r[1].startsWith('−') ? -1 : 1) * +r[1].replace(/[^\d.]/g, ''), 0)), fmt(month));
  const nets = daily.map((d) => d.officialNetBn);
  assert.equal(Math.max(...nets), 1007.1); has('largest day of buying of the month');
  const sells = [...nets].sort((a, b) => a - b);
  assert.equal(sells[0], -947.41); assert.equal(sells[1], day30.daily.officialNetBn);
  has(`second largest daily sale of the month after Rp${fmt(-sells[0])}bn on 20 November`);
  has(`Rp${fmt(day30.daily.officialNetBn)}bn`); has(`Net selling of Rp${fmt(Math.round(-day30.daily.officialNetBn), 0)}bn on the last day`);
});

test('sector and size indices: four weeks and 30 November chained', () => {
  const code = { LQ45: 'LQ45', IDX30: 'IDX30', 'IDX SMC Composite': 'IDXSMC-COM' };
  const chain = (get, c) => ((weeks.reduce((a, w) => a * (1 + get(w) / 100), 1) * (day30.index[c].close / day30.index[c].previous) - 1) * 100).toFixed(2);
  const o = (k) => chain((w) => w.sectorIndices.otherIndices[k], code[k]);
  has(`LQ45 rose ${o('LQ45')}%`); has(`IDX30 ${o('IDX30')}%`); has(`smaller companies rose only ${o('IDX SMC Composite')}%`);
  const sec = Object.fromEntries(edition.observations.monthSectors.map((s) => [s.name, s.weekly]));
  const idx = { Energy: 'IDXENERGY', 'Basic materials': 'IDXBASIC', Industrials: 'IDXINDUST', 'Consumer non-cyclicals': 'IDXNONCYC', 'Consumer cyclicals': 'IDXCYCLIC', Healthcare: 'IDXHEALTH', Financials: 'IDXFINANCE', Property: 'IDXPROPERT', Technology: 'IDXTECHNO', Infrastructure: 'IDXINFRA', 'Transport and logistics': 'IDXTRANS' };
  for (const name of Object.keys(sec)) {
    assert.equal(day30.index[idx[name]].previous, weeks.at(-1).sectorIndices.closes[name], name);
    assert.equal(String(sec[name]), String(+chain((w) => w.sectorIndices.weeklyPct[name], idx[name])), name);
  }
  assert.equal(edition.observations.monthSectors[0].name, 'Financials');
  has(`Financials rose ${sec.Financials}%`); has(`industrials ${sec.Industrials}%`); has(`Technology fell ${fmt(sec.Technology)}%`);
  has(`property ${fmt(sec.Property)}% and basic materials ${fmt(sec['Basic materials'])}%`);
});

test('seven markets, currencies and dollar returns', () => {
  const by = Object.fromEntries(markets.markets.map((m) => [m.id, m]));
  for (const m of markets.markets) {
    const a = m.path[0].close, b = m.path.at(-1).close;
    assert.equal(m.path.at(-1).date, '2026-11-30');
    assert.equal(m.monthPct, +((b / a - 1) * 100).toFixed(2));
    has(`${fmt(m.monthPct)}%`);
  }
  // Moves named in the prose: market id and the step numbers (1 to 5) the text quotes. Step 5 is 30 November alone.
  const step = (id, n) => fmt((by[id].path[n].close / by[id].path[n - 1].close - 1) * 100);
  assert.equal(by.us.index, 'S&P 500');
  for (const [id, ns] of Object.entries({ id: [1, 2, 3, 4, 5], tw: [1, 3, 4, 5], kr: [1, 3, 4, 5], jp: [1, 3], cn: [3], eu: [3, 4], us: [3] })) ns.forEach((n) => has(`${step(id, n)}%`));
  for (const id of ['id', 'tw', 'kr', 'jp', 'cn', 'eu']) {
    const k = by[id], usd = ((k.path.at(-1).close / k.path[0].close) / (k.fx.to / k.fx.from) - 1) * 100;
    assert.equal(k.usdPct, +usd.toFixed(2)); has(`${fmt(k.usdPct)}%`);
  }
  assert.equal(by.id.fx.from, 18138); assert.equal(by.id.fx.to, day30.daily.biUsdIdr);
  has(`${fmt((day30.daily.biUsdIdr / 18138 - 1) * 100)}% weaker`);
  assert.equal(by.tw.fx.toDate, '2026-11-23'); has('Taiwan dollar rate from 23 November');
  const rank = [...markets.markets].sort((a, b) => b.monthPct - a.monthPct).map((m) => m.id);
  assert.equal(rank[0], 'id'); assert.equal(rank[1], 'cn'); assert.equal(rank.at(-1), 'tw');
  assert.ok(markets.markets.filter((m) => m.monthPct > 0).map((m) => m.id).sort().join() === 'cn,id');
  const usdRank = markets.markets.filter((m) => m.usdPct != null).sort((a, b) => b.usdPct - a.usdPct).map((m) => m.id);
  assert.equal(usdRank[0], 'id'); assert.equal(usdRank.at(-1), 'tw');
  const ndx = Object.fromEntries(file('weekly/sources-2026-11/NASDAQ100.csv').toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(',')));
  has(`Nasdaq 100 lost ${fmt((ndx['2026-11-20'] / ndx['2026-11-13'] - 1) * 100)}%`);
  // Every US index runs to 30 November from FRED. Nasdaq's quote and Longhand Office, read a day earlier, agree.
  const fred = (f) => Object.fromEntries(file(`weekly/sources-2026-11/${f}.csv`).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((r) => r[1]).map((r) => [r[0], +r[1]]));
  const spx = { ...fred('SP500-longhand-office'), ...fred('SP500') };
  assert.equal(by.us.monthPct, +((spx['2026-11-30'] / spx['2026-10-30'] - 1) * 100).toFixed(2));
  const nq = JSON.parse(file('weekly/sources-2026-11/nasdaq-2026-11-30.json')).quotes;
  assert.equal(fred('NASDAQCOM')['2026-11-30'], nq.COMP.close); assert.equal(fred('NASDAQ100')['2026-11-30'], nq.NDX.close);
  const close30 = { DJIA: fred('DJIA')['2026-11-30'], NASDAQCOM: fred('NASDAQCOM')['2026-11-30'], NASDAQ100: fred('NASDAQ100')['2026-11-30'] };
  assert.equal(fred('NASDAQCOM')['2026-11-27'], nq.COMP.previousClose); assert.equal(fred('NASDAQ100')['2026-11-27'], nq.NDX.previousClose);
  for (const [series, name] of [['DJIA', 'Dow Jones'], ['NASDAQCOM', 'Nasdaq Composite'], ['NASDAQ100', 'Nasdaq 100']]) {
    const v = (close30[series] / fred(series)['2026-10-30'] - 1) * 100;
    const a = edition.observations.markets.find((m) => m.id === 'us').also.find((x) => x.index === name);
    assert.equal(a.pct, +v.toFixed(2), name); assert.equal(a.toDate, '2026-11-30', name); has(`${fmt(v)}%`);
  }
  // The Longhand Office closes (Yahoo data) match FRED on every day both have, 30 November included.
  const fr = fred('SP500'), lo = fred('SP500-longhand-office');
  const shared = Object.keys(fr).filter((dd) => lo[dd] !== undefined);
  assert.ok(shared.length >= 42); shared.forEach((dd) => assert.equal(lo[dd], fr[dd], dd));
  assert.equal(fr['2026-11-30'], 7344.73); assert.equal(lo['2026-11-30'], 7344.73);
  has('The S&P 500 fell 3.10%, after losing 8.61% in the week to 20 November');
});

test('Monday 30 November lean, checked against the close', () => {
  assert.ok(day30.daily.change > 0); has('so the lean held');
  has(`KOSPI up ${fmt((day30.worldTable.Korea / markets.idxPage8Nov27.Korea - 1) * 100)}% and TAIEX ${fmt((day30.worldTable.Taiwan / markets.idxPage8Nov27.Taiwan - 1) * 100)}%`);
  assert.ok(day30.daily.officialNetBn < 0); has(`sold a net Rp${fmt(day30.daily.officialNetBn)}bn in the last session before MSCI's changes took effect`);
  const prevRecord = Math.max(...daily.slice(0, -1).map((d) => d.biUsdIdr));
  assert.equal(prevRecord, 18390); assert.ok(day30.daily.biUsdIdr > prevRecord); has(`another record at ${fmt(day30.daily.biUsdIdr, 0)}`);
  has(`a new JISDOR record above ${fmt(day30.daily.biUsdIdr, 0)}`);
});

test('big figures equal the figures they stand for', () => {
  const big = Object.fromEntries(edition.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'bigFigure').map((b) => [b.value, b]));
  assert.equal(Object.keys(big).length, 3);
  const five = ['BBCA', 'BBRI', 'ASII', 'BMRI', 'BBNI'].reduce((a, t) => a + rows.find((r) => r.t === t).p, 0);
  assert.ok(big[`${(five / (end - start) * 100).toFixed(2)}%`], 'five stocks share');
  const week3 = weeks[2].daily.reduce((a, d) => a + d.officialNetBn, 0);
  assert.ok(big[`Rp${fmt(week3)}bn`], 'week to 20 November');
  const us = read('us-2026-11'), nv = us.basket.stocks.find((s) => s.ticker === 'NVDA');
  const share = `${Math.round(nv.contrib / us.basket.pct * 100)}%`;
  assert.ok(big[share], 'Nvidia share');
  assert.ok(big[share].caption.includes(`${Math.abs(us.basket.pct).toFixed(2)}% fall`));
});

test('the method note the page shows includes the US basket', () => {
  const shown = edition.displayMethod || edition.method, us = read('us-2026-11');
  assert.ok(shown.includes('US stock contributions come from a basket of the S&P 500 members'));
  assert.ok(shown.includes(`It fell ${fmt(us.basket.pct)}% against ${fmt(us.sp500.pct)}% for the index`));
  assert.ok(shown.includes('November here runs from the 30 October close to the 30 November close'));
});

test('frozen source files are the ones recorded', () => {
  for (const [name, hash] of Object.entries(markets.files)) assert.equal(createHash('sha256').update(file(`weekly/sources-2026-11/${name}`).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex'), hash, name);
});

test('United States close-up: S&P 500 basket, sectors, Dow, yields', () => {
  const us = read('us-2026-11');
  const src = (f) => file(`weekly/sources-2026-11/${f}`).toString().trim().split(/\r?\n/).slice(1).map((l) => l.split(','));
  const csvOf = (f, col = 1) => Object.fromEntries(src(f).filter((r) => r[col] && r[col] !== 'N/A').map((r) => [r[0], +r[col]]));
  const A = '2026-10-30', B = '2026-11-30';
  const pp = (v) => fmt(Math.abs(v));
  // S&P 500 level: FRED.
  const sp = { ...csvOf('SP500-longhand-office.csv'), ...csvOf('SP500.csv') };
  const spPct = (sp[B] / sp[A] - 1) * 100;
  has(`from ${fmt(sp[A])} to ${fmt(sp[B])}`); has(`fell ${pp(spPct)}% in November`);
  has(`down ${pp((sp['2026-11-20'] / sp[A] - 1) * 100)}%`); has(`won back ${fmt((sp[B] / sp['2026-11-20'] - 1) * 100)}%`);
  const low = Object.entries(sp).filter(([d]) => d > A && d <= B).reduce((a, b) => (b[1] < a[1] ? b : a)); assert.equal(low[0], '2026-11-20');
  has(`20 November low of ${fmt(low[1])}`);
  edition.observations.usCloses.forEach((r) => assert.equal(r.close, sp[r.date]));
  assert.equal(edition.observations.usCloses.at(-1).date, B);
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
  assert.deepEqual(sorted.slice(0, 4).map((s) => s.t), ['NVDA', 'MSFT', 'MU', 'AMD']);
  assert.deepEqual(sorted.slice(-2).reverse().map((s) => s.t), ['AMZN', 'AAPL']);
  has(`Nvidia alone took ${pp(by.NVDA.c)} points off the basket, about ${Math.round((by.NVDA.c / total) * 100)}% of its ${pp(total)}% fall`);
  has(`Microsoft took ${pp(by.MSFT.c)}, Micron ${pp(by.MU.c)} and AMD ${pp(by.AMD.c)}`); has(`added the most, ${fmt(by.AMZN.c)} and ${fmt(by.AAPL.c)}`);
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
  // Exhibit 10's warning: of the sector funds we price, only utilities moves against our sector figure.
  const P = {}; for (const [d, t, c] of src('longhand-office-us.csv')) (P[t] ||= {})[d] = +c;
  const ret = (t) => (P[t][B] / P[t][A] - 1) * 100;
  const opposite = ['XLB', 'XLE', 'XLF', 'XLK', 'XLP', 'XLRE', 'XLU', 'XLV', 'XLY'].filter((f) => Math.sign(ret(f)) !== Math.sign(sec[f].ret));
  assert.deepEqual(opposite, ['XLU']); has('In utilities our figure and the SPDR fund move in opposite directions');
  // Exhibit 12: in each sector, the largest names by market value until they make half the sector, five to ten,
  // with Alphabet's two classes as one name. Recomputed here from the frozen files.
  const cards = edition.observations.usSectorNames; assert.equal(cards.length, 11);
  for (const card of cards) {
    const merged = {};
    for (const s of st.filter((x) => x.f === card.fund)) { const k = s.t === 'GOOG' ? 'GOOGL' : s.t; const m = (merged[k] ||= { t: k, w: 0, c: 0 }); m.w += s.w; m.c += s.c; }
    const bySize = Object.values(merged).sort((a, b) => b.w - a.w), want = [], secW = sec[card.fund].w / 100;
    for (const m of bySize) { if (want.length >= 10 || (want.length >= 5 && want.reduce((a, x) => a + x.w, 0) >= secW / 2)) break; want.push(m); }
    assert.deepEqual(card.top.map((x) => x.ticker), want.map((m) => m.t), card.name);
    assert.ok(card.top.length >= 5 && card.top.length <= 10, card.name);
    card.top.forEach((x, k) => { assert.equal(x.pct, +(want[k].c / want[k].w).toFixed(2) + 0, x.ticker); assert.equal(x.weight, +(want[k].w * 100).toFixed(2), x.ticker); });
    assert.equal(card.topShare, +((want.reduce((a, x) => a + x.w, 0) / secW) * 100).toFixed(1), card.name);
    assert.equal(card.pct, +sec[card.fund].ret.toFixed(2) + 0, card.name);
  }
  // Size funds, large stocks, Dow.
  has(`smaller companies fell ${pp(ret('IWM'))}%, less than the Nasdaq 100 fund's ${pp(ret('QQQ'))}%`);
  has(`Nvidia lost ${pp(ret('NVDA'))}% while Amazon gained ${fmt(ret('AMZN'))}% and Apple ${fmt(ret('AAPL'))}%`);
  const members = us.dow.stocks.map((s) => s.ticker), days = Object.keys(djia).filter((d) => d >= A && d <= B);
  assert.equal(days.at(-1), B);
  const divs = days.map((d) => members.reduce((a, t) => a + P[t][d], 0) / djia[d]), D = divs.reduce((a, b) => a + b) / divs.length;
  assert.ok((Math.max(...divs) - Math.min(...divs)) / D < 1e-6);
  const pts = (t) => (P[t][B] - P[t][A]) / D;
  assert.ok(Math.abs(members.reduce((a, t) => a + pts(t), 0) - (djia[B] - djia[A])) < 0.01);
  has(`The Dow fell ${pp((djia[B] / djia[A] - 1) * 100)}%, or ${fmt(djia[A] - djia[B])} points`);
  assert.equal([...members].sort((a, b) => P[b][A] - P[a][A])[0], 'GS');
  has(`$${fmt(P.GS[A])} on 30 October, took ${pp(pts('GS'))} points with a fall of ${pp(ret('GS'))}%, more than Nvidia's ${pp(pts('NVDA'))} with a fall of ${pp(ret('NVDA'))}%`);
  // Yields, volatility, oil.
  const y2 = csvOf('treasury-yields.csv', 2), y10 = csvOf('treasury-yields.csv', 3), y3m = csvOf('treasury-yields.csv', 1);
  // The appended 30 November row equals the Treasury's own November file.
  const tsy = file('weekly/sources-2026-11/treasury-daily-2026-11.csv').toString().split(/\r?\n/).find((l) => l.startsWith('11/30/2026')).split(',');
  assert.deepEqual([y3m[B], y2[B], y10[B]], [+tsy[4], +tsy[8], +tsy[12]]);
  assert.ok(Math.abs(Math.round((y10[B] - y10[A]) * 100)) <= 1); has(`at ${y10[B].toFixed(2)}% against ${y10[A].toFixed(2)}%`);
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

test('point bridge: from the 30 October close to the 30 November close, step by step', () => {
  const g = edition.observations.bridge;
  assert.equal(g.start.value, start); assert.equal(g.end.value, end);
  assert.ok(Math.abs(g.steps.reduce((a, s) => a + s.v, 0) - (end - start)) < 0.002);
  const sorted = [...rows].sort((a, b) => b.p - a.p), others = sorted.slice(5);
  assert.deepEqual(g.steps.slice(0, 5).map((s) => [s.name, s.v]), sorted.slice(0, 5).map((r) => [r.t, r.p]));
  const up = others.filter((r) => r.p > 0), down = others.filter((r) => r.p < 0);
  assert.equal(g.steps[5].count, up.length); assert.ok(Math.abs(g.steps[5].v - up.reduce((a, r) => a + r.p, 0)) < 0.0006);
  assert.equal(g.steps[6].count, down.length); assert.ok(Math.abs(g.steps[6].v - down.reduce((a, r) => a + r.p, 0)) < 0.0006);
  // The remainder is the stocks that left the index (10.856 points to 27 November in the audit) plus file rounding.
  assert.ok(Math.abs(g.steps[7].v - 10.856) < 0.01);
  const block = edition.sections.flatMap((s) => s.blocks).find((b) => b.type === 'pointBridge');
  assert.equal(block.title, `Five stocks did most of the climb from ${fmt(start, 0)} to ${fmt(end, 0)}`);
});
