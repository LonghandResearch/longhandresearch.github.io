'use strict';
// Cover of the four-bank report, in the crayon manner of the Outlook 2027 cover. Drawn in code from data.
// Four vaults on one scale. Width is September 2026 parent equity, height is the 22 December close over September book
// value per share, so the area of each vault is its market value (shares out excluding treasury stock).
// The cream line is one times book. Below it sit the bank's own sign and the vault door, above it one row of deposit boxes per 0.125 times book.
process.env.ART_W = '2048'; process.env.ART_H = '3072';
const E = require('./outlook-2027/engine');
const { W: RW, H: RH, N, R, rnd, clamp, lerp, hex, mix, vn, Rb, Gb, Bb, PR, PG, PB } = E;
const fs = require('fs');
const K = RW / 1024;
E.seedRng(1222); E.makePaper('#f3efe6');
const { PASTEL } = E.tools(), T = E.T;
const C = { ground: hex('#1c1d22'), cream: hex('#f4ecda'), red: hex('#b8402c'), red2: hex('#7d2c21'), ochre: hex('#d9a03c'), ochre2: hex('#93702e'), blue: hex('#6f9dd2'), slate: hex('#8d939e'), slate2: hex('#4c5563'), grey: hex('#41454e'), grey2: hex('#5d626d'), ink: hex('#1f2126') };

// ---------------------------------------------------------------- data (Rp mn, shares, Rp)
const D = { BBCA: [283419338, 122841751300, 5975], BBRI: [338859579, 150674134804, 2970], BMRI: [294041482, 93333333332, 3960], BBNI: [169872929, 37283112916, 3300] };
const pb = (t) => D[t][2] / (D[t][0] * 1e6 / D[t][1]);
// ---------------------------------------------------------------- shapes
const shapes = [];
const poly = (pts, c) => shapes.push({ t: 'poly', pts, col: c });
const line = (pts, w, c) => shapes.push({ t: 'line', pts, w, col: c });
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const fr = (x, y, w, h, c) => poly(rect(x, y, w, h), c);
const fc = (cx, cy, r, c) => poly(Array.from({ length: 36 }, (_, i) => [cx + Math.cos(i * Math.PI / 18) * r, cy + Math.sin(i * Math.PI / 18) * r]), c);
function figure(x, feet, h, body, head = C.cream) {
  fc(x, feet - h * 0.9, h * 0.11, head);
  poly([[x - h * 0.16, feet - h * 0.77], [x + h * 0.16, feet - h * 0.77], [x + h * 0.12, feet - h * 0.38], [x - h * 0.12, feet - h * 0.38]], body);
  poly([[x - h * 0.11, feet - h * 0.4], [x - h * 0.01, feet - h * 0.4], [x - h * 0.03, feet], [x - h * 0.12, feet]], body);
  poly([[x + h * 0.01, feet - h * 0.4], [x + h * 0.11, feet - h * 0.4], [x + h * 0.12, feet], [x + h * 0.03, feet]], body);
}


