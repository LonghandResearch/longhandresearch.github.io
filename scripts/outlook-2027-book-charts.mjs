// Crayon redraws of the first-edition charts in the Outlook 2027 book edition.
//
// The first edition drew its charts as flat PNG images. The owner asked for every chart to be
// redrawn in the book's crayon style, animated, with the same numbers. Each chart is described in
// outlook-2027/book/charts.json: its type, title, subtitle, data, and a trace saying where the
// values come from (the printed label, a repo data file, or a position measured from the
// first-edition image by scripts/outlook-2027-book-measure.py). This module turns one description
// into an inline SVG. The title and subtitle stay in the page as HTML, so they can be read, copied
// and checked. The SVG carries the axes, marks and labels.
//
// Marks carry classes that the page's motion layer animates (assets/css/outlook-2027-book.css):
//   a-wipe   lines, revealed left to right
//   a-grow   columns grown from the baseline (a-grow-d below zero, a-grow-x and a-grow-xl for bars)
//   a-pop    dots and markers
//   a-fade   labels and notes
// Each carries its delay in --d. Under reduced motion, in print and without script nothing moves.
import { readFileSync } from 'node:fs';
import { generator, toPaths, f1 } from './outlook-2027-book-crayon.mjs';

export const P = {
  ink: '#2b2a28', soft: '#655f55', faint: '#8a8478', grid: '#ddd6c8', axis: '#958e81', paper: '#fbf8f1',
  blue: '#2b63ad', lblue: '#8fb0dc', grey: '#a39c8f', lgrey: '#d4cdbf', dgrey: '#5e594f',
  orange: '#d8742a', green: '#1a6f54', red: '#e5735c', hl: '#f1d27a',
  // Red for text: the mark red is too light to read as small type on the paper.
  rtext: '#b0402b',
};
export const W = 720;
const FS = 15, SM = 13, HD = 17;
const colr = (c) => P[c] || c || P.grey;
function shade(hex, k = 0.74) {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('');
}
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// The house minus sign for a negative number at the start of a word.
export const minus = (s) => String(s).replace(/(^|[\s(=:/])-(?=[\d$.€])/g, '$1−');

// Text width for layout, from the advance widths measured in Edge by scripts/outlook-2027-book-fontwidths.mjs
// (Archivo at 87.5% width for labels, Gaegu for hand notes), summed over the characters.
const FW = JSON.parse(readFileSync(new URL('../outlook-2027/book/font-widths.json', import.meta.url), 'utf8')).widths;
// Numbers inside a hand note are set in Archivo, as the house type rule asks: at chart sizes
// Gaegu's 1 reads as a capital I ("BOJ to I.00%"). NUMK sizes them to Gaegu's digit height.
const NUMK = 0.82;
const handRuns = (s) => String(s).split(/(−?[0-9][0-9.,%]*)/).filter(Boolean).map((t) => ({ t, num: /^−?[0-9]/.test(t) }));
function sumW(s, face, size) {
  let w = 0;
  for (const ch of s) w += face[ch] ?? face.n;
  return (w * size) / 100;
}
export function tw(s, size = FS, hand = false, weight = 400) {
  if (hand) return handRuns(minus(s)).reduce((a, r) => a + (r.num ? sumW(r.t, FW.archivo400, size * NUMK) : sumW(r.t, weight >= 700 ? FW.gaegu700 : FW.gaegu400, size)), 0);
  return sumW(minus(s), weight >= 700 ? FW.archivo700 : weight >= 600 ? FW.archivo600 : FW.archivo400, size);
}

function T(x, y, s, o = {}) {
  const size = o.size || (o.hand ? HD : FS);
  const a = [`class="ct${o.hand ? ' ch' : ''}"`, `x="${f1(x)}"`, `y="${f1(y)}"`,
    `font-family="${o.hand ? 'Gaegu, cursive' : 'Archivo, sans-serif'}"`, `font-size="${size}"`];
  if (!o.hand) a.push('font-stretch="87.5%"');
  if (o.w) a.push(`font-weight="${o.w}"`);
  if (o.a && o.a !== 'start') a.push(`text-anchor="${o.a}"`);
  a.push(`fill="${o.fill || P.ink}"`);
  // o.nh drops the paper halo that the top layer gives every label (see wrap).
  if (o.nh) a.push('stroke="none"');
  const body = o.hand
    ? handRuns(minus(s)).map((r) => (r.num ? `<tspan font-family="Archivo, sans-serif" font-stretch="87.5%" font-size="${f1(size * NUMK)}">${esc(r.t)}</tspan>` : esc(r.t))).join('')
    : esc(minus(s));
  return `<text ${a.join(' ')}>${body}</text>`;
}
const TL = (x, y, lines, o = {}) => [].concat(lines).map((l, i) => T(x, y + i * (o.lh || (o.size || FS) + 3), l, o)).join('');
const G = (cls, d, s) => (s ? `<g class="${cls}" style="--d:${(+d).toFixed(2)}s">${s}</g>` : '');

function sketcher(id) {
  let h = 5381;
  for (const ch of id) h = (h * 33 + ch.charCodeAt(0)) % 1000003;
  const base = (h % 50000) + 101;
  let n = 0;
  const g = generator(base);
  const sd = () => base + 131 * ++n;
  const out = (sh, o) => (o.dash ? toPaths(g, sh).replace(/<path /g, `<path stroke-dasharray="${o.dash}" `) : toPaths(g, sh));
  return {
    line: (x1, y1, x2, y2, o = {}) => out(g.line(x1, y1, x2, y2, { ...o, seed: sd() }), o),
    rect: (x, y, w, h2, o = {}) => out(g.rectangle(Math.min(x, x + w), Math.min(y, y + h2), Math.abs(w), Math.abs(h2), { ...o, seed: sd() }), o),
    circle: (x, y, d, o = {}) => out(g.circle(x, y, d, { ...o, seed: sd() }), o),
    poly: (pts, o = {}) => out(g.polygon(pts, { ...o, seed: sd() }), o),
    path: (pts, o = {}) => out(g.path('M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L'), { ...o, seed: sd() }), o),
  };
}

const ST = {
  axis: { stroke: P.axis, strokeWidth: 1.3, roughness: 0.45, bowing: 0.3, maxRandomnessOffset: 0.8 },
  grid: { stroke: P.grid, strokeWidth: 1, roughness: 0.35, bowing: 0.2, maxRandomnessOffset: 0.6 },
  line: (c, w = 2.6) => ({ stroke: c, strokeWidth: w, roughness: 0.55, bowing: 0.35, maxRandomnessOffset: 0.8 }),
  bar: (c) => ({ stroke: shade(c), strokeWidth: 1.25, roughness: 0.8, bowing: 0.4, maxRandomnessOffset: 0.9, fill: c, fillStyle: 'hachure', hachureGap: 3.6, fillWeight: 1.8, hachureAngle: -41 }),
  dot: (c) => ({ stroke: shade(c), strokeWidth: 1.1, roughness: 0.55, maxRandomnessOffset: 0.5, fill: c, fillStyle: 'solid' }),
  ring: (c) => ({ stroke: c, strokeWidth: 1.9, roughness: 0.55, maxRandomnessOffset: 0.5, fill: P.paper, fillStyle: 'solid' }),
  band: (c) => ({ stroke: c, strokeWidth: 0.6, roughness: 0.6, maxRandomnessOffset: 0.8, fill: c, fillStyle: 'hachure', hachureGap: 3, fillWeight: 2.4, hachureAngle: -41 }),
};

