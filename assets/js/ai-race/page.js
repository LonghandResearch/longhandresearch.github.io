/* The AI Race: redraws charts at the reader's width, tooltips, the payoff calculator and the progress runner. */
(function () {
  'use strict';
  const C = window.AIRaceCharts, node = document.getElementById('air-data');
  if (!C || !node) return;
  const D = JSON.parse(node.textContent), only = { timeline: 'all' };
  const draw = (el) => { const W = Math.round(el.clientWidth); if (!W || el._w === W + (only[el.dataset.chart] || '')) return; el._w = W + (only[el.dataset.chart] || ''); el.innerHTML = C[el.dataset.chart](D, Math.max(300, W), only[el.dataset.chart]); };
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
      calc.querySelector('[data-cover]').textContent = `${cover}%`; calc.querySelector('[data-fill]').style.width = `${Math.min(100, cover)}%`;
    };
    calc.addEventListener('input', run);
  }

  const clocks = document.querySelector('.air-clocks');
  if (clocks && 'IntersectionObserver' in window) new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { clocks.classList.add('run'); o.disconnect(); } }), { threshold: 0.35 }).observe(clocks);
  const lane = document.querySelector('.air-progress');
  if (lane) { let on = false; const move = () => { on = false; const h = document.documentElement.scrollHeight - innerHeight; lane.style.setProperty('--run', `${h > 0 ? scrollY / h * (innerHeight - 22) : 0}px`); }; addEventListener('scroll', () => { if (!on) { on = true; requestAnimationFrame(move); } }, { passive: true }); move(); }
})();
