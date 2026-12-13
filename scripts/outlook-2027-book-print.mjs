#!/usr/bin/env node
// Builds the print edition of the Outlook 2027 book from outlook-2027-book.html.
//
// The same steps as scripts/outlook-2027-print.mjs, set for the book's A4 page (margins 20, 21, 22 and 21 mm,
// so a 168 mm text width, 635 px):
// 1. Serves the repository on a local port and opens the page in headless Microsoft Edge through the DevTools
//    protocol, in print media with a light colour scheme, at the text width, so the RPT-030 exhibits are drawn
//    at the width they print.
// 2. Prints once, finds the page each part and chapter starts on, and sets a little tighter each chapter whose
//    last page would hold only a few lines. Writes the page numbers into the contents page, then prints again
//    until no chapter moves.
// 3. PyMuPDF puts the Outlook 2027 cover in front as an unnumbered page, filling the sheet, and adds bookmarks
//    for every part, chapter and RPT-030 section, and the document details.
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
// The book's cover (the approved art with the book's deck, scripts/covers/outlook-2027/cover-book.mjs), widened to
// the A4 shape by cover-a4.py, so it fills the first page.
const cover = path.join(root, 'assets', 'img', 'research', 'covers', 'outlook-2027-book-cover-a4.jpg');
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
  // Anything wider than the text column makes the browser shrink every page to fit it. On 13 Dec 2026 a report
  // section head did that and set the body at 7 pt, so the print stops instead.
  const wide = await evaluate(`(() => { const d = document.documentElement; return d.scrollWidth > d.clientWidth + 1 ? [d.scrollWidth, d.clientWidth] : null; })()`);
  if (wide) throw new Error(`The page is ${wide[0]} px wide in print, wider than its ${wide[1]} px column, so the print would be shrunk.`);

  // Every part, chapter and RPT-030 section, with the text that marks where it starts.
  const marks = await evaluate(`(() => {
    const t = (el) => el ? el.textContent.replace(/\\s+/g, ' ').trim() : '';
    const out = [];
    document.querySelectorAll('.partdiv, .chopen, .bk-rpt .o-board, .bk-rpt .o-section').forEach((el) => {
      if (el.classList.contains('partdiv')) out.push({ kind: 'part', id: el.id, title: t(el.querySelector('h1')), key: t(el.querySelector('.bk-kicker')) + ' ' + t(el.querySelector('h1')) });
      // The deck counts without its tag: the tag is set at a slant, and the PDF text layer does not give it in line.
      else if (el.classList.contains('chopen')) {
        const dk = el.querySelector('.chdeck');
        const deck = dk ? [...dk.childNodes].filter((n) => !(n.classList && n.classList.contains('chtag'))).map((n) => n.textContent).join('').replace(/\\s+/g, ' ').trim() : '';
        out.push({ kind: 'chap', id: el.id, title: t(el.querySelector('h2')), key: [t(el.querySelector('.bk-kicker')), t(el.querySelector('h2')), deck].filter(Boolean).join(' ') });
      }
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
  // A chapter whose last page holds only a few lines is set tight (the print rules for .tight in
  // outlook-2027-book.css), so those lines can join the page before. A chapter still short after that is set
  // tighter (.tight2) once more. See TAIL in the Python half.
  let passNo = 1;
  const tailsOf = async (pdf, pg) => {
    const f = path.join(work, `pages${passNo}.json`);
    await writeFile(f, JSON.stringify(pg));
    return JSON.parse(execFileSync(python, ['-I', py, 'tails', pdf, marksFile, f], { encoding: 'utf8' }));
  };
  const tighten = async (ids, cls) => {
    await evaluate(`(() => { ${JSON.stringify(ids)}.forEach((id) => { let el = document.getElementById(id).nextElementSibling; while (el && !el.matches('.chopen, .partdiv, .bk-foot')) { el.classList.add('${cls}'); el = el.nextElementSibling; } }); })()`);
    await sleep(500);
  };
  // Prints until no chapter moves after the contents are numbered, and returns the last printing.
  const settle = async () => {
    for (let k = 0; k < 4; k++) {
      await evaluate(`(() => { const p = ${JSON.stringify(pages)}; document.querySelectorAll('.bk-printtoc a').forEach((a) => { const id = a.getAttribute('href').slice(1); const s = a.querySelector('.pg'); if (s && p[id]) s.dataset.page = p[id]; }); })()`);
      await sleep(300);
      const body = path.join(work, `pass${++passNo}.pdf`);
      await writeFile(body, await print());
      log(`Printed pass ${passNo}.`);
      const again = locate(body);
      if (JSON.stringify(again) === JSON.stringify(pages)) return body;
      pages = again;
    }
    throw new Error('Chapter pages kept moving after the contents were numbered.');
  };
  const fmtFill = (ids, t) => ids.map((id) => `${id} ${Math.round((t.fill[id] ?? 1) * 100)}%`).join(', ') || 'none';
  // A book figure too tall for the space left on a page leaves a gap at the foot and opens the next page. The
  // whole paragraphs that follow it move up to fill the gap and the figure sets after them, as a book's figures
  // float. Text keeps its order and nothing is added. RPT-030 blocks stay as they are: there the next
  // paragraph sits under the exhibit's own subheading. See FLOAT_GAP in the Python half.
  const gapsOf = async (pdf) => {
    const f = path.join(work, `gaps${passNo}.json`);
    await writeFile(f, JSON.stringify(pages));
    return JSON.parse(execFileSync(python, ['-I', py, 'gaps', pdf, marksFile, f], { encoding: 'utf8' }));
  };
  const floatFigs = async (cands) => evaluate(`(() => {
    const sq = (s) => s.replace(/\\s+/g, ' ').trim();
    const figs = [...document.querySelectorAll('.bk-main > figure.fig')];
    return ${JSON.stringify(cands)}.map((c) => {
      const head = sq(c.next).slice(0, 30);
      let fig = head.length > 8 ? figs.find((f) => { const t = f.querySelector('.ctitle2'); return t && sq(t.textContent).startsWith(head); }) : null;
      // A subheading kept with the figure under it opens the next page too. The paragraphs after the figure
      // then move up under the subheading, so they stay in the section they belong to.
      if (!fig && head.length > 8) {
        const inChap = (h) => { let el = h.previousElementSibling; while (el && !el.matches('.chopen')) el = el.previousElementSibling; return el && el.id === c.chap; };
        const hd = [...document.querySelectorAll('.bk-main > :is(h3, h4)')].find((h) => sq(h.textContent).startsWith(head) && inChap(h));
        if (hd && hd.nextElementSibling && hd.nextElementSibling.matches('figure.fig')) fig = hd.nextElementSibling;
      }
      if (!fig || fig.dataset.floated) return { page: c.page, moved: 0 };
      let room = c.gap * 4 / 3 - 4, el = fig.nextElementSibling;
      const take = [];
      // Scenario and channel cards move like paragraphs: they say the same thing as the chart in words.
      while (el && el.matches('p:not([class]), ul:not([class]), ol:not([class]), .cards')) {
        const cs = getComputedStyle(el);
        const h = el.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
        if (h > room + 8) break;
        take.push(el); room -= h; el = el.nextElementSibling;
      }
      take.forEach((t) => fig.parentNode.insertBefore(t, fig));
      const name = fig.id || sq(fig.querySelector('.ctitle2').textContent).slice(0, 40);
      if (take.length) { fig.dataset.floated = String(take.length); return { page: c.page, moved: take.length, fig: name }; }
      // When the figure closes its section (a heading, a note or another figure follows), no later text may
      // move above it. It may instead set before the last paragraph of its own section, if the gap and that
      // paragraph together hold the figure.
      const prev = fig.previousElementSibling;
      if (prev && prev.matches('p:not([class]), ul:not([class]), ol:not([class])')) {
        const cs = getComputedStyle(prev), fs = getComputedStyle(fig);
        const hp = prev.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
        const hf = fig.getBoundingClientRect().height + parseFloat(fs.marginTop) + parseFloat(fs.marginBottom);
        if (hp <= 300 && c.gap * 4 / 3 + hp >= hf + 12) {
          fig.parentNode.insertBefore(fig, prev);
          fig.dataset.floated = 'up';
          return { page: c.page, moved: 1, up: true, fig: name };
        }
      }
      fig.dataset.floated = '0';
      return { page: c.page, moved: 0 };
    });
  })()`);
  let body = first;
  for (let round = 1; round <= 2; round++) {
    const cands = await gapsOf(body);
    const done = (await floatFigs(cands)).filter((f) => f.moved);
    log(`Gaps of a tenth of a page or more before a figure, round ${round}: ${cands.length}. Floated: ${done.map((f) => `${f.fig} (p${f.page}, ${f.up ? 'up past its last paragraph' : `${f.moved} paragraph${f.moved > 1 ? 's' : ''} moved up`})`).join(', ') || 'none'}.`);
    if (!done.length) break;
    await sleep(500);
    body = await settle();
  }
  const t1 = await tailsOf(body, pages);
  if (t1.short.length) await tighten(t1.short, 'tight');
  log(`Chapters set tight for a short last page: ${fmtFill(t1.short, t1)}.`);
  body = await settle();
  let t2 = await tailsOf(body, pages);
  const again = t2.short.filter((id) => t1.short.includes(id));
  if (again.length) {
    log(`Still short after tightening: ${fmtFill(again, t2)}. Set tighter.`);
    await tighten(again, 'tight2');
    body = await settle();
    t2 = await tailsOf(body, pages);
  }
  log(`Last pages of the tightened chapters: ${fmtFill(t1.short, t2)}. Still short: ${t2.short.join(', ') || 'none'}.`);
  const pagesFile = path.join(work, 'pages.json');
  await writeFile(pagesFile, JSON.stringify(pages));
  const full = path.join(work, 'full.pdf');
  execFileSync(python, ['-I', py, 'finish', body, cover, full, marksFile, pagesFile], { stdio: 'inherit' });
  log('Added the cover, bookmarks and details.');
  execFileSync(python, ['-I', slim, full, out], { stdio: 'inherit' });
  const chapters = marks.filter((m) => m.kind === 'chap');
  console.log(`Wrote ${path.relative(root, out)}. ${marks.filter((m) => m.kind === 'part').length} parts and ${chapters.length} chapters, the last starting on body page ${pages[chapters[chapters.length - 1].id]}.`);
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

# A chapter's last page is short when what is printed on it reaches less than TAIL of the way down the text
# area. Measured on the print of commit cd3ea5c (13 Dec 2026): the nine chapter-end pages under 21% held one to
# seven lines each that had run over (a bridge sentence or a closing paragraph), and the next fullest chapter end
# was 29% (twelve lines, the end of the sources), with the rest from 31% up. TAIL sits in that gap.
TAIL = 0.25

def fill(page):
    w, h = page.rect.width, page.rect.height
    top, bottom = 20 * 72 / 25.4, h - 22 * 72 / 25.4
    y = top
    for kind, r in page.get_bboxlog():
        x0, y0, x1, y1 = r
        # skip the running foot, and the paper painted behind the whole sheet or the whole text area
        if y0 >= bottom - 1 or (x1 - x0 > 0.9 * (w - 42 * 72 / 25.4) and y1 - y0 > 0.9 * (bottom - top)):
            continue
        y = max(y, min(y1, bottom))
    return (y - top) / (bottom - top)

def tails(pdf, marks, pages):
    doc = pymupdf.open(pdf)
    heads = [m for m in marks if m['kind'] in ('part', 'chap')]
    short, fills = [], {}
    for k, m in enumerate(heads):
        if m['kind'] != 'chap':
            continue
        first = pages[m['id']] - 1
        last = pages[heads[k + 1]['id']] - 2 if k + 1 < len(heads) else len(doc) - 1
        if last <= first:
            continue
        f = fill(doc[last])
        fills[m['id']] = round(f, 3)
        if f < TAIL:
            short.append(m['id'])
    return {'short': short, 'fill': fills}

# A page's foot is worth filling when the gap holds at least four lines of the body text (10.5 pt at 1.5
# leading, 15.75 pt a line) plus a figure's 12 pt top margin: 75 pt, a tenth of the 255 mm text area. Less than
# that, no whole paragraph fits, and orphans and widows keep three lines together anyway.
FLOAT_GAP = 0.1

def first_line(page, bottom):
    lines = []
    for b in page.get_text('dict')['blocks']:
        for ln in b.get('lines', []):
            if ln['bbox'][1] >= bottom - 1:
                continue
            t = ''.join(s['text'] for s in ln['spans']).strip()
            if t:
                lines.append((round(ln['bbox'][1], 1), ln['bbox'][0], t))
    lines.sort()
    return norm(lines[0][2]) if lines else ''

def gaps(pdf, marks, pages):
    doc = pymupdf.open(pdf)
    starts = {pages[m['id']] for m in marks if m['kind'] in ('part', 'chap')}
    parts = {pages[m['id']] for m in marks if m['kind'] == 'part'}
    out = []
    for i in range(1, len(doc) - 1):
        pno = i + 1
        # Chapters run on inside a part, so only a part's title page and the page before it are left alone.
        if pno in parts or pno + 1 in parts:
            continue
        h = doc[i].rect.height
        top, bottom = 20 * 72 / 25.4, h - 22 * 72 / 25.4
        gap = (1 - fill(doc[i])) * (bottom - top)
        if gap >= FLOAT_GAP * (bottom - top):
            # the chapter the next page belongs to, so a subheading that every region repeats is found in the right one
            chap = [m['id'] for m in marks if m['kind'] == 'chap' and pages[m['id']] <= pno + 1]
            out.append({'page': pno, 'gap': round(gap, 1), 'next': first_line(doc[i + 1], bottom), 'chap': chap[-1] if chap else None})
    return out

def finish(body, cover, out, marks, pages):
    doc = pymupdf.open(body)
    w, h = doc[0].rect.width, doc[0].rect.height
    page = doc.new_page(0, width=w, height=h)
    page.insert_image(page.rect, filename=cover)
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
    doc.set_metadata({'title': 'Longhand Outlook 2027, book edition', 'author': 'Longhand Research', 'subject': 'The 2027 view, eight markets, 71 predictions, the checks on the view and how every call will be graded. Draft.', 'keywords': 'outlook, 2027, regions, predictions, S&P 500, IHSG, forecast register', 'creator': 'Longhand Research', 'producer': 'Microsoft Edge and PyMuPDF'})
    doc.save(out, garbage=4, deflate=True)

cmd = sys.argv[1]
if cmd == 'locate':
    print(json.dumps(locate(sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8')))))
elif cmd == 'gaps':
    print(json.dumps(gaps(sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8')), json.load(open(sys.argv[4], encoding='utf-8')))))
elif cmd == 'tails':
    print(json.dumps(tails(sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8')), json.load(open(sys.argv[4], encoding='utf-8')))))
else:
    finish(sys.argv[2], sys.argv[3], sys.argv[4], json.load(open(sys.argv[5], encoding='utf-8')), json.load(open(sys.argv[6], encoding='utf-8')))
`;
}
