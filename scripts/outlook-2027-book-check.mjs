#!/usr/bin/env node
// Checks the web edition of the Outlook 2027 book in headless Microsoft Edge, then runs the print and
// number checks in scripts/outlook-2027-book-check.py.
//
// Three runs of outlook-2027-book.html: a 1280 x 900 desktop, a 390 x 844 phone, and a desktop that asks
// for reduced motion. Each run checks:
//   - no console errors or uncaught exceptions;
//   - the page is no wider than the window (nothing pushes the phone layout sideways);
//   - no two labels inside a chart overlap by more than 30% of the smaller one (a label repeated under
//     itself as a paper halo is left out);
//   - every book figure has a caption with a source and a year, and every RPT-030 exhibit a source line;
//   - every chapter has its link in the contents panel, and the link of the chapter on screen is marked;
//   - the download links reach the print edition;
//   - with motion, the page turns on the chart animation and a chart that scrolls into view ends fully
//     drawn; with reduced motion, nothing is hidden and nothing animates.
//
// Usage: node scripts/outlook-2027-book-check.mjs [--pack PATH-TO-12-DEC-PDF]
// Needs Microsoft Edge, Python with PyMuPDF, and a network connection for the web fonts.
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const edge = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find((p) => existsSync(p));
if (!edge) throw new Error('Microsoft Edge not found. Set EDGE_PATH.');
const python = process.env.PYTHON || 'python';
const packArg = process.argv.indexOf('--pack');
const pack = packArg > 0 ? process.argv[packArg + 1] : null;

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf', '.csv': 'text/csv; charset=utf-8', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = createServer(async (req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(req.method === 'HEAD' ? undefined : body); }
  catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const pageUrl = `http://127.0.0.1:${server.address().port}/outlook-2027-book.html`;

const profile = await mkdtemp(path.join(tmpdir(), 'lh-book-check-'));
const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let port;
for (let i = 0; i < 100 && !port; i++) {
  await sleep(100);
  const f = path.join(profile, 'DevToolsActivePort');
  if (existsSync(f)) port = Number(readFileSync(f, 'utf8').split('\n')[0]);
}
if (!port) throw new Error('Edge did not open a DevTools port.');

