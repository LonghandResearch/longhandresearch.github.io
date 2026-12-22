import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const file = (name) => readFileSync(new URL(`../weekly/${name}`, import.meta.url));
const read = (name) => JSON.parse(file(`${name}.json`).toString('utf8'));
const raw = read('market-2026-12-18'), prior = read('market-2026-12-11'), pages = read('idx-week-pages-2026-12-18'), priorPages = read('idx-week-pages-2026-12-11');
const flow = read('flowless-2026-12-18'), priorFlow = read('flowless-2026-12-11'), world = read('world-2026-12-18'), priorWorld = read('world-2026-12-11'), band = read('ihsg-weekly-moves-2026');
const edition = read('2026-12-18'), lastEdition = read('2026-12-11');
const csvBytes = file('idx-week-stocks-2026-12-18.csv');

const near = (a, b, tolerance = 0.000001) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const text = JSON.stringify(edition.sections) + JSON.stringify(edition.stats) + edition.deck + edition.title;
const has = (fragment) => assert.ok(text.includes(fragment), `missing: ${fragment}`);
const fmt = (v, d = 2) => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a, b) => (b / a - 1) * 100;
const sum = (xs) => xs.reduce((a, x) => a + x, 0);

const lines = csvBytes.toString('utf8').trim().split(/\r?\n/), head = lines[0].split(',');
const members = lines.slice(1).map((l) => Object.fromEntries(l.split(',').map((v, i) => [head[i], i ? Number(v || 0) : v])));
const pick = (ts) => ts.map((t) => { const m = members.find((x) => x.ticker === t); assert.ok(m, t); return m; });
const pts = (ms, k = 'pts') => sum(ms.map((m) => m[k]));
const week = raw.weekly.ihsg.thisWeek - raw.weekly.ihsg.lastWeek, friday = raw.daily.at(-1).change;
const flowOf = (f, t) => ['topSells', 'topBuys', 'standouts'].flatMap((k) => f[k]).find((x) => x.ticker === t).netBn;

test('Frozen files are the ones audited and reconcile with each other', () => {
  assert.equal(createHash('sha256').update(csvBytes).digest('hex'), '6360ed82a1d5fe8967474dc25e47b3591a241f9e5be85b49756a38c905ffd8ce');
  assert.ok(raw.checks.length === 23 && raw.checks.every((c) => c.ok));
  assert.ok(raw.extraChecks.every((c) => c.ok));
  assert.equal(raw.daily[0].previous, prior.daily.at(-1).close);
  raw.daily.forEach((day, i) => {
    assert.equal(day.close, edition.observations.closes[i + 1].close);
    assert.equal(day.officialNetBn, edition.observations.foreignFlow[i].netBn);
    assert.equal(day.biUsdIdr, edition.observations.jisdor[i + 1].rate);
    assert.equal(day.biUsdIdr, world.jisdor.rows[i + 1][1]);
  });
  near(sum(raw.daily.map((d) => d.officialNetBn)), raw.weekly.officialNetBn.thisWeek, 0.011);
  near((raw.weekly.foreign.buyIdr - raw.weekly.foreign.sellIdr) / 1e9, raw.weekly.officialNetBn.thisWeek, 0.01);
  near(sum(Object.values(raw.regularEstimateBn)), flow.totals.allStocksForeignNetBn, 0.05);
  near(pts(members), week, 0.02);
  assert.equal(members.length, 521);
});

