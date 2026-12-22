/* Barometer edition style ("style": "barometer", 7 to 11 December 2026). A weather office's synoptic chart: pressure
   contours behind the page, station cards for the days, and a cold front that follows the sun from one market to the
   next. Builds on tape (day cards, call board, check) and measures (paired bars, weekly band, lessons). */
(function () {
  'use strict';
  const S = () => window.IHSGWeeklyStyles;
  // The front: markets in the order they traded, each with its own day's change. Triangles point where the front moves.
  function frontStrip(block, data) {
    const { esc, sgn, detail, figure } = S().measures.kit, rows = data.observations[block.rows], worst = Math.max(...rows.map((r) => Math.abs(r.pct)));
    const list = rows.map((r, i) => `<li class="${r.pct < 0 ? 'is-fall' : 'is-rise'}" style="--i:${i};--d:${(Math.abs(r.pct) / worst).toFixed(3)}"><span class="bm-when">${esc(r.when)}</span><span class="bm-drop" aria-hidden="true"></span><strong>${sgn(r.pct)}%</strong><b>${esc(r.place)}</b><small>${esc(r.index)}</small></li>`).join('');
    return figure(block, `<ol class="bm-front">${list}</ol>${detail(['Market', 'Index', 'Session', 'Change, %'], rows.map((r) => [r.place, r.index, r.when, sgn(r.pct)]))}`, 'bm-front-fig');
  }
  const own = { frontStrip }, blocks = { ...own };
  ['dayTape', 'marketTape', 'checkStamp', 'callBoard', 'unitScrolly', 'explorer', 'monthCloses', 'monthFlows', 'monthBars', 'bigFigure', 'pointBridge'].forEach((n) => { blocks[n] = (b, d) => S().tape.blocks[n](b, d); });
  ['pairBars', 'weekBand', 'lessons'].forEach((n) => { blocks[n] = (b, d) => S().measures.blocks[n](b, d); });
  window.IHSGWeeklyStyles = window.IHSGWeeklyStyles || {};
  window.IHSGWeeklyStyles.barometer = {
    uses: ['measures', 'tape'], crayon: true, labels: { series: 'IHSG Weekly', category: 'Update', period: 'Trading week' }, blocks,
    validate(data, need) {
      S().tape.validate(data, need); S().measures.validate(data, need);
      for (const b of data.sections.flatMap((s) => s.blocks).filter((x) => x.type === 'frontStrip')) { const r = data.observations[b.rows]; need(Array.isArray(r) && r.length > 1 && r.every((x) => x.place && x.index && x.when && Number.isFinite(x.pct)), 'The front needs markets with a session and a change.'); }
    },
    enhance(main, data) { S().tape.enhance(main, data); S().measures.enhance(main, data); },
  };
})();
