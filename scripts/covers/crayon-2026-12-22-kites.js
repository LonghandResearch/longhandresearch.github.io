'use strict';
// Cover of the four-bank report "Above the Book", drawn in code from data. Four kites are flown from one closed book.
// The distance of each kite's centre from the top of the book is the premium or discount to book value (22 December close over
// September book value per share). The area of each kite is the bank's market value, shares out excluding treasury stock.
process.env.ART_W = '2048'; process.env.ART_H = '3072';
const E = require('./outlook-2027/engine');
const { W: RW, H: RH, N, R, rnd, clamp, lerp, hex, mix, vn, Rb, Gb, Bb, PR, PG, PB } = E;
const fs = require('fs');
const K = RW / 1024;
E.seedRng(2212); E.makePaper('#f6efdf');
const { PASTEL } = E.tools(), T = E.T;
const C = { cream: hex('#fbf3e0'), ink: hex('#1b1d24'), red: hex('#c8402c'), red2: hex('#8f2a20'), sun: hex('#f2b632'), sun2: hex('#e99a2b'), sun3: hex('#f7cf62'), blue: hex('#1f5fae'), navy: hex('#173a78'), teal: hex('#0f7f86'), orange: hex('#ea6a24'), skin: hex('#8a5233'), page: hex('#f4e6c6'), line: hex('#b79a68'), desk: hex('#2d4a5c'), gold: hex('#e7b13c'), white: hex('#fffaf0') };
// ---------------------------------------------------------------- data (Rp mn, shares, Rp)
const D = { BBCA: [283419338, 122841751300, 5975], BBRI: [338859579, 150674134804, 2970], BMRI: [294041482, 93333333332, 3960], BBNI: [169872929, 37283112916, 3300] };
const pb = (t) => D[t][2] / (D[t][0] * 1e6 / D[t][1]), cap = (t) => D[t][2] * D[t][1];
const shapes = [];
const poly = (pts, c, o = {}) => shapes.push({ t: 'poly', pts, col: c, ...o });
const line = (pts, w, c) => shapes.push({ t: 'line', pts, w, col: c });
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const disc = (cx, cy, r, c, q = 1) => poly(Array.from({ length: 30 }, (_, i) => [cx + Math.cos(i * Math.PI / 15) * r, cy + Math.sin(i * Math.PI / 15) * r * q]), c);
const curve = (p, q, r, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * p[0] + 2 * u * t * q[0] + t * t * r[0], u * u * p[1] + 2 * u * t * q[1] + t * t * r[1]]; });
const limb = (pts, w, c) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts.slice(i, i + 2), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2; poly([[a[0] + nx, a[1] + ny], [b[0] + nx * 0.8, b[1] + ny * 0.8], [b[0] - nx * 0.8, b[1] - ny * 0.8], [a[0] - nx, a[1] - ny]], c, { raw: 1 }); disc(b[0], b[1], w * 0.42, c); } };

const TOP = 1225, U = 444, SIZE = 255, BASE = 1440;      // top of the book, units per 1x of book value, width of the largest kite
const POS = { BBCA: [748, 9], BBRI: [200, -7], BMRI: [652, 6], BBNI: [842, -5] };   // centre x, tilt in degrees
const KITE = {};
for (const t in D) { const s = SIZE * Math.sqrt(cap(t) / cap('BBCA')), a = POS[t][1] * Math.PI / 180, cx = POS[t][0], cy = TOP - (pb(t) - 1) * U, r = s / 2; KITE[t] = { s, a, cx, cy, r, p: (u, v) => [cx + (u * Math.cos(a) - v * Math.sin(a)) * r, cy + (u * Math.sin(a) + v * Math.cos(a)) * r] }; }

