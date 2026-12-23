'use strict';
// Cover of the ASML report "Stray Light", drawn in code from cover.json.
// One beam of light is one share price. Its four stripes are the parts of that price in euros, to scale:
// net cash, cash flows 2027 to 2035, cash flows after 2035, and the part our base case cannot account for.
// A layered mirror turns the beam onto a wafer. The first three stripes land. The last one passes the edge.
process.env.ART_W = process.env.ART_W || '1024'; process.env.ART_H = process.env.ART_H || '1448';
const fs = require('fs'), E = require('../outlook-2027/engine');
const { W: RW, H: RH, N, R, rnd, clamp, lerp, hex, mix, vn, Rb, Gb, Bb, PR, PG, PB } = E;
const K = RW / 1024, D = JSON.parse(fs.readFileSync(`${__dirname}/cover.json`));
E.seedRng(1223); E.makePaper('#efe6f2');
const { PASTEL } = E.tools(), T = E.T;
const C = { night: hex('#4b2f86'), night2: hex('#38216b'), night3: hex('#6a4bb0'), cream: hex('#fff4d2'), sun: hex('#f7c93c'), orange: hex('#ef8f2a'), red: hex('#e0432f'),
  wafer: hex('#15636b'), wafer2: hex('#0f454d'), rim: hex('#a9d3cd'), line: hex('#0c3a42'), m1: hex('#cfe0f2'), m2: hex('#5f8fc4'), m3: hex('#24477a'), ink: hex('#1b1330'), stage: hex('#221540') };
const shapes = [];
const poly = (pts, c, o = {}) => shapes.push({ t: 'poly', pts, col: c, ...o });
const line = (pts, w, c) => shapes.push({ t: 'line', pts, w, col: c });
const unit = ([x, y]) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
const add = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t];

// ---------------------------------------------------------------- the beam
const FULL = 262, u = FULL / D.price;                                  // width of the whole beam, units per euro
const P0 = [1120, 566], P1 = [176, 812], P2 = [676, 1226];             // enters right, meets the mirror, aims at the wafer
const d1 = unit([P1[0] - P0[0], P1[1] - P0[1]]), d2 = unit([P2[0] - P1[0], P2[1] - P1[1]]);
const nrm = unit([d2[0] - d1[0], d2[1] - d1[1]]), m = [-nrm[1], nrm[0]], perp = [d1[1], -d1[0]];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
function ray(s) {                                                      // the edge that runs s away from the centre line
  const a = add(P1, perp, s), t = cross([P1[0] - a[0], P1[1] - a[1]], m) / cross(d1, m), hit = add(a, d1, t);
  return { in: add(hit, d1, -1300), hit, out: (y) => add(hit, d2, (y - hit[1]) / d2[1]) };
}
// order across the beam so that the stray stripe is the outer one after the bounce
const parts = [['stray', D.stray, C.red], ['later', D.later, C.orange], ['explicit', D.explicit, C.sun], ['cash', D.cash, C.cream]];
let s = -FULL / 2; const edges = parts.map(([k, v, c]) => { const e = { k, c, a: ray(s), b: ray(s + v * u) }; s += v * u; return e; });
const flip = edges[0].a.out(1226)[0] < edges[3].a.out(1226)[0];
if (flip) throw new Error('the stray stripe must be the outer one on the right');

