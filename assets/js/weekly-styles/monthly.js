/* Monthly edition style for the shared weekly renderer ("style": "monthly").
   Adds four blocks: unitScrolly (one square per IHSG stock), marketScrolly (rebased index lines),
   marketBoard (one card per market) and explorer (the reader's view against the edition's paths).
   It never supplies market facts: every value comes from the edition's observations. */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MINUS = '−';
  const fmt = (v, d = 2) => (v < 0 ? MINUS : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (v, d = 2) => (v > 0 ? '+' : '') + fmt(v, d) + '%';
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rgb = (c) => {
    if (c.startsWith('#')) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
    const m = c.match(/-?\d*\.?\d+/g) || [];
    if (c.startsWith('color(')) return m.slice(0, 3).map((v) => Math.round(Number(v) * 255)); // color(srgb r g b), channels 0 to 1
    return m.length >= 3 ? m.slice(0, 3).map(Number) : [128, 128, 128];
  };
  const css = (c) => { const [r, g, b] = rgb(c); return `rgb(${r},${g},${b})`; };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(',')})`; };
  let seed = 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Custom properties can hold var() chains or color-mix(), so each colour is resolved through a probe
  // element to a plain rgb() string the canvas and the mixer can use.
  function resolve(root, name) {
    const probe = document.createElement('span');
    probe.style.cssText = `position:absolute;visibility:hidden;color:var(${name})`;
    root.appendChild(probe); const c = getComputedStyle(probe).color; probe.remove();
    return css(c);
  }
  function palette(root) {
    return { up: resolve(root, '--mo-up'), down: resolve(root, '--mo-down'), flat: resolve(root, '--mo-flat'), ink: resolve(root, '--mo-ink'), blue: resolve(root, '--mo-blue'), paper: resolve(root, '--mo-paper') };
  }
  function fit(cv) {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }
  function tile(ctx, x, y, s, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, s, s, Math.max(1, s * 0.14)) : ctx.rect(x, y, s, s); ctx.fill();
    ctx.globalAlpha = 1;
  }

  let toothPattern = null;
  function tooth(ctx) {
    if (toothPattern) return toothPattern;
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${0.12 + rand() * 0.3})`; const r = rand() * 0.9 + 0.3; x.beginPath(); x.arc(rand() * 96, rand() * 96, r, 0, 7); x.fill(); }
    return (toothPattern = ctx.createPattern(c, 'repeat'));
  }

  // ---------- Blocks: markup only. Behaviour is attached in enhance(). ----------
  function steps(block) {
    return block.steps.map((s, i) => `<article class="mo-step" data-step="${i}">${i === 0 && block.kicker ? `<p class="mo-step-kicker">${esc(block.kicker)}</p>` : ''}<h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></article>`).join('');
  }
  // block.units names the observations to draw (default "units"): rows of [ticker, points, price change, foreign].
  function unitScrolly(block, data) {
    const key = block.units || 'units', u = data.observations[key], label = block.pointsLabel || 'IHSG points';
    const rows = [...u.rows].sort((a, b) => b[1] - a[1]);
    const table = `<details class="weekly-data-detail mo-detail"><summary>View all ${u.rows.length} stocks</summary><div class="market-table-wrap" role="region" aria-label="Every stock, ${esc(label)} and price change" tabindex="0"><table class="market-table"><thead><tr><th scope="col">Stock</th><th scope="col">${esc(label)}</th><th scope="col">Price change</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th><td>${fmt(r[1], 3)}</td><td>${r[2] === null ? 'n/a' : pct(r[2])}</td></tr>`).join('')}</tbody></table></div></details>`;
    return `<div class="mo-scrolly mo-units" data-mo-units data-mo-block="${esc(JSON.stringify({ units: key, highlight: block.highlight || [], steps: block.steps.map((s) => s.state) }))}"><div class="mo-stage"><canvas class="mo-canvas" role="img" aria-label="${esc(block.alt || 'One square per IHSG stock')}"></canvas><div class="mo-legend" data-mo-legend></div></div><div class="mo-steps">${steps(block)}</div></div>${table}`;
  }
  function marketScrolly(block, data) {
    const m = data.observations.markets;
    const rows = m.map((k) => [k.name, k.index, ...k.rebased.map((p) => fmt(p.value, 2))]);
    const head = ['Market', 'Index', ...m[0].rebased.map((p) => p.label)];
    const table = `<details class="weekly-data-detail mo-detail"><summary>View the rebased readings</summary><div class="market-table-wrap" role="region" aria-label="Rebased index readings" tabindex="0"><table class="market-table"><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    return `<div class="mo-scrolly mo-lines" data-mo-lines data-mo-block="${esc(JSON.stringify({ steps: block.steps.map((s) => s.show) }))}"><div class="mo-stage"><svg class="mo-svg" role="img" aria-label="${esc(block.alt || 'Stock indices rebased to 100')}"></svg></div><div class="mo-steps">${steps(block)}</div></div>${table}${block.note ? `<p class="figure-note">${esc(block.note)}</p>` : ''}`;
  }
  function marketBoard(block, data) {
    const m = [...data.observations.markets].sort((a, b) => b.monthPct - a.monthPct);
    // One vertical range for every sparkline, so a small move looks small next to a large one.
    const allV = m.flatMap((k) => k.rebased.map((p) => p.value)), lo = Math.min(...allV), hi = Math.max(...allV);
    return `<figure class="research-figure mo-board-fig"><figcaption><span class="figure-label">${esc(block.label || 'DATA')}</span><h3>${esc(block.title || '')}</h3></figcaption><div class="mo-board">${m.map((k) => {
      const vals = k.rebased.map((p) => p.value);
      const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 100},${34 - ((v - lo) / (hi - lo || 1)) * 30}`).join(' ');
      const fx = k.fx ? `${k.fx.pair.split(' ')[0]} ${k.fx.movePct > 0 ? 'weaker' : k.fx.movePct < 0 ? 'stronger' : 'flat'} ${fmt(Math.abs(k.fx.movePct))}%${k.fx.toDate ? ` to ${esc(k.fx.toLabel)}` : ''}` : 'Dollar market';
      const usd = k.usdPct !== undefined && k.usdPct !== null ? `In dollars ${pct(k.usdPct)}` : '';
      const also = (k.also || []).map((a) => `${esc(a.index)} ${pct(a.pct)}${a.toDate < k.rebased.at(-1).date ? ` to ${esc(a.toLabel)}` : ''}`).join('<br>');
      return `<article class="mo-card ${k.monthPct >= 0 ? 'is-up' : 'is-down'}"><p class="mo-card-name">${esc(k.name)}</p><p class="mo-card-index">${esc(k.index)}</p><p class="mo-card-value" data-mo-count="${k.monthPct}">${pct(k.monthPct)}</p><p class="mo-card-sub">${fx}<br>${usd}</p>${also ? `<p class="mo-card-also">${also}</p>` : ''}<svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" vector-effect="non-scaling-stroke"/></svg></article>`;
    }).join('')}</div>${block.note ? `<p class="figure-note">${esc(block.note)}</p>` : ''}</figure>`;
  }
  function explorer(block) {
    const controls = block.controls.map((c) => `<fieldset class="mo-control"><legend>${esc(c.label)}</legend><div class="mo-seg"><span class="mo-thumb" aria-hidden="true"></span>${c.options.map((o, i) => `<input type="radio" name="mo-${esc(c.id)}" id="mo-${esc(c.id)}-${i}" value="${esc(o)}"${i === (c.start ?? 1) ? ' checked' : ''}><label for="mo-${esc(c.id)}-${i}">${esc(o)}</label>`).join('')}</div></fieldset>`).join('');
    const rules = block.paths.map((p) => `<li><strong>${esc(p.name)}</strong>: ${block.controls.map((c) => `${esc(c.short || c.label)} ${esc(p.needs[c.id]).toLowerCase()}`).join(', ')}</li>`).join('');
    return `<div class="mo-explorer" data-mo-explorer data-mo-block="${esc(JSON.stringify(block))}"><form class="mo-controls" onsubmit="return false">${controls}</form><div class="mo-result" aria-live="polite" data-mo-result></div></div><details class="weekly-data-detail mo-detail"><summary>How the explorer matches a view</summary><p class="figure-note">${esc(block.method)}</p><ul class="mo-rules">${rules}</ul></details>`;
  }

  // ---------- Behaviour ----------
  function watch(scope, onStep) {
    const list = [...scope.querySelectorAll('.mo-step')];
    let current = -1, queued = false;
    const check = () => {
      queued = false;
      const line = innerHeight * (innerWidth < 900 ? 0.74 : 0.62);
      let idx = 0; list.forEach((s, i) => { if (s.getBoundingClientRect().top < line) idx = i; });
      if (idx === current) return; current = idx;
      list.forEach((s, i) => s.classList.toggle('is-active', i === idx)); onStep(idx);
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(check); } }, { passive: true });
    addEventListener('resize', () => { current = -1; check(); });
    check();
  }

  function units(root, data) {
    const cv = root.querySelector('canvas'), legend = root.querySelector('[data-mo-legend]');
    const cfg = JSON.parse(root.dataset.moBlock);
    let P = palette(root);
    let g = fit(cv);
    const st = data.observations[cfg.units || 'units'].rows.map((r) => ({ t: r[0], p: r[1], r: r[2], f: r[3] }));
    const maxRet = 25; // colour saturates at a 25% move so a few outliers do not wash out the rest
    const colorOf = (s) => (s.r === null || s.r === 0) ? P.flat : mix(P.flat, s.r > 0 ? P.up : P.down, 0.45 + 0.55 * Math.sqrt(Math.min(1, Math.abs(s.r) / maxRet)));
    const shuffled = st.map((s) => [rand(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const byPoints = [...st].sort((a, b) => b.p - a.p);
    const byReturn = [...st].sort((a, b) => (b.r ?? 0) - (a.r ?? 0));
    const highlight = new Set(cfg.highlight);
    const maxPts = Math.max(...st.map((s) => Math.abs(s.p))) || 1;
    const fTop = new Set([...st].filter((s) => s.f !== null).sort((a, b) => Math.abs(b.f) - Math.abs(a.f)).slice(0, 12).map((s) => s.t));
    let state = null, animStart = 0;
    st.forEach((s) => Object.assign(s, { x: g.w / 2, y: g.h / 2, a: 0, col: P.flat, ring: 0, s: 8 }));
    // Leave room above the grid for the ticker labels of the leaders and foreign steps.
    const area = () => g.w > 900 ? (() => { const x = Math.max(g.w * 0.42, Math.min(96, Math.max(18, innerWidth * 0.06)) + 420 + 28); return { x, y: g.h * 0.1 + 24, w: g.w * 0.96 - x, h: g.h * 0.8 - 70 }; })() : { x: g.w * 0.04, y: g.h * 0.04 + 46, w: g.w * 0.92, h: g.h * 0.84 - 96 };
    function layout(order) {
      const a = area(), n = order.length, cols = Math.ceil(Math.sqrt(n * a.w / a.h)), size = Math.min(a.w / cols, a.h / Math.ceil(n / cols));
      const s = size - Math.max(1.5, size * 0.16), rows = Math.ceil(n / cols), ox = a.x + (a.w - cols * size) / 2, oy = a.y + (a.h - rows * size) / 2;
      order.forEach((k, i) => { k.tx = ox + (i % cols) * size; k.ty = oy + Math.floor(i / cols) * size; k.ts = s; });
    }
    function legendFor(name) {
      const sw = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
      if (name === 'grid') return '';
      if (name === 'foreign') return sw(P.ink, 'Large foreign selling, estimate') + sw(P.blue, 'Large foreign buying, estimate');
      const flat = st.some((s) => s.r === null || s.r === 0);
      if (name === 'leaders') return sw(P.up, 'Rose') + sw(P.down, 'Fell') + '<span>Labelled: named in the text</span>';
      return sw(P.up, 'Rose') + (flat ? sw(P.flat, 'Unchanged') : '') + sw(P.down, 'Fell');
    }
    function set(i) {
      const name = cfg.steps[i] || 'grid'; if (name === state) return; state = name;
      layout(name === 'sorted' || name === 'leaders' || name === 'foreign' ? byPoints : name === 'byReturn' ? byReturn : shuffled);
      for (const s of st) {
        s.ta = 1; s.tcol = name === 'grid' ? P.flat : colorOf(s); s.tring = 0;
        // Sorted by points: fade each square by how much it did, so the few that did most of the work stand out.
        if (name === 'sorted') s.ta = 0.18 + 0.82 * Math.sqrt(Math.abs(s.p) / maxPts);
        if (name === 'leaders' && !highlight.has(s.t)) s.ta = 0.14;
        if (name === 'foreign') { if (fTop.has(s.t)) s.tring = s.f < 0 ? -1 : 1; else s.ta = 0.16; }
      }
      legend.innerHTML = legendFor(name); legend.classList.toggle('is-on', name !== 'grid');
      if (reduce) { st.forEach((s) => Object.assign(s, { x: s.tx, y: s.ty, a: s.ta, col: s.tcol, ring: s.tring, s: s.ts })); draw(); return; }
      animStart = performance.now(); const a = area();
      st.forEach((s, k) => { s.from = { x: s.x, y: s.y, a: s.a, col: s.col, s: s.s }; s.delay = name === 'grid' ? (k % 50) * 8 + Math.floor(k / 50) * 20 : (s.tx - a.x) * 0.45 + rand() * 120; });
      requestAnimationFrame(step);
    }
    function step(now) {
      let busy = false;
      for (const s of st) {
        const k = Math.min(1, Math.max(0, (now - animStart - s.delay) / 760)); if (k < 1) busy = true; const e = ease(k);
        s.x = lerp(s.from.x, s.tx, e); s.y = lerp(s.from.y, s.ty, e); s.a = lerp(s.from.a, s.ta, e); s.s = lerp(s.from.s, s.ts, e);
        s.col = k > 0.5 ? s.tcol : s.from.col; s.ring = s.tring;
      }
      draw(); if (busy) requestAnimationFrame(step);
    }
    function draw() {
      g.ctx.clearRect(0, 0, g.w, g.h);
      for (const s of st) {
        tile(g.ctx, s.x, s.y, s.s, s.col, s.a);
        if (s.ring && s.a > 0.5) { g.ctx.lineWidth = Math.max(2, s.s * 0.22); g.ctx.strokeStyle = s.ring < 0 ? P.ink : P.blue; g.ctx.setLineDash(s.ring > 0 ? [3, 2] : []); g.ctx.strokeRect(s.x - 1.5, s.y - 1.5, s.s + 3, s.s + 3); g.ctx.setLineDash([]); }
      }
      // Crayon tooth: knock tiny specks out of the paint, like wax on rough paper. Values stay in the text.
      g.ctx.save(); g.ctx.globalCompositeOperation = 'destination-out'; g.ctx.fillStyle = tooth(g.ctx); g.ctx.fillRect(0, 0, g.w, g.h); g.ctx.restore();
      if (state === 'leaders' || state === 'foreign') {
        const named = state === 'leaders' ? byPoints.filter((s) => highlight.has(s.t)) : byPoints.filter((s) => fTop.has(s.t));
        // Labels go above squares in the top half of the grid and below those in the bottom half, off the grid.
        const a = area(), mid = a.y + a.h / 2, top = named.filter((s) => s.y < mid), low = named.filter((s) => s.y >= mid);
        const bottom = Math.max(...st.map((s) => s.y + s.s));
        g.ctx.font = '600 12px "Libre Franklin", system-ui, sans-serif'; g.ctx.fillStyle = P.ink;
        top.forEach((s, i) => { const y = s.y - 6 - (i % 3) * 15; g.ctx.textBaseline = 'bottom'; g.ctx.globalAlpha = 0.45; g.ctx.fillRect(s.x + s.s / 2, y, 1, s.y - y); g.ctx.globalAlpha = 1; g.ctx.fillText(s.t, s.x, y); });
        low.forEach((s, i) => { const y = bottom + 8 + (i % 3) * 15; g.ctx.textBaseline = 'top'; g.ctx.globalAlpha = 0.45; g.ctx.fillRect(s.x + s.s / 2, s.y + s.s, 1, y - s.y - s.s); g.ctx.globalAlpha = 1; g.ctx.fillText(s.t, s.x, y); });
      }
    }
    watch(root, set);
    const redo = () => { const n = state; state = null; set(Math.max(0, cfg.steps.indexOf(n))); };
    addEventListener('resize', () => { g = fit(cv); redo(); });
    // The theme switch changes the colour variables. Read them again and recolour the current step.
    document.addEventListener('longhand:theme', () => requestAnimationFrame(() => { P = palette(root); redo(); }));
  }

  function lines(root, data) {
    const svg = root.querySelector('svg'), ns = 'http://www.w3.org/2000/svg', cfg = JSON.parse(root.dataset.moBlock);
    // The drawing takes the size of its box, so its text shows at the CSS size instead of being scaled down.
    const box = svg.getBoundingClientRect(), narrow = innerWidth < 900;
    const W = Math.round(box.width) || (narrow ? Math.round(innerWidth * 0.96) : 900), H = Math.round(box.height) || (narrow ? 470 : 560);
    const m = narrow ? { l: 34, r: 118, t: 16, b: 30 } : { l: 52, r: 160, t: 20, b: 40 };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.classList.toggle('is-narrow', narrow);
    const markets = data.observations.markets;
    const colors = markets.map((k, i) => `var(--mo-line-${i + 1}, var(--mo-ink))`);
    const all = markets.flatMap((k) => k.rebased.map((p) => p.value));
    const lo = Math.floor(Math.min(...all) / 5) * 5, hi = Math.ceil(Math.max(...all) / 5) * 5, n = markets[0].rebased.length;
    // Points sit at their dates, so the one-day step from 27 to 30 November is drawn one day wide.
    const day = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5, d0 = day(markets[0].rebased[0].date), d1 = day(markets[0].rebased[n - 1].date);
    const X = (i) => m.l + ((day(markets[0].rebased[i].date) - d0) / (d1 - d0 || 1)) * (W - m.l - m.r), Y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);
    const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    const axis = el('g', { class: 'mo-axis' });
    for (let v = lo; v <= hi; v += 5) { el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, axis); el('text', { x: m.l - 10, y: Y(v) + 4, 'text-anchor': 'end' }, axis).textContent = v; }
    // Date labels: each one is kept only if it clears the last one drawn, and the last date always shows.
    const endLab = el('text', { x: X(n - 1), y: H - 10, 'text-anchor': 'end' }, axis); endLab.textContent = markets[0].rebased[n - 1].label;
    const endLeft = X(n - 1) - endLab.getComputedTextLength();
    let lastRight = -Infinity;
    markets[0].rebased.slice(0, -1).forEach((p, i) => {
      const lab = el('text', { x: X(i), y: H - 10, 'text-anchor': 'middle' }, axis); lab.textContent = p.label;
      const w = lab.getComputedTextLength(), l = X(i) - w / 2, r = X(i) + w / 2;
      if (l < lastRight + 8 || r + 8 > endLeft) lab.remove(); else lastRight = r;
    });
    el('line', { x1: m.l, x2: W - m.r, y1: Y(100), y2: Y(100), class: 'mo-base' });
    const series = markets.map((k, i) => {
      const g = el('g', { class: 'mo-series is-off' });
      const path = el('path', { d: k.rebased.map((p, j) => `${j ? 'L' : 'M'}${X(j).toFixed(1)},${Y(p.value).toFixed(1)}`).join(''), style: `stroke:${colors[i]}` }, g);
      el('circle', { cx: X(n - 1), cy: Y(k.rebased[n - 1].value), r: 4.5, style: `fill:${colors[i]}` }, g);
      const lab = el('text', { x: X(n - 1) + 10, y: Y(k.rebased[n - 1].value) + 4, class: 'mo-end' }, g);
      lab.textContent = `${narrow ? (k.short || k.index) : k.index} ${pct(k.monthPct, 1)}`;
      const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
      return { k, g, path, lab, drawn: false };
    });
    const ys = series.map((s) => ({ s, y: Y(s.k.rebased[n - 1].value) + 4 })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ys.length; i++) if (ys[i].y - ys[i - 1].y < 16) ys[i].y = ys[i - 1].y + 16;
    ys.forEach(({ s, y }) => s.lab.setAttribute('y', y));
    watch(root, (i) => {
      const show = cfg.steps[i] || 'all';
      series.forEach((s) => {
        const on = show === 'all' || (Array.isArray(show) ? show.includes(s.k.id) : false) || series.slice(0, series.findIndex((x) => x.k.id === show) + 1).includes(s);
        const focus = show === 'all' || (Array.isArray(show) ? show.includes(s.k.id) : s.k.id === show);
        s.g.classList.toggle('is-off', !on); s.g.classList.toggle('is-dim', on && !focus);
        if (on && !s.drawn) { s.drawn = true; s.path.style.transition = reduce ? 'none' : 'stroke-dashoffset 1.6s cubic-bezier(.4,.1,.2,1)'; requestAnimationFrame(() => { s.path.style.strokeDashoffset = 0; }); }
      });
    });
  }

  function board(root) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('is-in');
      const el = e.target.querySelector('[data-mo-count]'); if (!el || reduce) return;
      const target = +el.dataset.moCount, t0 = performance.now();
      const f = (now) => { const k = Math.min(1, (now - t0) / 1100); el.textContent = pct(target * ease(k)); if (k < 1) requestAnimationFrame(f); else el.textContent = pct(target); };
      requestAnimationFrame(f);
    }), { threshold: 0.3 });
    root.querySelectorAll('.mo-card').forEach((c, i) => { c.style.transitionDelay = `${i * 60}ms`; io.observe(c); });
  }

  function explore(root) {
    const block = JSON.parse(root.dataset.moBlock), form = root.querySelector('form'), out = root.querySelector('[data-mo-result]');
    const update = () => {
      const v = Object.fromEntries(block.controls.map((c) => [c.id, form.elements[`mo-${c.id}`].value]));
      form.querySelectorAll('.mo-seg').forEach((seg) => { const i = [...seg.querySelectorAll('input')].findIndex((x) => x.checked); seg.querySelector('.mo-thumb').style.transform = `translateX(${i * 100}%)`; });
      const scores = block.paths.map((p) => block.controls.filter((c) => p.needs[c.id] === v[c.id]).length);
      const best = Math.max(...scores), win = scores.map((s, i) => (s === best ? i : -1)).filter((i) => i >= 0);
      // Every path tied for the best match is shown, so a tie never hides a path.
      const shown = win.map((i) => block.paths[i]);
      const head = shown.length === block.paths.length ? 'Split across all the paths' : shown.length > 1 ? `Between ${shown.map((p) => p.name.toLowerCase()).join(' and ')}` : shown[0].name;
      const detail = shown.map((p) => `${shown.length > 1 ? `<h4>${esc(p.name)}</h4>` : ''}<dl>${block.fields.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(p[f.key])}</dd></div>`).join('')}</dl>`).join('');
      out.innerHTML = `<div class="mo-swap"><p class="mo-result-kicker">Your view sits closest to</p><h3>${esc(head)}</h3>${detail}<div class="mo-meter" role="img" aria-label="${best} of ${block.controls.length} signals match">${block.controls.map((_, i) => `<span class="${i < best ? 'is-on' : ''}"></span>`).join('')}</div></div>`;
    };
    form.addEventListener('change', update); update();
  }

  function validate(data, requireField) {
    const o = data.observations || {};
    const types = new Set(data.sections.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const b of data.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'monthBars')) requireField(/^[a-zA-Z]+$/.test(b.rows) && Array.isArray(o[b.rows]) && o[b.rows].length > 0, `Bar observations ${b.rows} are missing.`);
    for (const b of data.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'monthCloses')) { const c = o[b.rows || 'closes']; requireField(/^[a-zA-Z]+$/.test(b.rows || 'closes') && Array.isArray(c) && c.length >= 5 && c.every((r) => r.date && r.label && Number.isFinite(r.close)), 'Month closes are incomplete.'); }
    for (const b of data.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'monthBars')) requireField(o[b.rows].every((r) => Number.isFinite(r[b.value])), `Bar values ${b.value} are missing.`);
    for (const b of data.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'bigFigure')) requireField(typeof b.value === 'string' && /\d/.test(b.value) && typeof b.caption === 'string' && b.caption.length > 10, 'A big figure needs a value and a caption.');
    for (const b of data.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'sectorCards')) requireField(/^[a-zA-Z]+$/.test(b.rows) && Array.isArray(o[b.rows]) && o[b.rows].every((s) => s.name && Number.isFinite(s.pct) && Array.isArray(s.top) && s.top.length && s.top.every((n) => n.ticker && Number.isFinite(n.pct))), 'Sector cards are incomplete.');
    for (const b of data.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'pointBridge')) { const g = o[b.rows || 'bridge']; requireField(/^[a-zA-Z]+$/.test(b.rows || 'bridge') && g && Number.isFinite(g.start?.value) && Number.isFinite(g.end?.value) && Array.isArray(g.steps) && g.steps.length >= 2 && g.steps.every((s) => s.name && Number.isFinite(s.v)) && Math.abs(g.start.value + g.steps.reduce((a, s) => a + s.v, 0) - g.end.value) < 0.01, 'The point bridge is incomplete or does not add up.'); }
    if (types.has('monthFlows')) requireField(Array.isArray(o.foreignFlow) && o.foreignFlow.length >= 5 && o.foreignFlow.every((r) => r.date && r.label && Number.isFinite(r.netBn)), 'Month foreign flows are incomplete.');
    for (const b of data.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'unitScrolly')) { const u = o[b.units || 'units']; requireField(/^[a-zA-Z]+$/.test(b.units || 'units') && u && Array.isArray(u.rows) && u.rows.length > 10 && u.rows.every((r) => typeof r[0] === 'string' && Number.isFinite(r[1])), 'Stock observations for the squares are incomplete.'); }
    if (types.has('marketScrolly') || types.has('marketBoard')) requireField(Array.isArray(o.markets) && o.markets.length >= 2 && o.markets.every((k) => k.id && k.name && Number.isFinite(k.monthPct) && Array.isArray(k.rebased) && k.rebased.length === o.markets[0].rebased.length && k.rebased.every((p) => p.label && Number.isFinite(p.value))), 'Market observations are incomplete.');
  }

  function lineCrayon() {
    const defs = document.getElementById('weekly-crayon-defs');
    if (!defs || document.getElementById('weekly-crayon-line')) return;
    defs.insertAdjacentHTML('beforeend', '<filter id="weekly-crayon-line" x="-5%" y="-20%" width="110%" height="140%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="7" result="tooth"/><feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 2.0" result="grain"/><feComposite in="SourceGraphic" in2="grain" operator="in" result="speckle"/><feComponentTransfer in="SourceGraphic" result="base"><feFuncA type="linear" slope="0.55"/></feComponentTransfer><feMerge result="crayon"><feMergeNode in="base"/><feMergeNode in="speckle"/></feMerge><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="5" result="wobble"/><feDisplacementMap in="crayon" in2="wobble" scale="3.5" xChannelSelector="R" yChannelSelector="G"/></filter>');
  }

  // Counts a number up to its printed text. Only the digits move. The text it ends on is the original text.
  function countText(el, ms = 1100) {
    const final = el.textContent, m = final.match(/^(\D*?)([\d,]+(?:\.\d+)?)(.*)$/s);
    if (!m) return;
    const target = Number(m[2].replace(/,/g, '')), dp = (m[2].split('.')[1] || '').length, t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms), v = target * ease(k);
      el.textContent = k < 1 ? `${m[1]}${v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })}${m[3]}` : final;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function motion(main) {
    if (reduce || !('IntersectionObserver' in window)) return;
    main.classList.add('mo-anim');
    main.querySelectorAll('.mo-chart .mo-line').forEach((p) => { const len = p.getTotalLength(); p.style.strokeDasharray = `${len}`; p.style.strokeDashoffset = `${len}`; });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target); e.target.classList.add('is-in');
      e.target.querySelectorAll('.mo-line').forEach((p) => { p.style.strokeDashoffset = '0'; });
      e.target.querySelectorAll('[data-mo-count-text]').forEach((n) => countText(n));
    }), { threshold: 0, rootMargin: '0px 0px -18% 0px' });
    main.querySelectorAll('.mo-chart, .mo-sc-card, .mo-big').forEach((f) => io.observe(f));
    // The opener's key figures count up once, when the page opens.
    const ledger = () => main.querySelectorAll('.ledger-row dd:not(.ledger-note)').forEach((n) => countText(n, 1300));
    if (main.querySelector('.ledger-row')) ledger(); else setTimeout(ledger, 400);
    // Reading bar under the masthead.
    const bar = document.createElement('div'); bar.className = 'mo-progress'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
    let queued = false;
    const draw = () => { queued = false; const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`; };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
    draw();
  }

  function enhance(main, data) {
    lineCrayon();
    motion(main);
    main.querySelectorAll('[data-mo-units]').forEach((r) => units(r, data));
    main.querySelectorAll('[data-mo-lines]').forEach((r) => lines(r, data));
    main.querySelectorAll('.mo-board').forEach(board);
    main.querySelectorAll('[data-mo-explorer]').forEach(explore);
    // Exhibit tables (not the observation tables inside details) carry their column names on each cell,
    // so a phone can show one card per row.
    main.querySelectorAll('.market-table').forEach((t) => {
      if (t.closest('details') || !t.tHead) return;
      // Number tables keep their columns so a reader can run down them. Tables of sentences stack.
      const cells = [...t.querySelectorAll('tbody td')], wordy = cells.filter((c) => !/^[+\u2212-]?(Rp)?[\d.,]+(bn|tn)?%?$/.test(c.textContent.trim()) && c.textContent.trim().length > 12);
      if (wordy.length < cells.length / 2) return;
      const heads = [...t.tHead.rows[0].cells].map((c) => c.textContent.trim());
      [...t.tBodies[0].rows].forEach((r) => [...r.cells].forEach((c, i) => { c.dataset.label = heads[i] || ''; }));
      t.classList.add('mo-stack');
    });
  }

  window.IHSGWeeklyStyles = window.IHSGWeeklyStyles || {};
  // ---------- Month charts: one figure for a whole month, drawn with the crayon filter ----------
  const fig = (block, body) => `<figure class="research-figure mo-chart"><figcaption><span class="figure-label">${esc(block.label || 'DATA')}</span><h3>${esc(block.title || '')}</h3></figcaption>${body}${block.note ? `<p class="figure-note">${esc(block.note)}</p>` : ''}</figure>`;
  const detail = (heads, rows) => `<details class="weekly-data-detail"><summary>View exact observations</summary><div class="market-table-wrap" role="region" aria-label="Exact observations" tabindex="0"><table class="market-table"><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  const mondays = (rows) => rows.map((r, i) => (new Date(`${r.date}T00:00:00Z`).getUTCDay() === 1 ? i : -1)).filter((i) => i >= 0);

  // Phones get their own geometry, so text stays near its CSS size instead of shrinking with a 900 wide drawing.
  const isNarrow = () => typeof innerWidth === 'number' && innerWidth < 900;
  // A figure's plot is the viewport less about 74 px of page and card padding on a phone.
  const narrowW = () => Math.max(260, Math.min(760, Math.round(innerWidth - 74)));

  function monthCloses(block, data) {
    const narrow = isNarrow(), rows = data.observations[block.rows || 'closes'], series = block.series || 'IHSG', dp = block.decimals ?? 3;
    // block.period names the span in the end notes (default "month"), so a weekly style can reuse the chart.
    const period = block.period || 'month', Period = period[0].toUpperCase() + period.slice(1);
    const W = narrow ? narrowW() : 900, H = narrow ? 280 : 340, m = narrow ? { l: 44, r: 78, t: 30, b: 40 } : { l: 64, r: 120, t: 26, b: 44 };
    // block.tick sets the grid step (default 200 points). A week of closes needs a finer one.
    const tick = block.tick || 200, g = tick / 2;
    const vals = rows.map((r) => r.close), lo = Math.floor(Math.min(...vals) / g) * g - g / 2, hi = Math.ceil(Math.max(...vals) / g) * g + g / 2;
    const X = (i) => m.l + (i / (rows.length - 1)) * (W - m.l - m.r), Y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);
    const iLow = vals.indexOf(Math.min(...vals.slice(1))), iHigh = vals.indexOf(Math.max(...vals)), last = rows.length - 1;
    const path = rows.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(r.close).toFixed(1)}`).join('');
    const area = `${path}L${X(last).toFixed(1)},${(H - m.b).toFixed(1)}L${X(0).toFixed(1)},${(H - m.b).toFixed(1)}Z`;
    const ticks = []; for (let v = Math.ceil(lo / tick) * tick; v <= hi; v += tick) ticks.push(v);
    // A single week labels every day. The start's label moves left when the end sits close to the start.
    const weeks = rows.length <= 7 ? rows.map((r, i) => i) : mondays(rows), dpv = narrow ? 0 : dp;
    const nearStart = Math.abs(Y(vals[last]) - Y(vals[0])) < 30;
    // A week label is drawn only if it clears the one before by the width of a label.
    const gap = narrow ? 48 : 40, weekLabels = [];
    weeks.forEach((i, k) => { const end = k === weeks.length - 1; if (!weekLabels.length || X(i) - X(weekLabels.at(-1)) >= gap) weekLabels.push(i); else if (end) weekLabels[weekLabels.length - 1] = i; });
    const mark = (i, text, dy, anchor = 'middle') => `<circle class="mo-dot" cx="${X(i)}" cy="${Y(vals[i])}" r="${narrow ? 5 : 6}"/><text class="mo-callout" x="${X(i)}" y="${Y(vals[i]) + dy}" text-anchor="${anchor}">${esc(text)}</text>`;
    const svg = `<div class="mo-chart-plot"><svg class="${narrow ? 'is-narrow' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(block.title)}. ${esc(series)} daily closes from ${esc(rows[0].label)} to ${esc(rows[last].label)}. The scale does not start at zero. Exact values follow in the table.">
      ${weeks.map((i, k) => `<rect class="mo-weekband${k % 2 ? ' alt' : ''}" x="${X(i) - 4}" y="${m.t}" width="${(weeks[k + 1] ? X(weeks[k + 1]) : X(last) + 8) - X(i)}" height="${H - m.t - m.b}"/>`).join('')}
      ${ticks.map((v) => `<line class="mo-rule" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="mo-axis" x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, 0)}</text>`).join('')}
      <line class="mo-base" x1="${m.l}" x2="${W - m.r}" y1="${Y(vals[0])}" y2="${Y(vals[0])}"/>
      <path class="mo-area" d="${area}"/><path class="mo-line" d="${path}"/>
      ${weekLabels.map((i) => `<text class="mo-axis" x="${X(i)}" y="${H - 16}" text-anchor="middle">${esc(rows[i].label)}</text>`).join('')}
      ${iLow === last ? '' : mark(iLow, `Low ${fmt(vals[iLow], dpv)}`, narrow ? 22 : 26, narrow ? 'start' : 'middle')}${iHigh === last ? '' : mark(iHigh, `High ${fmt(vals[iHigh], dpv)}`, -14)}
      <circle class="mo-dot end" cx="${X(last)}" cy="${Y(vals[last])}" r="${narrow ? 6 : 7}"/><text class="mo-end-value" x="${X(last) + 10}" y="${Y(vals[last]) + 5}">${fmt(vals[last], dpv)}</text>
      <text class="mo-end-note ${vals[last] >= vals[0] ? 'up' : 'down'}" x="${X(last) + 10}" y="${Y(vals[last]) + 22}">${pct((vals[last] / vals[0] - 1) * 100)}${narrow ? '' : ` on the ${period}`}</text>${iHigh === last ? `<text class="mo-end-note" x="${X(last) + 10}" y="${Y(vals[last]) + 38}">${narrow ? 'High' : `${Period} high`}</text>` : ''}
      ${narrow ? '' : `<text class="mo-axis" x="${nearStart ? m.l + 6 : W - m.r - 6}" y="${Y(vals[0]) + 18}" text-anchor="${nearStart ? 'start' : 'end'}">${esc(rows[0].label)} close ${fmt(vals[0], dp)}</text>`}
    </svg></div>`;
    return fig(block, svg + detail(['Date', `${series} close`, 'Change on the day'], rows.map((r, i) => [r.label, fmt(r.close, dp), i ? pct((r.close / rows[i - 1].close - 1) * 100) : 'Start'])));
  }

  // Horizontal crayon bars. Names sit in their own column. When some values are negative, a gutter between
  // the names and the plot holds those values' labels, and each side of zero scales to its own largest value.
  // breaks: row indexes before which a dotted rule is drawn (week starts).
  function hbars(rows, { dp, unit = '', narrow, breaks = [] }) {
    const neg = Math.max(0, ...rows.map((r) => -r.v)), pos = Math.max(0, ...rows.map((r) => r.v));
    if (narrow) {
      const W = narrowW(), rowH = 36, left = 8 + (neg > 0 ? 52 : 0), right = 56, t = 6, H = t + 6 + rows.length * rowH;
      const scale = (W - left - right) / (neg + pos || 1), x0 = left + neg * scale;
      const body = rows.map((r, i) => {
        const y = t + i * rowH, w = Math.max(2, Math.abs(r.v) * scale), x = r.v >= 0 ? x0 : x0 - w, tx = r.v >= 0 ? x0 + w + 6 : x0 - w - 6;
        const rule = breaks.includes(i) ? `<line class="mo-weekline" x1="4" x2="${W - 4}" y1="${y - 1}" y2="${y - 1}"/>` : '';
        return `${rule}<text class="mo-bar-name" x="8" y="${y + 12}">${esc(r.name)}</text><rect class="mo-bar h ${r.v >= 0 ? 'up' : 'down'}" style="--i:${i}" x="${x}" y="${y + 17}" width="${w}" height="13" rx="3"/><text class="mo-bar-num" x="${tx}" y="${y + 28}" text-anchor="${r.v >= 0 ? 'start' : 'end'}">${r.v > 0 ? '+' : ''}${fmt(r.v, dp)}${unit}</text>`;
      }).join('');
      return { W, H, body: `<line class="mo-zero" x1="${x0}" x2="${x0}" y1="${t + 14}" y2="${H - 4}"/>${body}` };
    }
    const longest = Math.max(...rows.map((r) => String(r.name).length));
    const W = narrow ? 420 : 900, rowH = narrow ? (rows.length > 16 ? 21 : 24) : (rows.length > 16 ? 23 : 30), gutter = neg > 0 ? (narrow ? 56 : 70) : 0, right = narrow ? 58 : 90;
    const nameX = narrow ? Math.ceil(8 + longest * 7.4) : (neg > 0 ? 214 : 194);
    const m = { l: nameX + (narrow ? 10 : 16) + gutter, r: right, t: 10, b: 10 }, H = m.t + m.b + rows.length * rowH;
    const scale = (W - m.l - m.r) / (neg + pos), x0 = m.l + neg * scale;
    const bars = rows.map((r, i) => {
      const y = m.t + i * rowH, w = Math.max(2, Math.abs(r.v) * scale), x = r.v >= 0 ? x0 : x0 - w;
      const tx = r.v >= 0 ? x0 + w + 6 : x0 - w - 6;
      const rule = breaks.includes(i) ? `<line class="mo-weekline" x1="8" x2="${W - 4}" y1="${y}" y2="${y}"/>` : '';
      return `${rule}<text class="mo-bar-name" x="${nameX}" y="${y + rowH / 2 + 4}" text-anchor="end">${esc(r.name)}</text><rect class="mo-bar h ${r.v >= 0 ? 'up' : 'down'}" style="--i:${i}" x="${x}" y="${y + 5}" width="${w}" height="${rowH - 10}" rx="3"/><text class="mo-bar-num" x="${tx}" y="${y + rowH / 2 + 4}" text-anchor="${r.v >= 0 ? 'start' : 'end'}">${r.v > 0 ? '+' : ''}${fmt(r.v, dp)}${unit}</text>`;
    }).join('');
    return { W, H, body: `<line class="mo-zero" x1="${x0}" x2="${x0}" y1="${m.t - 4}" y2="${H - m.b + 4}"/>${bars}` };
  }

  function monthFlows(block, data) {
    const rows = data.observations.foreignFlow, weeks = mondays(rows);
    const table = detail(['Date', 'Foreign net, Rp bn'], rows.map((r) => [r.label, `${r.netBn > 0 ? '+' : ''}${fmt(r.netBn, 2)}`]));
    const aria = `${esc(block.title)}. Official foreign net by trading day, in Rp bn. Exact values follow in the table.`;
    if (isNarrow()) {
      // On a phone the days run down the page, one bar each, so every value has room for its label.
      const g = hbars(rows.map((r) => ({ name: r.label, v: r.netBn })), { dp: 0, narrow: true, breaks: weeks.slice(1) });
      return fig(block, `<div class="mo-chart-plot"><svg class="is-narrow" viewBox="0 0 ${g.W} ${g.H}" role="img" aria-label="${aria}">${g.body}</svg></div>` + table);
    }
    const W = 900, H = 340, m = { l: 64, r: 24, t: 30, b: 56 };
    const vals = rows.map((r) => r.netBn), max = Math.ceil(Math.max(...vals.map(Math.abs)) / 250) * 250;
    const Y = (v) => m.t + (1 - (v + max) / (2 * max)) * (H - m.t - m.b), slot = (W - m.l - m.r) / rows.length, bw = slot * 0.62;
    const X = (i) => m.l + slot * i + (slot - bw) / 2;
    const ticks = []; for (let v = Math.ceil(-max / 500) * 500; v <= max; v += 500) ticks.push(v);
    // A single week has room for every day's date and value. A month labels week starts and large days.
    const week = rows.length <= 7, days = week ? rows.map((r, i) => i) : weeks;
    const label = (v, i) => week || Math.abs(v) >= 400 || i === rows.length - 1;
    const svg = `<div class="mo-chart-plot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">
      ${ticks.map((v) => `<line class="mo-rule" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="mo-axis" x="${m.l - 10}" y="${Y(v) + 4}" text-anchor="end">${v > 0 ? '+' : ''}${fmt(v, 0)}</text>`).join('')}
      ${weeks.slice(1).map((i) => `<line class="mo-weekline" x1="${m.l + slot * i}" x2="${m.l + slot * i}" y1="${m.t - 8}" y2="${H - m.b + 6}"/>`).join('')}
      <line class="mo-zero" x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}"/>
      ${vals.map((v, i) => `<rect class="mo-bar v ${v >= 0 ? 'up' : 'down'}" style="--i:${i}" x="${X(i)}" y="${Math.min(Y(v), Y(0))}" width="${bw}" height="${Math.max(1.5, Math.abs(Y(v) - Y(0)))}" rx="2"/>${label(v, i) ? `<text class="mo-bar-value ${v >= 0 ? 'up' : 'down'}" x="${X(i) + bw / 2}" y="${v >= 0 ? Y(v) - 8 : Y(v) + 18}" text-anchor="middle">${v > 0 ? '+' : ''}${fmt(v, 0)}</text>` : ''}`).join('')}
      ${days.map((i) => `<text class="mo-axis" x="${week ? m.l + slot * i + slot / 2 : m.l + slot * i + 4}" y="${H - 30}"${week ? ' text-anchor="middle"' : ''}>${esc(rows[i].label)}</text>`).join('')}
      <text class="mo-axis" x="${m.l}" y="${H - 10}">Rp bn. Bars above zero are net buying, below zero net selling.</text>
    </svg></div>`;
    return fig(block, svg + table);
  }

  function bigFigure(block) {
    return `<figure class="mo-big"><p class="mo-big-value" data-mo-count-text>${esc(block.value)}</p><figcaption class="mo-big-caption">${esc(block.caption)}</figcaption></figure>`;
  }

  // One card per sector: the sector's weight and change, then a crayon bar for each of its largest names.
  // Every card uses the same scale, so a bar in one card can be compared with a bar in another.
  function sectorCards(block, data) {
    const secs = data.observations[block.rows], unit = '%';
    const max = Math.max(...secs.flatMap((s) => s.top.map((n) => Math.abs(n.pct))));
    const scale = Math.ceil(max / 5) * 5;
    const bar = (v) => { const w = (Math.abs(v) / scale) * 50; return `<span class="mo-sc-track"><span class="mo-sc-zero"></span><span class="mo-sc-bar ${v >= 0 ? 'up' : 'down'}" style="${v >= 0 ? 'left:50%' : `left:${50 - w}%`};width:${Math.max(0.6, w)}%"></span></span>`; };
    const cards = secs.map((s) => `<article class="mo-sc-card"><header><h4>${esc(s.name)}</h4><p><span class="${s.pct >= 0 ? 'up' : 'down'}">${pct(s.pct)}</span> ${fmt(s.weight)}% of the basket</p></header><ol>${s.top.map((n) => `<li><span class="mo-sc-name">${esc(n.label || n.ticker)}</span>${bar(n.pct)}<span class="mo-sc-num ${n.pct >= 0 ? 'up' : 'down'}">${pct(n.pct)}</span></li>`).join('')}</ol><p class="mo-sc-foot">${s.top.length} largest names, ${fmt(s.topShare, 1)}% of the sector</p></article>`).join('');
    const rows = secs.flatMap((s) => s.top.map((n) => [s.name, n.label || n.ticker, `${fmt(n.weight)}%`, pct(n.pct)]));
    return fig(block, `<div class="mo-sc-grid">${cards}</div><p class="mo-sc-scale">Bars share one scale, ${MINUS}${scale}% to +${scale}%.</p>` + detail(['Sector', 'Stock', 'Weight in the basket', 'Change over the month'], rows));
  }

  // Ranked list: stocks by IHSG points, or sectors by their month change.
  function monthBars(block, data) {
    const rows = data.observations[block.rows].map((r) => ({ name: r[block.nameField || (r.ticker ? 'ticker' : 'name')], v: r[block.value] }));
    const unit = block.unit || '', dp = block.decimals ?? 2, narrow = isNarrow();
    const g = hbars(rows, { dp, unit, narrow });
    const svg = `<div class="mo-chart-plot"><svg class="${narrow ? 'is-narrow' : ''}" viewBox="0 0 ${g.W} ${g.H}" role="img" aria-label="${esc(block.title)}. Exact values follow in the table.">${g.body}</svg></div>`;
    return fig(block, svg + detail([block.rowLabel || 'Item', block.valueLabel || 'Value'], rows.map((r) => [r.name, `${r.v > 0 ? '+' : ''}${fmt(r.v, dp)}${unit}`])));
  }

  // A bridge from one close to the next: the opening total, each step floating from the level before it, and the
  // closing total. Totals start at the bottom of the plot, which is not zero, so they carry a break mark.
  // On a phone the bridge runs down the page, one row per step, along a horizontal level axis.
  function pointBridge(block, data) {
    const b = data.observations[block.rows || 'bridge'], dp = block.decimals ?? 2, narrow = isNarrow();
    let level = b.start.value;
    const steps = b.steps.map((s) => { const from = level; level += s.v; return { ...s, from, to: level }; });
    const levels = [b.start.value, b.end.value, ...steps.map((s) => s.to)];
    // block.tick sets the grid step in points (default 100) and block.pad the room below and above the levels
    // (default 60 and 30), so a week's smaller steps can use a finer scale.
    const step = block.tick || 100, [padLo, padHi] = block.pad || [60, 30];
    const lo = Math.floor((Math.min(...levels) - padLo) / step) * step, hi = Math.ceil((Math.max(...levels) + padHi) / step) * step;
    const ticks = []; for (let v = lo; v <= hi; v += step) ticks.push(v);
    const sign = (v) => `${v > 0 ? '+' : ''}${fmt(v, dp)}`;
    const aria = `${esc(block.title)}. IHSG from ${fmt(b.start.value, 3)} on ${esc(b.start.label)} to ${fmt(b.end.value, 3)} on ${esc(b.end.label)}, step by step in index points. The scale does not start at zero. Exact values follow in the table.`;
    const table = detail(['Step', 'IHSG points', 'Level after'], [[`${b.start.label} close`, '', fmt(b.start.value, 3)], ...steps.map((s) => [`${s.name}${s.sub ? ` ${s.sub}` : ''}`, sign(s.v), fmt(s.to, 3)]), [`${b.end.label} close`, '', fmt(b.end.value, 3)]]);
    const cls = (s) => (s.v >= 0 ? 'up' : 'down');
    if (narrow) {
      const W = narrowW(), rowH = 42, t = 18, left = 8, right = 56, H = t + (steps.length + 2) * rowH + 22;
      const X = (v) => left + ((v - lo) / (hi - lo)) * (W - left - right);
      const row = (i, name, x1, x2, kind, num, numSide) => {
        const y = t + i * rowH, w = Math.max(3, Math.abs(x2 - x1)), x = Math.min(x1, x2);
        const tx = numSide === 'end' ? x - 6 : x + w + 6;
        const brk = kind.includes('total') ? `<path class="mo-break" style="--i:${i}" d="M${x + 10},${y + 35}l4,-20M${x + 16},${y + 35}l4,-20"/>` : '';
        return `<text class="mo-bar-name" x="8" y="${y + 12}">${esc(name)}</text><rect class="mo-bar h ${kind}" style="--i:${i}" x="${x}" y="${y + 18}" width="${w}" height="14" rx="3"/>${brk}<text class="mo-bar-num" style="--i:${i}" x="${tx}" y="${y + 30}" text-anchor="${numSide}">${num}</text>`;
      };
      const body = [
        row(0, `${b.start.label} close`, X(lo), X(b.start.value), 'up total', fmt(b.start.value, 0), 'start'),
        ...steps.map((s, k) => row(k + 1, `${s.name}${s.sub ? ` ${s.sub}` : ''}`, X(s.from), X(s.to), cls(s), sign(s.v), s.v >= 0 ? 'start' : 'end')),
        row(steps.length + 1, `${b.end.label} close`, X(lo), X(b.end.value), 'up total', fmt(b.end.value, 0), 'start'),
      ].join('');
      const k5 = block.bracket || 0, s5 = steps.slice(0, k5).reduce((a, s) => a + s.v, 0);
      const brace = k5 ? `<g class="mo-bracket" style="--i:${k5}"><path d="M${W - 10},${t + rowH + 14}h6V${t + (k5 + 1) * rowH - 4}h-6"/><text x="${W - 14}" y="${t + rowH + 8}" text-anchor="end">${k5 === 5 ? 'Five' : k5} stocks ${sign(s5)}, ${fmt((s5 / (b.end.value - b.start.value)) * 100)}%</text></g>` : '';
      const axis = ticks.filter((v, i) => i % 2 === 0 || ticks.length < 5).map((v) => `<line class="mo-rule" x1="${X(v)}" x2="${X(v)}" y1="${t}" y2="${H - 22}"/><text class="mo-axis" x="${X(v)}" y="${H - 6}" text-anchor="middle">${fmt(v, 0)}</text>`).join('');
      return fig(block, `<div class="mo-chart-plot mo-bridge"><svg class="is-narrow" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${axis}${body}${brace}</svg></div>` + table);
    }
    const W = 900, H = 400, m = { l: 64, r: 16, t: 34, b: 76 }, n = steps.length + 2;
    const slot = (W - m.l - m.r) / n, bw = slot * 0.6, X = (i) => m.l + slot * i + (slot - bw) / 2;
    const Y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b), base = Y(lo);
    // The break mark: two short slashes across the foot of a cut total, as on a printed bridge chart.
    const brk = (x, i) => `<path class="mo-break" style="--i:${i}" d="M${x + bw / 2 - 9},${base - 6}l6,-14M${x + bw / 2 + 1},${base - 6}l6,-14"/>`;
    const total = (i, v, lab) => `<rect class="mo-bar v up total" style="--i:${i}" x="${X(i)}" y="${Y(v)}" width="${bw}" height="${base - Y(v)}" rx="3"/>${brk(X(i), i)}<text class="mo-bar-value total" style="--i:${i}" x="${X(i) + bw / 2}" y="${Y(v) - 10}" text-anchor="middle">${fmt(v, 3)}</text><text class="mo-axis mo-bridge-name" x="${X(i) + bw / 2}" y="${H - m.b + 22}" text-anchor="middle">${esc(lab)}</text><text class="mo-axis" x="${X(i) + bw / 2}" y="${H - m.b + 40}" text-anchor="middle">close</text>`;
    const body = steps.map((s, k) => {
      const i = k + 1, top = Y(Math.max(s.from, s.to)), h = Math.max(2, Math.abs(Y(s.from) - Y(s.to)));
      const link = `<line class="mo-bridge-link" style="--i:${i}" x1="${X(i - 1) + bw}" x2="${X(i)}" y1="${Y(s.from)}" y2="${Y(s.from)}"/>`;
      const val = `<text class="mo-bar-value ${cls(s)}" style="--i:${i}" x="${X(i) + bw / 2}" y="${s.v >= 0 ? top - 9 : top + h + 18}" text-anchor="middle">${sign(s.v)}</text>`;
      const lab = `<text class="mo-axis mo-bridge-name" x="${X(i) + bw / 2}" y="${H - m.b + 22}" text-anchor="middle">${esc(s.name)}</text>${s.sub ? `<text class="mo-axis" x="${X(i) + bw / 2}" y="${H - m.b + 40}" text-anchor="middle">${esc(s.sub)}</text>` : ''}`;
      return `${link}<rect class="mo-bar v ${cls(s)} step" style="--i:${i}" x="${X(i)}" y="${top}" width="${bw}" height="${h}" rx="3"/>${val}${lab}`;
    }).join('');
    const lastLink = `<line class="mo-bridge-link" style="--i:${n - 1}" x1="${X(n - 2) + bw}" x2="${X(n - 1)}" y1="${Y(b.end.value)}" y2="${Y(b.end.value)}"/>`;
    // A bracket over the stocks shown alone (block.bracket of them), with their points and share of the month.
    const k = block.bracket || 0, alone = steps.slice(0, k);
    const sumK = alone.reduce((a, s) => a + s.v, 0), share = (sumK / (b.end.value - b.start.value)) * 100;
    const by = Math.min(...alone.map((s) => Y(Math.max(s.from, s.to)))) - 34;
    const bracket = k ? `<g class="mo-bracket" style="--i:${k}"><path d="M${X(1)},${by + 8}V${by}H${X(k) + bw}V${by + 8}"/><text x="${(X(1) + X(k) + bw) / 2}" y="${by - 8}" text-anchor="middle">${k === 5 ? 'Five' : k} stocks ${sign(sumK)}, ${fmt(share)}% of the ${block.period || 'month'}</text></g>` : '';
    const svg = `<div class="mo-chart-plot mo-bridge"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">
      ${ticks.map((v) => `<line class="mo-rule" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="mo-axis" x="${m.l - 10}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, 0)}</text>`).join('')}
      ${total(0, b.start.value, b.start.label)}${body}${lastLink}${total(n - 1, b.end.value, b.end.label)}${bracket}
      <text class="mo-axis" x="${m.l}" y="${H - 8}">${esc(b.unit)}. The scale starts at ${fmt(lo, 0)}, not zero.</text>
    </svg></div>`;
    return fig(block, svg + table);
  }

  window.IHSGWeeklyStyles.monthly = {
    crayon: true,
    labels: { series: 'Longhand Monthly', category: 'Macro', period: 'Period' },
    blocks: { unitScrolly, marketScrolly, marketBoard, explorer, monthCloses, monthFlows, monthBars, sectorCards, bigFigure, pointBridge },
    validate,
    enhance,
  };
})();
