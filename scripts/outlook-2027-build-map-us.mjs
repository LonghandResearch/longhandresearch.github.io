// Builds outlook-2027/data/map-us.json, the drawing data for the crayon map of the United States in section 08.
// Outlines: the same Natural Earth public-domain country shapes as the Indonesia map (assets/js/nickel/geography.js,
// equirectangular 960 x 520, +/-85 latitude; see the RPT-017 audit for the download and its SHA256). They carry no
// state borders and no lakes, so lakes and state lines come from two Natural Earth 1:50m files, also public domain,
// downloaded on 9 December 2026 from naciscdn.org (the host naturalearthdata.com links to):
//   ne_50m_lakes.zip (version 5.0.0), SHA256 f28d42c286d96b57a17aac2cbeb432f8c65532c20063495711fbc64e24666df3
//   ne_50m_admin_1_states_provinces_lines.zip (version 5.1.0), SHA256 464e762020d198257a07f5f62eb7cbfc287fccbc0a6db788d8068b49844d951e
// Unzip both into one folder and pass it as the first argument. Lakes are drawn on the coarser country outline, so a
// shore can sit a few map units off the coast line; state lines are clipped to the country when drawn.
// We crop to 126W-66W and 50N-23N and scale by 8. Sites are named projects from the companies' own releases, each
// read on 9 December 2026. Coordinates are the town or county named in the release, to about a tenth of a degree.
// Nothing here is a measurement: dots mark places, not size.
// Run: node scripts/outlook-2027-build-map-us.mjs <folder with the unzipped Natural Earth 1:50m files>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const NE = process.argv[2];
if (!NE || !existsSync(join(NE, 'ne_50m_lakes', 'ne_50m_lakes.shp'))) {
  console.error('Pass the folder that holds ne_50m_lakes/ and ne_50m_admin_1_states_provinces_lines/ (see the header).');
  process.exit(1);
}

// A small reader for the two shapefile record types used here: 3 (polyline) and 5 (polygon). Coordinates are
// longitude and latitude (WGS 84, as the .prj files say). Returns one list of rings or lines per record.
function readShp(file) {
  const b = readFileSync(file);
  const out = [];
  for (let o = 100; o < b.length;) {
    const len = b.readInt32BE(o + 4) * 2;
    const r = o + 8;
    const type = b.readInt32LE(r);
    if (type === 3 || type === 5) {
      const np = b.readInt32LE(r + 36), nq = b.readInt32LE(r + 40);
      const parts = Array.from({ length: np }, (_, i) => b.readInt32LE(r + 44 + i * 4));
      const p0 = r + 44 + np * 4;
      const pts = Array.from({ length: nq }, (_, i) => [b.readDoubleLE(p0 + i * 16), b.readDoubleLE(p0 + i * 16 + 8)]);
      out.push(parts.map((s, i) => pts.slice(s, i + 1 < np ? parts[i + 1] : nq)));
    } else out.push([]);
    o = r + len;
  }
  return out;
}
// dBASE attribute table, one object per record, in the same order as the shapes
function readDbf(file) {
  const b = readFileSync(file);
  const n = b.readUInt32LE(4), hl = b.readUInt16LE(8), rl = b.readUInt16LE(10);
  const f = [];
  for (let o = 32; b[o] !== 0x0d; o += 32) f.push({ name: b.toString('latin1', o, o + 11).replace(/\0.*$/, ''), len: b[o + 16] });
  return Array.from({ length: n }, (_, i) => {
    let o = hl + i * rl + 1;
    const r = {};
    for (const x of f) { r[x.name] = b.toString('utf8', o, o + x.len).trim(); o += x.len; }
    return r;
  });
}

const ctx = { window: {} };
vm.runInNewContext(readFileSync('assets/js/nickel/geography.js', 'utf8'), ctx);
const G = ctx.window.NICKEL_GEOGRAPHY;

const LON0 = -126, LON1 = -66, LAT0 = 50, LAT1 = 23, K = 8;
const px = (lon) => (lon + 180) * 960 / 360, py = (lat) => (85 - lat) * 520 / 170;
const X0 = px(LON0), Y0 = py(LAT0), W = (px(LON1) - X0) * K, H = (py(LAT1) - Y0) * K;
const proj = (lon, lat) => [Math.round((px(lon) - X0) * K), Math.round((py(lat) - Y0) * K)];

