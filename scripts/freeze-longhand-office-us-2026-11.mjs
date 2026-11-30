// Freezes the US closes the November 2026 monthly uses from the owner's Longhand Office price history
// (Yahoo Finance data, unadjusted closes) into weekly/sources-2026-11/longhand-office-us.csv.
// Run from the repository root: node scripts/freeze-longhand-office-us-2026-11.mjs "<Longhand Office folder>"
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const office = process.argv[2];
if (!office) throw new Error('Give the Longhand Office folder');
// The 30 Dow members, found by matching the sum of their prices to FRED's DJIA each day (see build-us-2026-11.mjs),
// the large technology names, and the funds used for size and sectors.
const dow = 'AAPL AMGN AMZN AXP BA CAT CRM CSCO CVX DIS GOOGL GS HD HON IBM JNJ JPM KO MCD MMM MRK MSFT NKE NVDA PG SHW TRV UNH V WMT'.split(' ');
const mega = ['META', 'TSLA', 'AVGO'];
const funds = ['SPY', 'QQQ', 'DIA', 'IWM', 'XLB', 'XLE', 'XLF', 'XLK', 'XLP', 'XLRE', 'XLU', 'XLV', 'XLY'];
const lines = ['date,ticker,close'];
for (const t of [...dow, ...mega, ...funds]) {
  const h = JSON.parse(readFileSync(join(office, '.pages-data', 'history', `US-${t}.json`), 'utf8'));
  for (const r of h.rows) if (r.date >= '2026-10-01' && r.date <= '2026-11-27' && r.complete !== false) lines.push(`${r.date},${t},${r.rawClose.toFixed(4)}`);
}
writeFileSync(new URL('../weekly/sources-2026-11/longhand-office-us.csv', import.meta.url), lines.join('\n') + '\n');
console.log(`froze ${lines.length - 1} closes for ${dow.length + mega.length + funds.length} tickers`);
