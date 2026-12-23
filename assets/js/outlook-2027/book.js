/* Longhand Outlook 2027, book edition. Motion and the contents panel for outlook-2027-book.html.
   Ported from the revision pack's src/web.js. Everything here is optional: without it the page reads in
   full, and with reduced motion asked for, nothing moves. The RPT-030 exhibits are drawn by page.js.
   The charts draw themselves in through CSS (outlook-2027-book.css): this script only marks a figure
   .in when it comes into view, and sets bk-anim on the page while that can happen. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var body = d.body;
  if (!body || !body.classList.contains('page-outlook27book')) return;
  root.classList.add('bk-js');
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduce = !!(mq && mq.matches);
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  // The report's sections sit with their subjects across the book and their numbers are hidden, so the
  // "(section 06)" pointers its scripts draw from data (the road through 2027) name the section instead, as
  // the builder does for the report's own text.
  var SEC = { 1: 'judgement', 2: 'scorecard', 4: 'Wall Street to Jakarta', 6: 'commodities', 8: 'AI and technology', 9: 'bad year' };
  var SECRE = /\b([Ss])ection 0([124689])\b/g;
  function nameSections(node) {
    var walk = d.createTreeWalker(node, NodeFilter.SHOW_TEXT, null), t, hits = [];
    while ((t = walk.nextNode())) if (/\b[Ss]ection 0[124689]\b/.test(t.nodeValue)) hits.push(t);
    hits.forEach(function (n) { SECRE.lastIndex = 0; n.nodeValue = n.nodeValue.replace(SECRE, function (m, c, k) { return (c === 'S' ? 'The ' : 'the ') + SEC[k] + ' section'; }); });
    SECRE.lastIndex = 0;
  }
  each(d.querySelectorAll('.bk-rpt'), function (el) {
    nameSections(el);
    if (window.MutationObserver) new MutationObserver(function (rs) { rs.forEach(function (r) { each(r.addedNodes, function (n) { if (n.nodeType === 1 || n.nodeType === 3) nameSections(n.nodeType === 1 ? n : n.parentNode); }); }); }).observe(el, { childList: true, subtree: true });
  });

  // Key figures count up once, and always end on the exact printed text.
  function finish(el) { var fin = el.getAttribute('data-final'); if (fin != null) el.textContent = fin; }
  function countUp(el) {
    var fin = el.getAttribute('data-final');
    if (!fin) return;
    var m = fin.match(/^([^\d−-]*)([−-]?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?([^\d]*)$/);
    // A year or a date ("28 Feb") is not a quantity, so it shows as it is instead of counting up.
    if (reduce || !m || /^(19|20)\d\d$/.test(fin) || /^[\s ](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(m[5])) { el.textContent = fin; return; }
    var pre = m[1], neg = m[2], ip = m[3], dp = m[4] || '', suf = m[5];
    var target = parseFloat((ip + dp).replace(/,/g, ''));
    var dec = dp ? dp.length - 1 : 0, commas = ip.indexOf(',') >= 0, t0 = null, dur = 900;
    var fmt = function (v) {
      var s = v.toFixed(dec);
      if (commas) { var parts = s.split('.'); parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = parts.join('.'); }
      return pre + neg + s + suf;
    };
    var step = function (ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      if (k < 1) { el.textContent = fmt(target * e); requestAnimationFrame(step); } else el.textContent = fin;
    };
    requestAnimationFrame(step);
  }

  // Crayon strokes in the chapter and part drawings draw themselves in.
  var drawn = d.querySelectorAll('svg.draw');
  if (!reduce && 'IntersectionObserver' in window) {
    // Every length is measured before any style is set, so the page is laid out once and not once per stroke.
    var strokes = [];
    each(drawn, function (svg) {
      each(svg.querySelectorAll('path'), function (p) {
        if (p.getAttribute('stroke') === 'none') return;
        var L = 0;
        try { L = p.getTotalLength(); } catch (e) { L = 0; }
        if (L && isFinite(L)) strokes.push([p, L]);
      });
    });
    strokes.forEach(function (s) {
      s[0].style.strokeDasharray = s[1] + ' ' + s[1];
      s[0].style.strokeDashoffset = s[1];
    });
  }
  function drawIn(svg) { each(svg.querySelectorAll('path'), function (p) { p.style.strokeDashoffset = '0'; }); }
  function showAll() {
    each(d.querySelectorAll('.reveal, .chopen, .partdiv, svg.draw'), function (t) { t.classList.add('in'); });
    each(drawn, drawIn);
    each(d.querySelectorAll('.kfv'), finish);
  }

  var targets = d.querySelectorAll('.reveal, .chopen, .partdiv, svg.draw');
  if (reduce || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    root.classList.add('bk-anim');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target;
        t.classList.add('in');
        if (t.tagName.toLowerCase() === 'svg') drawIn(t);
        each(t.querySelectorAll ? t.querySelectorAll('.kfv') : [], countUp);
        io.unobserve(t);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    each(targets, function (t) { io.observe(t); });
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { if (e.matches) { reduce = true; root.classList.remove('bk-anim'); showAll(); } });
  // Printing shows everything at once, with every figure at its final value.
  window.addEventListener('beforeprint', showAll);
  if (window.matchMedia) { var pm = window.matchMedia('print'); if (pm.addEventListener) pm.addEventListener('change', function (e) { if (e.matches) showAll(); }); }

  // Contents: open and close on a phone, and mark where the reader is.
  var nav = d.querySelector('.bk-toc'), btn = d.querySelector('.bk-navbtn');
  if (!nav) return;
  function setOpen(open) {
    nav.classList.toggle('open', open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (btn) btn.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); if (nav.classList.contains('open')) { var a = nav.querySelector('a'); if (a) a.focus({ preventScroll: true }); } });
  nav.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) setOpen(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); if (btn) btn.focus(); } });

  var links = [];
  each(nav.querySelectorAll('a[href^="#"]'), function (a) {
    var el = d.getElementById(a.getAttribute('href').slice(1));
    if (el) links.push({ a: a, el: el });
  });
  var bar = d.querySelector('.bk-progress span');
  var current = null, ticking = false;
  // The contents follow the reader: the part and chapter being read are marked .here, which opens the
  // chapter's sections in the panel, and the line for the place itself is highlighted.
  function mark(cur) {
    each(nav.querySelectorAll('li.here'), function (li) { li.classList.remove('here'); });
    if (current) { current.a.classList.remove('active'); current.a.removeAttribute('aria-current'); }
    if (!cur) return;
    cur.a.classList.add('active');
    cur.a.setAttribute('aria-current', 'location');
    for (var li = cur.a.parentNode; li && li !== nav; li = li.parentNode) if (li.tagName === 'LI') li.classList.add('here');
  }
  function onScroll() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset, h = root.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (h > 0 ? Math.min(100, 100 * y / h) : 0) + '%';
    var line = 140, cur = null;
    for (var i = 0; i < links.length; i++) { if (links[i].el.getBoundingClientRect().top < line) cur = links[i]; else break; }
    if (cur === current) return;
    mark(cur);
    if (cur) {
      if (window.matchMedia && window.matchMedia('(min-width: 1001px)').matches) {
        var r = cur.a.getBoundingClientRect(), n = nav.getBoundingClientRect();
        if (r.top < n.top + 40 || r.bottom > n.bottom - 40) nav.scrollTop += r.top - n.top - n.height / 3;
      }
    }
    current = cur;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();
})();