function crop(path) {
  const subs = path.split('M').filter(Boolean).map((s) => s.replace(/Z$/, '').split('L').map((p) => p.split(',').map(Number)));
  const out = [];
  for (const pts of subs) {
    const t = pts.map(([x, y]) => [Math.round((x - X0) * K), Math.round((y - Y0) * K)]);
    const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]);
    if (Math.max(...xs) < 0 || Math.min(...xs) > W || Math.max(...ys) < 0 || Math.min(...ys) > H) continue;
    const d = t.filter((p, i) => i === 0 || p[0] !== t[i - 1][0] || p[1] !== t[i - 1][1]);
    if (d.length < 3) continue;
    out.push('M' + d.map((p) => p.join(',')).join('L') + 'Z');
  }
  return out.join('');
}

// Lakes and US state lines from Natural Earth 1:50m, projected the same way and kept where they reach the crop
function trace(rings, close) {
  const out = [];
  for (const ring of rings) {
    const t = ring.map(([lon, lat]) => proj(lon, lat));
    const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]);
    if (Math.max(...xs) < 0 || Math.min(...xs) > W || Math.max(...ys) < 0 || Math.min(...ys) > H) continue;
    const d = t.filter((p, i) => i === 0 || p[0] !== t[i - 1][0] || p[1] !== t[i - 1][1]);
    if (d.length < (close ? 3 : 2)) continue;
    out.push('M' + d.map((p) => p.join(',')).join('L') + (close ? 'Z' : ''));
  }
  return out.join('');
}
const lakeShp = readShp(join(NE, 'ne_50m_lakes', 'ne_50m_lakes.shp'));
const lakeDbf = readDbf(join(NE, 'ne_50m_lakes', 'ne_50m_lakes.dbf'));
const lakeNames = [];
const lakes = lakeShp.map((rings, i) => {
  const d = trace(rings, true);
  if (d && lakeDbf[i].name) lakeNames.push(lakeDbf[i].name);
  return d;
}).join('');
const lineShp = readShp(join(NE, 'ne_50m_admin_1_states_provinces_lines', 'ne_50m_admin_1_states_provinces_lines.shp'));
const lineDbf = readDbf(join(NE, 'ne_50m_admin_1_states_provinces_lines', 'ne_50m_admin_1_states_provinces_lines.dbf'));
const states = lineShp.map((lines, i) => (lineDbf[i].ADM0_A3 === 'USA' ? trace(lines, false) : '')).join('');

const main = crop(G.find((g) => g.name === 'United States of America').path);
const neighbours = G.filter((g) => ['Canada', 'Mexico', 'Cuba', 'The Bahamas'].includes(g.name)).map((g) => crop(g.path)).filter(Boolean).join('');

const read = '2026-12-09';
const sources = {
  natural_earth: { label: 'Natural Earth country outlines, public domain', note: 'Copied from assets/js/nickel/geography.js, see the RPT-017 audit' },
  natural_earth_50m: { label: 'Natural Earth 1:50m lakes (5.0.0) and admin 1 boundary lines (5.1.0), public domain', url: 'https://www.naturalearthdata.com/downloads/50m-physical-vectors/', read, note: 'Downloaded from naciscdn.org on 9 December 2026. SHA256 in the header of scripts/outlook-2027-build-map-us.mjs.' },
  microsoft: { label: 'Microsoft On the Issues, Made in Wisconsin: The world\'s most powerful AI datacenter, 18 September 2025', url: 'https://blogs.microsoft.com/on-the-issues/2025/09/18/made-in-wisconsin-the-worlds-most-powerful-ai-datacenter/', read, note: 'Fairwater, Mount Pleasant, Wisconsin. The company planned to bring it online in early 2026.' },
  meta: { label: 'Meta Data Centers, Richland Parish Data Center', url: 'https://datacenters.atmeta.com/richland-parish-data-center/', read, note: 'Announced December 2024. 5 gigawatts of compute capacity for the Hyperion AI cluster. More than $50 billion of data center investment in Louisiana.' },
  amazon: { label: 'Amazon, AWS Project Rainier', url: 'https://www.aboutamazon.com/news/aws/aws-project-rainier-ai-trainium-chips-compute-cluster', read, note: 'Data centers in St. Joseph County, Indiana, one of the Project Rainier sites.' },
  google: { label: 'Google, Google announces new $40 billion investment in Texas, 14 November 2025', url: 'https://blog.google/company-news/inside-google/company-announcements/google-american-innovation-texas/', read, note: '$40 billion in Texas through 2027, including new data center campuses in Armstrong and Haskell Counties.' },
  tsmc: { label: 'TSMC, TSMC Celebrates Continued U.S. Expansion, 4 December 2026', url: 'https://pr.tsmc.com/english/news/3358', read, note: 'Groundbreaking of the fifth advanced fab in Arizona and dedication of the South Campus in Phoenix. 4nm, 3nm, 2nm and A14 planned, with advanced packaging on site.' },
  samsung: { label: 'Samsung Austin Semiconductor, 2025 economic impact report release, October 2026', url: 'https://semiconductor.samsung.com/sas/local-news/samsung-austin-semiconductors-two-campuses-inject-10-9b-into-central-texas-economy-in-2025/', read, note: 'Construction of the Taylor, Texas manufacturing facility progressed through 2025, and the office building opened in the fourth quarter.' },
  micron_ny: { label: 'Micron, Micron Celebrates Official Groundbreaking at New York Megafab Site, 16 January 2026', url: 'https://investors.micron.com/news/press-release/2026/Micron-Celebrates-Official-Groundbreaking-at-New-York-Megafab-Site-01-16-2026/default.aspx', read, note: '$100 billion memory complex in Clay, Onondaga County, New York, with up to four fabs.' },
  micron_id: { label: 'Micron, Idaho expansion page', url: 'https://www.micron.com/us-expansion/id', read, note: 'Two leading-edge memory fabs in Boise, Idaho. ID1 under construction.' },
  skhynix: { label: 'SK hynix Newsroom, groundbreaking for the HBM production base in Indiana, 28 August 2026', url: 'https://news.skhynix.com/en/groundbreaking-ceremony-in-indiana/', read, note: 'Advanced packaging plant for AI memory in West Lafayette, Indiana, ground broken 27 August 2026. Investment of over $4 billion.' },
};

