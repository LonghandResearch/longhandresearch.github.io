#!/usr/bin/env node
// Draws the crayon art and the new charts of the Outlook 2027 book edition as SVG.
//
// A port of the revision pack's src/draw.js. The pack drew with rough.js and rasterised with resvg.
// This repo adds no packages, so the rough.js calls come from outlook-2027-book-crayon.mjs, with the
// same seeded generator and the same defaults. The page draws the SVG itself, so the house fonts set
// the text: Archivo for labels and numbers, Gaegu for the hand-lettered notes.
//
// Every shape, seed, colour and size is the one in draw.js. The changes, all logged in
// docs/outlook-2027-book.md:
//   - the Japan opener's label reads "Japan", since Part A is no longer a part of the book;
//   - negative chart labels use the minus sign (U+2212) of the house style;
//   - icon_calendar is added, drawn from ill_calendar, because the text asks for it;
//   - each drawing gets its own filter id, so several can sit in one page;
//   - the text uses the house fonts (Archivo, Gaegu) in place of the pack's Inter and Caveat;
//   - the precise charts are drawn in the crayon of the redrawn first-edition charts
//     (outlook-2027-book-charts.mjs): hatched bars, rough lines and dots under the chart's filter,
//     where draw.js had flat rectangles and plain lines. Values, labels, scales, positions and
//     colours stay draw.js's. Each mark group carries an animation class and its delay (--d), so the
//     page draws the chart in when it scrolls into view.
//
// Usage: node scripts/outlook-2027-book-draw.mjs
// Reads outlook-2027/book/data/*.csv and writes outlook-2027/book/art/*.svg.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generator, toPaths, f1 } from './outlook-2027-book-crayon.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const OUT = path.join(root, 'outlook-2027', 'book', 'art');
const DATA = path.join(root, 'outlook-2027', 'book', 'data');
mkdirSync(OUT, { recursive: true });

