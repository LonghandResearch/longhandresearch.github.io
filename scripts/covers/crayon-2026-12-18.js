'use strict';
// Cover for the IHSG weekly of 14 to 18 December 2026, in the crayon manner of the Outlook 2027 cover.
// Run from the repository root: node scripts/covers/crayon-2026-12-18.js <out.ppm>
// Shapes are recorded first, then coloured in with the dry-media engine in outlook-2027/engine.js. No generative
// model and no photograph. Page in 1024 by 1536 design units, rendered at 2048 by 3072.
//
// - Five roofs stand at the five closes from 11 to 17 December, on one scale of units per index point.
// - The crane sets its load down level with the close of 18 December. The four bundles are BBRI, BMRI, BBCA and
//   TLKM, each as tall as the index points it added that Friday.
// - One crate on the ground for every ten stocks: 33 red for the 334 that fell on the week, 8 gold for the 83 that rose.
process.env.ART_W = '2048'; process.env.ART_H = '3072';
const E = require('./outlook-2027/engine');
const { W: RW, H: RH, N, R, rnd, clamp, lerp, hex, mix, vn, Rb, Gb, Bb, PR, PG, PB } = E;
const fs = require('fs');
const K = RW / 1024;
E.seedRng(1218); E.makePaper('#f3efe6');
const { PASTEL } = E.tools(), T = E.T;
const C = { ground: hex('#1c1d22'), cream: hex('#f4ecda'), red: hex('#b8402c'), red2: hex('#7d2c21'), ochre: hex('#d9a03c'), ochre2: hex('#93702e'), blue: hex('#8fb0d4'), grey: hex('#41454e'), grey2: hex('#5d626d'), ink: hex('#1f2126') };

// ---------------------------------------------------------------- data
const market = JSON.parse(fs.readFileSync('weekly/market-2026-12-18.json', 'utf8'));
const closes = [market.daily[0].previous, ...market.daily.map((d) => d.close)];
const lines = fs.readFileSync('weekly/idx-week-stocks-2026-12-18.csv', 'utf8').trim().split(/\r?\n/).map((l) => l.split(','));
const col = (n) => lines[0].indexOf(n), stock = Object.fromEntries(lines.slice(1).map((l) => [l[0], l]));
const friday = (t) => Number(stock[t][col('d5')]);
const change = lines.slice(1).map((l) => l[col('close')] - l[col('prevClose')]);
const fell = change.filter((v) => v < 0).length, rose = change.filter((v) => v > 0).length;
if (closes.length !== 6 || fell !== 334 || rose !== 83 || Math.min(...closes) !== closes[4]) throw new Error(`data moved: ${closes} ${fell} ${rose}`);

// ---------------------------------------------------------------- shapes
const shapes = [];
const poly = (pts, c) => shapes.push({ t: 'poly', pts, col: c });
const line = (pts, w, c) => shapes.push({ t: 'line', pts, w, col: c });
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const fr = (x, y, w, h, c) => poly(rect(x, y, w, h), c);
const fc = (cx, cy, r, c) => poly(Array.from({ length: 36 }, (_, i) => [cx + Math.cos(i * Math.PI / 18) * r, cy + Math.sin(i * Math.PI / 18) * r]), c);
function figure(x, feet, h, body) {
  fc(x, feet - h * 0.9, h * 0.11, C.cream);
  poly([[x - h * 0.16, feet - h * 0.77], [x + h * 0.16, feet - h * 0.77], [x + h * 0.12, feet - h * 0.38], [x - h * 0.12, feet - h * 0.38]], body);
  poly([[x - h * 0.11, feet - h * 0.4], [x - h * 0.01, feet - h * 0.4], [x - h * 0.03, feet], [x - h * 0.12, feet]], body);
  poly([[x + h * 0.01, feet - h * 0.4], [x + h * 0.11, feet - h * 0.4], [x + h * 0.12, feet], [x + h * 0.03, feet]], body);
}

