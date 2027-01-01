#!/usr/bin/env node
// Builds the book edition of Longhand Outlook 2027 as one page, outlook-2027-book.html.
//
//   Text     outlook-2027/book/md/n*.md, the chapters of the revision pack of 12 Dec 2026, and s1 to s7, the chapters of
//            the second revision (Stage 8, 22 Dec 2026), in the order of ORDER below
//   Drawings outlook-2027/book/art/*.svg, from scripts/outlook-2027-book-draw.mjs
//   Charts   outlook-2027/book/charts.json, the first edition's 67 charts redrawn in crayon with the
//            same titles and values by scripts/outlook-2027-book-charts.mjs (the first edition's PNGs
//            stay in outlook-2027/book/figs as the measured reference, and the page no longer shows them)
//   RPT-030  the range board and sections of outlook-2027.html, copied byte for byte into the
//            United States and Indonesia chapters wherever the text has {{rpt030 ...}}
//
// The Markdown is the small set the pack uses: parts (#), chapters (##), sections (### and ####),
// paragraphs, pipe tables, bullet and numbered lists, one fenced block, the pack's blocks
// (:::lede, :::keyfigures, :::cards, :::note, :::trigger, :::footnote, :::bridge) and markers
// ({{fig}}, {{chart}}, {{pagebreak}}). Text is escaped. Only the pack's endnote and source-number
// tags (sup, a, span) pass through. The same page prints the book: see outlook-2027-book-print.mjs.
//
// Usage: node scripts/outlook-2027-book.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderChart } from './outlook-2027-book-charts.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const BOOK = 'outlook-2027/book';
// BOOK_OUT and BOOK_ORDER are for checking one file on its own while the others are being written (Stage 8, 21 Dec 2026).
const PAGE = process.env.BOOK_OUT || 'outlook-2027-book.html';
const PRINT = 'outlook-2027/longhand-outlook-2027-book.pdf';
const ORDER = process.env.BOOK_ORDER ? process.env.BOOK_ORDER.split(',') : ['n01', 'n02', 'n04', 'n05a', 's2-credit', 's5-liquidity', 's3-valuation', 's4-breadth', 'n05b', 'n06a', 's6-loose-ends', 's1-validation', 's7-accountability', 'n06b', 'n07', 'n08'];
const PART_ART = { 'The 2027 view': 'part_A', 'The regions': 'part_regions', 'The United States and Indonesia': 'part_usid', 'The 2027 predictions': 'part_B', 'Checks on the view': 'part_checks', 'How we will be graded': 'part_graded', 'Full lists and method': 'part_appx', Sources: 'part_sources' };
const CHAPTER_ART = { fuji: 'ill_fuji', yen_bond: 'ill_yen_bond', calendar: 'ill_calendar' };
const TAGCLS = { overweight: 'ow', neutral: 'n', underweight: 'uw' };
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
// How many parts the book has, for the "Part 2 of 7" line on each part's title page.
const PARTS = !process.env.BOOK_ORDER ? ['n01', 'n02', 'n04', 'n05a', 's2-credit', 's5-liquidity', 's3-valuation', 's4-breadth', 'n05b', 'n06a', 's6-loose-ends', 's1-validation', 's7-accountability', 'n06b', 'n07', 'n08'].reduce((n, f) => n + (read(`${BOOK}/md/${f}.md`).match(/^# /gm) || []).length, 0) : 1;
// charts.json holds the first edition's redraws. The second revision's charts (Stage 8) sit in charts-s*.json, one file
// per stage, so the stages can be written side by side. A spec with "retired" set is kept as a record and not drawn.
const CHARTS = Object.assign({}, ...['charts.json', ...readdirSync(path.join(root, BOOK)).filter((f) => /^charts-s\d.*\.json$/.test(f)).sort()].map((f) => JSON.parse(read(`${BOOK}/${f}`)).charts));

/* ---------- RPT-030, byte for byte ---------- */
const rptHtml = read('outlook-2027.html');
// The book reads as research, not as a repository (owner, 13 Dec 2026): its copy of the report drops the
// download list and the links to model and data files. The report's own page keeps them.
const SECNAME = { 1: 'judgement', 2: 'scorecard', 4: 'Wall Street to Jakarta', 6: 'commodities', 8: 'AI and technology', 9: 'bad year' };
const forBook = (h) => {
  const out = h
    .replace(/<ul class="o-downloads">[\s\S]*?<\/ul>\n?/g, '')
    .replace(/<a (?:download="" )?href="[^"]+\.(?:json|csv)">(?:Model file|Data file|JSON)<\/a>/g, '')
    .replace('Every number, <em>downloadable</em>', 'Every number, <em>sourced</em>')
    .replace(' These are the files behind every exhibit.', '')
    .replace(', and each test is in its model file.', '.')
    .replace('Every figure is read from the one model file under Method and data.', 'Every figure comes from our model, described under Method and data.')
    // The report's sections sit with their subjects across the book (owner, 13 Dec 2026), so its section numbers
    // are hidden and its "section 06" style references name the section instead.
    .replace(' and section 09 the bad year we would least like to see', ' and the bad year section what we would least like to see')
    .replace(/\b([Ss])ection 0([124689])\b/g, (m, s, n) => `${s === 'S' ? 'The' : 'the'} ${SECNAME[n]} section`);
  if (/\.(?:json|csv)"|Model file|Data file/.test(out.replace(/data-[a-z-]+="[^"]+"/g, ''))) throw new Error('A file link is left in the report copy');
  return out;
};
const RPT = new Map();
{
  const board = rptHtml.match(/<section aria-labelledby="board-title" class="o-board">[\s\S]*?<\/section>/);
  if (board) RPT.set('board', forBook(board[0]));
  for (const m of rptHtml.matchAll(/<section aria-labelledby="[^"]+" class="o-section" id="([a-z]+)">[\s\S]*?<\/section>/g)) RPT.set(m[1], forBook(m[0]));
  // Sectors covers both markets. The book splits it at its United States heading, so each half sits in its own
  // region chapter, and gives each half a head that names only its market.
  const sc = RPT.get('sectors');
  const cut = sc.indexOf('<h3 class="o-sub">United States:');
  if (cut < 0) throw new Error('Sectors has no United States heading');
  const idHalf = sc.slice(0, cut)
    .replace('<h2 id="sc-title">Sectors in both markets, <em>as themes</em></h2>', '<h2 id="sc-title">Sectors in Jakarta, <em>as themes</em></h2>')
    .replace('All eleven IDX-IC sectors in Jakarta and Kenneth French&rsquo;s twelve industries on Wall Street, with no stock lists.', 'All eleven IDX-IC sectors, with no stock lists.');
  if (!idHalf.includes('Sectors in Jakarta') || !idHalf.includes('All eleven IDX-IC sectors, with no')) throw new Error('Sectors head changed');
  RPT.set('sectors-id', `${idHalf.replace('id="sectors"', 'id="sectors-id"')}</section>`);
  const usHalf = sc.slice(cut).replace('the ones used for Jakarta in Exhibit 19', 'the ones used for Jakarta in Exhibit 19, in the Indonesia chapter');
  if (!usHalf.includes('Exhibit 19, in the Indonesia chapter')) throw new Error('Sectors no longer points to Exhibit 19');
  RPT.set('sectors-us', `<section aria-labelledby="sc-us-title" class="o-section" id="sectors-us">\n<div class="o-section-head"><span class="o-num">07</span><div>\n<p class="o-kicker">Sectors</p>\n<h2 id="sc-us-title">Sectors on Wall Street, <em>as themes</em></h2>\n<p class="o-standfirst">Kenneth French&rsquo;s twelve industries, with no stock lists.</p>\n</div></div>\n${usHalf}`);
  RPT.delete('sectors');
}
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const rptNum = (id) => (id === 'board' ? null : strip(RPT.get(id).match(/<span class="o-num">([^<]+)<\/span>/)[1]));
const rptKicker = (id) => (id === 'board' ? strip(RPT.get(id).match(/<h2 id="board-title">([\s\S]*?)<\/h2>/)[1]) : strip(RPT.get(id).match(/<p class="o-kicker">([\s\S]*?)<\/p>/)[1]));
const rptAnchor = (id) => (id === 'board' ? 'board-title' : id);
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
function rptProv(ids) {
  const nums = ids.filter((i) => i !== 'board').map(rptNum);
  const bits = [];
  if (ids.includes('board')) bits.push('the range board');
  if (nums.length) bits.push(`${nums.length > 1 ? 'sections' : 'section'} ${andList(nums)}`);
  return `RPT-030: ${andList(bits)}`;
}

/* ---------- Inline text ---------- */
const esc = (s) => String(s).replace(/&(?![a-zA-Z]+;|#\d+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escText = (s) => String(s).replace(/&(?![a-zA-Z]+;|#\d+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const TAG = /<\/?(?:sup|a|span)\b[^>]*>/g;
function plain(s, links) {
  if (!links) return escText(s);
  let out = '', last = 0;
  for (const m of s.matchAll(/https?:\/\/[^\s<>"]+/g)) {
    const url = m[0].replace(/[.,;:)]+$/, '');
    out += escText(s.slice(last, m.index)) + `<a href="${esc(url)}">${escText(url)}</a>`;
    last = m.index + url.length;
  }
  return out + escText(s.slice(last));
}
function inline(text, links = false) {
  let out = '', last = 0;
  for (const m of text.matchAll(TAG)) { out += plain(text.slice(last, m.index), links) + m[0]; last = m.index + m[0].length; }
  return out + plain(text.slice(last), links);
}
const iconSplit = (t) => {
  const m = t.match(/\s*\{icon=([a-z_]+)\}/);
  return m ? [(t.slice(0, m.index) + t.slice(m.index + m[0].length)).trim(), m[1]] : [t.trim(), null];
};
// A part or chapter heading: its title and its attributes. {deck=...} is the plain name printed under the title,
// {tag=...} a qualifier set beside it (see scripts/outlook-2027-book-titles.py), {icon=...} and {from=...} as before.
function heading(L) {
  const at = {};
  const text = L.replace(/\s*\{(icon|from|deck|tag|intro)=([^}]*)\}/g, (m, k, v) => { at[k] = v.trim(); return ''; }).replace(/^#+\s*/, '').trim();
  return [text, at];
}
// A market chapter's deck ends in its stance, which takes the stance's colour, as on the cards.
const deckHtml = (d) => {
  const m = d.match(/^(.*): (overweight|neutral|underweight)$/);
  return m ? `${escText(m[1])}: <span class="st st-${TAGCLS[m[2]]}">${m[2]}</span>` : escText(d);
};
const deckLine = (cls, at) => (at.deck || at.tag ? `<p class="${cls}">${at.deck ? deckHtml(at.deck) : ''}${at.tag ? `${at.deck ? ' ' : ''}<span class="chtag">${escText(at.tag)}</span>` : ''}</p>` : '');
const artSrc = (name) => `${BOOK}/art/${name}.svg`;
let svgCount = 0;
function svgInline(name, cls, label) {
  const k = ++svgCount;
  let t = read(artSrc(name)).trim();
  t = t.replaceAll(`id="cr-${name}"`, `id="cr-${name}-${k}"`).replaceAll(`url(#cr-${name})`, `url(#cr-${name}-${k})`);
  const a11y = label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true" focusable="false"';
  return t.replace(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="\d+" height="\d+"/, `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}"${a11y}`);
}
// A chart never shrinks below the width at which its smallest label (13 units in every drawing) is 8 pt,
// that is 32/3 px. On a narrower screen its box scrolls sideways instead (outlook-2027-book.css).
function minW(svg) {
  const w = +((svg.match(/viewBox="0 0 ([\d.]+) /) || [])[1]);
  if (!w) throw new Error('A chart has no viewBox');
  return svg.replace('<svg ', `<svg style="--minw:${Math.ceil((w * 32) / 39)}px" `);
}
// A caption is "source · period" as printed in the pack. Where the printed caption carries no date, the md
// adds one after " || ", and it sets as a line of its own so the printed words stay as they were.
function caption(cap) {
  // "data in x.csv" reads as a "Data file" link, as RPT-030 labels its data, so no file name shows in the caption.
  const has = (f) => existsSync(path.join(root, BOOK, 'data', f));
  const link = (s) => inline(s).replace(/\b([Dd]ata in )?([a-z0-9_]+\.csv)\b/g, (m, d, f) => (has(f) ? `<a href="${BOOK}/data/${f}">${d ? 'Data file' : f}</a>` : m));
  const [printed, note] = cap.split(' || ');
  const [src, ...rest] = printed.split(' · ');
  return `<figcaption><span class="cap-src">${link(src)}</span>${rest.map((r) => `<span class="cap-per">${link(r)}</span>`).join('')}${note ? `<span class="cap-per cap-note">${link(note.trim())}</span>` : ''}</figcaption>`;
}
const isNum = (c) => /^[−+-]?[$€¥£₹]?(?:Rp|NT\$|KRW )?[\d.,]+(?:%|x|bp|bn|tn|pp)?(?: \(\d+%\))?$/.test(c.trim());

/* ---------- Blocks ---------- */
const LIST = /^(\s*)(-|\d+\.)\s+(.*)$/;
function list(lines, i) {
  const items = [];
  while (i < lines.length) {
    const L = lines[i], m = L.match(LIST);
    if (m) { items.push({ indent: m[1].length, ordered: m[2] !== '-', num: parseInt(m[2], 10), text: m[3] }); i++; continue; }
    if (L.trim() === '') {
      let j = i + 1; while (j < lines.length && lines[j].trim() === '') j++;
      if (j < lines.length && LIST.test(lines[j]) && items.length && LIST.exec(lines[j])[2].endsWith('.') === items[items.length - 1].ordered) { i = j; continue; }
      break;
    }
    if (/^\s+\S/.test(L) && items.length) { items[items.length - 1].text += ' ' + L.trim(); i++; continue; }
    break;
  }
  let html = '';
  const stack = [];
  items.forEach((it) => {
    const tag = it.ordered ? 'ol' : 'ul';
    if (!stack.length || it.indent > stack[stack.length - 1].indent) {
      html += `<${tag}${it.ordered && it.num !== 1 ? ` start="${it.num}"` : ''}>`;
      stack.push({ indent: it.indent, tag });
    } else {
      while (stack.length > 1 && it.indent < stack[stack.length - 1].indent) html += `</li></${stack.pop().tag}>`;
      html += '</li>';
    }
    html += `<li>${inline(it.text, true)}`;
  });
  while (stack.length) html += `</li></${stack.pop().tag}>`;
  return [html, i];
}
function table(lines, i) {
  const rows = [];
  while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(lines[i].trim()), i++;
  const cells = (r) => r.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const sep = rows[1] && /^\|?\s*:?-{3,}/.test(rows[1]);
  const head = sep ? cells(rows[0]) : null;
  const body = (sep ? rows.slice(2) : rows).map(cells);
  // As RPT-030 sets its tables: a column that is mostly numbers is right-aligned, its header with it, and
  // the first column stays left. A number never breaks across lines, nor does a short header.
  const ncol = Math.max(head ? head.length : 0, ...body.map((r) => r.length));
  const numCol = Array.from({ length: ncol }, (_, k) => {
    const cs = body.map((r) => (r[k] || '').trim()).filter(Boolean);
    return k > 0 && cs.length > 0 && cs.filter(isNum).length / cs.length >= 0.5;
  });
  // A number keeps its bracket on its line, as in "3,400 (25%) and 4,700 (20%)" or "3,870.89 (9 Dec)",
  // and a word joined to a number, such as end-2027 or RPT-030, never breaks at its hyphen. Only the text
  // between tags is touched, so a link's address stays as it is.
  const keep = (h) => h.split(/(<[^>]+>)/).map((s) => (s.startsWith('<') ? s : s
    .replace(/\b([A-Za-z]+-\d{2,4})\b/g, '<span class="keep">$1</span>')
    .replace(/(\d[\d,.]*(?:%|x|bp)?) \(([^()<>]{1,12})\)/g, '<span class="keep">$1 ($2)</span>'))).join('');
  const td = (c, k, tag) => {
    const cls = [numCol[k] ? 'n' : '', (tag === 'td' ? isNum(c) : c.trim().length <= 14) ? 'nw' : ''].filter(Boolean).join(' ');
    return `<${tag}${cls ? ` class="${cls}"` : ''}>${keep(inline(c))}</${tag}>`;
  };
  return [`<div class="bk-table"><table>${head ? `<thead><tr>${head.map((c, k) => td(c, k, 'th')).join('')}</tr></thead>` : ''}<tbody>${body.map((r) => `<tr>${r.map((c, k) => td(c, k, 'td')).join('')}</tr>`).join('')}</tbody></table></div>`, i];
}
function cards(buf) {
  return `<div class="cards">${buf.filter((l) => l.startsWith('- ')).map((l) => {
    const bits = l.slice(2).split('|').map((b) => b.trim());
    let [tag, title, text] = bits.length >= 3 ? [bits[0], bits[1], bits.slice(2).join('|')] : bits.length === 2 ? ['', bits[0], bits[1]] : ['', '', bits[0]];
    const [t2, ic] = iconSplit(title); title = t2;
    const low = tag.toLowerCase();
    let cls = TAGCLS[low.split(' ')[0]] || 'x';
    if (low.startsWith('bull')) cls = 'ow';
    if (low.startsWith('bear')) cls = 'uw';
    if (low.startsWith('base')) cls = 'n';
    const icon = ic ? `<img class="cardicon" src="${artSrc('icon_' + ic)}" alt="" width="48" height="48">` : '';
    return `<div class="card c-${cls} reveal">${icon}<p class="ctag">${escText(tag)}</p><p class="ctitle">${inline(title)}</p><p class="ctext">${inline(text)}</p></div>`;
  }).join('')}</div>`;
}
function keyfigures(buf) {
  const items = buf.filter((l) => l.startsWith('- ')).map((l) => l.slice(2));
  return `<div class="keyfigs n${items.length}">${items.map((a) => {
    const [v, lab = ''] = [a.split('|')[0], a.split('|').slice(1).join('|')];
    return `<div class="kf reveal"><p class="kfv" data-final="${esc(v.trim())}">${inline(v.trim())}</p><p class="kfl">${inline(lab.trim())}</p></div>`;
  }).join('')}</div>`;
}

const toc = [];
const usedCharts = new Set();
let partNo = 0, chapNo = 0, curPart = '';
function render(lines, nested = false) {
  const out = [];
  let i = 0, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(' '), true)}</p>`); para = []; } };
  while (i < lines.length) {
    const L = lines[i];
    if (L.trim() === '') { flush(); i++; continue; }
    if (!nested && /^# /.test(L)) {
      flush(); partNo++;
      const [title, at] = heading(L);
      curPart = title;
      const id = `part-${partNo}`;
      const art = PART_ART[at.deck || title];
      if (!art) throw new Error(`No part drawing for ${title}`);
      toc.push({ kind: 'part', title, deck: at.deck || '', id });
      out.push(`<section class="partdiv" id="${id}"><p class="bk-kicker">Part ${partNo} of ${PARTS}</p><h1>${escText(title)}</h1>${deckLine('partdeck', at)}${at.intro ? `<p class="partintro">${escText(at.intro)}</p>` : ''}<ul class="partlist" data-part="${id}"></ul>${svgInline(art, 'partart draw')}</section>`);
      i++; continue;
    }
    if (!nested && /^## /.test(L)) {
      flush(); chapNo++;
      const [t, at] = heading(L);
      const ic = at.icon || null, from = at.from || '';
      const id = `ch${chapNo}`;
      toc.push({ kind: 'chap', title: t, deck: at.deck || '', tag: at.tag || '', id });
      let j = i + 1, slot = null;
      while (j < lines.length && !/^#{1,2} /.test(lines[j])) { const s = lines[j].match(/^\{\{rpt030 ([a-z\- ]+?)\s*(?:\|[^}]*)?\}\}\s*$/); if (s) { slot = s[1].trim().split(/\s+/); break; } j++; }
      if (slot) slot.forEach((sid) => toc.push({ kind: 'sub', title: rptKicker(sid), id: rptAnchor(sid) }));
      const art = CHAPTER_ART[ic] || `icon_${ic || 'doc'}`;
      out.push(`<section class="chopen" id="${id}"><div class="chhead">${svgInline(art, `chicon draw${ic === 'fuji' ? ' big' : ''}`)}<div><p class="bk-kicker">${escText(curPart)}</p><h2>${escText(t)}</h2>${deckLine('chdeck', at)}</div></div></section>`);
      i++; continue;
    }
    const h = L.match(/^(#{3,4}) (.*)$/);
    if (h) {
      flush();
      const [t, ic] = iconSplit(h[2]);
      const tag = h[1].length === 3 ? 'h3' : 'h4';
      out.push(`<${tag}>${ic ? `<img class="secicon" src="${artSrc('icon_' + ic)}" alt="" width="24" height="24">` : ''}${inline(t)}</${tag}>`);
      i++; continue;
    }
    if (/^:::\S/.test(L.trim())) {
      flush();
      const kind = L.trim().slice(3);
      let j = i + 1; const buf = [];
      while (j < lines.length && lines[j].trim() !== ':::') buf.push(lines[j++]);
      i = j + 1;
      if (kind === 'lede') out.push(`<div class="lede">${render(buf, true)}</div>`);
      else if (kind === 'keyfigures') out.push(keyfigures(buf));
      else if (kind === 'cards') out.push(cards(buf));
      else if (kind === 'bridge') out.push(`<div class="bridge reveal">${render(buf, true)}</div>`);
      else if (kind === 'trigger') out.push(`<div class="trigger reveal"><p class="tlabel">What changes the call</p>${render(buf, true)}</div>`);
      else if (kind === 'note' || kind === 'footnote') out.push(`<div class="${kind} reveal">${render(buf, true)}</div>`);
      else throw new Error(`Unknown block :::${kind}`);
      continue;
    }
    let m = L.match(/^\{\{fig ([^|}]+)\|?(.*)\}\}\s*$/);
    if (m) {
      flush();
      const id = m[1].trim(), sp = CHARTS[id];
      if (!sp) throw new Error(`No crayon chart for ${id} in ${BOOK}/charts.json`);
      if (usedCharts.has(id)) throw new Error(`Chart ${id} is used twice`);
      usedCharts.add(id);
      // The title and subtitle are page text. The drawing is labelled by them rather than repeating them.
      const svg = minW(renderChart(id, sp).replace(/ aria-label="[^"]*"/, ` aria-labelledby="${id}-t${sp.sub ? ` ${id}-s` : ''}"`));
      const sub = sp.sub ? `<p class="csub" id="${id}-s">${[].concat(sp.sub).map((x) => inline(x)).join('<br>')}</p>` : '';
      out.push(`<figure class="fig chart crayon reveal" id="${id}"><p class="ctitle2" id="${id}-t">${inline(sp.title)}</p>${sub}<div class="cbox">${svg}</div>${caption(m[2].trim())}</figure>`);
      i++; continue;
    }
    m = L.match(/^\{\{chart ([^|]+)\|([^|]+)\|(.*)\}\}\s*$/);
    if (m) {
      flush();
      const title = m[2].trim();
      out.push(`<figure class="fig chart reveal"><p class="ctitle2">${inline(title)}</p><div class="cbox">${minW(svgInline(m[1].trim(), 'bk-chart', title))}</div>${caption(m[3].trim())}</figure>`);
      i++; continue;
    }
    if (L.trim() === '{{pagebreak}}') { flush(); out.push('<div class="pb" aria-hidden="true"></div>'); i++; continue; }
    m = L.match(/^\{\{rpt030 ([a-z\- ]+?)\s*(?:\|\s*([^}]*?))?\s*\}\}\s*$/);
    if (m) {
      flush();
      const ids = m[1].trim().split(/\s+/);
      ids.forEach((sid) => { if (!RPT.has(sid)) throw new Error(`RPT-030 has no section ${sid}`); });
      out.push(`<div class="bk-rpt" data-rpt030="${ids.join(' ')}"><p class="bk-from">From our market report</p>\n${ids.map((sid) => RPT.get(sid)).join('\n\n')}\n</div>${m[2] ? `<p class="bk-from bk-from-pack">${escText(m[2])}</p>` : ''}`);
      i++; continue;
    }
    if (L.trim().startsWith('```')) {
      flush();
      let j = i + 1; const buf = [];
      while (j < lines.length && !lines[j].trim().startsWith('```')) buf.push(lines[j++]);
      // The web fonts carry no subscript letters, so ₖ is set as a subscript k.
      out.push(`<pre><code>${escText(buf.join('\n')).replace(/ₖ/g, '<sub>k</sub>')}</code></pre>`);
      i = j + 1; continue;
    }
    if (L.trim().startsWith('|')) { flush(); const [t, k] = table(lines, i); out.push(t); i = k; continue; }
    if (LIST.test(L)) { flush(); const [t, k] = list(lines, i); out.push(t); i = k; continue; }
    if (/^\{\{|^:::/.test(L.trim())) throw new Error(`Unhandled marker: ${L}`);
    para.push(L.trim()); i++;
  }
  flush();
  return out.join('\n');
}

let body = ORDER.map((n) => render(read(`${BOOK}/md/${n}.md`).replace(/\r\n/g, '\n').split('\n'))).join('\n\n');
// Each part divider lists its chapters.
toc.filter((t) => t.kind === 'part').forEach((p) => {
  const k = toc.indexOf(p);
  const chs = [];
  for (let j = k + 1; j < toc.length && toc[j].kind !== 'part'; j++) if (toc[j].kind === 'chap') chs.push(toc[j]);
  body = body.replace(`<ul class="partlist" data-part="${p.id}"></ul>`, `<ul class="partlist">${chs.map((c) => `<li><a href="#${c.id}">${escText(c.title)}</a>${deckLine('pldeck', c)}</li>`).join('')}</ul>`);
});

/* ---------- Page ---------- */
const tree = [];
for (const t of toc) {
  if (t.kind === 'part') tree.push({ ...t, chaps: [] });
  else if (!tree.length) throw new Error(`${t.title} comes before the first part`);
  else if (t.kind === 'chap') tree[tree.length - 1].chaps.push({ ...t, subs: [] });
  else tree[tree.length - 1].chaps[tree[tree.length - 1].chaps.length - 1].subs.push(t);
}
const navItems = tree.map((p, k) => `<li class="part"><a href="#${p.id}"><span class="pn" aria-hidden="true">${k + 1}</span><span class="pt">${escText(p.title)}${p.deck ? `<span class="pd">${escText(p.deck)}</span>` : ''}</span></a>${p.chaps.length ? `<ol class="tchaps">${p.chaps.map((c) => `<li class="chap"><a href="#${c.id}">${escText(c.title)}</a>${c.subs.length ? `<ol class="tsubs">${c.subs.map((x) => `<li class="sub"><a href="#${x.id}">${escText(x.title)}</a></li>`).join('')}</ol>` : ''}</li>`).join('')}</ol>` : ''}</li>`).join('');
const printItems = toc.filter((t) => t.kind !== 'sub').map((t) => `<li class="${t.kind}"><a href="#${t.id}"><span class="t">${t.kind === 'part' ? `Part ${toc.filter((x) => x.kind === 'part').indexOf(t) + 1}. ` : ''}${escText(t.title)}${t.kind === 'part' && t.deck ? `<span class="pdk">${escText(t.deck)}</span>` : ''}</span><span class="pg" data-page=""></span></a></li>`).join('');
const masthead = rptHtml.match(/<header class="masthead">[\s\S]*?<\/header>/)[0].replace(/<button aria-label="Switch theme"[\s\S]*?<\/button>/, '');
const fonts = 'https://fonts.googleapis.com/css2?family=Brygada+1918:wght@400..600&family=Schibsted+Grotesk:wght@400..700&family=Besley:ital,wght@0,400..800;1,400..800&family=Source+Serif+4:ital,opsz,wght@0,8..60,300..700;1,8..60,300..700&family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&family=Gaegu:wght@400;700&display=swap';
const rptFonts = rptHtml.match(/<link href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)" rel="stylesheet"\/>/);
// RPT-030 already loads the house set: Besley, Source Serif 4, Archivo (width 75 to 100) and Gaegu.
const fontHref = rptFonts ? rptFonts[1] : esc(fonts);
const assetVersion = (rel) => (rptHtml.match(new RegExp(`${rel.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}\\?v=([^"]+)"`)) || [])[1];
const v = (rel) => `${rel}${assetVersion(rel) ? `?v=${assetVersion(rel)}` : ''}`;
const BOOK_V = '2026-12-22b';
// The Outlook 2027 cover drawn on 9 Dec (assets/img/research/covers/outlook-2027-art.json), with the book's own
// global deck under the title (scripts/covers/outlook-2027/cover-book.mjs). The print edition carries it as its first
// page, widened to the A4 shape (outlook-2027-book-cover-a4.jpg). RPT-030 keeps its own cover.
const COVER = 'assets/img/research/covers/outlook-2027-book-cover';
// The contents note of the 12 Dec 2026 print edition (revision pack build.py), with the semicolon split into two
// sentences, "the 133-page PDF" said without the word PDF, and one sentence on where the RPT-030 sections sit.
const TOCNOTE = 'This is the second revision of the report of 12 December 2026, which we call the first edition. It adds seven chapters: who pays for the AI buildout, liquidity, valuation, market breadth, the errors we found in our own work, a test of our method on past years, and the record every forecast is graded on. The first edition\u2019s calls, targets and stances are frozen as published. Where we have since changed one, the page prints the original and the update side by side, with the date. The assumptions behind the whole view are on one page, near the front. Our market report of 12 December runs through the book in full, and each of its sections sits with the subject it covers. Page references marked “first edition” are to the report of 12 December.';

// Digits in the hand-lettered lines are set in Archivo, as in the charts: Gaegu's 1 reads as a capital I.
const HAND = /(<p class="(?:bk-kicker|bk-from[^"]*|ctag|tlabel|bk-tochead)"[^>]*>)([\s\S]*?)(<\/p>)/g;
const handDigits = (page) => page.replace(HAND, (m, a, inner, z) => a + inner.split(/(<[^>]+>)/).map((t) => (t.startsWith('<') ? t : t.replace(/\d[\d.,%]*/g, (d) => `<span class="hd">${d}</span>`))).join('') + z);
// A day and its month stay on one line ("9 Dec"), outside the drawings.
const MONTHS = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December';
const DAYMONTH = new RegExp(`\\b(\\d{1,2}) (${MONTHS})\\b`, 'g');
// A key figure's data-final is the text book.js sets when its count-up ends, so it keeps the same spaces.
const keepDates = (page) => page.split(/(<svg[\s\S]*?<\/svg>)/).map((part) => (part.startsWith('<svg') ? part : part.split(/(<[^>]+>)/).map((t) => (t.startsWith('<') ? t.replace(/ data-final="([^"]*)"/, (m, v) => ` data-final="${v.replace(DAYMONTH, '$1\u00a0$2')}"`) : t.replace(DAYMONTH, '$1\u00a0$2'))).join(''))).join('');
const html = keepDates(handDigits(`<!DOCTYPE html>
<html data-theme="light" lang="en">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1, viewport-fit=cover" name="viewport"/>
<title>Outlook 2027, book edition | Longhand Research</title>
<meta content="Longhand Outlook 2027 in one book: the 2027 view, eight markets, 71 predictions, the checks and how every call will be graded." name="description"/>
<meta content="noindex" name="robots"/>
<meta content="#fbf8f1" name="theme-color"/>
<link href="favicon.ico" rel="icon" sizes="any"/>
<link href="assets/img/favicon.svg" rel="icon" type="image/svg+xml"/>
<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/>
<link rel="preload" href="assets/fonts/pe0pMI6eKpdGqlF5LANrM--qBP5v.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/Jqz55SSPQuCQF3t8uOwiUL-taUTtap9Gayo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/fonts.css?v=2027-01-01">
<link href="${fontHref}" rel="stylesheet"/>
<link href="${v('assets/css/site.css')}" rel="stylesheet"/>
<link href="${v('assets/css/v2.css')}" rel="stylesheet"/>
<link href="${v('assets/css/grove-chrome.css')}" rel="stylesheet"/>
<link href="${v('assets/css/outlook-2027.css')}" rel="stylesheet"/>
<link href="assets/css/outlook-2027-book.css?v=${BOOK_V}" rel="stylesheet"/>
<script defer="" src="${v('assets/js/site.js')}"></script>
<script defer="" src="${v('assets/js/v2.js')}"></script>
<script defer="" src="${v('assets/js/outlook-2027/charts.js')}"></script>
<script defer="" src="${v('assets/js/outlook-2027/page.js')}"></script>
<script defer="" src="${v('assets/js/outlook-2027/crayon-map.js')}"></script>
<script defer="" src="assets/js/outlook-2027/book.js?v=2026-12-23speed"></script>
</head>
<body class="v2-page grove-chrome page-outlook27 page-outlook27book">
<a class="skip" href="#main">Skip to the book</a>
${masthead}
<div class="bk-progress" aria-hidden="true"><span></span></div>
<button class="bk-navbtn" type="button" aria-controls="bk-toc" aria-expanded="false">Contents</button>
<div class="bk-layout">
<nav class="bk-toc" id="bk-toc" aria-label="Contents">
<p class="bk-tochead">Contents</p>
<p class="bk-tocsub">Outlook 2027, book edition</p>
<ol class="tparts">${navItems}</ol>
<a class="bk-dl bk-dl2" href="${PRINT}" download="">Download the print edition</a>
</nav>
<main class="bk-main" id="main">
<section class="bk-hero" aria-labelledby="bk-title">
<figure class="bk-cover"><img src="${COVER}-640.webp?v=${BOOK_V}" srcset="${COVER}-320.webp?v=${BOOK_V} 320w, ${COVER}-640.webp?v=${BOOK_V} 640w, ${COVER}.webp?v=${BOOK_V} 1024w" sizes="(max-width: 1000px) min(78vw, 380px), (max-width: 1240px) 360px, 430px" width="640" height="960" fetchpriority="high" alt="The Outlook 2027 cover: a dark crayon block with a stock exchange, a crane, an oil rig, a port, a mine, factories, palm trees, office towers, a chip and a road with flags, under the title OUTLOOK 2027"></figure>
<div class="bk-hero-text">
<p class="bk-kicker">Longhand Research, 12 December 2026, second revision 22 December 2026</p>
<h1 class="bk-title" id="bk-title">Outlook 2027 <span>The book edition</span></h1>
<p class="bk-sub">Our own research outlook, built from our scenario model on primary data. Second revision: what we assume, what we expect, what would prove us wrong and how every call will be graded.</p>
<p class="bk-cta"><a class="bk-dl bk-start" href="#part-1">Start reading</a> <a class="bk-dl bk-ghost bk-hero-dl" href="${PRINT}" download="">Download the print edition</a></p>
</div>
</section>
<aside class="bk-about reveal" aria-label="About this edition"><p class="tlabel">About this edition</p><p>${TOCNOTE}</p></aside>
<section class="bk-printtoc" aria-label="Contents with page numbers">
<p class="bk-kicker">Longhand Research, 12 December 2026, second revision 22 December 2026</p>
<p class="bk-sub">Our own research outlook, built from our scenario model on primary data. Second revision: what we assume, what we expect, what would prove us wrong and how every call will be graded.</p>
<h2>Contents</h2>
<ul>${printItems}</ul>
<p class="tocnote">${TOCNOTE}</p>
</section>
${body}
<footer class="bk-foot"><p>Longhand Research, Outlook 2027. For research purposes and not personal investment advice. Data to 11 and 12 Dec 2026 in the market and prediction chapters, to 18 Dec 2026 in the liquidity and breadth chapters and for central bank decisions, and frozen from 7 to 12 December 2026 in our market report.</p></footer>
</main>
</div>
<noscript><p class="bk-noscript">The text is readable without JavaScript. The exhibits of our market report need it.</p></noscript>
<footer class="site-footer"><div class="wrap"><div class="footer-inner"><p class="disclaimer">Longhand Outlook 2027, book edition. For research purposes and not personal investment advice.</p><p class="colophon">Longhand Research. Independent research.</p></div></div></footer>
</body>
</html>
`));
writeFileSync(path.join(root, PAGE), html);
const counts = { parts: partNo, chapters: chapNo, rpt030: [...body.matchAll(/data-rpt030="([^"]+)"/g)].map((x) => x[1]).join(' | '), crayon: (body.match(/<figure class="fig chart crayon reveal"/g) || []).length, charts: (body.match(/<figure class="fig chart reveal">/g) || []).length };
const unused = Object.keys(CHARTS).filter((id) => !usedCharts.has(id) && !CHARTS[id].retired);
if (unused.length && !process.env.BOOK_ORDER) throw new Error(`Charts in the chart files the text never places: ${unused.join(', ')}`);
console.log(`Wrote ${PAGE}: ${counts.parts} parts, ${counts.chapters} chapters, ${counts.crayon} crayon redraws of first-edition charts, ${counts.charts} drawn charts. RPT-030 slots: ${counts.rpt030}.`);
