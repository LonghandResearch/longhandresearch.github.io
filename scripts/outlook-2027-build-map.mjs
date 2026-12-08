// Builds outlook-2027/data/map-indonesia.json, the drawing data for the crayon map in section 06.
// Outlines: Natural Earth public-domain country shapes already in the repo (assets/js/nickel/geography.js,
// equirectangular 960 x 520, +/-85 latitude; see the RPT-017 audit for the download and its SHA256).
// We crop to 94E-142E and 7N-11.5S, scale by 10 so the drawing works in whole units, and drop
// sub-shapes that fall outside the crop. Sites carry their own sources. Nothing here is a measurement:
// points mark named operations, province labels mark the largest producing provinces.
// Run: node scripts/outlook-2027-build-map.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = { window: {} };
vm.runInNewContext(readFileSync('assets/js/nickel/geography.js', 'utf8'), ctx);
const G = ctx.window.NICKEL_GEOGRAPHY;

const LON0 = 94, LON1 = 142, LAT0 = 7, LAT1 = -11.5, K = 10;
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
    // drop repeated points left by rounding
    const d = t.filter((p, i) => i === 0 || p[0] !== t[i - 1][0] || p[1] !== t[i - 1][1]);
    if (d.length < 3) continue;
    out.push('M' + d.map((p) => p.join(',')).join('L') + 'Z');
  }
  return out.join('');
}

const NEIGHBOURS = ['Malaysia', 'Brunei', 'East Timor', 'Papua New Guinea', 'Philippines', 'Australia', 'Thailand', 'Vietnam', 'Cambodia', 'Singapore'];
const indonesia = crop(G.find((g) => g.name === 'Indonesia').path);
const neighbours = G.filter((g) => NEIGHBOURS.includes(g.name)).map((g) => crop(g.path)).filter(Boolean).join('');

const sources = {
  natural_earth: { label: 'Natural Earth 1:50m country outlines, public domain', note: 'Copied from assets/js/nickel/geography.js, see the RPT-017 audit' },
  imip: { label: 'IMIP, industrial park FAQ', url: 'https://imip.co.id/helpie_faq/', read: '2026-12-09', note: 'Bahodopi, Morowali, Central Sulawesi. Via the nickel study data, assets/js/nickel/industry-data.js' },
  iwip: { label: 'IWIP, park profile', url: 'https://iwip.co.id/tentang-iwip/', read: '2026-12-09', note: 'Lelilef, Weda, Central Halmahera, North Maluku. Via the nickel study data' },
  obi: { label: 'Badan Geologi, Maluku metallogenic belts', url: 'https://geologi.esdm.go.id/index.php/media-center/jalur-metalogeni-indonesia-apa-kenapa-dan-bagaimana-sebarannya-bagian-empat', read: '2026-12-09', note: 'Nickel laterites and HPAL on Obi. Via the nickel study data' },
  sorowako: { label: 'ESDM, Sorowako mine and processing visit, 14 August 2022', url: 'https://www.esdm.go.id/id/media-center/arsip-berita/tinjau-tambang-nikel-di-sorowako-menteri-esdm-minta-industri-turunan-nikel-ditingkatkan', read: '2026-12-09', note: 'Via the nickel study data' },
  fcx: { label: 'Freeport-McMoRan, Indonesia operations', url: 'https://www.fcx.com/operations/indonesia', read: '2026-12-08', note: 'Grasberg minerals district, province of Papua as the FCX page gives it, now in Central Papua province since 2022, copper and gold' },
  amman: { label: 'AMMAN, Who we are', url: 'https://www.amman.co.id/who-we-are', read: '2026-12-08', note: 'Batu Hijau mine, island of Sumbawa, copper and gold' },
  bp_tangguh: { label: 'bp Indonesia, press release on the expanded Tangguh LNG, notes to editors', url: 'https://www.bp.com/en_id/indonesia/home/news/press-releases/bp-ships-first-cargo-from-indonesias-expanded-tangguh-lng-facility.html', read: '2026-12-08', note: 'Teluk Bintuni Regency, Papua Barat Province' },
  bps_palm: { label: 'BPS, Produksi Tanaman Perkebunan Menurut Provinsi dan Jenis Tanaman, 2024, updated 27 August 2026', url: 'https://www.bps.go.id/id/statistics-table/2/MjU2NiMy/produksi-tanaman-perkebunan-menurut-provinsi-dan-jenis-tanaman.html', read: '2026-12-08', note: 'Palm oil 2024, thousand tonnes: Riau 9,136.10, Central Kalimantan 7,458.14, the two largest of 38 provinces (Indonesia 45,436.20)' },
  coal_esdm: { label: 'Katadata, 9 July 2026, citing Ministry of Energy and Mineral Resources data', url: 'https://katadata.co.id/ekonomi-hijau/investasi-hijau/6a4f309b4a96e/pemadaman-bergilir-kalimantan-ironi-krisis-listrik-di-lumbung-batu-bara', read: '2026-12-08', note: 'Coal 2024: East Kalimantan 368 Mt, South Kalimantan 237 Mt, the largest producers. The Ditjen Minerba release of 9 July 2025 gives the same two figures but its site was under maintenance on 8 December 2026, so it was not reopened. Single reputable outlet for the province split, named as such on the page.' },
};

