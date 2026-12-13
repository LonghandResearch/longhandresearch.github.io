#!/usr/bin/env node
// Builds the print edition of the Outlook 2027 book from outlook-2027-book.html.
//
// The same steps as scripts/outlook-2027-print.mjs, set for the book's A4 page (margins 20, 21, 22 and 21 mm,
// so a 168 mm text width, 635 px):
// 1. Serves the repository on a local port and opens the page in headless Microsoft Edge through the DevTools
//    protocol, in print media with a light colour scheme, at the text width, so the RPT-030 exhibits are drawn
//    at the width they print.
// 2. Prints once, finds the page each part and chapter starts on, writes those numbers into the contents page,
//    then prints again until no chapter moves.
// 3. PyMuPDF puts the Outlook 2027 cover in front as an unnumbered page and adds bookmarks for every part,
//    chapter and RPT-030 section, and the document details.
// 4. scripts/outlook-2027-book-pdfslim.py resamples the crayon layers, which Edge rasterises at 300 dpi
//    because of their SVG filter, to 150 dpi. Without it the book prints at close to 200 MB.
//
// Usage: node scripts/outlook-2027-book-print.mjs [output file]
// Needs Microsoft Edge, Python with PyMuPDF, NumPy, SciPy and Pillow, and a network connection for the web fonts.
// Default output: outlook-2027/longhand-outlook-2027-book.pdf
import { createServer } from 'node:http';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = path.resolve(process.argv[2] || path.join(root, 'outlook-2027', 'longhand-outlook-2027-book.pdf'));
const cover = path.join(root, 'assets', 'img', 'research', 'covers', 'outlook-2027-cover-print.jpg');
const edge = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find((p) => existsSync(p));
if (!edge) throw new Error('Microsoft Edge not found. Set EDGE_PATH.');
const python = process.env.PYTHON || 'python';
const slim = path.join(root, 'scripts', 'outlook-2027-book-pdfslim.py');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.csv': 'text/csv; charset=utf-8', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const server = createServer(async (req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const pageUrl = `http://127.0.0.1:${server.address().port}/outlook-2027-book.html`;

const profile = await mkdtemp(path.join(tmpdir(), 'lh-book-print-'));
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
// Every call has a time limit, so a stalled page fails with a message instead of hanging.
const send = (method, params = {}, ms = 120000) => new Promise((res, rej) => {
  const id = ++seq;
  const timer = setTimeout(() => { pending.delete(id); rej(new Error(`${method} took longer than ${ms / 1000} s`)); }, ms);
  pending.set(id, { res: (v) => { clearTimeout(timer); res(v); }, rej: (e) => { clearTimeout(timer); rej(e); } });
  ws.send(JSON.stringify({ id, method, params }));
});
const t0 = Date.now();
const log = (msg) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s] ${msg}`);
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;

const MM = 1 / 25.4;
// The running foot and the paper colour of the whole sheet come from the stylesheet's @page rule, so the
// foot sets in the book's own Archivo. The PDF comes back as a stream read in chunks: one base64 message
// for a book this size can stall the socket.
const print = async () => {
  const { stream } = await send('Page.printToPDF', {
    preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false,
    paperWidth: 210 * MM, paperHeight: 297 * MM, transferMode: 'ReturnAsStream',
  }, 900000);
  const parts = [];
  for (;;) {
    const r = await send('IO.read', { handle: stream, size: 4 * 1024 * 1024 });
    parts.push(Buffer.from(r.data, r.base64Encoded ? 'base64' : 'utf8'));
    if (r.eof) break;
  }
  await send('IO.close', { handle: stream });
  return Buffer.concat(parts);
};

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 635, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { media: 'print', features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: pageUrl });
  log('Opened the book page.');
  const ready = `document.readyState === 'complete' && document.fonts.status === 'loaded' && !document.querySelector('.o-chart .loading') && document.querySelectorAll('.o-chart svg').length > 0`;
  let ok = false;
  for (let i = 0; i < 300 && !ok; i++) { await sleep(200); ok = await evaluate(ready).catch(() => false); }
  if (!ok) throw new Error('The page did not finish loading its fonts and drawing its exhibits.');
  log('Fonts loaded and the RPT-030 exhibits drawn.');
  await evaluate(`document.documentElement.dataset.theme = 'light'`);
  await sleep(1500);

  // Every part, chapter and RPT-030 section, with the text that marks where it starts.
  const marks = await evaluate(`(() => {
    const t = (el) => el ? el.textContent.replace(/\\s+/g, ' ').trim() : '';
    const out = [];
    document.querySelectorAll('.partdiv, .chopen, .bk-rpt .o-board, .bk-rpt .o-section').forEach((el) => {
      if (el.classList.contains('partdiv')) out.push({ kind: 'part', id: el.id, title: t(el.querySelector('h1')), key: t(el.querySelector('.bk-kicker')) + ' ' + t(el.querySelector('h1')) });
      else if (el.classList.contains('chopen')) out.push({ kind: 'chap', id: el.id, title: t(el.querySelector('h2')), key: t(el.querySelector('.bk-kicker')) + ' ' + t(el.querySelector('h2')) + ' ' + t(el.querySelector('.prov')) });
      else if (el.classList.contains('o-board')) out.push({ kind: 'sub', id: 'board-title', title: t(el.querySelector('h2')), key: t(el.querySelector('h2')) });
      else out.push({ kind: 'sub', id: el.id, title: t(el.querySelector('.o-num')) + ' ' + t(el.querySelector('.o-kicker')), key: t(el.querySelector('h2')) });
    });
    return out;
  })()`);
  const work = await mkdtemp(path.join(tmpdir(), 'lh-book-print-work-'));
  const py = path.join(work, 'finish.py');
  await writeFile(py, pySource());
  const marksFile = path.join(work, 'marks.json');
  await writeFile(marksFile, JSON.stringify(marks));
  const locate = (pdf) => JSON.parse(execFileSync(python, ['-I', py, 'locate', pdf, marksFile], { encoding: 'utf8' }));

  const first = path.join(work, 'pass1.pdf');
  await writeFile(first, await print());
  log('Printed pass 1.');
  let pages = locate(first);
  for (let pass = 2; pass <= 4; pass++) {
    await evaluate(`(() => { const p = ${JSON.stringify(pages)}; document.querySelectorAll('.bk-printtoc a').forEach((a) => { const id = a.getAttribute('href').slice(1); const s = a.querySelector('.pg'); if (s && p[id]) s.dataset.page = p[id]; }); })()`);
    await sleep(300);
    const body = path.join(work, `pass${pass}.pdf`);
    await writeFile(body, await print());
    log(`Printed pass ${pass}.`);
    const again = locate(body);
    if (JSON.stringify(again) === JSON.stringify(pages)) {
      const pagesFile = path.join(work, 'pages.json');
      await writeFile(pagesFile, JSON.stringify(pages));
      const full = path.join(work, 'full.pdf');
      execFileSync(python, ['-I', py, 'finish', body, cover, full, marksFile, pagesFile], { stdio: 'inherit' });
      log('Added the cover, bookmarks and details.');
      execFileSync(python, ['-I', slim, full, out], { stdio: 'inherit' });
      const chapters = marks.filter((m) => m.kind === 'chap');
      console.log(`Wrote ${path.relative(root, out)}. ${marks.filter((m) => m.kind === 'part').length} parts and ${chapters.length} chapters, the last starting on body page ${pages[chapters[chapters.length - 1].id]}.`);
      break;
    }
    if (pass === 4) throw new Error('Chapter pages kept moving after the contents were numbered.');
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

// The PyMuPDF half: find where each part, chapter and section starts, then add the cover, bookmarks and details.
function pySource() {
  return String.raw`
