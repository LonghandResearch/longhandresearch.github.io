// Static checks of the Outlook 2027 book edition (outlook-2027-book.html and its print edition).
// The checks that need a browser or PyMuPDF live in scripts/outlook-2027-book-check.mjs and .py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const page = read('outlook-2027-book.html');
// The first edition's redraws are in charts.json. The second revision's charts (Stage 8) are in charts-s*.json, one file per stage.
// A spec marked "retired" is kept as a record of a chapter the second revision replaced and is not drawn.
const chartFiles = ['charts.json', ...readdirSync(resolve(root, 'outlook-2027/book')).filter((f) => /^charts-s\d.*\.json$/.test(f)).sort()];
const allSpecs = Object.assign({}, ...chartFiles.map((f) => JSON.parse(read(`outlook-2027/book/${f}`)).charts));
const specs = Object.fromEntries(Object.entries(allSpecs).filter(([, s]) => !s.retired));
const css = read('assets/css/outlook-2027-book.css');

// Named entities the page may carry; any other one fails the test so a dash cannot hide behind it.
const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', minus: '−', mdash: '—', ndash: '–', middot: '·', hellip: '…', times: '×', deg: '°', plusmn: '±', shy: '' };
const unescape = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  if (!(e in ENT)) throw new Error(`unknown entity ${m}`);
  return ENT[e];
});
const text = (s) => unescape(s.replace(/<[^>]+>/g, ' ')).replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

test('the download links reach the print edition, which GitHub takes without a warning', () => {
  const links = [...page.matchAll(/<a\b[^>]*\bdownload\b[^>]*>/g)].map((m) => m[0].match(/href="([^"]+)"/)[1]);
  const book = links.filter((h) => h.endsWith('.pdf'));
  assert.ok(book.length >= 2, 'the hero and the closing download links');
  for (const href of new Set(links)) assert.ok(existsSync(resolve(root, href)), href);
  for (const href of new Set(book)) assert.ok(statSync(resolve(root, href)).size < 50 * 1024 * 1024, `${href} is under 50 MB`);
});

test('every chart in the chart files is drawn once, under its own title, and retired ones are not drawn', () => {
  const ids = Object.keys(specs);
  assert.ok(ids.length >= 60);
  for (const id of Object.keys(allSpecs).filter((k) => allSpecs[k].retired)) {
    assert.ok(String(allSpecs[id].retired).length > 10, `${id} says why it is retired`);
    assert.ok(!page.includes(`id="${id}"`), `${id} is retired and not on the page`);
  }
  for (const id of ids) {
    const figs = [...page.matchAll(new RegExp(`<figure class="fig chart crayon reveal" id="${id}">([\\s\\S]*?)</figure>`, 'g'))];
    assert.equal(figs.length, 1, `${id} appears once`);
    const title = figs[0][1].match(/<p class="ctitle2"[^>]*>([\s\S]*?)<\/p>/);
    assert.ok(title, `${id} has a title`);
    assert.equal(text(title[1]), text(specs[id].title).replace(/ /g, ' '), `${id} keeps its printed title`);
  }
});

test('every figure has a source and a year in its caption', () => {
  const figs = [...page.matchAll(/<figure class="fig\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/g)];
  assert.ok(figs.length >= 70);
  for (const [whole, body] of figs) {
    const cap = body.match(/<figcaption>([\s\S]*?)<\/figcaption>/);
    const name = (whole.match(/id="([^"]+)"/) || [, text(body).slice(0, 50)])[1];
    assert.ok(cap, `${name} has a caption`);
    const src = cap[1].match(/<span class="cap-src">([\s\S]*?)<\/span>/);
    assert.ok(src && text(src[1]), `${name} names its source`);
    const parts = [...cap[1].matchAll(/<span class="[^"]*">([\s\S]*?)<\/span>/g)].map((m) => text(m[1]));
    assert.match(parts.join(' '), /\b(19|20)\d{2}\b/, `${name} carries a year`);
  }
});

test('every chapter has its link in the contents panel', () => {
  const toc = page.match(/<nav[^>]*class="bk-toc"[\s\S]*?<\/nav>/);
  assert.ok(toc, 'the contents panel');
  const chapters = [...page.matchAll(/<section class="chopen" id="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(chapters.length >= 39);
  for (const id of chapters) assert.ok(toc[0].includes(`href="#${id}"`), id);
});

test('the page sets only in the house fonts', () => {
  const families = [...page.matchAll(/fonts\.googleapis\.com\/css2\?([^"]+)"/g)].flatMap((m) => [...unescape(m[1]).matchAll(/family=([^:&]+)/g)].map((f) => f[1].replace(/\+/g, ' ')));
  const house = ['Archivo', 'Besley', 'Brygada 1918', 'Gaegu', 'Schibsted Grotesk', 'Source Serif 4'];
  assert.ok(families.length > 0);
  for (const f of families) assert.ok(house.includes(f), `${f} is not a house font`);
  for (const decl of css.match(/font-family\s*:[^;}]+/g) || []) assert.doesNotMatch(decl, /\b(Inter|Caveat|Georgia|Times)\b/, decl);
});

test('the small drawings carry no words, which would print under 2 pt in a fallback font', () => {
  const dir = resolve(root, 'outlook-2027/book/art');
  const icons = readdirSync(dir).filter((f) => f.startsWith('icon_') && f.endsWith('.svg'));
  assert.ok(icons.length >= 20);
  for (const f of icons) assert.doesNotMatch(readFileSync(resolve(dir, f), 'utf8'), /<text\b/, f);
});

test('the reader copy keeps the house rules outside the first-edition charts and the formula block', () => {
  // First-edition chart pictures keep their own lettering, and the model's formula block is set as code.
  let body = page.match(/<main\b[\s\S]*<\/main>/)[0];
  body = body
    .replace(/<script\b[\s\S]*?<\/script>/g, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/g, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/g, ' ')
    .replace(/<pre\b[\s\S]*?<\/pre>/g, ' ')
    .replace(/<figure class="fig chart crayon reveal"[\s\S]*?<\/figure>/g, ' ');
  const copy = text(body);
  const hits = [];
  for (const [rule, re] of [['semicolon', /;/g], ['em dash', /—/g], ['en dash', /–/g], ['middle dot', /·/g], ['spaced slash', / \/ /g], ['the word PDF', /\bPDF\b/g], ['hyphen as a minus sign', /(?:^|[\s(\[])-\d/g]]) {
    for (const m of copy.matchAll(re)) hits.push(`${rule}: ...${copy.slice(Math.max(0, m.index - 40), m.index + 40)}...`);
  }
  assert.deepEqual(hits, []);
});
