"""Rebuild the hyperscaler capex quarters in outlook-2027/data/ai-cyber-2026-12-08.json from EDGAR.

Usage (run with python -I, passing the folder that holds the four companyconcept files):
    python -I scripts/outlook-2027-freeze-ai.py <edgar-folder> [--write]

Each file is SEC EDGAR's companyconcept JSON for one company, fetched from
https://data.sec.gov/api/xbrl/companyconcept/CIK<cik>/us-gaap/<concept>.json
with a generic User-Agent. Cash-flow lines are reported year to date, so a quarter is the
year-to-date value at its end minus the year-to-date value at the previous quarter end that
shares the same fiscal-year start. For every (start, end) pair the latest filed 10-Q or 10-K
value wins, so restatements replace first prints.

Without --write the script only compares the rebuilt quarters with the frozen arrays and
exits 1 on any difference. With --write it replaces the arrays and the four-company totals.
"""
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'outlook-2027' / 'data' / 'ai-cyber-2026-12-08.json'
COMPANIES = ['MSFT', 'GOOGL', 'AMZN', 'META']


def months(a, b):
    da, db = date.fromisoformat(a), date.fromisoformat(b)
    return (db.year - da.year) * 12 + db.month - da.month + (1 if db.day >= da.day - 3 else 0)


def quarters(concept_file, concept):
    doc = json.loads(Path(concept_file).read_text(encoding='utf-8'))
    if doc.get('tag') != concept:
        raise SystemExit(f'{concept_file}: expected {concept}, found {doc.get("tag")}')
    latest = {}
    for row in doc['units']['USD']:
        if row.get('form') not in ('10-Q', '10-K', '10-Q/A', '10-K/A') or 'start' not in row:
            continue
        key = (row['start'], row['end'])
        if key not in latest or row['filed'] > latest[key]['filed']:
            latest[key] = row
    by_start = {}
    for (start, end), row in latest.items():
        span = months(start, end)
        if span in (3, 6, 9, 12):
            by_start.setdefault(start, {})[end] = (span, row['val'])
    out = {}
    for start, ends in by_start.items():
        prev_val, prev_span = 0, 0
        for end in sorted(ends):
            span, val = ends[end]
            if span != prev_span + 3:
                prev_val, prev_span = val, span
                continue
            out[end[:7]] = round((val - prev_val) / 1e6)
            prev_val, prev_span = val, span
        # a first quarter is its own year to date
        for end, (span, val) in ends.items():
            if span == 3:
                out[end[:7]] = round(val / 1e6)
    return out


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    folder = Path(sys.argv[1])
    write = '--write' in sys.argv
    data = json.loads(DATA.read_text(encoding='utf-8'))
    hc = data['hyperscalerCapexFilings']
    rebuilt, diffs = {}, []
    for c in COMPANIES:
        q = quarters(folder / f'{c}.json', hc['concepts'][c])
        series = []
        for label in hc['quarters']:
            if label not in q:
                raise SystemExit(f'{c}: no quarter ending {label} in the filings')
            series.append(q[label])
        rebuilt[c] = series
        for label, old, new in zip(hc['quarters'], hc[c], series):
            if old != new:
                diffs.append(f'{c} {label}: frozen {old}, filings {new}')
    totals = {}
    for i, label in enumerate(hc['quarters']):
        y = label[:4]
        totals[y] = totals.get(y, 0) + sum(rebuilt[c][i] for c in COMPANIES)
    print('four-company totals by year:', totals)
    if diffs:
        print('\n'.join(diffs))
    else:
        print(f'all {len(hc["quarters"]) * len(COMPANIES)} quarters match the frozen file')
    if write:
        for c in COMPANIES:
            hc[c] = rebuilt[c]
        hc['fourCompanyByYear'] = totals
        DATA.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
        print('written')
    elif diffs:
        sys.exit(1)


if __name__ == '__main__':
    main()
