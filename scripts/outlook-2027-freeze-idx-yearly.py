"""Freeze IDX's own yearly index returns for 2024 and 2025 into outlook-2027/data/idx-yearly-statistics-2024-2025.json.

Source: IDX Yearly Statistics (equity), 2024 revised edition and 2025 edition, printed page 23, "Index
Performance Report - Headline & Sector". The owner downloaded both books in Chrome. The 1Y column is IDX's
calendar year price return, printed to two decimals, so it replaces our compounding of the fact sheets'
two-decimal monthly returns, which drifts in the second decimal.

The text layer of this page is clean and was checked against the page rendered as an image on 8 December 2026.

Usage: python -I scripts/outlook-2027-freeze-idx-yearly.py "<folder with ys_equity_24_r.pdf and ys_equity_25.pdf>"
"""
import hashlib
import json
import re
import sys
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'outlook-2027' / 'data' / 'idx-yearly-statistics-2024-2025.json'
BOOKS = {2024: 'ys_equity_24_r.pdf', 2025: 'ys_equity_25.pdf'}
CODES = ['COMPOSITE', 'LQ45', 'IDX30', 'IDXENERGY', 'IDXBASIC', 'IDXINDUST', 'IDXNONCYC', 'IDXCYCLIC',
         'IDXHEALTH', 'IDXFINANCE', 'IDXPROPERT', 'IDXTECHNO', 'IDXINFRA', 'IDXTRANS']
PCT = re.compile(r'^-?\d[\d,]*\.\d+%$')


def read(path):
    doc = pymupdf.open(path)
    page = doc[24]
    lines = [s.strip() for s in page.get_text().split('\n')]
    if 'INDEX PERFORMANCE REPORT - HEADLINE & SECTOR' not in lines:
        raise SystemExit(f'{path.name}: page 25 is not the index performance report')
    rows = {}
    for i, s in enumerate(lines):
        if s in CODES and s not in rows:
            # code, name, stock count, then 1Y 3Y 5Y 10Y volatility
            vals = lines[i + 3:i + 8]
            def num(v):
                return None if v == '-' else float(v.rstrip('%').replace(',', ''))
            if not PCT.match(vals[0]):
                raise SystemExit(f'{path.name}: {s} 1Y is {vals[0]!r}')
            rows[s] = {'name': lines[i + 1], 'stocks': int(lines[i + 2]), 'oneYearPct': num(vals[0]),
                       'threeYearPct': num(vals[1]), 'fiveYearPct': num(vals[2]), 'tenYearPct': num(vals[3])}
    missing = [c for c in CODES if c not in rows]
    if missing:
        raise SystemExit(f'{path.name}: missing {missing}')
    return rows


def main():
    folder = Path(sys.argv[1])
    out = {
        'source': 'IDX Yearly Statistics (equity), printed page 23, Index Performance Report - Headline & Sector',
        'readOn': '2026-12-08',
        'method': 'Text layer of PDF page 25, checked against the page image. 1Y is the calendar year price return.',
        'years': {},
    }
    for year, name in BOOKS.items():
        path = folder / name
        out['years'][str(year)] = {
            'file': name, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'pdfPage': 25, 'printedPage': 23,
            'indices': read(path),
        }
    OUT.write_text(json.dumps(out, indent=1) + '\n', encoding='utf-8', newline='\n')
    for y, v in out['years'].items():
        print(y, {k: r['oneYearPct'] for k, r in v['indices'].items()})


if __name__ == '__main__':
    main()