// ---------------------------------------------------------------- the wafer, placed so its edge meets the stray stripe
const RX = 440, RY = 132, CY = 1226, edgeX = edges[0].b.out(CY)[0], CX = edgeX - RX;
const oval = (rx, ry, cy = CY, n = 80) => Array.from({ length: n }, (_, i) => [CX + Math.cos(i * 2 * Math.PI / n) * rx, cy + Math.sin(i * 2 * Math.PI / n) * ry]);
const stripe = (e, y1, inp = true) => [e.a.in, e.a.hit, e.a.out(y1), e.b.out(y1), e.b.hit, e.b.in];
for (const e of edges) poly([e.a.in, e.a.hit, e.b.hit, e.b.in], e.c, { raw: 1 });          // on the way in
poly([edges[0].a.hit, edges[0].a.out(1500), edges[0].b.out(1500), edges[0].b.hit], C.red, { raw: 1 });   // passes the wafer and leaves the page
{ // the table under the wafer
  const q = oval(RX * 0.62, RY * 0.62, CY + 104); poly([[CX - RX * 0.62, CY + 40], [CX + RX * 0.62, CY + 40], ...q.filter((p) => p[1] >= CY + 104)], C.stage, { raw: 1 });
}
poly(oval(RX, RY, CY + 20), C.wafer2); poly(oval(RX, RY), C.rim); poly(oval(RX - 13, RY - 5), C.wafer);
{ // chips: a grid seen at the same angle. A chip takes the colour of the light that reaches it
  const NX = 13, NY = 9, sx = 2 * (RX - 26) / NX, sy = 2 * (RY - 9) / NY;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = CX - (RX - 26) + i * sx, y = CY - (RY - 9) + j * sy, g = 0.09;
    const q = [[x + sx * g, y + sy * g], [x + sx * (1 - g), y + sy * g], [x + sx * (1 - g), y + sy * (1 - g)], [x + sx * g, y + sy * (1 - g)]];
    if (q.some(([a, b]) => ((a - CX) / (RX - 20)) ** 2 + ((b - CY) / (RY - 8)) ** 2 > 1)) continue;
    const mx = x + sx / 2, my = y + sy / 2, e = edges.slice(1).find((z) => mx <= z.a.out(CY)[0] && mx > z.b.out(CY)[0]);
    const lit = e && my >= CY - 2;
    poly(q, lit ? (e.k === 'cash' ? C.sun : e.c) : mix(C.wafer, C.rim, 0.22 + 0.10 * rnd()), { raw: 1 });
  }
}
for (const e of edges.slice(1).reverse()) {                            // the light that lands ends on the wafer in a shallow curve
  const x0 = e.b.out(CY)[0], x1 = e.a.out(CY)[0], arc = [];
  for (let i = 0; i <= 12; i++) { const x = lerp(x1, x0, i / 12), mid = (edges[1].a.out(CY)[0] + edges[3].b.out(CY)[0]) / 2, h = (edges[1].a.out(CY)[0] - edges[3].b.out(CY)[0]) / 2; const yy = CY - 26 + 22 * Math.sqrt(Math.max(0, 1 - ((x - mid) / h) ** 2)); arc.push([x + (yy - CY) * d2[0] / d2[1], yy]); }
  poly([e.a.hit, ...arc, e.b.hit], e.c, { raw: 1 });
}
// ---------------------------------------------------------------- the mirror: a block of thin layers, broken off by the page edge
{
  const L = 205, back = [-nrm[0], -nrm[1]], cols = [C.m1, C.m2, C.m1, C.m2, C.m1, C.m2, C.m3], th = [16, 13, 14, 13, 14, 13, 120]; let t = 0;
  for (let i = 0; i < cols.length; i++) { const a = add(P1, back, t), b = add(P1, back, t + th[i]); poly([add(a, m, -L), add(a, m, L), add(b, m, L), add(b, m, -L)], cols[i], { raw: i < 6 ? 1 : 0 }); t += th[i]; }
}
module.exports = { D, u, d1, d2, edges, CX, CY, RX, RY };