function fmtv(v, f = {}) {
  const dec = f.dec ?? (Number.isInteger(v) ? 0 : 1);
  let s = Math.abs(v).toFixed(dec);
  if (f.sep) s = s.replace(/^(\d+)/, (m) => m.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  s = (f.fmt || '{}').replace('{}', s);
  if (v < 0 && +Math.abs(v).toFixed(dec) !== 0) s = '−' + s;
  else if (f.plus && v > 0) s = '+' + s;
  return s;
}
const tickLabel = (t, f) => (f.labels ? f.labels[f.ticks.indexOf(t)] : fmtv(t, f));
const dnum = (d) => { const [y, m, dd] = String(d).split('-').map(Number); return Date.UTC(y, (m || 1) - 1, dd || 1) / 864e5; };

function legend(items, x, y, maxW = W) {
  let s = '', cx = x, cy = y;
  for (const it of items) {
    const w = 26 + tw(it.label, SM) + 22;
    if (cx + w > maxW && cx > x) { cx = x; cy += 22; }
    s += swatch(it, cx + 8, cy - 4) + T(cx + 22, cy, it.label, { size: SM, fill: P.soft });
    cx += w;
  }
  return { s, h: cy - y + 22 };
}
function swatch(it, x, y) {
  const c = colr(it.c);
  if (it.k === 'dot') return `<circle cx="${x}" cy="${y}" r="5.5" fill="${c}"/>`;
  if (it.k === 'ring') return `<circle cx="${x}" cy="${y}" r="5" fill="${P.paper}" stroke="${c}" stroke-width="1.9"/>`;
  if (it.k === 'tick') return `<rect x="${x - 1.5}" y="${y - 8}" width="3" height="16" fill="${c}"/>`;
  if (it.k === 'line') return `<path d="M${x - 9} ${y}h18" stroke="${c}" stroke-width="2.6"${it.dash ? ` stroke-dasharray="${it.dash}"` : ''} fill="none"/>`;
  return `<rect x="${x - 7}" y="${y - 6}" width="14" height="12" rx="2" fill="${c}"/>`;
}

const FILTER = (fid) => `<filter id="${fid}" x="-4%" y="-4%" width="108%" height="108%">` +
  '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>' +
  '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
  '<feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="11" result="g"/>' +
  '<feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.25" result="ga"/>' +
  '<feComposite in="d" in2="ga" operator="in"/></filter>';

function wrap(id, sp, h, back, marks, top) {
  const fid = `cr-${id}`;
  const label = [sp.title, [].concat(sp.sub || []).join(' ')].filter(Boolean).join('. ');
  // Labels sit on a thin paper halo, so a line or a hatched fill running under a number never
  // makes it hard to read. On the bare paper the halo cannot be seen.
  return `<svg class="bk-chart" viewBox="0 0 ${W} ${Math.ceil(h)}" role="img" aria-label="${esc(minus(label))}" xmlns="http://www.w3.org/2000/svg">` +
    `<defs>${FILTER(fid)}</defs><g class="c-back">${back}</g><g class="c-marks" filter="url(#${fid})">${marks}</g>` +
    `<g class="c-top" stroke="${P.paper}" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${top}</g></svg>`;
}

function notes(sp, y) {
  if (!sp.note) return { s: '', h: 0 };
  const lines = [].concat(sp.note);
  return { s: G('a-fade', 0.9, TL(0, y + 16, lines, { size: SM, fill: P.soft, lh: 18 })), h: lines.length * 18 + 8 };
}

/* ---------- rows: one category per row on a horizontal value scale ---------- */
function rRows(id, sp, S) {
  const ax = sp.axis, rows = sp.rows;
  const labW = Math.max(...rows.map((r) => tw(r.label, FS, false, r.bold ? 700 : 400)), ...rows.map((r) => (r.sub ? tw(r.sub, SM) : 0))) + 20;
  const below = !!sp.right2Below;
  let rW = rows.some((r) => r.right) ? Math.max(...rows.map((r) => (r.right ? tw(r.right, SM + 1, false, r.bold ? 700 : 400) : 0))) + 20 : 0;
  if (below) rW = Math.max(rW, ...rows.map((r) => (r.right2 ? tw(r.right2, SM) + 20 : 0)));
  const r2W = !below && rows.some((r) => r.right2) ? Math.max(...rows.map((r) => (r.right2 ? tw(r.right2, SM) : 0))) + 12 : 0;
  const x0 = sp.labW || labW, x1 = W - rW - r2W - 10;
  const rh = sp.rowH || 38;
  let top = 4, back = '', marks = '', tp = '';
  if (sp.legend) { const L = legend(sp.legend, 0, top + 14); tp += G('a-fade', 0.1, L.s); top += L.h + 4; }
  if (!ax.hide && ax.top) top += 22;
  if ((sp.vlines || []).some((v) => v.label)) top += 26;
  const X = (v) => x0 + ((v - ax.min) / (ax.max - ax.min)) * (x1 - x0);
  const yb = top + rows.length * rh;
  if (!ax.hide) {
    for (const t of ax.ticks) {
      const x = X(t);
      back += S.line(x, top - 2, x, yb + 2, { ...ST.grid, dash: ax.dotted ? '2 5' : undefined });
      tp += T(x, ax.top ? top - 10 - ((sp.vlines || []).some((v) => v.label) ? 26 : 0) : yb + 22, tickLabel(t, ax), { a: 'middle', size: SM, fill: P.soft });
    }
  }
  for (const v of sp.vlines || []) {
    const x = X(v.v);
    marks += G('a-fade', 0.2, S.line(x, top - 4, x, yb + 2, { ...ST.line(colr(v.c || 'faint'), 1.6), dash: v.dash === false ? undefined : '6 5' }));
    if (v.label) tp += G('a-fade', 0.5, T(x + (v.a === 'end' ? -4 : v.a === 'middle' ? 0 : 4), top - 10, v.label, { hand: true, a: v.a || 'start', fill: P.soft }));
  }
  rows.forEach((r, i) => {
    const cy = top + i * rh + rh / 2, d = 0.15 + i * 0.07;
    if (r.hl) back += S.rect(-4, cy - rh / 2 + 3, W + 8, rh - 6, { ...ST.band(P.hl), fillWeight: 3.2, hachureGap: 2.6, stroke: 'none' });
    tp += T(sp.labRight ? x0 - 18 : 0, cy + (r.sub ? -2 : 5), r.label, { w: r.bold ? 700 : 400, a: sp.labRight ? 'end' : 'start' });
    if (r.sub) tp += T(sp.labRight ? x0 - 18 : 0, cy + 16, r.sub, { size: SM, fill: P.soft, a: sp.labRight ? 'end' : 'start' });
    if (r.right) tp += G('a-fade', d + 0.45, T(x1 + 18, cy + (below && r.right2 ? -3 : 5), r.right, { size: SM + 1, w: r.bold ? 700 : 400 }));
    if (r.right2) tp += G('a-fade', d + 0.5, below ? T(x1 + 18, cy + 14, r.right2, { size: SM, fill: P.soft }) : T(W - r2W + 4, cy + 5, r.right2, { size: SM, fill: P.soft }));
    for (const m of r.marks || []) {
      const c = colr(m.c);
      if (m.k === 'band') marks += G('a-grow-x', d, S.rect(X(m.v0), cy - rh / 2 + 4, X(m.v1) - X(m.v0), rh - 8, { ...ST.band(c), stroke: 'none' }));
      else if (m.k === 'link') marks += G('a-wipe', d, S.line(X(m.v0), cy, X(m.v1), cy, ST.line(c, m.w || 2.4)));
      else if (m.k === 'range') marks += G('a-grow-x', d, S.rect(X(m.v0), cy - (m.h || 9) / 2, X(m.v1) - X(m.v0), m.h || 9, { ...ST.bar(c), hachureGap: 2.6 }));
      else if (m.k === 'whisker') {
        marks += G('a-wipe', d, S.line(X(m.v0), cy, X(m.v1), cy, ST.line(c, 1.8)) + S.line(X(m.v0), cy - 6, X(m.v0), cy + 6, ST.line(c, 1.8)) + S.line(X(m.v1), cy - 6, X(m.v1), cy + 6, ST.line(c, 1.8)));
      } else if (m.k === 'arrow') {
        const xa = X(m.v0) + 8, xb = X(m.v1) - 9;
        if (xb - xa > 6) marks += G('a-wipe', d, S.line(xa, cy, xb - 4, cy, ST.line(c, 1.7)) + S.poly([[xb + 1, cy], [xb - 7, cy - 4.5], [xb - 7, cy + 4.5]], { ...ST.dot(c) }));
      } else if (m.k === 'tick') {
        // A narrow filled bar: a stroked line this short loses too much to the crayon grain.
        const tk = m.w || 4, th = m.h || 10;
        marks += G('a-pop', d + 0.2, S.rect(X(m.v) - tk / 2, cy - th, tk, 2 * th, { ...ST.dot(c), roughness: 0.35 }));
      }
      else if (m.k === 'ring') marks += G('a-pop', d, S.circle(X(m.v), cy, m.d || 12, ST.ring(c)));
      else if (m.k === 'dot') marks += G('a-pop', d + 0.25, S.circle(X(m.v), cy, m.d || 14, ST.dot(c)));
      // k 'label' draws nothing: it only places a label at v.
      if (m.label) {
        const pos = m.pos || 'below';
        const lx = pos === 'right' ? X(m.v ?? m.v1) + 12 : pos === 'left' ? X(m.v ?? m.v0) - 12 : X(m.v ?? (m.v0 + m.v1) / 2);
        const ly = pos === 'above' ? cy - 13 : pos === 'below' ? cy + 25 : cy + 5;
        tp += G('a-fade', d + 0.5, T(lx, ly, m.label, { size: SM, a: pos === 'right' ? 'start' : pos === 'left' ? 'end' : 'middle', w: m.bold ? 700 : 400 }));
      }
    }
  });
  if (sp.colHead) tp += T(x1 + 18, top - 10, sp.colHead, { size: SM, fill: P.soft });
  let h = yb + (ax.hide || ax.top ? 8 : 32);
  const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, back, marks, tp);
}

