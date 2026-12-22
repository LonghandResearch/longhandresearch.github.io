import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { data, dates, week, rank, october, problems } from '../scripts/world-index-closes.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`../weekly/${name}.json`, import.meta.url), 'utf8'));
const text = (name) => JSON.stringify(read(name).sections);
const of = (rows, country) => rows.find((r) => r.country === country);
const abs = (v) => Math.abs(v).toFixed(2);

test('IDX world tables recompute, chain and agree with outside closes', () => {
  assert.deepEqual(problems(), []);
  assert.equal(dates.length, 12);
  assert.equal(data.outsideChecks.length, 16);
});

test('The tables match the ones frozen with each edition', () => {
  const same = (date, rows) => rows.forEach(([c, ...v]) => {
    const country = c === 'South Korea' ? 'Korea' : c;
    assert.deepEqual(data.tables[date].rows.find((r) => r[0] === country), [country, ...v], `${date} ${country}`);
  });
  same('2026-11-06', read('market-2026-11-06').globalComparison.rows.map(([c, , ...v]) => [c, ...v]));
  ['2026-11-13', '2026-11-20'].forEach((d) => same(d, read(`market-${d}`).globalComparison.rows.map(([, c, , ...v]) => [c, ...v])));
  same('2026-12-04', read('idx-week-pages-2026-12-04').global.rows.map(([c, , ...v]) => [c, ...v]));
});

test('Dow closes in the next table equal FRED', () => {
  const close = Object.fromEntries(['2026-11-06', '2026-11-13', '2026-11-20'].flatMap((d) => read(`market-${d}`).usMarketsFred.DJIA));
  ['2026-10-30', '2026-11-06', '2026-11-13', '2026-11-20'].forEach((d) => assert.equal(of(week(d), 'US').to, close[d], d));
});

test('2 October: two indices fell more than the IHSG and Brazil led', () => {
  const w = week('2026-10-02'), jakarta = of(w, 'Indonesia').final;
  assert.deepEqual(w.filter((r) => r.final < jakarta).map((r) => r.country), ['Philippines', 'Turkey']);
  assert.deepEqual(w.filter((r) => r.final > 0).map((r) => r.country), ['Brazil', 'Japan', 'Taiwan', 'Australia']);
  assert.ok(text('2026-10-02').includes(`only two fell more, the PSEi and Turkey's BIST 100. Four rose, led by Brazil's Ibovespa, up ${abs(of(w, 'Brazil').final)}%, and Japan's Nikkei 225, up ${abs(of(w, 'Japan').final)}%`));
});

test('23 and 30 October: the Dow runs Friday to Friday', () => {
  const a = week('2026-10-23'), b = week('2026-10-30');
  assert.equal(read('2026-10-23').sections[2].blocks[2].rows[1][1], `The Dow rose ${abs(of(a, 'US').final)}%`);
  assert.equal(a.filter((r) => r.final < 0).length, 26);
  const fred = Object.fromEntries(read('market-2026-11-06').usMarketsFred.DJIA);
  const friday = (fred['2026-10-30'] / fred['2026-10-29'] - 1) * 100;
  assert.ok(text('2026-10-30').includes(`was up ${abs(of(b, 'US').printed)}% on the week at Thursday's close. It lost ${abs(friday)}% on Friday, after Jakarta had closed, and ended the week down ${abs(of(b, 'US').final)}%.`));
  assert.equal(rank(b, 'Indonesia'), b.length - 1);
});

test('October: Indonesia is still last and Brazil third from last on finished closes', () => {
  const o = october();
  assert.equal(o.Brazil.final, -9.88);
  assert.ok(Object.values(o).every((r) => r.final > -16.19));
});

test('4 December: the chart uses finished Friday closes', () => {
  const w = week('2026-12-04'), rows = read('2026-12-04').observations.globalWeek, t = text('2026-12-04');
  rows.filter((r) => !r.name.startsWith('United States')).forEach((r) => {
    const c = r.name.split(',')[0];
    assert.equal(r.weekly, of(w, c === 'South Korea' ? 'Korea' : c).final, r.name);
  });
  ['Germany', 'France', 'India', 'Brazil'].forEach((c) => assert.ok(t.includes(`${abs(of(w, c).final)}% instead of ${abs(of(w, c).printed)}%`), c));
  ['UK', 'Canada'].forEach((c) => assert.ok(Math.abs(of(w, c).final - of(w, c).printed) < 0.0301, c));
  assert.equal(rows.findIndex((r) => r.name.startsWith('Indonesia')) + 1, 10);
});
