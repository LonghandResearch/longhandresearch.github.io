#!/usr/bin/env node
// Takes pictures of parts of a built page of the Outlook 2027 book, so a chart or a chapter can be looked at
// while it is being written. Headless Microsoft Edge, reduced motion (every chart fully drawn), light theme.
//
// Usage: node scripts/outlook-2027-book-shot.mjs PAGE.html OUTDIR [--width 1100] [--ids f-1,chart-2] [--chapters ch12,ch13]
//   PAGE.html  a page built with BOOK_OUT (the repository root is served, so give a path inside it)
//   --ids      figures by their id attribute: one PNG each, OUTDIR/ID.png
//   --chapters chapters by their section id (chN): one PNG each, split into screens of 1400 px: OUTDIR/chN-1.png, ...
// Needs Microsoft Edge and a network connection for the web fonts.
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const page = process.argv[2], outDir = path.resolve(process.argv[3] || '.');
if (!page || !process.argv[3]) throw new Error('Usage: outlook-2027-book-shot.mjs PAGE.html OUTDIR [--width 1100] [--ids a,b] [--chapters ch1,ch2]');
const width = Number(arg('--width', 1100));
const ids = (arg('--ids', '') || '').split(',').filter(Boolean);
const chapters = (arg('--chapters', '') || '').split(',').filter(Boolean);
const edge = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find((p) => existsSync(p));
if (!edge) throw new Error('Microsoft Edge not found. Set EDGE_PATH.');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.csv': 'text/csv' };
const server = createServer(async (req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  let body; try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/${page.replace(/^\/+/, '')}`;
const profile = await mkdtemp(path.join(tmpdir(), 'lh-shot-'));
const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let port;
for (let i = 0; i < 100 && !port; i++) { await sleep(100); const f = path.join(profile, 'DevToolsActivePort'); if (existsSync(f)) port = Number(readFileSync(f, 'utf8').split('\n')[0]); }
if (!port) throw new Error('Edge did not open a DevTools port.');
try {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
  const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.navigate', { url });
  for (let i = 0; i < 150; i++) { await sleep(200); if (await evaluate(`document.readyState === 'complete'`).catch(() => false)) break; }
  await evaluate(`document.fonts.ready.then(() => true)`);
  await sleep(1500);
  await mkdir(outDir, { recursive: true });
  const shoot = async (name, x, y, w, h) => {
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x, y, width: w, height: h, scale: 1 } });
    await writeFile(path.join(outDir, name), Buffer.from(r.data, 'base64'));
    console.log(path.join(outDir, name));
  };
  const box = (sel) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })()`);
  for (const id of ids) {
    const b = await box(`#${id}`);
    if (!b) { console.log(`NOT FOUND: #${id}`); continue; }
    await shoot(`${id}.png`, Math.max(0, b.x - 10), Math.max(0, b.y - 10), b.w + 20, b.h + 20);
  }
  for (const id of chapters) {
    const b = await evaluate(`(() => { const s = document.getElementById(${JSON.stringify(id)}); if (!s) return null; let e = s.nextElementSibling; let end = null; while (e) { if (e.matches && e.matches('.chopen, .partdiv')) { end = e; break; } e = e.nextElementSibling; } const top = s.getBoundingClientRect().top + scrollY; const bottom = (end ? end.getBoundingClientRect().top : document.body.scrollHeight) + scrollY; const m = document.querySelector('main'); const r = m.getBoundingClientRect(); return { x: r.left + scrollX, y: top, w: r.width, h: bottom - top }; })()`);
    if (!b) { console.log(`NOT FOUND: #${id}`); continue; }
    const S = 1400; let k = 0;
    for (let y = 0; y < b.h; y += S) await shoot(`${id}-${++k}.png`, b.x, b.y + y, b.w, Math.min(S, b.h - y));
  }
  ws.close();
} finally {
  browser.kill(); server.close(); await sleep(500); await rm(profile, { recursive: true, force: true }).catch(() => {});
}
