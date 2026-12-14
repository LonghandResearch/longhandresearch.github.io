"""Read the monthly return tables out of IDX index fact sheets (October 2026 editions).

The owner downloaded the sheets from idx.co.id (Data Pasar, Laporan Statistik, Fact Sheet Indeks)
into a local folder. This script reads them from there and writes
outlook-2027/data/idx-factsheets-2026-10.json. The PDFs themselves are not committed.

How a sheet is read
  Page 1 carries a heat map of monthly returns (rows are years, columns JAN to DEC) and a row of
  calendar-year returns for the sheet's own index, the JCI and one peer. The text layer holds every
  number with its position, so the grid is rebuilt from coordinates rather than typed from an image.
  Empty cells are not empty in the text layer: they hold "0.00%" printed in the cell's own grey
  (#f2f2f2). Those are treated as missing, never as a zero return.
  Page 3 prints the month-end closes for the previous month, the current month and the previous
  year end, with the month-to-date and year-to-date changes to two decimals.

The October 2026 cell of the heat map is blank on these sheets, so October is taken from page 3's
month-to-date change. Every number is checked before it is written:
  1. each full calendar year: monthly returns compounded against the printed calendar-year return;
  2. 2026: January to September compounded against the September close over the December 2025 close,
     and January to October against the printed year-to-date change;
  3. the JCI row on every sheet against the composite sheet, and the LQ45 row against the LQ45 sheet.
The script stops if any check fails.

November 2026 is not on any fact sheet yet. It is added for November alone, from the closes our weekly
edition already read: IDX Daily Statistics for 30 November (weekly/idx-day-2026-11-30.json) over the
fact sheet's 30 October close. Before that, every fact sheet October return is checked against page 18
of IDX's October monthly statistics, and the IHSG and LQ45 October closes against its page 1
(weekly/idx-monthly-2026-10.json).

Usage: python scripts/outlook-2027-idx-factsheets.py "C:/Users/user/Downloads/For outlook 2027"
"""
import hashlib
import json
import re
import sys
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'outlook-2027' / 'data' / 'idx-factsheets-2026-10.json'
DAY_NOV30 = ROOT / 'weekly' / 'idx-day-2026-11-30.json'
MONTHLY_OCT = ROOT / 'weekly' / 'idx-monthly-2026-10.json'
# Names on page 18 of IDX's October monthly statistics, as weekly/idx-monthly-2026-10.json keeps them
OCT_PAGE18 = {'composite': ('featured', 'IHSG'), 'lq45': ('featured', 'LQ45'), 'idx30': ('featured', 'IDX30'),
              'idxenergy': ('sectors', 'Energy'), 'idxbasic': ('sectors', 'Basic materials'),
              'idxindust': ('sectors', 'Industrials'), 'idxnoncyc': ('sectors', 'Consumer non-cyclicals'),
              'idxcyclic': ('sectors', 'Consumer cyclicals'), 'idxhealth': ('sectors', 'Healthcare'),
              'idxfinance': ('sectors', 'Financials'), 'idxpropert': ('sectors', 'Property'),
              'idxtechno': ('sectors', 'Technology'), 'idxinfra': ('sectors', 'Infrastructure'),
              'idxtrans': ('sectors', 'Transport and logistics')}
CODES = ['composite', 'lq45', 'idx30', 'idxenergy', 'idxbasic', 'idxindust', 'idxnoncyc', 'idxcyclic',
         'idxhealth', 'idxfinance', 'idxpropert', 'idxtechno', 'idxinfra', 'idxtrans']
MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
BLANK = 0xF2F2F2
PCT = re.compile(r'^-?\d+(?:\.\d+)?%$')


def num(s):
    return float(s.replace(',', '').replace('%', '').replace('(', '').replace(')', ''))


def spans(page):
    for b in page.get_text('dict')['blocks']:
        for line in b.get('lines', []):
            for s in line['spans']:
                t = s['text'].strip()
                if t:
                    x0, y0, x1, y1 = s['bbox']
                    yield {'t': t, 'x': (x0 + x1) / 2, 'y': (y0 + y1) / 2, 'color': s['color']}


