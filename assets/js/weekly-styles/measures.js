/* Shared measuring blocks for the weekly styles from 11 December 2026 ("uses": ["measures"]).
   Not a look of its own: each edition style colours these through the --ms-* properties.
   - pairBars: two readings of the same thing per row, such as IDX's headline foreign net against regular trading.
   - weekBand: every weekly move of the year on one line, the 10th to 90th percentile band and this week's move.
   - lessons: what we read last time, what it turned out to be, and the figure this edition uses instead.
   No market fact is supplied here: every value comes from the edition's observations or the block's own text. */
(function () {
  'use strict';
  const MINUS = '−';
  const fmt = (v, d = 2) => (v < 0 ? MINUS : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const sgn = (v, d = 2) => (v > 0 ? '+' : '') + fmt(v, d);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const detail = (heads, rows) => `<details class="weekly-data-detail"><summary>View exact observations</summary><div class="market-table-wrap" role="region" aria-label="Exact observations" tabindex="0"><table class="market-table"><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  const figure = (block, body, cls) => `<figure class="research-figure ms-fig ${cls}"><figcaption><span class="figure-label">${esc(block.label || 'DATA')}</span><h3>${esc(block.title || '')}</h3></figcaption>${body}${block.note ? `<p class="figure-note">${esc(block.note)}</p>` : ''}</figure>`;

  function pairBars(block, data) {
    const rows = data.observations[block.rows], a = block.first, b = block.second, dp = block.decimals ?? 0, unit = block.unit || '';
    const vals = rows.flatMap((r) => [r[a.key], r[b.key], 0]), lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
    const zero = ((0 - lo) / span) * 100;
    const bar = (v, cls) => { const w = (Math.abs(v) / span) * 100, left = v < 0 ? zero - w : zero; return `<span class="ms-track"><i class="ms-bar ${cls} ${v < 0 ? 'is-down' : 'is-up'}" style="left:${left.toFixed(3)}%;width:${Math.max(w, 0.25).toFixed(3)}%"></i><i class="ms-zero" style="left:${zero.toFixed(3)}%"></i></span>`; };
    const list = rows.map((r) => `<li title="${esc(`${r.name}: ${a.label} ${sgn(r[a.key], dp)}, ${b.label} ${sgn(r[b.key], dp)} ${unit}`)}"><b class="ms-name">${esc(r.name)}</b><div class="ms-line">${bar(r[a.key], 'is-first')}<span class="ms-val">${sgn(r[a.key], dp)}</span></div><div class="ms-line">${bar(r[b.key], 'is-second')}<span class="ms-val is-strong">${sgn(r[b.key], dp)}</span></div></li>`).join('');
    const body = `<p class="ms-legend"><span class="is-first">${esc(a.label)}</span><span class="is-second">${esc(b.label)}</span><span class="ms-unit">${esc(unit)}</span></p><ul class="ms-pairs">${list}</ul>${detail([block.rowLabel || 'Row', a.label, b.label], rows.map((r) => [r.name, sgn(r[a.key], 2), sgn(r[b.key], 2)]))}`;
    return figure(block, body, 'ms-pairs-fig');
  }

  function weekBand(block, data) {
    const w = data.observations[block.rows || 'weekMoves'];
    const body = `<div class="ms-svg" data-ms-band="${esc(block.rows || 'weekMoves')}" role="img" aria-label="${esc(`${w.moves.length} weekly moves of the IHSG in 2026. Eight in ten sat between ${sgn(w.p10)}% and ${sgn(w.p90)}%. This week ${sgn(w.current)}%`)}"></div>${detail(['Week ending', 'IHSG, %'], w.moves.map((m) => [m.label, sgn(m.pct)]))}`;
    return figure(block, body, 'ms-band-fig');
  }
  // Dots stack upward where weeks share a 0.5 point bin, so no dot hides another.
  function drawBand(el, w) {
    const W = Math.max(280, el.clientWidth), narrow = W < 560, pad = 14, r = narrow ? 4 : 6, step = r * 2 + 2, bin = narrow ? 1 : 0.5;
    const lo = Math.floor(Math.min(...w.moves.map((m) => m.pct)) / 5) * 5, hi = Math.ceil(Math.max(...w.moves.map((m) => m.pct)) / 5) * 5;
    const x = (v) => pad + ((v - lo) / (hi - lo)) * (W - pad * 2), bins = {};
    const dots = w.moves.map((m) => { const k = Math.floor(m.pct / bin); bins[k] = (bins[k] || 0) + 1; return { ...m, n: bins[k], cx: x((k + 0.5) * bin) }; });
    const tall = Math.max(...Object.values(bins)), base = 62 + tall * step, H = base + 46;
    const cur = dots.find((d) => d.week === w.week);
    const ticks = []; for (let t = lo; t <= hi; t += 5) ticks.push(`<line class="ms-tick" x1="${x(t)}" x2="${x(t)}" y1="${base}" y2="${base + 6}"/><text class="ms-axis" x="${x(t)}" y="${base + 22}" text-anchor="middle">${sgn(t, 0)}%</text>`);
    const cy = (d) => base - r - 3 - (d.n - 1) * step;
    const tx = Math.min(Math.max(cur.cx, 70), W - 70);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect class="ms-band" x="${x(w.p10)}" y="40" width="${x(w.p90) - x(w.p10)}" height="${base - 40}"/><text class="ms-band-label" x="${x(w.p10) + 6}" y="55">${narrow ? '8 in 10 weeks' : `8 in 10 weeks, ${sgn(w.p10)}% to ${sgn(w.p90)}%`}</text><line class="ms-base" x1="${pad}" x2="${W - pad}" y1="${base}" y2="${base}"/><line class="ms-zero-line" x1="${x(0)}" x2="${x(0)}" y1="40" y2="${base}"/>${ticks.join('')}${dots.map((d) => `<circle class="ms-dot ${d.week === w.week ? 'is-now' : ''}" cx="${d.cx}" cy="${cy(d)}" r="${d.week === w.week ? r + 1.5 : r}"><title>${esc(d.label)}: ${sgn(d.pct)}%</title></circle>`).join('')}<line class="ms-now-line" x1="${cur.cx}" x2="${cur.cx}" y1="28" y2="${cy(cur) - r - 3}"/><text class="ms-now" x="${tx}" y="20" text-anchor="middle">This week ${sgn(w.current)}%</text></svg>`;
  }

  function lessons(block) {
    return `<section class="ms-lessons" aria-label="${esc(block.label || 'What we got wrong')}"><p class="ms-kicker">${esc(block.label || 'What we got wrong')}</p><ol>${block.items.map((i) => `<li><h3>${esc(i.name)}</h3><dl><div><dt>What we read</dt><dd>${esc(i.read)}</dd></div><div><dt>What it was</dt><dd>${esc(i.was)}</dd></div><div class="is-now"><dt>What we use here</dt><dd>${esc(i.now)}</dd></div></dl></li>`).join('')}</ol></section>`;
  }

  function validate(data, need) {
    const o = data.observations || {}, all = data.sections.flatMap((s) => s.blocks);
    for (const b of all.filter((x) => x.type === 'pairBars')) need(Array.isArray(o[b.rows]) && o[b.rows].length && b.first?.key && b.second?.key && o[b.rows].every((r) => r.name && Number.isFinite(r[b.first.key]) && Number.isFinite(r[b.second.key])), 'Paired bars are incomplete.');
    for (const b of all.filter((x) => x.type === 'weekBand')) { const w = o[b.rows || 'weekMoves']; need(w && ['p10', 'p90', 'current'].every((k) => Number.isFinite(w[k])) && Array.isArray(w.moves) && w.moves.some((m) => m.week === w.week) && w.moves.every((m) => m.label && Number.isFinite(m.pct)), 'Weekly moves are incomplete.'); }
    for (const b of all.filter((x) => x.type === 'lessons')) need(Array.isArray(b.items) && b.items.length && b.items.every((i) => i.name && i.read && i.was && i.now), 'The lessons are incomplete.');
  }
  // draw(main, selector, fn): draws now and again whenever the holder's width changes.
  function draw(main, selector, fn) {
    main.querySelectorAll(selector).forEach((el) => {
      let last = 0; const go = () => { const w = el.clientWidth; if (w && w !== last) { last = w; fn(el); } };
      go(); if ('ResizeObserver' in window) new ResizeObserver(go).observe(el);
    });
  }
  function enhance(main, data) { draw(main, '[data-ms-band]', (el) => drawBand(el, data.observations[el.dataset.msBand])); }

  window.IHSGWeeklyStyles = window.IHSGWeeklyStyles || {};
  window.IHSGWeeklyStyles.measures = { blocks: { pairBars, weekBand, lessons }, validate, enhance, kit: { fmt, sgn, esc, detail, figure, draw } };
})();
