'use strict';
process.env.ART_W = process.env.ART_W || '2048';
process.env.ART_H = process.env.ART_H || '3072';
// Longhand Outlook 2027 cover art, crayon version. Same composition as the solid mock, drawn the way a person
// colours with wax crayon: every shape is filled with layered directional strokes from the dry-media engine,
// light shapes are left as paper and the dark ground is coloured in around them, edges are smooth hand curves.
// Page in 1024x1536 design units, rendered at ART_W x ART_H.
const E = require('./engine');
const { W: RW, H: RH, N, R, rnd, clamp, lerp, hex, mix, vn, Rb, Gb, Bb, PR, PG, PB, line2, arcPts } = E;
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('fs');
const W = 1024, K = RW / W;

E.seedRng(2027);
E.makePaper('#f3efe6');
const { PASTEL } = E.tools();
const T = E.T;

const C = {
  ground: hex('#1c1d22'), cream: hex('#f4ecda'), red: hex('#b8402c'), red2: hex('#7d2c21'), ochre: hex('#d9a03c'),
  ochre2: hex('#93702e'), blue: hex('#8fb0d4'), grey: hex('#41454e'), grey2: hex('#5d626d'), coal: hex('#5a5d64'), ink: hex('#1f2126'),
};

// ---------------------------------------------------------------- the scene is recorded first, then coloured in
const shapes = [];
const fillPoly = (pts, col) => shapes.push({ t: 'poly', pts, col });
const seg = (a, b, w, col) => shapes.push({ t: 'line', pts: [a, b], w, col });
const curve = (pts, w, col) => shapes.push({ t: 'line', pts, w, col });
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const ell = (cx, cy, rx, ry, n = 40, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const fr = (x, y, w, h, col) => fillPoly(rect(x, y, w, h), col);
const fc = (cx, cy, r, col) => fillPoly(ell(cx, cy, r, r), col);

// ---------------------------------------------------------------- figures
function figure(x, feet, h, body, head = C.cream) {
  fc(x, feet - h * 0.9, h * 0.1, head, { k: 0.97 });
  fillPoly([[x - h * 0.15, feet - h * 0.77], [x + h * 0.15, feet - h * 0.77], [x + h * 0.11, feet - h * 0.4], [x - h * 0.11, feet - h * 0.4]], body, { k: 0.95 });
  fillPoly([[x - h * 0.1, feet - h * 0.4], [x - h * 0.01, feet - h * 0.4], [x - h * 0.03, feet], [x - h * 0.11, feet]], body, { k: 0.95 });
  fillPoly([[x + h * 0.01, feet - h * 0.4], [x + h * 0.1, feet - h * 0.4], [x + h * 0.11, feet], [x + h * 0.03, feet]], body, { k: 0.95 });
}
function palm(x, base, h, frond = C.ochre, trunk = C.cream) {
  curve([[x, base], [x + 4, base - h * 0.5], [x + 10, base - h]], 6, trunk);
  const tx = x + 10, ty = base - h;
  for (const a of [-2.8, -2.25, -1.7, -1.15, -0.6, -0.15]) {
    const ex = tx + Math.cos(a) * h * 0.55, ey = ty + Math.sin(a) * h * 0.3 + h * 0.18;
    const mx = (tx + ex) / 2, my = Math.min(ty, ey) - h * 0.12, nx = -(ey - ty), ny = ex - tx, nl = Math.hypot(nx, ny) || 1, wv = h * 0.06;
    fillPoly([[tx, ty], [mx + nx / nl * wv, my + ny / nl * wv], [ex, ey], [mx - nx / nl * wv * 0.3, my - ny / nl * wv * 0.3]], frond, { k: 0.95 });
  }
}
function motorbike(x, y, body) {
  fc(x, y, 8, C.cream); fc(x + 34, y, 8, C.cream); fc(x, y, 3, C.ground); fc(x + 34, y, 3, C.ground);
  fillPoly([[x - 2, y - 6], [x + 14, y - 16], [x + 30, y - 14], [x + 38, y - 4], [x + 6, y - 2]], body, { k: 0.95 });
  figure(x + 18, y - 12, 34, body === C.red ? C.ochre : C.red);
}

// ---------------------------------------------------------------- data: our range board, straight from the frozen model file
const g = JSON.parse(fs.readFileSync(process.env.GARCH, 'utf8')).results;
const oil = JSON.parse(fs.readFileSync(process.env.OIL, 'utf8')).results.brent.current;
const rows = ['fred.SP500', 'fred.NASDAQCOM', 'fred.NASDAQ100', 'fred.DJIA', 'ihsg', 'usdidr'].map((k) => {
  const h = g[k].next12mHistVariance, L0 = h.lastLevel;
  return [h.level.p10 / L0 - 1, h.level.p50 / L0 - 1, h.level.p90 / L0 - 1];
});
const ob = oil.noChangeBand10to90_fromPastNoChangeErrors;
rows.push([ob[0] / oil.latestCompleteMonthActual - 1, 0, ob[1] / oil.latestCompleteMonthActual - 1]);

// ================================================================ tier 1: New York, oil and gold, the AI build
// skyline, muted so the exchange sits in front of it
[[56, 560, 58, C.grey], [116, 518, 50, C.red2], [168, 584, 46, C.grey2], [216, 500, 56, C.grey], [274, 548, 50, C.red2], [326, 596, 44, C.grey2], [372, 534, 58, C.grey], [432, 606, 36, C.red2]]
  .forEach(([x, top, w, c]) => {
    fr(x, top, w, 800 - top, c, { k: 0.93 });
    for (let yy = top + 12; yy < 640; yy += 15) for (let xx = x + 7; xx < x + w - 6; xx += 11) if (rnd() < 0.55) fr(xx, yy, 4, 6, mix(C.cream, c, 0.35), { k: 0.9 });
  });
// the exchange
fillPoly([[104, 652], [265, 590], [426, 652]], C.cream, { k: 0.97 });
fillPoly([[136, 644], [265, 602], [394, 644]], C.red, { k: 0.95 });
fr(98, 652, 334, 24, C.cream, { k: 0.97 }); fr(98, 662, 334, 3, C.ground, { k: 0.9 });
for (let i = 0; i < 6; i++) { const x = 122 + i * 54; fr(x - 4, 680, 32, 8, C.cream, { k: 0.97 }); fr(x, 688, 24, 92, C.cream, { k: 0.97 }); fr(x + 8, 692, 3, 84, mix(C.cream, C.ground, 0.25)); }
fr(88, 780, 354, 11, C.cream, { k: 0.95 }); fr(76, 793, 378, 11, C.cream, { k: 0.93 }); fr(64, 806, 402, 11, C.cream, { k: 0.91 });
// oil drums and gold, the commodity corner
[[474, C.red], [522, C.cream], [570, C.red]].forEach(([x, c]) => { fr(x, 700, 44, 74, c, { k: 0.96 }); fr(x, 718, 44, 3, C.ground); fr(x, 748, 44, 3, C.ground); fillPoly(ell(x + 22, 700, 22, 6), mix(c, C.cream, 0.3), { k: 0.95 }); });
fr(494, 652, 92, 44, C.ochre, { k: 0.96 }); fillPoly(ell(586, 674, 9, 22), C.ochre2, { k: 0.96 }); fr(516, 652, 3, 44, C.ground); fr(556, 652, 3, 44, C.ground);
const bar = (x, y) => { fillPoly([[x, y + 20], [x + 7, y], [x + 49, y], [x + 56, y + 20]], C.ochre, { k: 0.97 }); fillPoly([[x + 7, y], [x + 49, y], [x + 46, y + 5], [x + 10, y + 5]], mix(C.ochre, C.cream, 0.5), { k: 0.95 }); };
bar(608, 756); bar(666, 756); bar(637, 734);
// offshore rig with a flame
seg([640, 700], [632, 812], 5, C.cream); seg([712, 700], [720, 812], 5, C.cream); seg([636, 740], [716, 780], 3, C.cream); seg([716, 740], [636, 780], 3, C.cream);
fr(624, 684, 104, 20, C.ochre, { k: 0.96 });
seg([672, 684], [690, 560], 4, C.cream); seg([708, 684], [690, 560], 4, C.cream); for (let yy = 600; yy < 684; yy += 22) seg([677 + (yy - 600) * 0.04, yy], [703 - (yy - 600) * 0.04, yy + 14], 2, C.cream);
// data centre with cooling units, and the crane that is still building it
fr(770, 660, 196, 118, C.cream, { k: 0.96 });
for (let i = 0; i < 5; i++) fr(786 + i * 36, 690, 22, 60, C.grey, { k: 0.93 });
for (let i = 0; i < 5; i++) { fc(790 + i * 38, 646, 15, C.blue, { k: 0.95 }); fr(782 + i * 38, 644, 16, 3, C.ground); }
fr(760, 778, 216, 10, C.grey2, { k: 0.9 });
const m = 744;
seg([m, 800], [m, 392], 5, C.red); seg([m + 16, 800], [m + 16, 392], 5, C.red);
for (let yy = 790; yy > 400; yy -= 26) seg([m, yy], [m + 16, yy - 26], 2.4, C.red);
fr(m - 130, 386, 380, 12, C.red, { k: 0.96 }); for (let xx = m - 130; xx < m + 250; xx += 20) seg([xx, 398], [xx + 20, 386], 2, C.red2);
fr(m - 130, 398, 46, 30, C.ink, { k: 0.95 });
fillPoly([[m - 4, 386], [m + 8, 350], [m + 20, 386]], C.red, { k: 0.96 });
seg([m + 8, 352], [m + 250, 388], 1.8, C.ink); seg([m + 8, 352], [m - 130, 388], 1.8, C.ink);
seg([m + 200, 398], [m + 200, 600], 2.2, C.cream); fr(m + 182, 600, 36, 24, C.ochre, { k: 0.97 });

// ================================================================ tier 2: the mine, our range board, the sea lane
// open-pit mine, terraces stepping down
fillPoly([[48, 1000], [48, 880], [120, 862], [330, 870], [366, 900], [360, 1000]], C.ochre2, { k: 0.94 });
for (let k = 0; k < 5; k++) fillPoly(ell(206, 900, 150 - k * 27, 64 - k * 12, 30, 0, Math.PI), [C.ochre, C.red, C.cream, C.red2, C.ochre][k], { k: 0.96 });
fr(54, 896, 308, 6, C.ochre, { k: 0.95 });
fr(226, 846, 64, 34, C.ochre, { k: 0.97 }); fillPoly([[290, 852], [316, 852], [324, 880], [290, 880]], C.cream, { k: 0.97 }); fr(296, 856, 14, 10, C.ground);
fc(240, 884, 11, C.ink); fc(240, 884, 5, C.cream); fc(306, 884, 11, C.ink); fc(306, 884, 5, C.cream);
figure(96, 1000, 52, C.red); figure(128, 1000, 48, C.blue);
// the range board: 10th to 90th percentile bars with the median notch
{
  const ZX = 520, BY = 846, ROW = 31, SC = 320;
  rows.forEach(([lo, med, hi], i) => {
    const y = BY + i * ROW, x0 = ZX + lo * SC, x1 = ZX + hi * SC, xm = ZX + med * SC;
    const col = i === 4 ? C.red : i === 6 ? C.ochre : i === 5 ? C.blue : C.cream;
    fr(x0, y - 10, x1 - x0, 20, col, { k: 0.97 });
    fr(xm - 3, y - 15, 6, 30, C.ground, { k: 0.98 });
  });
  fr(ZX - 2, BY - 30, 4, ROW * 6 + 52, C.cream, { k: 0.95 });
  for (let t = -0.3; t <= 0.31; t += 0.1) fr(ZX + t * SC - 1, BY + ROW * 6 + 18, 2, 8, C.grey2, { k: 0.9 });
}
// sea lane with the tanker leaving the block, containers on the quay
fillPoly([[700, 920], [990, 920], [990, 1010], [700, 1010]], C.blue, { k: 0.9 });
for (let k = 0; k < 5; k++) curve([[700, 938 + k * 16], [770, 932 + k * 16], [850, 940 + k * 16], [930, 933 + k * 16], [990, 938 + k * 16]], 2.6, mix(C.blue, C.ground, 0.55), 0.8);
fillPoly([[732, 880], [1040, 880], [1022, 930], [752, 930]], C.red, { k: 0.97 });
fr(752, 904, 270, 4, C.red2, { k: 0.9 });
fr(760, 842, 58, 38, C.cream, { k: 0.97 }); fr(770, 852, 8, 8, C.ground); fr(786, 852, 8, 8, C.ground); fr(800, 852, 8, 8, C.ground);
fr(782, 818, 16, 24, C.ochre, { k: 0.97 }); fr(782, 826, 16, 4, C.ground);
for (const xx of [850, 890, 930, 970]) fr(xx, 870, 22, 10, C.ochre, { k: 0.95 });
[[714, 1030, 70, C.red], [788, 1030, 70, C.ochre], [862, 1030, 110, C.blue], [740, 1056, 70, C.cream], [814, 1056, 70, C.red], [888, 1056, 84, C.ochre]].forEach(([x, y, w, c]) => {
  fr(x, y, w, 24, c, { k: 0.96 }); for (let xx = x + 6; xx < x + w - 3; xx += 8) fr(xx, y + 4, 2, 16, mix(c, C.ground, 0.45), { k: 0.9 });
});

// ================================================================ tier 3: Indonesia
// river and the coal barge drifting out of the block
fillPoly([[-20, 1300], [370, 1290], [380, 1372], [-20, 1376]], C.blue, { k: 0.9 });
for (let k = 0; k < 4; k++) curve([[-20, 1316 + k * 16], [120, 1310 + k * 16], [250, 1318 + k * 16], [372, 1308 + k * 16]], 2.4, mix(C.blue, C.ground, 0.55), 0.8);
fillPoly([[-20, 1308], [196, 1308], [184, 1342], [-20, 1342]], C.ochre, { k: 0.97 });
fillPoly([[0, 1308], [30, 1282], [80, 1272], [140, 1280], [180, 1308]], C.coal, { k: 0.97 });
fillPoly([[214, 1310], [282, 1310], [272, 1340], [222, 1340]], C.red, { k: 0.97 }); fr(230, 1290, 30, 20, C.cream, { k: 0.97 }); fr(242, 1274, 6, 16, C.ink);
seg([196, 1322], [214, 1322], 2, C.cream);
// nickel smelter, chimneys and smoke
fr(70, 1176, 186, 88, C.red, { k: 0.97 });
fillPoly([[70, 1176], [70, 1150], [116, 1176], [116, 1150], [162, 1176], [162, 1150], [208, 1176], [208, 1150], [256, 1176]], C.cream, { k: 0.96 });
for (let i = 0; i < 4; i++) fr(84 + i * 44, 1204, 22, 34, C.ground, { k: 0.9 });
for (const x of [96, 214]) { fr(x, 1062, 20, 90, C.ochre, { k: 0.97 }); fr(x, 1074, 20, 4, C.red2); [[x + 10, 1046, 14], [x + 22, 1022, 18], [x + 40, 1000, 22]].forEach(([cx, cy, r]) => fc(cx, cy, r, mix(C.cream, C.grey2, 0.25), { k: 0.9 })); }
// oil palms with a harvester
palm(286, 1286, 120); palm(338, 1290, 104, C.ochre2); palm(372, 1286, 86);
for (let k = 0; k < 7; k++) fc(R(292, 306), R(1172, 1186), 4.5, C.red, { k: 0.97 });
figure(318, 1290, 46, C.ochre);
figure(300, 1086, 56, C.blue); figure(336, 1088, 60, C.red); figure(372, 1086, 54, C.ochre); seg([326, 1262], [344, 1180], 2.2, C.cream);
// Jakarta: the exchange towers, low city, motorbikes on the street
[[392, 1240, 40, C.red2], [596, 1226, 46, C.grey2], [644, 1258, 30, C.red2]].forEach(([x, top, w, c]) => { fr(x, top, w, 1360 - top, c, { k: 0.93 }); for (let yy = top + 10; yy < 1350; yy += 14) fr(x + 6, yy, w - 12, 3, mix(c, C.cream, 0.4), { k: 0.9 }); });
for (const x of [436, 512]) {
  fillPoly([[x, 1098], [x + 30, 1072], [x + 60, 1098]], C.cream, { k: 0.97 });
  fr(x, 1098, 60, 262, C.cream, { k: 0.97 });
  for (let yy = 1112; yy < 1350; yy += 14) fr(x + 6, yy, 48, 4, C.grey, { k: 0.92 });
  fr(x + 27, 1100, 6, 252, C.cream, { k: 0.97 });
}
fr(380, 1360, 300, 30, C.grey2, { k: 0.93 }); for (let xx = 390; xx < 670; xx += 30) fr(xx, 1373, 14, 3, C.cream, { k: 0.9 });
motorbike(398, 1384, C.red); motorbike(472, 1386, C.ochre); motorbike(548, 1384, C.red); motorbike(618, 1386, C.blue);
// chip, wafer and the padlock: AI hardware and its security
fr(690, 1110, 108, 108, C.ochre, { k: 0.97 }); fr(716, 1136, 56, 56, C.ground, { k: 0.97 }); fr(728, 1148, 32, 32, C.red, { k: 0.97 });
for (let i = 0; i < 7; i++) { const t = 698 + i * 15; fr(t, 1098, 5, 12, C.cream); fr(t, 1218, 5, 12, C.cream); fr(678, t + 420, 12, 5, C.cream); fr(798, t + 420, 12, 5, C.cream); }
fc(890, 1160, 62, C.cream, { k: 0.97 });
for (let k = -4; k <= 4; k++) { const o = k * 13, hh = Math.sqrt(62 * 62 - o * o) - 6; fr(890 + o - 1, 1160 - hh, 2, hh * 2, C.grey2, { k: 0.9 }); fr(890 - hh, 1160 + o - 1, hh * 2, 2, C.grey2, { k: 0.9 }); }
fr(866, 1136, 24, 24, C.blue, { k: 0.95 }); fr(892, 1162, 24, 24, C.red, { k: 0.95 });
curve(arcPts(760, 1272, 22, Math.PI, Math.PI * 2, 14), 9, C.cream); fr(730, 1270, 60, 50, C.red, { k: 0.97 }); fc(760, 1290, 7, C.ground, { k: 0.98 }); fr(757, 1292, 6, 14, C.ground, { k: 0.98 });
// the road of dates, out of the block on the right
{
  const mid = [[700, 1390], [780, 1356], [860, 1372], [940, 1318], [1010, 1300], [1060, 1268]];
  const off = (d) => mid.map(([x, y]) => [x, y + d]);
  fillPoly(off(-15).concat(off(15).reverse()), C.ochre, { k: 0.96 });
  for (let i = 0; i < mid.length - 1; i++) { const [a, b] = [mid[i], mid[i + 1]]; seg([lerp(a[0], b[0], 0.3), lerp(a[1], b[1], 0.3)], [lerp(a[0], b[0], 0.6), lerp(a[1], b[1], 0.6)], 3, C.ink); }
  [[740, 1362, C.red], [820, 1356, C.cream], [900, 1336, C.blue], [970, 1300, C.red]].forEach(([x, y, c]) => { seg([x, y], [x, y - 64], 3.4, C.cream); fillPoly([[x, y - 64], [x + 30, y - 54], [x, y - 44]], c, { k: 0.97 }); });
  figure(860, 1368, 44, C.red); figure(880, 1366, 42, C.blue);
}
// plane above the block, trailing out to the left
{
  const px = 230, py = 430;
  fillPoly([[px - 52, py], [px + 46, py - 5], [px + 60, py], [px + 46, py + 8], [px - 52, py + 8]], C.ink, { k: 0.95 });
  fillPoly([[px - 6, py], [px - 26, py - 30], [px - 12, py - 30], [px + 14, py]], C.ink, { k: 0.95 });
  fillPoly([[px - 6, py + 8], [px - 22, py + 32], [px - 10, py + 32], [px + 12, py + 8]], C.ink, { k: 0.95 });
  fillPoly([[px - 46, py], [px - 58, py - 20], [px - 48, py - 20], [px - 34, py]], C.red, { k: 0.95 });
  for (let k = 0; k < 6; k++) { const x = px - 80 - k * 32; seg([x, py + 6 + k * 4], [x - 18, py + 9 + k * 4], 2.4, mix(C.ink, C.cream, 0.4), 0.8); }
}


// ================================================================ colouring in
function so(o) {
  const r = { ...o, w: o.w * K };
  if (o.wob != null) r.wob = o.wob * K;
  if (o.trem != null) r.trem = o.trem * K;
  if (o.sfreq) r.sfreq = o.sfreq / K;
  if (o.pfreq) r.pfreq = o.pfreq * K;
  return r;
}
// smooth hand wobble on a polygon: subdivide, then push each point by low-frequency noise
function wobble(pts, amp = 1.3) {
  const out = [], seed = (rnd() * 999) | 0;
  for (let a = 0; a < pts.length; a++) {
    const [x0, y0] = pts[a], [x1, y1] = pts[(a + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7));
    for (let s = 0; s < n; s++) { const x = lerp(x0, x1, s / n), y = lerp(y0, y1, s / n); out.push([x + amp * (vn(x * 0.04, y * 0.04, seed) - 0.5) * 2, y + amp * (vn(x * 0.04 + 9, y * 0.04, seed) - 0.5) * 2]); }
  }
  return out;
}
// scanline raster into a per-pixel buffer, returns the pixel bbox
function rasterPoly(pts, buf, val) {
  const P = pts.map(([x, y]) => [x * K, y * K]);
  let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9;
  for (const [x, y] of P) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  for (let py = Math.max(0, Math.ceil(y0)); py <= Math.min(RH - 1, Math.floor(y1)); py++) {
    const yy = py + 0.5, xs = [];
    for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xa, ya] = P[a], [xb, yb] = P[b]; if ((ya > yy) !== (yb > yy)) xs.push(xa + (yy - ya) * (xb - xa) / (yb - ya)); }
    xs.sort((p, q) => p - q);
    for (let s = 0; s + 1 < xs.length; s += 2) for (let px = Math.max(0, Math.ceil(xs[s])); px <= Math.min(RW - 1, Math.floor(xs[s + 1])); px++) buf[py * RW + px] = val;
  }
  return [Math.max(0, x0 | 0), Math.max(0, y0 | 0), Math.min(RW - 1, Math.ceil(x1)), Math.min(RH - 1, Math.ceil(y1))];
}
function rasterLine(pts, w, buf, val) {
  const r = w * K / 2;
  for (let s = 0; s + 1 < pts.length; s++) {
    const ax = pts[s][0] * K, ay = pts[s][1] * K, bx = pts[s + 1][0] * K, by = pts[s + 1][1] * K, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    for (let py = Math.max(0, Math.floor(Math.min(ay, by) - r)); py <= Math.min(RH - 1, Math.ceil(Math.max(ay, by) + r)); py++)
      for (let px = Math.max(0, Math.floor(Math.min(ax, bx) - r)); px <= Math.min(RW - 1, Math.ceil(Math.max(ax, bx) + r)); px++) {
        const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1), ex = ax + dx * t - px, ey = ay + dy * t - py;
        if (ex * ex + ey * ey <= r * r) buf[py * RW + px] = val;
      }
  }
}
const M = new Float32Array(N);
// layered directional crayon strokes over a pixel bbox, limited to M
function colourIn(bb, col, layers) {
  const [x0, y0, x1, y1] = bb, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) / 2 + 12;
  const base = -0.62 + R(-0.18, 0.18);
  for (const [dA, sp, w, p, op] of layers) {
    const ang = base + dA, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    for (let t = -L; t <= L; t += sp * K * R(0.8, 1.2)) {
      const ox = cx + nx * t, oy = cy + ny * t, bend = R(-3, 3) * K;
      E.stroke([[ox - dx * L, oy - dy * L], [ox + nx * bend, oy + ny * bend], [ox + dx * L, oy + dy * L]],
        { ...so({ ...PASTEL, w: w * R(0.85, 1.15), p: Math.min(1, p * R(0.88, 1.08)), col, opac: op, wob: 1.6, trem: 0.5, streak: 0.5, jit: 0.02, tin: 0.03, tout: 0.03 }), mask: M });
    }
  }
}
const clearBox = (bb) => { for (let y = bb[1]; y <= bb[3]; y++) M.fill(0, y * RW + bb[0], y * RW + bb[2] + 1); };
const FILL = [[0, 3.0, 7, 0.95, 0.85], [1.05, 4.2, 6, 0.8, 0.7]];
const GROUND = [[0, 2.6, 8, 1, 0.9], [0.95, 3.2, 8, 0.95, 0.85], [-0.5, 4.5, 7, 0.9, 0.7]];