const FLOOR = 1352, BLOCK = 618, U = 306, WU = 0.715, GAP = 30, X0 = 86;   // units per 1x book, units per Rp tn of equity
const TONE = { BBCA: [C.blue, hex('#3a5f8f')], BBRI: [C.slate, C.slate2], BMRI: [C.ochre, C.ochre2], BBNI: [C.red, C.red2] };
fr(-20, FLOOR, 1064, 26, C.grey2);                          // the shelf, out of the block on both sides
const SIGN = { BBCA: [180, 78], BBRI: [96, 96], BMRI: [188, 74], BBNI: [136, 58] };   // the logos the owner supplied, as enamel signs
const box = {}; let x = X0;
for (const t of ['BBCA', 'BBRI', 'BMRI', 'BBNI']) {
  const w = D[t][0] / 1e6 * WU, h = pb(t) * U, y = FLOOR - h, [c, d] = TONE[t]; box[t] = { x, y, w, h };
  fr(x, y, w, h, c);
  const dh = Math.min(h, U), sg = SIGN[t], r = Math.min(w * 0.36, (dh - sg[1] - 46) / 2), cy = FLOOR - 16 - r;   // the door, inside the book
  sg[2] = x + (w - sg[0]) / 2; sg[3] = FLOOR - dh + 16;
  fc(x + w / 2, cy, r, d); fc(x + w / 2, cy, r * 0.8, mix(c, C.cream, 0.28));
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2; fc(x + w / 2 + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, 4.2, C.cream); }
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + 0.3; line([[x + w / 2 - Math.cos(a) * r * 0.5, cy - Math.sin(a) * r * 0.5], [x + w / 2 + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5]], 6, C.ink); }
  fc(x + w / 2, cy, r * 0.17, C.ochre === c ? C.red : C.ochre);
  for (const yy of [cy - r * 0.62, cy + r * 0.62]) fr(x + 6, yy - 13, 13, 26, d);
  // deposit boxes, one row for each eighth of book value paid above the line
  const row = U / 8, cols = Math.round(w / 34), cw = (w - 12) / cols;
  for (let yy = FLOOR - U - row; yy > y - row + 1; yy -= row) {
    const top = Math.max(yy, y + 5), hh = yy + row - 5 - top; if (hh < 9) continue;
    for (let k = 0; k < cols; k++) { fr(x + 6 + k * cw + 2.5, top, cw - 5, hh, d); if (hh > 22) fc(x + 6 + k * cw + cw / 2, top + hh / 2, 3.4, C.cream); }
  }
  for (const xx of [x + 14, x + w - 34]) fr(xx, FLOOR - 7, 20, 7, C.ink);
  x += w + GAP;
}
const LINE = FLOOR - U;
for (let xx = 60; xx < 966; xx += 27) { const on = Object.values(box).some((b) => xx + 8 > b.x && xx + 8 < b.x + b.w && b.y < LINE); fr(xx, LINE - 3, 16, 6, on ? C.ink : C.cream); }        // one times book
for (let xx = box.BBCA.x + box.BBCA.w + 14; xx < 966; xx += 27) fr(xx, LINE - U - 2, 14, 4, C.cream);   // two times book
{ // BNI stops short of the line. The missing part is only an outline.
  const b = box.BBNI, g = (p, q) => line([p, q], 3.6, C.cream);
  for (let yy = LINE + 6; yy < b.y - 8; yy += 15) { g([b.x + 2, yy], [b.x + 2, yy + 8]); g([b.x + b.w - 2, yy], [b.x + b.w - 2, yy + 8]); }
}
// people: one reading the top of BCA, one on Mandiri, one on BNI reaching for the line
const a = box.BBCA, lx = a.x + a.w + 13;
{ // a crane sets one more row of boxes above Mandiri, the bank with the most room between what it earns and what its price needs
  const mx = box.BMRI.x + box.BMRI.w + GAP / 2, jy = 700, top = 654, L = 520, Rr = 926, cx = box.BMRI.x + box.BMRI.w / 2, yb = box.BMRI.y;
  for (const s of [-5, 5]) line([[mx + s, FLOOR], [mx + s, top + 20]], 3.2, C.ochre);
  for (let yy = FLOOR - 8, k = 0; yy > jy + 14; yy -= 16, k++) line([[mx - 5, yy], [mx + 5, yy - 16]].map(([a1, b1], q) => [k % 2 ? 2 * mx - a1 : a1, b1]), 2.6, C.ochre);
  line([[L, jy], [Rr, jy]], 4.5, C.ochre); line([[L + 6, jy - 15], [mx, jy - 17]], 3.4, C.ochre);
  for (let xx = L + 6, k = 0; xx < mx - 18; xx += 17, k++) line(k % 2 ? [[xx, jy - 15], [xx + 17, jy]] : [[xx, jy], [xx + 17, jy - 15]], 2.6, C.ochre);
  line([[mx, top], [L + 60, jy - 15]], 2.8, C.cream); line([[mx, top], [Rr - 14, jy]], 2.8, C.cream); poly([[mx - 8, top + 24], [mx, top - 6], [mx + 8, top + 24]], C.ochre);
  fr(Rr - 36, jy + 4, 32, 32, C.red); fr(mx + 12, jy + 5, 26, 30, C.cream); fr(mx + 18, jy + 10, 14, 12, C.blue);
  const by = yb - 150, bw = 136; fr(cx - 9, jy - 4, 18, 11, C.red); line([[cx, jy + 6], [cx, by - 42]], 3, C.cream); line([[cx, by - 42], [cx - bw / 2 + 6, by]], 2.8, C.cream); line([[cx, by - 42], [cx + bw / 2 - 6, by]], 2.8, C.cream);
  fr(cx - bw / 2, by, bw, 38, C.ochre); for (let k = 0; k < 4; k++) { fr(cx - bw / 2 + 5 + k * 32, by + 5, 28, 28, C.ochre2); fc(cx - bw / 2 + 19 + k * 32, by + 19, 3.4, C.cream); }
  for (const [fx, col] of [[cx - 52, C.red], [cx + 54, C.blue]]) { figure(fx, yb, 70, col); const s = fx < cx ? 1 : -1; line([[fx + s * 9, yb - 50], [fx + s * 22, yb - 80]], 6, col); line([[fx - s * 9, yb - 50], [fx - s * 6, yb - 84]], 6, col); }
}
figure(box.BBRI.x + 190, box.BBRI.y, 70, C.blue);
figure(box.BBNI.x + 44, box.BBNI.y, 66, C.ochre);
line([[box.BBNI.x + 52, box.BBNI.y - 48], [box.BBNI.x + 66, box.BBNI.y - 80]], 6, C.ochre);
{ // the ladder that BCA needs
  const p = [box.BBRI.x + 92, box.BBRI.y], q = [lx - 10, a.y - 20], n = 18, wx = 15;
  line([[p[0] - wx, p[1]], [q[0] - wx + 8, q[1]]], 5, C.ochre); line([[p[0] + wx, p[1]], [q[0] + wx + 2, q[1]]], 5, C.ochre);
  for (let k = 1; k < n; k++) { const s = k / n, xx = lerp(p[0], q[0], s) + 2, yy = lerp(p[1], q[1], s); line([[xx - wx, yy], [xx + wx, yy]], 3.6, C.ochre); }
  { const s = 0.55, fx = lerp(p[0], q[0], s) + 6, fy = lerp(p[1], q[1], s); figure(fx, fy, 74, C.red); line([[fx - 8, fy - 52], [fx - 24, fy - 74]], 6, C.red); line([[fx + 8, fy - 52], [fx + 6, fy - 82]], 6, C.red); }
}
figure(a.x + 70, a.y, 66, C.red, C.ink);
line([[a.x + 80, a.y - 46], [a.x + 108, a.y - 58]], 6, C.red); line([[a.x + 108, a.y], [a.x + 108, a.y - 92]], 4, C.ink); poly([[a.x + 110, a.y - 92], [a.x + 150, a.y - 79], [a.x + 110, a.y - 66]], C.ochre);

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
  const bb = rasterPoly(size > 14 ? wobble(s.pts, Math.min(3.2, 0.05 * size)) : s.pts, M, 1);
  for (let y = bb[1]; y <= bb[3]; y++) for (let x = bb[0], i = y * RW + x; x <= bb[2]; x++, i++) if (M[i]) { Rb[i] = PR[i]; Gb[i] = PG[i]; Bb[i] = PB[i]; }
  colourIn(bb, s.col, [[0, 3.0, 7, 0.95, 0.85], [1.05, 4.2, 6, 0.8, 0.7]]);
  clearBox(bb);
}

