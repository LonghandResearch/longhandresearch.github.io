import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const file = (name) => readFileSync(new URL(`../weekly/${name}`, import.meta.url));
const read = (name) => JSON.parse(file(`${name}.json`).toString('utf8'));
const raw = read('market-2026-12-04');
const prior = read('market-2026-11-27');
const pages = read('idx-week-pages-2026-12-04');
const flow = read('flowless-2026-12-04');
const world = read('world-2026-12-04');
const edition = read('2026-12-04');
const lastEdition = read('2026-11-27');
const csvBytes = file('idx-week-stocks-2026-12-04.csv');

const near = (a, b, tolerance = 0.000001) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const text = JSON.stringify(edition.sections) + JSON.stringify(edition.stats) + edition.deck + edition.title;
const has = (fragment) => assert.ok(text.includes(fragment), `missing: ${fragment}`);
const fmt = (v, d = 2) => Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a, b) => (b / a - 1) * 100;
const sum = (xs) => xs.reduce((a, x) => a + x, 0);

const members = csvBytes.toString('utf8').trim().split('\n').slice(1).map((l) => l.split(','))
  .map((c) => ({ t: c[0], pts: +c[1], prev: +c[2], close: +c[3], f: +c[4], value: +c[6] }));
members.forEach((m) => { m.pct = m.prev ? pct(m.prev, m.close) : 0; });
const pick = (ts) => ts.map((t) => members.find((m) => m.t === t));
const pts = (ms) => sum(ms.map((m) => m.pts));
const week = raw.weekly.ihsg.thisWeek - raw.weekly.ihsg.lastWeek;

test('Frozen files are the ones audited and reconcile with each other', () => {
  assert.equal(createHash('sha256').update(csvBytes).digest('hex'), '3339ac9897207168cbd43d3711499502db7a6ae7daa7c4306c7200c2f7b63c67');
  assert.ok(raw.checks.length === 23 && raw.checks.every((c) => c.ok));
  assert.equal(raw.daily[0].previous, prior.daily.at(-1).close);
  raw.daily.forEach((day, i) => {
    assert.equal(day.close, edition.observations.closes[i + 1].close);
    assert.equal(day.officialNetBn, edition.observations.foreignFlow[i].netBn);
    assert.equal(day.biUsdIdr, edition.observations.jisdor[i + 1].rate);
    assert.equal(day.close, edition.observations.days[i].close);
  });
  near(sum(raw.daily.map((d) => d.officialNetBn)), raw.weekly.officialNetBn.thisWeek, 0.011);
  near((raw.weeklyForeign.buyIdr - raw.weeklyForeign.sellIdr) / 1e9, raw.weekly.officialNetBn.thisWeek, 0.01);
  near(pts(members), week, 0.005);
  assert.equal(members.length, 522);
});

test('Investor pairs give each day net and the week composition', () => {
  const rows = pages.investors.pairsBn.rows;
  rows.forEach(([, , df, fd], i) => near(df - fd, raw.daily[i].officialNetBn, 1.5));
  const s = (k) => sum(rows.map((r) => r[k]));
  const c = pages.investors.composition;
  assert.equal(s(1) + s(2), c.foreignBuy);
  assert.equal(s(1) + s(3), c.foreignSell);
  const sk = edition.observations.sankey;
  assert.ok(JSON.stringify(sk).includes(String(+(s(1) / 1000).toFixed(3))));
});

test('Headline figures recompute', () => {
  const closes = raw.daily.map((d) => d.close);
  has(`${fmt(pct(raw.weekly.ihsg.lastWeek, raw.weekly.ihsg.thisWeek))}% to ${fmt(raw.weekly.ihsg.thisWeek, 3)}`);
  const byPts = [...members].sort((a, b) => b.pts - a.pts), five = byPts.slice(0, 5);
  assert.deepEqual(five.map((m) => m.t), ['AMMN', 'BBCA', 'TLKM', 'TPIA', 'MDKA']);
  has(`${fmt(pts(five) / week * 100)}% of the gain`);
  const restOfWeek = sum(raw.daily.slice(1).map((d) => d.officialNetBn));
  has(`Rp${fmt(restOfWeek)}bn`);
  has(`Rp${fmt(restOfWeek, 0)}bn`);
  // Last week's negative signpost line, and how far the lowest close stayed above it.
  assert.ok(JSON.stringify(lastEdition).includes('5,146.326'));
  has(`${fmt(Math.min(...closes) - 5146.326, 3)} points clear`);
  const usd = ((raw.weekly.ihsg.thisWeek / raw.weekly.ihsg.lastWeek) / (raw.daily.at(-1).biUsdIdr / 18375) - 1) * 100;
  assert.equal(usd.toFixed(2), '1.12');
});

