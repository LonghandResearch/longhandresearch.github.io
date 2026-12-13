// A small seeded rough.js for the Outlook 2027 book: the crayon art and the redrawn charts.
//
// A port of the few rough.js calls the revision pack's src/draw.js makes (line, rectangle, polygon,
// circle, ellipse, arc, curve, path and their hachure, zigzag, cross-hatch and solid fills), with the
// same seeded generator and the same defaults, so a seed always gives the same stroke. The repo adds
// no packages, so this file stands in for rough.js.
// The Park and Miller generator rough.js seeds each shape with, so a seed always gives the same stroke.
class Random {
  constructor(seed) { this.seed = seed; }
  next() { return this.seed ? ((2 ** 31 - 1) & (this.seed = Math.imul(48271, this.seed))) / 2 ** 31 : Math.random(); }
}
const DEFAULTS = { maxRandomnessOffset: 2, roughness: 1, bowing: 1, stroke: '#000', strokeWidth: 1, curveTightness: 0, curveFitting: 0.95, curveStepCount: 9, fillStyle: 'hachure', fillWeight: -1, hachureAngle: -41, hachureGap: -1, seed: 0 };
const rnd = (o) => { if (!o.randomizer) o.randomizer = new Random(o.seed || 0); return o.randomizer.next(); };
const offset = (min, max, o, gain = 1) => o.roughness * gain * (rnd(o) * (max - min) + min);
const offsetOpt = (x, o, gain = 1) => offset(-x, x, o, gain);