/* ---------- line: series over time or over a number ---------- */
function rLine(id, sp, S) {
  const xs = sp.x, ys = sp.y;
  const endW = Math.max(0, ...sp.series.map((s) => (s.end ? Math.max(...[].concat(s.end).map((e) => tw(e, SM + 1, false, s.endBold ? 700 : 400))) : 0)));
  const left = Math.max(ys.hide ? 4 : Math.max(...ys.ticks.map((t) => tw(tickLabel(t, ys), SM))) + 14, sp.xsubLabel ? tw(sp.xsubLabel, SM) + 16 : 0);
  const x0 = left, x1 = W - (endW ? endW + 20 : sp.rpad || 18);
  let top = 6, back = '', marks = '', tp = '';
  if (sp.legend) { const L = legend(sp.legend, 0, top + 14); tp += G('a-fade', 0.1, L.s); top += L.h + 2; }
  if ((sp.vlines || []).some((v) => v.label)) top += 24;
  top += 8;
  const ph = sp.h || 290, yb = top + ph;
  let X;
  if (xs.cats) { const n = xs.cats.length, pad = xs.pad ?? 12; X = (i) => x0 + pad + (i * (x1 - x0 - 2 * pad)) / (n - 1); }
  else if (xs.date) { const t0 = dnum(xs.min), t1 = dnum(xs.max); X = (d) => x0 + ((dnum(d) - t0) / (t1 - t0)) * (x1 - x0); }
  else X = (v) => x0 + (((xs.rev ? xs.max - v : v - xs.min)) / (xs.max - xs.min)) * (x1 - x0);
  const lg = (v) => Math.log10(v);
  const Y = ys.log ? (v) => yb - ((lg(v) - lg(ys.min)) / (lg(ys.max) - lg(ys.min))) * ph : (v) => yb - ((v - ys.min) / (ys.max - ys.min)) * ph;
  const base = ys.base ?? (ys.min <= 0 && ys.max >= 0 ? 0 : ys.min);
  for (const t of ys.ticks) {
    back += S.line(x0, Y(t), x1, Y(t), t === base && !ys.log ? ST.axis : ST.grid);
    if (!ys.hide) tp += T(x0 - 8, Y(t) + 4.5, tickLabel(t, ys), { a: 'end', size: SM, fill: P.soft });
  }
  if (ys.log || base !== 0) back += S.line(x0, yb, x1, yb, ST.axis);
  // x labels
  const xl = xs.cats ? xs.cats.map((c, i) => [i, c]).filter(([i]) => !xs.show || xs.show.includes(i)) : (xs.ticks || []).map((t) => [t.v ?? t.d, t.label]);
  for (const [v, lab] of xl) if (lab) tp += TL(X(v), yb + 22, lab, { a: 'middle', size: SM, fill: P.soft, lh: 16 });
  const catLines = xs.cats ? Math.max(...xs.cats.map((c) => [].concat(c).length)) : 1;
  const xsY = yb + 26 + 16 * catLines;
  if (sp.xsub) {
    if (sp.xsubLabel) tp += T(x0 - 8, xsY, sp.xsubLabel, { a: 'end', size: SM, fill: P.soft });
    sp.xsub.forEach((s, i) => { if (s) tp += G('a-fade', 0.9, T(X(i), xsY, s.t, { a: 'middle', size: SM, w: 600, fill: s.c ? colr(s.c) : P.ink })); });
  }
  for (const b of sp.bands || []) {
    const ya = Y(b.y1), yb2 = Y(b.y0);
    back += S.rect(b.x0 !== undefined ? X(b.x0) : x0, ya, (b.x1 !== undefined ? X(b.x1) : x1) - (b.x0 !== undefined ? X(b.x0) : x0), yb2 - ya, { ...ST.band(colr(b.c || 'lgrey')), stroke: 'none' });
    if (b.label) tp += G('a-fade', 0.6, TL(b.lx !== undefined ? X(b.lx) : x0 + 8, ya - 8, b.label, { hand: true, fill: P.soft, a: b.la || 'start' }));
  }
  for (const v of sp.vlines || []) {
    const x = X(v.x);
    marks += G('a-fade', 0.15, S.line(x, top - 6, x, yb, { ...ST.line(P.faint, 1.4), dash: '2 5' }));
    if (v.label) tp += G('a-fade', 0.5, T(x + (v.a === 'end' ? -5 : v.a === 'start' ? 5 : 0), top - 10, v.label, { hand: true, a: v.a || 'middle', fill: P.soft }));
  }
  for (const hl of sp.hlines || []) {
    const y = Y(hl.v);
    marks += G('a-fade', 0.2, S.line(hl.x0 !== undefined ? X(hl.x0) : x0, y, hl.x1 !== undefined ? X(hl.x1) : x1, y, { ...ST.line(colr(hl.c || 'faint'), hl.w || 1.6), dash: hl.dash === false ? undefined : '7 6' }));
    if (hl.label) {
      const lx = hl.lx !== undefined ? X(hl.lx) : hl.pos === 'right' ? x1 - 4 : x0 + 8;
      tp += G('a-fade', 0.55, TL(lx, y + (hl.below ? 20 : -7), hl.label, { hand: true, fill: hl.lc ? colr(hl.lc) : P.soft, a: hl.pos === 'right' ? 'end' : hl.a || 'start' }));
    }
  }
  const ends = [];
  sp.series.forEach((s, si) => {
    const c = colr(s.c), d = 0.2 + si * 0.18;
    const pts = s.pts ? s.pts.map(([x, v]) => (v === null ? null : [X(x), Y(v)])) : s.values.map((v, i) => (v === null ? null : [X(i), Y(v)]));
    const segs = [];
    let cur = [];
    for (const p of pts) { if (p) cur.push(p); else { if (cur.length) segs.push(cur); cur = []; } }
    if (cur.length) segs.push(cur);
    let ls = '';
    for (const sg of segs) if (sg.length > 1) ls += S.path(sg, { ...ST.line(c, s.w || 2.6), dash: s.dash });
    marks += G('a-wipe', d, ls);
    const dots = pts.map((p, i) => [p, i]).filter(([p, i]) => p && (s.dots === true || (s.dots === 'end' && i === pts.length - 1) || (Array.isArray(s.dots) && s.dots.includes(i))));
    if (dots.length) marks += G('a-pop', d + 0.8, dots.map(([p]) => (s.ring ? S.circle(p[0], p[1], s.ds || 9, ST.ring(c)) : S.circle(p[0], p[1], s.ds || 9, ST.dot(c)))).join(''));
    const lastP = [...pts].reverse().find(Boolean);
    if (s.end) ends.push({ y: lastP[1] + 5 + (s.endDy || 0), x: lastP[0] + 12, s, c });
  });
  // keep end labels apart
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) { const gap = 17 * [].concat(ends[i - 1].s.end).length; if (ends[i].y - ends[i - 1].y < gap) ends[i].y = ends[i - 1].y + gap; }
  for (const e of ends) tp += G('a-fade', 1.0, TL(e.s.endX !== undefined ? X(e.s.endX) + 10 : e.x, e.y, e.s.end, { size: SM + 1, w: e.s.endBold ? 700 : 400, fill: e.s.endC ? colr(e.s.endC) : P.ink, lh: 17 }));
  for (const p of sp.points || []) {
    const x = X(p.x), y = Y(p.y), c = colr(p.c || 'blue');
    if (p.k !== 'none') marks += G('a-pop', p.d ?? 1.0, p.k === 'ring' ? S.circle(x, y, p.ds || 11, ST.ring(c)) : S.circle(x, y, p.ds || 11, ST.dot(c)));
    if (p.label) {
      const pos = p.pos || 'above';
      const lx = pos === 'right' ? x + 10 : pos === 'left' ? x - 10 : x + (p.dx || 0);
      const ly = pos === 'above' ? y - 12 : pos === 'below' ? y + 23 : y + 5;
      tp += G('a-fade', (p.d ?? 1.0) + 0.2, TL(lx, ly + (p.dy || 0), p.label, { size: p.size || SM + 1, w: p.bold ? 700 : 400, a: pos === 'right' ? 'start' : pos === 'left' ? 'end' : p.a || 'middle', fill: p.lc ? colr(p.lc) : P.ink, hand: p.hand, lh: 17 }));
    }
  }
  let h = yb + 30 + 16 * (catLines - 1) + (sp.xsub ? 24 : 0);
  if (sp.xTitle) { tp += T((x0 + x1) / 2, h + 4, sp.xTitle, { a: 'middle', size: SM, fill: P.soft }); h += 22; }
  const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, back, marks, tp);
}