test('The point bridge and the stock groups', () => {
  const pos = members.filter((m) => m.pts > 0), neg = members.filter((m) => m.pts < 0);
  assert.equal(pos.length, 247);
  assert.equal(neg.length, 135);
  has(`The 247 risers added ${fmt(pts(pos), 3)} points`);
  near(pts(neg), -31.303, 0.0005);
  const steps = edition.observations.bridge.steps;
  near(sum(steps.map((s) => s.v)), week, 0.01);
  const exits = pick(['BRPT', 'BRMS']);
  has(`took away ${fmt(pts(exits), 3)} between them`);
  has(`Rp${fmt(sum(exits.map((m) => m.f)))}bn`);
  const miners = pick(['AMMN', 'MDKA', 'MBMA', 'ANTM', 'INCO', 'TINS', 'EMAS']);
  // The seven metal miners that added the most points, and with BRMS (removed by MSCI) counted in.
  const metalsRanked = pick(['AMMN', 'MDKA', 'MBMA', 'ANTM', 'INCO', 'TINS', 'EMAS', 'ARCI', 'NICL', 'DKFT', 'BRMS']).sort((a, b) => b.pts - a.pts);
  assert.deepEqual(metalsRanked.slice(0, 7).map((m) => m.t).sort(), miners.map((m) => m.t).sort());
  has(`The seven leading metal miners added ${fmt(pts(miners), 3)} points`);
  const withBrms = pts(miners) + pick(['BRMS'])[0].pts;
  has(`the eight added ${fmt(withBrms, 3)} points, ${(withBrms / week * 100).toFixed(1)}% of the gain`);
  has(`added ${fmt(pts(miners))} points, ${(pts(miners) / week * 100).toFixed(1)}% of the gain`);
  has(`Rp${fmt(sum(miners.map((m) => m.f)))}bn of buying`);
  const allF = sum(members.map((m) => m.f));
  has(`net foreign selling of Rp${fmt(allF)}bn`);
  has(`net buying of Rp${fmt(allF - sum(exits.map((m) => m.f)))}bn`);
  const [ammn, mdka] = pick(['AMMN', 'MDKA']);
  assert.ok(Math.round(ammn.pct) === 8 && Math.round(mdka.pct) === 8);
});

test('Breadth, value, foreign share and Flowless', () => {
  const b = pages.breadthWeekly, down = b.downBelow2 + b.down0to2, up = b.up0to2 + b.upAbove2;
  has(`${up} rose, ${down} fell and ${b.unchanged} did not change`);
  const rest = raw.daily.slice(1).map((d) => d.markets.RG.valueIdr / 1e12);
  has(`Rp${(raw.daily[0].markets.RG.valueIdr / 1e12).toFixed(2)}tn on Monday against Rp${(sum(rest.map((v) => +v.toFixed(2))) / 4).toFixed(2)}tn`);
  const avg = raw.weekly.avgDailyValueBn;
  // IDX prints the change from unrounded values: 2,234 on 9,587, 23.30%. The rounded inputs give 23.29%.
  assert.equal((2234 / avg.lastWeek * 100).toFixed(2), '23.30');
  near(avg.thisWeek - avg.lastWeek, 2234, 1.01); // 2,233 from the rounded values
  has(`23.30% to Rp${fmt(avg.thisWeek, 0)}bn`);
  const share = (m) => { const t = m.weekly.marketTotals; return (m.weekly.foreign.buyIdr + m.weekly.foreign.sellIdr) / 2 / (t.RG.valueIdr + t.NG.valueIdr + t.TN.valueIdr) * 100; };
  has(`rose to ${Math.round(share(raw))}% of the week's value from ${Math.round(share(prior))}%`);
  assert.deepEqual(pages.investors.foreignSharePct, { lastWeek: Math.round(share(prior)), thisWeek: Math.round(share(raw)) });
  has(`For the ${flow.universe.stocks} liquid large caps`);
  has(`Rp${fmt(flow.totals.allStocksForeignNetBn - raw.weekly.officialNetBn.thisWeek)}bn less negative`);
});