const STREET = 1340, BLOCK = 572, TOP = 736, U = 3.5;                 // design units per index point
const yOf = (c) => TOP + (closes[0] - c) * U;
// a muted city behind the crane
[[640, 1090, 56, C.grey], [764, 1010, 62, C.grey], [826, 1080, 50, C.grey2], [876, 980, 60, C.grey], [936, 1060, 40, C.grey2]].forEach(([x, y, w, c]) => {
  fr(x, y, w, STREET - y, c);
  for (let yy = y + 14; yy < STREET - 140; yy += 20) for (let xx = x + 9; xx < x + w - 8; xx += 15) if (rnd() < 0.6) fr(xx, yy, 6, 8, mix(C.cream, c, 0.4));
});
// five roofs, one for each close, going down
const BX = 74, BW = 110;
[C.cream, C.red, C.blue, C.ochre, C.cream].forEach((c, i) => {
  const x = BX + i * BW, y = yOf(closes[i]), h = STREET - y, dark = i === 1 ? C.red2 : i === 3 ? C.ochre2 : C.grey;
  fr(x, y, BW - 6, h, c);
  fr(x - 4, y, BW + 2, 13, mix(c, C.cream, 0.5));        // the roof slab sits exactly on the close
  if (i < 4) for (let yy = y + 32; yy < STREET - 62; yy += 34) for (let k = 0; k < 3; k++) fr(x + 13 + k * 29, yy, 19, 19, dark);
  if (i < 4) fr(x + BW / 2 - 17, STREET - 46, 28, 46, dark);
});
{ // Thursday's roof is a street stall
  const x = BX + 4 * BW, y = yOf(closes[4]);
  const s = (BW - 2) / 7; for (let k = 0; k < 7; k++) poly(rect(x - 2 + k * s, y + 13, s, 34), k % 2 ? C.cream : C.red);
  fr(x + 8, y + 62, BW - 22, STREET - y - 98, C.ground); fr(x, STREET - 38, BW - 6, 10, C.ochre);
}
// one careful person at the top, a few on the way down
figure(BX + 62, yOf(closes[0]), 74, C.ochre);
line([[BX + 70, yOf(closes[0]) - 54], [BX + 80, yOf(closes[0]) - 62]], 7, C.ochre);
line([[BX + 80, yOf(closes[0]) - 48], [BX + 80, yOf(closes[0]) - 112]], 4, C.cream);
poly([[BX + 28, yOf(closes[0]) - 96], [BX + 42, yOf(closes[0]) - 126], [BX + 80, yOf(closes[0]) - 142], [BX + 118, yOf(closes[0]) - 126], [BX + 132, yOf(closes[0]) - 96]], C.red);
figure(BX + BW + 56, yOf(closes[1]), 62, C.blue); figure(BX + 2 * BW + 50, yOf(closes[2]), 62, C.red); figure(BX + 3 * BW + 52, yOf(closes[3]), 62, C.blue);
figure(BX + 4 * BW + 34, yOf(closes[4]), 58, C.ochre); figure(BX + 4 * BW + 74, yOf(closes[4]), 54, C.blue);

// the crane, out of the top of the block
const m = 690, J = 524;
for (const x of [m, m + 26]) { line([[x, STREET], [x, J]], 7, C.red); line([[x, BLOCK + 4], [x, J]], 9, C.red); }
for (let y = STREET; y > J + 40; y -= 38) line([[m, y], [m + 26, y - 38]], 3.4, C.red);
fr(m - 34, STREET - 18, 94, 18, C.cream);
fr(m - 84, J - 8, 424, 17, C.red); fr(m - 84, J + 9, 46, 34, C.ink);
poly([[m - 6, J - 8], [m + 13, J - 62], [m + 32, J - 8]], C.red);
line([[m + 13, J - 58], [m + 330, J - 6]], 2.6, C.ink); line([[m + 13, J - 58], [m - 76, J - 6]], 2.6, C.ink);
fr(m + 34, J + 9, 36, 42, C.red2); fr(m + 44, J + 17, 18, 16, C.cream);
// the load: four bundles on a pallet, level with Friday's close
const yF = yOf(closes[5]), PXPT = 2.6, bw = 54, lx = 742, hook = lx + 2 * bw + 3;
fr(lx - 8, yF - 12, 4 * bw + 22, 12, C.ochre2);
const load = [['BMRI', C.ochre], ['BBCA', C.blue], ['BBRI', C.red], ['TLKM', C.red2]];
const tallest = Math.max(...load.map(([t]) => friday(t) * PXPT));
load.forEach(([t, c], i) => {
  const h = friday(t) * PXPT, x = lx + i * (bw + 2), y = yF - 12 - h;
  fr(x, y, bw, h, c);
  if (t !== 'TLKM') { fr(x + bw / 2 - 7, y, 14, h, mix(c, C.cream, 0.75)); for (let yy = y + 8; yy < y + h - 3; yy += 9) { fr(x + 3, yy, 14, 2, mix(c, C.ground, 0.45)); fr(x + bw - 17, yy, 14, 2, mix(c, C.ground, 0.45)); } }
  else for (const r of [10, 19]) line(Array.from({ length: 12 }, (_, k) => [x + bw / 2 + Math.cos(Math.PI + k * Math.PI / 11) * r, y + h - 6 + Math.sin(Math.PI + k * Math.PI / 11) * r]), 3, C.cream);
});
const eye = Math.max(BLOCK + 14, yF - 12 - tallest - 34);
line([[hook, J + 9], [hook, BLOCK]], 3.4, C.ink); line([[hook, BLOCK], [hook, eye]], 3.4, C.cream); fc(hook, eye, 8, C.ochre);
line([[hook, eye], [lx - 4, yF - 8]], 2.6, C.cream); line([[hook, eye], [lx + 4 * bw + 10, yF - 8]], 2.6, C.cream);
// where the week began, carried across to the load
for (let x = BX + BW + 14; x < lx - 20; x += 26) if (x < m - 14 || x > m + 34) fr(x, TOP - 1, 14, 4, C.cream);