def monthly_grid(page):
    S = list(spans(page))
    head = [s for s in S if s['t'] in MONTHS]
    # The heat map header is the lowest row of month names on the page
    hy = max(s['y'] for s in head)
    cols = {s['t']: s['x'] for s in head if abs(s['y'] - hy) < 2}
    assert len(cols) == 12, cols
    left = cols['JAN'] - 20
    years = {int(s['t']): s['y'] for s in S if re.fullmatch(r'20\d\d', s['t']) and s['y'] > hy and s['x'] < left}
    grid = {}
    for s in S:
        if not PCT.match(s['t']) or s['y'] <= hy or s['x'] < left:
            continue
        yr = min(years, key=lambda k: abs(years[k] - s['y']))
        mo = min(cols, key=lambda k: abs(cols[k] - s['x']))
        assert abs(years[yr] - s['y']) < 4 and abs(cols[mo] - s['x']) < 14, s
        key = f'{yr}-{MONTHS.index(mo) + 1:02d}'
        assert key not in grid, key
        grid[key] = None if s['color'] == BLANK else num(s['t'])
    return dict(sorted(grid.items()))


def calendar_rows(page):
    """Calendar-year returns: the header of years (2017 or 2018* to 2026**) and the rows under it."""
    W = page.get_text('words')
    hdr = [w for w in W if re.fullmatch(r'20\d\d\*{0,2}', w[4])]
    # The header is the row with the most year labels
    ys = {}
    for w in hdr:
        ys.setdefault(round(w[1]), []).append(w)
    hy, ws = max(ys.items(), key=lambda kv: len(kv[1]))
    cols = {int(w[4].strip('*')): (w[0] + w[2]) / 2 for w in ws}
    rows = {}
    for w in W:
        if hy + 4 < w[1] < hy + 60 and w[0] < min(cols.values()) - 10 and re.fullmatch(r'[A-Z][A-Z0-9]+', w[4]):
            label, y = w[4], w[1]
            vals = {}
            for v in W:
                if abs(v[1] - y) < 2 and v[0] > w[2] and (PCT.match(v[4]) or v[4] == '-'):
                    yr = min(cols, key=lambda k: abs(cols[k] - (v[0] + v[2]) / 2))
                    vals[yr] = None if v[4] == '-' else num(v[4])
            if vals:
                rows[label] = dict(sorted(vals.items()))
    return rows


def page3_levels(page):
    """Previous month end, current month end, previous year end and current: closes and changes."""
    W = page.get_text('words')
    mon = {'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'}
    labels = sorted([w for w in W if w[4] in mon and w[1] < 120], key=lambda w: w[0])
    assert len(labels) == 4, [w[4] for w in labels]
    ly = labels[0][1]
    dates = []
    for w in labels:
        yr = next(v[4] for v in W if abs(v[1] - w[1]) < 2 and 0 < v[0] - w[2] < 8)
        dates.append(f'{w[4]} {yr}')
    levels = sorted([w for w in W if ly + 6 < w[1] < ly + 20 and re.fullmatch(r'[\d,]+\.\d+', w[4])], key=lambda w: w[0])
    chg = sorted([w for w in W if ly < w[1] < ly + 8 and re.fullmatch(r'\(-?[\d.]+%\)', w[4])], key=lambda w: w[0])
    assert len(levels) == 4 and len(chg) == 2, (levels, chg)
    return {
        'prevMonth': {'date': dates[0], 'close': num(levels[0][4])},
        'month': {'date': dates[1], 'close': num(levels[1][4])},
        'prevYearEnd': {'date': dates[2], 'close': num(levels[2][4])},
        'mtdPct': num(chg[0][4]), 'ytdPct': num(chg[1][4]),
        'check': {'currentAgain': num(levels[3][4]), 'currentDate': dates[3]},
    }


def compound(rets):
    g = 1.0
    for r in rets:
        g *= 1 + r / 100
    return (g - 1) * 100


