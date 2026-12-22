import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const file = (name) => readFileSync(new URL(`../weekly/${name}`, import.meta.url));
const read = (name) => JSON.parse(file(`${name}.json`).toString('utf8'));
const raw = read('market-2026-12-11'), prior = read('market-2026-12-04'), pages = read('idx-week-pages-2026-12-11');
const flow = read('flowless-2026-12-11'), priorFlow = read('flowless-2026-12-04'), world = read('world-2026-12-11'), band = read('ihsg-weekly-moves-2026');
const edition = read('2026-12-11'), lastEdition = read('2026-12-04');
const csvBytes = file('idx-week-stocks-2026-12-11.csv');

const near = (a, b, tolerance = 0.000001) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const text = JSON.stringify(edition.sections) + JSON.stringify(edition.stats) + edition.deck + edition.title;
const has = (fragment) => assert.ok(text.includes(fragment), `missing: ${fragment}`);
const fmt = (v, d = 2) => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a, b) => (b / a - 1) * 100;
const sum = (xs) => xs.reduce((a, x) => a + x, 0);

const lines = csvBytes.toString('utf8').trim().split(/\r?\n/), head = lines[0].split(',');
const members = lines.slice(1).map((l) => Object.fromEntries(l.split(',').map((v, i) => [head[i], i ? Number(v || 0) : v])));
const pick = (ts) => ts.map((t) => { const m = members.find((x) => x.ticker === t); assert.ok(m, t); return m; });
const pts = (ms) => sum(ms.map((m) => m.pts));
const week = raw.weekly.ihsg.thisWeek - raw.weekly.ihsg.lastWeek;
const flowOf = (f, t) => ['topSells', 'topBuys', 'standouts'].flatMap((k) => f[k]).find((x) => x.ticker === t).netBn;

test('Frozen files are the ones audited and reconcile with each other', () => {
  assert.equal(createHash('sha256').update(csvBytes).digest('hex'), '8ece521bc6a16795b65c7e75edf68c6436b2581a67ed2a4e6eaf7af0b3567d0e');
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
  assert.equal(members.length, 520);
});

test('Headline figures recompute', () => {
  has(`${fmt(raw.weekly.ihsg.thisWeek, 3)}`);
  assert.equal(pct(raw.weekly.ihsg.lastWeek, raw.weekly.ihsg.thisWeek).toFixed(2), '-4.00');
  has(`${fmt(week, 3)} points`);
  has(`Rp${fmt(priorFlow.totals.allStocksForeignNetBn)}bn of the week before`);
  assert.equal(Math.round(flow.totals.allStocksForeignNetBn / priorFlow.totals.allStocksForeignNetBn), 2); // "twice"
  assert.ok(JSON.stringify(lastEdition).includes('4.94%')); // last week's yield signpost
  const avg = raw.weekly.avgDailyValueBn;
  has(`fell ${fmt(pct(avg.lastWeek, avg.thisWeek))}% to Rp${fmt(avg.thisWeek, 0)}bn`);
  const friday = raw.regularEstimateBn['2026-12-11'];
  has(`Ours is Rp${fmt(friday)}bn. That one day was ${(friday / flow.totals.allStocksForeignNetBn * 100).toFixed(1)}%`);
});

test('Stock groups, breadth and foreign flow by stock', () => {
  const banks = pick(['BBRI', 'BMRI', 'BBCA', 'BBNI']);
  has(`${fmt(pts(banks))} points`);
  has(`${fmt(pts(banks) / week * 100)}% of the fall`);
  has(`${Math.round(pts(banks) / week * 100)}% of the points`);
  const up = members.filter((m) => m.pct > 0), down = members.filter((m) => m.pct < 0);
  has(`${up.length} rose, ${down.length} fell, ${members.length - up.length - down.length} unchanged`);
  has(`the ${down.length} fallers took away ${fmt(pts(members.filter((m) => m.pts < 0)), 3)} and the ${up.length} risers gave back ${fmt(pts(members.filter((m) => m.pts > 0)), 3)}`);
  has(`cost another ${fmt(pts(pick(['BUMI', 'BRMS', 'ENRG', 'DEWA', 'VKTR'])))} points`);
  has(`Rp${fmt(flowOf(flow, 'BMRI') + flowOf(flow, 'BBRI'))}bn of the two big state banks`);
  has(`Regular trading, ${flow.universe.stocks} liquid large caps`);
  const b = pages.breadthWeekly, rose = b.up0to2 + b.upAbove2, fell = b.downBelow2 + b.down0to2, n = rose + fell + b.unchanged;
  has(`Across all ${n} stocks in IDX's weekly count, ${fell} fell and ${rose} rose, ${(fell / n * 100).toFixed(1)}% against ${(rose / n * 100).toFixed(1)}%`);
});

