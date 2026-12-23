/* The AI Race: every chart as a function of (data, width). The build script draws a 720 px
   version into the page, and page.js redraws at the reader's own width. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AIRaceCharts = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const f = (n) => Math.round(n * 10) / 10;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const minus = (n) => String(n).replace('-', '\u2212');
  const T = (x, y, s, o = {}) => `<text x="${f(x)}" y="${f(y)}"${o.a ? ` text-anchor="${o.a}"` : ''} class="${o.c || 'lab'}">${esc(s)}</text>`;
  const L = (x1, y1, x2, y2, c = 'grid') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" class="${c}"/>`;
  const tip = (s) => ` data-tip="${esc(s)}" tabindex="0" role="img" aria-label="${esc(s)}"`;
  const svg = (W, H, label, body) => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="${esc(label)}">${body}</svg>`;
  const path = (pts) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L');
  // a bar with a crayon hatch laid over the flat colour; square at the baseline, rounded at the data end
  const bar = (x, y, w, h, c, t, extra = '') => {
    const r = Math.min(4, h, w / 2);
    const d = `M${f(x)} ${f(y + h)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h)}Z`;
    return `<g class="mark"${t ? tip(t) : ''}><path d="${d}" class="fill ${c} ${extra}"/><path d="${d}" class="tooth"/></g>`;
  };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = (iso) => { const [y, m, d] = iso.split('-'); return `${d ? +d + ' ' : ''}${MON[m - 1]} ${y}`; };
  const m2 = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
  const time = (iso) => Date.parse((iso + '-15').slice(0, 10));

  const C = {};

  C.clocks = (D, W) => {
    const two = W >= 430, R = two ? Math.min(150, W / 4.9) : Math.min(118, W / 3), H = two ? R * 2 + 124 : (R * 2 + 124) * 2;
    const last = D.cash[D.cash.length - 1], use = D.btos[D.btos.length - 1].share, build = last.capexTotal / last.ocfTotal * 100;
    const dial = (cx, cy, pct, cls, big, l1, l2, t) => {
      let s = `<g class="mark"${tip(t)}><rect x="${f(cx - 11)}" y="${f(cy - R - 25)}" width="22" height="16" rx="3" class="knob"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R + 7)}" class="case"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" class="face"/>`;
      const at = (p, r) => { const a = p / 100 * 2 * Math.PI - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
      const wedge = (p0, p1, r, c) => { const a = at(p0, r), b = at(p1, r); return `<path d="M${f(cx)} ${f(cy)}L${f(a[0])} ${f(a[1])}A${f(r)} ${f(r)} 0 ${p1 - p0 > 50 ? 1 : 0} 1 ${f(b[0])} ${f(b[1])}Z" class="fill ${c}"/><path d="M${f(cx)} ${f(cy)}L${f(a[0])} ${f(a[1])}A${f(r)} ${f(r)} 0 ${p1 - p0 > 50 ? 1 : 0} 1 ${f(b[0])} ${f(b[1])}Z" class="tooth"/>`; };
      if (pct >= 100) { const o0 = at(0, R * 0.88), o1 = at(pct - 100, R * 0.88); s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.74)}" class="fill ${cls}"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.74)}" class="tooth"/><path d="M${f(o0[0])} ${f(o0[1])}A${f(R * 0.88)} ${f(R * 0.88)} 0 0 1 ${f(o1[0])} ${f(o1[1])}" class="lap" stroke-width="${f(R * 0.13)}"/>`; }
      else s += wedge(0, pct, R * 0.94, cls);
      for (let i = 0; i < 60; i++) { const a = at(i / 0.6, R), b = at(i / 0.6, R - (i % 15 === 0 ? 14 : i % 5 === 0 ? 9 : 5)); s += L(a[0], a[1], b[0], b[1], i % 15 === 0 ? 'tick strong' : 'tick'); }
      const h = at(pct, R * 0.9), b = at(pct + 50, R * 0.16);
      s += `<line x1="${f(b[0])}" y1="${f(b[1])}" x2="${f(h[0])}" y2="${f(h[1])}" class="hand" style="transform-origin:${f(cx)}px ${f(cy)}px"/><circle cx="${f(cx)}" cy="${f(cy)}" r="6" class="hub"/></g>`;
      return s + T(cx, cy + R + 60, big, { a: 'middle', c: 'big' }) + T(cx, cy + R + 82, l1, { a: 'middle', c: 'lab strong wide' });
    };
    const x1 = two ? W * 0.27 : W / 2, x2 = two ? W * 0.73 : W / 2, y1 = R + 30, y2 = two ? y1 : y1 + R * 2 + 124;
    return svg(W, Math.ceil(H), 'Two stopwatches. The use watch has run a quarter of a lap, the build watch more than one lap.',
      dial(x1, y1, use, 'c-use', `${use}%`, 'of US firms use AI', '', `Use clock: ${use}% of US firms used AI in the two weeks to 13 December 2026`) +
      dial(x2, y2, build, 'c-build', `${Math.round(build)}%`, 'of cash flow spent on capex', '', `Build clock: five hyperscalers spent $${last.capexTotal}bn on capex against $${last.ocfTotal}bn of operating cash flow in the third quarter of 2026`));
  };

  C.use = (D, W) => {
    const B = D.btos, H = 290, l = 40, r = 58, t = 16, b = 34, x = (i) => l + i / (B.length - 1) * (W - l - r), y = (v) => H - b - (v - 14) / 14 * (H - t - b);
    let s = ''; for (const v of [15, 20, 25]) s += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `${v}%`, { a: 'end' });
    s += `<path d="${path(B.map((p, i) => [x(i), y(p.share + 2 * p.se)]))}L${B.map((p, i) => `${f(x(i))} ${f(y(p.share - 2 * p.se))}`).reverse().join('L')}Z" class="band"/>`;
    s += `<path d="${path(B.map((p, i) => [x(i), y(p.share)]))}" class="line c-use"/>`;
    const k = B.findIndex((p) => p.cycle === '202622');
    s += L(x(k), t, x(k), H - b, 'rule') + T(x(k) - 6, H - b - 10, W < 480 ? 'survey changed' : 'new question added to the survey', { a: 'end', c: 'lab small' });
    B.forEach((p, i) => { s += `<circle cx="${f(x(i))}" cy="${f(y(p.share))}" r="${i === B.length - 1 ? 5 : 3}" class="dot c-use"/><rect x="${f(x(i) - 9)}" y="${t}" width="18" height="${H - t - b}" class="hit"${tip(`Two weeks to ${day(p.end)}: ${p.share}%, give or take ${f(2 * p.se)} points`)}/>`; });
    s += T(x(B.length - 1) + 9, y(B[B.length - 1].share) + 5, `${B[B.length - 1].share}%`, { c: 'lab strong' });
    for (const i of W < 480 ? [0, 14, 27] : [0, 7, 14, 21, 27]) s += T(x(i), H - 10, day(B[i].end).replace(/^\d+ /, ''), { a: i === 0 ? 'start' : i === 27 ? 'end' : 'middle' });
    return svg(W, H, 'Share of US firms using AI, Census survey, every two weeks from November 2025 to December 2026', s);
  };

  C.cash = (D, W) => {
    const Q = D.cash, H = 330, l = 46, r = W < 480 ? 12 : 128, t = 20, b = 36, x = (i) => l + i / (Q.length - 1) * (W - l - r), y = (v) => H - b - v / 250 * (H - t - b);
    let s = ''; for (const v of [0, 50, 100, 150, 200, 250]) s += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, v ? `$${v}bn` : '0', { a: 'end' });
    const A = Q.map((q, i) => [x(i), y(q.ocfTotal)]), K = Q.map((q, i) => [x(i), y(q.capexTotal)]), n = Q.length - 1;
    const g = (Q[n - 1].ocfTotal - Q[n - 1].capexTotal), u = g / (g + Q[n].capexTotal - Q[n].ocfTotal), cx = x(n - 1 + u), cy = y(Q[n - 1].ocfTotal + u * (Q[n].ocfTotal - Q[n - 1].ocfTotal));
    s += `<path d="M${f(cx)} ${f(cy)}L${f(K[n][0])} ${f(K[n][1])}L${f(A[n][0])} ${f(A[n][1])}Z" class="fill c-build soft"/>`;
    s += `<path d="${path(A)}" class="line c-use"/><path d="${path(K)}" class="line c-build"/>`;
    Q.forEach((q, i) => { s += `<circle cx="${f(A[i][0])}" cy="${f(A[i][1])}" r="4" class="dot c-use"/><circle cx="${f(K[i][0])}" cy="${f(K[i][1])}" r="4" class="dot c-build"/><rect x="${f(x(i) - 16)}" y="${t}" width="32" height="${H - t - b}" class="hit"${tip(`Quarter to ${day(q.end)}: capex $${q.capexTotal}bn, operating cash flow $${q.ocfTotal}bn`)}/>`; });
    if (W >= 480) s += T(x(n) + 11, K[n][1] + 2, `Capex $${Math.round(Q[n].capexTotal)}bn`, { c: 'lab strong' }) + T(x(n) + 11, A[n][1] + 12, `Cash flow $${Math.round(Q[n].ocfTotal)}bn`, { c: 'lab strong' });
    else s += T(x(n) - 14, K[n][1] - 2, `Capex $${Math.round(Q[n].capexTotal)}bn`, { a: 'end', c: 'lab strong' }) + T(x(3), A[3][1] - 13, 'Cash flow', { a: 'middle', c: 'lab strong' });
    Q.forEach((q, i) => { if (i % (W < 480 ? 5 : 2) === 0) s += T(x(i), H - 12, `Q${Math.ceil(+q.end.slice(5, 7) / 3)} ${W < 480 ? "'" + q.end.slice(2, 4) : q.end.slice(0, 4)}`, { a: i === 0 ? 'start' : i === n && W < 480 ? 'end' : 'middle' }); });
    return svg(W, H, 'Capital spending and operating cash flow of Amazon, Microsoft, Alphabet, Meta and Oracle by quarter', s);
  };

  const FOUR = [['Alphabet', 'k1'], ['Amazon', 'k2'], ['Meta', 'k3'], ['Microsoft', 'k4']];
  C.guided = (D, W) => {
    const G = D.guided, ys = ['2023', '2024', '2025', '2026 guidance'], H = 330, l = 46, r = 6, t = 26, b = 34, bw = Math.min(84, (W - l) / 4 * 0.62), y = (v) => H - b - v / 800 * (H - t - b);
    let s = ''; for (const v of [0, 200, 400, 600, 800]) s += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, v ? `$${v}bn` : '0', { a: 'end' });
    ys.forEach((k, i) => {
      const x = l + (W - l - r) / 4 * (i + 0.5) - bw / 2; let acc = 0;
      for (const [n, c] of FOUR) { const v = G[k][n], h = y(acc) - y(acc + v); s += `<g class="mark"${tip(`${n}, ${k}: $${v}bn`)}><rect x="${f(x)}" y="${f(y(acc + v) + 1)}" width="${f(bw)}" height="${f(Math.max(1, h - 2))}" class="fill ${c}"/><rect x="${f(x)}" y="${f(y(acc + v) + 1)}" width="${f(bw)}" height="${f(Math.max(1, h - 2))}" class="tooth"/></g>`; acc += v; }
      s += T(x + bw / 2, y(acc) - 8, `$${Math.round(G[k].total)}bn`, { a: 'middle', c: 'lab strong' }) + T(x + bw / 2, H - 12, k === '2026 guidance' ? (W < 480 ? '2026 guide' : '2026, guidance') : k, { a: 'middle' });
    });
    return svg(W, H, 'Capital spending by Amazon, Microsoft, Alphabet and Meta, 2023 to 2026 guidance', s);
  };

  C.timeline = (D, W, only) => {
    const order = ['OpenAI', 'Anthropic', 'Google', 'Meta', 'xAI', 'Nvidia', 'Amazon', 'Thinking Machines', 'Mistral', 'DeepSeek', 'Alibaba (Qwen)', 'Moonshot (Kimi)', 'Zhipu (Z.ai)', 'MiniMax', 'StepFun', 'Tencent', 'Xiaomi'];
    const small = W < 560, rh = small ? 25 : 27, l = small ? 92 : 142, r = 12, t = 30, H = t + rh * 17 + 38, a = Date.parse('2022-10-15'), z = Date.parse('2026-12-31'), x = (d) => l + (time(d) - a) / (z - a) * (W - l - r);
    let s = ''; for (const Y of [2023, 2024, 2025, 2026]) { const X = l + (Date.parse(`${Y}-01-01`) - a) / (z - a) * (W - l - r); s += L(X, t - 6, X, H - 32) + T(X + 4, t - 12, String(Y)); }
    order.forEach((d, i) => {
      const y = t + rh * (i + 0.5); s += (i === 8 || i === 9 ? L(0, y - rh / 2, W - r, y - rh / 2, 'rule') : '') + T(l - 10, y + 4, small ? d.replace(/ \(.*/, '').replace('Thinking Machines', 'Thinking M.') : d, { a: 'end' }) + L(l, y, W - r, y, 'lane');
      for (const q of D.releases.filter((e) => e.dev === d)) { const off = only && only !== 'all' && only !== q.weights; s += `<circle cx="${f(x(q.date))}" cy="${f(y)}" r="${small ? 4.2 : 5.5}" class="rel ${q.weights} ${q.region === 'US' ? 'c-us' : q.region === 'China' ? 'c-cn' : 'c-eu'}${off ? ' off' : ''}"${off ? '' : tip(`${q.model}, ${d}, ${day(q.date)}, ${q.weights} weights`)}/>`; }
    });
    const n = [['c-us', 'US'], ['c-cn', 'China'], ['c-eu', 'Europe']]; let X = l;
    n.forEach(([c, w]) => { s += `<circle cx="${X + 6}" cy="${H - 12}" r="5" class="rel closed ${c}"/>` + T(X + 16, H - 8, w); X += small ? (w === 'US' ? 46 : 62) : 80; });
    s += `<circle cx="${X + 6}" cy="${H - 12}" r="5" class="rel open c-key"/>` + T(X + 16, H - 8, small ? 'open' : 'hollow means open weights');
    return svg(W, H, 'Every flagship release by 17 developers from November 2022 to 22 December 2026', s);
  };

  C.arena = (D, W) => {
    const A = D.arena, rh = 25, l = W < 480 ? 142 : 176, r = 46, t = 12, H = t + rh * A.length + 30, x = (v) => l + (v - 1490) / 70 * (W - l - r);
    let s = ''; for (const v of [1500, 1520, 1540]) s += L(x(v), t, x(v), H - 28) + T(x(v), H - 10, v.toLocaleString('en-US'), { a: 'middle' });
    A.forEach((m, i) => { const y = t + rh * (i + 0.5); s += T(l - 10, y + 4, m[0], { a: 'end' }) + L(l, y, W - r, y, 'lane') + `<circle cx="${f(x(m[2]))}" cy="${f(y)}" r="6" class="dot ${m[3]}"${tip(`${m[0]}, ${m[1]}: ${m[2].toLocaleString('en-US')}`)}/>` + T(x(m[2]) + 11, y + 4, m[2].toLocaleString('en-US'), { c: i === 0 || i === 14 ? 'lab strong' : 'lab' }); });
    return svg(W, H, 'Top 15 models on the Arena text leaderboard, 20 December 2026', s);
  };

  C.gap = (D, W) => {
    const G = D.openGap, H = 240, l = 42, r = 40, t = 22, b = 34, a = Date.parse('2023-04-01'), z = Date.parse('2026-05-01'), x = (d) => l + (time(d) - a) / (z - a) * (W - l - r), y = (v) => H - b - v / 16 * (H - t - b);
    let s = ''; for (const v of [0, 5, 10, 15]) s += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `${v}%`, { a: 'end' });
    s += `<path d="${path(G.map((g) => [x(g[0]), y(g[1])]))}" class="line c-us"/>`;
    G.forEach((g, i) => { s += `<circle cx="${f(x(g[0]))}" cy="${f(y(g[1]))}" r="5" class="dot c-us"${tip(`${day(g[0])}: best closed model ahead of best open model by ${g[1]}%`)}/>` + T(x(g[0]) + (i === 0 ? 10 : 0), y(g[1]) - (i === 0 ? -4 : 13), `${g[1]}%`, { a: i === 0 ? 'start' : 'middle', c: 'lab strong' }); });
    for (const Y of [2024, 2025, 2026]) { const X = x(`${Y}-01-01`); s += T(X, H - 10, String(Y), { a: 'middle' }); }
    return svg(W, H, 'Arena score gap between the best closed and the best open model, May 2023 to March 2026', s);
  };

  C.split = (D, W) => {
    const ys = ['2023', '2024', '2025', '2026'], l = 58, r = 8, rh = 30, H = 34 + rh * 8 + 44, mid = 8; let s = '', y = 22;
    for (const [R, c] of [['US', 'c-us'], ['China', 'c-cn']]) {
      s += T(0, y, R === 'US' ? 'United States' : 'China', { c: 'lab strong' }); y += 8;
      for (const Y of ys) {
        const o = D.split[Y][`${R} open`] || 0, k = D.split[Y][`${R} closed`] || 0, u = (W - l - r - mid) / 38;
        s += T(l - 10, y + 16, Y, { a: 'end' });
        for (let i = 0; i < k + o; i++) s += `<rect x="${f(l + i * u + 1)}" y="${y + 3}" width="${f(u - 2)}" height="18" rx="2" class="unit ${i < k ? 'closed' : 'open'} ${c}"/>`;
        s += `<rect x="${l}" y="${y}" width="${f(Math.max(24, (k + o) * u))}" height="24" class="hit"${tip(`${R} ${Y}: ${k} closed, ${o} open`)}/>`; y += rh;
      }
      y += 26;
    }
    return svg(W, y - 10, 'Flagship releases by country and weight policy, one box per release', s);
  };

  C.labq = (D, W) => {
    const Q = D.anthropicQ, H = 300, l = 42, r = 4, t = 24, b = 34, g = (W - l - r) / Q.length, bw = Math.min(30, g * 0.38), y = (v) => H - b - v / 18 * (H - t - b); let s = '';
    for (const v of [0, 5, 10, 15]) s += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, v ? `$${v}bn` : '0', { a: 'end' });
    Q.forEach((q, i) => { const x = l + g * (i + 0.5); s += bar(x - bw - 1, y(q[1]), bw, H - b - y(q[1]), 'k1', `${q[0]}: revenue $${q[1]}bn`) + bar(x + 1, y(q[2]), bw, H - b - y(q[2]), 'k2', `${q[0]}: compute and infrastructure $${q[2]}bn, ${Math.round(q[2] / q[1] * 100)}% of revenue`) + T(x, y(Math.max(q[1], q[2])) - 8, `${Math.round(q[2] / q[1] * 100)}%`, { a: 'middle', c: 'lab strong' }) + T(x, H - 12, W < 480 ? (i % 2 ? '' : q[0].replace(' 20', " '")) : q[0], { a: 'middle' }); });
    return svg(W, H, 'Anthropic revenue and compute cost by quarter', s);
  };

  C.price = (D, W) => {
    const P = D.prices, rh = 32, l = W < 480 ? 130 : 168, r = 96, t = 8, H = t + rh * P.length + 32, lo = Math.log(0.1), hi = Math.log(50), x = (v) => l + (Math.log(v) - lo) / (hi - lo) * (W - l - r); let s = '';
    for (const v of W < 480 ? [0.1, 1, 10] : [0.1, 0.5, 1, 5, 10, 50]) s += L(x(v), t, x(v), H - 28) + T(x(v), H - 10, `$${v}`, { a: 'middle' });
    P.forEach((p, i) => { const y = t + rh * (i + 0.5); s += T(l - 12, y + 4, p[0], { a: 'end' }) + `<line x1="${f(x(p[2]))}" y1="${f(y)}" x2="${f(x(p[3]))}" y2="${f(y)}" class="span ${p[4]}"/><circle cx="${f(x(p[2]))}" cy="${f(y)}" r="5.5" class="rel open ${p[4]}"/><circle cx="${f(x(p[3]))}" cy="${f(y)}" r="5.5" class="rel closed ${p[4]}"/><rect x="${l}" y="${f(y - rh / 2)}" width="${f(W - l)}" height="${rh}" class="hit"${tip(`${p[0]} (${p[1]}): $${p[2]} in, $${p[3]} out per million tokens`)}/>` + T(x(p[3]) + 11, y + 4, `$${m2(p[2])} to $${m2(p[3])}`, {}); });
    return svg(W, H, 'List prices per million tokens, input to output, on a log scale', s);
  };

  C.share = (D, W) => {
    const S = D.spend, H = 270, l = 40, r = 4, t = 26, b = 40, g = (W - l - r) / 3, bw = Math.min(64, g * 0.36), y = (v) => H - b - v / 65 * (H - t - b); let s = '';
    for (const v of [0, 20, 40, 60]) s += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, `${v}%`, { a: 'end' });
    S.forEach((q, i) => { const x = l + g * (i + 0.5); s += bar(x - bw - 1, y(q[1]), bw, H - b - y(q[1]), 'k1', `${q[0]}, Menlo estimate: ${q[1]}%`) + T(x - bw / 2 - 1, y(q[1]) - 8, `${q[1]}%`, { a: 'middle', c: 'lab strong' }); if (q[2] != null) s += bar(x + 1, y(q[2]), bw, H - b - y(q[2]), 'k3', `${q[0]}, Ramp card and invoice data: ${q[2]}%`) + T(x + bw / 2 + 1, y(q[2]) - 8, `${q[2]}%`, { a: 'middle', c: 'lab strong' }); else s += T(x + bw / 2 + 4, H - b - 8, 'not read', { a: 'middle', c: 'lab small' }); s += T(x, H - 16, q[0], { a: 'middle' }); });
    return svg(W, H, 'Share of business spending on AI models, two sources', s);
  };

  C.market = (D, W) => {
    const M = D.market.slice().sort((a, b) => a.off - b.off), rh = 30, l = 86, r = W < 480 ? 52 : 96, t = 24, H = t + rh * M.length + 8, x = (v) => W - r + v / 60 * (W - l - r); let s = T(W - r, 14, '52-week high', { a: 'end', c: 'lab small' }) + T(W, 14, 'price to sales', { a: 'end', c: 'lab small' }) + L(W - r, t, W - r, H - 4, 'rule');
    if (W < 480) s = T(W - r, 14, '52-week high', { a: 'end', c: 'lab small' }) + T(W, 14, 'P/S', { a: 'end', c: 'lab small' }) + L(W - r, t, W - r, H - 4, 'rule');
    M.forEach((m, i) => { const y = t + rh * (i + 0.5), h = 16, X = x(m.off); s += T(0, y + 4, m.name) + `<g class="mark"${tip(`${m.name}: closed at $${m.close} on 22 December 2026, ${minus(m.off)}% from its 52-week high, ${m.ps} times sales`)}><rect x="${f(X)}" y="${f(y - h / 2)}" width="${f(W - r - X)}" height="${h}" class="fill ${m.kind === 'chip' ? 'k2' : 'k1'}"/><rect x="${f(X)}" y="${f(y - h / 2)}" width="${f(W - r - X)}" height="${h}" class="tooth"/></g>` + T(X - 7, y + 4, `${minus(m.off)}%`, { a: 'end', c: 'lab strong' }) + T(W, y + 4, `${m.ps.toFixed(1)}x`, { a: 'end' }); });
    return svg(W, H, 'Distance from the 52-week high and price to sales on 22 December 2026', s);
  };

  C.scen = (D, W) => {
    const B = [['2023', 150, 'k1'], ['2024', 245, 'k1'], ['2025', 410, 'k1'], ['2026', 730, 'k1 soft'], ['Bear', 657, 'c-build tint1'], ['Base', 876, 'c-build tint2'], ['Bull', 1022, 'c-build']], H = 290, l = 50, r = 4, t = 26, b = 34, g = (W - l - r) / 7, bw = Math.min(56, g * 0.66), y = (v) => H - b - v / 1100 * (H - t - b); let s = '';
    for (const v of [0, 250, 500, 750, 1000]) s += L(l, y(v), W - r, y(v)) + T(l - 8, y(v) + 4, v ? `$${v.toLocaleString('en-US')}bn` : '0', { a: 'end', c: W < 480 ? 'lab small' : 'lab' });
    s += L(l + g * 4, t - 10, l + g * 4, H - b, 'rule') + T(l + g * 4 + 6, t - 8, '2027, our cases', { c: 'lab small' });
    B.forEach((q, i) => { const x = l + g * (i + 0.5); s += bar(x - bw / 2, y(q[1]), bw, H - b - y(q[1]), q[2], `${q[0]}: $${q[1].toLocaleString('en-US')}bn`) + T(x, y(q[1]) - 8, q[1].toLocaleString('en-US'), { a: 'middle', c: 'lab strong' }) + T(x, H - 12, q[0], { a: 'middle' }); });
    return svg(W, H, 'Big Four capital spending, actual, guided and our three cases for 2027', s);
  };
  // money in on the left, money promised on the right, line width in dollars
  C.flows = (D, W) => {
    const F = D.flows, small = W < 520, t = 40, H = small ? 520 : 470, nw = small ? 10 : 14, gap = small ? 16 : 18, k = (H - t - 10 - gap * 4) / F.out.reduce((a, b) => a + b[2], 0), pad = small ? 0 : 118, xs = [pad, W / 2 - nw / 2, W - pad - nw];
    const total = (rows, i) => { const m = new Map(); rows.forEach((r) => m.set(r[i], (m.get(r[i]) || 0) + r[2])); return m; };
    const place = (m, g) => { const o = {}; const sum = [...m.values()].reduce((a, b) => a + b, 0) * k + g * (m.size - 1); let y = t + (H - t - 10 - sum) / 2; for (const [n, v] of m) { o[n] = { y, h: v * k, a: y, b: y, v }; y += v * k + g; } return o; };
    const L0 = place(total(F.in, 0), small ? 54 : 48), M = place(total(F.out, 0), small ? 60 : 44), R0 = place(total(F.out, 1), gap), hue = { OpenAI: 'k4', Anthropic: 'k2' };
    for (const n in M) { const s = F.in.filter((r) => r[1] === n).reduce((a, r) => a + r[2], 0) * k; M[n].a = M[n].y + (M[n].h - s) / 2; }
    let s = T(xs[0], 14, 'Money in', { c: 'lab strong' }) + T(W / 2, 14, 'Labs', { a: 'middle', c: 'lab strong' }) + T(W, 14, small ? 'Promised' : 'Spending promised', { a: 'end', c: 'lab strong' });
    const band = (x0, y0, x1, y1, h, c, tp) => { const m = (x0 + x1) / 2, h1 = Math.max(1.5, h); return `<path d="M${f(x0)} ${f(y0)}C${f(m)} ${f(y0)} ${f(m)} ${f(y1)} ${f(x1)} ${f(y1)}V${f(y1 + h1)}C${f(m)} ${f(y1 + h1)} ${f(m)} ${f(y0 + h1)} ${f(x0)} ${f(y0 + h1)}Z" class="flow ${c}"${tip(tp)}/>`; };
    for (const [a, b, v] of F.in) { s += band(xs[0] + nw, L0[a].b, xs[1], M[b].a, v * k, hue[b], `${a} into ${b}: $${v}bn of shares`); L0[a].b += v * k; M[b].a += v * k; }
    for (const [a, b, v] of F.out) { s += band(xs[1] + nw, M[a].b, xs[2], R0[b].b, v * k, hue[a], `${a} to ${b}: about $${v}bn promised`); M[a].b += v * k; R0[b].b += v * k; }
    const node = (n, o, x, side) => { const mid = o.y + o.h / 2, name = small ? n.replace('Seven suppliers', '7 suppliers') : n; let q = `<rect x="${f(x)}" y="${f(o.y)}" width="${nw}" height="${f(Math.max(2, o.h))}" class="node"/>`;
      if (side === 'm') q += T(x + nw / 2, o.y - 9, name, { a: 'middle', c: 'lab strong' });
      else if (small) q += T(side === 'l' ? x : x + nw, o.y - 5, `${name} $${Math.round(o.v)}bn`, { a: side === 'l' ? 'start' : 'end', c: 'lab small strong' });
      else q += T(side === 'l' ? x - 9 : x + nw + 9, mid - 1, name, { a: side === 'l' ? 'end' : 'start', c: 'lab strong' }) + T(side === 'l' ? x - 9 : x + nw + 9, mid + 15, `$${Math.round(o.v)}bn`, { a: side === 'l' ? 'end' : 'start' }); return q; };
    for (const n in L0) s += node(n, L0[n], xs[0], 'l'); for (const n in M) s += node(n, M[n], xs[1], 'm'); for (const n in R0) s += node(n, R0[n], xs[2], 'r');
    return svg(W, H, 'Money invested in OpenAI and Anthropic, and spending the two have promised', s);
  };
  C.day = day; C.minus = minus; C.esc = esc;
  return C;
});