def read(folder, code):
    f = folder / f'fs-{code}-2026-10.pdf'
    doc = pymupdf.open(f)
    grid = monthly_grid(doc[0])
    cal = calendar_rows(doc[0])
    lv = page3_levels(doc[2])
    assert lv['month']['date'] == 'Oct 2026' and lv['prevMonth']['date'] == 'Sep 2026' and lv['prevYearEnd']['date'] == 'Dec 2025', lv
    assert lv['check']['currentAgain'] == lv['month']['close']
    problems = []
    # October 2026 comes from page 3, and only where the heat map leaves it blank
    if grid.get('2026-10') is None:
        grid['2026-10'] = lv['mtdPct']
        oct_source = 'page 3 month to date'
    else:
        oct_source = 'heat map'
        if abs(grid['2026-10'] - lv['mtdPct']) > 0.011:
            problems.append(f"Oct 2026 heat map {grid['2026-10']} vs MTD {lv['mtdPct']}")
    # The sheet's own row is found by its label. The labels are not always on the same text line as
    # the first row, so position alone picks the wrong row on some sheets.
    own = 'JCI' if code == 'composite' else code.upper()
    assert own in cal, (code, list(cal))
    checks = []
    for yr, printed in cal[own].items():
        months = [grid.get(f'{yr}-{m:02d}') for m in range(1, 13)]
        if printed is None or yr == 2026 or any(v is None for v in months):
            continue
        c = compound(months)
        ok = abs(c - printed) <= 0.1
        checks.append({'year': yr, 'compounded': round(c, 3), 'printed': printed, 'ok': ok})
        if not ok:
            problems.append(f'{yr}: compounded {c:.3f} vs printed {printed}')
    jan_sep = compound([grid[f'2026-{m:02d}'] for m in range(1, 10)])
    lvl = (lv['prevMonth']['close'] / lv['prevYearEnd']['close'] - 1) * 100
    if abs(jan_sep - lvl) > 0.05:
        problems.append(f'Jan to Sep 2026 compounded {jan_sep:.3f} vs closes {lvl:.3f}')
    ytd = compound([grid[f'2026-{m:02d}'] for m in range(1, 11)])
    if abs(ytd - lv['ytdPct']) > 0.05:
        problems.append(f'Jan to Oct 2026 compounded {ytd:.3f} vs printed YTD {lv["ytdPct"]}')
    mtd_lvl = (lv['month']['close'] / lv['prevMonth']['close'] - 1) * 100
    if abs(mtd_lvl - lv['mtdPct']) > 0.006:
        problems.append(f'MTD from closes {mtd_lvl:.3f} vs printed {lv["mtdPct"]}')
    first = next(k for k, v in grid.items() if v is not None)
    series = {k: v for k, v in grid.items() if v is not None and k >= first}
    return {
        'file': f.name,
        'sha256': hashlib.sha256(f.read_bytes()).hexdigest(),
        'ownRow': own,
        'monthlyReturnPct': series,
        'octoberSource': oct_source,
        'closes': {'2025-12': lv['prevYearEnd']['close'], '2026-09': lv['prevMonth']['close'], '2026-10': lv['month']['close']},
        'ytd2026Pct': lv['ytdPct'],
        'calendarReturnPct': cal,
        'checks': {'calendarYears': checks, 'janToSep2026': {'compounded': round(jan_sep, 3), 'fromCloses': round(lvl, 3)},
                   'janToOct2026': {'compounded': round(ytd, 3), 'printedYtd': lv['ytdPct']}},
    }, problems