// ---------------------------------------------------------------- desk and book
poly(rect(-20, BASE, 1064, 120), C.desk, { under: C.desk });
poly([[40, BASE], [1000, BASE], [1040, BASE + 20], [-10, BASE + 20]], mix(C.desk, C.ink, 0.6), { under: C.desk });
poly([[84, TOP - 22], [972, TOP - 22], [996, TOP], [60, TOP]], C.red, { raw: 1 });                 // the cover, seen from just above
poly(rect(78, TOP + 20, 900, BASE - TOP - 42), C.page);
for (let k = 0; k < 13; k++) { const y = TOP + 32 + k * 12.4, x0 = 86 + R(0, 30), x1 = 976 - R(0, 40); line([[x0, y], [(x0 + x1) / 2, y + R(-1.5, 1.5)], [x1, y + R(-1, 1)]], R(1.5, 2.6), C.line); }
poly(rect(100, TOP + 20, 878, 9), hex('#cfb481')); poly(rect(60, TOP, 938, 21), C.red2); poly(rect(60, BASE - 22, 938, 22), C.red2);
{ const h = BASE - TOP, L = [], Q = []; for (let i = 0; i <= 14; i++) { const v = i / 14, o = Math.sin(v * Math.PI); L.push([62 - 26 * o, TOP + h * v]); Q.push([88 + 10 * o, TOP + h * v]); } poly([...L, ...Q.reverse()], C.red, { raw: 1 }); poly([...Q.map(([x, y]) => [x - 13, y]), ...[...Q].reverse()], C.red2, { raw: 1 }); }
for (const y of [TOP + 36, TOP + 58, BASE - 58, BASE - 36]) line([[43, y], [62, y + 5], [84, y + 2]], 5, C.gold);
poly([[392, TOP + 20], [420, TOP + 20], [422, BASE - 4], [407, BASE - 16], [391, BASE - 2]], C.orange);   // the ribbon