// the crates on the ground, one for ten stocks
{
  const n = Math.round(fell / 10), g = Math.round(rose / 10), s = 25; let k = 0;
  for (let row = 0; k < n + g; row++) for (let i = 0; i < 9 - row && k < n + g; i++, k++) {
    const x = 740 + i * (s + 1) + row * 13, y = STREET - (row + 1) * (s + 1);
    fr(x, y, s, s, k < n ? (k % 3 === 1 ? C.red2 : C.red) : C.ochre); line([[x + 4, y + 4], [x + s - 4, y + s - 4]], 2, C.ground);
  }
}
figure(642, STREET, 60, C.ochre);
// street
fr(-20, STREET, 1064, 34, C.grey2);              // it runs out of the block on both sides
for (let x = -10; x < 1020; x += 42) fr(x, STREET + 15, 20, 4, C.cream);

// ---------------------------------------------------------------- colouring in, as in outlook-2027-crayon.js
const so = (o) => ({ ...o, w: o.w * K, wob: o.wob * K, trem: o.trem * K, sfreq: o.sfreq / K, pfreq: o.pfreq * K });
function wobble(pts, amp) {
  const out = [], seed = (rnd() * 999) | 0;
  pts.forEach(([x0, y0], a) => {
    const [x1, y1] = pts[(a + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7));
    for (let s = 0; s < n; s++) { const x = lerp(x0, x1, s / n), y = lerp(y0, y1, s / n); out.push([x + amp * (vn(x * 0.04, y * 0.04, seed) - 0.5) * 2, y + amp * (vn(x * 0.04 + 9, y * 0.04, seed) - 0.5) * 2]); }
  });
  return out;
}
function rasterPoly(pts, buf, val) {
  const P = pts.map(([x, y]) => [x * K, y * K]), X = P.map((p) => p[0]), Y = P.map((p) => p[1]);
  const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  for (let py = Math.max(0, Math.ceil(y0)); py <= Math.min(RH - 1, Math.floor(y1)); py++) {
    const yy = py + 0.5, xs = [];
    for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xa, ya] = P[a], [xb, yb] = P[b]; if ((ya > yy) !== (yb > yy)) xs.push(xa + (yy - ya) * (xb - xa) / (yb - ya)); }
    xs.sort((p, q) => p - q);
    for (let s = 0; s + 1 < xs.length; s += 2) for (let px = Math.max(0, Math.ceil(xs[s])); px <= Math.min(RW - 1, Math.floor(xs[s + 1])); px++) buf[py * RW + px] = val;
  }
  return [Math.max(0, x0 | 0), Math.max(0, y0 | 0), Math.min(RW - 1, Math.ceil(x1)), Math.min(RH - 1, Math.ceil(y1))];
}
function rasterLine(pts, w, buf) {
  const r = w * K / 2;
  for (let s = 0; s + 1 < pts.length; s++) {
    const [ax, ay, bx, by] = [...pts[s], ...pts[s + 1]].map((v) => v * K), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    for (let py = Math.max(0, Math.floor(Math.min(ay, by) - r)); py <= Math.min(RH - 1, Math.ceil(Math.max(ay, by) + r)); py++)
      for (let px = Math.max(0, Math.floor(Math.min(ax, bx) - r)); px <= Math.min(RW - 1, Math.ceil(Math.max(ax, bx) + r)); px++) {
        const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
        if ((ax + dx * t - px) ** 2 + (ay + dy * t - py) ** 2 <= r * r) buf[py * RW + px] = 1;
      }
  }
}
const M = new Float32Array(N);
function colourIn([x0, y0, x1, y1], c, layers) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) / 2 + 12, base = -0.62 + R(-0.18, 0.18);
  for (const [dA, sp, w, p, op] of layers) {
    const dx = Math.cos(base + dA), dy = Math.sin(base + dA);
    for (let t = -L; t <= L; t += sp * K * R(0.8, 1.2)) {
      const ox = cx - dy * t, oy = cy + dx * t, b = R(-3, 3) * K;
      E.stroke([[ox - dx * L, oy - dy * L], [ox - dy * b, oy + dx * b], [ox + dx * L, oy + dy * L]],
        { ...so({ ...PASTEL, w: w * R(0.85, 1.15), wob: 1.6, trem: 0.5 }), p: Math.min(1, p * R(0.88, 1.08)), col: c, opac: op, streak: 0.5, jit: 0.02, tin: 0.03, tout: 0.03, mask: M });
    }
  }
}
const clearBox = (b) => { for (let y = b[1]; y <= b[3]; y++) M.fill(0, y * RW + b[0], y * RW + b[2] + 1); };
{ // the dark ground is coloured in around everything that sits on it
  const O = new Uint8Array(N);
  for (const s of shapes) s.t === 'poly' ? rasterPoly(s.pts, O, 1) : rasterLine(s.pts, s.w + 1.5, O);
  const bb = rasterPoly(wobble(rect(48, BLOCK, 928, 1410 - BLOCK), 2.2), M, 1);
  for (let i = 0; i < N; i++) if (O[i]) M[i] = 0;
  colourIn(bb, C.ground, [[0, 2.6, 8, 1, 0.9], [0.95, 3.2, 8, 0.95, 0.85], [-0.5, 4.5, 7, 0.9, 0.7]]);
  clearBox(bb);
}
for (const s of shapes) {
  if (s.t === 'line') { E.stroke(s.pts.map(([x, y]) => [x * K, y * K]), { ...so({ ...PASTEL, w: s.w, wob: 0.9, trem: 0.35, sfreq: 0.45, pfreq: 30 }), tw: 0.1, opac: 0.92, edge: 0.35, streak: 0.25, pv: 0.15, tin: 0.04, tout: 0.06, p: 1, col: s.col }); continue; }
  const xs = s.pts.map((q) => q[0]), ys = s.pts.map((q) => q[1]), size = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const bb = rasterPoly(size > 14 ? wobble(s.pts, Math.min(1.3, 0.06 * size)) : s.pts, M, 1);
  for (let y = bb[1]; y <= bb[3]; y++) for (let x = bb[0], i = y * RW + x; x <= bb[2]; x++, i++) if (M[i]) { Rb[i] = PR[i]; Gb[i] = PG[i]; Bb[i] = PB[i]; }
  colourIn(bb, s.col, [[0, 3.0, 7, 0.95, 0.85], [1.05, 4.2, 6, 0.8, 0.7]]);
  clearBox(bb);
}

// ---------------------------------------------------------------- output with paper relief, as a plain PPM
const buf = Buffer.alloc(N * 3);
for (let y = 0, i = 0; y < RH; y++) for (let x = 0; x < RW; x++, i++) {
  const k = (1 + 0.10 * (T[Math.max(0, i - RW - 1)] - T[Math.min(N - 1, i + RW + 1)]) + 0.025 * (T[i] - 0.5)) * (1 + (vn(x * 0.9, y * 0.9, 401) - 0.5) * 0.02);
  [Rb, Gb, Bb].forEach((B, c) => { buf[i * 3 + c] = Math.round(clamp(B[i] * k, 0, 1) * 255); });
}
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6\n${RW} ${RH}\n255\n`), buf]));
console.log('wrote', process.argv[2], closes.join(' '), load.map(([t]) => `${t} ${friday(t)}`).join(', '));