test("Friday's four stocks and the two dividends", () => {
  const four = pick(['BBCA', 'BBRI', 'BMRI', 'TLKM']), state = pick(['BBRI', 'BMRI']), byFriday = [...members].sort((a, b) => b.d5 - a.d5);
  assert.deepEqual(byFriday.slice(0, 4).map((m) => m.ticker).sort(), ['BBCA', 'BBRI', 'BMRI', 'TLKM']);
  has(`Four large stocks made ${fmt(pts(four, 'd5') / friday * 100)}% of the gain`);
  has(`Four large stocks made ${Math.round(pts(four, 'd5') / friday * 100)}% of Friday's rebound`);
  has(`Together they made ${fmt(pts(state, 'd5'))} of the ${fmt(friday, 3)} points. BBCA made ${fmt(pick(['BBCA'])[0].d5)}`);
  has(`those two made ${fmt(pts(pick(['BBCA', 'TLKM']), 'd5'))} of Friday's points`);
  // A dividend in index points: the points one rupiah of the share was worth, times the dividend. The week and Friday give the same rate.
  const d = world.bankDividends, [bbri, bmri] = state, perRp = (m) => m.pts / (m.close - m.prevClose);
  near(perRp(bbri), bbri.d5 / 180, 0.0002);
  near(perRp(bmri), bmri.d5 / 130, 0.0002);
  const a = perRp(bbri) * d.BBRI.perShare, b = perRp(bmri) * d.BMRI.perShare;
  has(`"Rp${d.BBRI.perShare}","${fmt(a)}"`);
  has(`"Rp${d.BMRI.perShare}","${fmt(b)}"`);
  has(`worth ${fmt(a + b)} IHSG points, or ${Math.round((a + b) / pts(state, 'd5') * 100)}% of the ${fmt(pts(state, 'd5'))}`);
  has(`worth ${Math.round((a + b) / pts(state, 'd5') * 100)}% of the points the two banks added`);
  has(`Rp${fmt((d.BBRI.totalBn + d.BMRI.totalBn) / 1000)}tn in interim dividends`);
});

test('Foreign flow with and without BREN', () => {
  const all = flow.totals.allStocksForeignNetBn, bren = flowOf(flow, 'BREN'), lastAll = priorFlow.totals.allStocksForeignNetBn, lastBren = flowOf(priorFlow, 'BREN');
  has(`Without it the foreign net is −Rp${fmt(all - bren)}bn, against −Rp${fmt(lastAll - lastBren)}bn the week before`);
  has(`BREN alone was ${(bren / all * 100).toFixed(1)}% of it`);
  has(`BREN was ${Math.round(bren / all * 100)}% of it`);
  assert.ok(!members.some((m) => m.ticker === 'BREN'));
  has('The two measure different things');
  ['BBCA', 'TLKM'].forEach((t) => assert.ok(flowOf(flow, t) > 0 && flowOf(priorFlow, t) > 0, t));
  has(`Those three trades were worth Rp${fmt(sum(raw.negotiated.map((n) => n.valueBn)), 1)}bn`);
  const avg = raw.weekly.avgDailyValueBn;
  has(`rose ${fmt(pct(avg.lastWeek, avg.thisWeek))}% to Rp${fmt(avg.thisWeek, 0)}bn`);
});

test('Breadth, small caps and the weekly band', () => {
  const up = members.filter((m) => m.pct > 0), down = members.filter((m) => m.pct < 0);
  has(`${down.length} fell, ${up.length} rose and ${members.length - up.length - down.length} did not move`);
  has(`the risers added ${fmt(pts(members.filter((m) => m.pts > 0)), 3)} and the fallers took away ${fmt(pts(members.filter((m) => m.pts < 0)), 3)}`);
  const b = pages.breadthWeekly, rose = b.up0to2 + b.upAbove2, fell = b.downBelow2 + b.down0to2, n = rose + fell + b.unchanged;
  has(`Across all ${n} stocks in IDX's weekly count, ${fell} fell and ${rose} rose, ${(fell / n * 100).toFixed(1)}% against ${(rose / n * 100).toFixed(1)}%`);
  assert.ok(pages.indices.sectors.length === 11 && pages.indices.sectors.every((s) => s[2] < 0));
  const ic = raw.indexCloses.rows;
  has(`On Friday LQ45 rose ${fmt(pct(ic[4][1], ic[5][1]))}% and the SMC Composite ${fmt(pct(ic[4][2], ic[5][2]))}%`);
  const as = band.asOf['2026-12-18'], close = raw.weekly.ihsg.thisWeek;
  assert.equal(as.weeks, band.moves.filter((m) => m.week <= '2026-12-18').length);
  has(`that gives ${fmt(close * (1 - as.medianAbsPct / 100), 0)} and ${fmt(close * (1 + as.medianAbsPct / 100), 0)}`);
  has(`between ${fmt(as.bandLow, 0)} and ${fmt(as.bandHigh, 0)}`);
  has(`in ${as.afterFall.fell} of ${as.afterFall.weeks} weeks, and after a rise it fell in ${as.afterRise.fell} of ${as.afterRise.weeks}`);
  const taiex = priorPages.global.rows.find((r) => r[0] === 'Taiwan');
  has(`after losing ${fmt(taiex[4])}%`);
});