function lineOps(x1, y1, x2, y2, o, move, overlay) {
  const lenSq = (x1 - x2) ** 2 + (y1 - y2) ** 2;
  const len = Math.sqrt(lenSq);
  const gain = len < 200 ? 1 : len > 500 ? 0.4 : -0.0016668 * len + 1.233334;
  let off = o.maxRandomnessOffset || 0;
  if (off * off * 100 > lenSq) off = len / 10;
  const half = off / 2;
  const diverge = 0.2 + rnd(o) * 0.2;
  let midX = (o.bowing * o.maxRandomnessOffset * (y2 - y1)) / 200;
  let midY = (o.bowing * o.maxRandomnessOffset * (x1 - x2)) / 200;
  midX = offsetOpt(midX, o, gain);
  midY = offsetOpt(midY, o, gain);
  const r = overlay ? () => offsetOpt(half, o, gain) : () => offsetOpt(off, o, gain);
  const ops = [];
  if (move) ops.push(['M', x1 + r(), y1 + r()]);
  ops.push(['C', midX + x1 + (x2 - x1) * diverge + r(), midY + y1 + (y2 - y1) * diverge + r(),
    midX + x1 + 2 * (x2 - x1) * diverge + r(), midY + y1 + 2 * (y2 - y1) * diverge + r(), x2 + r(), y2 + r()]);
  return ops;
}
const doubleLine = (x1, y1, x2, y2, o) => lineOps(x1, y1, x2, y2, o, true, false).concat(lineOps(x1, y1, x2, y2, o, true, true));
function linearPath(points, close, o) {
  const ops = [];
  for (let i = 0; i < points.length - 1; i++) ops.push(...doubleLine(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], o));
  if (close) { const a = points[points.length - 1], b = points[0]; ops.push(...doubleLine(a[0], a[1], b[0], b[1], o)); }
  return ops;
}
function curveOps(points, o) {
  const len = points.length, ops = [], s = 1 - o.curveTightness;
  if (len > 3) {
    ops.push(['M', points[1][0], points[1][1]]);
    for (let i = 1; i + 2 < len; i++) {
      const p = points[i];
      ops.push(['C', p[0] + (s * points[i + 1][0] - s * points[i - 1][0]) / 6, p[1] + (s * points[i + 1][1] - s * points[i - 1][1]) / 6,
        points[i + 1][0] + (s * p[0] - s * points[i + 2][0]) / 6, points[i + 1][1] + (s * p[1] - s * points[i + 2][1]) / 6,
        points[i + 1][0], points[i + 1][1]]);
    }
  } else if (len === 3) {
    ops.push(['M', points[1][0], points[1][1]], ['C', points[1][0], points[1][1], points[2][0], points[2][1], points[2][0], points[2][1]]);
  } else if (len === 2) ops.push(...doubleLine(points[0][0], points[0][1], points[1][0], points[1][1], o));
  return ops;
}
function curveWithOffset(points, off, o) {
  const ps = [];
  const jit = (p) => [p[0] + offsetOpt(off, o), p[1] + offsetOpt(off, o)];
  ps.push(jit(points[0]), jit(points[0]));
  for (let i = 1; i < points.length; i++) { ps.push(jit(points[i])); if (i === points.length - 1) ps.push(jit(points[i])); }
  return curveOps(ps, o);
}
function ellipsePoints(increment, cx, cy, rx, ry, off, overlap, o) {
  const core = [], all = [];
  const radOffset = offsetOpt(0.5, o) - Math.PI / 2;
  all.push([offsetOpt(off, o) + cx + 0.9 * rx * Math.cos(radOffset - increment), offsetOpt(off, o) + cy + 0.9 * ry * Math.sin(radOffset - increment)]);
  const end = Math.PI * 2 + radOffset - 0.01;
  for (let a = radOffset; a < end; a += increment) {
    const p = [offsetOpt(off, o) + cx + rx * Math.cos(a), offsetOpt(off, o) + cy + ry * Math.sin(a)];
    core.push(p); all.push(p);
  }
  all.push([offsetOpt(off, o) + cx + rx * Math.cos(radOffset + Math.PI * 2 + overlap * 0.5), offsetOpt(off, o) + cy + ry * Math.sin(radOffset + Math.PI * 2 + overlap * 0.5)]);
  all.push([offsetOpt(off, o) + cx + 0.98 * rx * Math.cos(radOffset + overlap), offsetOpt(off, o) + cy + 0.98 * ry * Math.sin(radOffset + overlap)]);
  all.push([offsetOpt(off, o) + cx + 0.9 * rx * Math.cos(radOffset + overlap * 0.5), offsetOpt(off, o) + cy + 0.9 * ry * Math.sin(radOffset + overlap * 0.5)]);
  return [all, core];
}
// Hachure: parallel strokes across the shape, found by turning it, scanning rows and turning the rows back.
function hachureLines(polygons, gap, angleDeg) {
  const a = (angleDeg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const rot = (p, k) => [p[0] * c - k * p[1] * s, k * p[0] * s + p[1] * c];
  const polys = polygons.map((poly) => poly.map((p) => rot(p, 1)));
  const ys = polys.flat().map((p) => p[1]);
  const lines = [];
  for (let y = Math.min(...ys) + gap / 2; y < Math.max(...ys); y += gap) {
    const xs = [];
    polys.forEach((poly) => poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      if ((p[1] <= y && q[1] > y) || (q[1] <= y && p[1] > y)) xs.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
    }));
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) lines.push([rot([xs[i], y], -1), rot([xs[i + 1], y], -1)]);
  }
  return lines;
}
function fillSets(polygons, o) {
  if (o.fillStyle === 'solid') {
    const ops = [];
    polygons.forEach((pts) => {
      const off = o.maxRandomnessOffset || 0;
      if (pts.length > 2) { ops.push(['M', pts[0][0] + offsetOpt(off, o), pts[0][1] + offsetOpt(off, o)]); for (let i = 1; i < pts.length; i++) ops.push(['L', pts[i][0] + offsetOpt(off, o), pts[i][1] + offsetOpt(off, o)]); }
    });
    return [{ type: 'fillPath', ops }];
  }
  const gap = Math.max(o.hachureGap < 0 ? o.strokeWidth * 4 : o.hachureGap, 0.1);
  let lines = hachureLines(polygons, gap, o.hachureAngle + 90);
  if (o.fillStyle === 'cross-hatch') lines = lines.concat(hachureLines(polygons, gap, o.hachureAngle + 180));
  if (o.fillStyle === 'zigzag') {
    const z = (Math.PI / 180) * o.hachureAngle, dx = gap * 0.5 * Math.cos(z), dy = gap * 0.5 * Math.sin(z);
    lines = lines.flatMap(([p, q]) => [[[p[0] - dx, p[1] + dy], q], [[p[0] + dx, p[1] - dy], q]]);
  }
  const ops = [];
  lines.forEach(([p, q]) => ops.push(...doubleLine(p[0], p[1], q[0], q[1], o)));
  return [{ type: 'fillSketch', ops }];
}
// Flattens an absolute M, L, C, Z path into points, for fills.
function parsePath(d) {
  const toks = d.match(/[MLCZ]|-?[\d.]+/g), segs = [];
  let i = 0, cmd = '';
  while (i < toks.length) {
    if (/[MLCZ]/.test(toks[i])) cmd = toks[i++];
    const n = { M: 2, L: 2, C: 6, Z: 0 }[cmd];
    segs.push([cmd, ...toks.slice(i, i + n).map(Number)]); i += n;
    if (cmd === 'Z') continue;
  }
  return segs;
}
function pathPoints(segs) {
  const pts = []; let cur = [0, 0];
  segs.forEach(([cmd, ...v]) => {
    if (cmd === 'M' || cmd === 'L') { cur = [v[0], v[1]]; pts.push(cur); }
    else if (cmd === 'C') {
      for (let k = 1; k <= 16; k++) {
        const t = k / 16, u = 1 - t;
        pts.push([u ** 3 * cur[0] + 3 * u * u * t * v[0] + 3 * u * t * t * v[2] + t ** 3 * v[4], u ** 3 * cur[1] + 3 * u * u * t * v[1] + 3 * u * t * t * v[3] + t ** 3 * v[5]]);
      }
      cur = [v[4], v[5]];
    }
  });
  return pts;
}
function generator(seed) {
  const base = { ...DEFAULTS, seed, roughness: 1.6, bowing: 1.2 };
  const opt = (o) => ({ ...base, ...o, randomizer: undefined });
  const shape = (o, outline, fillPolys) => {
    const sets = [];
    if (o.fill) sets.push(...fillSets(fillPolys, o));
    sets.push({ type: 'path', ops: outline });
    return { sets, o };
  };
  const ellipseShape = (x, y, w, h, o) => {
    const psq = Math.sqrt(Math.PI * 2 * Math.sqrt(((w / 2) ** 2 + (h / 2) ** 2) / 2));
    const steps = Math.ceil(Math.max(o.curveStepCount, (o.curveStepCount / Math.sqrt(200)) * psq));
    const inc = (Math.PI * 2) / steps;
    let rx = Math.abs(w / 2), ry = Math.abs(h / 2);
    const fitRand = 1 - o.curveFitting;
    rx += offsetOpt(rx * fitRand, o); ry += offsetOpt(ry * fitRand, o);
    const [ap1, core] = ellipsePoints(inc, x, y, rx, ry, 1, inc * offset(0.1, offset(0.4, 1, o), o), o);
    let ops = curveOps(ap1, o);
    const [ap2] = ellipsePoints(inc, x, y, rx, ry, 1.5, 0, o);
    ops = ops.concat(curveOps(ap2, o));
    const sets = [];
    if (o.fill) sets.push(...(o.fillStyle === 'solid' ? [{ type: 'fillPath', ops: curveOps(ap1, o) }] : fillSets([core], o)));
    sets.push({ type: 'path', ops });
    return { sets, o };
  };
  return {
    line: (x1, y1, x2, y2, o = {}) => { const q = opt(o); return shape(q, doubleLine(x1, y1, x2, y2, q), []); },
    rectangle: (x, y, w, h, o = {}) => { const q = opt(o); const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; return shape(q, linearPath(pts, true, q), [pts]); },
    polygon: (pts, o = {}) => { const q = opt(o); return shape(q, linearPath(pts, true, q), [pts]); },
    ellipse: (x, y, w, h, o = {}) => ellipseShape(x, y, w, h, opt(o)),
    circle: (x, y, d, o = {}) => ellipseShape(x, y, d, d, opt(o)),
    curve: (pts, o = {}) => {
      const q = opt(o);
      const ops = curveWithOffset(pts, 1 * (1 + q.roughness * 0.2), q);
      const q2 = { ...q, randomizer: undefined, seed: q.seed ? q.seed + 1 : q.seed };
      return { sets: [{ type: 'path', ops: ops.concat(curveWithOffset(pts, 1.5 * (1 + q.roughness * 0.22), q2)) }], o: q };
    },
    arc: (x, y, w, h, start, stop, closed, o = {}) => {
      const q = opt(o);
      let rx = Math.abs(w / 2), ry = Math.abs(h / 2);
      rx += offsetOpt(rx * 0.01, q); ry += offsetOpt(ry * 0.01, q);
      let s0 = start, s1 = stop;
      while (s0 < 0) { s0 += Math.PI * 2; s1 += Math.PI * 2; }
      if (s1 - s0 > Math.PI * 2) { s0 = 0; s1 = Math.PI * 2; }
      const inc = Math.min(Math.PI / q.curveStepCount, (s1 - s0) / 2);
      const arcOps = (off) => {
        const rad = s0 + offsetOpt(0.1, q), pts = [[offsetOpt(off, q) + x + 0.9 * rx * Math.cos(rad - inc), offsetOpt(off, q) + y + 0.9 * ry * Math.sin(rad - inc)]];
        for (let a = rad; a <= s1; a += inc) pts.push([offsetOpt(off, q) + x + rx * Math.cos(a), offsetOpt(off, q) + y + ry * Math.sin(a)]);
        pts.push([x + rx * Math.cos(s1), y + ry * Math.sin(s1)], [x + rx * Math.cos(s1), y + ry * Math.sin(s1)]);
        return curveOps(pts, q);
      };
      return { sets: [{ type: 'path', ops: arcOps(1).concat(arcOps(1.5)) }], o: q };
    },
    path: (d, o = {}) => {
      const q = opt(o), segs = parsePath(d), ops = [];
      let cur = [0, 0], first = [0, 0];
      segs.forEach(([cmd, ...v]) => {
        if (cmd === 'M') { const ro = q.maxRandomnessOffset || 0; ops.push(['M', v[0] + offsetOpt(ro, q), v[1] + offsetOpt(ro, q)]); cur = [v[0], v[1]]; first = cur; }
        else if (cmd === 'L') { ops.push(...doubleLine(cur[0], cur[1], v[0], v[1], q)); cur = [v[0], v[1]]; }
        else if (cmd === 'C') {
          const ros = [q.maxRandomnessOffset || 1, (q.maxRandomnessOffset || 1) + 0.3];
          for (let k = 0; k < 2; k++) {
            ops.push(k === 0 ? ['M', cur[0], cur[1]] : ['M', cur[0] + offsetOpt(ros[0], q), cur[1] + offsetOpt(ros[0], q)]);
            const f = [v[4] + offsetOpt(ros[k], q), v[5] + offsetOpt(ros[k], q)];
            ops.push(['C', v[0] + offsetOpt(ros[k], q), v[1] + offsetOpt(ros[k], q), v[2] + offsetOpt(ros[k], q), v[3] + offsetOpt(ros[k], q), f[0], f[1]]);
          }
          cur = [v[4], v[5]];
        } else if (cmd === 'Z') { ops.push(...doubleLine(cur[0], cur[1], first[0], first[1], q)); cur = first; }
      });
      return shape(q, ops, [pathPoints(segs)]);
    },
  };
}
const f1 = (n) => Math.round(n * 10) / 10;
const opsToD = (ops) => ops.map(([c, ...v]) => c + v.map(f1).join(' ')).join('');
function toPaths(_gen, drawable) {
  const o = drawable.o;
  return drawable.sets.map((s) => {
    if (s.type === 'fillPath') return `<path d="${opsToD(s.ops)}" stroke="none" stroke-width="0" fill="${o.fill}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (s.type === 'fillSketch') return `<path d="${opsToD(s.ops)}" stroke="${o.fill}" stroke-width="${o.fillWeight < 0 ? o.strokeWidth / 2 : o.fillWeight}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    return `<path d="${opsToD(s.ops)}" stroke="${o.stroke}" stroke-width="${o.strokeWidth}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
}
export { generator, toPaths, f1 };