/* ---------- bars: columns, grouped or stacked ---------- */
function barsBody(sp, S, bx, bw, topIn) {
  const cats = sp.cats, n = cats.length, ser = sp.series, m = sp.stacked ? 1 : ser.length;
  let back = '', marks = '', tp = '';
  let top = topIn;
  if (sp.head) { tp += T(bx, top + 14, sp.head, { size: SM + 1, w: 700 }); top += 24; }
  if (sp.legend) { const L = legend(sp.legend, bx, top + 14, bx + bw); tp += G('a-fade', 0.1, L.s); top += L.h + 2; }
  top += sp.toppad ?? 26;
  const vals = [];
  ser.forEach((s) => s.values.forEach((v, i) => { if (v !== null) vals.push(v); if (s.whis && s.whis[i]) vals.push(...s.whis[i]); }));
  if (sp.stacked) cats.forEach((_, i) => vals.push(ser.reduce((a, s) => a + (s.values[i] || 0), 0)));
  for (const mk of sp.marks || []) vals.push(mk.v);
  for (const hl of sp.hlines || []) vals.push(hl.v);
  const ys = sp.y || { min: Math.min(0, ...vals), max: Math.max(0, ...vals) * 1.0, ticks: [], auto: true };
  const left = sp.y && !sp.y.hide ? Math.max(...ys.ticks.map((t) => tw(tickLabel(t, ys), SM))) + 14 : 0;
  const rightPad = sp.rpad || 0;
  const x0 = bx + left, x1 = bx + bw - rightPad;
  const ph = sp.h || 250, yb = top + ph;
  const Y = (v) => yb - ((v - ys.min) / (ys.max - ys.min)) * ph;
  const zero = Y(ys.min <= 0 && ys.max >= 0 ? 0 : ys.min);
  if (sp.y && !sp.y.hide) for (const t of ys.ticks) { back += S.line(x0, Y(t), x1, Y(t), t === 0 ? ST.axis : ST.grid); tp += T(x0 - 8, Y(t) + 4.5, tickLabel(t, ys), { a: 'end', size: SM, fill: P.soft }); }
  back += S.line(x0, zero, x1, zero, ST.axis);
  const band = (x1 - x0) / n, gw = band * (sp.gw || (m > 1 ? 0.78 : 0.58)), w = gw / m, gap = m > 1 ? Math.min(6, w * 0.12) : 0;
  const cx = (i) => x0 + band * (i + 0.5);
  const lowest = Math.max(zero, ...ser.flatMap((s) => s.values.map((v) => (v !== null && v < 0 ? Y(v) : zero))));
  let catY = (sp.catAt === 'zero' ? zero : yb) + (sp.y ? 22 : 24) + (lowest > zero && sp.catAt === 'zero' ? lowest - zero : 0);
  // A value printed under a negative column must not run into the category name below it.
  const negLab = ser.flatMap((s) => s.values.map((v, i) => (v !== null && v < 0 && s.labels && s.labels[i] && !s.labelAt ? Y(v) + 18 : 0)));
  catY = Math.max(catY, ...negLab.map((y) => (y ? y + 20 : 0)));
  if (sp.edgeLabels) sp.edgeLabels.forEach((e, k) => { if (e) tp += T(x0 + band * k, catY, e, { a: 'middle', size: SM, fill: P.soft }); });
  else cats.forEach((c, i) => {
    tp += TL(cx(i), catY, c, { a: 'middle', size: sp.catBold ? FS : SM + 1, w: sp.catBold ? 700 : 400, fill: sp.catBold ? P.ink : P.soft, lh: 16 });
    if (sp.subs && sp.subs[i]) tp += TL(cx(i), catY + 18 * [].concat(c).length, sp.subs[i], { a: 'middle', size: SM, fill: P.soft, lh: 17 });
  });
  for (const vl of sp.vlines || []) {
    const x = x0 + band * vl.i;
    marks += G('a-fade', 0.3, S.line(x, top - 14, x, zero, { ...ST.line(P.faint, 1.6), dash: '7 6' }));
    if (vl.label) tp += G('a-fade', 0.7, T(x + 6, top - 4, vl.label, { hand: true, fill: P.soft }));
  }
  const stackAcc = cats.map(() => 0);
  ser.forEach((s, si) => {
    s.values.forEach((v, i) => {
      if (v === null) return;
      const c = colr((s.colors && s.colors[i]) || s.c), d = 0.15 + i * 0.12 + si * 0.06;
      let xL, y0, y1;
      if (sp.stacked) { xL = cx(i) - gw / 2; y0 = Y(stackAcc[i]); stackAcc[i] += v; y1 = Y(stackAcc[i]); }
      else { xL = cx(i) - gw / 2 + si * w + gap / 2; y0 = zero; y1 = Y(v); }
      const bwid = sp.stacked ? gw : w - gap;
      // A count of zero draws no column, as in the first edition, rather than a sliver on the baseline.
      if (v !== 0) marks += G(v < 0 ? 'a-grow a-grow-d' : 'a-grow', d, S.rect(xL, Math.min(y0, y1), bwid, Math.max(1.5, Math.abs(y1 - y0)), ST.bar(c)));
      const wh = s.whis && s.whis[i];
      if (wh) marks += G('a-fade', d + 0.6, S.line(xL + bwid / 2, Y(wh[0]), xL + bwid / 2, Y(wh[1]), ST.line(P.ink, 2)) + S.line(xL + bwid / 2 - 6, Y(wh[1]), xL + bwid / 2 + 6, Y(wh[1]), ST.line(P.ink, 2)) + S.line(xL + bwid / 2 - 6, Y(wh[0]), xL + bwid / 2 + 6, Y(wh[0]), ST.line(P.ink, 2)));
      const lab = s.labels && s.labels[i];
      if (lab) {
        const side = s.labelAt === 'right' || s.labelAt === 'rightmid';
        const lx = side ? xL + bwid + 8 : xL + bwid / 2;
        const yTop = Math.min(y1, wh ? Y(wh[1]) : y1);
        const ly = s.labelAt === 'rightmid' ? (y0 + y1) / 2 + 5 : side ? y1 + 5 + (s.labelDy || 0) : v < 0 ? Math.max(y0, y1) + 18 : yTop - 8 - 17 * ([].concat(lab).length - 1);
        tp += G('a-fade', d + 0.6, TL(lx, ly, lab, { a: side ? 'start' : 'middle', size: s.labelSize || SM + 1, w: s.labelBold ? 700 : 400, lh: 17 }));
      }
    });
  });
  if (sp.stacked && sp.totals) sp.totals.forEach((t, i) => { if (t) tp += G('a-fade', 0.8 + i * 0.12, T(cx(i), Y(stackAcc[i]) - 9, t, { a: 'middle', size: SM + 2 })); });
  for (const hl of sp.hlines || []) {
    marks += G('a-fade', 0.3, S.line(x0, Y(hl.v), x1, Y(hl.v), { ...ST.line(colr(hl.c || 'faint'), 1.6), dash: '7 6' }));
    if (hl.label) tp += G('a-fade', 0.7, T(hl.pos === 'right' ? x1 : x0 + 6, Y(hl.v) - 7, hl.label, { hand: true, fill: P.soft, a: hl.pos === 'right' ? 'end' : 'start' }));
  }
  for (const mk of sp.marks || []) {
    const xa = cx(mk.cat) - gw / 2 - 10, xb = cx(mk.cat) + gw / 2 + 10;
    marks += G('a-fade', 1.0, S.line(xa, Y(mk.v), xb, Y(mk.v), { ...ST.line(colr(mk.c || 'blue'), mk.dash ? 1.6 : 3.2), dash: mk.dash ? '6 5' : undefined }));
    if (mk.label) tp += G('a-fade', 1.2, T(xb + 8, Y(mk.v) + 5, mk.label, { size: SM + 1, fill: mk.lc ? colr(mk.lc) : P.ink }));
  }
  const subLines = sp.subs ? Math.max(...sp.subs.map((s) => (s ? [].concat(s).length : 0))) : 0;
  const catLines = sp.edgeLabels ? 1 : Math.max(...cats.map((c) => [].concat(c).length));
  let bottom = catY + 18 * (catLines - 1) + (subLines ? 18 * subLines + 4 : 0) + 12;
  if (sp.xTitle) { tp += T((x0 + x1) / 2, bottom + 10, sp.xTitle, { a: 'middle', size: SM, fill: P.soft }); bottom += 22; }
  return { back, marks, tp, bottom };
}
function rBars(id, sp, S) {
  if (sp.panels) {
    let back = '', marks = '', tp = '', bottom = 0;
    const gapW = 40, pw = (W - gapW * (sp.panels.length - 1)) / sp.panels.length;
    sp.panels.forEach((p, i) => { const r = barsBody(p, S, i * (pw + gapW), pw, 4); back += r.back; marks += r.marks; tp += r.tp; bottom = Math.max(bottom, r.bottom); });
    let h = bottom + 4; const N = notes(sp, h); tp += N.s; h += N.h;
    return wrap(id, sp, h, back, marks, tp);
  }
  const r = barsBody(sp, S, 0, W, 4);
  let h = r.bottom + 4; const N = notes(sp, h); let tp = r.tp + N.s; h += N.h;
  return wrap(id, sp, h, r.back, r.marks, tp);
}