test('US figures recompute and last week\'s lines are quoted as printed', () => {
  const f = world.fred.series, off = world.longhandOffice.closes, last = JSON.stringify(lastEdition.sections);
  ['7,258.07', '7,046.57', '3.55', '21.67', '4,833', '18,431'].forEach((v) => assert.ok(last.includes(v), v));
  near(priorWorld.fred.series.BAMLH0A0HYM2[0], 3.55);
  has(`${fmt(pct(f.SP500[2], f.SP500[5]))}% above that close`);
  has(`+${fmt(pct(f.NASDAQ100[0], f.NASDAQ100[5]))}%`);
  has(`Oracle rose ${fmt(pct(off.ORCL['2026-12-11'], off.ORCL['2026-12-18']))}%`);
  has(`VIX down ${fmt(f.VIXCLS[5] - f.VIXCLS[0])}`);
  has(`−${fmt(f.VIXCLS[5] - f.VIXCLS[0])}`);
  has(`Nikkei ${fmt(pct(f.NIKKEI225[4], f.NIKKEI225[5]))}% on Friday`);
  assert.equal(f.SP500.filter((v, i) => i && v < 7046.57).length, 3); // three days below last week's line
  edition.observations.usDays.forEach((r, i) => {
    assert.equal(r.spPct, +pct(f.SP500[i], f.SP500[i + 1]).toFixed(2));
    assert.equal(r.y10, world.treasury.yieldCurve[r.date]['10Y']);
  });
  assert.deepEqual(edition.observations.usMega.filter((m) => m.weekly > 10).map((m) => m.ticker).sort(), ['AVGO', 'NVDA', 'TSLA']);
  assert.equal(edition.observations.usSectors.filter((s) => s.weekly < 0).length, 3);
});

test('The world table runs from close to close and Asia is counted as written', () => {
  const now = Object.fromEntries(pages.global.rows.map((x) => [x[0], x])), was = Object.fromEntries(priorPages.global.rows.map((x) => [x[0], x]));
  const row = (n) => edition.observations.globalWeek.find((g) => g.name.startsWith(n)).weekly;
  ['Thailand', 'Vietnam', 'Philippines', 'Singapore', 'Japan'].forEach((c) => assert.equal(row(c), +pct(was[c][3], now[c][3]).toFixed(2), c));
  assert.deepEqual([row('Thailand'), row('Vietnam'), row('Philippines')], [0.36, -1.01, 0.41]);
  const asia = edition.observations.globalWeek.filter((g) => !/^(United States|Indonesia)/.test(g.name));
  assert.deepEqual([asia.length, asia.filter((g) => g.weekly > 0).length, asia.filter((g) => g.weekly < 0).length], [11, 5, 6]);
  has('Of the eleven other Asia-Pacific markets in the table, five rose and six fell');
  ['2026-12-04', '2026-12-11', '2026-12-18'].forEach((w) => { const f = readFileSync(`weekly/flowless-${w}.json`, 'utf8'); ['BBCA', 'TLKM'].forEach((t) => assert.ok(Number(f.match(new RegExp(`"ticker":\\s*"${t}"[^}]*?"netBn":\\s*(-?[\\d.]+)`))[1]) > 0, `${w} ${t}`)); });
});

test('The Monday close given in the opening is the one in the frozen IDX closes', () => {
  const rows = readFileSync('weekly/ihsg-closes-2026.csv', 'utf8').trim().split(/\r?\n/).map((l) => l.split(','));
  const monday = rows.find((r) => r[0] === '2026-12-21');
  has(`Monday 21 December had already closed at ${fmt(Number(monday[1]), 3)}`);
});