// kind: 'point' is a named operation at its coordinates; 'province' is a label set inside the province.
// lx, ly and anchor place the label, in map units from the site.
const sites = [
  { id: 'morowali', name: 'Morowali', commodity: 'nickel', kind: 'point', lon: 122.2, lat: -2.8, source: 'imip', lx: 22, ly: 40 },
  { id: 'sorowako', name: 'Sorowako', commodity: 'nickel', kind: 'point', lon: 121.3, lat: -2.5, source: 'sorowako', lx: 0, ly: -26, anchor: 'middle' },
  { id: 'weda', name: 'Weda Bay', commodity: 'nickel', kind: 'point', lon: 127.9, lat: 0.4, source: 'iwip', lx: 22, ly: -4 },
  { id: 'obi', name: 'Obi', commodity: 'nickel', kind: 'point', lon: 127.6, lat: -1.5, source: 'obi', lx: -22, ly: 12, anchor: 'end' },
  { id: 'grasberg', name: 'Grasberg', commodity: 'coppergold', kind: 'point', lon: 137.12, lat: -4.05, source: 'fcx', lx: 0, ly: 48, anchor: 'middle' },
  { id: 'batuhijau', name: 'Batu Hijau', commodity: 'coppergold', kind: 'point', lon: 116.87, lat: -8.97, source: 'amman', lx: 0, ly: 46, anchor: 'middle' },
  { id: 'tangguh', name: 'Tangguh LNG', commodity: 'gas', kind: 'point', lon: 133.13, lat: -2.43, source: 'bp_tangguh', lx: -24, ly: 48, anchor: 'middle' },
  { id: 'kaltim', name: 'East Kalimantan', commodity: 'coal', kind: 'province', lon: 116.4, lat: 0.9, source: 'coal_esdm', lx: 0, ly: 12, anchor: 'middle' },
  { id: 'kalsel', name: 'South Kalimantan', commodity: 'coal', kind: 'province', lon: 115.4, lat: -2.75, source: 'coal_esdm', lx: 0, ly: 82, anchor: 'middle' },
  { id: 'riau', name: 'Riau', commodity: 'palm', kind: 'province', lon: 101.7, lat: 0.35, source: 'bps_palm', lx: 0, ly: 12, anchor: 'middle' },
  { id: 'kalteng', name: 'Central Kalimantan', commodity: 'palm', kind: 'province', lon: 113.4, lat: -1.45, source: 'bps_palm', lx: -48, ly: 72, anchor: 'end' },
].map((s) => ({ ...s, xy: proj(s.lon, s.lat) }));

const out = {
  what: 'Crayon map of where Indonesia mines, drills and grows the commodities in section 06. Locations only: no output is measured or drawn to scale.',
  crop: { lon: [LON0, LON1], lat: [LAT0, LAT1], scale: K, projection: 'equirectangular, as the source outlines' },
  width: Math.round(W), height: Math.round(H),
  commodities: { nickel: 'Nickel', coal: 'Coal', palm: 'Palm oil', coppergold: 'Copper and gold', gas: 'Gas (LNG)' },
  label: 'Crayon map of Indonesia showing where nickel, coal, palm oil, copper and gold, and gas are produced',
  land: { main: indonesia, neighbours },
  sites, sources,
};
writeFileSync('outlook-2027/data/map-indonesia.json', JSON.stringify(out) + '\n');
console.log(`map ${out.width} x ${out.height}, Indonesia ${indonesia.length} chars, neighbours ${neighbours.length} chars, ${sites.length} sites`);
