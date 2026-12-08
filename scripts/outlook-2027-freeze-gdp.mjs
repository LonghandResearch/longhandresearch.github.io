// Freezes Indonesia's GDP growth for Outlook 2027 from the owner's Longhand Office data folder into
// outlook-2027/data/indonesia-gdp-2026-12-08.json.
//
// Two series, both checked against BPS before they are written:
// - Annual real GDP growth, 1961 to 2025: World Bank World Development Indicators, NY.GDP.MKTP.KD.ZG,
//   as Longhand Office collected it on 7 December 2026 (.pages-data/macro-context.json, wdi-IDN-gdp).
//   The World Bank takes Indonesia's national accounts from BPS.
// - Quarterly growth on a year earlier, 2026 Q1 to Q3: BPS releases (sources/macro-indonesia-reviewed.json).
// The BPS figures below were read on bps.go.id in the built-in browser on 8 December 2026. The run stops if
// any World Bank or Longhand Office figure differs from BPS by more than rounding to two decimals.
//
// Run from the repository root: node scripts/outlook-2027-freeze-gdp.mjs "<Longhand Office folder>"
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const office = process.argv[2];
if (!office) throw new Error('Give the Longhand Office folder');
const read = (p) => readFileSync(join(office, p), 'utf8');
// Hash with line endings normalised, so the Windows copy and a Git checkout agree
const sha = (text) => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');

const BPS = {
  annual: [
    { year: 2022, value: 5.31, released: '2023-02-06', title: 'Ekonomi Indonesia Tahun 2022 Tumbuh 5,31 Persen', url: 'https://www.bps.go.id/id/pressrelease?keyword=Ekonomi%20Indonesia%20Tahun&year=2023' },
    { year: 2024, value: 5.03, released: '2025-02-05', title: 'Ekonomi Indonesia Tahun 2024 Tumbuh 5,03 Persen (C-to-C)', url: 'https://www.bps.go.id/id/pressrelease?keyword=Ekonomi%20Indonesia%20Tahun&year=2025' },
    { year: 2025, value: 5.11, released: '2026-02-05', title: 'Ekonomi Indonesia Tahun 2025 Tumbuh 5,11 Persen', url: 'https://www.bps.go.id/id/pressrelease/2026/02/05/169697/ekonomi-indonesia-tahun-2025-tumbuh-5-11-persen.html' },
  ],
  quarterly: [
    { period: '2026-Q1', value: 5.61, qoq: -0.77, released: '2026-05-05', url: 'https://www.bps.go.id/en/pressrelease/2026/05/05/2575/indonesia-s-economic-growth-in-q1-2026-was-5-61-percent--y-on-y-.html' },
    { period: '2026-Q2', value: 5.29, qoq: 3.73, released: '2026-08-05', url: 'https://www.bps.go.id/en/pressrelease/2026/08/05/2605/indonesia-s-economic-in-q2-2026-was-5-29-percent--y-on-y-.html' },
    { period: '2026-Q3', value: 5.47, qoq: 1.59, released: '2026-11-05', url: 'https://www.bps.go.id/en/pressrelease/2026/11/05/169700/indonesia-s-economic-growth-in-q3-2026-was-5-47-percent--y-on-y-.html' },
  ],
  // BPS table "[Seri 2010] Laju Pertumbuhan PDB Seri 2010", row C. PRODUK DOMESTIK BRUTO, c-to-c Tahunan,
  // read for each year on 8 December 2026 (table last updated 5 November 2026)
  series2010: {
    url: 'https://www.bps.go.id/id/statistics-table/2/MTA0IzI=/laju-pertumbuhan-pdb-seri-2010.html',
    values: { 2011: 6.17, 2012: 6.03, 2013: 5.56, 2014: 5.01, 2015: 4.88, 2016: 5.03, 2017: 5.07, 2018: 5.17, 2019: 5.02, 2020: -2.07, 2021: 3.70, 2022: 5.31, 2023: 5.05, 2024: 5.03, 2025: 5.11 },
  },
  // Older BPS base years, PRODUK DOMESTIK BRUTO at constant prices, billion rupiah, read on 8 December 2026
  // (tables last updated 15 July 2020). Growth is computed from these levels, each year within its own base.
  levels: [
    { base: 1983, url: 'https://www.bps.go.id/id/statistics-table/2/MTYzMCMy/-seri-1983-pdb-atas-dasar-harga-konstan-menurut-pengeluaran.html',
      values: { 1987: 94517.9, 1988: 99981.4, 1989: 107436.6, 1990: 115217.3, 1991: 123225.2, 1992: 131184.8, 1993: 139707.1 } },
    { base: 1993, url: 'https://www.bps.go.id/id/statistics-table/2/MTYzMiMy/-seri-1993--2--pdb-atas-dasar-harga-konstan-menurut-pengeluaran.html',
      values: { 1993: 329775.8, 1994: 354640.8, 1995: 383792.3, 1996: 413797.9, 1997: 433245.9, 1998: 376374.9, 1999: 379352.5, 2000: 398016.9 } },
    // Quarterly table, the Jumlah (full year) column
    { base: 2000, url: 'https://www.bps.go.id/id/statistics-table/2/MTYzNCMy/-seri-2000--2--pdb-triwulanan-atas-dasar-harga-konstan-menurut-pengeluaran.html',
      values: { 2000: 1389769.9, 2001: 1440405.7, 2002: 1505216.4, 2003: 1577171.3, 2004: 1656516.8, 2005: 1750815.2, 2006: 1847126.7, 2007: 1964327.3, 2008: 2082456.1, 2009: 2178850.4, 2010: 2314458.8 } },
  ],
  // The World Bank differs from the BPS expenditure table in these two years only. The two differences cancel
  // (1990 to 1992 compounds to the same level), so the World Bank's 1991 level sits 0.04% below the table's.
  // The run stops if either difference changes or a new one appears.
  knownDifferences: { 1991: { bps: 6.950, worldBank: 6.912 }, 1992: { bps: 6.459, worldBank: 6.498 } },
  // The Q3 release also prints growth for January to September on the same months of 2025
  cumulativeToQ3: { value: 5.45, released: '2026-11-05', note: 'c-to-c, from the Q3 2026 release abstract' },
};