test('The weekly band is measured on 2026 closes', () => {
  const upTo = band.moves.filter((m) => m.week <= '2026-12-11'), before = upTo.slice(0, -1), as = band.asOf['2026-12-11'];
  assert.equal(upTo.length, 50);
  assert.equal(before.length, 49);
  assert.equal(before.filter((m) => m.pct < upTo.at(-1).pct).length, 10); // "Ten of the 49 weeks before this one"
  has(`${fmt(as.bandLow, 0)} to ${fmt(as.bandHigh, 0)}`);
  near(raw.weekly.ihsg.thisWeek * (1 + as.p10 / 100), as.bandLow, 1);
  near(raw.weekly.ihsg.thisWeek * (1 + as.p90 / 100), as.bandHigh, 1);
});

test('US figures recompute from FRED and the office closes', () => {
  const f = world.fred.series, off = world.longhandOffice.closes;
  edition.observations.usDays.forEach((r, i) => {
    assert.equal(r.spPct, +pct(f.SP500[i], f.SP500[i + 1]).toFixed(2));
    assert.equal(r.y10, world.treasury.yieldCurve[r.date]['10Y']);
  });
  has(`${fmt(pct(f.SP500[0], f.SP500[5]))}%`);
  edition.observations.usMega.forEach((m) => assert.equal(m.weekly, +pct(off[m.ticker]['2026-12-04'], off[m.ticker]['2026-12-11']).toFixed(2)));
  const mega = Object.fromEntries(edition.observations.usMega.map((m) => [m.ticker, m.weekly]));
  assert.equal(Math.round(mega.TSLA), -15);
  assert.ok(mega.AVGO > 9.5 && mega.AVGO < 11 && mega.META > 9.5 && mega.META < 11);
});

test('Late markets use their final closes and the median stock is not rounded twice', () => {
  const rowsOf = (w) => Object.fromEntries(read(`idx-week-pages-${w}`).global.rows.map((x) => [x[0], x]));
  const now = rowsOf('2026-12-11'), next = rowsOf('2026-12-18'), before = rowsOf('2026-12-04'), world19 = edition.observations.globalWeek;
  const row = (n) => world19.find((g) => g.name.startsWith(n)).weekly;
  ['India', 'Canada', 'Brazil', 'UK', 'Germany', 'France'].forEach((c) => assert.equal(row(c), +pct(now[c][2], next[c][2]).toFixed(2), c));
  ['Thailand', 'Vietnam', 'Philippines', 'Singapore'].forEach((c) => assert.equal(row(c), +pct(before[c][3], now[c][3]).toFixed(2), c));
  assert.equal(world19.length, 19);
  assert.deepEqual([...world19].sort((a, b) => a.weekly - b.weekly).slice(0, 3).map((g) => g.name.split(',')[0]), ['Taiwan', 'Singapore', 'Indonesia']);
  const moves = lines.slice(1).map((l) => l.split(',')).map((x) => pct(Number(x[2]), Number(x[3]))).sort((a, b) => a - b);
  assert.equal(moves.length, 520);
  has(`Median IHSG stock −${fmt((moves[259] + moves[260]) / 2)}%`);
  const office = world.longhandOffice.closes.AVGO;
  has(`another ${fmt(pct(office['2026-12-10'], office['2026-12-11']))}%`);
});