import sys, json, re, unicodedata, pymupdf

def norm(t):
    t = unicodedata.normalize('NFKC', t.replace('\u00ad', ''))
    return re.sub(r'\s+', ' ', t).strip()

def locate(pdf, marks):
    doc = pymupdf.open(pdf)
    texts = [norm(p.get_text()) for p in doc]
    found, start = {}, 0
    for m in marks:
        key = norm(m['key'])
        if m['kind'] == 'sub':
            key = key[:40]
        hit = next((i for i in range(start, len(texts)) if key in texts[i]), None)
        if hit is None:
            raise SystemExit('Not found in the printed pages: ' + m['id'] + ' (' + key + ')')
        found[m['id']] = hit + 1
        start = hit
    return found

def finish(body, cover, out, marks, pages):
    doc = pymupdf.open(body)
    w, h = doc[0].rect.width, doc[0].rect.height
    page = doc.new_page(0, width=w, height=h)
    page.draw_rect(page.rect, color=None, fill=(0xf3 / 255, 0xef / 255, 0xe6 / 255))
    iw = h * 2 / 3
    page.insert_image(pymupdf.Rect((w - iw) / 2, 0, (w + iw) / 2, h), filename=cover)
    toc = [[1, 'Cover', 1], [1, 'Contents', 2]]
    n = 0
    for m in marks:
        if m['kind'] == 'part':
            n += 1
            toc.append([1, 'Part ' + str(n) + '. ' + m['title'], pages[m['id']] + 1])
        elif m['kind'] == 'chap':
            toc.append([2, m['title'], pages[m['id']] + 1])
        else:
            toc.append([3, m['title'], pages[m['id']] + 1])
    doc.set_toc(toc)
    doc.set_metadata({'title': 'Longhand Outlook 2027, book edition', 'author': 'Longhand Research', 'subject': 'The 2027 view, the regions, the United States and Indonesia with the RPT-030 sections, 71 predictions, the checks on the view and how every call will be graded. Draft.', 'keywords': 'outlook, 2027, regions, predictions, S&P 500, IHSG, forecast register', 'creator': 'Longhand Research', 'producer': 'Microsoft Edge and PyMuPDF'})
    doc.save(out, garbage=4, deflate=True)

cmd = sys.argv[1]
if cmd == 'locate':
    print(json.dumps(locate(sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8')))))
else:
    finish(sys.argv[2], sys.argv[3], sys.argv[4], json.load(open(sys.argv[5], encoding='utf-8')), json.load(open(sys.argv[6], encoding='utf-8')))
`;
}