const ctxText = read('.pages-data/macro-context.json');
const ctx = JSON.parse(ctxText);
const wdi = ctx.series.find((s) => s.id === 'wdi-IDN-gdp');
if (!wdi || wdi.unit !== '% YoY' || wdi.frequency !== 'A') throw new Error('wdi-IDN-gdp missing or changed shape');
const annual = wdi.observations.filter((o) => o.value !== null).map((o) => ({ year: Number(o.date.slice(0, 4)), value: o.value }));

const revText = read('sources/macro-indonesia-reviewed.json');
const rev = JSON.parse(revText).series.find((s) => s.id === 'id-gdp');

const problems = [];
for (const b of BPS.annual) {
  const w = annual.find((a) => a.year === b.year);
  if (!w || Math.abs(w.value - b.value) > 0.005) problems.push(`WDI ${b.year} ${w && w.value} vs BPS ${b.value}`);
}
for (const b of BPS.quarterly) {
  const r = rev.observations.find((o) => o.period === b.period);
  if (!r || r.value !== b.value) problems.push(`Longhand Office ${b.period} ${r && r.value} vs BPS ${b.value}`);
}
for (const [y, v] of Object.entries(BPS.series2010.values)) {
  const w = annual.find((a) => a.year === Number(y));
  if (!w || Math.abs(w.value - v) > 0.005) problems.push(`WDI ${y} ${w && w.value} vs BPS series 2010 ${v}`);
}
const levelGrowth = {};
for (const t of BPS.levels) {
  const ys = Object.keys(t.values).map(Number).sort((a, b) => a - b);
  for (const y of ys.slice(1)) levelGrowth[y] = { base: t.base, pct: (t.values[y] / t.values[y - 1] - 1) * 100 };
}
for (const [y, g] of Object.entries(levelGrowth)) {
  const w = annual.find((a) => a.year === Number(y));
  const known = BPS.knownDifferences[y];
  if (!w) { problems.push(`WDI has no ${y}`); continue; }
  if (known) {
    if (Math.abs(g.pct - known.bps) > 0.0005 || Math.abs(w.value - known.worldBank) > 0.0005) problems.push(`known difference for ${y} changed: BPS ${g.pct.toFixed(3)}, WDI ${w.value}`);
  } else if (Math.abs(w.value - g.pct) > 0.005) problems.push(`WDI ${y} ${w.value} vs BPS ${g.base} levels ${g.pct.toFixed(3)}`);
}
if (annual[0].year !== 1961 || annual[annual.length - 1].year !== 2025 || annual.length !== 65) problems.push('WDI coverage changed');
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

const out = {
  readOn: '2026-12-08',
  note: 'Real GDP growth, percent on the year before. Annual from the World Bank, which takes the national accounts from BPS. Quarterly 2026 from BPS releases. Every BPS figure listed under checks was read on bps.go.id on 8 December 2026.',
  annual: {
    source: 'World Bank, World Development Indicators, NY.GDP.MKTP.KD.ZG (GDP growth, annual %), Indonesia',
    sourceUrl: wdi.sourceUrl,
    retrievedAt: wdi.retrievedAt,
    collectedBy: 'Longhand Office, .pages-data/macro-context.json, series wdi-IDN-gdp',
    fileSha256: sha(ctxText),
    rows: annual.map((a) => [a.year, Number(a.value.toFixed(4))]),
  },
  quarterly2026: {
    source: 'BPS, Berita Resmi Statistik on quarterly GDP',
    rows: BPS.quarterly.map((b) => ({ period: b.period, yoyPct: b.value, qoqPct: b.qoq, released: b.released, url: b.url })),
    cumulativeToQ3Pct: BPS.cumulativeToQ3.value,
    collectedBy: 'Longhand Office, sources/macro-indonesia-reviewed.json, series id-gdp',
    fileSha256: sha(revText),
  },
  checks: {
    worldBankAgainstBps: BPS.annual.map((b) => ({ ...b, worldBank: Number(annual.find((a) => a.year === b.year).value.toFixed(3)) })),
    longhandOfficeQuarterlyAgainstBps: 'All three quarters equal the BPS release pages.',
    worldBankAgainstBpsSeries2010: { url: BPS.series2010.url, years: '2011 to 2025', result: 'every year equal to two decimals', bps: BPS.series2010.values },
    worldBankAgainstBpsLevels: {
      years: '1988 to 2010',
      result: 'equal to two decimals in every year except 1991 and 1992',
      tables: BPS.levels.map((t) => ({ base: t.base, url: t.url, levels: t.values })),
      growthPct: Object.fromEntries(Object.entries(levelGrowth).map(([y, g]) => [y, Number(g.pct.toFixed(3))])),
      knownDifferences: BPS.knownDifferences,
    },
    notChecked: 'World Bank figures for 1961 to 1987 were not compared with BPS. They are not used in the test.',
  },
};
writeFileSync(new URL('../outlook-2027/data/indonesia-gdp-2026-12-08.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`froze ${annual.length} annual rows (${annual[0].year} to ${annual[annual.length - 1].year}) and ${BPS.quarterly.length} quarters; WDI matches BPS for 1988 to 2025 except the two known differences in 1991 and 1992, and the quarters match BPS`);