/* ---------- hbars: horizontal bars, single, paired or stacked ---------- */
function rHbars(id, sp, S) {
  const rows = sp.rows, ser = sp.series || null;
  const labW = sp.labW || Math.max(...rows.map((r) => tw(r.label, FS, false, r.bold ? 700 : 400))) + 22;
  const cols = sp.cols || [];
  const colW = cols.map((c) => Math.max(tw(c.head || '', SM), ...c.vals.map((v) => tw(v, SM + 1, false, 700))) + 22);
  const colsW = colW.reduce((a, b) => a + b, 0);
  const texts = rows.flatMap((r) => [].concat(r.text || r.texts || r.totalText || []));
  const tW = texts.length ? Math.max(...texts.map((t) => tw(t, SM + 1, false, 700))) + 12 : 0;
  let top = 4, back = '', marks = '', tp = '';
  if (sp.legend) { const L = legend(sp.legend, 0, top + 14); tp += G('a-fade', 0.1, L.s); top += L.h + 4; }
  if (cols.length || (sp.vlines || []).some((v) => v.label)) top += 24;
  const ax = sp.axis;
  const x0 = labW, xEnd = W - colsW - 6;
  const neg = rows.some((r) => (r.v ?? 0) < 0 || (r.parts || []).some((p) => p < 0) || (r.vals || []).some((p) => p < 0));
  const px0 = x0 + (neg && !ax ? tW : 0), px1 = xEnd - tW;
  const X = (v) => px0 + ((v - ax.min) / (ax.max - ax.min)) * (px1 - px0);
  const rh = sp.rowH || (ser && !sp.stack ? 46 : 32), bh = sp.barH || (ser && !sp.stack ? 15 : 17);
  const yb = top + rows.length * rh;
  if (ax.ticks) for (const t of ax.ticks) { back += S.line(X(t), top - 2, X(t), yb + 2, t === 0 ? ST.axis : ST.grid); if (!ax.hideLabels) tp += T(X(t), yb + 22, tickLabel(t, ax), { a: 'middle', size: SM, fill: P.soft }); }
  else back += S.line(X(0), top - 2, X(0), yb + 2, ST.axis);
  for (const v of sp.vlines || []) {
    marks += G('a-fade', 0.2, S.line(X(v.v), top - 4, X(v.v), yb + 2, { ...ST.line(P.faint, 1.6), dash: '7 6' }));
    if (v.label) tp += G('a-fade', 0.5, T(X(v.v) + 5, top - 10, v.label, { hand: true, fill: P.soft }));
  }
  let cxp = xEnd + 6;
  cols.forEach((c, ci) => { if (c.head) tp += T(cxp + colW[ci] - 6, top - 10, c.head, { size: SM, fill: P.soft, a: 'end' }); cxp += colW[ci]; });
  rows.forEach((r, i) => {
    const cy = top + i * rh + rh / 2, d = 0.12 + i * 0.06;
    tp += T(0, cy + 5, r.label, { w: r.bold ? 700 : 400 });
    if (sp.stack) {
      let pos = 0, negp = 0;
      r.parts.forEach((v, k) => {
        const c = colr(ser[k].c);
        const a = v >= 0 ? pos : negp, b = a + v;
        if (v >= 0) pos = b; else negp = b;
        marks += G(v >= 0 ? 'a-grow-x' : 'a-grow-xl', d + k * 0.1, S.rect(X(Math.min(a, b)), cy - bh / 2, Math.abs(X(b) - X(a)), bh, ST.bar(c)));
      });
      if (r.total !== undefined) marks += G('a-pop', d + 0.5, S.circle(X(r.total), cy, 12, ST.dot(P.ink)));
      if (r.totalText) tp += G('a-fade', d + 0.6, T(X(Math.max(pos, r.total)) + 12, cy + 5, r.totalText, { size: SM + 1 }));
    } else if (ser) {
      r.vals.forEach((v, k) => {
        const c = colr(ser[k].c), y = cy - bh + k * (bh + 2) - 1 + (ser.length === 1 ? bh / 2 : 0);
        marks += G(v >= 0 ? 'a-grow-x' : 'a-grow-xl', d + k * 0.08, S.rect(X(Math.min(0, v)), y, Math.abs(X(v) - X(0)), bh, ST.bar(c)));
        const t = r.texts && r.texts[k];
        if (t) tp += G('a-fade', d + 0.5, T(v >= 0 ? X(v) + 7 : X(v) - 7, y + bh / 2 + 4.5, t, { size: SM, a: v >= 0 ? 'start' : 'end' }));
      });
    } else {
      const c = colr(r.c || sp.c || 'grey');
      marks += G(r.v >= 0 ? 'a-grow-x' : 'a-grow-xl', d, S.rect(X(Math.min(0, r.v)), cy - bh / 2, Math.abs(X(r.v) - X(0)), bh, ST.bar(c)));
      if (r.text) tp += G('a-fade', d + 0.5, T(r.v >= 0 ? X(r.v) + 8 : X(r.v) - 8, cy + 5, r.text, { size: SM + 1, a: r.v >= 0 ? 'start' : 'end', w: r.bold ? 700 : 400 }));
    }
    let cx2 = xEnd + 6;
    cols.forEach((c, ci) => { tp += G('a-fade', d + 0.6, T(cx2 + colW[ci] - 6, cy + 5, c.vals[i], { size: SM + 1, a: 'end', w: r.bold ? 700 : 400 })); cx2 += colW[ci]; });
  });
  let h = yb + (ax.ticks && !ax.hideLabels ? 34 : 10);
  if (sp.xTitle) { tp += T((px0 + px1) / 2, h, sp.xTitle, { a: 'middle', size: SM, fill: P.soft }); h += 16; }
  const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, back, marks, tp);
}

