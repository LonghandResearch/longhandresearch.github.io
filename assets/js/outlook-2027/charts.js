/* Longhand Outlook 2027: small SVG chart kit for the "ranges" edition.
   No dependencies. Every chart is redrawn when its container changes width, carries a
   hover layer, and leaves its numbers to a table built beside it. Marks follow the
   house specs: 2px lines, bars of at most 24px with 4px rounded data ends, hairline grid,
   rings in the surface colour around dots. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const MINUS = '−';

  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs || {}) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function text(parent, x, y, str, attrs) {
    const t = el('text', Object.assign({ x, y }, attrs || {}), parent);
    t.textContent = str;
    return t;
  }

  // Numbers: true minus sign, thousands separators, fixed decimals
  function num(v, d = 0) {
    if (v === null || v === undefined || Number.isNaN(v)) return 'n/a';
    const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    return (v < 0 && Number(s.replace(/,/g, '')) !== 0 ? MINUS : '') + s;
  }
  function pct(v, d = 1, signed = false) {
    if (v === null || v === undefined || Number.isNaN(v)) return 'n/a';
    const s = num(v * 100, d) + '%';
    return signed && v > 0 ? '+' + s : s;
  }
  function signed(v, d = 1, unit = '') {
    const s = num(v, d) + unit;
    return v > 0 ? '+' + s : s;
  }

  function linear(d0, d1, r0, r1) {
    const f = (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
    f.domain = [d0, d1]; f.range = [r0, r1];
    f.invert = (p) => d0 + ((p - r0) / (r1 - r0)) * (d1 - d0);
    return f;
  }
  function logScale(d0, d1, r0, r1) {
    const l = linear(Math.log(d0), Math.log(d1), r0, r1);
    const f = (v) => l(Math.log(v));
    f.domain = [d0, d1]; f.range = [r0, r1];
    return f;
  }
  function niceStep(span, count) {
    const raw = span / Math.max(count, 1);
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const m = raw / p;
    return (m >= 5 ? 10 : m >= 2 ? 5 : m >= 1 ? 2 : 1) * p;
  }
  function ticks(lo, hi, count = 5) {
    const step = niceStep(hi - lo, count);
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }
  function extent(values, pad = 0) {
    const v = values.filter((x) => x !== null && Number.isFinite(x));
    let lo = Math.min(...v), hi = Math.max(...v);
    const span = hi - lo || Math.abs(hi) || 1;
    return [lo - span * pad, hi + span * pad];
  }
  function path(points) {
    let d = '', pen = false;
    for (const p of points) {
      if (!p || p[0] === null || p[1] === null || !Number.isFinite(p[1])) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1);
      pen = true;
    }
    return d;
  }
  // A bar with 4px rounded data end and a square baseline; horizontal or vertical
  function bar(parent, x0, x1, y, h, attrs, horizontal = true) {
    const r = 4;
    let d;
    if (horizontal) {
      const right = x1 >= x0;
      const a = Math.min(x0, x1), b = Math.max(x0, x1), w = b - a, rr = Math.min(r, w / 2, h / 2);
      d = right
        ? `M${a},${y}H${b - rr}Q${b},${y} ${b},${y + rr}V${y + h - rr}Q${b},${y + h} ${b - rr},${y + h}H${a}Z`
        : `M${b},${y}H${a + rr}Q${a},${y} ${a},${y + rr}V${y + h - rr}Q${a},${y + h} ${a + rr},${y + h}H${b}Z`;
    } else {
      // x0 = left, x1 = width, y = baseline, h = value position
      const up = h <= y;
      const top = Math.min(y, h), bot = Math.max(y, h), ht = bot - top, rr = Math.min(r, x1 / 2, ht / 2);
      d = up
        ? `M${x0},${bot}V${top + rr}Q${x0},${top} ${x0 + rr},${top}H${x0 + x1 - rr}Q${x0 + x1},${top} ${x0 + x1},${top + rr}V${bot}Z`
        : `M${x0},${top}V${bot - rr}Q${x0},${bot} ${x0 + rr},${bot}H${x0 + x1 - rr}Q${x0 + x1},${bot} ${x0 + x1},${bot - rr}V${top}Z`;
    }
    return el('path', Object.assign({ d }, attrs, { class: ['mark', attrs && attrs.class].filter(Boolean).join(' ') }), parent);
  }

  // Tooltip bound to a chart container
  function tooltip(container) {
    let tip = container.querySelector('.o-tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'o-tip'; tip.setAttribute('role', 'status'); container.appendChild(tip); }
    return {
      show(html, x, y) {
        tip.innerHTML = html;
        tip.classList.add('show');
        const cw = container.clientWidth, tw = tip.offsetWidth, th = tip.offsetHeight;
        let left = x + 14, top = y - th - 10;
        if (left + tw > cw) left = x - tw - 14;
        if (left < 0) left = 0;
        if (top < 0) top = y + 16;
        tip.style.left = left + 'px'; tip.style.top = top + 'px';
      },
      // A hidden tip still counts towards page width, so park it in the chart's corner
      hide() { tip.classList.remove('show'); tip.style.left = '0px'; tip.style.top = '0px'; },
    };
  }
  function row(label, value, color) {
    return `<div class="row"><span>${color ? `<i class="sw" style="background:${color}"></i>` : ''}${label}</span><span>${value}</span></div>`;
  }

  // Draw now and again whenever the width changes
  const mounted = [];
  function mount(container, draw) {
    let last = 0, raf = 0;
    const run = (force) => {
      const w = Math.round(container.clientWidth);
      if (!w || (w === last && force !== true)) return;
      last = w;
      const keepTip = container.querySelector('.o-tip');
      container.querySelectorAll('svg, .loading').forEach((n) => n.remove());
      draw(w, container);
      if (keepTip) container.appendChild(keepTip);
    };
    run();
    mounted.push(() => run(true));
    if ('ResizeObserver' in window) new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); }).observe(container);
  }
  function svgIn(container, w, h, label) {
    return el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: 'img', 'aria-label': label }, container);
  }

  // A table from header and rows, put in a details element
  function table(details, head, rows, caption) {
    if (!details) return;
    const box = details.querySelector('.scroll') || details;
    const t = document.createElement('table');
    if (caption) { const c = t.createCaption(); c.textContent = caption; }
    const th = t.createTHead().insertRow();
    head.forEach((h) => { const c = document.createElement('th'); c.scope = 'col'; c.textContent = h; th.appendChild(c); });
    const tb = t.createTBody();
    rows.forEach((r) => { const tr = tb.insertRow(); r.forEach((v) => { tr.insertCell().textContent = v; }); });
    box.replaceChildren(t);
  }

  // Horizontal axis with gridlines up the plot
  function xAxis(g, x, tickVals, y0, y1, fmt, opts = {}) {
    const ax = el('g', { class: 'grid' }, g);
    tickVals.forEach((v) => {
      el('line', { x1: x(v), x2: x(v), y1: y0, y2: y1 }, ax);
      text(g, x(v), y1 + 17, fmt(v), { 'text-anchor': 'middle' });
    });
    if (opts.base !== undefined) el('line', { x1: x.range[0], x2: x.range[1], y1: opts.base, y2: opts.base, class: 'ref' }, g);
  }
  function yAxis(g, y, tickVals, x0, x1, fmt) {
    const ax = el('g', { class: 'grid' }, g);
    tickVals.forEach((v) => {
      el('line', { x1: x0, x2: x1, y1: y(v), y2: y(v) }, ax);
      text(g, x0 - 8, y(v) + 4, fmt(v), { 'text-anchor': 'end' });
    });
  }

  // Crayon marks: the same paper-tooth filters the crayon weekly editions use, under ids of this page's own.
  // Bars and areas take the wide grain, lines and dots the finer one. Values and labels are never filtered.
  // The line filter covers the whole chart because a straight level line has a box of zero height.
  function crayonDefs() {
    if (document.getElementById('o-crayon-defs')) return;
    const f = (id, freq, seed, slope, wob, scale, box) => `<filter id="${id}" ${box} color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}" result="tooth"/><feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 1.9" result="grain"/><feComposite in="SourceGraphic" in2="grain" operator="in" result="speckle"/><feComponentTransfer in="SourceGraphic" result="base"><feFuncA type="linear" slope="${slope}"/></feComponentTransfer><feMerge result="crayon"><feMergeNode in="base"/><feMergeNode in="speckle"/></feMerge><feTurbulence type="fractalNoise" baseFrequency="${wob}" numOctaves="1" seed="3" result="wobble"/><feDisplacementMap in="crayon" in2="wobble" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    document.body.insertAdjacentHTML('beforeend', '<svg id="o-crayon-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute">'
      + f('o-crayon', 0.75, 11, 0.55, 0.04, 2.4, 'x="-3%" y="-12%" width="106%" height="124%"')
      + f('o-crayon-line', 0.35, 7, 0.6, 0.05, 3, 'filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"')
      + '</svg>');
  }
  if (document.body) crayonDefs(); else document.addEventListener('DOMContentLoaded', crayonDefs);

  // Colours are read from CSS when a chart is drawn, so a theme change redraws everything
  const redrawAll = () => mounted.forEach((f) => f());
  new MutationObserver(redrawAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  window.OutlookCharts = { redrawAll, el, text, num, pct, signed, linear, logScale, ticks, extent, path, bar, tooltip, row, mount, svgIn, table, xAxis, yAxis, MINUS };
})();