test('US figures recompute from FRED, the Treasury and the office closes', () => {
  const f = world.fred.series, off = world.longhandOffice.closes, days = world.days;
  const sp = [...f.SP500.slice(0, 5), world.sp500Close20261204.value];
  near(f.SP500[0], 7297.49);
  assert.equal(pct(sp[0], sp[5]).toFixed(2), '-0.01');
  // Day tickets: every change recomputes from the closes, every yield equals the Treasury curve.
  const tick = edition.observations.usDays;
  tick.forEach((r, i) => {
    assert.equal(r.date, days[i + 1]);
    assert.equal(r.sp, +sp[i + 1].toFixed(2));
    assert.equal(r.spPct, +pct(sp[i], sp[i + 1]).toFixed(2));
    assert.equal(r.nasdaqPct, +pct(f.NASDAQCOM[i], f.NASDAQCOM[i + 1]).toFixed(2));
    assert.equal(r.dowPct, +pct(f.DJIA[i], f.DJIA[i + 1]).toFixed(2));
    const y = world.treasury.yieldCurve.rows[r.date];
    assert.equal(r.y10, y ? y['10Y'] : null);
    if (y && f.DGS10[i + 1] !== null) assert.equal(y['10Y'], f.DGS10[i + 1]);
  });
  has(`went into Friday up ${fmt(pct(sp[0], sp[4]))}% on the week`);
  has(`erased a ${fmt(pct(sp[0], sp[4]))}% gain`);
  has(`ended ${fmt(sp[0] - sp[5])} points below last Friday`);
  has(`Nasdaq +${fmt(pct(f.NASDAQCOM[0], f.NASDAQCOM[5]))}%, Dow −${fmt(pct(f.DJIA[0], f.DJIA[5]))}%`);
  has(`S&P 500 −${fmt(pct(sp[4], sp[5]))}% on Friday`);
  // The eight large stocks and the two named in the text.
  edition.observations.usMega.forEach((m) => assert.equal(m.weekly, +pct(off[m.ticker]['2026-11-27'], off[m.ticker]['2026-12-04']).toFixed(2)));
  has(`Nvidia fell ${fmt(pct(off.NVDA['2026-11-27'], off.NVDA['2026-12-04']))}% over the week and Microsoft ${fmt(pct(off.MSFT['2026-11-27'], off.MSFT['2026-12-04']))}%`);
  assert.equal(edition.observations.usMega.filter((m) => m.weekly > 0).length, 4);
  // Day moves quoted for Nvidia and Broadcom come from the same closes as the table.
  const dd = (t, a, b) => Math.abs(pct(off[t][a], off[t][b])).toFixed(1);
  has(`Nvidia rose ${dd('NVDA', '2026-11-30', '2026-12-01')}% on the day of his House interviews, fell ${dd('NVDA', '2026-12-01', '2026-12-02')}% the next day and ${dd('NVDA', '2026-12-02', '2026-12-03')}% after the Senate hearing`);
  const notes = edition.observations.usDays.map((r) => r.note).join(' ');
  assert.ok(notes.includes(`Nvidia +${dd('NVDA', '2026-11-30', '2026-12-01')}%`));
  assert.ok(notes.includes(`Nvidia −${dd('NVDA', '2026-12-01', '2026-12-02')}%`));
  assert.ok(notes.includes(`Broadcom +${dd('AVGO', '2026-11-27', '2026-11-30')}%`));
  assert.ok(notes.includes(`Nvidia −${dd('NVDA', '2026-12-03', '2026-12-04')}% on reports`) && notes.includes(`Broadcom −${dd('AVGO', '2026-12-03', '2026-12-04')}%, AMD`));
  assert.ok(notes.includes(`10-year eased to ${world.treasury.yieldCurve.rows['2026-12-04']['10Y']}%`));
  has(`10-year yield eased to ${world.treasury.yieldCurve.rows['2026-12-04']['10Y']}%`);
  // Technology's first four days, from the office closes.
  has(`it had risen ${fmt(pct(off.XLK['2026-11-27'], off.XLK['2026-12-03']))}% over the first four days`);
  assert.equal(world.secNvidia.accepted, '2026-12-04T21:45:13Z');
  assert.ok(notes.includes(`Dow gained ${(f.DJIA[3] - f.DJIA[2]).toFixed(2)} points`));
  // Credit and volatility to Thursday.
  has(`VIX down from ${f.VIXCLS[0]} to ${f.VIXCLS[4]}`);
  has(`spread down from ${f.BAMLH0A0HYM2[0].toFixed(2)} to ${f.BAMLH0A0HYM2[4].toFixed(2)} points`);
});

