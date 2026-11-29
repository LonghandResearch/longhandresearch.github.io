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
  function unitScrolly(block, data) {
    const u = data.observations.units;
    const rows = [...u.rows].sort((a, b) => b[1] - a[1]);
    const table = `<details class="weekly-data-detail mo-detail"><summary>View all ${u.rows.length} stocks</summary><div class="market-table-wrap" role="region" aria-label="Every IHSG stock, points and return" tabindex="0"><table class="market-table"><thead><tr><th scope="col">Stock</th><th scope="col">IHSG points</th><th scope="col">Price change</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th><td>${fmt(r[1], 3)}</td><td>${r[2] === null ? 'n/a' : pct(r[2])}</td></tr>`).join('')}</tbody></table></div></details>`;
    return `<div class="mo-scrolly mo-units" data-mo-units data-mo-block="${esc(JSON.stringify({ highlight: block.highlight || [], steps: block.steps.map((s) => s.state) }))}"><div class="mo-stage"><canvas class="mo-canvas" role="img" aria-label="${esc(block.alt || 'One square per IHSG stock')}"></canvas><div class="mo-legend" data-mo-legend></div></div><div class="mo-steps">${steps(block)}</div></div>${table}`;
  }
  function marketScrolly(block, data) {
    const m = data.observations.markets;
    const rows = m.map((k) => [k.name, k.index, ...k.rebased.map((p) => fmt(p.value, 2))]);
    const head = ['Market', 'Index', ...m[0].rebased.map((p) => p.label)];
    const table = `<details class="weekly-data-detail mo-detail"><summary>View the rebased readings</summary><div class="market-table-wrap" role="region" aria-label="Rebased index readings" tabindex="0"><table class="market-table"><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    return `<div class="mo-scrolly mo-lines" data-mo-lines data-mo-block="${esc(JSON.stringify({ steps: block.steps.map((s) => s.show) }))}"><div class="mo-stage"><svg class="mo-svg" role="img" aria-label="${esc(block.alt || 'Stock indices rebased to 100')}"></svg></div><div class="mo-steps">${steps(block)}</div></div>${table}${block.note ? `<p class="figure-note">${esc(block.note)}</p>` : ''}`;
  }
  function marketBoard(block, data) {
    const m = data.observations.markets;
    return `<figure class="research-figure mo-board-fig"><figcaption><span class="figure-label">${esc(block.label || 'DATA')}</span><h3>${esc(block.title || '')}</h3></figcaption><div class="mo-board">${m.map((k) => {
      const vals = k.rebased.map((p) => p.value), lo = Math.min(...vals), hi = Math.max(...vals);
      const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 100},${34 - ((v - lo) / (hi - lo || 1)) * 30}`).join(' ');
      const fx = k.fx ? `${k.fx.pair.split(' ')[0]} ${k.fx.movePct > 0 ? 'weaker' : k.fx.movePct < 0 ? 'stronger' : 'flat'} ${fmt(Math.abs(k.fx.movePct))}%${k.fx.toDate ? ` to ${esc(k.fx.toLabel)}` : ''}` : 'Dollar market';
      const usd = k.usdPct !== undefined && k.usdPct !== null ? `In dollars ${pct(k.usdPct)}` : '';
      return `<article class="mo-card ${k.monthPct >= 0 ? 'is-up' : 'is-down'}"><p class="mo-card-name">${esc(k.name)}</p><p class="mo-card-index">${esc(k.index)}</p><p class="mo-card-value" data-mo-count="${k.monthPct}">${pct(k.monthPct)}</p><p class="mo-card-sub">${fx}<br>${usd}</p><svg viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" vector-effect="non-scaling-stroke"/></svg></article>`;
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
    const P = palette(root);
    let g = fit(cv);
    const st = data.observations.units.rows.map((r) => ({ t: r[0], p: r[1], r: r[2], f: r[3] }));
    const maxRet = 25; // colour saturates at a 25% move so a few outliers do not wash out the rest
    const colorOf = (s) => (s.r === null || s.r === 0) ? P.flat : mix(P.flat, s.r > 0 ? P.up : P.down, 0.45 + 0.55 * Math.sqrt(Math.min(1, Math.abs(s.r) / maxRet)));
    const shuffled = st.map((s) => [rand(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const byPoints = [...st].sort((a, b) => b.p - a.p);
    const byReturn = [...st].sort((a, b) => (b.r ?? 0) - (a.r ?? 0));
    const highlight = new Set(cfg.highlight);
    const fTop = new Set([...st].filter((s) => s.f !== null).sort((a, b) => Math.abs(b.f) - Math.abs(a.f)).slice(0, 12).map((s) => s.t));
    let state = null, animStart = 0;
    st.forEach((s) => Object.assign(s, { x: g.w / 2, y: g.h / 2, a: 0, col: P.flat, ring: 0, s: 8 }));
    // Leave room above the grid for the ticker labels of the leaders and foreign steps.
    const area = () => g.w > 900 ? { x: g.w * 0.42, y: g.h * 0.1 + 24, w: g.w * 0.54, h: g.h * 0.8 - 24 } : { x: g.w * 0.04, y: g.h * 0.04 + 46, w: g.w * 0.92, h: g.h * 0.84 - 46 };
    function layout(order) {
      const a = area(), n = order.length, cols = Math.ceil(Math.sqrt(n * a.w / a.h)), size = Math.min(a.w / cols, a.h / Math.ceil(n / cols));
      const s = size - Math.max(1.5, size * 0.16), rows = Math.ceil(n / cols), ox = a.x + (a.w - cols * size) / 2, oy = a.y + (a.h - rows * size) / 2;
      order.forEach((k, i) => { k.tx = ox + (i % cols) * size; k.ty = oy + Math.floor(i / cols) * size; k.ts = s; });
    }
    function legendFor(name) {
      const sw = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
      if (name === 'grid') return '';
      if (name === 'foreign') return sw(P.ink, 'Large foreign selling, estimate') + sw(P.blue, 'Large foreign buying, estimate');
      if (name === 'leaders') return sw(P.up, 'The stocks named in the text');
      return sw(P.up, 'Rose') + sw(P.flat, 'Unchanged') + sw(P.down, 'Fell');
    }
    function set(i) {
      const name = cfg.steps[i] || 'grid'; if (name === state) return; state = name;
      layout(name === 'sorted' || name === 'leaders' || name === 'foreign' ? byPoints : name === 'byReturn' ? byReturn : shuffled);
      for (const s of st) {
        s.ta = 1; s.tcol = name === 'grid' ? P.flat : colorOf(s); s.tring = 0;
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
        if (s.ring && s.a > 0.5) { g.ctx.lineWidth = Math.max(1.5, s.s * 0.18); g.ctx.strokeStyle = s.ring < 0 ? P.ink : P.blue; g.ctx.strokeRect(s.x - 1.5, s.y - 1.5, s.s + 3, s.s + 3); }
      }
      // Crayon tooth: knock tiny specks out of the paint, like wax on rough paper. Values stay in the text.
      g.ctx.save(); g.ctx.globalCompositeOperation = 'destination-out'; g.ctx.fillStyle = tooth(g.ctx); g.ctx.fillRect(0, 0, g.w, g.h); g.ctx.restore();
      if (state === 'leaders' || state === 'foreign') {
        const named = state === 'leaders' ? byPoints.filter((s) => highlight.has(s.t)) : byPoints.filter((s) => fTop.has(s.t)).slice(0, 8);
        g.ctx.font = '600 12px "Libre Franklin", system-ui, sans-serif'; g.ctx.fillStyle = P.ink; g.ctx.textBaseline = 'bottom';
        named.forEach((s, i) => { const y = s.y - 6 - (i % 3) * 15; g.ctx.globalAlpha = 0.45; g.ctx.fillRect(s.x + s.s / 2, y, 1, s.y - y); g.ctx.globalAlpha = 1; g.ctx.fillText(s.t, s.x, y); });
      }
    }
    watch(root, set);
    addEventListener('resize', () => { g = fit(cv); const n = state; state = null; set(Math.max(0, cfg.steps.indexOf(n))); });
  }

  function lines(root, data) {
    const svg = root.querySelector('svg'), ns = 'http://www.w3.org/2000/svg', cfg = JSON.parse(root.dataset.moBlock);
    const P = palette(root);
    const narrow = innerWidth < 700, W = narrow ? 440 : 900, H = narrow ? 470 : 560, m = narrow ? { l: 34, r: 118, t: 16, b: 30 } : { l: 52, r: 150, t: 20, b: 40 };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.classList.toggle('is-narrow', narrow);
    const markets = data.observations.markets;
    const colors = markets.map((k, i) => resolve(root, `--mo-line-${i + 1}`) || P.ink);
    const all = markets.flatMap((k) => k.rebased.map((p) => p.value));
    const lo = Math.floor(Math.min(...all) / 5) * 5, hi = Math.ceil(Math.max(...all) / 5) * 5, n = markets[0].rebased.length;
    const X = (i) => m.l + (i / (n - 1)) * (W - m.l - m.r), Y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);
    const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    const axis = el('g', { class: 'mo-axis' });
    for (let v = lo; v <= hi; v += 5) { el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, axis); el('text', { x: m.l - 10, y: Y(v) + 4, 'text-anchor': 'end' }, axis).textContent = v; }
    markets[0].rebased.forEach((p, i) => { el('text', { x: X(i), y: H - 10, 'text-anchor': 'middle' }, axis).textContent = p.label; });
    el('line', { x1: m.l, x2: W - m.r, y1: Y(100), y2: Y(100), class: 'mo-base' });
    const series = markets.map((k, i) => {
      const g = el('g', { class: 'mo-series is-off' });
      const path = el('path', { d: k.rebased.map((p, j) => `${j ? 'L' : 'M'}${X(j).toFixed(1)},${Y(p.value).toFixed(1)}`).join(''), stroke: colors[i] }, g);
      el('circle', { cx: X(n - 1), cy: Y(k.rebased[n - 1].value), r: 4.5, fill: colors[i] }, g);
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
    if (types.has('unitScrolly')) requireField(o.units && Array.isArray(o.units.rows) && o.units.rows.length > 10 && o.units.rows.every((r) => typeof r[0] === 'string' && Number.isFinite(r[1])), 'Stock observations for the squares are incomplete.');
    if (types.has('marketScrolly') || types.has('marketBoard')) requireField(Array.isArray(o.markets) && o.markets.length >= 2 && o.markets.every((k) => k.id && k.name && Number.isFinite(k.monthPct) && Array.isArray(k.rebased) && k.rebased.length === o.markets[0].rebased.length && k.rebased.every((p) => p.label && Number.isFinite(p.value))), 'Market observations are incomplete.');
  }

  function enhance(main, data) {
    main.querySelectorAll('[data-mo-units]').forEach((r) => units(r, data));
    main.querySelectorAll('[data-mo-lines]').forEach((r) => lines(r, data));
    main.querySelectorAll('.mo-board').forEach(board);
    main.querySelectorAll('[data-mo-explorer]').forEach(explore);
  }

  window.IHSGWeeklyStyles = window.IHSGWeeklyStyles || {};
  window.IHSGWeeklyStyles.monthly = {
    crayon: true,
    blocks: { unitScrolly, marketScrolly, marketBoard, explorer },
    validate,
    enhance,
  };
})();