// ---------------------------------------------------------------- kites
const TONE = { BBCA: [hex('#0f66b0'), C.navy, C.red], BBRI: [hex('#0b57a4'), C.navy, C.orange], BMRI: [hex('#a9c4ee'), C.navy, C.white], BBNI: [C.white, C.teal, C.orange] };
const LOGO = { BBCA: [138, 180, 78], BBRI: [82, 96, 96], BMRI: [100, 188, 74], BBNI: [66, 136, 58] };   // width on the kite, size of the supplied sign
const sign = {};
for (const t in LOGO) { const [, w, h] = LOGO[t], raw = fs.readFileSync(`${__dirname}/banks-2026-12-22/sign_${t}.ppm`), sw = w * 2, sh = h * 2; sign[t] = { sw, sh, px: raw.subarray(raw.length - sw * sh * 3) }; TONE[t][0] = [0, 1, 2].map((c) => sign[t].px[c + 3 * (sw * 4 + 4)] / 255); }
function bow(x, y, a, s, c) { const p = (u, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * s, y + (u * Math.sin(a) + v * Math.cos(a)) * s]; poly([p(0, 0), p(1, -0.62), p(0.86, 0.6)], c, { raw: 1 }); poly([p(0, 0), p(-1, -0.55), p(-0.9, 0.62)], c, { raw: 1 }); }
function tail(pts, w, cols, s) { line(pts, w, C.ink); const L = pts.length; for (let k = 1; k <= cols.length; k++) { const i = Math.round(k * (L - 2) / cols.length), a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) + Math.PI / 2; bow(pts[i][0], pts[i][1], a, s, cols[k - 1]); } }
function kite(t) {
  const k = KITE[t], [a, b, c] = TONE[t], p = k.p, e = 0.80;
  poly([p(0, -1), p(1, 0), p(0, 1), p(-1, 0)], b, { raw: 1 });
  poly([p(0, -e), p(e, 0), p(0, e), p(-e, 0)], a, { raw: 1 });
  for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) poly([p(x * 1.0, y * 1.0), p(x * 0.76 + y * 0.24, y * 0.76 + x * 0.24), p(x * 0.76 - y * 0.24, y * 0.76 - x * 0.24)], c, { raw: 1 });
}
const wave = (x0, y0, dx, dy, amp, n, ph = 0) => Array.from({ length: 40 }, (_, i) => { const s = i / 39, l = Math.hypot(dx, dy), o = Math.sin(s * n * Math.PI * 2 + ph) * amp * Math.min(1, s * 3); return [x0 + dx * s - dy / l * o, y0 + dy * s + dx / l * o]; });
{ // the tails: one streams in the wind, two trail on the book, one is blown sideways under the edge
  const a = KITE.BBCA.p(0, 0.97), b = KITE.BBRI.p(0, 0.97), c = KITE.BMRI.p(0, 0.97), d = KITE.BBNI.p(0, 0.95);
  tail(wave(a[0], a[1], 262, 150, 26, 1.6), 3.2, [C.red, C.white, C.blue, C.red, C.white, C.blue], 17);
  tail(curve(b, [b[0] + 30, b[1] + 60], [b[0] + 104, b[1] + 112], 24), 3, [C.orange, C.blue, C.orange], 13);
  tail(curve(c, [c[0] - 20, c[1] + 70], [c[0] - 92, b[1] + 112], 24), 3, [C.red, C.navy, C.red], 13);
  tail(curve(d, [d[0] - 26, d[1] + 34], [d[0] - 118, d[1] + 8], 24), 2.6, [C.teal, C.orange, C.teal], 10);
}
// ---------------------------------------------------------------- the people. Hands hold the strings, so each pose starts from the hand.
function head(x, y, r, hair, look, style) {
  disc(x, y, r, C.skin);
  if (style === 'veil') { poly([[x - r * 1.15, y - r * 0.4], [x - r * 0.5, y - r * 1.25], [x + r * 0.5, y - r * 1.25], [x + r * 1.15, y - r * 0.4], [x + r * 1.2, y + r * 1.5], [x - r * 1.2, y + r * 1.5]], hair); disc(x + look * r * 0.32, y - r * 0.02, r * 0.66, C.skin); }
  else poly([[x - r * 1.05, y + r * (look < 0 ? 0.0 : 0.35)], [x - r * 1.0, y - r * 0.6], [x - r * 0.35, y - r * 1.2], [x + r * 0.5, y - r * 1.15], [x + r * 1.05, y - r * 0.5], [x + r * 1.0, y + r * (look > 0 ? 0.0 : 0.35)], [x + r * 0.35 * look, y - r * 0.42]], hair);
}
const string = (p, t, u, v, sag) => { const q = KITE[t].p(u, v); line(curve(p, [(p[0] + q[0]) / 2 + sag[0], (p[1] + q[1]) / 2 + sag[1]], q), 2.4, C.ink); };
const hand = (x, y) => disc(x, y, 7.5, C.skin), neck = (x, y, u, v) => limb([[x, y], [u, v]], 12, C.skin);
const F = TOP - 8;   // where the feet stand
for (const t in D) kite(t);
{ // BRI: running, looking back at the kite
  limb([[382, F - 58], [404, F - 32], [398, F]], 15, C.ink); limb([[374, F - 58], [352, F - 32], [324, F - 22]], 15, C.ink);
  neck(377, F - 104, 375, F - 122); limb([[388, F - 100], [410, F - 84], [424, F - 98]], 11, C.skin); hand(424, F - 98);
  poly([[360, F - 108], [394, F - 108], [392, F - 52], [366, F - 52]], C.teal, { raw: 1 }); limb([[364, F - 101], [346, F - 88], [330, F - 104]], 11, C.skin); hand(328, F - 106); head(374, F - 128, 17, C.ink, -1);
  string([328, F - 106], 'BBRI', 0.56, 0.44, [0, 8]);
}
{ // BCA: leaning back against the pull
  limb([[500, F - 54], [520, F - 28], [532, F]], 15, C.navy); limb([[490, F - 54], [500, F - 26], [498, F]], 15, C.navy);
  neck(478, F - 106, 474, F - 122);
  poly([[460, F - 106], [494, F - 112], [508, F - 52], [480, F - 46]], C.red, { raw: 1 }); limb([[464, F - 98], [492, F - 88], [518, F - 114]], 11, C.skin); limb([[490, F - 104], [512, F - 108], [528, F - 130]], 11, C.skin); hand(518, F - 116); hand(529, F - 132); head(472, F - 128, 17, C.ink, 1);
  string([529, F - 132], 'BBCA', -0.44, 0.56, [20, 30]);
}
{ // Mandiri: on tiptoe, one arm stretched out to the line
  limb([[820, F - 18], [818, F]], 11, C.ink); limb([[840, F - 18], [842, F]], 11, C.ink);
  limb([[842, F - 92], [858, F - 72], [850, F - 54]], 11, C.orange); hand(850, F - 52);
  poly([[812, F - 104], [844, F - 104], [856, F - 14], [804, F - 14]], C.orange, { raw: 1 }); limb([[816, F - 97], [796, F - 92], [780, F - 110]], 11, C.orange); hand(776, F - 114); head(828, F - 124, 17, C.navy, -1, 'veil');
  string([776, F - 114], 'BMRI', 0.56, 0.44, [0, 8]);
}
{ // BNI: lying on the cover and reaching down over the edge
  limb([[948, F - 6], [968, F - 12], [972, F - 40]], 13, C.ink); limb([[946, F - 2], [972, F - 1]], 13, C.ink);
  neck(906, F - 12, 896, F - 18);
  poly([[902, F - 22], [952, F - 20], [954, F + 4], [904, F + 6]], C.blue, { raw: 1 }); limb([[908, F - 4], [904, F + 26], [908, F + 58]], 11, C.skin); hand(908, F + 60); head(888, F - 20, 16, C.ink, -1);
  string([908, F + 60], 'BBNI', 0.5, -0.5, [4, 6]);
}
// a flock, for the height
for (const [x, y, s] of [[118, 612, 26], [176, 574, 20], [214, 628, 17], [282, 590, 14]]) { line(curve([x - s, y - s * 0.35], [x - s * 0.45, y - s * 0.7], [x, y], 8), 4, C.ink); line(curve([x, y], [x + s * 0.45, y - s * 0.75], [x + s, y - s * 0.4], 8), 4, C.ink); }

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
{ // the sky: long crayon strokes that follow the wind, laid around everything else
  const O = new Uint8Array(N);
  for (const s of shapes) if (s.t === 'poly') rasterPoly(s.pts, O, 1);
  M.fill(1); for (let i = 0; i < N; i++) if (O[i] || i >= BASE * K * RW) M[i] = 0;
  const ang = (x, y) => -0.30 + 1.5 * (vn(x / 330, y / 250, 71) - 0.5) + 0.7 * (vn(x / 130, y / 110, 72) - 0.5);
  const lay = (step, w, col, op, len, from = -30) => { for (let y = from; y < 1440; y += step) for (let x = -60 + R(0, 60); x < 1080; x += len * R(0.55, 0.8)) {
    let px = x + R(-12, 12), py = y + R(-step, step); const pts = [];
    for (let s = 0; s < len; s += 9) { pts.push([px * K, py * K]); const a = ang(px, py); px += Math.cos(a) * 9; py += Math.sin(a) * 9; }
    E.stroke(pts, { ...so({ ...PASTEL, w: w * R(0.8, 1.2), wob: 1.2, trem: 0.5 }), p: R(0.86, 1), col: typeof col === 'function' ? col(x, y) : col, opac: op, streak: 0.5, jit: 0.025, tin: 0.05, tout: 0.08, mask: M });
  } };
  lay(5.5, 9, (x, y) => mix(C.sun3, C.sun, clamp((y - 150) / 700, 0, 1)), 0.92, 150);
  lay(9, 8, (x, y) => mix(C.sun, C.sun2, clamp((y - 350) / 800, 0, 1) * 0.8), 0.7, 170);
  lay(92, 7, C.white, 0.6, 120, 400); lay(84, 6, C.orange, 0.42, 110, 430);
  M.fill(0);
}
for (const s of shapes) {
  if (s.t === 'line') { E.stroke(s.pts.map(([x, y]) => [x * K, y * K]), { ...so({ ...PASTEL, w: s.w, wob: 0.7, trem: 0.3, sfreq: 0.45, pfreq: 30 }), tw: 0.1, opac: 0.95, edge: 0.35, streak: 0.25, pv: 0.15, tin: 0.02, tout: 0.03, p: 1, col: s.col }); continue; }
  const xs = s.pts.map((q) => q[0]), ys = s.pts.map((q) => q[1]), size = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const bb = rasterPoly(size > 14 && !s.raw ? wobble(s.pts, Math.min(2.6, 0.05 * size)) : s.pts, M, 1);
  for (let y = bb[1]; y <= bb[3]; y++) for (let x = bb[0], i = y * RW + x; x <= bb[2]; x++, i++) if (M[i]) { Rb[i] = s.under ? s.under[0] : PR[i]; Gb[i] = s.under ? s.under[1] : PG[i]; Bb[i] = s.under ? s.under[2] : PB[i]; }
  colourIn(bb, s.col, [[0, 2.8, 7, 0.97, 0.9], [1.05, 4.0, 6, 0.85, 0.75]]);
  clearBox(bb);
}
// ---------------------------------------------------------------- the supplied logos, shapes and colours kept, printed on the kites
for (const t in LOGO) {
  const k = KITE[t], [lw] = LOGO[t], { sw, sh, px } = sign[t], f = sw / lw, lh = sh / f, bg = TONE[t][0], R0 = Math.hypot(lw, lh) / 2 * K;
  for (let y = Math.floor(k.cy * K - R0); y <= k.cy * K + R0; y++) for (let x = Math.floor(k.cx * K - R0); x <= k.cx * K + R0; x++) {
    let r = 0, g = 0, b = 0, n = 0; const S = 4;
    for (let q = 0; q < S * S; q++) { const dx = (x + (q % S + 0.5) / S) / K - k.cx, dy = (y + ((q / S | 0) + 0.5) / S) / K - k.cy, u = Math.floor((dx * Math.cos(k.a) + dy * Math.sin(k.a)) * f + sw / 2), v = Math.floor((-dx * Math.sin(k.a) + dy * Math.cos(k.a)) * f + sh / 2); if (u < 3 || v < 3 || u >= sw - 3 || v >= sh - 3) continue; const j = (v * sw + u) * 3; r += px[j] / 255; g += px[j + 1] / 255; b += px[j + 2] / 255; n++; }
    if (!n) continue; r /= n; g /= n; b /= n;
    const d = Math.hypot(r - bg[0], g - bg[1], b - bg[2]), i = y * RW + x, a = clamp(d / 0.22, 0, 1) * clamp(0.99 - Math.max(0, T[i] - 0.66) * 1.3, 0.7, 0.99); if (a < 0.02) continue;
    Rb[i] = lerp(Rb[i], r, a); Gb[i] = lerp(Gb[i], g, a); Bb[i] = lerp(Bb[i], b, a);
  }
}

// ---------------------------------------------------------------- output with paper relief, as a plain PPM
const buf = Buffer.alloc(N * 3);
for (let y = 0, i = 0; y < RH; y++) for (let x = 0; x < RW; x++, i++) {
  const k = (1 + 0.10 * (T[Math.max(0, i - RW - 1)] - T[Math.min(N - 1, i + RW + 1)]) + 0.025 * (T[i] - 0.5)) * (1 + (vn(x * 0.9, y * 0.9, 401) - 0.5) * 0.02);
  [Rb, Gb, Bb].forEach((B, c) => { buf[i * 3 + c] = Math.round(clamp(B[i] * k, 0, 1) * 255); });
}
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6\n${RW} ${RH}\n255\n`), buf]));
console.log('wrote', Object.keys(D).map((t) => `${t} ${pb(t).toFixed(2)}x area ${(D[t][0] / 1e6 * pb(t)).toFixed(1)}tn`).join(', '));
