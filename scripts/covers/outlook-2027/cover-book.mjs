#!/usr/bin/env node
// Builds the cover of the Outlook 2027 book edition from the approved cover, with the book's own deck.
//
// The art, title, masthead and foot are the approved cover of 9 Dec 2026 (outlook-2027-cover-print.jpg), unchanged.
// Only the six deck lines under the title change, because the book is global and the RPT-030 deck spoke mainly
// of Indonesia (owner, 13 Dec 2026). RPT-030 keeps its own cover.
//   1. cover-book-erase.py clears the old deck band.
//   2. cover-book.html sets the new deck over it, in the same box, type and colours as cover.html, and headless
//      Microsoft Edge renders it at device scale 2 (2048 x 3072).
//   3. Writes outlook-2027-book-cover-print.jpg, the web sizes outlook-2027-book-cover.webp (1024), -640 and -320,
//      and, through cover-a4.py, outlook-2027-book-cover-a4.jpg for the print edition's first page.
//
// Usage: node scripts/covers/outlook-2027/cover-book.mjs
// Needs Microsoft Edge, a network connection for the web fonts, and Python with NumPy, SciPy and Pillow.
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..');
const covers = path.join(root, 'assets', 'img', 'research', 'covers');
const python = process.env.PYTHON || 'python';
const edge = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find((p) => existsSync(p));
if (!edge) throw new Error('Microsoft Edge not found. Set EDGE_PATH.');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const work = await mkdtemp(path.join(tmpdir(), 'lh-cover-book-'));
const blank = path.join(work, 'blank.png');
execFileSync(python, ['-I', path.join(here, 'cover-book-erase.py'), blank], { stdio: 'inherit' });
const html = path.join(work, 'cover-book.html');
await writeFile(html, (await readFile(path.join(here, 'cover-book.html'), 'utf8')).replace("url('BLANK')", `url('${pathToFileURL(blank).href}')`));

const profile = await mkdtemp(path.join(tmpdir(), 'lh-cover-book-edge-'));
const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
let port;
for (let i = 0; i < 100 && !port; i++) { await sleep(100); const f = path.join(profile, 'DevToolsActivePort'); if (existsSync(f)) port = Number(readFileSync(f, 'utf8').split('\n')[0]); }
if (!port) throw new Error('Edge did not open a DevTools port.');
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const lettered = path.join(work, 'lettered.png');
try {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 1536, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(html).href });
  let ready = false;
  for (let i = 0; i < 150 && !ready; i++) {
    await sleep(200);
    ready = (await send('Runtime.evaluate', { expression: `document.readyState === 'complete' && document.fonts.status === 'loaded' && [...document.fonts].some((f) => f.family.includes('Source Serif') && f.status === 'loaded') && getComputedStyle(document.querySelector('.cover')).backgroundImage.includes('blank.png')`, returnByValue: true })).result.value;
  }
  if (!ready) throw new Error('The cover page did not load its fonts and background.');
  await sleep(800);
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1024, height: 1536, scale: 1 } });
  await writeFile(lettered, Buffer.from(shot.data, 'base64'));
} finally {
  ws.close(); browser.kill(); await sleep(500);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}

execFileSync(python, ['-I', '-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
assert im.size == (2048, 3072), im.size
d = sys.argv[2]
im.save(d + '/outlook-2027-book-cover-print.jpg', quality=92, subsampling=0, optimize=True)
for w, name in [(1024, ''), (640, '-640'), (320, '-320')]:
    im.resize((w, w * 3 // 2), Image.LANCZOS).save(d + '/outlook-2027-book-cover' + name + '.webp', quality=88, method=6)
print('Wrote outlook-2027-book-cover-print.jpg and the 1024, 640 and 320 WebPs.')
`, lettered, covers], { stdio: 'inherit' });
execFileSync(python, ['-I', path.join(here, 'cover-a4.py')], { stdio: 'inherit' });
await rm(work, { recursive: true, force: true });