test('Rates, prices and jobs recompute from the Treasury and FRED', () => {
  const y = world.treasury.yieldCurve.rows, a = y['2026-11-27'], b = y['2026-12-03'], f = world.fred.series;
  const d = (k) => (b[k] - a[k]).toFixed(2);
  assert.equal(d('2Y'), '0.17'); assert.equal(d('10Y'), '0.14'); assert.equal(d('30Y'), '0.09'); assert.equal(d('3M'), '-0.01');
  has(`rose ${d('2Y')} points in four days`);
  has(`jumped ${(y['2026-12-01']['10Y'] - y['2026-11-30']['10Y']).toFixed(2)} points on Tuesday`);
  assert.equal((f.T10Y2Y[4] - f.T10Y2Y[0]).toFixed(2), '-0.03');
  assert.equal((f.T5YIE[4] - f.T5YIE[0]).toFixed(2), '-0.01');
  const m = world.fredMonthly;
  has(`${fmt(pct(m.PCEPI['2025-10-01'], m.PCEPI['2026-10-01']))}% above a year earlier in October, ${fmt(pct(m.PCEPILFE['2025-10-01'], m.PCEPILFE['2026-10-01']))}% without food and energy`);
  has(`Job openings rose to ${(m.JTSJOL['2026-10-01'] / 1000).toFixed(3)} million`);
  has(`claims fell to ${m.ICSA['2026-11-28'].toLocaleString('en-US')}`);
  assert.equal(m.PAYEMS['2026-11-01'] - m.PAYEMS['2026-10-01'], world.bls.nonfarmChangeThousands);
  assert.equal(m.UNRATE['2026-11-01'], world.bls.unemploymentRatePct);
  assert.deepEqual(world.fed.targetRange, [f.DFEDTARL[5], f.DFEDTARU[5]]);
});

test('US budget figures recompute from the Treasury statements', () => {
  const t = world.treasury.mts, bn = (v) => fmt(v / 1e9), ch = (a, b) => fmt(pct(a, b));
  has(`$${bn(t.fy2026.deficit)}bn in the fiscal year to September 2026, ${ch(t.fy2025.deficit, t.fy2026.deficit)}% more`);
  has(`$${bn(t.oct2026.deficit)}bn against $${bn(t.oct2025.deficit)}bn`);
  has(`receipts fell ${ch(t.oct2025.receipts, t.oct2026.receipts)}% and outlays rose ${ch(t.oct2025.outlays, t.oct2026.outlays)}%`);
  has(`+${ch(t.oct2025.deficit, t.oct2026.deficit)}%`);
  near(t.oct2026.receipts - t.oct2026.outlays, -t.oct2026.deficit, 0.01);
  const debt = world.treasury.debtToPenny;
  has(`$${bn(debt['2026-12-03'].total)}bn`);
  has(`$${bn(debt['2025-12-03'].total)}bn`);
  has(`+${ch(debt['2025-12-03'].total, debt['2026-12-03'].total)}%`);
  has(`debt rose $${bn(debt['2026-12-03'].total - debt['2025-12-03'].total)}bn in a year`);
  assert.equal(new Date('2026-11-01T00:00:00Z').getUTCDay(), 0);
  assert.equal(new Date('2025-11-01T00:00:00Z').getUTCDay(), 6);
});

test('Indonesia budget shares recompute from the reported figures', () => {
  const b = world.indonesiaBudget, o = b.toOct31, t = b.targets;
  const share = (a, c) => (a / c * 100).toFixed(1);
  has(`collected ${share(o.revenue, t.revenue)}% of its revenue target and spent ${share(o.spending, t.spending)}% of its budget`);
  assert.equal(share(o.tax, t.tax), '76.2');
  has(`${(100 - o.tax / t.tax * 100).toFixed(1)}% of the year's tax target`);
  near(o.spending - o.revenue, o.deficit, 0.11);
  near(t.spending - t.revenue, t.deficit, 0.01);
  has(`JISDOR's ${edition.observations.days.at(-1).jisdor.toLocaleString('en-US')} on Friday`);
});
