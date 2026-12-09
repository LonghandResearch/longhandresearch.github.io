"""Freeze the Kenneth French 12 industry portfolios for the Outlook 2027 sector section.

Reads the two files as downloaded from the Kenneth R. French Data Library, unchanged:
- 12_Industry_Portfolios_CSV.zip
  https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/ftp/12_Industry_Portfolios_CSV.zip
- Siccodes12.zip, the industry definitions
  https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/ftp/Siccodes12.zip

and writes outlook-2027/data/french-industries-2026-10.json with the value weighted monthly returns,
the value weighted annual returns (kept for a check), the latest firm counts and the industry names.
Returns include dividends. Each stock is assigned to an industry by its four digit SIC code at the end
of June, so these are SIC industries, not GICS sectors.

Standard library only, so it can run in isolated mode on the downloaded files:
  python -I scripts/outlook-2027-freeze-french.py <folder with the two zips> <repo root>
"""
import csv
import hashlib
import io
import json
import re
import sys
import zipfile
from pathlib import Path

src, root = Path(sys.argv[1]), Path(sys.argv[2])
port_zip, sic_zip = src / '12_Industry_Portfolios_CSV.zip', src / 'Siccodes12.zip'


def sha(b):
    return hashlib.sha256(b).hexdigest()


raw = zipfile.ZipFile(port_zip).read('12_Industry_Portfolios.csv')
text = raw.decode('latin-1')
lines = text.splitlines()
vintage = re.search(r'created using the (\d{6}) CRSP database', lines[0]).group(1)


def section(title):
    i = next(k for k, l in enumerate(lines) if l.strip() == title)
    header = [h.strip() for h in lines[i + 1].split(',')][1:]
    rows = []
    for l in lines[i + 2:]:
        if not l.strip() or not re.match(r'^\s*\d{4}', l):
            break
        cells = [c.strip() for c in next(csv.reader(io.StringIO(l)))]
        vals = [float(c) for c in cells[1:]]
        if any(v in (-99.99, -999.0) for v in vals):
            raise SystemExit(f'Missing value in {title} {cells[0]}')
        rows.append([cells[0]] + vals)
    return header, rows


codes, monthly = section('Average Value Weighted Returns -- Monthly')
codes_a, annual = section('Average Value Weighted Returns -- Annual')
codes_n, firms = section('Number of Firms in Portfolios')
assert codes == codes_a == codes_n, 'Column order differs between sections'

sic_raw = zipfile.ZipFile(sic_zip).read('Siccodes12.txt')
names = {}
for l in sic_raw.decode('latin-1').splitlines():
    m = re.match(r'^\s*(\d+)\s+([A-Za-z]+)\s+(.+)$', l)
    if m and m.group(2) in codes:
        names[m.group(2)] = m.group(3).strip()
assert set(names) == set(codes), f'Definitions do not cover every industry: {set(codes) - set(names)}'

monthly_rows = [[f'{r[0][:4]}-{r[0][4:]}'] + r[1:] for r in monthly]
payload = {
    'source': 'Kenneth R. French Data Library, 12 Industry Portfolios, value weighted returns',
    'urls': {
        'portfolios': 'https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/ftp/12_Industry_Portfolios_CSV.zip',
        'definitions': 'https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/ftp/Siccodes12.zip',
        'detail': 'https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/Data_Library/det_12_ind_port.html',
    },
    'downloaded': '2026-12-09',
    'crspVintage': vintage,
    'sha256': {'portfoliosZip': sha(port_zip.read_bytes()), 'portfoliosCsv': sha(raw), 'definitionsZip': sha(sic_zip.read_bytes())},
    'construction': 'Each NYSE, AMEX and NASDAQ stock is assigned to an industry at the end of June of year t by its four digit SIC code, and returns run from July of t to June of t+1 (French, detail page). Returns include dividends, in percent.',
    'industries': [{'code': c, 'definition': names[c]} for c in codes],
    'monthlyValueWeightedPct': {'columns': ['month'] + codes, 'rows': monthly_rows},
    'annualValueWeightedPct': {'columns': ['year'] + codes, 'rows': annual},
    'firmsLatestMonth': {'month': monthly_rows[-1][0], 'counts': dict(zip(codes, [int(v) for v in firms[-1][1:]]))},
}
out = root / 'outlook-2027' / 'data' / f'french-industries-{monthly_rows[-1][0]}.json'
out.write_text(json.dumps(payload, separators=(',', ':')) + '\n', encoding='utf-8')
print('wrote', out, len(monthly_rows), 'months', monthly_rows[0][0], 'to', monthly_rows[-1][0], 'annual', annual[0][0], 'to', annual[-1][0])