def add_november(out):
    """November 2026 alone: the 30 November close from our weekly data over the 30 October close."""
    problems = []
    mon = json.loads(MONTHLY_OCT.read_text(encoding='utf-8'))
    day = json.loads(DAY_NOV30.read_text(encoding='utf-8'))
    assert day['date'] == '2026-11-30', day['date']
    p18 = mon['indexPerformance1M']
    ts = mon['tradingSummary']
    for code, (group, name) in OCT_PAGE18.items():
        mine = out[code]['monthlyReturnPct']['2026-10']
        theirs = p18[group][name]
        if abs(mine - theirs) > 0.011:
            problems.append(f'{code}: Oct 2026 fact sheet {mine} vs October monthly statistics page 18 {theirs}')
    for code, key in (('composite', 'ihsg'), ('lq45', 'lq45')):
        if abs(out[code]['closes']['2026-10'] - ts[key]['oct2026']) > 0.0005:
            problems.append(f"{code}: Oct close {out[code]['closes']['2026-10']} vs monthly statistics page 1 {ts[key]['oct2026']}")
    for code, r in out.items():
        close = day['index']['COMPOSITE' if code == 'composite' else code.upper()]['close']
        ret = (close / r['closes']['2026-10'] - 1) * 100
        r['monthlyReturnPct']['2026-11'] = round(ret, 2)
        r['closes']['2026-11'] = close
        r['novemberSource'] = '30 November close from weekly/idx-day-2026-11-30.json over the fact sheet 30 October close'
        r['checks']['october2026AgainstMonthlyStatistics'] = {
            'factSheet': r['monthlyReturnPct']['2026-10'], 'page18': p18[OCT_PAGE18[code][0]][OCT_PAGE18[code][1]]}
    # Our November markets file already printed the IHSG month from IDX's own closes
    mk = json.loads((ROOT / 'weekly' / 'markets-2026-11.json').read_text(encoding='utf-8'))
    ihsg = next(m for m in mk['markets'] if m['index'] == 'IHSG')
    if abs(out['composite']['monthlyReturnPct']['2026-11'] - ihsg['monthPct']) > 0.005:
        problems.append(f"composite: Nov 2026 {out['composite']['monthlyReturnPct']['2026-11']} vs markets-2026-11 {ihsg['monthPct']}")
    src = day['sources']['dailyStatistics']
    return {
        'month': '2026-11',
        'method': 'November alone: the 30 November close over the 30 October close, rounded to two decimals like the fact sheets.',
        'closesFile': 'weekly/idx-day-2026-11-30.json',
        'closesFrom': {'file': src['file'], 'sha256': src['sha256']},
        'octoberCheckedAgainst': {'file': 'weekly/idx-monthly-2026-10.json', 'from': mon['sourceFile']['file'],
                                  'sha256': mon['sourceFile']['sha256'], 'pages': [1, 18]},
        'note': 'IHSG dropped 81 stocks on 2 November 2026 (weekly/hsc-2026-10-30.json). IDX links the index across the change, so the close to close return is the published index return.',
    }, problems


def main():
    folder = Path(sys.argv[1])
    out, problems = {}, []
    for code in CODES:
        r, p = read(folder, code)
        out[code] = r
        problems += [f'{code}: {x}' for x in p]
    # The JCI and LQ45 rows printed on other sheets must agree with their own sheets
    jci = out['composite']['calendarReturnPct'][out['composite']['ownRow']]
    lq = out['lq45']['calendarReturnPct'][out['lq45']['ownRow']]
    for code, r in out.items():
        for label, row in r['calendarReturnPct'].items():
            ref = jci if label == 'JCI' else lq if label == 'LQ45' else None
            if ref is None or label == r['ownRow']:
                continue
            for yr, v in row.items():
                if v is not None and yr in ref and ref[yr] is not None and abs(v - ref[yr]) > 0.05:
                    problems.append(f'{code}: {label} {yr} {v} vs own sheet {ref[yr]}')
    nov, p = add_november(out)
    problems += p
    if problems:
        print('\n'.join(problems))
        sys.exit(1)
    OUT.write_text(json.dumps({
        'source': 'IDX index fact sheets, October 2026 editions, from idx.co.id Data Pasar, Laporan Statistik, Fact Sheet Indeks. Downloaded by the owner in Chrome on 8 December 2026.',
        'method': 'Read from each PDF text layer by position. See scripts/outlook-2027-idx-factsheets.py.',
        'units': 'monthlyReturnPct and calendarReturnPct are percent price returns. closes are index levels.',
        'november2026': nov,
        'indices': out,
    }, indent=1), encoding='utf-8', newline='\n')
    print(f'wrote {OUT}')
    for code, r in out.items():
        s = r['monthlyReturnPct']
        print(f"{code:11s} {next(iter(s))} to {list(s)[-1]}  n={len(s)}  years checked={len(r['checks']['calendarYears'])}  Oct from {r['octoberSource']}  Nov {s['2026-11']:+.2f}")


if __name__ == '__main__':
    main()