// kind 'dc' is an AI data center campus of one of the four companies in Exhibit 20; 'chip' is a chip or memory plant.
// lx, ly and anchor place the label, in map units from the site.
const sites = [
  { id: 'fairwater', name: 'Microsoft, Wisconsin', commodity: 'dc', kind: 'point', lon: -87.9, lat: 42.7, source: 'microsoft', lx: -20, ly: -18, anchor: 'end' },
  { id: 'hyperion', name: 'Meta, Louisiana', commodity: 'dc', kind: 'point', lon: -91.7, lat: 32.5, source: 'meta', lx: 20, ly: 10 },
  { id: 'rainier', name: 'Amazon, Indiana', commodity: 'dc', kind: 'point', lon: -86.3, lat: 41.6, source: 'amazon', lx: 20, ly: -6 },
  { id: 'armstrong', name: 'Google, Texas', commodity: 'dc', kind: 'point', lon: -101.4, lat: 35.0, source: 'google', lx: 20, ly: -6 },
  { id: 'haskell', name: 'Google, Texas', commodity: 'dc', kind: 'point', lon: -99.7, lat: 33.2, source: 'google', lx: -20, ly: 10, anchor: 'end' },
  { id: 'tsmc', name: 'TSMC, Arizona', commodity: 'chip', kind: 'point', lon: -112.1, lat: 33.8, source: 'tsmc', lx: -20, ly: 10, anchor: 'end' },
  { id: 'taylor', name: 'Samsung, Texas', commodity: 'chip', kind: 'point', lon: -97.4, lat: 30.6, source: 'samsung', lx: 20, ly: 10 },
  { id: 'boise', name: 'Micron, Idaho', commodity: 'chip', kind: 'point', lon: -116.2, lat: 43.5, source: 'micron_id', lx: 20, ly: 10 },
  { id: 'clay', name: 'Micron, New York', commodity: 'chip', kind: 'point', lon: -76.2, lat: 43.2, source: 'micron_ny', lx: 0, ly: -24, anchor: 'middle' },
  { id: 'westlafayette', name: 'SK hynix, Indiana', commodity: 'chip', kind: 'point', lon: -86.9, lat: 40.4, source: 'skhynix', lx: -20, ly: 24, anchor: 'end' },
].map((s) => ({ ...s, xy: proj(s.lon, s.lat) }));

const out = {
  what: 'Crayon map of where the four largest US cloud companies are building AI data centers, and where chip and memory plants are rising, for section 08. Locations only: no size or spending is drawn to scale.',
  crop: { lon: [LON0, LON1], lat: [LAT0, LAT1], scale: K, projection: 'equirectangular, as the source outlines' },
  width: Math.round(W), height: Math.round(H),
  label: 'Crayon map of the United States showing AI data center campuses and chip and memory plants',
  commodities: { dc: 'AI data center', chip: 'Chip or memory plant' },
  north: [1215, 520], // the north arrow sits in the Atlantic, clear of Maine
  land: { main: main, neighbours, lakes, states },
  lake_names: lakeNames,
  sites, sources,
};
writeFileSync('outlook-2027/data/map-us.json', JSON.stringify(out) + '\n');
console.log(`map ${out.width} x ${out.height}, US ${main.length} chars, neighbours ${neighbours.length} chars, lakes ${lakes.length} chars (${lakeNames.length} named), states ${states.length} chars, ${sites.length} sites`);
console.log(lakeNames.join(', '));
