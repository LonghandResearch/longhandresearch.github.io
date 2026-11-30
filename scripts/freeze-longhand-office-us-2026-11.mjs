// Freezes the US closes the November 2026 monthly uses from the owner's Longhand Office price history
// (Yahoo Finance data, unadjusted closes) into weekly/sources-2026-11/longhand-office-us.csv.
// Run from the repository root: node scripts/freeze-longhand-office-us-2026-11.mjs "<Longhand Office folder>"
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const office = process.argv[2];
const END = '2026-11-30'; // the last trading day of November
if (!office) throw new Error('Give the Longhand Office folder');
// The 30 Dow members, found by matching the sum of their prices to FRED's DJIA each day (see build-us-2026-11.mjs),
// the large technology names, and the funds used for size and sectors.
const dow = 'AAPL AMGN AMZN AXP BA CAT CRM CSCO CVX DIS GOOGL GS HD HON IBM JNJ JPM KO MCD MMM MRK MSFT NKE NVDA PG SHW TRV UNH V WMT'.split(' ');
const mega = ['META', 'TSLA', 'AVGO'];
const funds = ['SPY', 'QQQ', 'DIA', 'IWM', 'XLB', 'XLE', 'XLF', 'XLK', 'XLP', 'XLRE', 'XLU', 'XLV', 'XLY'];
const lines = ['date,ticker,close'];
for (const t of [...dow, ...mega, ...funds]) {
  const h = JSON.parse(readFileSync(join(office, '.pages-data', 'history', `US-${t}.json`), 'utf8'));
  for (const r of h.rows) if (r.date >= '2026-10-01' && r.date <= END && r.complete !== false) lines.push(`${r.date},${t},${r.rawClose.toFixed(4)}`);
}
writeFileSync(new URL('../weekly/sources-2026-11/longhand-office-us.csv', import.meta.url), lines.join('\n') + '\n');
console.log(`froze ${lines.length - 1} closes for ${dow.length + mega.length + funds.length} tickers`);

// The S&P 500 basket: every stock in the eleven SPDR sector funds (spdr-holdings.csv), with its closes on
// 30 October and 30 November and its shares outstanding where Longhand Office has them. Members without a price
// history keep their current market value, so the basket's coverage of the index can be measured.
const holdings = readFileSync(new URL('../weekly/sources-2026-11/spdr-holdings.csv', import.meta.url), 'utf8').trim().split(/\r?\n/).slice(1)
  .map((l) => { const c = l.match(/("([^"]*)"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, '').replace(/^"|"$/g, '')); return { fund: c[0], ticker: c[1] }; });
const fundamentals = Object.fromEntries(JSON.parse(readFileSync(join(office, '.pages-data', 'fundamentals.json'), 'utf8')).records.filter((r) => r.market === 'US').map((r) => [r.ticker, r]));
const basket = ['ticker,fund,close20261030,close20261130,sharesOutstanding,marketCapNow'];
for (const h of holdings) {
  const t = h.ticker.replace('.', '-'), f = fundamentals[t];
  let c0 = '', c1 = '';
  try {
    const rows = Object.fromEntries(JSON.parse(readFileSync(join(office, '.pages-data', 'history', `US-${t}.json`), 'utf8')).rows.map((r) => [r.date, r.rawClose]));
    if (rows['2026-10-30'] && rows[END]) { c0 = rows['2026-10-30'].toFixed(4); c1 = rows[END].toFixed(4); }
  } catch { /* no price history for this member */ }
  basket.push([h.ticker, h.fund, c0, c1, c0 && f?.sharesOutstanding ? f.sharesOutstanding : '', f?.marketCap ?? ''].join(','));
}
writeFileSync(new URL('../weekly/sources-2026-11/longhand-office-basket.csv', import.meta.url), basket.join('\n') + '\n');
console.log(`basket file: ${basket.length - 1} members, ${basket.filter((l) => /,\d+(\.\d+)?,\d+(\.\d+)?,\d+,/.test(l)).length} with closes and shares`);
