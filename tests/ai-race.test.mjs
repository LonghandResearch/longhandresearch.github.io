// Checks of ai-race.html against its frozen data. Each past mistake found while the page was made is kept here as a test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const D = JSON.parse(read('updates/ai-race-2026-12-22.json'));
const page = read('ai-race.html');
const text = page.replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>|<sup[\s\S]*?<\/sup>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const near = (a, b, e = 0.11) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

test('the page is the output of the build script', () => {
  const before = page;
  execFileSync(process.execPath, [resolve(root, 'scripts/ai-race/build.mjs')]);
  assert.equal(read('ai-race.html'), before);
});

test('capex and cash flow totals add up, and capex passed cash flow only in the last quarter', () => {
  for (const q of D.cash) { near(sum(q.capex), q.capexTotal); near(sum(q.ocf), q.ocfTotal); }
  assert.deepEqual(D.cash.filter((q) => q.capexTotal > q.ocfTotal).map((q) => q.end), ['2026-09-30']);
  // Epoch AI's own table for the same five companies, read on 23 December 2026
  const epoch = { '2024-12-31': [136.3, 76.3], '2025-12-31': [180.9, 130.7], '2026-03-31': [157.9, 148.4] };
  for (const [end, [ocf, capex]] of Object.entries(epoch)) { const q = D.cash.find((x) => x.end === end); near(q.ocfTotal, ocf); near(q.capexTotal, capex); }
});

test('guided capex rounds to the figures the payoff model uses', () => {
  for (const [y, v] of Object.entries(D.payoff.capex)) near(D.guided[y === '2026' ? '2026 guidance' : y].total, v, 0.5);
  assert.equal(sum({ ...D.guided['2026 guidance'], total: 0 }), 730);
});

test('the payoff model can be recomputed by hand', () => {
  const total = 150 + 245 + 410 + 730, need = total * (1 / 5 + 0.1) / 0.6;
  assert.equal(D.payoff.need, Math.round(need));
  assert.equal(D.payoff.cover, Math.round(131 / need * 100));
  assert.ok(text.includes(`$${D.payoff.need}bn`) && text.includes(`${D.payoff.cover}%`));
  const at = (year, flat) => { let s = 0; for (let y = year - 4; y <= year; y++) s += D.payoff.capex[y] ?? flat; return s * 0.3 / 0.6; };
  assert.ok(131 * 2.5 ** 3 >= at(2029, 876) && 131 * 2.5 ** 2 < at(2028, 876), 'base case at 150% a year is covered in 2029');
  assert.ok(131 * 2 ** 4 < at(2030, 876), 'base case at 100% a year is not covered by 2030');
});

test('release counts in the text match the table, and no release is dated after the cut-off', () => {
  const y = D.releases.filter((r) => r.date.startsWith('2026')), us = y.filter((r) => r.region === 'US'), cn = y.filter((r) => r.region === 'China');
  assert.ok(text.includes(`Of ${us.length} American flagships in 2026, ${us.filter((r) => r.weights === 'closed').length} were closed.`));
  assert.ok(text.includes(`Of ${cn.length} Chinese ones, ${cn.filter((r) => r.weights === 'open').length} were open.`));
  assert.ok(D.releases.every((r) => r.date <= '2026-12-22'));
  assert.equal(new Set(D.releases.map((r) => r.dev)).size, 17);
  assert.equal(new Set(D.releases.map((r) => r.model)).size, D.releases.length, 'no model is listed twice');
});

test('market drops and multiples follow from close and high', () => {
  for (const m of D.market) assert.equal(m.off, Math.round((m.close / m.high - 1) * 100), m.name);
  near(D.labValue.anthropicNow, 13.366642276 * 137.85, 1);
});

test('every reference reaches a source, and every source is used', () => {
  const ids = new Set([...page.matchAll(/<li id="s(\d+)"/g)].map((m) => m[1])), used = new Set([...page.matchAll(/href="#s(\d+)"/g)].map((m) => m[1]));
  assert.deepEqual([...used].sort(), [...ids].sort());
  assert.ok(ids.size <= 20, 'the owner asked for the core sources only');
});