/* ---------- draw.js, ported ---------- */
const C = { paper: '#fbf8f1', ink: '#2b2a28', soft: '#6b675f', navy: '#2f3e6e', red: '#c4553f', ochre: '#d6a23e', sage: '#7f9f7a', blue: '#5b7fb3', grey: '#b9b4aa', lgrey: '#e6e1d6' };
let current = '';
function crayonDefs(id = 'cr', scale = 2.2) {
  return `<defs>
  <filter id="${id}-${current}" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="11" result="g"/>
    <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.25" result="ga"/>
    <feComposite in="d" in2="ga" operator="in"/>
  </filter></defs>`;
}
const svgWrap = (w, h, inner, bg = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="${w}" height="${h}" fill="${C.paper}"/>` : ''}${inner}</svg>`;
const written = [];
function render(name, svg) {
  writeFileSync(path.join(OUT, name + '.svg'), svg + '\n');
  written.push(name);
}
const gen = (seed) => generator(seed);
const g = (content) => `<g filter="url(#cr-${current})">${content}</g>`;
const hand = (x, y, t, size = 22, fill = C.ink, anchor = 'start', weight = 400) => `<text x="${x}" y="${y}" font-family="Gaegu" font-weight="${weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${t}</text>`;
const minus = (s) => String(s).replace(/^-/, '−');
const art = (name, fn) => { current = name; render(name, fn()); };

// 1. Opener: Mount Fuji, sun, a few short wave strokes
art('ill_fuji', () => {
  const r = gen(101); let s = '';
  s += toPaths(r, r.circle(470, 95, 92, { stroke: C.red, strokeWidth: 2.2, fill: C.red, fillStyle: 'zigzag', hachureGap: 5, fillWeight: 2.2, seed: 102 }));
  s += toPaths(r, r.polygon([[90, 300], [270, 95], [300, 92], [330, 98], [520, 300]], { stroke: C.navy, strokeWidth: 2.4, fill: C.blue, fillStyle: 'hachure', hachureAngle: -40, hachureGap: 6, fillWeight: 1.8, seed: 103 }));
  s += toPaths(r, r.polygon([[228, 143], [270, 95], [300, 92], [330, 98], [372, 143], [345, 130], [322, 150], [300, 128], [276, 150], [255, 130]], { stroke: C.navy, strokeWidth: 1.6, fill: '#ffffff', fillStyle: 'solid', seed: 104 }));
  for (let i = 0; i < 5; i++) { const y = 318 + i * 12, x0 = 60 + (i % 2) * 40; s += toPaths(r, r.curve([[x0, y], [x0 + 40, y - 6], [x0 + 80, y], [x0 + 120, y - 6], [x0 + 160, y]], { stroke: C.blue, strokeWidth: 1.6, seed: 110 + i })); s += toPaths(r, r.curve([[x0 + 250, y], [x0 + 290, y - 6], [x0 + 330, y], [x0 + 370, y - 6], [x0 + 410, y]], { stroke: C.blue, strokeWidth: 1.6, seed: 120 + i })); }
  return svgWrap(600, 390, crayonDefs() + g(s) + hand(40, 60, 'Japan', 30, C.navy, 'start', 700));
});
// 2. Yen coin and bond certificate
art('ill_yen_bond', () => {
  const r = gen(201); let s = '';
  s += toPaths(r, r.circle(110, 110, 150, { stroke: C.ochre, strokeWidth: 2.4, fill: C.ochre, fillStyle: 'cross-hatch', hachureGap: 7, fillWeight: 1.4, seed: 202 }));
  s += toPaths(r, r.circle(110, 110, 118, { stroke: '#9b7322', strokeWidth: 1.6, seed: 203 }));
  s += toPaths(r, r.rectangle(230, 45, 190, 130, { stroke: C.navy, strokeWidth: 2, fill: '#eef1f8', fillStyle: 'solid', seed: 204 }));
  for (let i = 0; i < 4; i++) s += toPaths(r, r.line(250, 90 + i * 18, 250 + (i === 3 ? 80 : 150), 90 + i * 18, { stroke: C.blue, strokeWidth: 1.4, seed: 205 + i }));
  s += toPaths(r, r.circle(385, 145, 34, { stroke: C.red, strokeWidth: 1.8, fill: C.red, fillStyle: 'hachure', hachureGap: 4, seed: 210 }));
  return svgWrap(440, 230, crayonDefs() + g(s) + `<text x="110" y="132" font-family="Gaegu" font-weight="700" font-size="64" fill="#7a5a17" text-anchor="middle">¥</text>` + hand(250, 73, 'JGB', 26, C.navy, 'start', 700) + hand(110, 218, 'the yen', 22, C.soft, 'middle') + hand(325, 218, 'the bond market', 22, C.soft, 'middle'));
});
// 3. Sector icons (single-colour crayon line icons, same stroke)
const icons = {
  bank: (r, c) => toPaths(r, r.polygon([[10, 38], [50, 14], [90, 38]], { stroke: c, strokeWidth: 2.4 })) + [22, 40, 58, 76].map((x, i) => toPaths(r, r.line(x, 44, x, 78, { stroke: c, strokeWidth: 2.4, seed: 300 + i }))).join('') + toPaths(r, r.line(8, 84, 92, 84, { stroke: c, strokeWidth: 2.4 })),
  shield: (r, c) => toPaths(r, r.path('M50 10 L86 22 C86 56 72 76 50 90 C28 76 14 56 14 22 Z', { stroke: c, strokeWidth: 2.4 })) + toPaths(r, r.line(50, 26, 50, 74, { stroke: c, strokeWidth: 2 })),
  ship: (r, c) => toPaths(r, r.polygon([[10, 58], [90, 58], [76, 82], [22, 82]], { stroke: c, strokeWidth: 2.4 })) + toPaths(r, r.rectangle(30, 36, 26, 22, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.rectangle(58, 44, 18, 14, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.line(40, 36, 40, 22, { stroke: c, strokeWidth: 2.2 })),
  chip: (r, c) => toPaths(r, r.rectangle(26, 26, 48, 48, { stroke: c, strokeWidth: 2.4 })) + [34, 50, 66].map((x, i) => toPaths(r, r.line(x, 12, x, 26, { stroke: c, strokeWidth: 2, seed: 320 + i })) + toPaths(r, r.line(x, 74, x, 88, { stroke: c, strokeWidth: 2, seed: 330 + i }))).join('') + toPaths(r, r.rectangle(40, 40, 20, 20, { stroke: c, strokeWidth: 1.8 })),
  bag: (r, c) => toPaths(r, r.polygon([[20, 34], [80, 34], [86, 88], [14, 88]], { stroke: c, strokeWidth: 2.4 })) + toPaths(r, r.arc(50, 34, 32, 36, Math.PI, 2 * Math.PI, false, { stroke: c, strokeWidth: 2.2 })),
  car: (r, c) => toPaths(r, r.path('M10 66 L16 48 L30 46 L40 32 L66 32 L78 46 L90 50 L90 66 Z', { stroke: c, strokeWidth: 2.4 })) + toPaths(r, r.circle(30, 70, 16, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.circle(72, 70, 16, { stroke: c, strokeWidth: 2.2 })),
  coins: (r, c) => [0, 1, 2, 3].map((i) => toPaths(r, r.ellipse(50, 80 - i * 14, 64, 20, { stroke: c, strokeWidth: 2.2, fill: C.ochre, fillStyle: 'hachure', hachureGap: 5, seed: 340 + i }))).join(''),
};
const iconCol = { bank: C.navy, shield: C.navy, ship: C.navy, chip: C.ochre, bag: C.ochre, car: C.red, coins: '#9b7322' };
Object.entries(icons).forEach(([k, f], i) => art('icon_' + k, () => svgWrap(100, 100, crayonDefs('cr', 1.6) + g(f(gen(400 + i), iconCol[k])))));
// 4. Sticky-note and card backgrounds
function card(name, w, h, fill, stroke, seed) {
  art(name, () => {
    const r = gen(seed);
    const s = toPaths(r, r.rectangle(6, 6, w - 12, h - 12, { stroke, strokeWidth: 2, fill, fillStyle: 'solid', roughness: 1.2, seed }));
    return svgWrap(w, h, crayonDefs('cr', 1.4) + g(s)).replace('<svg ', '<svg preserveAspectRatio="none" ');
  });
}
card('note_ow', 240, 150, '#e3e9f5', C.navy, 501);
card('note_n', 240, 150, '#f6ead0', '#a77d22', 502);
card('note_uw', 240, 150, '#f5dcd4', C.red, 503);
card('card_call', 520, 150, '#eef1f8', C.navy, 504);
card('card_soft', 520, 200, '#f3efe4', '#a39b8a', 505);
// 5. Calendar doodle
const calendar = () => {
  const r = gen(601); let s = '';
  s += toPaths(r, r.rectangle(20, 30, 180, 150, { stroke: C.navy, strokeWidth: 2.2, fill: '#ffffff', fillStyle: 'solid' }));
  s += toPaths(r, r.rectangle(20, 30, 180, 34, { stroke: C.navy, strokeWidth: 2.2, fill: C.red, fillStyle: 'hachure', hachureGap: 4, fillWeight: 2 }));
  [60, 110, 160].forEach((x, i) => { s += toPaths(r, r.line(x - 10, 18, x - 10, 44, { stroke: C.ink, strokeWidth: 2.4, seed: 610 + i })); });
  for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) s += toPaths(r, r.rectangle(36 + col * 32, 80 + row * 30, 18, 14, { stroke: C.grey, strokeWidth: 1.2, seed: 620 + row * 5 + col }));
  s += toPaths(r, r.ellipse(36 + 2 * 32 + 9, 80 + 30 + 7, 40, 30, { stroke: C.red, strokeWidth: 2.4, seed: 650 }));
  return svgWrap(220, 200, crayonDefs() + g(s));
};
art('ill_calendar', calendar);
art('icon_calendar', calendar);

/* ---------- Precise charts ---------- */
function splitCSV(line) { const out = []; let cur = '', q = false; for (const ch of line) { if (ch === '"') { q = !q; continue; } if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }
function readCSV(f) { const [h, ...rows] = readFileSync(path.join(DATA, f), 'utf8').trim().split(/\r?\n/); const k = splitCSV(h); return rows.map((r) => { const v = splitCSV(r); const o = {}; k.forEach((kk, i) => { o[kk] = v[i]; }); return o; }); }
const esc = (t) => String(t).replace(/&(?!amp;)/g, '&amp;').replace(/</g, '&lt;');
const T = (x, y, t, o = {}) => `<text x="${f1(x)}" y="${f1(y)}" font-family="Archivo" font-stretch="87.5%" font-size="${o.size || 13}" font-weight="${o.w || 400}" fill="${o.fill || C.ink}" text-anchor="${o.a || 'start'}">${esc(t)}</text>`;
function highlight(cx, cy, rx, ry, seed) { const r = gen(seed); return `<g filter="url(#cr-${current})">${toPaths(r, r.ellipse(cx, cy, rx, ry, { stroke: C.red, strokeWidth: 2.6, roughness: 1.4, seed }))}</g>`; }
const signed = (v, d) => (v > 0 ? '+' : '') + minus(v.toFixed(d));
// Crayon marks, with the settings of outlook-2027-book-charts.mjs (ST.bar, ST.dot, ST.line).
function shade(hex, k = 0.74) { const n = parseInt(hex.slice(1), 16); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join(''); }
const A = (cls, d, s) => `<g class="${cls}" style="--d:${d.toFixed(2)}s">${s}</g>`;
const cbar = (r, x, y, w, h, fill, seed) => toPaths(r, r.rectangle(x, y, w, h, { stroke: shade(fill), strokeWidth: 1.25, roughness: 0.8, bowing: 0.4, maxRandomnessOffset: 0.9, fill, fillStyle: 'hachure', hachureGap: 3.6, fillWeight: 1.8, hachureAngle: -41, seed }));
const cdot = (r, cx, cy, rad, fill, seed) => toPaths(r, r.circle(cx, cy, 2 * rad, { stroke: shade(fill), strokeWidth: 1.1, roughness: 0.55, maxRandomnessOffset: 0.5, fill, fillStyle: 'solid', seed }));
const cdiamond = (r, cx, cy, half, fill, seed) => toPaths(r, r.polygon([[cx, cy - half], [cx + half, cy], [cx, cy + half], [cx - half, cy]], { stroke: shade(fill), strokeWidth: 1.1, roughness: 0.5, maxRandomnessOffset: 0.5, fill, fillStyle: 'solid', seed }));
function cline(r, pts, stroke, w, seed, dash) {
  const p = toPaths(r, r.path('M' + pts.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L'), { stroke, strokeWidth: w, roughness: 0.55, bowing: 0.35, maxRandomnessOffset: 0.8, seed }));
  return dash ? p.replace(/<path /g, `<path stroke-dasharray="${dash}" `) : p;
}

// Chart A: BOJ policy rate path (step)
art('chart_boj', () => {
  const d = readCSV('boj_policy_rate.csv'); const W = 760, H = 330, L = 60, R = 40, Tp = 30, B = 70; const pw = W - L - R, ph = H - Tp - B;
  const y = (v) => Tp + ph * (1 - v / 2.5); const n = d.length; const x = (i) => L + pw * (i / (n - 1));
  const r = gen(7100); let s = crayonDefs(), mk = '', tx = '';
  [0, 0.5, 1, 1.5, 2, 2.5].forEach((v) => { s += `<line x1="${L}" x2="${L + 8}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grey}" stroke-width="1"/>` + T(L - 8, y(v) + 4, v.toFixed(2) + '%', { a: 'end', size: 13, fill: C.soft }); });
  s += `<line x1="${L}" x2="${L}" y1="${Tp}" y2="${Tp + ph}" stroke="${C.grey}" stroke-width="1"/>`;
  // The step path of draw.js (H to the next date, then V to its rate), as points.
  const step = (a, b) => { const pts = [[x(a), y(+d[a].value)]]; for (let i = a + 1; i <= b; i++) pts.push([x(i), y(+d[i - 1].value)], [x(i), y(+d[i].value)]); return pts; };
  const at = (i) => 0.3 + i * 0.18;
  const last = d.map((q) => q.kind).lastIndexOf('A'); // the latest decision
  mk += A('a-wipe', 0.75, cline(r, step(last, n - 1), C.blue, 3, 7101, '6 5'));
  mk += A('a-wipe', 0.2, cline(r, step(0, last), C.navy, 3.2, 7102));
  d.forEach((row, i) => {
    const v = +row.value; mk += A('a-pop', at(i), cdot(r, x(i), y(v), 5, row.kind === 'A' ? C.navy : C.blue, 7110 + i));
    tx += A('a-fade', at(i) + 0.25, T(x(i), y(v) - 12, v.toFixed(2) + '%', { a: i === 0 ? 'start' : (i === n - 1 ? 'end' : 'middle'), w: 600, size: 14 }));
    const lab = row.label.split(' (')[0]; const sub = row.label.includes('(') ? '(' + row.label.split(' (')[1] : ''; s += T(x(i), Tp + ph + 22, lab, { a: i === 0 ? 'start' : (i === n - 1 ? 'end' : 'middle'), size: 13, fill: C.soft }); if (sub) s += T(x(i), Tp + ph + 38, sub, { a: i === n - 1 ? 'end' : 'middle', size: 13, fill: C.soft });
  });
  s += g(mk) + tx;
  s += T(L + 12, Tp + ph + 60, 'Solid: BOJ decisions [A]. Dashed: Reuters poll [C].', { size: 13, fill: C.soft });
  s += A('a-fade', at(n) + 0.3, highlight(x(n - 1) - 22, y(2.0) - 6, 92, 46, 701));
  return svgWrap(W, H, s);
});
// Chart B: JGB 10Y dated points
art('chart_jgb', () => {
  const d = readCSV('jgb10y.csv'); const W = 760, H = 300, L = 60, R = 40, Tp = 30, B = 64; const pw = W - L - R, ph = H - Tp - B;
  const lo = 1.5, hi = 3.5; const y = (v) => Tp + ph * (1 - (v - lo) / (hi - lo)); const x = (i) => L + 40 + (pw - 80) * (i / (d.length - 1));
  const r = gen(7200); let s = crayonDefs(), mk = '', tx = '';
  [1.5, 2.0, 2.5, 3.0, 3.5].forEach((v) => { s += `<line x1="${L}" x2="${L + 8}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grey}"/>` + T(L - 8, y(v) + 4, v.toFixed(1) + '%', { a: 'end', size: 13, fill: C.soft }); });
  s += `<line x1="${L}" x2="${L}" y1="${Tp}" y2="${Tp + ph}" stroke="${C.grey}"/>`;
  const at = (i) => 0.2 + i * 0.3;
  for (let i = 0; i < d.length - 1; i++) mk += A('a-wipe', at(i) + 0.1, cline(r, [[x(i), y(+d[i].value)], [x(i + 1), y(+d[i + 1].value)]], i === 2 ? C.blue : C.navy, 2.6, 7201 + i, i === 2 ? '6 5' : null));
  const labs = ['End-2025', 'Sep 2026 peak', '11 Dec 2026', 'End-2027 base'], subs = ['[A]', '[A], about', '[A]', '[L], 55%'];
  d.forEach((row, i) => { const v = +row.value; mk += A('a-pop', at(i), cdot(r, x(i), y(v), 5.5, row.kind === 'L' ? C.blue : C.navy, 7210 + i)); tx += A('a-fade', at(i) + 0.25, T(x(i), y(v) - 13, v.toFixed(2) + '%', { a: 'middle', w: 600, size: 14 })); s += T(x(i), Tp + ph + 22, labs[i], { a: 'middle', size: 13, fill: C.soft }) + T(x(i), Tp + ph + 38, subs[i], { a: 'middle', size: 13, fill: C.soft }); });
  s += g(mk) + tx;
  s += A('a-fade', at(d.length) + 0.2, highlight(x(3), y(2.80) - 5, 86, 44, 702));
  return svgWrap(W, H, s);
});
// Chart C: 2027 EPS growth estimates (horizontal bars)
art('chart_eps', () => {
  const d = readCSV('eps2027_estimates.csv'); const W = 760, H = 250, L = 250, R = 70, Tp = 16; const pw = W - L - R; const bh = 30, gap = 20;
  const x = (v) => L + pw * (v / 14); const r = gen(7300); let s = crayonDefs(), mk = '', tx = '';
  d.forEach((row, i) => { const yy = Tp + i * (bh + gap); const ours = row.kind === 'L'; const at = 0.15 + i * 0.1; s += T(L - 12, yy + bh / 2 + 5, row.label, { a: 'end', size: 14, w: ours ? 600 : 400 }); mk += A('a-grow-x', at, cbar(r, L, yy, x(+row.value) - L, bh, ours ? C.navy : C.grey, 7301 + i)); tx += A('a-fade', at + 0.55, T(x(+row.value) + 8, yy + bh / 2 + 5, '+' + (+row.value).toFixed(1) + '%', { size: 14, w: 600 })); });
  [0, 2, 4, 6, 8, 10, 12, 14].forEach((v) => { s += T(x(v), H - 12, v + '%', { a: 'middle', size: 13, fill: C.soft }); });
  s += g(mk) + tx;
  s += `<line x1="${L}" x2="${L}" y1="${Tp - 4}" y2="${Tp + 4 * (bh + gap) - gap + 4}" stroke="${C.ink}" stroke-width="1"/>`;
  const yy = Tp + 2 * (bh + gap); s += A('a-fade', 1.1, highlight((L + x(10)) / 2 + 40, yy + bh / 2, (x(10) - L) / 2 + 90, 34, 703));
  return svgWrap(W, H, s);
});
// Chart D: net cash share
art('chart_cash', () => {
  const d = readCSV('net_cash_share.csv'); const W = 760, H = 150, L = 190, R = 70, Tp = 14; const pw = W - L - R; const bh = 30, gap = 22; const x = (v) => L + pw * (v / 70);
  const r = gen(7400); let s = crayonDefs(), mk = '', tx = '';
  d.forEach((row, i) => { const yy = Tp + i * (bh + gap); const top = i === 0; const at = 0.15 + i * 0.12; s += T(L - 12, yy + bh / 2 + 5, row.label, { a: 'end', size: 14, w: top ? 600 : 400 }); mk += A('a-grow-x', at, cbar(r, L, yy, x(+row.value) - L, bh, top ? C.navy : C.grey, 7401 + i)); tx += A('a-fade', at + 0.55, T(x(+row.value) + 8, yy + bh / 2 + 5, (+row.value).toFixed(1) + '%', { size: 14, w: 600 })); });
  [0, 10, 20, 30, 40, 50, 60, 70].forEach((v) => { s += T(x(v), H - 10, v + '%', { a: 'middle', size: 13, fill: C.soft }); });
  s += g(mk) + tx;
  s += `<line x1="${L}" x2="${L}" y1="${Tp - 4}" y2="${Tp + 2 * bh + gap + 4}" stroke="${C.ink}"/>`;
  s += A('a-fade', 0.95, highlight(x(57.7) + 30, Tp + bh / 2, 64, 26, 704));
  return svgWrap(W, H, s);
});
// Chart E: TOPIX end-2027 scenarios on one axis
art('chart_topix', () => {
  const d = readCSV('topix_scenarios.csv'); const W = 760, H = 300, L = 40, R = 40; const pw = W - L - R; const lo = 3200, hi = 4900; const x = (v) => L + pw * (v - lo) / (hi - lo); const ay = 170;
  const r = gen(7500); let s = crayonDefs(), mk = '', tx = '';
  s += `<line x1="${L}" x2="${W - R}" y1="${ay}" y2="${ay}" stroke="${C.grey}" stroke-width="1.2"/>`;
  [3200, 3600, 4000, 4400, 4800].forEach((v) => { s += `<line x1="${x(v)}" x2="${x(v)}" y1="${ay}" y2="${ay + 6}" stroke="${C.grey}"/>` + T(x(v), ay + 24, v.toLocaleString('en-US'), { a: 'middle', size: 13, fill: C.soft }); });
  const style = { 'TOPIX now': [C.ink, 'up'], Bear: [C.red, 'down'], 'Probability-weighted': [C.soft, 'up'], Base: [C.navy, 'down'], 'Goldman 12-month target': [C.soft, 'up2'], Bull: [C.sage, 'down'] };
  d.forEach((row, k) => {
    const v = +row.value; const [col, pos] = style[row.label]; const scen = ['Bear', 'Base', 'Bull'].includes(row.label); const rad = scen ? 6 + (parseInt(row.probability, 10) / 55) * 10 : 5;
    const at = 0.2 + k * 0.15;
    // draw.js's diamond is a 9-unit square turned 45 degrees: corners 9/sqrt(2) from the centre.
    mk += A('a-pop', at, scen ? cdot(r, x(v), ay, rad, col, 7501 + k) : cdiamond(r, x(v), ay, 9 / Math.SQRT2, col, 7501 + k));
    const val = row.label === 'TOPIX now' ? '3,870.89' : (row.label === 'Probability-weighted' ? 'about 4,180' : v.toLocaleString('en-US'));
    const name = { 'TOPIX now': 'Now (9 Dec)', 'Probability-weighted': 'Probability-weighted', 'Goldman 12-month target': 'Goldman 12m target' }[row.label] || (row.label + ' (' + row.probability + ')');
    if (pos === 'up') tx += A('a-fade', at + 0.3, T(x(v), ay - 40, name, { a: 'middle', size: 13, fill: C.soft }) + T(x(v), ay - 22, val, { a: 'middle', size: 14, w: 600 }));
    else if (pos === 'up2') tx += A('a-fade', at + 0.3, T(x(v), ay - 86, name, { a: 'middle', size: 13, fill: C.soft }) + T(x(v), ay - 68, val, { a: 'middle', size: 14, w: 600 }) + `<line x1="${x(v)}" x2="${x(v)}" y1="${ay - 62}" y2="${ay - 10}" stroke="${C.grey}" stroke-dasharray="2 3"/>`);
    else tx += A('a-fade', at + 0.3, T(x(v), ay + 56, name, { a: 'middle', size: 13, w: 600, fill: col }) + T(x(v), ay + 74, v.toLocaleString('en-US'), { a: 'middle', size: 14, w: 600 }));
  });
  s += g(mk) + tx;
  s += T(L, H - 14, 'Circle size shows probability. Diamonds are reference points, not scenarios.', { size: 13, fill: C.soft });
  s += A('a-fade', 1.4, highlight(x(4350), ay, 40, 40, 705));
  return svgWrap(W, H, s);
});
// ---- extra icons and part art ----
const more = {
  globe: (r, c) => toPaths(r, r.circle(50, 50, 74, { stroke: c, strokeWidth: 2.4, fill: '#dfe8f3', fillStyle: 'hachure', hachureGap: 6 })) + toPaths(r, r.ellipse(50, 50, 30, 74, { stroke: c, strokeWidth: 1.8 })) + toPaths(r, r.line(14, 50, 86, 50, { stroke: c, strokeWidth: 1.8 })) + toPaths(r, r.curve([[20, 30], [50, 26], [80, 30]], { stroke: c, strokeWidth: 1.6 })) + toPaths(r, r.curve([[20, 70], [50, 74], [80, 70]], { stroke: c, strokeWidth: 1.6 })),
  oil: (r, c) => toPaths(r, r.path('M50 10 C62 32 76 46 76 62 C76 78 64 88 50 88 C36 88 24 78 24 62 C24 46 38 32 50 10 Z', { stroke: c, strokeWidth: 2.4, fill: c, fillStyle: 'hachure', hachureGap: 5 })),
  bolt: (r, c) => toPaths(r, r.polygon([[56, 8], [22, 56], [46, 56], [38, 92], [78, 40], [54, 40]], { stroke: c, strokeWidth: 2.4, fill: C.ochre, fillStyle: 'hachure', hachureGap: 5 })),
  bulb: (r, c) => toPaths(r, r.path('M50 10 C70 10 82 24 82 40 C82 54 70 60 66 72 L34 72 C30 60 18 54 18 40 C18 24 30 10 50 10 Z', { stroke: c, strokeWidth: 2.4, fill: '#f6e3a8', fillStyle: 'hachure', hachureGap: 6 })) + toPaths(r, r.line(38, 80, 62, 80, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.line(40, 88, 60, 88, { stroke: c, strokeWidth: 2.2 })),
  leaf: (r, c) => toPaths(r, r.path('M20 80 C20 40 50 14 86 14 C86 50 60 80 20 80 Z', { stroke: c, strokeWidth: 2.4, fill: '#cfe0c6', fillStyle: 'hachure', hachureGap: 5 })) + toPaths(r, r.line(20, 80, 70, 30, { stroke: c, strokeWidth: 2 })),
  people: (r, c) => toPaths(r, r.circle(34, 32, 24, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.arc(34, 80, 44, 44, Math.PI, 2 * Math.PI, false, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.circle(68, 36, 20, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.arc(68, 82, 38, 38, Math.PI, 2 * Math.PI, false, { stroke: c, strokeWidth: 2.2 })),
  magnifier: (r, c) => toPaths(r, r.circle(42, 42, 50, { stroke: c, strokeWidth: 2.6, fill: '#eef1f8', fillStyle: 'solid' })) + toPaths(r, r.line(60, 60, 88, 88, { stroke: c, strokeWidth: 4 })),
  scales: (r, c) => toPaths(r, r.line(50, 14, 50, 84, { stroke: c, strokeWidth: 2.4 })) + toPaths(r, r.line(18, 26, 82, 26, { stroke: c, strokeWidth: 2.4 })) + toPaths(r, r.arc(24, 50, 30, 26, 0, Math.PI, false, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.arc(76, 50, 30, 26, 0, Math.PI, false, { stroke: c, strokeWidth: 2.2 })) + toPaths(r, r.line(30, 86, 70, 86, { stroke: c, strokeWidth: 2.4 })),
  doc: (r, c) => toPaths(r, r.polygon([[22, 10], [64, 10], [80, 26], [80, 90], [22, 90]], { stroke: c, strokeWidth: 2.4, fill: '#ffffff', fillStyle: 'solid' })) + [36, 48, 60, 72].map((y, i) => toPaths(r, r.line(32, y, i === 3 ? 54 : 70, y, { stroke: C.blue, strokeWidth: 1.8, seed: 900 + i }))).join(''),
  flag: (r, c) => toPaths(r, r.line(24, 10, 24, 90, { stroke: c, strokeWidth: 2.6 })) + toPaths(r, r.polygon([[24, 14], [80, 20], [66, 36], [80, 52], [24, 48]], { stroke: c, strokeWidth: 2.2, fill: C.red, fillStyle: 'hachure', hachureGap: 5 })),
  factory: (r, c) => toPaths(r, r.polygon([[10, 88], [10, 50], [34, 36], [34, 50], [58, 36], [58, 50], [82, 36], [82, 88]], { stroke: c, strokeWidth: 2.4, fill: '#e6e1d6', fillStyle: 'hachure', hachureGap: 6 })) + toPaths(r, r.rectangle(66, 12, 10, 30, { stroke: c, strokeWidth: 2 })),
  pick: (r, c) => toPaths(r, r.line(30, 88, 70, 22, { stroke: '#8a6a3a', strokeWidth: 3.4 })) + toPaths(r, r.curve([[30, 24], [56, 10], [88, 30]], { stroke: c, strokeWidth: 3.2 })),
};
const moreCol = { globe: C.navy, oil: C.ink, bolt: '#9b7322', bulb: '#9b7322', leaf: C.sage, people: C.navy, magnifier: C.navy, scales: C.navy, doc: C.navy, flag: C.navy, factory: C.navy, pick: C.ink };
Object.entries(more).forEach(([k, f], i) => art('icon_' + k, () => svgWrap(100, 100, crayonDefs('cr', 1.6) + g(f(gen(800 + i), moreCol[k])))));
// draw.js re-rendered the two openers as icons. Here the icon is the same drawing without its
// hand-lettered words: at 24 and 48 px they would print at under 2 pt, and an image cannot reach the
// page's web fonts, so they also fell back to Times.
const iconOf = (ill, icon) => readFileSync(path.join(OUT, ill + '.svg'), 'utf8').trim().replaceAll('cr-' + ill, 'cr-' + icon).replace(/<text\b[^>]*>[^<]*<\/text>/g, '');
art('icon_fuji', () => iconOf('ill_fuji', 'icon_fuji'));
art('icon_yen_bond', () => iconOf('ill_yen_bond', 'icon_yen_bond'));
// Part divider art: three icons on a crayon hill line
function partArt(name, keys, seed) {
  art(name, () => {
    const r = gen(seed); let s = '';
    keys.forEach((k, i) => { const f = more[k] || icons[k]; const col = moreCol[k] || C.navy; s += `<g transform="translate(${30 + i * 170},${i % 2 ? 40 : 10}) scale(1.5)">${f(gen(seed + i + 1), col)}</g>`; });
    s += toPaths(r, r.curve([[0, 230], [120, 214], [260, 232], [400, 212], [540, 228]], { stroke: C.sage, strokeWidth: 3 }));
    return svgWrap(540, 250, crayonDefs() + g(s));
  });
}
partArt('part_A', ['globe', 'flag', 'coins'], 950);
partArt('part_B', ['bulb', 'bolt', 'chip'], 960);
partArt('part_C', ['magnifier', 'doc', 'oil'], 970);
partArt('part_D', ['scales', 'bank', 'doc'], 980);
// Chart F: US sector funds 2026 (six of nine beat SPY)
art('chart_sectors', () => {
  const d = readCSV('us_sector_funds_2026.csv'); const spy = d.pop(); const W = 760, H = 360, L = 170, R = 70, Tp = 30; const pw = W - L - R; const lo = -10, hi = 35; const x = (v) => L + pw * (v - lo) / (hi - lo); const bh = 22, gap = 10;
  const r = gen(7600); let s = crayonDefs(), mk = '', tx = '';
  [-10, 0, 10, 20, 30].forEach((v) => { s += T(x(v), H - 12, minus(v) + '%', { a: 'middle', size: 13, fill: C.soft }); });
  s += `<line x1="${x(0)}" x2="${x(0)}" y1="${Tp - 6}" y2="${Tp + 9 * (bh + gap)}" stroke="${C.ink}"/>`;
  d.forEach((row, i) => {
    const v = +row.value; const yy = Tp + i * (bh + gap); const beat = v > +spy.value; const x0 = Math.min(x(0), x(v)), w = Math.abs(x(v) - x(0)); const at = 0.15 + i * 0.07;
    s += T(L - 10, yy + bh / 2 + 5, row.label, { a: 'end', size: 13 });
    mk += A(v >= 0 ? 'a-grow-x' : 'a-grow-xl', at, cbar(r, x0, yy, w, bh, beat ? C.navy : C.grey, 7601 + i));
    tx += A('a-fade', at + 0.55, T(v >= 0 ? x(v) + 6 : x(v) - 6, yy + bh / 2 + 5, signed(v, 1) + '%', { a: v >= 0 ? 'start' : 'end', size: 13, w: 600 }));
  });
  s += g(mk) + tx;
  s += A('a-fade', 0.9, `<line x1="${x(+spy.value)}" x2="${x(+spy.value)}" y1="${Tp - 10}" y2="${Tp + 9 * (bh + gap)}" stroke="${C.soft}" stroke-dasharray="4 4"/>` + T(x(+spy.value) + 4, Tp - 14, 'S&P 500 (SPY) +2.6%', { size: 13, fill: C.soft }));
  return svgWrap(W, H, s);
});
// Chart G: market calls, mean simulated relative return
art('chart_mcalls', () => {
  const d = readCSV('market_calls_model.csv'); const W = 760, H = 380, L = 260, Tp = 24; const R = 90; const pw = W - L - R; const lo = -14, hi = 8; const x = (v) => L + pw * (v - lo) / (hi - lo); const bh = 22, gap = 10;
  const r = gen(7700); let s = crayonDefs(), mk = '', tx = '';
  s += `<line x1="${x(0)}" x2="${x(0)}" y1="${Tp - 6}" y2="${Tp + 10 * (bh + gap)}" stroke="${C.ink}"/>` + T(W - 14, Tp - 8, 'Prob.', { a: 'end', size: 13, fill: C.soft });
  d.forEach((row, i) => {
    const v = +row.value; const yy = Tp + i * (bh + gap); const x0 = Math.min(x(0), x(v)), w = Math.abs(x(v) - x(0)); const at = 0.15 + i * 0.07;
    s += T(L - 10, yy + bh / 2 + 5, row.label.replace(/"/g, ''), { a: 'end', size: 13 });
    mk += A(v >= 0 ? 'a-grow-x' : 'a-grow-xl', at, cbar(r, x0, yy, w, bh, v > 0 ? C.navy : C.grey, 7701 + i));
    tx += A('a-fade', at + 0.55, T(v >= 0 ? x(v) + 6 : x(v) - 6, yy + bh / 2 + 5, signed(v, 1), { a: v >= 0 ? 'start' : 'end', size: 13, w: 600 }) + T(W - 14, yy + bh / 2 + 5, row.probability, { a: 'end', size: 13, w: 600 }));
  });
  [-12, -8, -4, 0, 4, 8].forEach((v) => { s += T(x(v), H - 10, (v > 0 ? '+' : '') + minus(v), { a: 'middle', size: 13, fill: C.soft }); });
  s += g(mk) + tx;
  s += A('a-fade', 1.3, highlight(x(6.3) - 20, Tp + bh / 2, 70, 24, 991));
  return svgWrap(W, H, s);
});
partArt('part_regions', ['globe', 'flag', 'factory'], 1010);
partArt('part_usid', ['flag', 'coins', 'pick'], 1020);
partArt('part_checks', ['scales', 'bank', 'coins'], 1030);
partArt('part_graded', ['doc', 'magnifier', 'scales'], 1040);
partArt('part_appx', ['doc', 'magnifier', 'doc'], 1050);
partArt('part_sources', ['doc', 'globe', 'doc'], 1060);
// Market calls split by market (same CSV, same scale rules)
function mcalls(name, filt, lo, hi, hiIdx, seed) {
  art(name, () => {
    const d = readCSV('market_calls_model.csv').filter((r) => filt(r.label)); const W = 760, L = 260, R = 90, Tp = 24, bh = 24, gap = 12; const H = Tp + d.length * (bh + gap) + 40; const pw = W - L - R; const x = (v) => L + pw * (v - lo) / (hi - lo);
    const rg = gen(seed + 100); let s = crayonDefs(), mk = '', tx = '';
    s += `<line x1="${x(0)}" x2="${x(0)}" y1="${Tp - 6}" y2="${Tp + d.length * (bh + gap)}" stroke="${C.ink}"/>` + T(W - 14, Tp - 8, 'Prob.', { a: 'end', size: 13, fill: C.soft });
    d.forEach((row, i) => {
      const v = +row.value; const yy = Tp + i * (bh + gap); const x0 = Math.min(x(0), x(v)), w = Math.abs(x(v) - x(0)); const at = 0.15 + i * 0.1;
      s += T(L - 10, yy + bh / 2 + 5, row.label.replace(/"/g, ''), { a: 'end', size: 13 });
      mk += A(v >= 0 ? 'a-grow-x' : 'a-grow-xl', at, cbar(rg, x0, yy, w, bh, v > 0 ? C.navy : C.grey, seed + 101 + i));
      tx += A('a-fade', at + 0.55, T(v >= 0 ? x(v) + 6 : x(v) - 6, yy + bh / 2 + 5, signed(v, 1), { a: v >= 0 ? 'start' : 'end', size: 13, w: 600 }) + T(W - 14, yy + bh / 2 + 5, row.probability, { a: 'end', size: 13, w: 600 }));
    });
    const ticks = []; for (let v = Math.ceil(lo / 4) * 4; v <= hi; v += 4) ticks.push(v);
    ticks.forEach((v) => { s += T(x(v), H - 10, (v > 0 ? '+' : '') + minus(v), { a: 'middle', size: 13, fill: C.soft }); });
    s += g(mk) + tx;
    const r = d[hiIdx]; const v = +r.value; const yy = Tp + hiIdx * (bh + gap);
    s += A('a-fade', 0.25 + d.length * 0.1 + 0.5, highlight((x(v) + x(0)) / 2, yy + bh / 2, Math.abs(x(v) - x(0)) / 2 + 46, 24, seed));
    return svgWrap(W, H, s);
  });
}
mcalls('chart_mcalls_us', (l) => /^M(6|7|8|9|10) /.test(l), -18, 6, 0, 1101);
mcalls('chart_mcalls_id', (l) => /^M[1-5] /.test(l), -8, 8, 0, 1102);
console.log(`Wrote ${written.length} drawings to ${path.relative(root, OUT)}.`);
