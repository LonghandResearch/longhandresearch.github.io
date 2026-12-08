/* Longhand Outlook 2027: the crayon maps, Indonesia in section 06 and the United States in section 08.
   Each [data-crayon-map] names its data file (Natural Earth outlines and sourced sites) and is drawn as a
   crayon drawing: SVG noise filters give the wax grain and the wobble of a hand line. Locations only. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const COLOURS = { nickel: '#2f8f7f', coal: 'var(--o-ink)', palm: '#e07a2c', coppergold: '#c99a16', gas: '#3b74c2', dc: '#3b74c2', chip: '#e07a2c' };
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  function defs(svg, id) {
    const d = el('defs', {}, svg);
    // filter regions in drawing units, so a perfectly straight line (a box of zero height) still draws
    const [, , vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number);
    const region = { filterUnits: 'userSpaceOnUse', x: -40, y: -40, width: vw + 80, height: vh + 80 };
    // Wax grain: high frequency noise turned into an alpha mask, then a slow wobble
    const grain = el('filter', { id: `${id}-grain`, ...region }, d);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.62', numOctaves: '2', seed: '4', result: 'n' }, grain);
    el('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.2 0 0 0 2.25', result: 'mask' }, grain);
    el('feComposite', { in: 'SourceGraphic', in2: 'mask', operator: 'in', result: 'g' }, grain);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035', numOctaves: '2', seed: '9', result: 'w' }, grain);
    el('feDisplacementMap', { in: 'g', in2: 'w', scale: '7', xChannelSelector: 'R', yChannelSelector: 'G' }, grain);
    // Hand line: wobble plus a lighter grain so the stroke breaks up like crayon on paper
    const line = el('filter', { id: `${id}-line`, ...region }, d);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.045', numOctaves: '2', seed: '2', result: 'w' }, line);
    el('feDisplacementMap', { in: 'SourceGraphic', in2: 'w', scale: '5', xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' }, line);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.9', numOctaves: '1', seed: '6', result: 'n' }, line);
    el('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 1.9', result: 'mask' }, line);
    el('feComposite', { in: 'd', in2: 'mask', operator: 'in' }, line);
    // Hatching for land, at a slant like quick crayon strokes
    const hatch = (hid, colour, gap, width, angle) => {
      const p = el('pattern', { id: `${id}-${hid}`, patternUnits: 'userSpaceOnUse', width: gap, height: gap, patternTransform: `rotate(${angle})` }, d);
      el('line', { x1: 0, y1: gap / 2, x2: gap, y2: gap / 2, stroke: colour, 'stroke-width': width, 'stroke-linecap': 'round' }, p);
    };
    hatch('land', 'var(--o-crayon-land)', 7, 3.6, -38);
    hatch('land2', 'var(--o-crayon-land)', 11, 2, 52);
    hatch('near', 'var(--o-crayon-near)', 8, 2.4, -38);
    hatch('sea', 'var(--o-crayon-sea)', 7, 3, -38);
    for (const [k, c] of Object.entries(COLOURS)) hatch(`c-${k}`, c, 9, 4, -30);
  }

  // 'Palm oil' becomes 'palm oil', but 'AI data center' and the LNG in 'Gas (LNG)' keep their capitals
  const lowerFirst = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

  function draw(container, m) {
    const w = container.clientWidth;
    const small = w < 640;
    container.innerHTML = '';
    const id = 'cm' + Math.random().toString(36).slice(2, 7);
    const svg = el('svg', { viewBox: `0 0 ${m.width} ${m.height}`, role: 'img', 'aria-label': m.label }, container);
    defs(svg, id);
    // sea: a soft blue crayon halo along every coast
    el('path', { d: m.land.main + m.land.neighbours, fill: 'none', stroke: 'var(--o-crayon-sea)', 'stroke-width': 26, 'stroke-linejoin': 'round', filter: `url(#${id}-grain)`, opacity: 0.8 }, svg);
    // neighbours: pale, so the country reads first
    el('path', { d: m.land.neighbours, fill: `url(#${id}-near)`, filter: `url(#${id}-grain)`, opacity: 0.55 }, svg);
    el('path', { d: m.land.neighbours, fill: 'none', stroke: 'var(--o-ink-3)', 'stroke-width': 1.6, filter: `url(#${id}-line)`, opacity: 0.6 }, svg);
    // the country itself: two layers of hatching and a double hand line
    el('path', { d: m.land.main, fill: `url(#${id}-land)`, filter: `url(#${id}-grain)` }, svg);
    el('path', { d: m.land.main, fill: `url(#${id}-land2)`, filter: `url(#${id}-grain)`, opacity: 0.5 }, svg);
    // state lines (United States map only): a light dashed crayon line, kept inside the country outline
    if (m.land.states) {
      const clip = el('clipPath', { id: `${id}-clip` }, svg.querySelector('defs'));
      el('path', { d: m.land.main }, clip);
      el('path', { d: m.land.states, fill: 'none', stroke: 'var(--o-ink-3)', 'stroke-width': 1.6, 'stroke-dasharray': '10 6', 'stroke-linecap': 'round', 'clip-path': `url(#${id}-clip)`, filter: `url(#${id}-line)`, opacity: 0.8 }, svg);
    }
    el('path', { d: m.land.main, fill: 'none', stroke: 'var(--o-ink)', 'stroke-width': 2.4, 'stroke-linejoin': 'round', filter: `url(#${id}-line)` }, svg);
    el('path', { d: m.land.main, fill: 'none', stroke: 'var(--o-ink)', 'stroke-width': 1.1, transform: 'translate(1.6 1.1)', filter: `url(#${id}-line)`, opacity: 0.45 }, svg);
    // lakes go over every land layer: paper first to clear the hatching, then blue strokes and a hand drawn shore
    if (m.land.lakes) {
      el('path', { d: m.land.lakes, fill: 'var(--o-paper)', 'fill-rule': 'evenodd' }, svg);
      el('path', { d: m.land.lakes, fill: `url(#${id}-sea)`, 'fill-rule': 'evenodd', filter: `url(#${id}-grain)` }, svg);
      el('path', { d: m.land.lakes, fill: 'none', stroke: 'var(--o-ink-3)', 'stroke-width': 1.4, 'stroke-linejoin': 'round', filter: `url(#${id}-line)`, opacity: 0.8 }, svg);
    }

    const lab = (x, y, t, anchor, size, cls) => {
      // inline style, because the page's .o-chart text rule would beat a font-size attribute
    const n = el('text', { x, y, 'text-anchor': anchor || 'start', style: `font-size:${size}px`, class: cls || 'cm-label' }, svg);
      n.textContent = t;
      return n;
    };
    // provinces first, so points sit on top
    const numbered = [];
    m.sites.forEach((s) => {
      if (s.kind !== 'province') return;
      const [x, y] = s.xy;
      el('ellipse', { cx: x, cy: y, rx: 74, ry: 46, fill: `url(#${id}-c-${s.commodity})`, filter: `url(#${id}-grain)`, opacity: 0.75 }, svg);
      el('ellipse', { cx: x, cy: y, rx: 78, ry: 50, fill: 'none', stroke: COLOURS[s.commodity], 'stroke-width': 3, 'stroke-dasharray': '18 7 30 6', filter: `url(#${id}-line)` }, svg);
      numbered.push(s);
    });
    m.sites.forEach((s) => {
      if (s.kind !== 'point') return;
      const [x, y] = s.xy;
      el('circle', { cx: x, cy: y, r: small ? 22 : 13, fill: COLOURS[s.commodity], filter: `url(#${id}-grain)` }, svg);
      el('circle', { cx: x, cy: y, r: small ? 24 : 15, fill: 'none', stroke: 'var(--o-ink)', 'stroke-width': 2.2, filter: `url(#${id}-line)` }, svg);
      numbered.push(s);
    });
    numbered.forEach((s, i) => {
      const [x, y] = s.xy;
      const g = el('g', {}, svg);
      el('title', {}, g).textContent = `${s.name}: ${m.commodities[s.commodity]}`;
      if (small) {
        lab(x, y + 13, String(i + 1), 'middle', 40, 'cm-num');
      } else {
        lab(x + (s.lx || 0), y + (s.ly || 0), s.name, s.anchor || 'start', 34);
      }
    });
    // a hand drawn north arrow
    const [nx, ny] = m.north || [m.width - 60, 70];
    el('path', { d: `M${nx},${ny + 40}L${nx},${ny - 30}M${nx - 12},${ny - 14}L${nx},${ny - 32}L${nx + 12},${ny - 14}`, fill: 'none', stroke: 'var(--o-ink)', 'stroke-width': 3, 'stroke-linecap': 'round', filter: `url(#${id}-line)` }, svg);
    lab(nx, ny + 76, 'N', 'middle', 34);

    const list = container.parentElement.querySelector('.cm-list');
    if (list) {
      list.innerHTML = '';
      list.hidden = !small;
      numbered.forEach((s) => {
        const li = document.createElement('li');
        li.innerHTML = `<i style="background:${COLOURS[s.commodity]}"></i>${s.name}, ${lowerFirst(m.commodities[s.commodity])}`;
        list.appendChild(li);
      });
    }
  }


  // The road through 2027 in section 01. Months run left to right on a hand drawn road. Each stop is
  // a flag (a date), a stroke beside the road (a span) or small diamonds (each quarter). Positions only.
  function drawRoad(container, r) {
    const small = container.clientWidth < 640;
    container.innerHTML = '';
    const id = 'cr' + Math.random().toString(36).slice(2, 7);
    const svg = el('svg', { viewBox: `0 0 ${r.width} ${r.height}`, role: 'img', 'aria-label': r.label }, container);
    defs(svg, id);
    const X0 = 120, X1 = 1180, Y = 272;
    const mx = (m) => X0 + (m / 12) * (X1 - X0);
    const lab = (x, y, t, anchor, size, cls) => {
      const n = el('text', { x, y, 'text-anchor': anchor || 'start', style: `font-size:${size}px`, class: cls || 'cm-label' }, svg);
      n.textContent = t;
      return n;
    };
    // the road: a wide pale crayon band, a hand line on each edge and a dashed centre line
    let d = `M${X0 - 30},${Y}`;
    for (let x = X0 - 30; x <= X1 + 40; x += 40) d += `L${x},${Y + Math.sin(x / 90) * 6}`;
    el('path', { d, fill: 'none', stroke: 'var(--o-crayon-near)', 'stroke-width': 54, 'stroke-linecap': 'round', filter: `url(#${id}-grain)` }, svg);
    el('path', { d, fill: 'none', stroke: 'var(--o-ink)', 'stroke-width': 2, transform: 'translate(0 -27)', filter: `url(#${id}-line)`, opacity: 0.7 }, svg);
    el('path', { d, fill: 'none', stroke: 'var(--o-ink)', 'stroke-width': 2, transform: 'translate(0 27)', filter: `url(#${id}-line)`, opacity: 0.7 }, svg);
    'JFMAMJJASOND'.split('').forEach((c, i) => lab(mx(i + 0.5), Y + 10, c, 'middle', 28, 'cm-month'));
    for (let i = 1; i < 12; i++) el('line', { x1: mx(i), x2: mx(i), y1: Y - 14, y2: Y - 4, stroke: 'var(--o-ink)', 'stroke-width': 2, filter: `url(#${id}-line)`, opacity: 0.6 }, svg);
    lab(X1 + 44, Y + 10, '2028', 'start', 24, 'cm-month');
    lab(X0 - 44, Y + 10, '2027', 'end', 24, 'cm-month');

    r.stops.forEach((s, i) => {
      const col = r.lanes[s.lane];
      const up = s.side === 'above';
      const edge = up ? Y - 34 : Y + 34;
      const dash = { stroke: 'var(--o-ink)', 'stroke-width': 1.6, 'stroke-dasharray': '6 5', filter: `url(#${id}-line)` };
      let lx, anchor = s.anchor;
      if (s.from != null) {
        // a span: a thick crayon stroke beside the road, a leader to the label above or below it
        const yy = up ? Y - 46 : Y + 48;
        el('path', { d: `M${mx(s.from) + 10},${yy}L${mx(s.to) - 10},${yy}`, stroke: col, 'stroke-width': 11, 'stroke-linecap': 'round', fill: 'none', filter: `url(#${id}-line)` }, svg);
        lx = (mx(s.from) + mx(s.to)) / 2;
        anchor = 'middle';
        el('line', { x1: lx, x2: lx, y1: yy + (up ? -10 : 10), y2: up ? s.y + 66 : s.y - 34, ...dash }, svg);
      } else if (s.quarters) {
        s.quarters.forEach((q) => {
          const x = mx(q);
          el('path', { d: `M${x},${edge - 12}l10,12l-10,12l-10,-12z`, fill: col, filter: `url(#${id}-grain)` }, svg);
          el('path', { d: `M${x},${edge - 12}l10,12l-10,12l-10,-12z`, fill: 'none', stroke: 'var(--o-ink)', 'stroke-width': 1.8, filter: `url(#${id}-line)` }, svg);
        });
        lx = s.x;
        el('line', { x1: mx(s.quarters[2]), x2: lx, y1: edge + 14, y2: s.y - 34, ...dash }, svg);
      } else {
        // a flag on a pole planted at the road's edge, the label beside the flag
        const px = mx(s.at), fy = s.y - 26;
        el('line', { x1: px, x2: px, y1: edge, y2: up ? fy : fy + 22, stroke: 'var(--o-ink)', 'stroke-width': 3, 'stroke-linecap': 'round', filter: `url(#${id}-line)` }, svg);
        el('path', { d: `M${px},${fy}l40,11l-40,11z`, fill: col, filter: `url(#${id}-grain)` }, svg);
        el('path', { d: `M${px},${fy}l40,11l-40,11z`, fill: 'none', stroke: 'var(--o-ink)', 'stroke-width': 1.8, filter: `url(#${id}-line)` }, svg);
        lx = anchor === 'end' ? px - 14 : px + 54;
      }
      const g = el('g', {}, svg);
      el('title', {}, g).textContent = s.list;
      if (small) {
        const nx = anchor === 'end' ? lx - 30 : anchor === 'start' ? lx + 30 : lx;
        el('circle', { cx: nx, cy: s.y - 12, r: 42, fill: col, filter: `url(#${id}-grain)` }, svg);
        lab(nx, s.y + 8, String(i + 1), 'middle', 60, 'cm-num');
      } else {
        lab(lx, s.y, s.title, anchor, 32);
        s.lines.forEach((t, j) => lab(lx, s.y + 32 + j * 28, t, anchor, 26, 'cm-label cm-small'));
      }
    });

    const list = container.parentElement.querySelector('.cm-list');
    if (list) {
      list.innerHTML = '';
      list.hidden = !small;
      r.stops.forEach((s) => {
        const li = document.createElement('li');
        li.innerHTML = `<i style="background:${r.lanes[s.lane]}"></i>${s.list}`;
        list.appendChild(li);
      });
    }
  }

  // Out of every 100 (section 08). Each panel is a ten by ten grid of crayon dots. Solid dots are the earlier
  // reading, hatched dots what was added since, open circles the rest. Counts are the survey shares rounded.
  function drawTally(container, t) {
    const small = container.clientWidth < 640;
    container.innerHTML = '';
    const id = 'ct' + Math.random().toString(36).slice(2, 7);
    const panels = t.tally;
    const PW = 600, PH = 720;
    const W = small ? PW : PW * panels.length, H = small ? PH * panels.length : PH;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': t.label }, container);
    defs(svg, id);
    const d = svg.querySelector('defs');
    const lab = (x, y, txt, anchor, size, cls) => {
      const n = el('text', { x, y, 'text-anchor': anchor || 'start', style: `font-size:${size}px`, class: cls || 'cm-label' }, svg);
      n.textContent = txt;
      return n;
    };
    panels.forEach((p, k) => {
      const ox = small ? 0 : k * PW, oy = small ? k * PH : 0;
      const pat = el('pattern', { id: `${id}-h${k}`, patternUnits: 'userSpaceOnUse', width: 7, height: 7, patternTransform: 'rotate(-35)' }, d);
      el('line', { x1: 0, y1: 3.5, x2: 7, y2: 3.5, stroke: p.colour, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, pat);
      const now = Math.round(p.now), then = p.then == null ? 0 : Math.round(p.then);
      lab(ox + 100, oy + 70, `${now} in 100`, 'start', 58);
      p.title.forEach((line, i) => lab(ox + 100, oy + 112 + i * 34, line, 'start', 30, 'cm-label cm-small'));
      const gx = ox + 100, gy = oy + 112 + p.title.length * 34 + 10, S = 40;
      for (let i = 0; i < 100; i++) {
        const cx = gx + (i % 10) * S + S / 2, cy = gy + Math.floor(i / 10) * S + S / 2;
        if (i < then) el('circle', { cx, cy, r: 15, fill: p.colour, filter: `url(#${id}-grain)` }, svg);
        else if (i < now) el('circle', { cx, cy, r: 15, fill: `url(#${id}-h${k})`, filter: `url(#${id}-grain)` }, svg);
        el('circle', { cx, cy, r: 15.5, fill: 'none', stroke: i < now ? 'var(--o-ink)' : 'var(--o-ink-3)', 'stroke-width': i < now ? 2 : 1.4, opacity: i < now ? 0.9 : 0.55, filter: `url(#${id}-line)` }, svg);
      }
      // key under the grid
      const ky = gy + 10 * S + 44;
      if (p.then != null) {
        el('circle', { cx: gx + 14, cy: ky - 10, r: 12, fill: p.colour, filter: `url(#${id}-grain)` }, svg);
        lab(gx + 36, ky, `${p.thenLabel}: ${then}`, 'start', 28, 'cm-label cm-small');
        el('circle', { cx: gx + 14, cy: ky + 30, r: 12, fill: `url(#${id}-h${k})`, stroke: 'var(--o-ink)', 'stroke-width': 1.6, filter: `url(#${id}-grain)` }, svg);
        lab(gx + 36, ky + 40, `${p.nowLabel}: ${now}`, 'start', 28, 'cm-label cm-small');
      } else {
        el('circle', { cx: gx + 14, cy: ky - 10, r: 12, fill: `url(#${id}-h${k})`, stroke: 'var(--o-ink)', 'stroke-width': 1.6, filter: `url(#${id}-grain)` }, svg);
        lab(gx + 36, ky, `${p.nowLabel}: ${now}`, 'start', 28, 'cm-label cm-small');
      }
    });
  }

  function start() {
    document.querySelectorAll('[data-crayon-map]').forEach((c) => load(c, c.dataset.crayonMap, draw));
    document.querySelectorAll('[data-crayon-road]').forEach((c) => load(c, c.dataset.crayonRoad, drawRoad));
    document.querySelectorAll('[data-crayon-tally]').forEach((c) => load(c, c.dataset.crayonTally, drawTally));
  }
  function load(container, file, paint) {
    fetch(file, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error('map ' + r.status); return r.json(); }).then((m) => {
      let last = 0;
      const render = () => { const w = container.clientWidth; if (Math.abs(w - last) > 4) { last = w; paint(container, m); } };
      render();
      if ('ResizeObserver' in window) new ResizeObserver(render).observe(container);
    }).catch((err) => {
      const n = container.querySelector('.loading');
      if (n) n.textContent = 'The drawing could not load. Its data file is listed under Method and data.';
      console.error(err);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
