/* The AI Race: every chart as a function of (data, width), drawn in crayon. The build script draws a
   720 px version into the page, and page.js redraws at the reader's own width. The hand is seeded, so
   the same chart always comes out the same. Edges wobble by about a pixel, values do not move. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AIRaceCharts = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const f = (n) => Math.round(n * 10) / 10;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const minus = (n) => String(n).replace('-', '\u2212');
  const T = (x, y, s, o = {}) => `<text x="${f(x)}" y="${f(y)}"${o.a ? ` text-anchor="${o.a}"` : ''} class="${o.c || 'lab'}">${esc(s)}</text>`;
  const L = (x1, y1, x2, y2, c = 'grid') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" class="${c}"/>`;
  const tip = (s) => ` data-tip="${esc(s)}" tabindex="0" role="img" aria-label="${esc(s)}"`;
  // scales and rules underneath, everything coloured in on one grained layer, words on top
  const svg = (W, H, label, under, marks, over = '') => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="${esc(label)}">${under}<g class="wax">${marks}</g>${over}</svg>`;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = (iso) => { const [y, m, d] = iso.split('-'); return `${d ? +d + ' ' : ''}${MON[m - 1]} ${y}`; };
  const m2 = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  const time = (iso) => Date.parse((iso + '-15').slice(0, 10));

  // ---------- the hand ----------
  let seed = 1;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const J = (a) => (rnd() - 0.5) * 2 * a;
  const P = (pts) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L');
  // a line that passes through every point and wanders slightly in between
  const wob = (pts, a = 0.8, step = 16) => {
    const o = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / step)); for (let k = 1; k < n; k++) o.push([x0 + (x1 - x0) * k / n - (y1 - y0) / d * J(a), y0 + (y1 - y0) * k / n + (x1 - x0) / d * J(a)]); o.push(pts[i]); }
    return P(o);
  };
  const stroke = (pts, c, w = 3, a = 0.8) => `<path d="${wob(pts, a)}" class="stroke ${c}" stroke-width="${w}"/><path d="${wob(pts, a * 1.5)}" class="stroke again ${c}" stroke-width="${f(w * 0.55)}"/>`;
  // zigzag strokes laid across a convex shape, turning round at its edges
  const hatch = (poly, deg, gap, inset) => {
    const a = deg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), pr = poly.map(([x, y]) => -x * dy + y * dx), lo = Math.min(...pr), hi = Math.max(...pr), out = []; let turn = false;
    for (let s = lo + inset; s <= hi - inset * 0.4; s += gap * (0.82 + rnd() * 0.36)) {
      const hit = []; for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length, p = pr[i], q = pr[j]; if ((p <= s && q > s) || (q <= s && p > s)) { const t = (s - p) / (q - p); hit.push((poly[i][0] + (poly[j][0] - poly[i][0]) * t) * dx + (poly[i][1] + (poly[j][1] - poly[i][1]) * t) * dy); } }
      if (hit.length < 2) continue; let u = Math.min(...hit) + inset + J(0.8), v = Math.max(...hit) - inset + J(0.8); if (v < u) u = v = (u + v) / 2; if (turn) [u, v] = [v, u]; turn = !turn;
      out.push([u * dx - s * dy, u * dy + s * dx], [v * dx - s * dy, v * dy + s * dx]);
    }
    return out.length ? P(out) : '';
  };
  const colour = (poly, c, o = {}) => {
    const g = o.gap || 5.8, w = o.w || 3.6, loose = o.loose, ring = [...poly, poly[0]];
    return `${loose ? '' : `<path d="${P(poly)}Z" class="wash ${c}"/>`}<path d="${hatch(poly, o.deg || -56, loose ? g * 1.9 : g, w / 2)}" class="stroke ${c}" stroke-width="${loose ? 2.6 : w}"/>${loose ? '' : `<path d="${hatch(poly, (o.deg || -56) + 24, g * 2.3, w / 2)}" class="stroke deep ${c}" stroke-width="${f(w * 0.5)}"/>`}<path d="${wob(ring, 0.7, 22)}" class="stroke edge ${c}" stroke-width="${o.edge || 1.7}"/>`;
  };
  // a big surface: long separate strokes in four tones over a flat ground
  const ground = (x, y, w, h) => { let o = `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" class="ground"/>`; const n = Math.round(w * h / 620); for (let i = 0; i < n; i++) { const q = 5 + rnd() * 5, l = Math.min(w - q, 60 + rnd() * 130), a = x + q / 2 + rnd() * (w - l - q), b = y + q / 2 + 3 + rnd() * (h - q - 6), k = Math.max(y + q / 2, Math.min(y + h - q / 2, b - l * 0.1 + J(5))); o += `<path d="M${f(a)} ${f(b)}Q${f(a + l / 2)} ${f((b + k) / 2 + J(2))} ${f(a + l)} ${f(k)}" class="limb t${Math.floor(rnd() * 4)}" stroke-width="${f(q)}" opacity="${f(0.3 + rnd() * 0.4)}"/>`; } return o; };
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const box = (x, y, w, h, c, t, o) => `<g class="mark"${t ? tip(t) : ''}><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" class="hit"/>${colour(rect(x, y, w, h), c, o)}</g>`;
  const blob = (x, y, r, cls, t = '') => { const n = 9, p = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, q = r * (1 + J(0.09)); p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } let d = ''; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; d += i ? `Q${f(a[0])} ${f(a[1])} ${f(m[0])} ${f(m[1])}` : `M${f(m[0])} ${f(m[1])}`; } const a = p[0], b = p[1]; d += `Q${f(a[0])} ${f(a[1])} ${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}Z`; return `<path d="${d}" class="${cls}"${t}/>`; };
  const base = (x0, x1, y) => `<path d="${wob([[x0, y], [x1, y]], 0.7)}" class="stroke c-ink" stroke-width="1.8"/>`;

  // a runner standing on (x, y), h tall, and the road roller of the cover
  const POSES = [
    { backArm: [[0, -0.7], [-0.17, -0.6], [-0.21, -0.45]], backLeg: [[-0.05, -0.44], [-0.13, -0.24], [-0.36, -0.2], [-0.41, -0.27]], leg: [[-0.03, -0.45], [0.2, -0.36], [0.13, -0.06], [0.23, -0.05]], hip: [[-0.04, -0.45], [0.09, -0.41]], arm: [[0.04, -0.71], [0.19, -0.6], [0.29, -0.73]] },
    { backArm: [[0, -0.7], [-0.1, -0.56], [0.03, -0.49]], backLeg: [[-0.05, -0.44], [0.05, -0.27], [-0.16, -0.19], [-0.19, -0.28]], leg: [[-0.03, -0.45], [0.06, -0.25], [0.0, -0.04], [0.1, -0.03]], hip: [[-0.04, -0.45], [0.03, -0.38]], arm: [[0.04, -0.71], [0.08, -0.55], [0.21, -0.6]] },
    { backArm: [[0, -0.7], [0.15, -0.58], [0.27, -0.7]], backLeg: [[-0.05, -0.44], [0.17, -0.35], [0.12, -0.07], [0.22, -0.06]], leg: [[-0.03, -0.45], [-0.12, -0.24], [-0.34, -0.19], [-0.4, -0.26]], hip: [[-0.04, -0.45], [-0.09, -0.36]], arm: [[0.04, -0.71], [-0.12, -0.59], [-0.18, -0.45]] },
    { backArm: [[0, -0.7], [0.07, -0.55], [0.19, -0.58]], backLeg: [[-0.05, -0.44], [0.04, -0.24], [-0.02, -0.03], [0.08, -0.02]], leg: [[-0.03, -0.45], [0.09, -0.29], [-0.11, -0.2], [-0.15, -0.29]], hip: [[-0.04, -0.45], [0.05, -0.39]], arm: [[0.04, -0.71], [-0.06, -0.56], [0.07, -0.5]] },
  ];
  const runner = (x, y, h, shirt, skin, pose) => {
    const S = (pts, w, c) => { const q = pts.map(([a, b]) => [x + a * h, y + b * h]), W = w * h; return `<path d="${wob(q, h * .008, h * .09)}" class="limb c-line" stroke-width="${f(W + h * .034)}"/><path d="${wob(q, h * .008, h * .09)}" class="limb ${c}" stroke-width="${f(W)}"/><path d="${wob(q.map(([a, b]) => [a - W * .18, b + W * .12]), h * .02, h * .06)}" class="limb shade ${c}" stroke-width="${f(W * .3)}"/>`; };
    const A = POSES[pose || 0];
    return S(A.backArm, 0.07, skin) + S(A.backLeg, 0.085, skin) + S([[0.04, -0.74], [-0.03, -0.48]], 0.18, shirt) + S(A.leg, 0.085, skin) + S(A.hip, 0.15, 'c-ink') + S(A.arm, 0.07, skin) + blob(x + 0.08 * h, y - 0.9 * h, 0.112 * h, 'solid c-line') + blob(x + 0.08 * h, y - 0.9 * h, 0.095 * h, `solid ${skin}`) + `<path d="${wob([[x + .01 * h, y - .97 * h], [x + .13 * h, y - .985 * h]], .6)}" class="limb c-line" stroke-width="${f(.05 * h)}"/>`;
  };
  const roller = (x, y, h, spin = 0) => { // a tandem roller seen from the side; x is the front of the front drum
    const r = h * 0.33, r2 = h * 0.27, fx = x - r, bx = x - h * 1.36, o = { gap: 3.6, w: 3 };
    const q = (pts, c) => { const g = pts.map(([a, b]) => [x + a * h, y + b * h]); return colour(g, c, o) + `<path d="${wob([...g, g[0]], 1, 12)}" class="limb c-line" stroke-width="2.4"/>`; };
    const post = (a) => `<path d="${wob([[x + a * h, y - 1.06 * h], [x + (a + .02) * h, y - 0.66 * h]], 1)}" class="limb c-line" stroke-width="3.4"/>`;
    const drum = (cx, R0) => { let g = `${blob(cx, y - R0, R0, 'solid c-line')}${blob(cx, y - R0, R0 - 2.6, 'solid c-steel')}`; const dx = Math.cos(-1.2 + spin), dy = Math.sin(-1.2 + spin); for (let i = 0; i < 9; i++) { const a = (-.9 + i * .225) * (R0 - 5), k = Math.sqrt(Math.max(0, (R0 - 5) ** 2 - a * a)) * .92; g += `<path d="${wob([[cx - dy * a - dx * k, y - R0 + dx * a - dy * k], [cx - dy * a + dx * k, y - R0 + dx * a + dy * k]], .8)}" class="limb shade c-steel" stroke-width="2"/>`; } return g + blob(cx, y - R0, R0 * .2, 'solid c-line'); };
    return drum(bx, r2) + drum(fx, r) + q([[-1.62, -0.7], [-0.82, -0.72], [-0.7, -0.56], [-0.3, -0.52], [-0.3, -0.36], [-0.82, -0.3], [-1.5, -0.42]], 'c-sun') + q([[-1.36, -1.16], [-0.72, -1.14], [-0.72, -1.05], [-1.36, -1.07]], 'c-sun') + post(-1.28) + post(-0.8) +
      `<path d="${wob([[x - 1.07 * h, y - 0.7 * h], [x - 1.05 * h, y - 0.86 * h]], .6)}" class="limb c-line" stroke-width="${f(0.19 * h)}"/><path d="${wob([[x - 1.07 * h, y - 0.7 * h], [x - 1.05 * h, y - 0.86 * h]], .6)}" class="limb k1" stroke-width="${f(0.155 * h)}"/>` + blob(x - 1.03 * h, y - 0.96 * h, 0.082 * h, 'solid c-line') + blob(x - 1.03 * h, y - 0.96 * h, 0.066 * h, 'solid skin1') + `<path d="${wob([[x - 1.02 * h, y - .8 * h], [x - .86 * h, y - .78 * h]], .5)}" class="limb k1" stroke-width="${f(.055 * h)}"/>`;
  };

  // numerals written stroke by stroke in a box one unit high
  const GLYPH = {
    0: [.62, [[.32, .02], [.08, .22], [.05, .62], [.24, .98], [.48, .84], [.56, .42], [.42, .06], [.28, .03]]], 1: [.4, [[.04, .24], [.24, .02]], [[.24, .02], [.22, .98]]],
    2: [.62, [[.05, .24], [.2, .03], [.44, .06], [.5, .3], [.3, .64], [.04, .96]], [[.04, .96], [.56, .93]]], 3: [.6, [[.06, .1], [.3, .01], [.48, .2], [.2, .46]], [[.2, .46], [.52, .62], [.42, .94], [.04, .92]]],
    4: [.64, [[.36, .02], [.03, .66], [.58, .63]], [[.44, .36], [.4, .99]]], 5: [.62, [[.52, .03], [.13, .05]], [[.13, .05], [.08, .44], [.36, .38], [.55, .64], [.36, .95], [.03, .91]]],
    6: [.6, [[.46, .03], [.14, .34], [.05, .74], [.26, .98], [.5, .78], [.36, .5], [.08, .66]]], 7: [.58, [[.03, .06], [.54, .03]], [[.54, .03], [.3, .5], [.18, .99]]],
    8: [.6, [[.46, .16], [.26, .02], [.09, .2], [.3, .46], [.51, .76], [.28, .98], [.05, .78], [.26, .48], [.47, .2]]], 9: [.6, [[.5, .22], [.28, .02], [.06, .24], [.24, .48], [.49, .24]], [[.5, .2], [.45, .98]]],
    '$': [.6, [[.5, .22], [.32, .1], [.1, .24], [.28, .46], [.5, .67], [.32, .9], [.05, .78]], [[.31, -.03], [.28, 1.03]]], '\u2212': [.5, [[.06, .55], [.42, .53]]], x: [.46, [[.05, .5], [.4, .97]], [[.4, .5], [.04, .97]]],
    b: [.5, [[.08, .02], [.08, .96]], [[.08, .62], [.28, .48], [.44, .7], [.3, .95], [.09, .9]]], n: [.5, [[.08, .5], [.08, .97]], [[.08, .64], [.26, .48], [.4, .62], [.41, .97]]],
    '.': [.22, [[.08, .93], [.1, .96]]], '%': [.8, [[.66, .03], [.12, .98]], [[.17, .06], [.04, .2], [.16, .38], [.3, .22], [.17, .06]], [[.6, .62], [.47, .76], [.59, .94], [.73, .78], [.6, .62]]],
  };
  const smooth = (p) => { let d = `M${f(p[0][0])} ${f(p[0][1])}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c; d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; } return d; };
  const span = (s, h) => [...s].reduce((a, c) => a + (GLYPH[c][0] + .1) * h, -.1 * h);
  const written = (s, x, y, h, c) => { let o = ''; for (const ch of s) { const [w, ...lines] = GLYPH[ch]; for (const l of lines) for (const k of [1, .55]) o += `<path d="${smooth(l.map(([a, b]) => [x + a * h + J(h * .012), y + (b - 1) * h + J(h * .012)]))}" class="stroke ${c}" stroke-width="${f(h * .135 * k)}"/>`; x += (w + .1) * h; } return o; };

  const C = {};

  // The score: three lanes on one scale. A full lap is 100%, and the build has gone past it.
  C.board = (D, W, live) => {
    const big = W >= 640, last = D.cash[D.cash.length - 1], use = D.btos[D.btos.length - 1].share, build = last.capexTotal / last.ocfTotal * 100, cover = D.payoff.cover;
    const lh = big ? 128 : 104, t = big ? 40 : 34, x = (p) => p / 100 * (W - 6) / 1.17, X = x(100), h = big ? 104 : 66, H = t + lh * 3 + 12, foot = (i) => t + lh * i + lh * 0.9, end = x(build);
    const chalk = (x0, x1, i) => `<path d="${wob([[x0, t + lh * i], [x1, t + lh * i]], 1.3, 26)}" class="stroke c-chalk" stroke-width="${big ? 5 : 4}"/>`;
    // the two running lanes are there from the start, the third is laid by the machine
    const under = `<g class="fine">${ground(2, t, X - 2, lh * 2)}</g><g class="fine lay">${ground(2, t + lh * 2, end - 2, lh)}</g><g class="wax lay">${chalk(X, end, 2)}${chalk(2, end, 3)}</g>`;
    let s = chalk(2, X, 0) + chalk(2, X, 1) + chalk(2, X, 2);
    const c = big ? 11 : 9; for (let r = 0; r < Math.floor(lh * 3 / c); r++) for (let k = 0; k < 2; k++) s += `<path d="${P(rect(X - c * 2 + k * c, t + r * c + 1, c, c).map(([a, b]) => [a + J(0.7), b + J(0.7)]))}Z" class="solid ${(r + k) % 2 ? 'c-chalk' : 'c-night'}"/>`;
    const trail = (i, x1) => { let q = ''; for (let a = 10; a < x1; a += 26) q += `<path d="${wob([[a, foot(i) + 6], [Math.min(x1, a + 14), foot(i) + 6]], 0.8)}" class="stroke c-chalk trail" data-lane="${i}" data-x="${f(a)}" stroke-width="3"/>`; return q; };
    s += trail(0, x(use) - h * 0.4) + trail(1, x(cover) - h * 0.4);
    // each figure stands at its value. While it moves, page.js flips through its other drawings
    const act = (i, X1, from, say, one) => { let q = `<g class="act" data-lane="${i}" data-x="${f(X1)}" data-from="${f(from)}"${tip(say)}><g class="fine pose">${one(0)}</g>`; if (live) for (let k = 1; k < 4; k++) q += `<g class="fine pose" style="display:none">${one(k)}</g>`; return q + '</g>'; };
    const m = big ? 92 : 58, w = act(0, x(use), h * 0.45, `${use}% of US firms used AI in the two weeks to 13 December 2026`, (k) => runner(x(use), foot(0), h, 'c-chalk', 'skin2', k)) + act(1, x(cover), h * 0.45, `OpenAI and Anthropic together bring in ${cover}% of the yearly revenue the build needs on our model`, (k) => runner(x(cover), foot(1), h, 'c-sun', 'skin1', k)) + act(2, end - 2, m * 1.7, `Five builders spent $${last.capexTotal}bn on capex against $${last.ocfTotal}bn of operating cash flow in the third quarter of 2026`, (k) => roller(end - 2, foot(2) + 6, m, k * 0.7));
    const nh = big ? 58 : 38; let g = '';
    const put = (i, X0, v, l, right) => { const y = t + lh * i + lh * 0.6, w0 = span(v, nh); g += `<g class="fine num" data-lane="${i}">${written(v, right ? X0 - w0 : X0, y, nh, 'c-chalk')}</g>`; return `<text x="${f(X0)}" y="${f(y + (big ? 27 : 21))}" text-anchor="${right ? 'end' : 'start'}" class="said" data-lane="${i}">${esc(l)}</text>`; };
    const over = T(X, t - 14, 'one full lap, 100%', { a: 'end', c: 'hand' }) + put(0, x(use) + h * 0.5, `${use}%`, 'of US firms use AI') + put(1, x(cover) + h * 0.5, `${cover}%`, big ? 'of the revenue the build needs is coming in' : 'of the needed revenue') + put(2, big ? X - c * 2 - 18 : end - 104, `${Math.round(build)}%`, big ? 'capex as a share of the builders’ cash flow' : 'capex to cash flow', true);
    return svg(W, H, `Three lanes on one scale. ${use}% of US firms use AI, ${cover}% of the revenue the build needs is coming in, and the builders' capex was ${Math.round(build)}% of their operating cash flow.`, under, s, `${w}${g}${over}`);
  };

  C.use = (D, W) => {
    const B = D.btos, H = 290, l = 40, r = 58, t = 16, b = 34, x = (i) => l + i / (B.length - 1) * (W - l - r), y = (v) => H - b - (v - 14) / 14 * (H - t - b);
    let u = '', o = ''; for (const v of [15, 20, 25]) u += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `${v}%`, { a: 'end' });
    let s = `<path d="${P(B.map((p, i) => [x(i), y(p.share + 2 * p.se)]))}L${B.map((p, i) => `${f(x(i))} ${f(y(p.share - 2 * p.se))}`).reverse().join('L')}Z" class="band"/>` + stroke(B.map((p, i) => [x(i), y(p.share)]), 'c-use', 3.6, 0.5) + base(l, W - r, H - b);
    const k = B.findIndex((p) => p.cycle === '202622');
    u += L(x(k), t, x(k), H - b, 'rule'); o += T(x(k) - 8, H - b - 26, W < 480 ? 'survey changed' : 'new question added to the survey', { a: 'end', c: 'hand' });
    s += blob(x(B.length - 1), y(B[B.length - 1].share), 6, 'solid c-use');
    B.forEach((p, i) => { o += `<rect x="${f(x(i) - 9)}" y="${t}" width="18" height="${H - t - b}" class="hit"${tip(`Two weeks to ${day(p.end)}: ${p.share}%, give or take ${f(2 * p.se)} points`)}/>`; });
    o += T(x(B.length - 1) + 10, y(B[B.length - 1].share) + 5, `${B[B.length - 1].share}%`, { c: 'lab strong' });
    for (const i of W < 480 ? [0, 14, 27] : [0, 7, 14, 21, 27]) o += T(x(i), H - 10, day(B[i].end).replace(/^\d+ /, ''), { a: i === 0 ? 'start' : i === 27 ? 'end' : 'middle' });
    return svg(W, H, 'Share of US firms using AI, Census survey, every two weeks from November 2025 to December 2026', u, s, o);
  };

  C.cash = (D, W) => {
    const Q = D.cash, H = W < 480 ? 310 : 380, l = 58, r = W < 480 ? 12 : 128, t = 20, b = 36, x = (i) => l + i / (Q.length - 1) * (W - l - r), y = (v) => H - b - v / 250 * (H - t - b);
    let u = '', o = ''; for (const v of [50, 100, 150, 200, 250]) u += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `$${v}bn`, { a: 'end' });
    const A = Q.map((q, i) => [x(i), y(q.ocfTotal)]), K = Q.map((q, i) => [x(i), y(q.capexTotal)]), n = Q.length - 1;
    const g = (Q[n - 1].ocfTotal - Q[n - 1].capexTotal), k = g / (g + Q[n].capexTotal - Q[n].ocfTotal), cx = x(n - 1 + k), cy = y(Q[n - 1].ocfTotal + k * (Q[n].ocfTotal - Q[n - 1].ocfTotal));
    let s = `<path d="${hatch([[cx, cy], K[n], A[n]], -62, 4, 1)}" class="stroke c-build" stroke-width="2.6"/>` + stroke(A, 'c-use', 4, 0.6) + stroke(K, 'c-build', 4, 0.6) + base(l, W - r, H - b);
    Q.forEach((q, i) => { s += blob(A[i][0], A[i][1], 5, 'solid c-use') + blob(K[i][0], K[i][1], 5, 'solid c-build'); o += `<rect x="${f(x(i) - 16)}" y="${t}" width="32" height="${H - t - b}" class="hit"${tip(`Quarter to ${day(q.end)}: capex $${q.capexTotal}bn, operating cash flow $${q.ocfTotal}bn`)}/>`; });
    if (W >= 480) o += T(x(n) + 13, K[n][1] + 3, `Capex $${Math.round(Q[n].capexTotal)}bn`, { c: 'lab strong' }) + T(x(n) + 13, A[n][1] + 10, `Cash flow $${Math.round(Q[n].ocfTotal)}bn`, { c: 'lab strong' });
    else o += T(x(n) - 14, K[n][1] - 2, `Capex $${Math.round(Q[n].capexTotal)}bn`, { a: 'end', c: 'lab strong' }) + T(x(3), A[3][1] - 13, 'Cash flow', { a: 'middle', c: 'lab strong' });
    Q.forEach((q, i) => { if (i % (W < 480 ? 5 : 2) === 0) o += T(x(i), H - 12, `Q${Math.ceil(+q.end.slice(5, 7) / 3)} ${W < 480 ? "'" + q.end.slice(2, 4) : q.end.slice(0, 4)}`, { a: i === 0 ? 'start' : i === n && W < 480 ? 'end' : 'middle' }); });
    return svg(W, H, 'Capital spending and operating cash flow of Amazon, Microsoft, Alphabet, Meta and Oracle by quarter', u, s, o);
  };

  // the bill, coloured in as far as it is paid
  C.meter = (D, W, cover) => { const p = Math.min(100, cover ?? D.payoff.cover), H = 74; return svg(W, H, `${p}% of the bill is covered`, '', colour(rect(3, 6, W - 6, H - 12), 'c-soft', { loose: true, gap: 5, edge: 2.4 }) + colour(rect(3, 6, Math.max(6, (W - 6) * p / 100), H - 12), 'c-build', { gap: 5.4, w: 6 })); };

  C.timeline = (D, W, only) => {
    const order = ['OpenAI', 'Anthropic', 'Google', 'Meta', 'xAI', 'Nvidia', 'Amazon', 'Thinking Machines', 'Mistral', 'DeepSeek', 'Alibaba (Qwen)', 'Moonshot (Kimi)', 'Zhipu (Z.ai)', 'MiniMax', 'StepFun', 'Tencent', 'Xiaomi'];
    const small = W < 560, rh = small ? 25 : 28, l = small ? 92 : 142, r = 12, t = 30, H = t + rh * 17 + 38, a = Date.parse('2022-10-15'), z = Date.parse('2026-12-31'), x = (d) => l + (time(d) - a) / (z - a) * (W - l - r);
    let u = '', s = '', o = ''; for (const Y of [2023, 2024, 2025, 2026]) { const X = l + (Date.parse(`${Y}-01-01`) - a) / (z - a) * (W - l - r); u += L(X, t - 6, X, H - 32) + T(X + 4, t - 12, String(Y)); }
    order.forEach((d, i) => {
      const y = t + rh * (i + 0.5); u += (i === 8 || i === 9 ? L(0, y - rh / 2, W - r, y - rh / 2, 'rule') : '') + T(l - 10, y + 4, small ? d.replace(/ \(.*/, '').replace('Thinking Machines', 'Thinking M.') : d, { a: 'end' }) + L(l, y, W - r, y, 'lane');
      for (const q of D.releases.filter((e) => e.dev === d)) { const off = only && only !== 'all' && only !== q.weights; s += blob(x(q.date), y, small ? 4.6 : 6.4, `rel ${q.weights} ${q.region === 'US' ? 'c-us' : q.region === 'China' ? 'c-cn' : 'c-eu'}${off ? ' off' : ''}`, off ? '' : tip(`${q.model}, ${d}, ${day(q.date)}, ${q.weights} weights`)); }
    });
    let X = l;
    for (const [c, w] of [['c-us', 'US'], ['c-cn', 'China'], ['c-eu', 'Europe']]) { s += blob(X + 6, H - 12, 5.5, `rel closed ${c}`); o += T(X + 16, H - 8, w); X += small ? (w === 'US' ? 46 : 62) : 80; }
    s += blob(X + 6, H - 12, 5.5, 'rel open c-key'); o += T(X + 16, H - 8, small ? 'open' : 'hollow means open weights');
    return svg(W, H, 'Every flagship release by 17 developers from November 2022 to 22 December 2026', u, s, o);
  };

  C.arena = (D, W) => {
    const A = D.arena, rh = 25, l = W < 480 ? 142 : 176, r = 46, t = 12, H = t + rh * A.length + 30, x = (v) => l + (v - 1490) / 70 * (W - l - r);
    let u = '', s = '', o = ''; for (const v of [1500, 1520, 1540]) u += L(x(v), t, x(v), H - 28) + T(x(v), H - 10, v.toLocaleString('en-US'), { a: 'middle' });
    A.forEach((m, i) => { const y = t + rh * (i + 0.5); u += T(l - 10, y + 4, m[0], { a: 'end' }) + L(l, y, x(m[2]) - 8, y, 'lane'); s += blob(x(m[2]), y, 7, `solid ${m[3]}`, tip(`${m[0]}, ${m[1]}: ${m[2].toLocaleString('en-US')}`)); o += T(x(m[2]) + 12, y + 4, m[2].toLocaleString('en-US'), { c: i === 0 || i === 14 ? 'lab strong' : 'lab' }); });
    return svg(W, H, 'Top 15 models on the Arena text leaderboard, 20 December 2026', u, s, o);
  };

  C.gap = (D, W) => {
    const G = D.openGap, H = 230, l = 42, r = 40, t = 22, b = 34, a = Date.parse('2023-04-01'), z = Date.parse('2026-05-01'), x = (d) => l + (time(d) - a) / (z - a) * (W - l - r), y = (v) => H - b - v / 16 * (H - t - b);
    let u = '', o = ''; for (const v of [5, 10, 15]) u += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `${v}%`, { a: 'end' });
    let s = stroke(G.map((g) => [x(g[0]), y(g[1])]), 'c-us', 4, 0.8) + base(l, W - r, H - b);
    G.forEach((g, i) => { s += blob(x(g[0]), y(g[1]), 6, 'solid c-us', tip(`${day(g[0])}: best closed model ahead of best open model by ${g[1]}%`)); o += T(x(g[0]) + (i === 0 ? 12 : 0), y(g[1]) - (i === 0 ? 2 : 14), `${g[1]}%`, { a: i === 0 ? 'start' : 'middle', c: 'lab strong halo' }); });
    for (const Y of [2024, 2025, 2026]) o += T(x(`${Y}-01-01`), H - 10, String(Y), { a: 'middle' });
    return svg(W, H, 'Arena score gap between the best closed and the best open model, May 2023 to March 2026', u, s, o);
  };

  C.split = (D, W) => {
    const ys = ['2023', '2024', '2025', '2026'], l = 50, r = 8, rh = 30; let u = '', s = '', o = '', y = 22;
    for (const [R, c] of [['US', 'c-us'], ['China', 'c-cn']]) {
      u += T(0, y, R === 'US' ? 'United States' : 'China', { c: 'lab strong' }); y += 8;
      for (const Y of ys) {
        const op = D.split[Y][`${R} open`] || 0, k = D.split[Y][`${R} closed`] || 0, q = (W - l - r) / Math.max(...ys.flatMap((k) => ['US', 'China'].map((n) => (D.split[k][`${n} open`] || 0) + (D.split[k][`${n} closed`] || 0))));
        u += T(l - 10, y + 16, Y, { a: 'end' });
        for (let i = 0; i < k + op; i++) { const p = rect(l + i * q + 1.5, y + 3, q - 4, 18); s += i < k ? colour(p, c, { gap: 4.6, w: 2.8 }) : `<path d="${wob([...p, p[0]], 0.7, 9)}" class="stroke ${c}" stroke-width="2.2"/>`; }
        o += `<rect x="${l}" y="${y}" width="${f(Math.max(24, (k + op) * q))}" height="24" class="hit"${tip(`${R} ${Y}: ${k} closed, ${op} open`)}/>`; y += rh;
      }
      y += 26;
    }
    return svg(W, y - 10, 'Flagship releases by country and weight policy, one box per release', u, s, o);
  };

  C.labq = (D, W) => {
    const Q = D.anthropicQ, H = 300, l = 50, r = 4, t = 24, b = 34, g = (W - l - r) / Q.length, bw = Math.min(34, g * 0.4), y = (v) => H - b - v / 18 * (H - t - b); let u = '', s = '', o = '';
    for (const v of [5, 10, 15]) u += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `$${v}bn`, { a: 'end' });
    Q.forEach((q, i) => { const x = l + g * (i + 0.5); s += box(x - bw - 1.5, y(q[1]), bw, H - b - y(q[1]), 'k2', `${q[0]}: revenue $${q[1]}bn`) + box(x + 1.5, y(q[2]), bw, H - b - y(q[2]), 'c-ink', `${q[0]}: compute and infrastructure $${q[2]}bn, ${Math.round(q[2] / q[1] * 100)}% of revenue`, { loose: true, gap: 3.6 }); o += T(x, y(Math.max(q[1], q[2])) - 8, `${Math.round(q[2] / q[1] * 100)}%`, { a: 'middle', c: 'lab strong' }) + T(x, H - 12, W < 480 ? (i % 2 ? '' : q[0].replace(' 20', " '")) : q[0], { a: 'middle' }); });
    return svg(W, H, 'Anthropic revenue and compute cost by quarter', u, s + base(l, W - r, H - b), o);
  };

  C.price = (D, W) => {
    const A = D.prices, rh = 32, l = W < 480 ? 130 : 168, r = 96, t = 8, H = t + rh * A.length + 32, lo = Math.log(0.1), hi = Math.log(50), x = (v) => l + (Math.log(v) - lo) / (hi - lo) * (W - l - r); let u = '', s = '', o = '';
    for (const v of W < 480 ? [0.1, 1, 10] : [0.1, 0.5, 1, 5, 10, 50]) u += L(x(v), t, x(v), H - 28) + T(x(v), H - 10, `$${v}`, { a: 'middle' });
    A.forEach((p, i) => { const y = t + rh * (i + 0.5); u += T(l - 12, y + 4, p[0], { a: 'end' }); s += `<path d="${wob([[x(p[2]) + 6, y], [x(p[3]) - 6, y]], 1)}" class="stroke ${p[4]}" stroke-width="4"/>` + blob(x(p[2]), y, 6, `rel open ${p[4]}`) + blob(x(p[3]), y, 6.5, `rel closed ${p[4]}`); o += `<rect x="${l}" y="${f(y - rh / 2)}" width="${f(W - l)}" height="${rh}" class="hit"${tip(`${p[0]} (${p[1]}): $${p[2]} in, $${p[3]} out per million tokens`)}/>` + T(x(p[3]) + 12, y + 4, `$${m2(p[2])} to $${m2(p[3])}`); });
    return svg(W, H, 'List prices per million tokens, input to output, on a log scale', u, s, o);
  };

  C.share = (D, W) => {
    const S = D.spend, H = 270, l = 40, r = 4, t = 26, b = 40, g = (W - l - r) / 3, bw = Math.min(70, g * 0.38), y = (v) => H - b - v / 65 * (H - t - b); let u = '', s = '', o = '';
    for (const v of [20, 40, 60]) u += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `${v}%`, { a: 'end' });
    const lab = { Anthropic: 'k2', OpenAI: 'k4', Google: 'k1' }; S.forEach((q, i) => { const x = l + g * (i + 0.5); s += box(x - bw - 1.5, y(q[1]), bw, H - b - y(q[1]), lab[q[0]] || 'k1', `${q[0]}, Menlo estimate: ${q[1]}%`); o += T(x - bw / 2 - 1, y(q[1]) - 8, `${q[1]}%`, { a: 'middle', c: 'lab strong halo' }); if (q[2] != null) { s += box(x + 1.5, y(q[2]), bw, H - b - y(q[2]), lab[q[0]] || 'k1', `${q[0]}, Ramp card and invoice data: ${q[2]}%`, { loose: true, gap: 3.6 }); o += T(x + bw / 2 + 1, y(q[2]) - 8, `${q[2]}%`, { a: 'middle', c: 'lab strong halo' }); } else o += T(x + bw / 2 + 4, H - b - 8, 'not read', { a: 'middle', c: 'hand' }); o += T(x, H - 16, q[0], { a: 'middle' }); });
    return svg(W, H, 'Share of business spending on AI models, two sources', u, s + base(l, W - r, H - b), o);
  };

  C.market = (D, W) => {
    const M = D.market.slice().sort((a, b) => a.off - b.off), rh = 33, l = 86, r = W < 480 ? 52 : 96, t = 24, H = t + rh * M.length + 8, x = (v) => W - r + v / 60 * (W - l - r); let s = '', o = '';
    const u = T(W - r, 14, '52-week high', { a: 'end', c: 'lab small' }) + T(W, 14, W < 480 ? 'P/S' : 'price to sales', { a: 'end', c: 'lab small' });
    M.forEach((m, i) => { const y = t + rh * (i + 0.5), h = 20, X = x(m.off); s += box(X, y - h / 2, W - r - X, h, m.kind === 'chip' ? 'c-sun' : 'c-key', `${m.name}: closed at $${m.close} on 22 December 2026, ${minus(m.off)}% from its 52-week high, ${m.ps} times sales`); o += T(0, y + 4, m.name) + T(X - 8, y + 4, `${minus(m.off)}%`, { a: 'end', c: 'lab strong' }) + T(W, y + 4, `${m.ps.toFixed(1)}x`, { a: 'end' }); });
    s += `<path d="${wob([[W - r, t], [W - r, H - 4]], 0.8)}" class="stroke c-ink" stroke-width="2"/>`;
    return svg(W, H, 'Distance from the 52-week high and price to sales on 22 December 2026', u, s, o);
  };

  // coloured in means spent, loosely hatched means guided or our own case
  C.scen = (D, W) => {
    const B = [['2023', 150, 'c-build'], ['2024', 245, 'c-build'], ['2025', 410, 'c-build'], ['2026', 730, 'c-build', 1], ['Bear', 657, 'c-build', 1], ['Base', 876, 'c-build', 1], ['Bull', 1022, 'c-build', 1]], H = 320, l = 72, r = 4, t = 28, b = 34, g = (W - l - r) / 7, bw = Math.min(72, g * 0.72), y = (v) => H - b - v / 1100 * (H - t - b); let u = '', s = '', o = '';
    for (const v of [250, 500, 750, 1000]) u += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `$${v.toLocaleString('en-US')}bn`, { a: 'end', c: W < 480 ? 'lab small' : 'lab' });
    u += L(l + g * 4, t - 10, l + g * 4, H - b, 'rule') + T(l + g * 4 + 6, t - 10, '2027, our cases', { c: 'hand' });
    B.forEach((q, i) => { const x = l + g * (i + 0.5); s += box(x - bw / 2, y(q[1]), bw, H - b - y(q[1]), q[2], `${q[0]}: $${q[1].toLocaleString('en-US')}bn`, { loose: !!q[3], edge: q[3] ? 2.4 : 1.7 }); o += T(x, y(q[1]) - 8, q[1].toLocaleString('en-US'), { a: 'middle', c: 'lab strong' }) + T(x, H - 12, q[0], { a: 'middle' }); });
    return svg(W, H, 'Big Four capital spending, actual, guided and our three cases for 2027', u, s + base(l, W - r, H - b), o);
  };

  // money in on the left, money promised on the right, line width in dollars
  C.flows = (D, W) => {
    const F = D.flows, small = W < 520, t = 40, H = small ? 520 : 500, nw = small ? 10 : 14, gap = small ? 16 : 18, k = (H - t - 10 - gap * 4) / F.out.reduce((a, b) => a + b[2], 0), pad = small ? 0 : 118, xs = [pad, W / 2 - nw / 2, W - pad - nw];
    const total = (rows, i) => { const m = new Map(); rows.forEach((r) => m.set(r[i], (m.get(r[i]) || 0) + r[2])); return m; };
    const place = (m, g) => { const o = {}; const sum = [...m.values()].reduce((a, b) => a + b, 0) * k + g * (m.size - 1); let y = t + (H - t - 10 - sum) / 2; for (const [n, v] of m) { o[n] = { y, h: v * k, a: y, b: y, v }; y += v * k + g; } return o; };
    const L0 = place(total(F.in, 0), small ? 54 : 48), M = place(total(F.out, 0), small ? 60 : 44), R0 = place(total(F.out, 1), gap), hue = { OpenAI: 'k4', Anthropic: 'k2' };
    for (const n in M) { const s = F.in.filter((r) => r[1] === n).reduce((a, r) => a + r[2], 0) * k; M[n].a = M[n].y + (M[n].h - s) / 2; }
    let s = '', o = T(xs[0], 14, 'Money in', { c: 'hand' }) + T(W / 2, 14, 'Labs', { a: 'middle', c: 'hand' }) + T(small ? W : xs[2] + nw, 14, small ? 'Promised' : 'Spending promised', { a: 'end', c: 'hand' });
    // a ribbon is coloured in by following its own curve, one stroke beside the next
    const band = (x0, y0, x1, y1, h, c, tp) => { const m = (x0 + x1) / 2, H1 = Math.max(1.5, h), n = Math.max(1, Math.round(H1 / 4.6)); let q = `<path d="M${f(x0)} ${f(y0)}C${f(m)} ${f(y0)} ${f(m)} ${f(y1)} ${f(x1)} ${f(y1)}V${f(y1 + H1)}C${f(m)} ${f(y1 + H1)} ${f(m)} ${f(y0 + H1)} ${f(x0)} ${f(y0 + H1)}Z" class="flow ${c}"/>`; for (let i = 0; i < n; i++) { const v = (i + 0.5) / n * H1, a = J(0.8), b = J(0.8); q += `<path d="M${f(x0)} ${f(y0 + v + a)}C${f(m + J(6))} ${f(y0 + v + b)} ${f(m + J(6))} ${f(y1 + v + a)} ${f(x1)} ${f(y1 + v + b)}" class="stroke ${c}" stroke-width="${f(Math.min(3.2, H1 / n * 0.66))}"/>`; } return `<g class="ribbon"${tip(tp)}>${q}</g>`; };
    for (const [a, b, v] of F.in) { s += band(xs[0] + nw, L0[a].b, xs[1], M[b].a, v * k, hue[b], `${a} into ${b}: $${v}bn of shares`); L0[a].b += v * k; M[b].a += v * k; }
    for (const [a, b, v] of F.out) { s += band(xs[1] + nw, M[a].b, xs[2], R0[b].b, v * k, hue[a], `${a} to ${b}: about $${v}bn promised`); M[a].b += v * k; R0[b].b += v * k; }
    const node = (n, q, x, side) => { const mid = q.y + q.h / 2, name = small ? n.replace('Seven suppliers', '7 suppliers') : n; s += colour(rect(x, q.y, nw, Math.max(3, q.h)), 'c-ink', { gap: 4, w: 4 });
      if (side === 'm') o += T(x + nw / 2, q.y - 9, name, { a: 'middle', c: 'lab strong halo' });
      else if (small) o += T(side === 'l' ? x : x + nw, q.y - 5, `${name} $${Math.round(q.v)}bn`, { a: side === 'l' ? 'start' : 'end', c: 'lab small strong halo' });
      else o += T(side === 'l' ? x - 9 : x + nw + 9, mid - 1, name, { a: side === 'l' ? 'end' : 'start', c: 'lab strong' }) + T(side === 'l' ? x - 9 : x + nw + 9, mid + 15, `$${Math.round(q.v)}bn`, { a: side === 'l' ? 'end' : 'start' }); };
    for (const n in L0) node(n, L0[n], xs[0], 'l'); for (const n in M) node(n, M[n], xs[1], 'm'); for (const n in R0) node(n, R0[n], xs[2], 'r');
    return svg(W, H, 'Money invested in OpenAI and Anthropic, and spending the two have promised', '', s, o);
  };

  // every chart starts from its own seed, so the drawing does not depend on what was drawn before it
  Object.keys(C).forEach((k) => { const draw = C[k]; C[k] = (...a) => { seed = [...k].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7); return draw(...a); }; });
  C.numeral = (v, h) => { seed = [...v].reduce((q, c) => Math.imul(q, 31) + c.charCodeAt(0) | 0, 90); const w = span(v, h) + h * .16; return `<svg viewBox="0 0 ${f(w)} ${f(h * 1.16)}" width="${f(w)}" height="${f(h * 1.16)}" aria-hidden="true"><g class="wax">${written(v, h * .08, h * 1.08, h, 'c-build')}</g></svg>`; };
  C.day = day; C.minus = minus; C.esc = esc;
  return C;
});
