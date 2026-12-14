#!/usr/bin/env node
// Measures the advance width of each character in the fonts the book's charts use, so that
// scripts/outlook-2027-book-charts.mjs can lay out labels without guessing how wide they are.
//
// Opens a page in headless Microsoft Edge with the same Google Fonts the book loads, sets each character
// in an SVG text element at 100 px and reads getComputedTextLength(). Archivo is measured at 87.5% width,
// the width the book sets it in; Gaegu is the hand lettering. Writes outlook-2027/book/font-widths.json:
// widths in px at a 100 px font size, so a string's width is the sum over its characters times size / 100.
// Kerning is left out, which makes the sum a little wider than the set text, never narrower in practice.
//
// Usage: node scripts/outlook-2027-book-fontwidths.mjs
// Needs Microsoft Edge and a network connection for the web fonts.
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const OUT = path.join(root, 'outlook-2027', 'book', 'font-widths.json');
const edge = [process.env.EDGE_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find((p) => existsSync(p));
if (!edge) throw new Error('Microsoft Edge not found. Set EDGE_PATH.');

const CHARS = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...'−€±’‘“”×≥≤…°£¥₹é'].join('');
const FACES = {
  archivo400: { family: 'Archivo', weight: 400, stretch: '87.5%' },
  archivo600: { family: 'Archivo', weight: 600, stretch: '87.5%' },
  archivo700: { family: 'Archivo', weight: 700, stretch: '87.5%' },
  gaegu400: { family: 'Gaegu', weight: 400, stretch: '100%' },
  gaegu700: { family: 'Gaegu', weight: 700, stretch: '100%' },
};
const FONTS = 'https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&family=Gaegu:wght@400;700&display=swap';
const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><link href="${FONTS}" rel="stylesheet"></head><body>
<p style="font-family:Archivo;font-stretch:87.5%;font-weight:400">a</p><p style="font-family:Archivo;font-stretch:87.5%;font-weight:600">a</p>
<p style="font-family:Archivo;font-stretch:87.5%;font-weight:700">a</p><p style="font-family:Gaegu">a</p><p style="font-family:Gaegu;font-weight:700">a</p>
<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text id="t" x="0" y="50" font-size="100">a</text></svg></body></html>`;

const profile = await mkdtemp(path.join(tmpdir(), 'lh-fontwidths-'));
const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let port;
for (let i = 0; i < 100 && !port; i++) { await sleep(100); const f = path.join(profile, 'DevToolsActivePort'); if (existsSync(f)) port = Number(readFileSync(f, 'utf8').split('\n')[0]); }
if (!port) throw new Error('Edge did not open a DevTools port.');
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; const t = setTimeout(() => rej(new Error(`${method} timed out`)), 60000); pending.set(id, { res: (v) => { clearTimeout(t); res(v); }, rej }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;

try {
  await send('Page.enable'); await send('Runtime.enable');
  const { frameTree } = await send('Page.getFrameTree');
  await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: page });
  let ok = false;
  for (let i = 0; i < 150 && !ok; i++) {
    await sleep(200);
    ok = await evaluate(`Promise.all([document.fonts.load('400 100px Archivo'), document.fonts.load('600 100px Archivo'), document.fonts.load('700 100px Archivo'), document.fonts.load('400 100px Gaegu'), document.fonts.load('700 100px Gaegu')]).then((a) => a.every((f) => f.length > 0))`).catch(() => false);
  }
  if (!ok) throw new Error('The web fonts did not load.');
  const widths = await evaluate(`(() => {
    const t = document.getElementById('t'), faces = ${JSON.stringify(FACES)}, chars = ${JSON.stringify(CHARS)}, out = {};
    for (const [k, f] of Object.entries(faces)) {
      t.setAttribute('font-family', f.family); t.setAttribute('font-weight', f.weight); t.setAttribute('font-stretch', f.stretch);
      const w = {};
      for (const c of chars) {
        if (c === ' ') { t.textContent = 'n n'; const a = t.getComputedTextLength(); t.textContent = 'nn'; w[c] = +(a - t.getComputedTextLength()).toFixed(2); continue; }
        t.textContent = c; w[c] = +t.getComputedTextLength().toFixed(2);
      }
      out[k] = w;
    }
    return out;
  })()`);
  // A check that the width axis took: Archivo at 87.5% must be narrower than at 100%.
  const wide = await evaluate(`(() => { const t = document.getElementById('t'); t.setAttribute('font-family', 'Archivo'); t.setAttribute('font-weight', 400); t.setAttribute('font-stretch', '100%'); t.textContent = 'Indonesia'; return t.getComputedTextLength(); })()`);
  const narrow = [...'Indonesia'].reduce((a, c) => a + widths.archivo400[c], 0);
  if (!(narrow < wide * 0.97)) throw new Error(`Archivo did not narrow at 87.5% (${narrow} against ${wide}).`);
  await writeFile(OUT, JSON.stringify({ about: 'Advance widths in px at a 100 px font size, measured in Microsoft Edge by scripts/outlook-2027-book-fontwidths.mjs. Archivo at 87.5% width.', measured: new Date().toISOString().slice(0, 10), faces: FACES, widths }, null, 1) + '\n');
  console.log(`Wrote ${path.relative(root, OUT)}: ${Object.keys(widths).length} faces, ${CHARS.length} characters. "Indonesia" at 100 px: ${narrow.toFixed(1)} px at 87.5% against ${wide.toFixed(1)} px at 100%.`);
} finally {
  ws.close(); browser.kill(); await sleep(400); await rm(profile, { recursive: true, force: true }).catch(() => {});
}
