/* Longhand Outlook 2027: draws the exhibits from the frozen model files.
   Every value on screen is read from the model bundle, outlook-2027/data/outlook-2027-models.json. Nothing is typed in. */
(function () {
  'use strict';
  const C = window.OutlookCharts;
  const { el, text, num, pct, signed, linear, logScale, ticks, extent, path, bar, tooltip, row, mount, svgIn, table, xAxis, yAxis } = C;
  const BUNDLE = 'outlook-2027/data/outlook-2027-models.json'; /* one file holding every model, built by scripts/outlook-2027-bundle-models.mjs */
  const FILES = ['garch-ranges', 'oil-forecast-test', 'cape-regression', 'sp-bootstrap', 'recession-probit', 'var-transmission', 'idx-history', 'us-industries', 'growth-market', 'indonesia-policy', 'commodities', 'commodity-forecast', 'scenarios', 'stance'];
  /* Reading a colour makes the browser restyle the page if anything was drawn since the last read. The
     exhibits ask for a colour hundreds of times between drawing steps, so the palette is read once, kept
     for the task in hand and dropped after it, or as soon as the theme changes. */
  const PALETTE = ['--o-band', '--o-call', '--o-ink', '--o-ink-3', '--o-paper', '--o-rule-2', '--o-shade', '--viz-1', '--viz-2', '--viz-3', '--viz-4', '--viz-up', '--viz-down', '--viz-up-ink', '--viz-down-ink'];
  let palette = null, paletteTheme = '';
  const css = (name) => {
    const theme = document.documentElement.getAttribute('data-theme');
    if (!palette || paletteTheme !== theme) {
      const style = getComputedStyle(document.body);
      palette = new Map(PALETTE.map((n) => [n, style.getPropertyValue(n).trim()]));
      paletteTheme = theme;
      setTimeout(() => { palette = null; }, 0);
    }
    if (!palette.has(name)) palette.set(name, getComputedStyle(document.body).getPropertyValue(name).trim());
    return palette.get(name);
  };
  const q = (sel) => document.querySelector(sel);
  const fmtDate = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const monthName = (p) => new Date(p + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const monthLong = (p) => new Date(p + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  const monthIndex = (p) => { const [y, m] = p.split('-').map(Number); return y * 12 + (m - 1); };
  const narrow = (w) => w < 560;

  /* ---------- The range board ---------- */
  function boardRows(m) {
    const g = m['garch-ranges'].results;
    const rows = [];
    const add = (key, label, sub, digits) => {
      const r = g[key], h = r.next12mHistVariance, last = h.lastLevel;
      rows.push({
        label, sub, digits, last,
        lo: h.level.p10 / last - 1, q1: h.level.p25 / last - 1, med: h.level.p50 / last - 1, q3: h.level.p75 / last - 1, hi: h.level.p90 / last - 1,
        levels: [h.level.p10, h.level.p50, h.level.p90],
        method: h.driftLog ? 'Past year of volatility, centred on the record of up years' : 'Past year of volatility, centred on the latest level',
      });
    };
    add('fred.SP500', 'S&P 500', `${num(g['fred.SP500'].next12mHistVariance.lastLevel, 2)} on ${fmtDate(g['fred.SP500'].lastDate)}`, 0);
    add('fred.NASDAQCOM', 'Nasdaq Composite', `${num(g['fred.NASDAQCOM'].next12mHistVariance.lastLevel, 2)} on ${fmtDate(g['fred.NASDAQCOM'].lastDate)}`, 0);
    add('fred.NASDAQ100', 'Nasdaq 100', `${num(g['fred.NASDAQ100'].next12mHistVariance.lastLevel, 2)} on ${fmtDate(g['fred.NASDAQ100'].lastDate)}`, 0);
    add('fred.DJIA', 'Dow Jones', `${num(g['fred.DJIA'].next12mHistVariance.lastLevel, 2)} on ${fmtDate(g['fred.DJIA'].lastDate)}`, 0);
    add('ihsg', 'IHSG', `${num(g.ihsg.next12mHistVariance.lastLevel, 2)} at end ${monthLong(g.ihsg.lastMonth)}`, 0);
    add('usdidr', 'Rupiah per dollar', `${num(g.usdidr.next12mHistVariance.lastLevel, 0)} at end ${monthLong(g.usdidr.lastMonth)}, up means weaker`, 0);
    const b = m['oil-forecast-test'].results.brent.current;
    const base = b.latestCompleteMonthActual;
    rows.push({
      label: 'Brent, 2027 average', sub: `$${num(base, 2)} in ${monthLong(b.latestCompleteMonth)}`, digits: 1, last: base,
      // Centred on no change, the rule the EIA's own forecasts did not beat. The EIA path is in Exhibit 12.
      lo: b.noChangeBand10to90_fromPastNoChangeErrors[0] / base - 1, med: 0, hi: b.noChangeBand10to90_fromPastNoChangeErrors[1] / base - 1,
      levels: [b.noChangeBand10to90_fromPastNoChangeErrors[0], base, b.noChangeBand10to90_fromPastNoChangeErrors[1]],
      method: `No change from ${monthLong(b.latestCompleteMonth)}, band from that rule's past errors`, prefix: '$',
    });
    return rows;
  }

  function drawBoard(container, rows) {
    container.classList.add('animate');
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const labelW = sm ? 0 : Math.min(230, w * 0.24);
      // Three value columns, each wide enough for a five digit level with its comma
      const valW = sm ? 0 : Math.min(210, Math.max(180, w * 0.2));
      const colX = (j) => w - valW + (j + 0.5) * (valW / 3);
      const rowH = sm ? 74 : 54, top = 30, h = top + rows.length * rowH + 12;
      const svg = svgIn(container, w, h, 'Twelve month ranges for US indices, the IHSG, the rupiah and Brent');
      const all = rows.flatMap((r) => [r.lo, r.hi]);
      const [lo0, hi0] = extent(all, 0.06);
      const lo = Math.min(lo0, -0.05), hi = Math.max(hi0, 0.05);
      // On a phone the 10th and 90th percent labels sit beside the bar ends, so leave room for them
      const x = linear(lo, hi, labelW + (sm ? 40 : 8), w - valW - (sm ? 40 : 20));
      const tv = ticks(lo, hi, sm ? 4 : 8);
      const g = el('g', {}, svg);
      tv.forEach((v) => {
        // Only the zero line runs down the board. The squared paper gives the other steps.
        if (v === 0) el('line', { x1: x(v), x2: x(v), y1: top - 6, y2: h - 8, class: 'rng-zero' }, g);
        text(g, x(v), top - 12, v === 0 ? '0' : signed(v * 100, 0, '%'), { 'text-anchor': 'middle', class: v === 0 ? 'strong' : '' });
      });
      if (!sm) {
        ['10th', 'Median', '90th'].forEach((t, i) => text(g, colX(i), top - 12, t, { 'text-anchor': 'middle' }));
      }
      rows.forEach((r, i) => {
        const y0 = top + i * rowH;
        const gr = el('g', { class: 'rng-row', style: `--i:${i}` }, g);
        const by = sm ? y0 + 40 : y0 + rowH / 2 - 7, bh = 14;
        if (sm) {
          text(gr, 0, y0 + 18, r.label, { class: 'rng-label' });
          text(gr, 0, y0 + 34, r.sub, { class: 'rng-sub' });
        } else {
          text(gr, 0, y0 + rowH / 2 - 2, r.label, { class: 'rng-label' });
          text(gr, 0, y0 + rowH / 2 + 15, r.sub, { class: 'rng-sub' });
        }
        const origin = ((x(r.med) - x(r.lo)) / Math.max(1, x(r.hi) - x(r.lo))) * 100;
        el('rect', { x: x(r.lo), y: by, width: x(r.hi) - x(r.lo), height: bh, rx: 4, class: 'rng-bar', style: `--o-origin:${origin}%` }, gr);
        if (r.q1 !== undefined) {
          el('rect', { x: x(r.q1), y: by, width: x(r.q3) - x(r.q1), height: bh, rx: 3, class: 'rng-core', style: `--o-origin:${((x(r.med) - x(r.q1)) / Math.max(1, x(r.q3) - x(r.q1))) * 100}%` }, gr);
        }
        el('line', { x1: x(r.med), x2: x(r.med), y1: by - 5, y2: by + bh + 5, class: 'rng-med' }, gr);
        if (sm) {
          text(gr, x(r.lo) - 4, by + 11, signed(r.lo * 100, 0, '%'), { class: 'rng-val', 'text-anchor': 'end' });
          text(gr, x(r.hi) + 4, by + 11, signed(r.hi * 100, 0, '%'), { class: 'rng-val' });
        } else {
          const p = r.prefix || '';
          r.levels.forEach((v, j) => text(gr, colX(j), y0 + rowH / 2 + 5, p + num(v, r.digits), { 'text-anchor': 'middle', class: 'rng-val' + (j === 1 ? ' med' : '') }));
        }
        const hit = el('rect', { x: 0, y: y0, width: w, height: rowH, class: 'hit' }, gr);
        const html = `<b>${r.label}</b>${row('10th percentile', (r.prefix || '') + num(r.levels[0], r.digits) + ` (${signed(r.lo * 100, 1, '%')})`)}${row('Median', (r.prefix || '') + num(r.levels[1], r.digits) + ` (${signed(r.med * 100, 1, '%')})`)}${row('90th percentile', (r.prefix || '') + num(r.levels[2], r.digits) + ` (${signed(r.hi * 100, 1, '%')})`)}<div class="row"><span>${r.method}</span><span></span></div>`;
        hit.addEventListener('pointermove', (e) => { const b = container.getBoundingClientRect(); tip.show(html, e.clientX - b.left, e.clientY - b.top); });
        hit.addEventListener('pointerleave', tip.hide);
      });
    });
    table(q('[data-table="board"]'), ['Series', 'Latest', '10th percentile', 'Median', '90th percentile', 'Method'],
      rows.map((r) => [r.label, (r.prefix || '') + num(r.last, 2), (r.prefix || '') + num(r.levels[0], r.digits), (r.prefix || '') + num(r.levels[1], r.digits), (r.prefix || '') + num(r.levels[2], r.digits), r.method]));
  }

  /* ---------- Key figures ---------- */
  function drawFigures(container, m) {
    const p = m['recession-probit'].current, b = m['sp-bootstrap'].forecastNext12m.unconditional;
    const v = m['var-transmission'].main.passThrough12m, o = m['oil-forecast-test'].results.brent.byHorizon['12'];
    const figs = [
      [pct(p.probability, 1), `Chance the US is in recession in ${monthName(p.targetMonth)}, from the yield curve. The New York Fed's own model gave ${pct(p.nyfedPublishedForTarget, 1)}.`],
      [pct(b.probLoss, 1), 'Chance the S&P 500 is lower in twelve months, drawn from its own history.'],
      [num(v.ihsg, 2), `IHSG move for each 1% the Nasdaq has moved, a year after a shock, inside the model. Real twelve month windows since 2010 show ${num(m.scenarios.reads.link.twelveMonthSlope, 2)}.`],
      [num(o.rmsePctEIA / 100, 3), 'Root mean square log error of an EIA Brent forecast one year out. Assuming no change scored about the same.'],
    ];
    container.replaceChildren(...figs.map(([n, t]) => { const d = document.createElement('div'); d.className = 'o-fig'; d.innerHTML = `<strong>${n}</strong><span>${t}</span>`; return d; }));
  }

  /* ---------- CAPE ---------- */
  function drawCape(container, model) {
    const r = model.results['120m'];
    const pts = r.chart.points.map(([mo, cape, ret]) => ({ mo, cape, ret, late: monthIndex(mo) >= monthIndex('2000-01') }));
    const tip = tooltip(container);
    mount(container, (w) => {
      const h = Math.round(Math.min(440, Math.max(300, w * 0.62)));
      const L = 46, R = narrow(w) ? 70 : 92, T = 14, B = 34;
      const svg = svgIn(container, w, h, 'Scatter of CAPE against the next ten years of real returns');
      const capeNow = r.current.cape;
      const x = logScale(4.5, capeNow * 1.12, L, w - R);
      const ys = extent(pts.map((p) => p.ret).concat(r.current.band10to90), 0.05);
      const y = linear(ys[0], ys[1], h - B, T);
      const g = el('g', {}, svg);
      xAxis(g, x, [5, 10, 20, 40], T, h - B, (v) => String(v));
      yAxis(g, y, ticks(ys[0], ys[1], 5), L, w - R, (v) => pct(v, 0));
      el('line', { x1: L, x2: w - R, y1: y(0), y2: y(0), class: 'ref' }, g);
      const c3 = css('--viz-3'), c2 = css('--viz-2');
      const dots = el('g', { class: 'mark', }, g);
      pts.forEach((p) => el('circle', { cx: x(p.cape), cy: y(p.ret), r: 2.3, fill: p.late ? c2 : c3, 'fill-opacity': 0.5 }, dots));
      const a = r.inSample.intercept, s = r.inSample.slopeLogCape;
      const fx = [5, capeNow * 1.12];
      el('path', { d: path(fx.map((c) => [x(c), y(a + s * Math.log(c))])), class: 'line ink', stroke: css('--o-ink') }, g);
      // today's CAPE, the model's forecast and its band
      const xn = x(capeNow);
      el('line', { x1: xn, x2: xn, y1: T, y2: h - B, class: 'ref' }, g);
      el('rect', { x: xn - 6, y: y(r.current.band10to90[1]), width: 12, height: y(r.current.band10to90[0]) - y(r.current.band10to90[1]), rx: 4, class: 'rng-bar' }, g);
      el('line', { x1: xn - 9, x2: xn + 9, y1: y(r.current.forecastAnnualRealReturn), y2: y(r.current.forecastAnnualRealReturn), class: 'rng-med' }, g);
      const lx = xn - 10;
      text(g, lx, T + 12, `${monthName(r.current.capeMonth)}`, { 'text-anchor': 'end', class: 'mid' });
      text(g, lx, T + 28, `CAPE ${num(capeNow, 1)}`, { 'text-anchor': 'end', class: 'strong' });
      text(g, w - R + 8, y(r.current.forecastAnnualRealReturn) - 2, `${pct(r.current.forecastAnnualRealReturn, 1)} a year`, { class: 'strong' });
      text(g, w - R + 8, y(r.current.forecastAnnualRealReturn) + 13, 'model, next', { class: 'mid' });
      text(g, w - R + 8, y(r.current.forecastAnnualRealReturn) + 27, 'ten years', { class: 'mid' });
      el('line', { x1: xn + 9, x2: w - R + 4, y1: y(r.current.forecastAnnualRealReturn), y2: y(r.current.forecastAnnualRealReturn), class: 'ref' }, g);
      const hit = el('rect', { x: L, y: T, width: w - L - R, height: h - T - B, class: 'hit' }, g);
      const ring = el('circle', { r: 5, fill: 'none', stroke: css('--o-ink'), 'stroke-width': 2, visibility: 'hidden' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * (w / b.width), py = (e.clientY - b.top) * (h / b.height);
        let best = null, bd = 1e9;
        for (const p of pts) { const d = (x(p.cape) - px) ** 2 + (y(p.ret) - py) ** 2; if (d < bd) { bd = d; best = p; } }
        if (!best || bd > 900) { tip.hide(); ring.setAttribute('visibility', 'hidden'); return; }
        ring.setAttribute('cx', x(best.cape)); ring.setAttribute('cy', y(best.ret)); ring.setAttribute('visibility', 'visible');
        const cb = container.getBoundingClientRect();
        tip.show(`<b>${monthName(best.mo)}</b>${row('CAPE', num(best.cape, 1))}${row('Real return a year, next ten years', pct(best.ret, 1))}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); ring.setAttribute('visibility', 'hidden'); });
    });
    table(q('[data-table="cape"]'), ['Measure', 'Value'], [
      ['Sample of finished ten year windows', `${monthName(r.sample[0])} to ${monthName(r.sample[1])}`],
      ['Slope on log CAPE (Newey West t)', `${num(r.inSample.slopeLogCape, 3)} (${num(r.inSample.slopeT_HAC, 2)})`],
      ['In sample R²', num(r.inSample.r2, 3)],
      ['Out of sample R² from 1950', num(r.outOfSample.oosR2_vsHistoricalMean, 3)],
      ...Object.entries(r.outOfSample.bySubperiod).map(([k, v]) => [`Out of sample R², ${k.replace('-', ' to ')}`, num(v.oosR2, 3)]),
      ['One year horizon, out of sample R²', num(model.results['12m'].outOfSample.oosR2_vsHistoricalMean, 3)],
      [`CAPE, ${monthName(r.current.capeMonth)}`, num(r.current.cape, 2)],
      ['Share of months since 1881 below today', pct(r.current.capePercentileSince1881, 1)],
      ['Model forecast, real return a year for ten years', pct(r.current.forecastAnnualRealReturn, 2)],
      ['Residual band, 10th to 90th percentile', `${pct(r.current.band10to90[0], 2)} to ${pct(r.current.band10to90[1], 2)}`],
    ]);
  }

  function drawCapeEras(container, model) {
    const o = model.results['120m'].outOfSample;
    const rows = [['1950 to 2026', o.oosR2_vsHistoricalMean], ...Object.entries(o.bySubperiod).map(([k, v]) => [k.replace('-', ' to '), v.oosR2])];
    mount(container, (w) => {
      const rowH = 48, T = 44, h = T + rows.length * rowH + 8;
      const svg = svgIn(container, w, h, 'Out of sample R squared of the CAPE regression by era');
      const g = el('g', {}, svg);
      text(g, 0, 14, 'Beat the historical mean?', { class: 'strong' });
      text(g, 0, 30, 'Out of sample R², ten years ahead', { class: 'mid' });
      const lo = Math.min(-0.8, ...rows.map((r) => r[1])), hi = Math.max(0.5, ...rows.map((r) => r[1]));
      const x = linear(lo, hi, 44, w - 44);
      el('line', { x1: x(0), x2: x(0), y1: T, y2: h - 4, class: 'rng-zero' }, g);
      rows.forEach(([label, v], i) => {
        const y0 = T + i * rowH;
        text(g, x(0) + 6, y0 + 13, label, { class: 'mid' });
        bar(g, x(0), x(v), y0 + 21, 14, { fill: v >= 0 ? css('--viz-1') : css('--viz-2') });
        text(g, x(v) + (v < 0 ? -6 : 6), y0 + 32, num(v, 2), { 'text-anchor': v < 0 ? 'end' : 'start', class: 'strong' });
      });
    });
  }

  /* ---------- Bootstrap ---------- */
  function drawBootstrap(container, model) {
    const hst = model.chart.unconditionalHistogram, f = model.forecastNext12m.unconditional.simpleReturnPercentiles, u = model.forecastNext12m.unconditional;
    const edges = hst.binEdgesSimpleReturn, share = hst.share;
    const tip = tooltip(container);
    mount(container, (w) => {
      const h = Math.round(Math.min(340, Math.max(240, w * 0.4)));
      const L = 44, R = 10, T = 40, B = 32;
      const svg = svgIn(container, w, h, 'Histogram of simulated twelve month S&P 500 returns');
      const x = linear(edges[0], edges[edges.length - 1], L, w - R);
      const ymax = Math.max(...share) * 1.08;
      const y = linear(0, ymax, h - B, T);
      const g = el('g', {}, svg);
      yAxis(g, y, ticks(0, ymax, 4), L, w - R, (v) => pct(v, 0));
      const c = css('--viz-3');
      share.forEach((s, i) => {
        const a = edges[i], b = edges[i + 1], inside = b > f.p10 && a < f.p90;
        const x0 = x(a) + 1, bw = Math.max(1, Math.min(24, x(b) - x(a) - 2));
        const shape = bar(g, x0, bw, y(0), y(s), { fill: c, 'fill-opacity': inside ? 1 : 0.32 }, false);
        const hit = el('rect', { x: x(a), y: T, width: x(b) - x(a), height: h - T - B, class: 'hit' }, g);
        hit.addEventListener('pointermove', (e) => { const cb = container.getBoundingClientRect(); shape.setAttribute('fill-opacity', inside ? 0.8 : 0.5); tip.show(`<b>${signed(a * 100, 1, '%')} to ${signed(b * 100, 1, '%')}</b>${row('Share of simulated years', pct(s, 1))}`, e.clientX - cb.left, e.clientY - cb.top); });
        hit.addEventListener('pointerleave', () => { shape.setAttribute('fill-opacity', inside ? 1 : 0.32); tip.hide(); });
      });
      el('line', { x1: L, x2: w - R, y1: y(0), y2: y(0), class: 'ref' }, g);
      ticks(edges[0], edges[edges.length - 1], narrow(w) ? 4 : 7).forEach((v) => text(g, x(v), h - B + 18, v === 0 ? '0' : signed(v * 100, 0, '%'), { 'text-anchor': 'middle' }));
      el('line', { x1: x(0), x2: x(0), y1: T - 6, y2: h - B, class: 'rng-zero' }, g);
      [['10th', f.p10], ['Median', f.p50], ['90th', f.p90]].forEach(([lab, v], i) => {
        const xx = x(v);
        el('line', { x1: xx, x2: xx, y1: T - 8, y2: T + 4, class: 'rng-med' }, g);
        text(g, xx, T - 26, lab, { 'text-anchor': 'middle', class: 'mid' });
        text(g, xx, T - 12, signed(v * 100, 1, '%'), { 'text-anchor': 'middle', class: 'strong' });
      });
    });
    table(q('[data-table="bootstrap"]'), ['Measure', 'Value'], [
      ...Object.entries(f).map(([k, v]) => [`${k.slice(1)}th percentile`, signed(v * 100, 1, '%')]),
      ['Chance of a loss', pct(u.probLoss, 1)], ['Chance of a fall of more than 20%', pct(u.probFallOver20pct, 1)],
      ['Mean block length, months', num(model.meanBlockLengthMonths, 2)],
      ...Object.entries(model.outOfSample.results).map(([k, v]) => [`Forecast test, ${k === 'unconditional' ? 'all of history' : k === 'cape' ? 'same CAPE quintile' : 'CAPE and yield'}, mean CRPS`, num(v.meanCRPS, 4)]),
    ]);
  }

  /* ---------- Recession probit ---------- */
  function drawProbit(container, model) {
    const rows = model.chart.rows.map(([mo, oos, ny, fit, rec]) => ({ mo, i: monthIndex(mo), oos, ny, fit, rec }));
    const lastKnown = model.current.spreadMonth;
    const tip = tooltip(container);
    mount(container, (w) => {
      const h = Math.round(Math.min(360, Math.max(250, w * 0.42)));
      const L = 40, R = 14, T = 12, B = 30;
      const svg = svgIn(container, w, h, 'Recession probability from the yield curve, 1986 to 2027');
      const x = linear(rows[0].i, rows[rows.length - 1].i, L, w - R);
      const y = linear(0, 1, h - B, T);
      const g = el('g', {}, svg);
      // recession bands
      let start = null;
      rows.forEach((r, k) => {
        if (r.rec === 1 && start === null) start = r.i;
        if ((r.rec !== 1 || k === rows.length - 1) && start !== null) { el('rect', { x: x(start), y: T, width: Math.max(2, x(r.i) - x(start)), height: h - T - B, class: 'shade' }, g); start = null; }
      });
      // forward readings
      const fwd = monthIndex(lastKnown) + 1;
      el('rect', { x: x(fwd), y: T, width: w - R - x(fwd), height: h - T - B, fill: css('--o-band'), opacity: 0.5 }, g);
      text(g, w - R - 4, T + 14, 'Forward', { 'text-anchor': 'end', class: 'mid' });
      yAxis(g, y, [0, 0.25, 0.5, 0.75, 1], L, w - R, (v) => pct(v, 0));
      const years = rows.filter((r) => r.mo.endsWith('-01') && (Number(r.mo.slice(0, 4)) % (narrow(w) ? 10 : 5) === 0));
      years.forEach((r) => text(g, x(r.i), h - B + 18, r.mo.slice(0, 4), { 'text-anchor': 'middle' }));
      el('line', { x1: L, x2: w - R, y1: y(0.5), y2: y(0.5), class: 'ref' }, g);
      text(g, L + 4, y(0.5) - 5, 'Even odds', { class: 'mid' });
      el('path', { d: path(rows.map((r) => [x(r.i), r.ny === null ? null : y(r.ny)])), class: 'line', stroke: css('--viz-3') }, g);
      el('path', { d: path(rows.map((r) => [x(r.i), r.oos === null ? null : y(r.oos)])), class: 'line', stroke: css('--viz-1') }, g);
      const cur = rows.find((r) => r.mo === model.current.targetMonth);
      if (cur) {
        el('circle', { cx: x(cur.i), cy: y(cur.ny), r: 4.5, fill: css('--viz-3'), class: 'dotring' }, g);
        text(g, w - R - 4, T + 32, `${pct(cur.ny, 1)} for ${monthName(cur.mo)}`, { 'text-anchor': 'end', class: 'strong' });
        text(g, w - R - 4, T + 47, 'New York Fed', { 'text-anchor': 'end', class: 'mid' });
      }
      const cross = el('line', { y1: T, y2: h - B, class: 'cross', visibility: 'hidden' }, g);
      const hit = el('rect', { x: L, y: T, width: w - L - R, height: h - T - B, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * (w / b.width);
        const i = Math.round(x.invert(px)), r = rows.find((d) => d.i === i);
        if (!r) return;
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        const cb = container.getBoundingClientRect();
        tip.show(`<b>${monthName(r.mo)}${r.rec === 1 ? ', recession' : ''}</b>${row('New York Fed', r.ny === null ? 'n/a' : pct(r.ny, 1), css('--viz-3'))}${row('Our model, real time', r.oos === null ? 'n/a' : pct(r.oos, 1), css('--viz-1'))}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); cross.setAttribute('visibility', 'hidden'); });
    });
    const o = model.outOfSample;
    table(q('[data-table="probit"]'), ['Recession began', 'Highest probability in the year before', 'Probability a year before'],
      o.recessions.map((r) => [monthName(r.firstRecessionMonth), pct(r.maxProbIn12mBeforeOrigin, 1), pct(r.probAtOrigin, 1)]),
      `Out of sample ${monthName(o.start)} to ${monthName(o.end)}. Brier score ${num(o.brierModel, 4)} against ${num(o.brierBaseRate, 4)} for the base rate. ${o.falseAlarmMonthsAbove50pct} months above even odds with no recession, between ${monthName(o.falseAlarmTargetSpan[0])} and ${monthName(o.falseAlarmTargetSpan[1])}, from readings taken ${monthName(o.falseAlarmSpan[0])} to ${monthName(o.falseAlarmSpan[1])}.`);
  }

  /* ---------- GARCH test table ---------- */
  function drawGarch(container, model) {
    const res = model.results;
    const cell = (t) => {
      if (t === null || t === undefined) return '<td>n/a</td>';
      const tag = t <= -1.96 ? 'GARCH' : t >= 1.96 ? 'Past year' : 'Tie';
      return `<td class="${t <= -1.96 ? 'good' : t >= 1.96 ? 'bad' : ''}">${num(t, 2)} <small>${tag}</small></td>`;
    };
    const rows = Object.values(res).map((r) => {
      const daily = r.frequency === 'daily';
      const ht = (hz) => (r.horizonTests.find((h) => h.horizonDays === hz) || {}).dmT_negativeFavoursGarch;
      return `<tr><th scope="row">${r.label.replace(' (Jakarta Composite)', '').replace(' (BI middle rate)', '')}</th>${daily ? cell(r.outOfSample.QLIKE.dmT_negativeFavoursGarch) : '<td>n/a</td>'}${daily ? cell(ht(21)) : cell(r.outOfSample.QLIKE.dmT_negativeFavoursGarch)}${daily ? cell(ht(252)) : cell(ht(12))}</tr>`;
    }).join('');
    container.querySelectorAll('.loading').forEach((n) => n.remove());
    const wrap = document.createElement('div');
    wrap.className = 'scroll';
    wrap.style.overflowX = 'auto';
    wrap.innerHTML = `<table class="o-tbl"><thead><tr><th scope="col">Series</th><th scope="col">1 day</th><th scope="col">1 month</th><th scope="col">1 year</th></tr></thead><tbody>${rows}</tbody></table>`;
    container.appendChild(wrap);
  }

  /* ---------- Transmission ---------- */
  function drawIrf(container, resp, label, colorName) {
    // the model is linear, so a fall is the mirror image of the estimated rise
    const p = resp.path.map((v) => -v), lo = resp.pathHi.map((v) => -v), hi = resp.pathLo.map((v) => -v);
    const tip = tooltip(container);
    mount(container, (w) => {
      const color = css(colorName); // read on every draw, so it follows the theme
      const h = Math.round(Math.min(280, Math.max(210, w * 0.55)));
      const L = 50, R = 64, T = 34, B = 30;
      const svg = svgIn(container, w, h, label);
      const ys = extent(p.concat(lo, hi, [0]), 0.12);
      const x = linear(0, 12, L, w - R), y = linear(ys[0], ys[1], h - B, T);
      const g = el('g', {}, svg);
      text(g, 0, 14, label, { class: 'strong' });
      yAxis(g, y, ticks(ys[0], ys[1], 4), L, w - R, (v) => num(v, 1) + '%');
      [0, 3, 6, 9, 12].forEach((m) => text(g, x(m), h - B + 18, m === 0 ? 'Shock' : `${m}m`, { 'text-anchor': 'middle' }));
      el('line', { x1: L, x2: w - R, y1: y(0), y2: y(0), class: 'rng-zero' }, g);
      const area = p.map((_, i) => [x(i), y(hi[i])]).concat(p.map((_, i) => [x(12 - i), y(lo[12 - i])]).slice());
      el('path', { d: path(area) + 'Z', class: 'area', fill: color }, g);
      el('path', { d: path(p.map((v, i) => [x(i), y(v)])), class: 'line', stroke: color }, g);
      el('circle', { cx: x(12), cy: y(p[12]), r: 4.5, fill: color, class: 'dotring' }, g);
      text(g, x(12) + 9, y(p[12]) + 4, signed(p[12], 2, '%'), { class: 'strong' });
      const cross = el('line', { y1: T, y2: h - B, class: 'cross', visibility: 'hidden' }, g);
      const hit = el('rect', { x: L, y: T, width: w - L - R, height: h - T - B, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), i = Math.max(0, Math.min(12, Math.round(x.invert((e.clientX - b.left) * (w / b.width)))));
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        const cb = container.getBoundingClientRect();
        tip.show(`<b>${i === 0 ? 'Month of the shock' : `${i} months after`}</b>${row('Cumulative move', signed(p[i], 2, '%'), color)}${row('90% range', `${signed(lo[i], 2, '%')} to ${signed(hi[i], 2, '%')}`)}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); cross.setAttribute('visibility', 'hidden'); });
    });
  }

  function drawVarOos(container, model) {
    const o = model.outOfSample;
    const groups = [['IHSG', o.ihsg], ['Rupiah', o.usdidr]];
    mount(container, (w) => {
      const groupH = 64, T = 26, h = T + groups.length * groupH + 6;
      const svg = svgIn(container, w, h, 'Out of sample R squared of the transmission model');
      const g = el('g', {}, svg);
      const vals = groups.flatMap(([, v]) => [v.conditionalOnUSEquity.oosR2_vsMean, v.unconditional.oosR2_vsMean]);
      const lab = narrow(w) ? 70 : 110;
      const x = linear(Math.min(-0.1, ...vals), Math.max(0.2, ...vals) * 1.15, lab, w - 60);
      ticks(x.domain[0], x.domain[1], 5).forEach((v) => { el('line', { x1: x(v), x2: x(v), y1: T - 6, y2: h - 4, class: v === 0 ? 'rng-zero' : 'rng-track' }, g); text(g, x(v), T - 12, v === 0 ? '0' : signed(v * 100, 0, '%'), { 'text-anchor': 'middle' }); });
      groups.forEach(([name, v], i) => {
        const y0 = T + i * groupH;
        text(g, 0, y0 + 30, name, { class: 'strong' });
        [[v.conditionalOnUSEquity, css('--viz-3'), 'same month'], [v.unconditional, css('--viz-4'), 'next month']].forEach(([s, c], j) => {
          const val = s.oosR2_vsMean, yb = y0 + 10 + j * 22;
          bar(g, x(0), x(val), yb, 16, { fill: c });
          text(g, x(Math.max(val, 0)) + 6, yb + 12, `${signed(val * 100, 1, '%')}  t ${num(s.clarkWestT_vsMean, 2)}`, { class: 'mid' });
        });
      });
    });
  }

  /* ---------- Oil ---------- */
  function drawOilPath(container, model) {
    const cur = model.results.brent.current;
    const act = cur.chart.actual.map(([m, v]) => ({ i: monthIndex(m), m, v }));
    const eia = cur.chart.eiaPath.map(([m, v]) => ({ i: monthIndex(m), m, v }));
    const nc = cur.noChangeFromLatestMonth, ncStart = monthIndex(cur.latestCompleteMonth), end = monthIndex('2027-12');
    const tip = tooltip(container);
    mount(container, (w) => {
      const h = Math.round(Math.min(380, Math.max(260, w * 0.46)));
      const sm = narrow(w);
      const L = 40, R = sm ? 96 : 150, T = 14, B = 30;
      const svg = svgIn(container, w, h, 'Brent monthly average with the EIA path and a no change forecast');
      const ys = extent(act.map((d) => d.v).concat(eia.map((d) => d.v), cur.band10to90_fromPastAvgErrors, cur.noChangeBand10to90_fromPastNoChangeErrors), 0.06);
      const x = linear(act[0].i, end, L, w - R), y = linear(ys[0], ys[1], h - B, T);
      const g = el('g', {}, svg);
      el('rect', { x: x(monthIndex('2027-01')), y: T, width: x(end) - x(monthIndex('2027-01')), height: h - T - B, fill: css('--o-band'), opacity: 0.45 }, g);
      text(g, x(monthIndex('2027-01')) + 6, T + 14, '2027', { class: 'mid' });
      yAxis(g, y, ticks(ys[0], ys[1], 5), L, w - R, (v) => '$' + num(v, 0));
      ['2022', '2023', '2024', '2025', '2026', '2027'].forEach((yr) => text(g, x(monthIndex(yr + '-01')), h - B + 18, yr, { 'text-anchor': 'middle' }));
      el('path', { d: path(act.map((d) => [x(d.i), y(d.v)])), class: 'line', stroke: css('--o-ink') }, g);
      el('path', { d: path(eia.map((d) => [x(d.i), y(d.v)])), class: 'line', stroke: css('--viz-2') }, g);
      el('path', { d: path([[x(ncStart), y(nc)], [x(end), y(nc)]]), class: 'line', stroke: css('--viz-4') }, g);
      const lastA = act[act.length - 1];
      el('circle', { cx: x(lastA.i), cy: y(lastA.v), r: 4.5, fill: css('--o-ink'), class: 'dotring' }, g);
      // 2027 average ranges at the right
      const bands = [['EIA', cur.eia2027Average, cur.band10to90_fromPastAvgErrors, css('--viz-2')], ['No change', nc, cur.noChangeBand10to90_fromPastNoChangeErrors, css('--viz-4')]];
      bands.forEach(([name, med, band, c], k) => {
        const bx = w - R + 28 + k * (sm ? 34 : 60);
        el('rect', { x: bx - 6, y: y(band[1]), width: 12, height: y(band[0]) - y(band[1]), rx: 4, fill: c, 'fill-opacity': 0.25, class: 'mark' }, g);
        el('line', { x1: bx - 9, x2: bx + 9, y1: y(med), y2: y(med), class: 'rng-med' }, g);
        if (sm) text(g, bx, y(band[1]) - 7, '$' + num(med, 0), { 'text-anchor': 'middle', class: 'strong' });
        else text(g, bx + 12, y(med) + 4, '$' + num(med, 0), { class: 'strong' });
        if (sm && k) { text(g, bx, h - B + 14, 'No', { 'text-anchor': 'middle', class: 'mid' }); text(g, bx, h - B + 26, 'change', { 'text-anchor': 'middle', class: 'mid' }); }
        else text(g, bx, h - B + 18, name, { 'text-anchor': 'middle', class: 'mid' });
      });
      const cross = el('line', { y1: T, y2: h - B, class: 'cross', visibility: 'hidden' }, g);
      const hit = el('rect', { x: L, y: T, width: x(end) - L, height: h - T - B, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), i = Math.round(x.invert((e.clientX - b.left) * (w / b.width)));
        const a = act.find((d) => d.i === i), f = eia.find((d) => d.i === i);
        if (!a && !f) return;
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        const label = (a || f).m, cb = container.getBoundingClientRect();
        tip.show(`<b>${monthName(label)}</b>${a ? row('Actual', '$' + num(a.v, 2), css('--o-ink')) : ''}${f ? row('EIA path', '$' + num(f.v, 2), css('--viz-2')) : ''}${i >= ncStart ? row('No change', '$' + num(nc, 2), css('--viz-4')) : ''}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); cross.setAttribute('visibility', 'hidden'); });
    });
    table(q('[data-table="oilPath"]'), ['2027 average', 'Middle', '10th percentile', '90th percentile'], [
      ['EIA path, ' + cur.release + ' outlook', '$' + num(cur.eia2027Average, 2), '$' + num(cur.band10to90_fromPastAvgErrors[0], 2), '$' + num(cur.band10to90_fromPastAvgErrors[1], 2)],
      [`No change from ${monthLong(cur.latestCompleteMonth)}`, '$' + num(nc, 2), '$' + num(cur.noChangeBand10to90_fromPastNoChangeErrors[0], 2), '$' + num(cur.noChangeBand10to90_fromPastNoChangeErrors[1], 2)],
    ], 'Bands apply each method\'s own past errors on the twelve month average.');
  }

  function drawOilRatio(container, model) {
    const names = { 1: '1 month', 3: '3 months', 6: '6 months', 12: '12 months', Avg: 'Average of next 12 months' };
    const keys = ['1', '3', '6', '12', 'Avg'];
    const series = [['Brent', model.results.brent.byHorizon, '--viz-3'], ['WTI', model.results.wti.byHorizon, '--viz-1']];
    const tip = tooltip(container);
    mount(container, (w) => {
      // On a phone the row names sit above each track, so the scale gets the full width
      const sm = narrow(w), lab = sm ? 0 : 190, rowH = sm ? 50 : 38, T = 26, h = T + keys.length * rowH + 8;
      const svg = svgIn(container, w, h, 'Accuracy of EIA oil forecasts relative to no change');
      const g = el('g', {}, svg);
      const x = linear(0, 1.3, lab + (sm ? 6 : 0), w - 20);
      const tv = sm ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1, 1.25];
      tv.forEach((v) => { el('line', { x1: x(v), x2: x(v), y1: T - 6, y2: h - 4, class: v === 1 ? 'rng-zero' : 'rng-track' }, g); text(g, x(v), T - 12, v === 1 ? '1 = no change' : num(v, 2), { 'text-anchor': sm && v === 0 ? 'start' : 'middle', class: v === 1 ? 'strong' : '' }); });
      keys.forEach((k, i) => {
        const yy = T + i * rowH + rowH / 2 + (sm ? 8 : 0);
        if (sm) text(g, 0, yy - 13, names[k], { class: 'mid' });
        else text(g, 0, yy + 4, names[k], { class: 'mid' });
        series.forEach(([n, bh, colorName]) => {
          const v = bh[k], c = css(colorName);
          const dot = el('circle', { cx: x(v.msleRatio_eiaOverNoChange), cy: yy, r: 5.5, fill: c, class: 'dotring' }, g);
          const hit = el('circle', { cx: x(v.msleRatio_eiaOverNoChange), cy: yy, r: 12, class: 'hit' }, g);
          hit.addEventListener('pointermove', (e) => { const cb = container.getBoundingClientRect(); dot.setAttribute('r', 7); tip.show(`<b>${n}, ${names[k]}</b>${row('Error relative to no change', num(v.msleRatio_eiaOverNoChange, 3), c)}${row('Diebold Mariano t', num(v.dmT_negativeFavoursEIA, 2))}${row('Direction right', pct(v.directionRight, 0))}${row('Releases', String(v.n))}`, e.clientX - cb.left, e.clientY - cb.top); });
          hit.addEventListener('pointerleave', () => { dot.setAttribute('r', 5.5); tip.hide(); });
        });
      });
    });
  }

  /* ---------- IHSG years since 1988 ---------- */
  function drawIhsgYears(container, model) {
    const y0 = model.ihsgYears, ret = y0.returnsPct, ends = y0.yearEnds;
    const rows = Object.keys(ret).map((k) => ({ year: Number(k), v: ret[k], close: ends[k], next: ret[String(Number(k) + 1)] }));
    rows.push({ year: 2026, v: y0.ytd2026.returnPct, close: y0.ytd2026.close, next: undefined, ytd: true });
    rows[rows.length - 2].next = y0.ytd2026.returnPct;
    const worst = new Set(y0.yearsWorseThan2026SoFar.map((d) => d.year));
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const h = Math.round(Math.min(380, Math.max(260, w * 0.42)));
      const L = 44, R = 8, T = 30, B = 30;
      const svg = svgIn(container, w, h, 'Calendar year returns of the IHSG from 1988 to 2026');
      const others = rows.filter((r) => r.year !== 1988).map((r) => r.v);
      // room under the deepest bars for their two line labels
      const cap = Math.max(...others) * 1.12, lo = Math.min(...others) * 1.62;
      const y = linear(lo, cap, h - B, T);
      const band = (w - L - R) / rows.length, bw = Math.max(3, Math.min(24, band - 2));
      const x = (i) => L + i * band + (band - bw) / 2;
      const g = el('g', {}, svg);
      yAxis(g, y, ticks(lo, cap, sm ? 4 : 6), L, w - R, (v) => (v === 0 ? '0' : signed(v, 0, '%')));
      rows.forEach((r, i) => {
        const v = Math.min(r.v, cap);
        const fill = r.ytd ? css('--o-ink') : r.v >= 0 ? css('--viz-up') : css('--viz-down');
        const shape = bar(g, x(i), bw, y(0), y(v), { fill }, false);
        if (r.v > cap) {
          // the cut: two short strokes in the surface colour across the bar
          [10, 16].forEach((d) => el('line', { x1: x(i) - 2, x2: x(i) + bw + 2, y1: y(cap) + d + 3, y2: y(cap) + d - 3, stroke: css('--o-paper'), 'stroke-width': 2 }, g));
          text(g, x(i) + bw + 4, y(cap) + 10, signed(r.v, 0, '%'), { class: 'strong' });
        }
        const label = r.ytd || worst.has(r.year) && (!sm || r.year === 2008);
        if (label) {
          // the last bar sits at the right edge, so its label runs leftwards from the bar
          const lx = r.ytd ? x(i) + bw : x(i) + bw / 2, anchor = r.ytd ? 'end' : 'middle';
          text(g, lx, y(v) + 15, signed(r.v, 1, '%'), { 'text-anchor': anchor, class: 'strong' });
          text(g, lx, y(v) + 29, r.ytd ? '2026' : String(r.year), { 'text-anchor': anchor, class: 'mid' });
        }
        const hit = el('rect', { x: L + i * band, y: T, width: band, height: h - T - B, class: 'hit' }, g);
        const html = `<b>${r.year}${r.ytd ? ', to 30 November' : ''}</b>${row('Price return', signed(r.v, 2, '%'), fill)}${row('Close at period end', num(r.close, 2))}${r.next !== undefined ? row('The year after', signed(r.next, 2, '%') + (r.year === 2025 ? ' so far' : '')) : ''}`;
        hit.addEventListener('pointermove', (e) => { const cb = container.getBoundingClientRect(); shape.setAttribute('fill-opacity', 0.75); tip.show(html, e.clientX - cb.left, e.clientY - cb.top); });
        hit.addEventListener('pointerleave', () => { shape.setAttribute('fill-opacity', 1); tip.hide(); });
      });
      el('line', { x1: L, x2: w - R, y1: y(0), y2: y(0), class: 'rng-zero' }, g);
      rows.forEach((r, i) => { if (r.year % (sm ? 10 : 5) === 0) text(g, x(i) + bw / 2, h - B + 18, String(r.year), { 'text-anchor': 'middle' }); });
    });
    table(q('[data-table="ihsgYears"]'), ['Year', 'Close at year end', 'Price return', 'The year after'],
      rows.map((r) => [r.ytd ? '2026, to 30 November' : String(r.year), num(r.close, 3), signed(r.v, 2, '%'), r.next === undefined ? '' : signed(r.next, 2, '%')]),
      `Rank correlation of each year with the next, ${y0.nextYearSpearman.pairs}: ${num(y0.nextYearSpearman.rho, 2)}, p value ${num(y0.nextYearSpearman.p, 2)}.`);
  }

  /* ---------- Growth against the IHSG ---------- */
  function drawGrowthMarket(container, model) {
    const pts = model.pairs.map(([year, g, r]) => ({ year, g, r }));
    const now = { year: 2026, g: model.y2026.gdpJanToSepPct, r: model.y2026.ihsgToNovPct, now: true };
    const named = new Set([1998, 1999, 2008, 1988]);
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const h = Math.round(Math.min(400, Math.max(270, w * 0.5)));
      const L = 46, R = 16, T = 18, B = 40;
      const svg = svgIn(container, w, h, 'Real GDP growth against the IHSG return in the same year, 1988 to 2026');
      const others = pts.filter((p) => p.year !== 1988).map((p) => p.r);
      // 1988 rose 269%, so the scale stops short of it and the dot sits on the top edge with its value
      const cap = Math.max(...others) * 1.12, lo = Math.min(...others, now.r) * 1.15;
      const gx = extent(pts.map((p) => p.g).concat(now.g), 0.06);
      const x = linear(gx[0], gx[1], L, w - R), y = linear(lo, cap, h - B, T);
      const g = el('g', {}, svg);
      yAxis(g, y, ticks(lo, cap, 5), L, w - R, (v) => (v === 0 ? '0' : signed(v, 0, '%')));
      ticks(gx[0], gx[1], sm ? 4 : 7).forEach((v) => text(g, x(v), h - B + 18, signed(v, 0, '%'), { 'text-anchor': 'middle' }));
      text(g, w - R, h - 6, 'Real GDP growth', { 'text-anchor': 'end', class: 'mid' });
      el('line', { x1: L, x2: w - R, y1: y(0), y2: y(0), class: 'rng-zero' }, g);
      el('line', { x1: x(0), x2: x(0), y1: T, y2: h - B, class: 'ref' }, g);
      const c3 = css('--viz-3'), ink = css('--o-ink');
      const all = pts.concat(now);
      all.forEach((p) => {
        el('circle', { cx: x(p.g), cy: y(Math.min(p.r, cap)), r: p.now ? 6 : 4.5, fill: p.now ? ink : c3, 'fill-opacity': p.now ? 1 : 0.8, class: 'dotring' }, g);
      });
      // Labels go on after every dot, with a paper halo, so no dot or rule can cover them.
      // On a phone the 2026 label would cover the 2000 dot, and the legend already names the black dot.
      all.filter((p) => (p.now && !sm) || named.has(p.year)).forEach((p) => {
        const cy = y(Math.min(p.r, cap));
        const right = x(p.g) < w - 120;
        const val = p.year === 1988 ? `1988, ${signed(p.r, 0, '%')}` : p.now ? '2026 so far' : String(p.year);
        text(g, x(p.g) + (right ? 10 : -10), cy + 4, val, { 'text-anchor': right ? 'start' : 'end', class: (p.now ? 'strong' : 'mid') + ' halo' });
      });
      const ring = el('circle', { r: 8, fill: 'none', stroke: ink, 'stroke-width': 2, visibility: 'hidden' }, g);
      const hit = el('rect', { x: L, y: T, width: w - L - R, height: h - T - B, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * (w / b.width), py = (e.clientY - b.top) * (h / b.height);
        let best = null, bd = 1e9;
        for (const p of all) { const d = (x(p.g) - px) ** 2 + (y(Math.min(p.r, cap)) - py) ** 2; if (d < bd) { bd = d; best = p; } }
        if (!best || bd > 900) { tip.hide(); ring.setAttribute('visibility', 'hidden'); return; }
        ring.setAttribute('cx', x(best.g)); ring.setAttribute('cy', y(Math.min(best.r, cap))); ring.setAttribute('visibility', 'visible');
        const cb = container.getBoundingClientRect();
        tip.show(`<b>${best.now ? '2026 so far' : best.year}</b>${row(best.now ? 'Real GDP growth, January to September' : 'Real GDP growth', signed(best.g, 2, '%'))}${row(best.now ? 'IHSG, to 30 November' : 'IHSG price return', signed(best.r, 2, '%'))}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); ring.setAttribute('visibility', 'hidden'); });
    });
    const sy = model.sameYear;
    table(q('[data-table="growthMarket"]'), ['Year', 'Real GDP growth', 'IHSG price return'],
      pts.map((p) => [String(p.year), signed(p.g, 2, '%'), signed(p.r, 2, '%')]).concat([['2026 so far', signed(now.g, 2, '%') + ' to Sep', signed(now.r, 2, '%') + ' to Nov']]),
      `Same year, ${sy.years[0]} to ${sy.years[1]}: rank correlation ${num(sy.spearmanRho, 2)} (p value ${num(sy.spearmanP, 2)}), linear correlation ${num(sy.pearsonR, 2)}.`);
  }

  /* ---------- IHSG against the large caps ---------- */
  function drawLargeCaps(container, model) {
    const lc = model.largeCaps;
    const pts = lc.rebasedDec2016.map(([m, a, b, c]) => ({ m, i: monthIndex(m), v: [a, b, c] }));
    const names = ['IHSG', 'LQ45', 'IDX30'];
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const colors = [css('--o-ink'), css('--viz-3'), css('--viz-4')];
      const h = Math.round(Math.min(360, Math.max(240, w * 0.42)));
      const L = 40, R = sm ? 64 : 92, T = 14, B = 30;
      const svg = svgIn(container, w, h, 'IHSG, LQ45 and IDX30 rebased to the end of 2016');
      const ys = extent(pts.flatMap((p) => p.v), 0.08);
      const x = linear(pts[0].i, pts[pts.length - 1].i, L, w - R), y = linear(ys[0], ys[1], h - B, T);
      const g = el('g', {}, svg);
      yAxis(g, y, ticks(ys[0], ys[1], 5), L, w - R, (v) => num(v, 0));
      el('line', { x1: L, x2: w - R, y1: y(100), y2: y(100), class: 'ref' }, g);
      pts.filter((p) => p.m.endsWith('-01') && Number(p.m.slice(0, 4)) % (sm ? 4 : 2) === 0).forEach((p) => text(g, x(p.i), h - B + 18, p.m.slice(0, 4), { 'text-anchor': 'middle' }));
      // end labels, nudged apart so they never overlap
      const ends = names.map((n, k) => ({ n, k, y: y(pts[pts.length - 1].v[k]) })).sort((a, b) => a.y - b.y);
      for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 30) ends[k].y = ends[k - 1].y + 30;
      names.forEach((n, k) => el('path', { d: path(pts.map((p) => [x(p.i), y(p.v[k])])), class: 'line', stroke: colors[k] }, g));
      ends.forEach((e) => {
        const last = pts[pts.length - 1];
        el('circle', { cx: x(last.i), cy: y(last.v[e.k]), r: 4, fill: colors[e.k], class: 'dotring' }, g);
        text(g, w - R + 10, e.y - 2, e.n, { class: 'strong' });
        text(g, w - R + 10, e.y + 13, num(last.v[e.k], 1), { class: 'mid' });
      });
      const cross = el('line', { y1: T, y2: h - B, class: 'cross', visibility: 'hidden' }, g);
      const hit = el('rect', { x: L, y: T, width: w - L - R, height: h - T - B, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), i = Math.round(x.invert((e.clientX - b.left) * (w / b.width)));
        const p = pts.find((d) => d.i === i);
        if (!p) return;
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        const cb = container.getBoundingClientRect();
        tip.show(`<b>${monthName(p.m)}</b>${names.map((n, k) => row(n, num(p.v[k], 1), colors[k])).join('')}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); cross.setAttribute('visibility', 'hidden'); });
    });
    const s = lc.summary;
    table(q('[data-table="largeCaps"]'), ['Measure', 'IHSG', 'LQ45', 'IDX30'], [
      ['End 2016 to November 2026', ...['composite', 'lq45', 'idx30'].map((k) => signed(s[k].since2016EndPct, 2, '%'))],
      ['Peak month end', ...['composite', 'lq45', 'idx30'].map((k) => monthName(s[k].peakMonth))],
      ['Peak to October 2026', ...['composite', 'lq45', 'idx30'].map((k) => signed(s[k].peakToTroughPct, 2, '%'))],
      ['Peak to November 2026', ...['composite', 'lq45', 'idx30'].map((k) => signed(s[k].fromPeakToNovPct, 2, '%'))],
      ['2026, to November', ...['composite', 'lq45', 'idx30'].map((k) => signed(s[k].ytd2026Pct, 2, '%'))],
    ]);
  }

  /* ---------- Sector heat map ---------- */
  const SHORT = { idxenergy: 'Energy', idxbasic: 'Basic materials', idxindust: 'Industrials', idxnoncyc: 'Non-cyclicals', idxcyclic: 'Cyclicals', idxhealth: 'Healthcare', idxfinance: 'Financials', idxpropert: 'Property', idxtechno: 'Technology', idxinfra: 'Infrastructure', idxtrans: 'Transport' };
  function drawSectorHeat(container, model) {
    const s = model.sectors, cols = s.columns;
    const codes = Object.keys(s.calendarPct).sort((a, b) => s.calendarPct[b]['2026'] - s.calendarPct[a]['2026']);
    const all = codes.flatMap((c) => cols.map((y) => Math.abs(s.calendarPct[c][y]))).sort((a, b) => a - b);
    // colour saturates at the 90th percentile of the table's own moves, so one extreme cell cannot wash out the rest
    const sat = all[Math.floor(0.9 * (all.length - 1))];
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const lab = sm ? 92 : 200, T = 34, cellH = sm ? 30 : 34, gap = 2, sep = 12;
      const rowsAll = [['IHSG', null], ...codes.map((c) => [sm ? SHORT[c] : s.names[c], c])];
      const h = T + rowsAll.length * cellH + sep + 4;
      const svg = svgIn(container, w, h, 'Calendar year returns of the eleven IDX-IC sectors from 2019 to 2026');
      const g = el('g', {}, svg);
      const cw = (w - lab) / cols.length;
      cols.forEach((yv, j) => {
        const back = Number(yv) < 2021;
        text(g, lab + j * cw + cw / 2, T - 18, yv === '2026' && !sm ? '2026 to Nov' : yv, { 'text-anchor': 'middle', class: back ? 'mid' : 'strong' });
        if (back && !sm) text(g, lab + j * cw + cw / 2, T - 5, 'back calc.', { 'text-anchor': 'middle', class: 'mid' });
      });
      rowsAll.forEach(([name, code], i) => {
        const yy = T + i * cellH + (i > 0 ? sep : 0);
        text(g, 0, yy + cellH / 2 + 4, name, { class: code ? 'mid' : 'strong' });
        cols.forEach((yv, j) => {
          const v = code ? s.calendarPct[code][yv] : s.ihsgCalendarPct[yv];
          const mix = Math.round(10 + 58 * Math.min(1, Math.abs(v) / sat));
          const hue = v >= 0 ? 'var(--viz-up)' : 'var(--viz-down)';
          const cell = el('rect', { x: lab + j * cw + gap / 2, y: yy + gap / 2, width: cw - gap, height: cellH - gap, rx: 3, class: 'mark', style: `fill:color-mix(in srgb, ${hue} ${mix}%, var(--o-paper))` }, g);
          text(g, lab + j * cw + cw / 2, yy + cellH / 2 + 4, sm ? num(v, 0) : signed(v, 1, ''), { 'text-anchor': 'middle', class: 'heat-val' });
          const html = `<b>${code ? s.names[code] : 'IHSG'}, ${yv === '2026' ? '2026 to November' : yv}</b>${row('Price return', signed(v, 2, '%'))}${code && Number(yv) < 2021 ? '<div class="row"><span>IDX back calculation, before the January 2021 launch</span><span></span></div>' : ''}`;
          const hit = el('rect', { x: lab + j * cw, y: yy, width: cw, height: cellH, class: 'hit' }, g);
          hit.addEventListener('pointermove', (e) => { const cb = container.getBoundingClientRect(); cell.setAttribute('stroke', css('--o-ink')); tip.show(html, e.clientX - cb.left, e.clientY - cb.top); });
          hit.addEventListener('pointerleave', () => { cell.removeAttribute('stroke'); tip.hide(); });
        });
      });
    });
    table(q('[data-table="sectorHeat"]'), ['Sector', ...cols.map((y) => (y === '2026' ? '2026 to Nov' : y))],
      [['IHSG', ...cols.map((y) => signed(s.ihsgCalendarPct[y], 2, '%'))], ...codes.map((c) => [s.names[c], ...cols.map((y) => signed(s.calendarPct[c][y], 2, '%'))])],
      'Price returns, percent. Sector years before 2021 are IDX back calculations.');
  }

  /* ---------- Sector momentum ---------- */
  function drawMomentum(container, model) {
    const mo = model.momentum, ss = mo.sixSix.full;
    let g0 = 100;
    const pts = [{ m: null, i: monthIndex(mo.monthlyLongShortPct[0][0]) - 1, g: 100, r: null }];
    mo.monthlyLongShortPct.forEach(([m, r]) => { g0 *= 1 + r / 100; pts.push({ m, i: monthIndex(m), g: g0, r }); });
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const h = Math.round(Math.min(330, Math.max(230, w * 0.38)));
      const L = 40, R = sm ? 50 : 70, T = 40, B = 30;
      const svg = svgIn(container, w, h, 'Growth of 100 in the sector momentum portfolio');
      const ys = extent(pts.map((p) => p.g), 0.08);
      const x = linear(pts[0].i, pts[pts.length - 1].i, L, w - R), y = linear(Math.min(ys[0], 90), ys[1], h - B, T);
      const g = el('g', {}, svg);
      yAxis(g, y, ticks(y.domain[0], y.domain[1], 5), L, w - R, (v) => num(v, 0));
      el('line', { x1: L, x2: w - R, y1: y(100), y2: y(100), class: 'ref' }, g);
      const launch = monthIndex('2021-02');
      el('line', { x1: x(launch), x2: x(launch), y1: T, y2: h - B, class: 'ref' }, g);
      text(g, x(launch) + 6, T + 12, 'IDX launch', { class: 'mid' });
      for (let yr = 2020; yr <= 2026; yr += sm ? 2 : 1) text(g, x(monthIndex(`${yr}-01`)), h - B + 18, String(yr), { 'text-anchor': 'middle' });
      el('path', { d: path(pts.map((p) => [x(p.i), y(p.g)])), class: 'line', stroke: css('--viz-3') }, g);
      const last = pts[pts.length - 1];
      el('circle', { cx: x(last.i), cy: y(last.g), r: 4.5, fill: css('--viz-3'), class: 'dotring' }, g);
      text(g, x(last.i) + 9, y(last.g) + 4, num(last.g, 0), { class: 'strong' });
      text(g, 0, 14, `${signed(ss.longShortMeanMonthlyPct, 2, '%')} a month, right in ${pct(ss.longShortHitRate, 0)} of months`, { class: 'strong' });
      text(g, 0, 30, `t statistic ${num(ss.longShortT, 2)}, short of the 1.96 the usual test asks for`, { class: 'mid' });
      const cross = el('line', { y1: T, y2: h - B, class: 'cross', visibility: 'hidden' }, g);
      const hit = el('rect', { x: L, y: T, width: w - L - R, height: h - T - B, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), i = Math.round(x.invert((e.clientX - b.left) * (w / b.width)));
        const p = pts.find((d) => d.i === i && d.m);
        if (!p) return;
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        const cb = container.getBoundingClientRect();
        tip.show(`<b>${monthName(p.m)}</b>${row('Winners less losers, this month', signed(p.r, 2, '%'), css('--viz-3'))}${row('Growth of 100', num(p.g, 1))}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); cross.setAttribute('visibility', 'hidden'); });
    });
    const line = (lab, r) => [lab, `${monthName(r.months[0])} to ${monthName(r.months[1])}`, signed(r.longShortMeanMonthlyPct, 2, '%'), num(r.longShortT, 2), pct(r.longShortHitRate, 0), signed(r.topVsAllMeanMonthlyPct, 2, '%')];
    table(q('[data-table="momentum"]'), ['Rule', 'Months', 'Winners less losers, a month', 'Newey West t', 'Months right', 'Winners less all sectors, a month'], [
      line('Six months ranked, six held', mo.sixSix.full), line('Same, from the IDX launch', mo.sixSix.sinceLaunch),
      line('Twelve months ranked, one held', mo.twelveOneOne.full), line('Same, from the IDX launch', mo.twelveOneOne.sinceLaunch),
    ], `Formed at the end of ${monthName(mo.signalNow.formedAt)}, the six month rule holds ${mo.signalNow.top.map((c) => model.sectors.names[c]).join(', ')} and is short ${mo.signalNow.bottom.map((c) => model.sectors.names[c]).join(', ')}.`);
  }

  /* ---------- US industries, from the Kenneth French twelve industry portfolios ---------- */
  const SHORT_US = { NoDur: 'Nondurables', Durbl: 'Durables', Manuf: 'Manufacturing', Enrgy: 'Oil, gas, coal', Chems: 'Chemicals', BusEq: 'Business equip.', Telcm: 'Phone and TV', Utils: 'Utilities', Shops: 'Shops', Hlth: 'Healthcare', Money: 'Finance', Other: 'Other' };
  function drawUsHeat(container, model) {
    const s = model.calendar, cols = s.columns, names = model.industryNames;
    const codes = Object.keys(s.pct).sort((a, b) => s.pct[b]['2026'] - s.pct[a]['2026']);
    const all = codes.flatMap((c) => cols.map((y) => Math.abs(s.pct[c][y]))).sort((a, b) => a - b);
    // colour saturates at the 90th percentile of the table's own moves, as in Exhibit 18
    const sat = all[Math.floor(0.9 * (all.length - 1))];
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const lab = sm ? 92 : 200, T = 22, cellH = sm ? 30 : 34, gap = 2;
      const h = T + codes.length * cellH + 4;
      const svg = svgIn(container, w, h, 'Calendar year total returns of the twelve Kenneth French US industries from 2016 to 2026');
      const g = el('g', {}, svg);
      const cw = (w - lab) / cols.length;
      cols.forEach((yv, j) => text(g, lab + j * cw + cw / 2, T - 8, cw < 36 ? `’${yv.slice(2)}` : yv === '2026' && cw >= 84 ? '2026 to Oct' : yv, { 'text-anchor': 'middle', class: 'strong' }));
      codes.forEach((code, i) => {
        const yy = T + i * cellH;
        text(g, 0, yy + cellH / 2 + 4, sm ? SHORT_US[code] : names[code], { class: 'mid' });
        cols.forEach((yv, j) => {
          const v = s.pct[code][yv];
          const mix = Math.round(10 + 58 * Math.min(1, Math.abs(v) / sat));
          const hue = v >= 0 ? 'var(--viz-up)' : 'var(--viz-down)';
          const cell = el('rect', { x: lab + j * cw + gap / 2, y: yy + gap / 2, width: cw - gap, height: cellH - gap, rx: 3, class: 'mark', style: `fill:color-mix(in srgb, ${hue} ${mix}%, var(--o-paper))` }, g);
          text(g, lab + j * cw + cw / 2, yy + cellH / 2 + 4, cw < 44 ? num(v, 0) : signed(v, 1, ''), { 'text-anchor': 'middle', class: 'heat-val' });
          const html = `<b>${names[code]}, ${yv === '2026' ? '2026 to October' : yv}</b>${row('Total return', signed(v, 2, '%'))}`;
          const hit = el('rect', { x: lab + j * cw, y: yy, width: cw, height: cellH, class: 'hit' }, g);
          hit.addEventListener('pointermove', (e) => { const cb = container.getBoundingClientRect(); cell.setAttribute('stroke', css('--o-ink')); tip.show(html, e.clientX - cb.left, e.clientY - cb.top); });
          hit.addEventListener('pointerleave', () => { cell.removeAttribute('stroke'); tip.hide(); });
        });
      });
    });
    table(q('[data-table="usHeat"]'), ['Industry', 'What it holds', ...cols.map((y) => (y === '2026' ? '2026 to Oct' : y))],
      codes.map((c) => [names[c], model.definitions[c], ...cols.map((y) => signed(s.pct[c][y], 2, '%'))]),
      'Total returns including dividends, value weighted, percent. SIC industries as Kenneth French defines them.');
  }

  function drawUsMomentum(container, model) {
    const mo = model.momentum, dec = Object.entries(mo.sixSixByDecadeMeanMonthlyPct), ss = mo.sixSix.full, ap = mo.sixSix.afterPublication;
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const h = Math.round(Math.min(300, Math.max(230, w * 0.34)));
      const L = 46, R = 8, T = 50, B = 28;
      const svg = svgIn(container, w, h, 'Average monthly return of the industry momentum rule by decade, 1927 to 2026');
      const vals = dec.map(([, v]) => v);
      const lo = Math.min(-0.25, ...vals), hi = Math.max(...vals) + 0.15;
      const y = linear(lo, hi, h - B, T);
      const g = el('g', {}, svg);
      yAxis(g, y, ticks(lo, hi, 5), L, w - R, (v) => signed(v, 1, '%'));
      el('line', { x1: L, x2: w - R, y1: y(0), y2: y(0), class: 'rng-zero' }, g);
      const bw = (w - L - R) / dec.length;
      dec.forEach(([k, v], i) => {
        const bx = L + i * bw + bw * 0.2, bwid = bw * 0.6;
        const y0 = y(Math.max(0, v)), y1 = y(Math.min(0, v));
        el('rect', { x: bx, y: y0, width: bwid, height: Math.max(1, y1 - y0), rx: 3, class: 'mark', fill: css(v >= 0 ? '--viz-3' : '--viz-down') }, g);
        if (!sm) text(g, bx + bwid / 2, v >= 0 ? y0 - 6 : y1 + 14, signed(v, 2, ''), { 'text-anchor': 'middle', class: 'mid' });
        text(g, bx + bwid / 2, h - B + 18, sm ? `’${k.slice(2)}` : k, { 'text-anchor': 'middle' });
        const span = k === '1920s' ? 'Jun 1927 to Dec 1929' : k === '2020s' ? `Jan 2020 to ${monthName(ss.months[1])}` : `the ${k}`;
        const hit = el('rect', { x: L + i * bw, y: T, width: bw, height: h - T - B, class: 'hit' }, g);
        hit.addEventListener('pointermove', (e) => { const cb = container.getBoundingClientRect(); tip.show(`<b>${k}</b>${row('Winners less losers, a month', signed(v, 2, '%'), css('--viz-3'))}<div class="row"><span>Average over ${span}</span><span></span></div>`, e.clientX - cb.left, e.clientY - cb.top); });
        hit.addEventListener('pointerleave', tip.hide);
      });
      text(g, 0, 14, `${signed(ss.longShortMeanMonthlyPct, 2, '%')} a month since 1927, t statistic ${num(ss.longShortT, 2)}`, { class: 'strong' });
      text(g, 0, 31, `Since publication in August 1999, ${signed(ap.longShortMeanMonthlyPct, 2, '%')} a month, t statistic ${num(ap.longShortT, 2)}`, { class: 'mid' });
    });
    const line = (lab, r) => [lab, `${monthName(r.months[0])} to ${monthName(r.months[1])}`, signed(r.longShortMeanMonthlyPct, 2, '%'), num(r.longShortT, 2), pct(r.longShortHitRate, 0), signed(r.topVsAllMeanMonthlyPct, 2, '%')];
    const names = model.industryNames;
    table(q('[data-table="usMomentum"]'), ['Rule', 'Months', 'Winners less losers, a month', 'Newey West t', 'Months right', 'Winners less all industries, a month'], [
      line('Six months ranked, six held', mo.sixSix.full), line('Same, since publication', mo.sixSix.afterPublication), line('Same, Jakarta’s window', mo.sixSix.jakartaWindow),
      line('Twelve months ranked, one held', mo.twelveOneOne.full), line('Same, since publication', mo.twelveOneOne.afterPublication), line('Same, Jakarta’s window', mo.twelveOneOne.jakartaWindow),
    ], `Formed at the end of ${monthName(mo.signalNow.formedAt)}, the six month rule holds ${mo.signalNow.top.map((c) => names[c]).join(', ')} and is short ${mo.signalNow.bottom.map((c) => names[c]).join(', ')}.`);
  }

  /* ---------- Rail ---------- */
  /* ---------- Scenarios and calls ---------- */
  // A plain table drawn into a container, for tables whose cells are sentences
  function ledger(container, head, rows, cls) {
    const t = document.createElement('table');
    t.className = 'o-tbl ' + (cls || '');
    const tr = t.createTHead().insertRow();
    head.forEach((h) => { const c = document.createElement('th'); c.scope = 'col'; c.textContent = h; tr.appendChild(c); });
    const tb = t.createTBody();
    rows.forEach((r) => {
      const row = tb.insertRow();
      if (r.cls) row.className = r.cls;
      r.cells.forEach((v, i) => { const c = i === 0 ? document.createElement('th') : row.insertCell(); if (i === 0) { c.scope = 'row'; row.appendChild(c); } c.textContent = v; });
    });
    container.replaceChildren(t);
  }

  // The evidence board: one card per model, stamped with whether it beat a simple rule out of sample.
  // The cards stand in for a table so the opening reads as a verdict, not a ledger.
  function drawReads(container, model, st) {
    const r = model.reads;
    const mk = st.markets, sk = (k) => mk[k].outOfSample;
    const sgn = (v) => signed(v * 100, 1, '%');
    const cards = [
      { name: 'Up years against a coin flip', say: true, read: `Since ${mk.sp500.history.years[0]} the S&P 500 rose in ${mk.sp500.history.upYears} of ${mk.sp500.history.n} years, the Nasdaq in ${mk.nasdaq.history.upYears} of ${mk.nasdaq.history.n} since ${mk.nasdaq.history.years[0]} and the IHSG in ${mk.ihsg.history.upYears} of ${mk.ihsg.history.n} since ${mk.ihsg.history.years[0]}.`, test: `Scored a year at a time against a coin flip, it cut the Brier score by ${pct(sk('sp500').brierSkillVsNeutral, 1)} for the S&P 500, t ${num(sk('sp500').hlnT, 2)}, ${pct(sk('nasdaq').brierSkillVsNeutral, 1)} for the Nasdaq, t ${num(sk('nasdaq').hlnT, 2)}, and ${pct(sk('ihsg').brierSkillVsNeutral, 1)} for the IHSG, t ${num(sk('ihsg').hlnT, 2)}.`, lean: 'Higher for both markets' },
      { name: 'Valuation, CAPE', read: `A CAPE of ${num(r.cape.cape, 1)} points to poor real returns over the next decade.`, test: `A year out it lost to the historical mean, out of sample R² ${sgn(r.cape.oosR2_1y)}.`, lean: 'None for 2027' },
      { name: 'S&P 500 history', read: `A ${pct(r.bootstrap.probLoss, 1)} chance the index is lower in a year, ${pct(r.bootstrap.probLossCape, 1)} using only months with a similar CAPE.`, test: `The valuation version scored ${sgn(r.bootstrap.crpsSkillCape)} against all of history.`, lean: 'None' },
      { name: 'Yield curve', near: true, read: `A ${pct(r.probit.probability, 1)} chance of a US recession in ${monthName(r.probit.targetMonth)}, below the ${pct(r.probit.baseRate, 1)} base rate. The New York Fed gave ${pct(r.probit.nyfed, 1)}.`, test: `It beat the base rate by ${pct(r.probit.brierSkill, 1)}, too little to tell from chance, t ${num(r.probit.dmT, 2)}.`, lean: 'Against a recession, weakly, with no weight' },
      { name: 'EIA oil forecast', read: `Brent averages $${num(r.oil.eia2027, 2)} in 2027, against $${num(r.oil.noChange, 2)} with no change.`, test: `Its squared error a year out was ${pct(1 - r.oil.msleRatio12, 1)} smaller, too little to tell from chance.`, lean: 'None on the price' },
      { name: 'IHSG year after year', read: 'One year has not predicted the next.', test: `Rank correlation ${num(r.ihsgSerial.rho, 2)} over ${r.ihsgSerial.n} pairs of years.`, lean: 'None' },
      { name: 'Growth and the IHSG', read: 'Faster growth has not meant a better year for the index.', test: `Even with the year's growth known in advance, rank correlation ${num(r.growth.rho, 2)}.`, lean: 'None' },
      { name: 'Sector momentum', near: true, read: 'Buy the six months’ best sectors and sell the worst.', test: `Its t statistic is ${num(r.momentum.longShortT, 2)}, short of 1.96.`, lean: 'None' },
      { name: 'Wall Street to Jakarta', read: 'Jakarta and the rupiah follow Wall Street within the month.', test: `Within the month, t ${num(r.link.sameMonthT, 2)}. Over twelve months, R² ${sgn(r.link.twelveMonthR2)} against no change.`, lean: 'None for the year' },
    ];
    const add = (parent, tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; parent.appendChild(e); return e; };
    const ol = document.createElement('ol');
    ol.className = 'o-jury';
    cards.forEach((c) => {
      const li = add(ol, 'li', c.say ? 'say' : c.near ? 'near' : '');
      add(li, 'span', 'stamp', c.say ? 'Earned a say' : c.near ? 'Not quite' : 'No say');
      add(li, 'h4', '', c.name);
      add(li, 'p', 'read', c.read);
      add(li, 'p', 'test', c.test);
      add(li, 'p', 'lean', `Lean: ${c.lean}`);
    });
    const sum = add(ol, 'li', 'sum');
    add(sum, 'span', 'stamp', 'The read');
    const word = (s) => (s.lean === 'none' ? 'Neutral' : 'Lean ' + s.lean) + ', ' + s.confidence + ' confidence';
    add(sum, 'h4', '', st.stance.wallStreet.lean === st.stance.jakarta.lean && st.stance.wallStreet.confidence === st.stance.jakarta.confidence ? word(st.stance.wallStreet) : 'Wall Street ' + word(st.stance.wallStreet).toLowerCase() + '. Jakarta ' + word(st.stance.jakarta).toLowerCase());
    add(sum, 'p', 'read', 'Only the record of up years beat its simple rule. It points higher in both markets, clearly for the S&P 500 and short of proof for the Nasdaq and the IHSG.');
    container.replaceChildren(ol);
  }

  function drawBadCase(container, model) {
    const h = model.history;
    const hist = { 'fred.NASDAQCOM': h.nasdaq, ihsg: h.ihsg };
    const fmt = (k, v) => (k === 'usdidr' ? num(v, 0) : num(v, 0));
    ledger(container, ['Market', 'Latest level', '1 in 10', 'Change', '1 in 20', 'Change', 'Years worse than the 1 in 20'], model.badCase.map((b) => {
      const y = hist[b.key];
      const label = b.key === 'usdidr' ? 'Rupiah per dollar' : b.key === 'ihsg' ? 'IHSG' : b.label;
      const yrs = y ? `${y.worseThanOneIn20.length} of ${y.n}, worst ${y.worstYear} at ${signed(y.worstPct, 2, '%')}` : 'Not counted';
      return { cells: [label, num(b.last, b.key === 'usdidr' ? 0 : 2), fmt(b.key, b.oneIn10), signed(b.oneIn10Pct, 1, '%'), fmt(b.key, b.oneIn20), signed(b.oneIn20Pct, 1, '%'), yrs] };
    }), 'o-bad-t');
  }

  // Exhibit 25: how far each market's 1 in 10 and 1 in 20 year reaches, against its worst calendar year.
  // Every bad move is drawn leftward by its size. Labels keep the true sign, so the rupiah reads as a rise.
  function drawBadReach(container, model) {
    const h = model.history;
    const hist = { 'fred.NASDAQCOM': h.nasdaq, ihsg: h.ihsg };
    const name = { 'fred.SP500': 'S&P 500', 'fred.NASDAQCOM': 'Nasdaq', ihsg: 'IHSG', usdidr: 'Rupiah' };
    const rows = model.badCase.map((b) => ({ ...b, worst: hist[b.key] }));
    mount(container, (w) => {
      const sm = narrow(w);
      const lab = sm ? 62 : 104, T = 46, rowH = sm ? 66 : 60, h2 = T + rows.length * rowH + 4;
      const svg = svgIn(container, w, h2, 'Size of a 1 in 10 and a 1 in 20 bad year for each market, with the worst calendar year on record');
      const g = el('g', {}, svg);
      const top = Math.max(...rows.map((r) => Math.max(Math.abs(r.oneIn20Pct), r.worst ? Math.abs(r.worst.worstPct) : 0)));
      const right = w - (sm ? 10 : 24);
      const x = linear(0, Math.ceil(top / 10) * 10, right, lab);
      ticks(x.domain[0], x.domain[1], sm ? 3 : 6).forEach((v) => {
        el('line', { x1: x(v), x2: x(v), y1: T - 6, y2: h2 - 4, class: v === 0 ? 'rng-zero' : 'rng-track' }, g);
        text(g, x(v), T - 12, v === 0 ? '0' : `${num(v, 0)}%`, { 'text-anchor': 'middle' });
      });
      text(g, right, 14, 'Size of the bad move', { 'text-anchor': 'end', class: 'mid' });
      rows.forEach((r, i) => {
        const yc = T + i * rowH + 20;
        text(g, 0, yc + 4, name[r.key] || r.label, { class: 'strong' });
        const a10 = Math.abs(r.oneIn10Pct), a20 = Math.abs(r.oneIn20Pct);
        el('rect', { x: x(a20), width: x(0) - x(a20), y: yc - 7, height: 14, rx: 4, fill: css('--o-band') }, g);
        el('line', { x1: x(a20), x2: x(a20), y1: yc - 9, y2: yc + 9, stroke: css('--viz-3'), 'stroke-width': 2 }, g);
        el('circle', { cx: x(a10), cy: yc, r: 5, fill: css('--viz-3'), stroke: css('--o-paper'), 'stroke-width': 2 }, g);
        text(g, x(a10), yc - 12, signed(r.oneIn10Pct, 1, '%'), { 'text-anchor': 'middle', class: 'mid' });
        text(g, x(a20), yc + 22, `${signed(r.oneIn20Pct, 1, '%')} at 1 in 20`, { 'text-anchor': sm ? 'end' : 'middle', class: 'mid' });
        if (r.worst) {
          const aw = Math.abs(r.worst.worstPct);
          el('circle', { cx: x(aw), cy: yc, r: 5, fill: css('--o-call'), stroke: css('--o-paper'), 'stroke-width': 2 }, g);
          text(g, x(aw), yc - 12, `${r.worst.worstYear} ${signed(r.worst.worstPct, 1, '%')}`, { 'text-anchor': 'middle', class: 'strong' });
        }
      });
    });
  }

  function drawReplay(container, model) {
    const reps = model.replays;
    mount(container, (w) => {
      const sm = narrow(w);
      const lab = sm ? 46 : 70, T = 30, groupH = 88, h = T + reps.length * groupH + 10;
      const svg = svgIn(container, w, h, 'Nasdaq and IHSG calendar returns in 2008 and 2022, with the model translation');
      const g = el('g', {}, svg);
      const vals = reps.flatMap((r) => [r.nasdaqPct, r.ihsgActualPct, ...r.ihsgModelBandPct]);
      const x = linear(Math.min(-60, ...vals), Math.max(20, ...vals), lab, w - (sm ? 46 : 64));
      ticks(x.domain[0], x.domain[1], sm ? 4 : 7).forEach((v) => {
        el('line', { x1: x(v), x2: x(v), y1: T - 6, y2: h - 6, class: v === 0 ? 'rng-zero' : 'rng-track' }, g);
        text(g, x(v), T - 12, v === 0 ? '0' : signed(v, 0, '%'), { 'text-anchor': 'middle' });
      });
      reps.forEach((r, i) => {
        const y0 = T + i * groupH;
        text(g, 0, y0 + 30, String(r.year), { class: 'strong' });
        const yb1 = y0 + 8, yb2 = y0 + 34;
        bar(g, x(0), x(r.nasdaqPct), yb1, 16, { fill: css('--viz-1') });
        text(g, x(r.nasdaqPct) + (r.nasdaqPct < 0 ? -6 : 6), yb1 + 12, signed(r.nasdaqPct, 2, '%'), { class: 'mid', 'text-anchor': r.nasdaqPct < 0 ? 'end' : 'start' });
        // model band for the IHSG under the actual bar
        el('rect', { x: x(r.ihsgModelBandPct[0]), width: x(r.ihsgModelBandPct[1]) - x(r.ihsgModelBandPct[0]), y: yb2 - 4, height: 24, rx: 3, fill: css('--o-band') }, g);
        el('line', { x1: x(r.ihsgModelPct), x2: x(r.ihsgModelPct), y1: yb2 - 6, y2: yb2 + 22, stroke: css('--o-ink-3'), 'stroke-width': 2 }, g);
        bar(g, x(0), x(r.ihsgActualPct), yb2, 16, { fill: css('--viz-3') });
        text(g, x(r.ihsgActualPct) + (r.ihsgActualPct < 0 ? -6 : 6), yb2 + 12, signed(r.ihsgActualPct, 2, '%'), { class: 'mid', 'text-anchor': r.ihsgActualPct < 0 ? 'end' : 'start' });
        text(g, x(r.ihsgModelPct), yb2 + 36, `model ${signed(r.ihsgModelPct, 1, '%')}`, { 'text-anchor': 'middle', class: 'mid' });
      });
    });
  }

  function drawCalls(container, model, st) {
    const p = (v) => pct(v, Math.round(v * 1000) % 100 === 0 ? 0 : 1);
    const lv = (c, v) => (c.unit === 'dollars' ? `$${num(v, 1)}` : num(v, 0));
    ledger(container, ['Call', 'Probability', 'Resolves'], st.calls.concat(model.calls).map((c) => {
      const call = c.range ? `${c.call.replace(/ (ends|lands) inside its range/, ' $1 between')} ${lv(c, c.range[0])} and ${lv(c, c.range[1])}` : c.call.replace(/(\d{4})-(\d{2})/, (m) => monthName(m)).replace(/at or below (\d+)/, (m, n) => `at or below ${num(Number(n), 0)}`);
      return { cells: [call, p(c.probability), c.resolves.replace(/(\d{4})-(\d{2})/, (m) => monthName(m))] };
    }), 'o-calls-t');
  }

  /* ---------- AI and technology ---------- */
  // Read from outlook-2027/data/ai-cyber-2026-12-08.json, which page.js fetches on its own.
  /* ---------- The 2027 budget and Bank Indonesia ---------- */
  const fmtAssume = (a, v, firm) => {
    if (v === null || v === undefined) return '';
    if (a.key === 'rupiah') return num(v, 0);
    if (a.key === 'oil') return '$' + num(v, Number.isInteger(v) ? 0 : 2);
    return num(v, firm ? 1 : 2) + '%';
  };

  // Exhibit 10: one row an assumption, each on its own scale, so no row borrows another's units.
  function drawAssumptions(container, model) {
    const rows = model.assumptions;
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const lab = sm ? 0 : 170, R = sm ? 14 : 22, L = sm ? 14 : lab + 16;
      const rowH = sm ? 92 : 70, head = sm ? 34 : 0, T = 6;
      const h = T + rows.length * rowH + 4;
      const svg = svgIn(container, w, h, 'The 2027 budget assumptions against the latest reading, a forecast and a range');
      const g = el('g', {}, svg);
      const c2 = css('--viz-2'), c3 = css('--viz-3'), ink = css('--o-ink');
      rows.forEach((a, i) => {
        const top = T + i * rowH, base = top + head + (sm ? 30 : 32);
        const vals = [a.budget, a.latest, a.other].concat(a.band || []).filter((v) => v !== null && v !== undefined);
        const [d0, d1] = extent(vals, 0.14);
        const x = linear(d0, d1, L, w - R);
        if (i > 0) el('line', { x1: sm ? 0 : 0, x2: w, y1: top, y2: top, class: 'ref', 'stroke-opacity': 0.25 }, g);
        text(g, sm ? L : 0, sm ? top + 18 : base - 4, a.label, { class: 'strong' });
        if (a.band) text(g, sm ? L : 0, sm ? top + 34 : base + 13, `Band: ${a.bandShort}`, { class: 'mid', 'font-size': '11.5' });
        el('line', { x1: L, x2: w - R, y1: base, y2: base, class: 'grid-line', stroke: css('--o-rule-2'), 'stroke-width': 1 }, g);
        if (a.band) el('rect', { x: x(a.band[0]), y: base - 8, width: x(a.band[1]) - x(a.band[0]), height: 16, rx: 4, fill: css('--o-band'), class: 'mark' }, g);
        const bx = x(a.budget);
        el('path', { d: `M${bx},${base - 8}L${bx + 8},${base}L${bx},${base + 8}L${bx - 8},${base}Z`, fill: c2, class: 'dotring' }, g);
        if (a.other !== null) el('circle', { cx: x(a.other), cy: base, r: 5.5, fill: c3, class: 'dotring' }, g);
        el('circle', { cx: x(a.latest), cy: base, r: 6, fill: ink, class: 'dotring' }, g);
        // Value labels: the budget above the line, the readings below, pushed apart where they would touch.
        text(g, bx, base - 14, fmtAssume(a, a.budget, true), { 'text-anchor': 'middle', class: 'strong halo' });
        const below = [[a.latest, 'strong'], [a.other, 'mid']].filter(([v]) => v !== null).map(([v, cls]) => ({ v, cls, x: x(v), s: fmtAssume(a, v) })).sort((p, q2) => p.x - q2.x);
        const wd = (s) => s.length * 7 + 8;
        for (let k = 1; k < below.length; k++) {
          const gap = (wd(below[k - 1].s) + wd(below[k].s)) / 2;
          if (below[k].x - below[k - 1].x < gap) { const mid = (below[k].x + below[k - 1].x) / 2; below[k - 1].x = mid - gap / 2; below[k].x = mid + gap / 2; }
        }
        below.forEach((b) => { const cx = Math.max(L + wd(b.s) / 2, Math.min(w - R - wd(b.s) / 2, b.x)); text(g, cx, base + 24, b.s, { 'text-anchor': 'middle', class: b.cls + ' halo' }); });
        const hit = el('rect', { x: 0, y: top, width: w, height: rowH, class: 'hit' }, g);
        hit.addEventListener('pointermove', (e) => {
          const cb = container.getBoundingClientRect();
          tip.show(`<b>${a.label}</b>${row('2027 budget', fmtAssume(a, a.budget, true), c2)}${row(a.latestLabel, fmtAssume(a, a.latest), ink)}${a.other !== null ? row(a.otherLabel, fmtAssume(a, a.other), c3) : ''}${a.band ? row(a.bandLabel, `${fmtAssume(a, a.band[0])} to ${fmtAssume(a, a.band[1])}`) : ''}${a.note ? `<p>${a.note}</p>` : ''}`, e.clientX - cb.left, e.clientY - cb.top);
        });
        hit.addEventListener('pointerleave', () => tip.hide());
      });
    });
    table(q('[data-table="assumptions"]'), ['Assumption', '2027 budget', 'Latest reading', 'Forecast for 2027', 'Band'],
      rows.map((a) => [a.label, fmtAssume(a, a.budget, true), `${fmtAssume(a, a.latest)}, ${a.latestLabel}`, a.other !== null ? `${fmtAssume(a, a.other)}, ${a.otherLabel}` : '', a.band ? `${fmtAssume(a, a.band[0])} to ${fmtAssume(a, a.band[1])}, ${a.bandLabel}` : '']),
      `Rupiah: the board puts November 2027 at 17,500 or stronger with a probability of ${num(rows.find((a) => a.key === 'rupiah').probBudgetOrStronger * 100, 0)}%.`);
  }

  // Exhibit 11: three panels on one time line, one measure each, so no panel needs a second scale.
  function drawPolicy(container, model) {
    const rows = model.rows, dec = model.decisions, tg = model.target;
    const t0 = monthIndex(model.window[0]), t1 = monthIndex(model.window[1]) + 1;
    const dayPos = (iso) => { const [y, m, d] = iso.split('-').map(Number); return y * 12 + (m - 1) + (d - 1) / new Date(Date.UTC(y, m, 0)).getUTCDate(); };
    const endPos = (p) => monthIndex(p) + 1;
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const L = 52, R = sm ? 16 : 70, gap = 34, ph = sm ? 104 : 116, T = 26, B = 26;
      const h = T + 3 * ph + 2 * gap + B;
      const svg = svgIn(container, w, h, 'BI-Rate, the rupiah and inflation, January 2025 to November 2026');
      const g = el('g', {}, svg);
      const x = linear(t0, t1, L, w - R);
      const tops = [T, T + ph + gap, T + 2 * (ph + gap)];
      const years = [];
      for (let t = t0; t <= t1; t++) if (t % 6 === 0 && (!sm || t % 12 === 0)) years.push(t);
      const grid = el('g', { class: 'grid' }, g);
      years.forEach((t) => el('line', { x1: x(t), x2: x(t), y1: T - 8, y2: h - B }, grid));
      years.forEach((t) => text(g, x(t), h - 8, `${t % 12 === 0 ? 'Jan' : 'Jul'} ${Math.floor(t / 12)}`, { 'text-anchor': 'middle' }));
      const panel = (k, title, lo, hi, n, fmt) => {
        const y = linear(lo, hi, tops[k] + ph, tops[k]);
        yAxis(g, y, ticks(lo, hi, n), L, w - R, fmt);
        text(g, L - 44, tops[k] - 12, title, { class: 'mid' });
        return y;
      };
      // Policy rate: a step that moves on the meeting day
      const yr = panel(0, 'BI-Rate, %', 4.5, 6.25, 4, (v) => num(v, 2));
      // Start at the rate in force before the first meeting in the window
      let cur = dec[0].rate - dec[0].changeBp / 100;
      let d = `M${x(t0)},${yr(cur)}`;
      dec.forEach((s) => { const px = x(dayPos(s.date)); d += `H${px.toFixed(1)}V${yr(s.rate).toFixed(1)}`; cur = s.rate; });
      d += `H${x(t1)}`;
      el('path', { d, fill: 'none', stroke: css('--viz-1'), 'stroke-width': 2, class: 'line' }, g);
      text(g, x(t1) + (sm ? -4 : 6), yr(cur) + (sm ? -8 : 4), num(cur, 2) + '%', { 'text-anchor': sm ? 'end' : 'start', class: 'strong halo' });
      const lowS = dec.find((s) => s.rate === model.summary.lowRate);
      text(g, x(dayPos(lowS.date)) + 6, yr(lowS.rate) + 16, num(lowS.rate, 2) + '%', { class: 'mid halo' });
      // Rupiah at month end, with the budget's figure as a reference
      const rv = rows.map((r) => r.rupiah);
      const budgetIdr = model.assumptions.find((a) => a.key === 'rupiah').budget;
      const [rl, rh] = extent(rv.concat(budgetIdr), 0.08);
      const yi = panel(1, 'Rupiah per dollar, month end, up means weaker', Math.floor(rl / 500) * 500, Math.ceil(rh / 500) * 500, 4, (v) => num(v, 0));
      el('line', { x1: L, x2: w - R, y1: yi(budgetIdr), y2: yi(budgetIdr), class: 'ref', 'stroke-dasharray': '4 4' }, g);
      text(g, L + 6, yi(budgetIdr) - 6, `2027 budget, ${num(budgetIdr, 0)}`, { class: 'mid halo' });
      el('path', { d: path(rows.map((r) => [x(endPos(r.month)), yi(r.rupiah)])), fill: 'none', stroke: css('--viz-3'), 'stroke-width': 2, class: 'line' }, g);
      const lastR = rows[rows.length - 1];
      el('circle', { cx: x(t1), cy: yi(lastR.rupiah), r: 4.5, fill: css('--viz-3'), class: 'dotring' }, g);
      text(g, x(t1) + (sm ? -8 : 8), yi(lastR.rupiah) + (sm ? -10 : 4), num(lastR.rupiah, 0), { 'text-anchor': sm ? 'end' : 'start', class: 'strong halo' });
      // Inflation with the target band
      const cv = rows.map((r) => r.cpiYoy);
      const yc = panel(2, 'Consumer prices, % on a year earlier', Math.min(-0.5, Math.floor(Math.min(...cv))), Math.ceil(Math.max(...cv, tg.high)), 4, (v) => num(v, 0));
      el('rect', { x: L, y: yc(tg.high), width: w - L - R, height: yc(tg.low) - yc(tg.high), fill: css('--o-band'), class: 'mark' }, g);
      text(g, L + 6, yc(tg.high) + 14, `Inflation target, ${num(tg.low, 1)} to ${num(tg.high, 1)}`, { class: 'mid halo' });
      el('line', { x1: L, x2: w - R, y1: yc(0), y2: yc(0), class: 'rng-zero' }, g);
      el('path', { d: path(rows.map((r) => [x(endPos(r.month) - 0.5), yc(r.cpiYoy)])), fill: 'none', stroke: css('--viz-2'), 'stroke-width': 2, class: 'line' }, g);
      const peak = rows.find((r) => r.month === model.summary.cpiPeak);
      text(g, x(endPos(peak.month) - 0.5), yc(peak.cpiYoy) - 9, num(peak.cpiYoy, 2) + '%', { 'text-anchor': 'middle', class: 'strong halo' });
      text(g, x(t1 - 0.5) + (sm ? -4 : 8), yc(lastR.cpiYoy) + (sm ? -10 : 4), num(lastR.cpiYoy, 2) + '%', { 'text-anchor': sm ? 'end' : 'start', class: 'strong halo' });
      // Hover: one month across all three panels
      const band = el('rect', { y: T - 8, height: h - B - T + 8, fill: css('--o-shade'), visibility: 'hidden' }, g);
      g.insertBefore(band, g.firstChild);
      const hit = el('rect', { x: L, y: T - 8, width: w - L - R, height: h - B - T + 8, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * (w / b.width);
        const i = Math.max(0, Math.min(rows.length - 1, Math.floor(x.invert(px) - t0)));
        const r = rows[i];
        band.setAttribute('x', x(t0 + i)); band.setAttribute('width', x(t0 + i + 1) - x(t0 + i)); band.setAttribute('visibility', 'visible');
        const moves = dec.filter((s) => s.date.slice(0, 7) === r.month && s.changeBp !== 0).map((s) => row(`Decision ${fmtDate(s.date)}`, `${signed(s.changeBp, 0, '')} bp to ${num(s.rate, 2)}%`)).join('');
        const cb = container.getBoundingClientRect();
        tip.show(`<b>${monthName(r.month)}</b>${row('BI-Rate at month end', num(r.biRate, 2) + '%', css('--viz-1'))}${row('Rupiah per dollar, month end', num(r.rupiah, 0), css('--viz-3'))}${row('Inflation on a year earlier', num(r.cpiYoy, 2) + '%', css('--viz-2'))}${moves}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); band.setAttribute('visibility', 'hidden'); });
    });
    table(q('[data-table="policy"]'), ['Month', 'BI-Rate at month end', 'Rupiah per dollar, month end', 'Inflation on a year earlier'],
      rows.map((r) => [monthName(r.month), num(r.biRate, 2) + '%', num(r.rupiah, 0), num(r.cpiYoy, 2) + '%']),
      'Meetings that changed the rate: ' + dec.filter((s) => s.changeBp !== 0).map((s) => `${fmtDate(s.date)} ${s.date.slice(0, 4)}, ${signed(s.changeBp, 0, '')} bp to ${num(s.rate, 2)}%`).join(', ') + '.');
  }

  /* ---------- Commodities beyond oil ---------- */
  const priceFmt = (p, v) => '$' + num(v, p.digits);

  // Exhibit 14: small multiples, one commodity a cell, each on its own scale. 2026 is shaded.
  function drawCommodities(container, model) {
    const ps = model.panels;
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const cols = sm ? 2 : 3, gapX = sm ? 14 : 26, gapY = 22;
      const cw = (w - gapX * (cols - 1)) / cols, ch = sm ? 150 : 162, head = 38, padB = 20;
      const rowsN = Math.ceil(ps.length / cols);
      const h = rowsN * ch + (rowsN - 1) * gapY;
      const svg = svgIn(container, w, h, 'Monthly prices of six commodities from January 2021 to November 2026');
      const g = el('g', {}, svg);
      const t0 = monthIndex(model.window[0]), t1 = monthIndex(model.window[1]);
      ps.forEach((p, k) => {
        const cx = (k % cols) * (cw + gapX), cy = Math.floor(k / cols) * (ch + gapY);
        const L = cx + 4, R = cx + cw - 4, T = cy + head, B = cy + ch - padB;
        const vals = p.rows.map((r) => r[1]);
        const [lo, hi] = extent(vals, 0.06);
        const x = linear(t0, t1, L, R), y = linear(lo, hi, B, T);
        text(g, cx, cy + 13, p.label, { class: 'strong' });
        text(g, cx, cy + 29, `${priceFmt(p, p.last)}, ${signed(p.changeYearPct, 1, '%')}${sm ? '' : ' on a year'}`, { class: 'mid', 'font-size': '12' });
        el('rect', { x: x(monthIndex('2026-01')), y: T - 4, width: R - x(monthIndex('2026-01')), height: B - T + 4, fill: css('--o-shade') }, g);
        el('line', { x1: L, x2: R, y1: B, y2: B, stroke: css('--o-rule-2'), 'stroke-width': 1 }, g);
        [2021, 2023, 2025].forEach((yr) => { if (!sm || yr !== 2023) text(g, x(yr * 12), B + 14, String(yr), { 'text-anchor': yr === 2021 ? 'start' : 'middle', 'font-size': '11' }); });
        const lineColor = p.changeYearPct < 0 ? css('--viz-2') : css('--viz-3');
        el('path', { d: path(p.rows.map((r) => [x(monthIndex(r[0])), y(r[1])])), fill: 'none', stroke: lineColor, 'stroke-width': 1.75, class: 'line' }, g);
        el('circle', { cx: x(t1), cy: y(p.last), r: 3.5, fill: lineColor, class: 'dotring' }, g);
        const ring = el('circle', { r: 5, fill: 'none', stroke: css('--o-ink'), 'stroke-width': 1.5, visibility: 'hidden' }, g);
        const hit = el('rect', { x: cx, y: cy, width: cw, height: ch, class: 'hit' }, g);
        hit.addEventListener('pointermove', (e) => {
          const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * (w / b.width);
          const i = Math.max(0, Math.min(p.rows.length - 1, Math.round(x.invert(px) - t0)));
          const r = p.rows[i];
          ring.setAttribute('cx', x(monthIndex(r[0]))); ring.setAttribute('cy', y(r[1])); ring.setAttribute('visibility', 'visible');
          const cb = container.getBoundingClientRect();
          tip.show(`<b>${p.label}, ${monthName(r[0])}</b>${row('Monthly average', priceFmt(p, r[1]), lineColor)}${row('Unit', p.unit)}`, e.clientX - cb.left, e.clientY - cb.top);
        });
        hit.addEventListener('pointerleave', () => { tip.hide(); ring.setAttribute('visibility', 'hidden'); });
      });
    });
    table(q('[data-table="commodities"]'), ['Commodity', 'Unit', 'Nov 2025', 'Nov 2026', 'On a year', '2026 peak', 'From the peak'],
      ps.map((p) => [p.label, p.unit, priceFmt(p, p.yearAgo), priceFmt(p, p.last), signed(p.changeYearPct, 1, '%'), `${priceFmt(p, p.peak2026[1])} in ${monthName(p.peak2026[0])}`, signed(p.fromPeak2026Pct, 1, '%')]),
      'World Bank monthly averages. Australian coal is the seaborne benchmark, not the price of Indonesian coal.');
  }

  // Exhibit 15: the study groups' own balances, one unit for both metals, forecasts drawn lighter.
  function drawBalances(container, model) {
    const groups = [['Nickel, INSG', model.balances.nickel], ['Copper, ICSG', model.balances.copper]];
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const h = sm ? 250 : 270, L = 44, R = 10, T = 22, B = 46;
      const svg = svgIn(container, w, h, 'Nickel and copper market balances, thousand tonnes, with forecasts for 2026 and 2027');
      const g = el('g', {}, svg);
      const all = groups.flatMap(([, b]) => Object.values(b.years));
      const top = Math.ceil(Math.max(...all) / 100) * 100;
      const y = linear(0, top, h - B, T);
      yAxis(g, y, ticks(0, top, 4), L, w - R, (v) => num(v, 0));
      const n = groups.reduce((s, [, b]) => s + Object.keys(b.years).length, 0) + 1;
      const slot = (w - L - R) / n, bw = Math.min(46, slot * 0.6);
      let i = 0;
      groups.forEach(([name, b], gi) => {
        const start = i;
        Object.entries(b.years).forEach(([yr, v]) => {
          const cx = L + slot * (i + 0.5) + (gi ? slot : 0);
          const fc = yr >= b.forecastFrom;
          const c = gi ? css('--viz-4') : css('--viz-1');
          bar(g, cx - bw / 2, bw, y(0), y(v), { fill: c, 'fill-opacity': fc ? 0.5 : 1 }, false);
          text(g, cx, y(v) - 7, num(v, 0), { 'text-anchor': 'middle', class: 'strong halo' });
          text(g, cx, h - B + 16, yr, { 'text-anchor': 'middle' });
          const hit = el('rect', { x: cx - slot / 2, y: T, width: slot, height: h - T - B, class: 'hit' }, g);
          hit.addEventListener('pointermove', (e) => {
            const cb = container.getBoundingClientRect();
            tip.show(`<b>${name}, ${yr}</b>${row(fc ? 'Forecast balance' : 'Balance', `${num(v, 0)} thousand tonnes`, c)}${row('Unit', b.unit)}`, e.clientX - cb.left, e.clientY - cb.top);
          });
          hit.addEventListener('pointerleave', () => tip.hide());
          i += 1;
        });
        const mid = L + slot * ((start + i) / 2) + (gi ? slot : 0);
        text(g, mid, h - B + 36, name, { 'text-anchor': 'middle', class: 'mid' });
      });
      el('line', { x1: L, x2: w - R, y1: y(0), y2: y(0), class: 'rng-zero' }, g);
    });
    const rowsT = groups.flatMap(([name, b]) => Object.entries(b.years).map(([yr, v]) => [name, yr, num(v, 0), yr >= b.forecastFrom ? 'Forecast, October 2026' : 'Past year']));
    table(q('[data-table="balances"]'), ['Metal', 'Year', 'Balance, thousand tonnes', 'Status'], rowsT, 'Positive figures are surpluses. Nickel is primary nickel, copper is refined copper.');
  }

  /* ---------- Our commodity forecasts ---------- */
  const FC_ORDER = ['gasEurope', 'coalAustralia', 'copper', 'palmOil', 'nickel', 'gold'];
  const FC_METHODS = [['drift', 'Trend', '--viz-1', 'circle'], ['ar', 'Recent changes', '--viz-3', 'circle'], ['mr', 'Real price reverts', '--viz-4', 'square'], ['mom', 'Momentum', '--viz-2', 'diamond']];
  // Shape is a second cue beside colour, so brown and orange never rely on hue alone
  const fcMark = (g, shape, cx, cy, r, fill) => shape === 'circle'
    ? el('circle', { cx, cy, r, fill, class: 'dotring' }, g)
    : el('path', { d: shape === 'square' ? `M${cx - r},${cy - r}h${2 * r}v${2 * r}h${-2 * r}z` : `M${cx},${cy - r * 1.3}l${r * 1.3},${r * 1.3}l${-r * 1.3},${r * 1.3}l${-r * 1.3},${-r * 1.3}z`, fill, class: 'dotring' }, g);

  // Exhibit 16: one row a commodity, one dot a method, on the error ratio against no change.
  function drawMethodTest(container, model) {
    const R0 = model.results;
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const L = sm ? 96 : 140, Rp = 14, T = 26, rowH = 34, B = 34;
      const h = T + rowH * FC_ORDER.length + B;
      const svg = svgIn(container, w, h, 'Error of four forecasting methods relative to no change, for the 2027 average, six commodities');
      const g = el('g', {}, svg);
      const all = FC_ORDER.flatMap((k) => FC_METHODS.map(([m]) => R0[k].test.next.methods[m].msfeRatio));
      const lo = Math.floor(Math.min(0.75, ...all) * 20) / 20, hi = Math.ceil(Math.max(1.1, ...all) * 20) / 20;
      const x = linear(lo, hi, L, w - Rp);
      ticks(lo, hi, sm ? 4 : 6).forEach((v) => {
        el('line', { x1: x(v), x2: x(v), y1: T - 6, y2: h - B + 4, class: 'grid' }, g);
        text(g, x(v), h - B + 18, num(v, 2), { 'text-anchor': 'middle', 'font-size': '11' });
      });
      el('line', { x1: x(1), x2: x(1), y1: T - 10, y2: h - B + 4, stroke: css('--o-ink'), 'stroke-width': 1.25 }, g);
      text(g, x(1) - 6, T - 12, 'better', { 'text-anchor': 'end', 'font-size': '11', class: 'mid' });
      text(g, x(1) + 6, T - 12, sm ? 'worse' : 'worse than no change', { 'font-size': '11', class: 'mid' });
      FC_ORDER.forEach((k, i) => {
        const r = R0[k], y = T + rowH * i + rowH / 2;
        el('line', { x1: L, x2: w - Rp, y1: y, y2: y, stroke: css('--o-rule-2'), 'stroke-width': 1 }, g);
        text(g, 0, y + 4, r.label, { class: 'strong' });
        FC_METHODS.forEach(([m, name, col, shape], j) => {
          const s = r.test.next.methods[m];
          const dy = (j - 1.5) * 4;
          const dot = fcMark(g, shape, x(s.msfeRatio), y + dy, 4.5, css(col));
          const hit = el('circle', { cx: x(s.msfeRatio), cy: y + dy, r: 10, class: 'hit' }, g);
          hit.addEventListener('pointermove', (e) => {
            const cb = container.getBoundingClientRect();
            tip.show(`<b>${r.label}, ${name}</b>${row('Error against no change', num(s.msfeRatio, 3), css(col))}${row('Test statistic', num(s.dmT, 2))}${row('Direction right', pct(s.directionHit, 0))}${row('Before 2005, from 2005', `${num(s.ratioByHalf.before, 2)}, ${num(s.ratioByHalf.from, 2)}`)}`, e.clientX - cb.left, e.clientY - cb.top);
            dot.setAttribute('stroke', css('--o-ink'));
          });
          hit.addEventListener('pointerleave', () => { tip.hide(); dot.removeAttribute('stroke'); });
        });
      });
    });
    const rows = [];
    FC_ORDER.forEach((k) => {
      const r = R0[k];
      FC_METHODS.forEach(([m, name]) => {
        const a = r.test.next.methods[m], b = r.test.after.methods[m];
        rows.push([r.label, name, num(a.msfeRatio, 3), num(a.dmT, 2), num(b.msfeRatio, 3), num(b.dmT, 2)]);
      });
    });
    table(q('[data-table="methodTest"]'), ['Commodity', 'Method', '2027 average, error ratio', 'Test statistic', '2028 average, error ratio', 'Test statistic'], rows,
      'Error ratio is the mean squared log error over that of no change. A method is used only if the ratio is below 1 and the statistic below −1.96. None was.');
  }

  // Exhibit 17: one row a commodity. Bands are the 10th to 90th percentile of no change's own past
  // misses, for the 2027 average (dark) and the 2028 average (light), in percent from November 2026.
  function drawRanges(container, model) {
    const R0 = model.results;
    const tip = tooltip(container);
    const pctOf = (r, v) => (v / r.current.price - 1) * 100;
    mount(container, (w) => {
      const sm = narrow(w);
      const L = sm ? 96 : 140, Rp = sm ? 44 : 120, T = 24, rowH = sm ? 50 : 44, B = 34;
      const h = T + rowH * FC_ORDER.length + B;
      const svg = svgIn(container, w, h, 'Ranges for the 2027 and 2028 average price of six commodities, percent from November 2026');
      const g = el('g', {}, svg);
      const vals = FC_ORDER.flatMap((k) => { const c = R0[k].current; return [c.byHorizon.after.p10VsNowPct, c.byHorizon.after.p90VsNowPct, pctOf(R0[k], c.avg2026JanNov)]; });
      const lo = Math.floor(Math.min(...vals) / 20) * 20, hi = Math.ceil(Math.max(...vals) / 20) * 20;
      const x = linear(lo, hi, L, w - Rp);
      ticks(lo, hi, sm ? 4 : 7).forEach((v) => {
        el('line', { x1: x(v), x2: x(v), y1: T - 4, y2: h - B + 4, class: 'grid' }, g);
        text(g, x(v), h - B + 18, signed(v, 0, '%'), { 'text-anchor': 'middle', 'font-size': '11' });
      });
      el('line', { x1: x(0), x2: x(0), y1: T - 8, y2: h - B + 4, stroke: css('--o-ink'), 'stroke-width': 1.25 }, g);
      if (!sm) text(g, w, T - 8, 'Chance 2027 beats 2026', { 'text-anchor': 'end', 'font-size': '11', class: 'mid' });
      FC_ORDER.forEach((k, i) => {
        const r = R0[k], c = r.current, y = T + rowH * i + 12;
        const n = c.byHorizon.next, a = c.byHorizon.after;
        text(g, 0, y + 8, r.label, { class: 'strong' });
        el('rect', { x: x(a.p10VsNowPct), y: y + 10, width: x(a.p90VsNowPct) - x(a.p10VsNowPct), height: 7, rx: 3.5, fill: css('--viz-3'), 'fill-opacity': 0.35 }, g);
        el('rect', { x: x(n.p10VsNowPct), y: y, width: x(n.p90VsNowPct) - x(n.p10VsNowPct), height: 9, rx: 4.5, fill: css('--viz-3') }, g);
        const avg = pctOf(r, c.avg2026JanNov);
        el('path', { d: `M${x(avg)},${y - 5}l4,7l-4,7l-4,-7z`, fill: css('--o-ink'), class: 'dotring' }, g);
        const chance = pct(n.probAboveAvg2026, 0);
        if (sm) text(g, 0, y + 24, `${chance} above 2026`, { 'font-size': '11', class: 'mid' });
        else text(g, w, y + 8, chance, { 'text-anchor': 'end', class: 'strong' });
        const hit = el('rect', { x: L, y: y - 8, width: w - L - Rp, height: rowH - 8, class: 'hit' }, g);
        hit.addEventListener('pointermove', (e) => {
          const cb = container.getBoundingClientRect();
          tip.show(`<b>${r.label}</b>${row('November 2026', '$' + num(c.price, r.label.startsWith('Gas') ? 2 : 0))}${row('2027 average, 10th to 90th', `$${num(n.p10, 0)} to $${num(n.p90, 0)}`, css('--viz-3'))}${row('2028 average, 10th to 90th', `$${num(a.p10, 0)} to $${num(a.p90, 0)}`)}${row('Average, Jan to Nov 2026', '$' + num(c.avg2026JanNov, r.label.startsWith('Gas') ? 2 : 0), css('--o-ink'))}${row('Chance 2027 averages more', pct(n.probAboveAvg2026, 0))}`, e.clientX - cb.left, e.clientY - cb.top);
        });
        hit.addEventListener('pointerleave', () => tip.hide());
      });
    });
    const d = (r, v) => '$' + num(v, r.label.startsWith('Gas') ? 2 : 0);
    table(q('[data-table="ranges"]'), ['Commodity', 'November 2026', 'Average, Jan to Nov 2026', '2027 average, 10th to 90th', 'Chance 2027 averages more than Jan to Nov 2026', '2028 average, 10th to 90th', 'Band held, since 2000'],
      FC_ORDER.map((k) => { const r = R0[k], c = r.current, n = c.byHorizon.next, a = c.byHorizon.after; return [r.label, d(r, c.price), d(r, c.avg2026JanNov), `${d(r, n.p10)} to ${d(r, n.p90)}`, pct(n.probAboveAvg2026, 0), `${d(r, a.p10)} to ${d(r, a.p90)}`, pct(r.test.next.bandCheck.inside, 0)]; }),
      'The forecast is no change from November 2026. Bands and chances come from no change\'s own past misses since 1985 (coal since 1990). Band held is the share of months since 2000 in which a band built only from errors known at the time caught the outcome.');
  }

  const AI_FILE = 'outlook-2027/data/ai-cyber-2026-12-08.json';
  const bnLab = (m, d = 1) => '$' + num(m / 1000, d) + 'bn';
  const qName = (q) => `Q${Math.ceil(Number(q.slice(5, 7)) / 3)} ${q.slice(0, 4)}`;

  // Exhibit 22: stacked quarterly columns, one segment a company, in the fixed categorical order.
  function drawCapex(container, ai) {
    const f = ai.hyperscalerCapexFilings;
    const cos = [['MSFT', 'Microsoft', '--viz-1'], ['GOOGL', 'Alphabet', '--viz-2'], ['AMZN', 'Amazon', '--viz-3'], ['META', 'Meta', '--viz-4']];
    const qs = f.quarters.map((q, i) => { const v = cos.map(([k]) => f[k][i]); return { q, v, t: v.reduce((a, b) => a + b, 0) }; });
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const colors = cos.map((c) => css(c[2])), paper = css('--o-paper');
      const h = Math.round(Math.min(380, Math.max(270, w * 0.44)));
      const L = 52, R = sm ? 14 : 92, T = 30, B = 30;
      const svg = svgIn(container, w, h, 'Quarterly capital spending of Microsoft, Alphabet, Amazon and Meta, 2021 to 2026');
      const g = el('g', {}, svg);
      const top = Math.max(...qs.map((d) => d.t)) / 1000;
      const y = linear(0, Math.ceil(top / 50) * 50, h - B, T);
      yAxis(g, y, ticks(0, y.domain[1], 5), L, w - R, (v) => (v === 0 ? '0' : '$' + num(v, 0) + 'bn'));
      const step = (w - L - R) / qs.length, bw = Math.min(24, step - 3);
      const xc = (i) => L + i * step + step / 2;
      qs.forEach((d, i) => {
        const x0 = xc(i) - bw / 2;
        let acc = 0;
        d.v.forEach((v, k) => {
          const y0 = y(acc / 1000), y1 = y((acc + v) / 1000);
          // a 2px paper gap between segments, and the rounded data end on the top one
          const gap = y0 - y1 > 3 ? 1 : 0;
          if (k === d.v.length - 1) bar(g, x0, bw, y0 - gap, y1, { fill: colors[k] }, false);
          else el('rect', { x: x0, y: y1 + gap, width: bw, height: Math.max(0, y0 - y1 - 2 * gap), fill: colors[k], class: 'mark' }, g);
          acc += v;
        });
        if (d.q.endsWith('-03') && (!sm || Number(d.q.slice(0, 4)) % 2 === 1)) text(g, x0, h - B + 18, d.q.slice(0, 4), { class: '' });
      });
      // The latest quarter and the same quarter a year before carry their totals
      const n = qs.length, last = qs[n - 1], prev = qs[n - 5];
      text(g, sm ? xc(n - 1) + bw / 2 : xc(n - 1), y(last.t / 1000) - 8, bnLab(last.t), { 'text-anchor': sm ? 'end' : 'middle', class: 'strong halo' });
      text(g, xc(n - 5), y(prev.t / 1000) - 8, bnLab(prev.t), { 'text-anchor': 'middle', class: 'mid halo' });
      if (!sm) {
        // company names beside the last column, nudged apart so they never overlap
        let acc = 0;
        const ends = last.v.map((v, k) => { const yy = y((acc + v / 2) / 1000); acc += v; return { k, y: yy }; }).sort((a, b) => a.y - b.y);
        for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 16) ends[k].y = ends[k - 1].y + 16;
        ends.forEach((e) => text(g, xc(n - 1) + bw / 2 + 8, e.y + 4, cos[e.k][1], { class: 'mid' }));
      }
      const ring = el('rect', { y: T, height: h - T - B, width: step, class: 'cross-band', fill: css('--o-shade'), visibility: 'hidden' }, g);
      g.insertBefore(ring, g.firstChild);
      const hit = el('rect', { x: L, y: T, width: w - L - R, height: h - T - B, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * (w / b.width);
        const i = Math.max(0, Math.min(n - 1, Math.floor((px - L) / step)));
        const d = qs[i];
        ring.setAttribute('x', L + i * step); ring.setAttribute('visibility', 'visible');
        const cb = container.getBoundingClientRect();
        tip.show(`<b>${qName(d.q)}</b>${cos.map((c, k) => row(c[1], bnLab(d.v[k]), colors[k])).reverse().join('')}${row('Four together', bnLab(d.t))}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); ring.setAttribute('visibility', 'hidden'); });
    });
    table(q('[data-table="capex"]'), ['Quarter', ...cos.map((c) => c[1]), 'Four together'],
      qs.map((d) => [qName(d.q), ...d.v.map((v) => num(v, 0)), num(d.t, 0)]),
      'Millions of dollars, cash paid for property and equipment.');
  }

  // Exhibit 23: one horizontal bar a year. Years WSTS splits by product carry memory, logic and the rest.
  function drawChips(container, ai) {
    const s = ai.semiconductors, t = s.table;
    const rest = ['micro', 'analog', 'discretes', 'optoelectronics', 'sensors'];
    const rows = Object.entries(s.worldByYear).map(([yr, v]) => ({ yr, total: v }))
      .concat(t.years.map((yr, i) => ({ yr: String(yr), fc: t.status[i] === 'forecast', total: t.total[i], seg: [t.memory[i], t.logic[i], rest.reduce((a, k) => a + t[k][i], 0)] })));
    const segName = ['Memory', 'Logic', 'Everything else'];
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const colors = [css('--viz-3'), css('--viz-1'), css('--viz-4')], old = css('--o-rule-2');
      const lab = sm ? 98 : 124, R = sm ? 62 : 84, T = 26, rowH = sm ? 34 : 36, bh = 18;
      const h = T + rows.length * rowH + 6;
      const svg = svgIn(container, w, h, 'World semiconductor sales from 2021, with the WSTS forecast for 2026 and 2027 split into memory, logic and the rest');
      const g = el('g', {}, svg);
      const x = linear(0, Math.ceil(Math.max(...rows.map((r) => r.total)) / 500000) * 500000, lab, w - R);
      ticks(0, x.domain[1], sm ? 3 : 6).forEach((v) => {
        el('line', { x1: x(v), x2: x(v), y1: T - 6, y2: h - 4, class: v === 0 ? 'rng-zero' : 'rng-track' }, g);
        text(g, x(v), T - 12, v === 0 ? '0' : '$' + num(v / 1000, 0) + 'bn', { 'text-anchor': 'middle' });
      });
      rows.forEach((r, i) => {
        const yc = T + i * rowH + rowH / 2, by = yc - bh / 2;
        text(g, 0, yc + 4, r.yr, { class: r.seg ? 'strong' : 'mid' });
        if (r.fc) text(g, sm ? 36 : 42, yc + 4, 'forecast', { class: 'mid' });
        if (!r.seg) {
          bar(g, x(0), x(r.total), by, bh, { fill: old });
        } else {
          let acc = 0;
          r.seg.forEach((v, k) => {
            const a = x(acc), b = x(acc + v);
            if (k === r.seg.length - 1) bar(g, a + 1, b, by, bh, { fill: colors[k] });
            else el('rect', { x: a + (k ? 1 : 0), y: by, width: Math.max(0, b - a - (k ? 2 : 1)), height: bh, fill: colors[k], class: 'mark' }, g);
            acc += v;
          });
        }
        text(g, x(r.total) + 6, yc + 4, bnLab(r.total, r.seg ? 1 : 0), { class: r.seg ? 'strong' : 'mid' });
        const hit = el('rect', { x: 0, y: yc - rowH / 2, width: w, height: rowH, class: 'hit' }, g);
        const html = `<b>${r.yr}${r.fc ? ', forecast' : ''}</b>${r.seg ? r.seg.map((v, k) => row(segName[k], `${bnLab(v)} (${pct(v / r.total, 1)})`, colors[k])).join('') : ''}${row('World', bnLab(r.total, r.seg ? 1 : 0))}`;
        hit.addEventListener('pointermove', (e) => { const cb = container.getBoundingClientRect(); tip.show(html, e.clientX - cb.left, e.clientY - cb.top); });
        hit.addEventListener('pointerleave', tip.hide);
      });
    });
    const segRows = ['memory', 'logic', ...rest].map((k) => [k === 'optoelectronics' ? 'Optoelectronics' : k[0].toUpperCase() + k.slice(1), ...t[k].map((v) => num(v, 0))]);
    table(q('[data-table="chips"]'), ['Product', ...t.years.map((yr, i) => (t.status[i] === 'forecast' ? `${yr} forecast` : String(yr)))],
      segRows.concat([['World', ...t.total.map((v) => num(v, 0))]]),
      `Millions of dollars. Earlier world totals, billions: ${Object.entries(s.worldByYear).map(([yr, v]) => `${yr} ${num(v / 1000, 0)}`).join(', ')}.`);
  }

  // Exhibit 24: a step area, one step a quarter, so each count reads as a level for its quarter.
  function drawFlaws(container, ai) {
    const c = ai.cyber.cveRecords;
    const pts = Object.entries(c.quarters).flatMap(([yr, qs]) => qs.map((v, k) => ({ yr, k, v, name: `Q${k + 1} ${yr}` })));
    const tip = tooltip(container);
    mount(container, (w) => {
      const sm = narrow(w);
      const h = Math.round(Math.min(330, Math.max(230, w * 0.36)));
      const L = 52, R = sm ? 14 : 24, T = 24, B = 30;
      const svg = svgIn(container, w, h, 'CVE records published each quarter from 2019 to the third quarter of 2026');
      const g = el('g', {}, svg);
      const y = linear(0, Math.ceil(Math.max(...pts.map((p) => p.v)) / 10000) * 10000, h - B, T);
      yAxis(g, y, ticks(0, y.domain[1], 4), L, w - R, (v) => num(v, 0));
      const step = (w - L - R) / pts.length, x = (i) => L + i * step;
      let d = `M${x(0)},${y(0)}`;
      pts.forEach((p, i) => { d += `V${y(p.v).toFixed(1)}H${x(i + 1).toFixed(1)}`; });
      el('path', { d: d + `V${y(0)}Z`, fill: css('--o-band'), class: 'mark' }, g);
      el('path', { d: d.replace(/^M[^V]*V/, `M${x(0)},`), fill: 'none', stroke: css('--viz-3'), 'stroke-width': 2, class: 'line' }, g);
      pts.forEach((p, i) => { if (p.k === 0 && (!sm || Number(p.yr) % 2 === 1)) text(g, x(i), h - B + 18, p.yr); });
      const n = pts.length, last = pts[n - 1], prev = pts[n - 5];
      text(g, x(n) , y(last.v) - 8, num(last.v, 0), { 'text-anchor': 'end', class: 'strong halo' });
      text(g, x(n - 4.5), y(prev.v) - 8, num(prev.v, 0), { 'text-anchor': 'middle', class: 'mid halo' });
      const band = el('rect', { y: T, height: h - T - B, width: step, fill: css('--o-shade'), visibility: 'hidden' }, g);
      g.insertBefore(band, g.firstChild);
      const hit = el('rect', { x: L, y: T, width: w - L - R, height: h - T - B, class: 'hit' }, g);
      hit.addEventListener('pointermove', (e) => {
        const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * (w / b.width);
        const i = Math.max(0, Math.min(n - 1, Math.floor((px - L) / step)));
        band.setAttribute('x', x(i)); band.setAttribute('visibility', 'visible');
        const cb = container.getBoundingClientRect();
        const p = pts[i], yearAgo = pts[i - 4];
        tip.show(`<b>${p.name}</b>${row('CVE records published', num(p.v, 0), css('--viz-3'))}${yearAgo ? row('A year earlier', num(yearAgo.v, 0)) : ''}`, e.clientX - cb.left, e.clientY - cb.top);
      });
      hit.addEventListener('pointerleave', () => { tip.hide(); band.setAttribute('visibility', 'hidden'); });
    });
    table(q('[data-table="flaws"]'), ['Year', 'Q1', 'Q2', 'Q3', 'Q4', 'Full year'],
      Object.entries(c.quarters).map(([yr, qs]) => [yr, ...[0, 1, 2, 3].map((k) => (qs[k] === undefined ? '' : num(qs[k], 0))), qs.length === 4 ? num(qs.reduce((a, b) => a + b, 0), 0) : `${num(qs.reduce((a, b) => a + b, 0), 0)} to Q3`]),
      'CVE records published, as the CVE Program counted them on 8 December 2026.');
  }

  function loadAi() {
    fetch(AI_FILE, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('ai-cyber ' + r.status); return r.json(); }).then((ai) => {
      const at = (k) => q(`[data-exhibit="${k}"]`);
      [() => drawCapex(at('capex'), ai), () => drawChips(at('chips'), ai), () => drawFlaws(at('flaws'), ai)].forEach((s) => { try { s(); } catch (e) { console.error(e); } });
    }).catch((err) => {
      ['capex', 'chips', 'flaws'].forEach((k) => { const n = q(`[data-exhibit="${k}"] .loading`); if (n) n.textContent = 'The exhibit could not load. The data file is listed under Method and data.'; });
      console.error(err);
    });
  }

  function rail() {
    const links = [...document.querySelectorAll('.o-rail a[href^="#"]:not(.o-data-link)')];
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { links.forEach((a) => a.removeAttribute('aria-current')); const a = map.get(en.target.id); if (a) a.setAttribute('aria-current', 'true'); } });
    }, { rootMargin: '-30% 0px -60% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Load ---------- */
  async function load() {
    const out = {};
    const r = await fetch(BUNDLE, { cache: 'no-cache' }); if (!r.ok) throw new Error('models ' + r.status);
    const bundle = await r.json();
    FILES.forEach((f) => { if (!bundle.models[f]) throw new Error('missing model ' + f); out[f] = bundle.models[f].content; });
    return out;
  }
  function fail(err) {
    document.querySelectorAll('[data-exhibit] .loading').forEach((n) => { n.textContent = 'The exhibit could not load. The model file is under Method and data.'; });
    console.error(err);
  }
  function start() {
    rail();
    loadAi();
    load().then((m) => {
      const at = (k) => q(`[data-exhibit="${k}"]`);
      const steps = [
        () => drawBoard(at('board'), boardRows(m)),
        () => drawFigures(at('figures'), m),
        () => drawCape(at('cape'), m['cape-regression']),
        () => drawCapeEras(at('capeEras'), m['cape-regression']),
        () => drawBootstrap(at('bootstrap'), m['sp-bootstrap']),
        () => drawProbit(at('probit'), m['recession-probit']),
        () => drawGarch(at('garch'), m['garch-ranges']),
        () => {
          const s = m['var-transmission'].main.usEquityShock;
          drawIrf(at('irfIhsg'), s.ihsg, 'IHSG, cumulative %', '--viz-3');
          drawIrf(at('irfIdr'), s.usdidr, 'Rupiah per dollar, cumulative %', '--viz-1');
          const rowsT = s.ihsg.path.map((_, i) => [i === 0 ? 'Shock' : `${i}`, signed(-s.ihsg.path[i], 2, '%'), `${signed(-s.ihsg.pathHi[i], 2, '%')} to ${signed(-s.ihsg.pathLo[i], 2, '%')}`, signed(-s.usdidr.path[i], 2, '%'), `${signed(-s.usdidr.pathHi[i], 2, '%')} to ${signed(-s.usdidr.pathLo[i], 2, '%')}`]);
          table(q('[data-table="irf"]'), ['Month', 'IHSG', 'IHSG 90% range', 'Rupiah per dollar', 'Rupiah 90% range'], rowsT, `After a ${num(s.shockSize, 2)}% fall in the Nasdaq Composite.`);
        },
        () => drawVarOos(at('varOos'), m['var-transmission']),
        () => drawIhsgYears(at('ihsgYears'), m['idx-history']),
        () => drawGrowthMarket(at('growthMarket'), m['growth-market']),
        () => drawLargeCaps(at('largeCaps'), m['idx-history']),
        () => drawAssumptions(at('assumptions'), m['indonesia-policy']),
        () => drawPolicy(at('policy'), m['indonesia-policy']),
        () => drawSectorHeat(at('sectorHeat'), m['idx-history']),
        () => drawMomentum(at('momentum'), m['idx-history']),
        () => drawUsHeat(at('usHeat'), m['us-industries']),
        () => drawUsMomentum(at('usMomentum'), m['us-industries']),
        () => drawOilPath(at('oilPath'), m['oil-forecast-test']),
        () => drawOilRatio(at('oilRatio'), m['oil-forecast-test']),
        () => drawCommodities(at('commodities'), m.commodities),
        () => drawBalances(at('balances'), m.commodities),
        () => drawMethodTest(at('methodTest'), m['commodity-forecast']),
        () => drawRanges(at('ranges'), m['commodity-forecast']),
        () => drawReads(at('reads'), m.scenarios, m.stance),
        () => drawBadReach(at('badReach'), m.scenarios),
        () => drawBadCase(at('badCase'), m.scenarios),
        () => drawReplay(at('replay'), m.scenarios),
        () => drawCalls(at('calls'), m.scenarios, m.stance),
      ];
      steps.forEach((s) => { try { s(); } catch (e) { console.error(e); } });
    }).catch(fail);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
