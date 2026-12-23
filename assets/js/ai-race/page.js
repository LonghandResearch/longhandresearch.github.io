/* The AI Race: redraws charts at the reader's width, tooltips, the payoff calculator and the motion. */
(function () {
  'use strict';
  const C = window.AIRaceCharts, node = document.getElementById('air-data');
  if (!C || !node) return;
  const D = JSON.parse(node.textContent), only = { timeline: 'all' };
  const draw = (el) => {
    const W = Math.round(el.clientWidth), arg = el._live ? 'live' : only[el.dataset.chart], key = W + (arg || '');
    if (!W || el._w === key) return;
    el._w = key; el.innerHTML = C[el.dataset.chart](D, Math.max(300, W), arg);
    if (el._live) { el._stage = stage(el); el._stage(el._t || 0); }
  };
  const charts = [...document.querySelectorAll('[data-chart]')];
  charts.forEach(draw);
  if ('ResizeObserver' in window) { const ro = new ResizeObserver((es) => es.forEach((e) => draw(e.target))); charts.forEach((c) => ro.observe(c)); }

  // one tooltip for mouse, touch and keyboard
  const tip = document.querySelector('.air-tip');
  const show = (t, x, y) => { tip.textContent = t.dataset.tip; tip.classList.add('on'); const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px'; tip.style.top = (y - h - 14 < 8 ? y + 18 : y - h - 14) + 'px'; };
  const hide = () => tip.classList.remove('on');
  document.addEventListener('pointermove', (e) => { const t = e.target.closest?.('[data-tip]'); if (t) show(t, e.clientX, e.clientY); else hide(); }, { passive: true });
  document.addEventListener('pointerdown', (e) => { const t = e.target.closest?.('[data-tip]'); if (t) show(t, e.clientX, e.clientY); else hide(); }, { passive: true });
  document.addEventListener('focusin', (e) => { const t = e.target.closest?.('[data-tip]'); if (t && t.matches(':focus-visible')) { const b = t.getBoundingClientRect(); show(t, b.left + b.width / 2, b.top); } });
  document.addEventListener('focusout', hide); addEventListener('scroll', hide, { passive: true });

  document.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => {
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    only.timeline = b.dataset.w; draw(document.querySelector('[data-chart="timeline"]'));
  }));

  const calc = document.querySelector('[data-calc]');
  if (calc) {
    const get = (k) => +calc.querySelector(`[data-k="${k}"]`).value, out = (k, v) => { calc.querySelector(`[data-o="${k}"]`).textContent = v; };
    const run = () => {
      const life = get('life'), m = get('margin') / 100, r = get('ret') / 100, ai = get('ai') / 100;
      let sum = 0; for (const [y, v] of Object.entries(D.payoff.capex)) if (+y > 2026 - life) sum += v;
      const need = sum * ai * (1 / life + r) / m, cover = Math.round(D.payoff.total / need * 100);
      out('life', `${life} years`); out('margin', `${get('margin')}%`); out('ret', `${get('ret')}%`); out('ai', `${get('ai')}%`);
      calc.querySelector('[data-need]').textContent = `$${Math.round(need).toLocaleString('en-US')}bn`;
      calc.querySelector('[data-cover]').textContent = `${cover}%`; only.meter = cover; draw(calc.querySelector('[data-chart="meter"]'));
    };
    calc.addEventListener('input', run);
  }

  // ---------- motion ----------
  // Everything moves at twelve drawings a second, as a flip book does. It also keeps the paper grain cheap to repaint.
  // Without script, or with reduced motion, the finished drawing is simply there.
  const STEP = 1000 / 12, unit = (v) => Math.max(0, Math.min(1, v)), slow = (u) => 1 - (1 - u) ** 2.1;
  const film = (total, frame, done) => { const t0 = performance.now(); let last = -1; const tick = (now) => { const k = Math.floor((now - t0) / STEP), t = k * STEP; if (t >= total) { done(); return; } if (k !== last) { last = k; frame(t, k); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
  // a stroke is drawn from its first point to its last
  const trace = (e, u) => { if (u >= 1) { e.style.visibility = e.style.strokeDasharray = e.style.strokeDashoffset = ''; return; } e.setAttribute('pathLength', 1); e.style.visibility = u <= 0 ? 'hidden' : ''; e.style.strokeDasharray = '1 2'; e.style.strokeDashoffset = 1 - u; };
  const clean = (e) => { e.style.visibility = e.style.strokeDasharray = e.style.strokeDashoffset = e.style.opacity = ''; e.removeAttribute('pathLength'); };

  // the scoreboard: two runs, and a machine that lays its own lane
  const RUN = [[150, 2100], [350, 1600], [0, 3000]], PEN = 105;
  function stage(el) {
    const svg = el.querySelector('svg'), $ = (q) => [...svg.querySelectorAll(q)], acts = $('.act'), trails = $('.trail'), nums = $('.num').map((g) => [...g.children]), said = $('.said');
    svg.insertAdjacentHTML('afterbegin', `<clipPath id="air-lay"><rect x="-10" y="0" width="10" height="${svg.viewBox.baseVal.height}"/></clipPath>`);
    const cut = svg.querySelector('#air-lay rect'); $('.lay').forEach((g) => g.setAttribute('clip-path', 'url(#air-lay)'));
    return (t, k = 0) => {
      acts.forEach((g, i) => {
        const [wait, dur] = RUN[i], u = slow(unit((t - wait) / dur)), to = +g.dataset.x, at = +g.dataset.from + (to - g.dataset.from) * u, moving = u < 1;
        g.setAttribute('transform', `translate(${(at - to).toFixed(1)} ${moving && i < 2 && k % 2 ? -3 : 0})`);
        [...g.children].forEach((d, n) => { d.style.display = n === (moving ? k % 4 : 0) ? '' : 'none'; });
        trails.forEach((d) => { if (+d.dataset.lane === i) d.style.visibility = +d.dataset.x < at - 30 || !moving ? '' : 'hidden'; });
        if (i === 2) cut.setAttribute('width', at + 12);
        const s0 = wait + dur * 0.86; nums[i].forEach((e, n) => trace(e, (t - s0 - Math.floor(n / 2) * PEN) / PEN));
        said[i].style.opacity = unit((t - s0 - nums[i].length / 2 * PEN) / 250);
      });
    };
  }
  const board = document.querySelector('[data-chart="board"]'), again = document.querySelector('.air-again');
  const run = () => { if (board._on) return; board._on = true; board._live = true; board._t = 0; again.hidden = true; draw(board); film(4200, (t, k) => { board._t = t; board._stage(t, k); }, () => { board._on = board._live = false; board._t = 0; draw(board); again.hidden = false; }); };

  // the other drawings: lines are pulled, bars are coloured in, dots land in order of date or size
  const colourIn = (el) => {
    const svg = el.querySelector('svg'), wax = svg && svg.querySelector('.wax'); if (!wax) return;
    const { width: W, height: H } = svg.viewBox.baseVal, jobs = [], add = (e, t0, dur) => jobs.push([e, t0, dur, e.classList.contains('stroke')]);
    let n = 0;
    for (const e of wax.children) {
      if (e.matches('.mark, .ribbon')) {
        const flow = e.matches('.ribbon'), box = flow ? e.getBBox() : null, t0 = flow ? (box.x > W * 0.35 ? 650 : 0) + box.y / H * 350 : n++ * 95; let q = 0;
        for (const c of e.children) { if (c.matches('.hit')) continue; if (flow) add(c, t0 + (c.matches('.flow') ? 420 : (q++ % 5) * 60), c.matches('.flow') ? 400 : 700); else if (c.matches('.edge')) add(c, t0, 320); else if (c.matches('.wash')) add(c, t0 + 250, 300); else add(c, t0 + 160 + (c.matches('.deep') ? 260 : 0), 480); }
        continue;
      }
      const b = e.getBBox(), line = e.matches('.stroke') && b.width > W * 0.4;
      if (line) add(e, 0, 1300); else if (e.matches('.band')) add(e, 900, 500); else add(e, b.x / W * 1300 + b.y / H * 160, e.matches('.stroke') ? 260 : 170);
    }
    const ends = jobs.reduce((m, j) => Math.max(m, j[1] + j[2]), 0);
    for (let e = wax.nextElementSibling; e; e = e.nextElementSibling) if (e.matches('text')) jobs.push([e, Math.min(ends, e.getBBox().x / W * 1300 + 260), 200, false]);
    const frame = (t) => { for (const j of jobs) { if (j[4]) continue; const u = (t - j[1]) / j[2]; if (j[3]) trace(j[0], u); else j[0].style.opacity = u >= 1 ? '' : unit(u); if (u >= 1) j[4] = true; } };
    frame(0); film(ends + 260, frame, () => jobs.forEach((j) => clean(j[0])));
  };
  const write = (el) => { const e = [...el.querySelectorAll('.stroke')]; const frame = (t) => e.forEach((p, i) => trace(p, (t - Math.floor(i / 2) * 170) / 170)); frame(0); film(e.length / 2 * 170 + 90, frame, () => e.forEach(clean)); };

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (board && again && !calm.matches && 'IntersectionObserver' in window) {
    const rest = [...charts.filter((c) => c !== board), ...document.querySelectorAll('.air-no')], show = () => { io.disconnect(); rest.forEach((e) => e.classList.remove('wait')); };
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      if (e.target === board) run(); else try { if (e.target.matches('.air-no')) write(e.target); else colourIn(e.target); } finally { e.target.classList.remove('wait'); }
    }), { threshold: 0.3, rootMargin: '0px 0px -8% 0px' });
    rest.forEach((e) => { e.classList.add('wait'); io.observe(e); });
    board._live = true; draw(board); io.observe(board);
    again.addEventListener('click', run);
    calm.addEventListener('change', () => { if (calm.matches) show(); }); addEventListener('beforeprint', () => { show(); if (!board._on) { board._live = false; draw(board); } });
  }
})();
