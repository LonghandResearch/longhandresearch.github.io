/* Timetable edition style ("style": "timetable", 14 to 18 December 2026). A station board and a train graph: the week was a
   round trip. Builds on tape (day cards, call board, check) and measures (paired bars, weekly band, lessons).
   Adds roundTrip (index lines from one starting point) and handovers (large negotiated trades, from holder to holder). */
(function () {
  'use strict';
  const S = () => window.IHSGWeeklyStyles;
  function roundTrip(block, data) {
    const { esc, sgn, detail, figure } = S().measures.kit, t = data.observations[block.rows];
    const legend = `<p class="tt-legend">${t.series.map((s, i) => `<span class="tt-k${i}">${esc(s.name)}</span>`).join('')}</p>`;
    return figure(block, `${legend}<div class="ms-svg" data-tt-trip="${esc(block.rows)}" role="img" aria-label="${esc(t.series.map((s) => `${s.name} ended ${sgn(s.pct.at(-1))}%`).join('. '))}"></div>${detail(['Day', ...t.series.map((s) => `${s.name}, %`)], t.labels.map((l, i) => [l, ...t.series.map((s) => sgn(s.pct[i]))]))}`, 'tt-trip-fig');
  }
  function drawTrip(el, t) {
    const { esc, sgn } = S().measures.kit, W = Math.max(280, el.clientWidth), narrow = W < 560, H = narrow ? 300 : 400, L = narrow ? 38 : 52, R = narrow ? 62 : 150, T = 18, B = 34;
    const all = t.series.flatMap((s) => s.pct), lo = Math.floor(Math.min(...all)), hi = Math.ceil(Math.max(...all));
    const x = (i) => L + (i / (t.labels.length - 1)) * (W - L - R), y = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
    const grid = []; for (let v = lo; v <= hi; v++) grid.push(`<line class="tt-grid ${v === 0 ? 'is-zero' : ''}" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ms-axis" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${sgn(v, 0)}%</text>`);
    const days = t.labels.map((l, i) => `<line class="tt-day" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}"/><text class="ms-axis" x="${x(i)}" y="${H - 10}" text-anchor="middle">${esc(narrow ? l.split(' ')[0] : l)}</text>`).join('');
    const ends = t.series.map((s, i) => ({ i, v: s.pct.at(-1), name: s.name, at: y(s.pct.at(-1)) })).sort((a, b) => a.at - b.at);
    for (let k = 1; k < ends.length; k++) ends[k].at = Math.max(ends[k].at, ends[k - 1].at + (narrow ? 17 : 20));
    const lines = t.series.map((s, i) => `<polyline class="tt-line tt-s${i}" points="${s.pct.map((v, j) => `${x(j)},${y(v)}`).join(' ')}"/>${s.pct.map((v, j) => `<circle class="tt-dot tt-s${i}" cx="${x(j)}" cy="${y(v)}" r="4.5"><title>${esc(s.name)}, ${esc(t.labels[j])}: ${sgn(v)}%</title></circle>`).join('')}`).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${grid.join('')}${days}${lines}${ends.map((e) => `<text class="tt-end" x="${W - R + 11}" y="${e.at + 5}">${sgn(e.v)}%${narrow ? '' : ` ${esc(e.name)}`}</text>`).join('')}</svg>`;
  }
  function handovers(block, data) {
    const { esc, fmt, detail, figure } = S().measures.kit, rows = data.observations[block.rows];
    const list = rows.map((r) => `<li><p class="tt-tick"><b>${esc(r.ticker)}</b><span>${esc(r.day)}</span></p><p class="tt-from">${esc(r.seller)}</p><p class="tt-arrow" aria-hidden="true"><span>${fmt(r.sharePct)}%</span></p><p class="tt-to">${esc(r.buyer)}</p><p class="tt-sum"><b>Rp${fmt(r.valueBn, 1)}bn</b><span>${esc(r.tag)}</span></p></li>`).join('');
    return figure(block, `<ol class="tt-hand">${list}</ol>${detail(['Stock', 'Day', 'Seller', 'Buyer', 'Share of company, %', 'Value, Rp bn', 'Filed as'], rows.map((r) => [r.ticker, r.day, r.seller, r.buyer, fmt(r.sharePct), fmt(r.valueBn, 1), r.tag]))}`, 'tt-hand-fig');
  }
  const blocks = { roundTrip, handovers };
  ['dayTape', 'marketTape', 'checkStamp', 'callBoard', 'unitScrolly', 'explorer', 'monthCloses', 'monthFlows', 'monthBars', 'bigFigure', 'pointBridge'].forEach((n) => { blocks[n] = (b, d) => S().tape.blocks[n](b, d); });
  ['pairBars', 'weekBand', 'lessons'].forEach((n) => { blocks[n] = (b, d) => S().measures.blocks[n](b, d); });
  window.IHSGWeeklyStyles = window.IHSGWeeklyStyles || {};
  window.IHSGWeeklyStyles.timetable = {
    uses: ['measures', 'tape'], crayon: true, labels: { series: 'IHSG Weekly', category: 'Update', period: 'Trading week' }, blocks,
    validate(data, need) {
      S().tape.validate(data, need); S().measures.validate(data, need);
      const o = data.observations, all = data.sections.flatMap((s) => s.blocks);
      for (const b of all.filter((x) => x.type === 'roundTrip')) { const t = o[b.rows]; need(t && Array.isArray(t.labels) && t.labels.length > 2 && Array.isArray(t.series) && t.series.length && t.series.every((s) => s.name && s.pct.length === t.labels.length && s.pct.every(Number.isFinite)), 'The round trip needs one value per day for each index.'); }
      for (const b of all.filter((x) => x.type === 'handovers')) need(Array.isArray(o[b.rows]) && o[b.rows].length && o[b.rows].every((r) => r.ticker && r.day && r.seller && r.buyer && r.tag && Number.isFinite(r.sharePct) && Number.isFinite(r.valueBn)), 'A handover is incomplete.');
    },
    enhance(main, data) { S().tape.enhance(main, data); S().measures.enhance(main, data); S().measures.kit.draw(main, '[data-tt-trip]', (el) => drawTrip(el, data.observations[el.dataset.ttTrip])); },
  };
})();