// ---------------------------------------------------------------- colouring in, as in the other crayon covers
const so = (o) => ({ ...o, w: o.w * K, wob: o.wob * K, trem: o.trem * K, sfreq: o.sfreq / K, pfreq: o.pfreq * K });
function wobble(pts, amp) {
  const out = [], seed = (rnd() * 999) | 0;
  pts.forEach(([x0, y0], a) => { const [x1, y1] = pts[(a + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7));
    for (let k = 0; k < n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n); out.push([x + amp * (vn(x * 0.04, y * 0.04, seed) - 0.5) * 2, y + amp * (vn(x * 0.04 + 9, y * 0.04, seed) - 0.5) * 2]); } });
  return out;
}
function rasterPoly(pts, buf, val) {
  const P = pts.map(([x, y]) => [x * K, y * K]), X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  for (let py = Math.max(0, Math.ceil(y0)); py <= Math.min(RH - 1, Math.floor(y1)); py++) {
    const yy = py + 0.5, xs = [];
    for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xa, ya] = P[a], [xb, yb] = P[b]; if ((ya > yy) !== (yb > yy)) xs.push(xa + (yy - ya) * (xb - xa) / (yb - ya)); }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let px = Math.max(0, Math.ceil(xs[k])); px <= Math.min(RW - 1, Math.floor(xs[k + 1])); px++) buf[py * RW + px] = val;
  }
  return [Math.max(0, x0 | 0), Math.max(0, y0 | 0), Math.min(RW - 1, Math.ceil(x1)), Math.min(RH - 1, Math.ceil(y1))];
}
const M = new Float32Array(N);
function colourIn([x0, y0, x1, y1], c, layers, ang) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) / 2 + 12, base = ang + R(-0.12, 0.12);
  for (const [dA, sp, w, p, op] of layers) { const dx = Math.cos(base + dA), dy = Math.sin(base + dA);
    for (let t = -L; t <= L; t += sp * K * R(0.8, 1.2)) { const ox = cx - dy * t, oy = cy + dx * t, b = R(-3, 3) * K;
      E.stroke([[ox - dx * L, oy - dy * L], [ox - dy * b, oy + dx * b], [ox + dx * L, oy + dy * L]], { ...so({ ...PASTEL, w: w * R(0.85, 1.15), wob: 1.6, trem: 0.5 }), p: Math.min(1, p * R(0.88, 1.08)), col: c, opac: op, streak: 0.5, jit: 0.02, tin: 0.03, tout: 0.03, mask: M }); } }
}
for (const [B, c] of [[Rb, 0], [Gb, 1], [Bb, 2]]) for (let i = 0; i < N; i++) B[i] = hex('#6d50b4')[c] * (0.9 + 0.2 * T[i]);   // violet ground, so the title stays calm
{ // the dark room: broad crayon rings that spread from where the light meets the mirror
  const O = new Uint8Array(N); for (const q of shapes) if (q.t === 'poly') rasterPoly(q.pts, O, 1);
  for (let i = 0; i < N; i++) M[i] = O[i] ? 0 : 1;
  const ring = (step, w, col, op, from) => { for (let r = from; r < 1500; r += step) { const n = Math.max(3, Math.round(r / 110)), a0 = rnd() * 6.28;
    for (let k = 0; k < n * 2; k++) { const a = a0 + k * Math.PI / n + R(-0.1, 0.1), len = Math.PI / n * R(0.9, 1.35), pts = []; const rr = r + R(-step, step) * 0.5;
      for (let i = 0; i <= 10; i++) { const q = a + len * i / 10, x = P1[0] + Math.cos(q) * rr * (1 + 0.03 * (vn(q * 2, r / 90, 31) - 0.5)), y = P1[1] + Math.sin(q) * rr; pts.push([x * K, y * K]); }
      if (pts.every(([x, y]) => x < -40 || x > RW + 40 || y < -40 || y > RH + 40)) continue;
      E.stroke(pts, { ...so({ ...PASTEL, w: w * R(0.8, 1.2), wob: 1.4, trem: 0.5 }), p: R(0.88, 1), col: typeof col === 'function' ? col(r) : col, opac: op, streak: 0.45, jit: 0.02, tin: 0.05, tout: 0.07, mask: M }); } } };
  ring(5, 9.5, (r) => mix(C.night, C.night2, clamp(r / 1000, 0, 1)), 0.95, 4);
  ring(8, 8, (r) => mix(C.night3, C.night, clamp(r / 620, 0, 1)), 0.72, 6);
  ring(5.5, 9, (r) => mix(C.night, C.night2, clamp(r / 900, 0, 1)), 0.6, 4);
  M.fill(0);
}
const beamAng = Math.atan2(d1[1], d1[0]);
for (const q of shapes) {
  const xs = q.pts.map((p) => p[0]), ys = q.pts.map((p) => p[1]), size = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const bb = rasterPoly(size > 14 && !q.raw ? wobble(q.pts, Math.min(2.6, 0.05 * size)) : q.pts, M, 1);
  for (let y = bb[1]; y <= bb[3]; y++) for (let x = bb[0], i = y * RW + x; x <= bb[2]; x++, i++) if (M[i]) { Rb[i] = PR[i]; Gb[i] = PG[i]; Bb[i] = PB[i]; }
  colourIn(bb, q.col, [[0, 2.8, 7, 0.97, 0.9], [1.05, 4.0, 6, 0.85, 0.75]], -0.62);
  for (let y = bb[1]; y <= bb[3]; y++) M.fill(0, y * RW + bb[0], y * RW + bb[2] + 1);
}
const buf = Buffer.alloc(N * 3);
for (let y = 0, i = 0; y < RH; y++) for (let x = 0; x < RW; x++, i++) {
  const k = (1 + 0.10 * (T[Math.max(0, i - RW - 1)] - T[Math.min(N - 1, i + RW + 1)]) + 0.025 * (T[i] - 0.5)) * (1 + (vn(x * 0.9, y * 0.9, 401) - 0.5) * 0.02);
  [Rb, Gb, Bb].forEach((B, c) => { buf[i * 3 + c] = Math.round(clamp(B[i] * k, 0, 1) * 255); });
}
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6\n${RW} ${RH}\n255\n`), buf]));
console.log('stripes', parts.map(([k, v]) => `${k} ${v.toFixed(0)} = ${(v * u).toFixed(1)} wide`).join(', '), 'wafer edge', edgeX.toFixed(0), 'angles', beamAng, Math.atan2(d2[1], d2[0]));
console.log(JSON.stringify(edges.map((e) => [e.k, e.a.hit, e.b.hit, e.a.out(CY), e.b.out(CY)].map((z) => Array.isArray(z) ? z.map(Math.round) : z))));
