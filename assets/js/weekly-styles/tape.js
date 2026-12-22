/* Tape edition style for the shared weekly renderer ("style": "tape").
   A ticker-tape and ledger look for the weekly, drawn in crayon. It builds on the monthly style ("uses": ["monthly"]): the
   monthly's charts are reused as they are, told to speak of a week, and restyled by tape.css. It adds three
   blocks of its own: dayTape (one perforated ticket per trading day), marketTape (the same tickets for another
   market, such as Wall Street), checkStamp (last week's call, stamped)
   and callBoard (the week's call with the readings behind it). It never supplies market facts: every value
   comes from the edition's observations or the block's own text. */
(function () {
  'use strict';
  const MINUS = '−';
  const fmt = (v, d = 2) => (v < 0 ? MINUS : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (v, d = 2) => (v > 0 ? '+' : '') + fmt(v, d) + '%';
  const rp = (v, d = 2, unit = 'bn') => `${v > 0 ? '+' : v < 0 ? MINUS : ''}Rp${fmt(Math.abs(v), d)}${unit}`;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const tone = (v) => (v > 0 ? 'is-up' : v < 0 ? 'is-down' : 'is-flat');
  const monthly = () => window.IHSGWeeklyStyles.monthly;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const detail = (heads, rows) => `<details class="weekly-data-detail"><summary>View exact observations</summary><div class="market-table-wrap" role="region" aria-label="Exact observations" tabindex="0"><table class="market-table"><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

  // One ticket per trading day, torn from a tape. The range bar of every ticket uses the week's low and high,
  // so the days can be compared by eye. The close sits on its bar as a notch.
  function dayTape(block, data) {
    const rows = data.observations[block.rows || 'days'];
    const lo = Math.min(...rows.map((r) => r.low)), hi = Math.max(...rows.map((r) => r.high)), span = hi - lo || 1;
    const at = (v) => ((v - lo) / span) * 100;
    const tickets = rows.map((r, i) => `<li class="tp-ticket ${tone(r.changePct)}" style="--i:${i}">
      <p class="tp-ticket-day"><span>${esc(r.weekday.slice(0, 3))}</span><time datetime="${esc(r.date)}">${esc(r.label)}</time></p>
      <p class="tp-ticket-close">${fmt(r.close, 3)}</p>
      <p class="tp-ticket-chg">${pct(r.changePct)}</p>
      <div class="tp-range" role="img" aria-label="Range ${fmt(r.low, 3)} to ${fmt(r.high, 3)}, close ${fmt(r.close, 3)}"><span class="tp-range-bar" style="left:${at(r.low).toFixed(2)}%;width:${Math.max(1, at(r.high) - at(r.low)).toFixed(2)}%"></span><span class="tp-range-close" style="left:${at(r.close).toFixed(2)}%"></span></div>
      <dl class="tp-ticket-rows">
        <div><dt>Foreign net</dt><dd class="${tone(r.netBn)}">${rp(r.netBn)}</dd></div>
        <div><dt>Regular value</dt><dd>Rp${fmt(r.valueTn, 2)}tn</dd></div>
        <div><dt>JISDOR</dt><dd>${fmt(r.jisdor, 0)}</dd></div>
      </dl></li>`).join('');
    const table = detail(['Day', 'Close', 'Change', 'High', 'Low', 'Foreign net, Rp bn', 'Regular value, Rp tn', 'JISDOR'],
      rows.map((r) => [`${r.weekday} ${r.label}`, fmt(r.close, 3), pct(r.changePct), fmt(r.high, 3), fmt(r.low, 3), `${r.netBn > 0 ? '+' : ''}${fmt(r.netBn)}`, fmt(r.valueTn), fmt(r.jisdor, 0)]));
    return `<figure class="research-figure tp-tape-fig"><figcaption><span class="figure-label">${esc(block.label || 'DATA')}</span><h3>${esc(block.title || '')}</h3></figcaption><ol class="tp-tape">${tickets}</ol><p class="tp-tape-scale"><span>Week low ${fmt(lo, 3)}</span><span>Week high ${fmt(hi, 3)}</span></p>${block.note ? `<p class="figure-note">${esc(block.note)}</p>` : ''}${table}</figure>`;
  }

  // The same tickets for a market without IDX's daily tables (Wall Street): the headline index's close and change,
  // a notch for where that close sat among the week's closes, the other readings named by block.fields, and the
  // day's driver in the edition's words. A missing reading prints "n/a", never a guess.
  function marketTape(block, data) {
    const rows = data.observations[block.rows], h = block.head, fields = block.fields || [];
    const closes = rows.map((r) => r[h.key]), lo = Math.min(...closes), hi = Math.max(...closes), span = hi - lo || 1;
    const at = (v) => ((v - lo) / span) * 100;
    const show = (r, f) => (Number.isFinite(r[f.key]) ? (f.signed ? pct(r[f.key], f.dp ?? 2) : `${fmt(r[f.key], f.dp ?? 2)}${f.unit || ''}`) : 'n/a');
    const tickets = rows.map((r, i) => `<li class="tp-ticket ${tone(r[h.change])}" style="--i:${i}">
      <p class="tp-ticket-day"><span>${esc(r.weekday.slice(0, 3))}</span><time datetime="${esc(r.date)}">${esc(r.label)}</time></p>
      <p class="tp-ticket-close"><small class="tp-ticket-index">${esc(h.label)}</small>${fmt(r[h.key], h.dp ?? 2)}</p>
      <p class="tp-ticket-chg">${pct(r[h.change])}</p>
      <div class="tp-range is-level" role="img" aria-label="${esc(h.label)} close ${fmt(r[h.key], h.dp ?? 2)}, between the week's lowest close ${fmt(lo, h.dp ?? 2)} and highest ${fmt(hi, h.dp ?? 2)}"><span class="tp-range-close" style="left:${at(r[h.key]).toFixed(2)}%"></span></div>
      <dl class="tp-ticket-rows">${fields.map((f) => `<div><dt>${esc(f.label)}</dt><dd class="${f.signed && Number.isFinite(r[f.key]) ? tone(r[f.key]) : ''}">${show(r, f)}</dd></div>`).join('')}</dl>
      ${r.note ? `<p class="tp-ticket-note">${esc(r.note)}</p>` : ''}</li>`).join('');
    const table = detail(['Day', h.label, 'Change', ...fields.map((f) => f.label), 'What moved it'],
      rows.map((r) => [`${r.weekday} ${r.label}`, fmt(r[h.key], h.dp ?? 2), pct(r[h.change]), ...fields.map((f) => show(r, f)), r.note || '']));
    return `<figure class="research-figure tp-tape-fig"><figcaption><span class="figure-label">${esc(block.label || 'DATA')}</span><h3>${esc(block.title || '')}</h3></figcaption><ol class="tp-tape">${tickets}</ol><p class="tp-tape-scale"><span>Lowest close ${fmt(lo, h.dp ?? 2)}</span><span>Highest close ${fmt(hi, h.dp ?? 2)}</span></p>${block.note ? `<p class="figure-note">${esc(block.note)}</p>` : ''}${table}</figure>`;
  }

  // Last week's call, checked: a rubber stamp with the old call and the verdict, then each signpost with a
  // small stamp of its own. The statuses are the edition's words, never computed here.
  const STATUS = { met: 'Met', missed: 'Missed', partly: 'Partly' };
  function checkStamp(block) {
    const posts = block.signposts.map((s, i) => `<li class="tp-post is-${esc(s.status)}" style="--i:${i}"><span class="tp-mini">${esc(STATUS[s.status])}</span><h4>${esc(s.name)}</h4><p><b>${esc(block.wantedLabel || 'We wanted')}</b> ${esc(s.wanted)}</p><p><b>What happened</b> ${esc(s.happened)}</p></li>`).join('');
    return `<figure class="tp-check"><div class="tp-check-head"><div class="tp-stamp" role="img" aria-label="Last week's call: ${esc(block.previous)}. Verdict: ${esc(block.verdict)}"><span class="tp-stamp-top">Last call</span><strong>${esc(block.previous)}</strong><span class="tp-stamp-verdict">${esc(block.verdict)}</span></div><div><p class="tp-kicker">${esc(block.label || 'Checking last week')}</p><p class="tp-check-text">${esc(block.text)}</p></div></div><ol class="tp-posts">${posts}</ol></figure>`;
  }

  // The week's call with the readings behind it. The tally only counts the edition's own tones. The call and
  // the confidence are written by the editor, so disagreement shows beside the call instead of replacing it.
  const ARROW = { up: '▲', down: '▼', flat: '■' };
  function callBoard(block) {
    const count = (t) => block.signals.filter((s) => s.tone === t).length;
    const tally = ['up', 'flat', 'down'].map((t) => `<span class="tp-tally-${t}">${ARROW[t]} ${count(t)}</span>`).join('');
    const signals = block.signals.map((s, i) => `<li class="tp-signal is-${esc(s.tone)}" style="--i:${i}"><span class="tp-signal-arrow" aria-hidden="true">${ARROW[s.tone]}</span><b>${esc(s.name)}</b><span>${esc(s.reading)}</span><span class="tp-sr">${s.tone === 'up' ? 'points up' : s.tone === 'down' ? 'points down' : 'mixed'}</span></li>`).join('');
    return `<section class="tp-board" aria-label="${esc(block.label || 'Our read')}"><div class="tp-board-call"><p class="tp-kicker">${esc(block.label || 'Our read')}</p><p class="tp-board-word">${esc(block.call)}</p><p class="tp-board-lean">${esc(block.lean || '')}</p><p class="tp-board-conf">Confidence <b>${esc(block.confidence)}</b></p><p class="tp-tally" aria-label="${count('up')} up, ${count('flat')} mixed, ${count('down')} down">${tally}</p></div><div class="tp-board-body"><ul class="tp-signals">${signals}</ul><p class="tp-board-text">${esc(block.text)}</p></div></section>`;
  }

  // The monthly blocks, each told it is drawing a week.
  const reused = ['unitScrolly', 'marketScrolly', 'marketBoard', 'explorer', 'monthCloses', 'monthFlows', 'monthBars', 'sectorCards', 'bigFigure', 'pointBridge'];
  const blocks = { dayTape, marketTape, checkStamp, callBoard };
  reused.forEach((name) => { blocks[name] = (block, data) => monthly().blocks[name]({ period: 'week', ...block }, data); });

  function validate(data, requireField) {
    monthly().validate(data, requireField);
    const o = data.observations || {}, all = data.sections.flatMap((s) => s.blocks);
    for (const b of all.filter((x) => x.type === 'dayTape')) {
      const r = o[b.rows || 'days'];
      requireField(Array.isArray(r) && r.length >= 1 && r.every((d) => d.date && d.label && d.weekday && ['close', 'changePct', 'high', 'low', 'netBn', 'valueTn', 'jisdor'].every((k) => Number.isFinite(d[k])) && d.low <= d.close && d.close <= d.high), 'Day tickets are incomplete.');
    }
    for (const b of all.filter((x) => x.type === 'marketTape')) {
      const r = o[b.rows], h = b.head || {};
      requireField(/^[a-zA-Z]+$/.test(b.rows || '') && h.key && h.change && h.label && Array.isArray(r) && r.length >= 1 && r.every((d) => d.date && d.label && d.weekday && Number.isFinite(d[h.key]) && Number.isFinite(d[h.change])) && (b.fields || []).every((f) => f.key && f.label), 'Market tickets are incomplete.');
    }
    for (const b of all.filter((x) => x.type === 'checkStamp')) requireField(b.previous && b.verdict && b.text && Array.isArray(b.signposts) && b.signposts.length && b.signposts.every((s) => s.name && s.wanted && s.happened && STATUS[s.status]), 'The call check is incomplete.');
    for (const b of all.filter((x) => x.type === 'callBoard')) requireField(b.call && b.confidence && b.text && Array.isArray(b.signals) && b.signals.length && b.signals.every((s) => s.name && s.reading && ARROW[s.tone]), 'The call board is incomplete.');
  }

  // A running tape of the week's largest movers by IHSG points, under the opener. It repeats figures shown in
  // the edition, so screen readers skip it.
  function ticker(main, data) {
    const u = data.observations.units, c = data.observations.closes;
    if (!u || !c || main.querySelector('.tp-ticker')) return;
    const rows = [...u.rows].sort((a, b) => b[1] - a[1]), pick = [...rows.slice(0, 8), ...rows.slice(-6)];
    const ihsg = c.at(-1).close, chg = (ihsg / c[0].close - 1) * 100;
    const tick = (name, val, sub) => `<span class="tp-tick"><b>${esc(name)}</b><span class="${tone(sub)}">${sub > 0 ? '▲' : sub < 0 ? '▼' : '■'} ${esc(val)}</span></span>`;
    const run = `<span class="tp-ticker-run">${tick('IHSG', `${fmt(ihsg, 3)} ${pct(chg)}`, chg)}${pick.map((r) => tick(r[0], `${pct(r[2])} ${r[1] > 0 ? '+' : ''}${fmt(r[1], 2)} pts`, r[2])).join('')}</span>`;
    const el = document.createElement('div');
    el.className = 'tp-ticker'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="tp-ticker-track">${run}${run}</div>`;
    const anchor = main.querySelector('.market-grid');
    if (anchor) anchor.before(el);
  }

  function enhance(main, data) {
    monthly().enhance(main, data);
    ticker(main, data);
    // Competing-explanations tables: the verdict column becomes a small stamp. The words stay the same.
    main.querySelectorAll('.market-table').forEach((t) => {
      const heads = t.tHead ? [...t.tHead.rows[0].cells] : [];
      if (!heads.length || heads.at(-1).textContent.trim() !== 'Fits?') return;
      [...t.tBodies[0].rows].forEach((r) => { const c = r.cells[r.cells.length - 1], v = c.textContent.trim(); c.innerHTML = `<span class="tp-verdict is-${esc(v.toLowerCase())}">${esc(v)}</span>`; });
    });
    if (reduce || !('IntersectionObserver' in window)) return;
    main.classList.add('tp-anim');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('is-in'); } }), { threshold: 0.2 });
    main.querySelectorAll('.tp-tape, .tp-check, .tp-board').forEach((el) => io.observe(el));
  }

  window.IHSGWeeklyStyles = window.IHSGWeeklyStyles || {};
  window.IHSGWeeklyStyles.tape = {
    uses: ['monthly'],
    crayon: true,
    labels: { series: 'IHSG Weekly', category: 'Update', period: 'Trading week' },
    blocks,
    validate,
    enhance,
  };
})();