// ---------------------------------------------------------------- the four signs: logo shapes and colours kept, only the paper tooth shows through
for (const t in SIGN) {
  const [w, h, sx, sy] = SIGN[t], raw = fs.readFileSync(require('path').join(__dirname, 'banks-2026-12-22', `sign_${t}.ppm`)), sw = w * 2, sh = h * 2, px = raw.subarray(raw.length - sw * sh * 3), b = 3;
  const m = rasterPoly(wobble(rect(sx - b, sy - b, w + 2 * b, h + 2 * b), 1.3), M, 1);
  for (let y = m[1]; y <= m[3]; y++) for (let x = m[0], i = y * RW + x; x <= m[2]; x++, i++) if (M[i]) {
    const u = Math.round(x - sx * K), v = Math.round(y - sy * K), inn = u >= 0 && v >= 0 && u < sw && v < sh, j = (v * sw + u) * 3;
    const q = inn ? [px[j] / 255, px[j + 1] / 255, px[j + 2] / 255] : C.ink, a = clamp(0.985 - Math.max(0, T[i] - 0.62) * 1.5, 0.62, 0.985);
    Rb[i] = lerp(PR[i], q[0], a); Gb[i] = lerp(PG[i], q[1], a); Bb[i] = lerp(PB[i], q[2], a);
  }
  clearBox(m);
}

// ---------------------------------------------------------------- output with paper relief, as a plain PPM
const buf = Buffer.alloc(N * 3);
for (let y = 0, i = 0; y < RH; y++) for (let x = 0; x < RW; x++, i++) {
  const k = (1 + 0.10 * (T[Math.max(0, i - RW - 1)] - T[Math.min(N - 1, i + RW + 1)]) + 0.025 * (T[i] - 0.5)) * (1 + (vn(x * 0.9, y * 0.9, 401) - 0.5) * 0.02);
  [Rb, Gb, Bb].forEach((B, c) => { buf[i * 3 + c] = Math.round(clamp(B[i] * k, 0, 1) * 255); });
}
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6\n${RW} ${RH}\n255\n`), buf]));
console.log('wrote', Object.keys(D).map((t) => `${t} ${pb(t).toFixed(2)}x area ${(D[t][0] / 1e6 * pb(t)).toFixed(1)}tn`).join(', '));
