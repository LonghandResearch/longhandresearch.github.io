#!/usr/bin/env node
// Builds the Outlook 2027 print edition from outlook-2027.html.
//
// 1. Serves the repository on a local port and opens the page in headless Microsoft Edge through the
//    DevTools protocol, in print media with a light colour scheme, at the A4 text width (176 mm, 665 px)
//    so every chart is drawn at the width it will print.
// 2. Prints once, finds the page each section starts on, writes those numbers into the contents page,
//    then prints again and checks that no section moved.
// 3. PyMuPDF puts the cover in front as an unnumbered A4 page, and adds bookmarks and document details.
//
// Usage: node scripts/outlook-2027-print.mjs [output file]
// Needs Microsoft Edge, Python with PyMuPDF (pip install pymupdf) and a network connection for the
// page's web fonts. Default output: outlook-2027/longhand-outlook-2027.pdf
import { createServer } from 'node:http';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'outlook-2027', 'longhand-outlook-2027.pdf'));
const cover = path.join(root, 'assets', 'img', 'research', 'covers', 'outlook-2027-cover-print.jpg');
const edgeCandidates = [
  process.env.EDGE_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const edge = edgeCandidates.find((p) => existsSync(p));
if (!edge) throw new Error('Microsoft Edge not found. Set EDGE_PATH.');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = createServer(async (req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const pageUrl = `http://127.0.0.1:${server.address().port}/outlook-2027.html`;

const profile = await mkdtemp(path.join(tmpdir(), 'lh-print-'));
const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let port;
for (let i = 0; i < 100 && !port; i++) {
  await sleep(100);
  const f = path.join(profile, 'DevToolsActivePort');
  if (existsSync(f)) port = Number(readFileSync(f, 'utf8').split('\n')[0]);
}
if (!port) throw new Error('Edge did not open a DevTools port.');
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
};
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;

const MM = 1 / 25.4; // inches per millimetre
const footer = `<div style="width:100%;margin:0 17mm;display:flex;justify-content:space-between;font-family:Georgia,serif;font-size:7.5px;color:#5b636f;-webkit-print-color-adjust:exact"><span>Longhand Outlook 2027</span><span>Draft. Data frozen 7 to 12 December 2026</span><span class="pageNumber"></span></div>`;
const print = async () => Buffer.from((await send('Page.printToPDF', {
  preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true,
  headerTemplate: '<span></span>', footerTemplate: footer,
  paperWidth: 210 * MM, paperHeight: 297 * MM,
})).data, 'base64');

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 665, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { media: 'print', features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.navigate', { url: pageUrl });
  const ready = `(async () => {
    if (document.readyState !== 'complete') return false;
    await document.fonts.ready;
    return !document.querySelector('.o-chart .loading') && document.querySelectorAll('.o-chart svg').length > 0;
  })()`;
  let ok = false;
  for (let i = 0; i < 300 && !ok; i++) { await sleep(200); ok = await evaluate(ready).catch(() => false); }
  if (!ok) throw new Error('The page did not finish drawing its exhibits.');
  await evaluate(`document.documentElement.dataset.theme = 'light'`);
  await sleep(1500);

  const sections = await evaluate(`[...document.querySelectorAll('.o-section')].map((s) => ({ id: s.id, num: s.querySelector('.o-num').textContent.trim(), title: s.querySelector('.o-kicker').textContent.trim(), h2: s.querySelector('h2').textContent.replace(/\\s+/g, ' ').trim() }))`);
  const work = await mkdtemp(path.join(tmpdir(), 'lh-print-work-'));
  const py = path.join(work, 'finish.py');
  await writeFile(py, pySource());
  const locate = (pdf) => JSON.parse(execFileSync('python', [py, 'locate', pdf, JSON.stringify(sections)], { encoding: 'utf8' }));

  // Edge in a fresh headless profile has no hyphenation dictionary, so justified prose printed with wide
  // gaps. Soft hyphens from pyphen's en_US patterns (at least three letters each side, lowercase words of
  // eight letters or more) let the line breaker split long words. Proper nouns and figures are left alone.
  const words = await evaluate(`(() => { const s = new Set(); document.querySelectorAll('.o-prose p, .o-standfirst, .o-note p').forEach((el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) (n.nodeValue.match(/(?<![A-Za-z0-9])[a-z]{8,}(?![A-Za-z0-9])/g) || []).forEach((x) => s.add(x)); }); return [...s]; })()`);
  const hyph = path.join(work, 'hyph.py');
  await writeFile(hyph, String.raw`import sys, json, pyphen
d = pyphen.Pyphen(lang='en_US', left=3, right=3)
ws = json.load(open(sys.argv[1], encoding='utf-8'))
print(json.dumps({w: d.inserted(w, chr(173)) for w in ws}))
`);
  const wordsFile = path.join(work, 'words.json');
  await writeFile(wordsFile, JSON.stringify(words));
  const map = JSON.parse(execFileSync('python', [hyph, wordsFile], { encoding: 'utf8' }));
  const split = await evaluate(`(() => { const m = ${JSON.stringify(map)}; let k = 0; document.querySelectorAll('.o-prose p, .o-standfirst, .o-note p').forEach((el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; const nodes = []; while ((n = w.nextNode())) nodes.push(n); nodes.forEach((x) => { x.nodeValue = x.nodeValue.replace(/(?<![A-Za-z0-9])[a-z]{8,}(?![A-Za-z0-9])/g, (q) => { if (m[q] && m[q] !== q) { k++; return m[q]; } return q; }); }); }); return k; })()`);
  console.log(`Hyphenation points added to ${split} words.`);
  await sleep(300);

  const first = path.join(work, 'pass1.pdf');
  await writeFile(first, await print());
  let pages = locate(first);
  for (let pass = 2; pass <= 3; pass++) {
    await evaluate(`(() => { const p = ${JSON.stringify(pages)}; document.querySelectorAll('.o-rail nav a').forEach((a) => { const id = a.getAttribute('href').slice(1); if (p[id]) a.dataset.page = p[id]; }); })()`);
    await sleep(300);
    const body = path.join(work, `pass${pass}.pdf`);
    await writeFile(body, await print());
    const again = locate(body);
    if (JSON.stringify(again) === JSON.stringify(pages)) {
      execFileSync('python', [py, 'finish', body, cover, out, JSON.stringify(sections), JSON.stringify(pages)], { stdio: 'inherit' });
      console.log(`Wrote ${path.relative(root, out)}. Sections start on body pages ${sections.map((s) => `${s.num} ${pages[s.id]}`).join(', ')}.`);
      break;
    }
    if (pass === 3) throw new Error('Section pages kept moving after the contents were numbered.');
    pages = again;
  }
  await rm(work, { recursive: true, force: true });
} finally {
  ws.close();
  browser.kill();
  server.close();
  await sleep(500);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}

// The PyMuPDF half: find where each section starts, then add the cover, bookmarks and metadata.
function pySource() {
  return String.raw`
import sys, json, re, pymupdf

def norm(t):
    return re.sub(r'\s+', ' ', t.replace('\u00ad', '')).strip()

def locate(pdf, sections):
    doc = pymupdf.open(pdf)
    texts = [norm(p.get_text()) for p in doc]
    found = {}
    for s in sections:
        key = norm(s['h2'])[:34]
        hit = next((i + 1 for i, t in enumerate(texts) if key in t), None)
        if hit is None:
            raise SystemExit('Section not found in the printed pages: ' + s['id'])
        found[s['id']] = hit
    return found

def finish(body, cover, out, sections, pages):
    doc = pymupdf.open(body)
    w, h = doc[0].rect.width, doc[0].rect.height
    page = doc.new_page(0, width=w, height=h)
    page.draw_rect(page.rect, color=None, fill=(0xf3 / 255, 0xef / 255, 0xe6 / 255))
    iw = h * 2 / 3
    page.insert_image(pymupdf.Rect((w - iw) / 2, 0, (w + iw) / 2, h), filename=cover)
    toc = [[1, 'Cover', 1], [1, 'Where the next twelve months could land', 2], [1, 'Contents', 3]]
    toc += [[1, s['num'] + ' ' + s['title'], pages[s['id']] + 1] for s in sections]
    doc.set_toc(toc)
    doc.set_metadata({'title': 'Longhand Outlook 2027', 'author': 'Longhand Research', 'subject': 'Wall Street, Jakarta, commodities and artificial intelligence in 2027, read as ranges. Draft.', 'keywords': 'outlook, 2027, S&P 500, IHSG, rupiah, Brent, ranges', 'creator': 'Longhand Research', 'producer': 'Microsoft Edge and PyMuPDF'})
    doc.save(out, garbage=4, deflate=True)

cmd = sys.argv[1]
if cmd == 'locate':
    print(json.dumps(locate(sys.argv[2], json.loads(sys.argv[3]))))
else:
    finish(sys.argv[2], sys.argv[3], sys.argv[4], json.loads(sys.argv[5]), json.loads(sys.argv[6]))
`;
}