/* ---------- scatter ---------- */
function rScatter(id, sp, S) {
  let top = 4, back = '', marks = '', tp = '';
  if (sp.legend) { const L = legend(sp.legend, 0, top + 14); tp += G('a-fade', 0.1, L.s); top += L.h + 6; }
  top += 10;
  const xs = sp.x, ys = sp.y, ph = sp.h || 330;
  const x0 = Math.max(...ys.ticks.map((t) => tw(tickLabel(t, ys), SM))) + 14, x1 = W - 20, yb = top + ph;
  const X = (v) => x0 + ((v - xs.min) / (xs.max - xs.min)) * (x1 - x0), Y = (v) => yb - ((v - ys.min) / (ys.max - ys.min)) * ph;
  for (const t of ys.ticks) { back += S.line(x0, Y(t), x1, Y(t), t === ys.min ? ST.axis : ST.grid); tp += T(x0 - 8, Y(t) + 4.5, tickLabel(t, ys), { a: 'end', size: SM, fill: P.soft }); }
  for (const t of xs.ticks) tp += T(X(t), yb + 22, tickLabel(t, xs), { a: 'middle', size: SM, fill: P.soft });
  if (sp.xTitle) tp += T((x0 + x1) / 2, yb + 42, sp.xTitle, { a: 'middle', size: SM, fill: P.soft });
  if (sp.yTitle) tp += T(x0 - 8, top - 4, sp.yTitle, { a: 'start', size: SM, fill: P.soft });
  sp.points.forEach((p, i) => {
    const d = 0.15 + i * 0.05;
    marks += G('a-pop', d, S.circle(X(p.x), Y(p.y), 15, ST.dot(colr(p.c))));
    if (p.label) tp += G('a-fade', d + 0.4, T(X(p.x) + (p.dx ?? 12), Y(p.y) + (p.dy ?? 5), p.label, { size: SM + 1, a: p.a || 'start' }));
  });
  let h = yb + (sp.xTitle ? 52 : 32); const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, back, marks, tp);
}

