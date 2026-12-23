'use strict';
// Cover of "The AI Race", drawn in code from data. A red running track climbs on piers. Five road rollers lay it far ahead of the runners.
// Roller size: capex of Amazon, Alphabet, Microsoft, Meta and Oracle in the third quarter of 2026. Solid part of each pier: the share of that
// capex their operating cash flow would pay for. Thin poles: the rest. Runners: the top 15 of the Arena text board, spaced by score.
// Usage: node scripts/covers/crayon-2026-12-23-track.js out.ppm
process.env.ART_W = '2048'; process.env.ART_H = '3072';
const E = require('./outlook-2027/engine');
const { W: RW, H: RH, N, R, rnd, clamp, lerp, hex, mix, vn, Rb, Gb, Bb, PR, PG, PB } = E;
const fs = require('fs'), path = require('path');
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, '../../updates/ai-race-2026-12-22.json'), 'utf8'));
const K = RW / 1024;
E.seedRng(2312); E.makePaper('#f6efdf');
const { PASTEL } = E.tools(), T = E.T;
const C = { ink: hex('#1b1d24'), red: hex('#c23d28'), red2: hex('#8d2a1b'), chalk: hex('#fff6e4'), sky: hex('#a9d3dc'), sky2: hex('#d9ebe4'), sun: hex('#f4b83a'), sun2: hex('#d98a1f'), navy: hex('#1c3f66'), navy2: hex('#12283f'), blue: hex('#2f6fb8'), pole: hex('#6d5a48'), glass: hex('#e9f4f2'), grey: hex('#8f9698'), k1: hex('#2a63b0'), k2: hex('#e08a2c'), k3: hex('#7a4fa0'), k4: hex('#1f8a55'), skin: [hex('#7c4a2d'), hex('#c98d62'), hex('#a2673f'), hex('#e2b08a')] };
const shapes = [];
const poly = (pts, c, o = {}) => shapes.push({ t: 'poly', pts, col: c, ...o });
const line = (pts, w, c) => shapes.push({ t: 'line', pts, w, col: c });
const disc = (cx, cy, r, c, q = 1) => poly(Array.from({ length: 28 }, (_, i) => [cx + Math.cos(i * Math.PI / 14) * r, cy + Math.sin(i * Math.PI / 14) * r * q]), c);
const limb = (pts, w, c) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts.slice(i, i + 2), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; poly([[a[0] + nx, a[1] + ny], [b[0] + nx * 0.8, b[1] + ny * 0.8], [b[0] - nx * 0.8, b[1] - ny * 0.8], [a[0] - nx, a[1] - ny]], c, { raw: 1 }); disc(b[0], b[1], w * 0.42, c); } };
// ---------------------------------------------------------------- the track: a rising curve, and the ground
const top = (x) => 1262 - 500 * Math.pow(clamp((x + 30) / 1000, 0, 1.1), 1.42), GROUND = 1440, THICK = 60, slope = (x) => Math.atan2(top(x + 4) - top(x - 4), 8);
const last = DATA.cash[DATA.cash.length - 1], paid = last.ocfTotal / last.capexTotal;
poly([[-20, GROUND], [1044, GROUND - 14], [1044, 1560], [-20, 1560]], C.navy, { under: C.navy });
for (const x of [70, 252, 434, 616, 798, 975]) {                       // piers: solid to the paid share, thin poles above
  const yT = top(x) + THICK - 4, yB = GROUND + 8, yS = yB - (yB - yT) * paid, w = 33;
  for (const o of [-23, 0, 23]) line([[x + o, yT], [x + o * 0.96, yS + 4]], 5, C.ink);
  line([[x - 23, yT + 4], [x + 23, yS - 2]], 3.4, C.ink);
  poly([[x - w, yS], [x + w, yS], [x + w + 6, yB], [x - w - 6, yB]], C.blue, { under: C.navy });
  for (let y = yS + 40; y < yB - 8; y += 40) line([[x - w - 1, y], [x + w + 1, y + 1]], 3, C.navy2);
}
const END = 1008, up = [], dn = [];
for (let x = -24; x <= END; x += 16) { up.push([x, top(x)]); dn.push([x, top(x) + THICK]); }
poly([...up, ...dn.slice().reverse()], C.red, { under: C.red });
poly([...dn, ...dn.slice().reverse().map(([x, y]) => [x, y + 13])], C.red2, { raw: 1 });
for (const k of [0.36, 0.7]) line(up.map(([x, y]) => [x, y + THICK * k]), 4, C.chalk);
// ---------------------------------------------------------------- five rollers, largest nearest the end of the track
const cap = Object.entries(last.capex).sort((a, b) => a[1] - b[1]);     // Oracle first, Amazon last
let rx = 366;
for (const [, v] of cap) {
  const s = 90 * Math.sqrt(v / 77.26), x = rx + s * 0.95, a = slope(x), y = top(x) + 5; rx = x + s * 0.95 + 1;
  const p = (u, w) => [x + (u * Math.cos(a) - w * Math.sin(a)) * s, y + (u * Math.sin(a) + w * Math.cos(a)) * s];
  const drum = p(0.46, -0.5), wheel = p(-0.56, -0.38);
  poly([p(-0.92, -0.5), p(0.02, -0.5), p(0.02, -1.04), p(-0.92, -1.1)], C.sun, { raw: 1 });                       // engine and seat
  poly([p(-0.92, -0.5), p(0.02, -0.5), p(0.02, -0.64), p(-0.92, -0.64)], C.sun2, { raw: 1 });
  poly([p(-0.5, -1.06), p(0.0, -1.04), p(0.0, -1.62), p(-0.5, -1.64)], C.glass, { raw: 1 });
  for (const u of [-0.5, 0.0]) line([p(u, -1.04), p(u, -1.66)], s * 0.075, C.ink);
  poly([p(-0.72, -1.62), p(0.2, -1.6), p(0.2, -1.76), p(-0.72, -1.78)], C.sun, { raw: 1 });                       // roof
  line([p(-0.78, -1.08), p(-0.78, -1.42)], s * 0.09, C.ink);
  disc(wheel[0], wheel[1], s * 0.38, C.ink); disc(wheel[0], wheel[1], s * 0.2, C.sun);
  disc(drum[0], drum[1], s * 0.5, C.ink); disc(drum[0], drum[1], s * 0.44, C.grey); disc(drum[0] - s * 0.1, drum[1] - s * 0.12, s * 0.2, hex('#c9ced0'));   // the steel drum
  poly([p(-0.02, -0.92), p(0.5, -0.62), p(0.54, -0.44), p(0.4, -0.42), p(-0.02, -0.74)], C.sun, { raw: 1 }); disc(drum[0], drum[1], s * 0.1, C.ink);         // the yoke that holds it
}
// ---------------------------------------------------------------- the runners, slowest drawn first
const A = DATA.arena.slice().reverse(), px = (v, i) => 22 + (v - 1496) / 56 * 300 + (i % 4 - 1.5) * 15;
A.forEach((m, i) => {
  const lead = i === A.length - 1, x = lead ? 312 : px(m[2], i), s = lead ? 78 : 60, y = top(x) + (lead ? 26 : [8, 22, 36, 50][i % 4]), a = slope(x) * 0.7, col = C[m[3]], sk = C.skin[i % 4], dk = mix(sk, C.ink, 0.28);
  const p = (u, w) => [x + (u * Math.cos(a) - w * Math.sin(a)) * s, y + (u * Math.sin(a) + w * Math.cos(a)) * s], g = s * 0.17, A2 = i % 2 === 0;
  limb([p(0.2, -1.56), p(0.42, -1.26), p(0.7, -1.44)], g * 0.8, dk);                                              // far arm, forward
  if (A2) { limb([p(0, -0.94), p(-0.14, -0.5), p(-0.52, -0.12)], g, dk); limb([p(-0.52, -0.1), p(-0.44, -0.02)], g * 1.1, C.ink); limb([p(0.02, -0.94), p(0.44, -0.84), p(0.36, -0.36)], g * 1.05, sk); limb([p(0.36, -0.34), p(0.5, -0.3)], g * 1.1, C.ink); }
  else { limb([p(0, -0.94), p(-0.26, -0.56), p(-0.66, -0.7)], g, dk); limb([p(-0.66, -0.7), p(-0.74, -0.58)], g * 1.1, C.ink); limb([p(0.02, -0.94), p(0.24, -0.5), p(0.1, -0.08)], g * 1.05, sk); limb([p(0.1, -0.05), p(0.26, -0.02)], g * 1.1, C.ink); }
  poly([p(-0.15, -0.86), p(0.19, -0.84), p(0.38, -1.56), p(0.3, -1.68), p(0.08, -1.66), p(-0.02, -1.54)], col, { raw: 1 });
  poly([p(-0.17, -0.76), p(0.24, -0.72), p(0.22, -1.0), p(-0.14, -1.02)], C.ink, { raw: 1 });
  poly([p(0.08, -1.4), p(0.28, -1.38), p(0.24, -1.16), p(0.05, -1.18)], C.chalk, { raw: 1 });                      // the bib
  limb([p(0.12, -1.56), p(-0.16, -1.24), p(0.1, -1.04)], g * 0.85, sk);                                            // near arm, back
  const h = p(0.34, -1.9); disc(h[0], h[1], s * 0.2, sk); poly([p(0.13, -1.86), p(0.15, -2.06), p(0.34, -2.15), p(0.54, -2.04), p(0.36, -1.99), p(0.24, -1.8)], C.ink, { raw: 1 });
});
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
{ // the sky: level crayon strokes, darker toward the top edge of the track
  const O = new Uint8Array(N);
  for (const s of shapes) if (s.t === 'poly') rasterPoly(s.pts, O, 1);
  M.fill(1); for (let i = 0; i < N; i++) if (O[i]) M[i] = 0;
  const ang = (x, y) => -0.24 + 0.5 * (vn(x / 360, y / 300, 71) - 0.5);
  const lay = (step, w, col, op, len, from = -30) => { for (let y = from; y < 1470; y += step) for (let x = -60 + R(0, 60); x < 1080; x += len * R(0.55, 0.8)) {
    let qx = x + R(-12, 12), qy = y + R(-step, step); const pts = [];
    for (let s = 0; s < len; s += 9) { pts.push([qx * K, qy * K]); const a = ang(qx, qy); qx += Math.cos(a) * 9; qy += Math.sin(a) * 9; }
    E.stroke(pts, { ...so({ ...PASTEL, w: w * R(0.8, 1.2), wob: 1.2, trem: 0.5 }), p: R(0.86, 1), col: typeof col === 'function' ? col(x, y) : col, opac: op, streak: 0.5, jit: 0.02, tin: 0.05, tout: 0.08, mask: M });
  } };
  lay(5.5, 9, (x, y) => mix(C.sky2, C.sky, clamp((y - 420) / 640, 0, 1)), 0.92, 150);
  lay(10, 8, (x, y) => mix(C.sky2, C.sky, clamp((y - 560) / 640, 0, 1)), 0.6, 170);
  lay(120, 6, C.chalk, 0.55, 120, 620);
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
// ---------------------------------------------------------------- output with paper relief, as a plain PPM
const buf = Buffer.alloc(N * 3);
for (let y = 0, i = 0; y < RH; y++) for (let x = 0; x < RW; x++, i++) {
  const k = (1 + 0.10 * (T[Math.max(0, i - RW - 1)] - T[Math.min(N - 1, i + RW + 1)]) + 0.025 * (T[i] - 0.5)) * (1 + (vn(x * 0.9, y * 0.9, 401) - 0.5) * 0.02);
  [Rb, Gb, Bb].forEach((B, c) => { buf[i * 3 + c] = Math.round(clamp(B[i] * k, 0, 1) * 255); });
}
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6\n${RW} ${RH}\n255\n`), buf]));
console.log('paid share of the piers', paid.toFixed(3), cap.map((c) => c.join(' ')).join(', '));