async function open() {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pending = new Map(); const errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url || ''}`);
  };
  const send = (method, params = {}, ms = 60000) => new Promise((res, rej) => {
    const id = ++seq;
    const timer = setTimeout(() => { pending.delete(id); rej(new Error(`${method} took longer than ${ms / 1000} s`)); }, ms);
    pending.set(id, { res: (v) => { clearTimeout(timer); res(v); }, rej: (e) => { clearTimeout(timer); rej(e); } });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  return { ws, send, evaluate, errors };
}

// Runs inside the page: the checks that do not depend on motion.
const PAGE_CHECKS = String.raw`(async () => {
  const out = { fails: [], notes: {} };
  const fail = (m) => out.fails.push(m);
  if (document.documentElement.scrollWidth > innerWidth + 1) fail('the page is ' + document.documentElement.scrollWidth + ' px wide in a ' + innerWidth + ' px window');
  // Labels inside each chart and drawing
  let labels = 0;
  document.querySelectorAll('.page-outlook27book svg').forEach((svg) => {
    const fig = svg.closest('figure, .chhead, .partdiv, section');
    const name = (fig && (fig.id || fig.querySelector('.ctitle2, h2, h1')?.textContent || '').trim().slice(0, 50)) || 'svg';
    const items = [...svg.querySelectorAll('text')].map((t) => ({ t: t.textContent.trim(), r: t.getBoundingClientRect() })).filter((x) => x.t && x.r.width > 0 && x.r.height > 0);
    labels += items.length;
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i].r, b = items[j].r;
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ix <= 0 || iy <= 0) continue;
      const inter = ix * iy, small = Math.min(a.width * a.height, b.width * b.height);
      if (inter <= 0.3 * small) continue;
      if (items[i].t === items[j].t && inter >= 0.8 * small) continue;
      fail('labels overlap in ' + name + ': "' + items[i].t.slice(0, 30) + '" and "' + items[j].t.slice(0, 30) + '"');
    }
  });
  out.notes.labels = labels;
  // Captions
  const figs = [...document.querySelectorAll('figure.fig')];
  figs.forEach((f) => {
    const src = f.querySelector('figcaption .cap-src')?.textContent.trim() || '';
    const cap = [...(f.querySelector('figcaption')?.children || [])].map((e) => e.textContent).join(' ');
    if (!src || !/\b(19|20)\d{2}\b/.test(cap)) fail('figure ' + (f.id || f.querySelector('.ctitle2')?.textContent.slice(0, 40)) + ' has no source and year in its caption');
  });
  const exhibits = [...document.querySelectorAll('figure.o-exhibit')];
  exhibits.forEach((f, i) => { if (!(f.querySelector('.o-foot')?.textContent.trim())) fail('RPT-030 exhibit ' + (i + 1) + ' has no source line'); });
  out.notes.figures = figs.length; out.notes.exhibits = exhibits.length;
  // Contents panel
  const toc = document.querySelector('.bk-toc');
  const chapters = [...document.querySelectorAll('.chopen[id]')];
  chapters.forEach((c) => { if (!toc || !toc.querySelector('a[href="#' + c.id + '"]')) fail('chapter ' + c.id + ' has no link in the contents panel'); });
  out.notes.chapters = chapters.length;
  // Download links
  const dl = [...document.querySelectorAll('a[download]')].map((a) => a.getAttribute('href'));
  if (!dl.length) fail('no download link');
  for (const href of new Set(dl)) {
    const r = await fetch(href, { method: 'HEAD' });
    if (!r.ok) fail('download link ' + href + ' answers ' + r.status);
  }
  out.notes.downloads = dl.length;
  // Fonts: only the house families are loaded
  const fams = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')));
  const house = ['Archivo', 'Besley', 'Brygada 1918', 'Gaegu', 'Schibsted Grotesk', 'Source Serif 4'];
  for (const f of fams) if (!house.includes(f)) fail('font family ' + f + ' is loaded');
  out.notes.fonts = [...fams].sort().join(', ');
  return out;
})()`;

const runs = [
  { name: 'desktop 1280 x 900', width: 1280, height: 900, mobile: false, reduce: false },
  { name: 'phone 390 x 844', width: 390, height: 844, mobile: true, reduce: false },
  { name: 'desktop, reduced motion', width: 1280, height: 900, mobile: false, reduce: true },
];
const ready = `document.readyState === 'complete' && document.fonts.status === 'loaded' && !document.querySelector('.o-chart .loading') && document.querySelectorAll('.o-chart svg').length > 0`;
let failures = 0;
try {
  for (const run of runs) {
    const { ws, send, evaluate, errors } = await open();
    await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: run.width, height: run.height, deviceScaleFactor: 1, mobile: run.mobile });
    if (run.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setEmulatedMedia', { media: 'screen', features: [{ name: 'prefers-reduced-motion', value: run.reduce ? 'reduce' : 'no-preference' }, { name: 'prefers-color-scheme', value: 'light' }] });
    await send('Page.navigate', { url: pageUrl });
    let ok = false;
    for (let i = 0; i < 300 && !ok; i++) { await sleep(200); ok = await evaluate(ready).catch(() => false); }
    if (!ok) throw new Error(run.name + ': the page did not finish loading.');
    await sleep(800);
    const fails = [];
    const motion = await evaluate(`(() => ({ anim: document.documentElement.classList.contains('bk-anim'), hidden: [...document.querySelectorAll('.reveal, .fig.chart :is(.a-wipe,.a-grow,.a-grow-x,.a-grow-xl,.a-pop,.a-fade)')].filter((e) => getComputedStyle(e).opacity === '0').length, running: document.getAnimations().filter((a) => a.playState === 'running').length }))()`);
    if (run.reduce) {
      if (motion.anim) fails.push('reduced motion still turns on the chart animation');
      if (motion.hidden) fails.push(motion.hidden + ' elements stay hidden with reduced motion');
      if (motion.running) fails.push(motion.running + ' animations run with reduced motion');
    } else {
      if (!motion.anim) fails.push('the chart animation is not turned on');
      // Scroll a chart into view and wait for it to finish drawing.
      // The chart must be marked in view within 1.5 s of scrolling to it, and every group must have finished by the
      // end of its own staggered animation (the longest delay plus duration) and half a second more.
      const drawn = await evaluate(`(async () => { const f = document.querySelectorAll('figure.fig.chart')[10]; f.scrollIntoView({ block: 'center' }); const t0 = performance.now(); while (!f.classList.contains('in') && performance.now() - t0 < 1500) await new Promise((r) => setTimeout(r, 50)); const inView = f.classList.contains('in'); const g = [...f.querySelectorAll(':is(.a-wipe,.a-grow,.a-grow-x,.a-grow-xl,.a-pop,.a-fade)')]; const sec = (v) => Math.max(...v.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 0.001 : 1))); const end = Math.max(0, ...g.map((e) => { const c = getComputedStyle(e); return sec(c.animationDelay) + sec(c.animationDuration); })); await new Promise((r) => setTimeout(r, end * 1000 + 500)); return { inView, end, groups: g.length, notDrawn: g.filter((e) => getComputedStyle(e).opacity !== '1').length }; })()`);
      if (!drawn.inView) fails.push('a chart scrolled into view was not marked in view within 1.5 s');
      if (drawn.notDrawn) fails.push(drawn.notDrawn + ' of ' + drawn.groups + ' groups not drawn ' + (drawn.end + 0.5).toFixed(1) + ' s after the chart came into view');
      // Let every chart finish, so the label check sees the final layout.
      await evaluate(`(async () => { document.querySelectorAll('figure.fig.chart').forEach((f) => f.classList.add('in')); await new Promise((r) => setTimeout(r, 2600)); })()`);
      // The contents panel marks the chapter on screen.
      const marked = await evaluate(`(async () => { const c = document.querySelectorAll('.chopen[id]')[12]; c.scrollIntoView({ block: 'start' }); await new Promise((r) => setTimeout(r, 600)); const a = document.querySelector('.bk-toc a[aria-current]'); return a ? a.getAttribute('href') : null; })()`);
      if (!marked) fails.push('no contents link is marked as the current place');
    }
    const r = await evaluate(PAGE_CHECKS);
    fails.push(...r.fails);
    if (run.mobile) {
      const drawer = await evaluate(`(async () => { document.querySelector('.bk-navbtn').click(); await new Promise((r) => setTimeout(r, 500)); const t = document.querySelector('.bk-toc'); const b = t.getBoundingClientRect(); return getComputedStyle(t).visibility !== 'hidden' && b.right > 0 && b.left < innerWidth; })()`);
      if (!drawer) fails.push('the contents button does not open the contents panel');
    }
    fails.push(...errors.map((e) => 'console: ' + e));
    console.log(`${run.name}: ${r.notes.figures} figures, ${r.notes.exhibits} RPT-030 exhibits, ${r.notes.labels} chart labels, ${r.notes.chapters} chapters, ${r.notes.downloads} download links. Fonts: ${r.notes.fonts}. ${fails.length} problems.`);
    fails.forEach((f) => console.log('  ' + f));
    failures += fails.length;
    ws.close();
  }
} finally {
  browser.kill();
  server.close();
  await sleep(500);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}

const py = spawnSync(python, ['-I', path.join(root, 'scripts', 'outlook-2027-book-check.py'), ...(pack ? ['--pack', pack] : [])], { stdio: 'inherit' });
if (failures || py.status !== 0) process.exit(1);
