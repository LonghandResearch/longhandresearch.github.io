"""Freezes the stock holdings of the eleven Select Sector SPDR funds (XLB, XLC, XLE, XLF, XLI, XLK, XLP, XLRE,
XLU, XLV, XLY) into weekly/sources-2026-11/spdr-holdings.csv. Together the eleven funds hold the S&P 500 split by
sector, so the file gives each member's sector. Cash, currency and futures lines are dropped.

Input: a folder with State Street's daily holdings files, holdings-daily-us-en-<fund>.xlsx saved as <fund>.xlsx,
from https://www.ssga.com/us/en/intermediary/library-content/products/fund-data/etfs/us/holdings-daily-us-en-<fund>.xlsx
Run from the repository root: python -I scripts/freeze-spdr-holdings-2026-11.py <folder>
"""
import sys, csv, glob, os, hashlib
import openpyxl

folder = sys.argv[1]
out = []
for path in sorted(glob.glob(os.path.join(folder, '*.xlsx'))):
    fund = os.path.basename(path)[:-5].upper()
    rows = list(openpyxl.load_workbook(path, read_only=True).active.iter_rows(values_only=True))
    as_of = rows[2][1].replace('As of ', '')
    head = next(i for i, r in enumerate(rows) if r[0] == 'Name')
    for r in rows[head + 1:]:
        name, ticker, weight, shares = r[0], r[1], r[4], r[6]
        if not ticker or weight is None or not str(ticker).replace('.', '').isalpha() or not str(ticker).isupper():
            continue
        # Cash and currency lines have the ticker "-" and futures carry digits, so the ticker test above drops
        # them. No filter on names: a name filter on "DOLLAR" once dropped Dollar General and Dollar Tree.
        out.append([fund, ticker, name, weight, shares, as_of])
    print(fund, as_of, hashlib.sha256(open(path, 'rb').read()).hexdigest())
with open('weekly/sources-2026-11/spdr-holdings.csv', 'w', newline='\n', encoding='utf-8') as f:
    w = csv.writer(f, lineterminator='\n')
    w.writerow(['fund', 'ticker', 'name', 'weight', 'sharesHeld', 'asOf'])
    w.writerows(out)
print(len(out), 'stocks')