test('sources that were dropped or have a stake are handled as agreed', () => {
  for (const s of ['cryptobriefing', 'medium.com', 'finance.yahoo.com/quote']) assert.ok(!page.includes(s), s);
  assert.ok(text.includes('Menlo is an investor in Anthropic'));
  assert.ok(text.includes('Claude, an AI model made by Anthropic, helped research and write this report'));
});

test('the copy keeps the house rules', () => {
  assert.ok(!/[\u2013\u2014;\u00b7]/.test(text.replace(/&#?\w+;/g, '')), 'no dashes, semicolons or middle dots');
  assert.ok(!/\bPDF\b/i.test(text));
});

test('one scoreboard, no panels and no second set of headline numbers', () => {
  assert.equal([...page.matchAll(/data-chart="board"/g)].length, 1);
  for (const c of ['market-stats', 'air-figs', 'air-clocks', 'air-lane"']) assert.ok(!page.includes(c), c);
  const css = read('assets/css/ai-race.css').match(/\.air-ex \{[^}]*\}/)[0];
  assert.ok(!/background|border|shadow/.test(css), 'exhibits sit on the paper');
});

test('statements the second fact check found wrong stay fixed', () => {
  assert.ok(!text.includes('Three in four American firms'), 'no and do not know are two different answers');
  const worst = D.market.slice().sort((a, b) => a.close / a.high - b.close / b.high).slice(0, 3).map((m) => m.name);
  assert.deepEqual(worst, ['Oracle', 'Nvidia', 'Micron']);
  assert.ok(text.includes('Oracle, Nvidia and Micron have fallen furthest'));
  assert.ok(!text.includes('three to twelve years'));
  const four = D.cash.filter((c) => c.end.startsWith('2026')).reduce((a, c) => a + c.capexTotal - c.capex.ORCL, 0);
  near(four, 496.7);
  assert.ok(text.includes(`the four had spent $${Math.round(four * 10) / 10}bn`));
  assert.ok(!/NaN|undefined/.test(page.replace(/<script[\s\S]*?<\/script>/g, '')), 'no broken number reaches the page');
  assert.ok(!page.includes('cash flow went into the build'), 'a share of cash flow cannot be 116% of itself');
});

test('motion never stands between the reader and a figure', () => {
  // the page as served is the finished drawing. Hiding and moving is only ever done by page.js
  assert.ok(!/class="[^"]*\bwait\b/.test(page), 'nothing waits without the script');
  assert.equal([...page.matchAll(/class="act"/g)].length, 3);
  assert.equal([...page.matchAll(/class="fine pose"/g)].length, 3, 'one drawing per figure until it moves');
  assert.ok(/class="air-again" hidden/.test(page));
  const js = read('assets/js/ai-race/page.js');
  assert.ok(js.includes('prefers-reduced-motion: reduce') && js.includes('!calm.matches'));
  assert.ok(js.includes("addEventListener('beforeprint'"));
});

test('the twelve numbers are the data and nothing else', () => {
  const q = D.cash.at(-1), us = D.split['2026'], a = D.anthropicQ.at(-1), orcl = D.market.find((m) => m.t === 'ORCL');
  const want = [`${D.btos.at(-1).share}%`, `${Math.round(q.capexTotal / q.ocfTotal * 100)}%`, `${D.payoff.cover}%`, `${D.releases.length}`, `${D.arena[1][2] - D.arena[14][2]}`, `${Math.round(us['US closed'] / (us['US closed'] + us['US open']) * 100)}%`,
    `${Math.round(a[2] / a[1] * 100)}%`, '$901bn', `${Math.round(D.prices[0][3] / D.prices.at(-1)[3])}x`, `${D.spend[0][2]}%`, `\u2212${-orcl.off}%`, '$876bn'];
  assert.deepEqual([...page.matchAll(/<li><a href="#\w+"><b>([^<]+)<\/b>/g)].map((m) => m[1]), want, 'contents');
  assert.deepEqual([...page.matchAll(/class="air-vh">([^<]+)</g)].map((m) => m[1]), want, 'chapter margins');
  assert.ok(text.includes('$900.9bn'), 'the rounded $901bn is given in full in its chapter');
});