// 1. everything that sits inside the block is reserved, then the dark ground is coloured in around it
const BOX = { x0: 48, x1: 976, y0: 470, y1: 1400 };
{
  const O = new Uint8Array(N);
  for (const s of shapes) { if (s.t === 'poly') rasterPoly(s.pts, O, 1); else rasterLine(s.pts, s.w + 1.5, O, 1); }
  const bb = rasterPoly(wobble(rect(BOX.x0, BOX.y0, BOX.x1 - BOX.x0, BOX.y1 - BOX.y0), 2.2), M, 1);
  for (let i = 0; i < N; i++) if (O[i]) M[i] = 0;
  colourIn(bb, C.ground, GROUND);
  clearBox(bb);
}
// 2. shapes in order: a shape covers what is under it (the paper is restored there first), then it is coloured in
for (const s of shapes) {
  if (s.t === 'line') { E.stroke(s.pts.map(([x, y]) => [x * K, y * K]), so({ ...PASTEL, tw: 0.1, opac: 0.92, edge: 0.35, streak: 0.25, sfreq: 0.45, wob: 0.9, trem: 0.35, pv: 0.15, pfreq: 30, tin: 0.04, tout: 0.06, w: s.w, p: 1, col: s.col })); continue; }
  const xs = s.pts.map((q) => q[0]), ys = s.pts.map((q) => q[1]);
  const size = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const bb = rasterPoly(size > 14 ? wobble(s.pts, Math.min(1.3, 0.06 * size)) : s.pts, M, 1);
  for (let y = bb[1]; y <= bb[3]; y++) for (let x = bb[0], i = y * RW + x; x <= bb[2]; x++, i++) if (M[i]) { Rb[i] = PR[i]; Gb[i] = PG[i]; Bb[i] = PB[i]; }
  colourIn(bb, s.col, FILL);
  clearBox(bb);
}

// ---------------------------------------------------------------- output with paper relief
const out = new Uint8ClampedArray(N * 4);
for (let y = 0, i = 0; y < RH; y++) for (let x = 0; x < RW; x++, i++) {
  const a = T[Math.max(0, i - RW - 1)], b = T[Math.min(N - 1, i + RW + 1)];
  const k = (1 + 0.10 * (a - b) + 0.025 * (T[i] - 0.5)) * (1 + (vn(x * 0.9, y * 0.9, 401) - 0.5) * 0.02);
  out[i * 4] = Math.round(clamp(Rb[i] * k, 0, 1) * 255);
  out[i * 4 + 1] = Math.round(clamp(Gb[i] * k, 0, 1) * 255);
  out[i * 4 + 2] = Math.round(clamp(Bb[i] * k, 0, 1) * 255);
  out[i * 4 + 3] = 255;
}
(async () => {
  const cv = createCanvas(RW, RH), ctx = cv.getContext('2d');
  const img = ctx.createImageData(RW, RH); img.data.set(out); ctx.putImageData(img, 0, 0);
  const name = process.argv[2] || 'outlook-crayon2';
  fs.writeFileSync(name + '.png', await cv.encode('png'));
  console.log('wrote', name, RW + 'x' + RH);
})();