/* ---------- steps: a policy range over time ---------- */
function rSteps(id, sp, S) {
  let back = '', marks = '', tp = '';
  const ys = sp.y, xs = sp.x, top = 30, ph = sp.h || 300, yb = top + ph;
  const x0 = Math.max(...ys.ticks.map((t) => tw(tickLabel(t, ys), SM))) + 14, x1 = W - (sp.rpad || 20);
  const t0 = dnum(xs.min), t1 = dnum(xs.max);
  const X = (d) => x0 + ((dnum(d) - t0) / (t1 - t0)) * (x1 - x0), Y = (v) => yb - ((v - ys.min) / (ys.max - ys.min)) * ph;
  for (const t of ys.ticks) { back += S.line(x0, Y(t), x1, Y(t), t === ys.min ? ST.axis : ST.grid); tp += T(x0 - 8, Y(t) + 4.5, tickLabel(t, ys), { a: 'end', size: SM, fill: P.soft }); }
  for (const t of xs.ticks) tp += T(X(t.d), yb + 22, t.label, { a: t.a || 'middle', size: SM, fill: P.soft });
  sp.blocks.forEach((b, i) => {
    const d = 0.15 + i * 0.16, c = colr(b.c || 'grey');
    marks += G('a-grow-x', d, S.rect(X(b.from), Y(b.hi), X(b.to) - X(b.from), Y(b.lo) - Y(b.hi), { ...ST.bar(c), hachureGap: 3.2 }));
    if (b.label) tp += G('a-fade', d + 0.4, TL(b.lx !== undefined ? X(b.lx) : X(b.from), b.ly !== undefined ? Y(b.ly) : Y(b.hi) - 9, b.label, { size: SM, a: b.la || 'start', fill: b.lc ? colr(b.lc) : P.ink, w: b.bold ? 700 : 400 }));
  });
  if (sp.path) {
    marks += G('a-wipe', 1.2, S.path(sp.path.pts.map(([d, v]) => [X(d), Y(v)]), { ...ST.line(colr(sp.path.c || 'blue'), 2.2), dash: '7 6' }));
    if (sp.path.label) { const [d, v] = sp.path.pts[sp.path.pts.length - 1]; tp += G('a-fade', 1.6, TL(X(d) + (sp.path.dx || 0), Y(v) - 12, sp.path.label, { size: SM, a: 'end', lh: 16 })); }
  }
  for (const p of sp.points || []) {
    marks += G('a-pop', 1.5, S.circle(X(p.d), Y(p.v), 11, p.k === 'ring' ? ST.ring(colr(p.c || 'grey')) : ST.dot(colr(p.c || 'grey'))));
    if (p.label) tp += G('a-fade', 1.7, T(X(p.d) + (p.dx || 0), Y(p.v) + (p.dy || 22), p.label, { size: SM, a: p.a || 'end' }));
  }
  let h = yb + 32; const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, back, marks, tp);
}

