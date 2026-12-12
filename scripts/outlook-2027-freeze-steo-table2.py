"""Copy the crude oil rows of Table 2 from the EIA's Short-Term Energy Outlook.

STEO_m.xlsx carries months only. The EIA prints its quarterly and annual averages in Table 2 of the
outlook itself, and they are not the simple mean of the months in the spreadsheet. For 2027 the
twelve monthly Brent forecasts of the December 2026 release average 85.17, while Table 2 prints
85.00. The report quotes the EIA's own figure, so this script copies Table 2 as printed.

Usage (any Python with PyMuPDF):
    python -I scripts/outlook-2027-freeze-steo-table2.py <raw folder>/eia_steo_pdf/dec26.pdf \
        outlook-2027/data/eia-steo-2026-12-table2.json

Source: https://www.eia.gov/outlooks/steo/archives/dec26.pdf, downloaded on 12 December 2026.
Rules: values are copied, never adjusted. The script stops if the layout is not the one it expects.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

import pymupdf

PDF = Path(sys.argv[1])
OUT = Path(sys.argv[2])
URL = 'https://www.eia.gov/outlooks/steo/archives/dec26.pdf'
READ_ON = '2026-12-12'
ROWS = {'wti': 'West Texas Intermediate Spot Average', 'brent': 'Brent Spot Average'}

doc = pymupdf.open(PDF)
found = [(i, p.get_text()) for i, p in enumerate(doc) if 'Table 2.  Energy Prices' in p.get_text() and ROWS['brent'] in p.get_text()]
if len(found) != 1:
    raise SystemExit(f'expected one Table 2 page, found {len(found)}')
page, text = found[0]
release = re.search(r'Short-Term Energy Outlook - (\w+ \d{4})', text).group(1)
modelled = re.search(r'completed modeling and analysis for this report on (\w+ \d{1,2}, \d{4})', text).group(1)
lines = [x.strip() for x in text.split('\n')]

# The text layer lists the twelve quarter labels, then the three years, before the first row.
head = lines[:15]
if head[:12] != ['Q1', 'Q2', 'Q3', 'Q4'] * 3 or head[12:15] != ['2025', '2026', '2027']:
    raise SystemExit(f'unexpected Table 2 header: {head}')
cols = [f'{y}Q{q}' for y in (2025, 2026, 2027) for q in (1, 2, 3, 4)] + ['2025', '2026', '2027']


def row(label):
    i = next(j for j, x in enumerate(lines) if x.startswith(label))
    vals = [float(x) for x in lines[i + 1:i + 16]]
    if len(vals) != 15:
        raise SystemExit(f'{label}: {len(vals)} values')
    return dict(zip(cols, vals))


out = {
    'source': f'US Energy Information Administration, Short-Term Energy Outlook, {release}, Table 2. Energy Prices',
    'url': URL,
    'file': PDF.name,
    'sha256': hashlib.sha256(PDF.read_bytes()).hexdigest(),
    'pdfPage': page + 1,
    'release': release,
    'modellingCompleted': modelled,
    'readOn': READ_ON,
    'unit': '$/bbl, spot average',
    'note': 'Copied as printed. 2025 and the first three quarters of 2026 are history. The fourth quarter of 2026 and the year 2026 '
            'include the December forecast, and 2027 is forecast. The quarterly and annual figures are the EIA\'s own and are not '
            'simple means of the monthly figures in STEO_m.xlsx.',
    'rows': {k: row(v) for k, v in ROWS.items()},
}
OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
for k, v in out['rows'].items():
    print(k, v)
print('page', page + 1, release, 'modelled', modelled, 'wrote', OUT)