/* ---------- timeline: dated markers in rows ---------- */
function rTimeline(id, sp, S) {
  let back = '', marks = '', tp = '';
  const rows = sp.rows, rh = sp.rowH || 66, top = sp.top || 34;
  const labW = Math.max(...rows.map((r) => Math.max(tw(r.label, FS, false, 700), r.sub ? tw(r.sub, FS, false, 700) : 0))) + 24;
  const x0 = labW, x1 = W - (sp.rpad || 16), xs = sp.x;
  const X = xs.date ? ((t0, t1) => (d) => x0 + ((dnum(d) - t0) / (t1 - t0)) * (x1 - x0))(dnum(xs.min), dnum(xs.max)) : (v) => x0 + ((v - xs.min) / (xs.max - xs.min)) * (x1 - x0);
  const yb = top + rows.length * rh;
  for (const g of xs.grid || []) back += S.line(X(g), top - 8, X(g), yb, ST.grid);
  for (const t of xs.ticks || []) tp += T(X(t.v ?? t.d), yb + 22, t.label, { a: 'middle', size: SM, fill: P.soft });
  for (const v of sp.vlines || []) {
    marks += G('a-fade', 0.2, S.line(X(v.d ?? v.v), top - 18, X(v.d ?? v.v), yb, { ...ST.line(P.faint, 1.6), dash: '7 6' }));
    if (v.label) tp += G('a-fade', 0.5, T(X(v.d ?? v.v) + (v.a === 'end' ? -6 : 6), top - 22, v.label, { hand: true, fill: P.soft, a: v.a || 'start' }));
  }
  rows.forEach((r, i) => {
    const cy = top + i * rh + rh / 2;
    back += S.line(x0, cy, x1, cy, ST.grid);
    tp += TL(0, cy + 5 - (r.sub ? 8 : 0), [r.label].concat(r.sub ? [r.sub] : []), { w: 700, lh: 17, size: FS });
    (r.items || []).forEach((it, k) => {
      const d = 0.15 + i * 0.12 + k * 0.08, x = X(it.t ?? it.d);
      const c = it.p !== undefined ? ramp(it.p) : colr(it.c || 'blue');
      marks += G('a-pop', d, S.circle(x, cy, it.ds || 18, it.hollow ? ST.ring(c) : ST.dot(c)));
      if (it.label) tp += G('a-fade', d + 0.3, T(x + (it.dx || 0), cy - 16, it.label, { size: SM + 1, a: it.a || 'middle' }));
      if (it.sub) tp += G('a-fade', d + 0.35, T(x + (it.dx || 0), cy + 29, it.sub, { size: SM, a: it.a || 'middle', fill: P.soft }));
    });
  });
  let h = yb + 32; const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, back, marks, tp);
}
// Darker blue for a higher probability: 30% light to 80% dark.
function ramp(p) {
  const t = Math.max(0, Math.min(1, (p - 30) / 50));
  const a = [0xb3, 0xcb, 0xea], b = [0x1f, 0x4f, 0x95];
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/* ---------- heat: a small table of shaded cells ---------- */
function rHeat(id, sp, S) {
  let back = '', marks = '', tp = '';
  const rows = sp.rows, nc = sp.cols.length;
  const labW = Math.max(...rows.map((r) => tw(r.label, SM + 1))) + 18;
  const cw = (W - labW) / nc, rh = 27, top = 48;
  sp.cols.forEach((c, j) => tp += TL(labW + cw * (j + 0.5), top - 26, c, { a: 'middle', size: SM, fill: P.soft, w: j === nc - 1 ? 700 : 400, lh: 15 }));
  rows.forEach((r, i) => {
    const y = top + i * rh;
    if (r.gap) back += S.line(0, y - 2, W, y - 2, ST.grid);
    tp += T(0, y + rh / 2 + 5, r.label, { size: SM + 1 });
    r.vals.forEach((v, j) => {
      const last = j === nc - 1, x = labW + cw * j;
      if (!last) marks += G('a-fade', 0.1 + i * 0.04 + j * 0.06, S.rect(x + 3, y + 3, cw - 6, rh - 6, { ...ST.band(heat(v)), stroke: 'none', fillStyle: 'solid' }));
      tp += G('a-fade', 0.3 + i * 0.04, T(x + cw / 2, y + rh / 2 + 5, last ? `${v}%` : String(v), { a: 'middle', size: SM + 1, w: last ? 700 : 400, nh: !last }));
    });
  });
  let h = top + rows.length * rh + 12; const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, back, marks, tp);
}
// Paper to a mid blue. The darkest cell stays light enough for ink numbers to read on it
// (contrast about 5 to 1 before the grain lightens it further).
function heat(v) {
  const t = Math.max(0, Math.min(1, v / 100));
  const a = [0xf1, 0xee, 0xe6], b = [0x74, 0x9a, 0xd0];
  return '#' + a.map((x, i) => Math.round(x + (b[i] - x) * t).toString(16).padStart(2, '0')).join('');
}

/* ---------- flow: boxes and arrows ---------- */
function box(S, x, y, w, h, title, sub, o = {}) {
  const c = colr(o.c || 'ink');
  let s = S.rect(x, y, w, h, { stroke: o.hl ? P.blue : shade(P.grey, 0.9), strokeWidth: o.hl ? 2.2 : 1.3, roughness: 0.9, maxRandomnessOffset: 1, fill: o.hl ? '#dce6f3' : '#f1ece2', fillStyle: 'hachure', hachureGap: 4, fillWeight: 2.2, hachureAngle: -41 });
  let t = T(x + 12, y + (sub ? 22 : h / 2 + 5), title, { size: SM + 1, w: 700, fill: o.hl ? P.blue : c });
  if (sub) t += TL(x + 12, y + 41, sub, { size: SM, fill: P.soft, lh: 16 });
  return { s, t };
}
function arrow(S, xa, ya, xb, yb, c = P.faint) {
  const ang = Math.atan2(yb - ya, xb - xa), L = 8;
  const p1 = [xb - L * Math.cos(ang - 0.45), yb - L * Math.sin(ang - 0.45)], p2 = [xb - L * Math.cos(ang + 0.45), yb - L * Math.sin(ang + 0.45)];
  return S.line(xa, ya, xb - 3 * Math.cos(ang), yb - 3 * Math.sin(ang), ST.line(c, 1.8)) + S.poly([[xb, yb], p1, p2], ST.dot(c));
}
function rFlow3(id, sp, S) {
  let back = '', marks = '', tp = '';
  const cw = sp.cw || [206, 206, 214], gx = (W - cw[0] - cw[1] - cw[2]) / 2, top = 30, bh = 66, gy = 14;
  const xs = [0, cw[0] + gx, cw[0] + cw[1] + 2 * gx];
  sp.heads.forEach((hd, j) => tp += T(xs[j], 16, hd, { size: SM, fill: P.soft, w: 600 }));
  sp.rows.forEach((r, i) => {
    const y = top + i * (bh + gy), d = 0.15 + i * 0.15;
    r.cells.forEach((cell, j) => {
      const b = box(S, xs[j], y, cw[j], bh, cell[0], cell.slice(1), { hl: r.hl });
      marks += G('a-pop', d + j * 0.12, b.s); tp += G('a-fade', d + j * 0.12 + 0.2, b.t);
      if (j < 2) marks += G('a-wipe', d + j * 0.12 + 0.1, arrow(S, xs[j] + cw[j] + 4, y + bh / 2, xs[j + 1] - 4, y + bh / 2));
    });
  });
  let h = top + sp.rows.length * (bh + gy) + 4; const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, back, marks, tp);
}
function rGraph(id, sp, S) {
  let marks = '', tp = '';
  const at = {};
  sp.nodes.forEach((n, i) => {
    at[n.id] = n;
    const b = box(S, n.x, n.y, n.w, n.h, n.title, n.sub ? [].concat(n.sub) : null, { hl: n.hl });
    marks += G('a-pop', 0.15 + i * 0.12, b.s); tp += G('a-fade', 0.35 + i * 0.12, b.t);
  });
  sp.edges.forEach(([a, b, side], i) => {
    const A = at[a], B = at[b];
    let p, q;
    if (side === 'down') { p = [A.x + A.w / 2, A.y + A.h + 3]; q = [B.x + B.w / 2, B.y - 3]; }
    else if (side === 'up') { p = [A.x + A.w / 2, A.y - 3]; q = [B.x + B.w / 2, B.y + B.h + 3]; }
    else { p = [A.x + A.w + 3, A.y + A.h / 2]; q = [B.x - 3, B.y + B.h / 2]; }
    marks += G('a-wipe', 0.6 + i * 0.1, arrow(S, p[0], p[1], q[0], q[1]));
  });
  let h = sp.h; const N = notes(sp, h); tp += N.s; h += N.h;
  return wrap(id, sp, h, '', marks, tp);
}

const TYPES = { rows: rRows, line: rLine, bars: rBars, hbars: rHbars, scatter: rScatter, steps: rSteps, timeline: rTimeline, heat: rHeat, flow3: rFlow3, graph: rGraph };

export function renderChart(id, sp) {
  const fn = TYPES[sp.type];
  if (!fn) throw new Error(`${id}: unknown chart type ${sp.type}`);
  return fn(id, sp, sketcher(id));
}
