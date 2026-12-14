"""Build outlook-2027/data/models/indonesia-policy.json, the model file behind the budget, BI and rupiah exhibits.

Usage:
    python -I scripts/outlook-2027-freeze-policy.py [--write]

Inputs, all already in the repo:
  outlook-2027/data/indonesia-policy-2026-12-08.json  BI-Rate decisions, BPS inflation, BI release reasons
  outlook-2027/data/series-2026-12-07.json            SEKI rupiah (end of month) and consumer price index, IMF WEO
  outlook-2027/data/facts-2026-12-07.json             2027 budget assumptions and BPS growth
  outlook-2027/data/models/garch-ranges.json          the range board's rupiah distribution
  outlook-2027/data/models/oil-forecast-test.json     Brent bands for 2027
  outlook-2027/data/indonesia-gdp-2026-12-08.json     annual real GDP growth

Checks that stop the build:
  year-on-year inflation from the SEKI index must equal every BPS figure to 0.01 point,
  SEKI's month-end rupiah must sit within 1% of the month-end level implied by BI's release sentences.
  Each gap is written to the model file.
Without --write the script prints the result and writes nothing.
"""
import hashlib
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'outlook-2027' / 'data'
OUT = D / 'models' / 'indonesia-policy.json'
FIRST, LAST = '2025-01', '2026-11'


def load(p):
    return json.loads(p.read_text(encoding='utf-8'))


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def month_add(m, k):
    y, mo = map(int, m.split('-'))
    i = y * 12 + mo - 1 + k
    return f'{i // 12}-{i % 12 + 1:02d}'


def norm_cdf(z):
    return 0.5 * (1 + math.erf(z / math.sqrt(2)))


paths = {
    'policy': D / 'indonesia-policy-2026-12-08.json',
    'series': D / 'series-2026-12-07.json',
    'facts': D / 'facts-2026-12-07.json',
    'garch': D / 'models' / 'garch-ranges.json',
    'oil': D / 'models' / 'oil-forecast-test.json',
    'gdp': D / 'indonesia-gdp-2026-12-08.json',
}
pol, ser, facts, garch, oil, gdp = (load(paths[k]) for k in ('policy', 'series', 'facts', 'garch', 'oil', 'gdp'))
S = ser['series']
fact = {f['key']: f['value'] for f in facts['facts']}

# ---------- monthly rows ----------
cpi = dict(S['bi.cpi']['rows'])
idr = dict(S['bi.usdidr']['rows'])
board = garch['results']['usdidr']['next12mHistVariance']
if garch['results']['usdidr']['lastMonth'] != LAST:
    raise SystemExit('The board rupiah is not for ' + LAST)

bps = dict(pol['cpiYoy']['rows'])
decisions = pol['biRate']['decisions']


def rate_at_month_end(m):
    r = pol['biRate']['before']['rate']
    end = month_add(m, 1) + '-01'
    for day, v in decisions:
        if day < end:
            r = v
    return r


rows = []
m = FIRST
while m <= LAST:
    y0 = str(int(m[:4]) - 1) + m[4:]
    if int(y0[:4]) < 2024:
        raise SystemExit('The CPI base changes before 2024. Do not compute across it.')
    yoy = round((cpi[m] / cpi[y0] - 1) * 100, 2)
    if m in bps and abs(yoy - bps[m]) > 0.005:
        raise SystemExit(f'CPI {m}: SEKI index gives {yoy}, BPS printed {bps[m]}')
    level = idr.get(m)
    src = 'SEKI'
    if level is None and m == LAST:
        level, src = board['lastLevel'], 'JISDOR, as on the range board'
    rows.append({'month': m, 'cpiYoy': yoy, 'rupiah': level, 'rupiahSource': src, 'biRate': rate_at_month_end(m)})
    m = month_add(m, 1)
checked = sorted(set(bps) & {r['month'] for r in rows})
if len(checked) != len(bps):
    raise SystemExit('Some BPS months fall outside the window')

# The month-end rupiah implied by BI's own release sentences, checked against SEKI.
# BI's releases may quote a different market rate from SEKI's middle rate, so every gap is kept in the model
# and only a gap over 1% stops the build.
release_checks = []
for h in pol['hikeReasons']:
    r = h.get('rupiah')
    if not r:
        continue
    base_month = {'end of April 2026': '2026-04', 'end of May 2026': '2026-05', 'end of October 2026': '2026-10'}[r['against']]
    sign = 1 if r['direction'] == 'weaker' else -1
    implied = r['level'] / (1 + sign * r['changePct'] / 100)
    gap = round((implied / idr[base_month] - 1) * 100, 2)
    release_checks.append({'release': h['date'], 'month': base_month, 'impliedByRelease': round(implied), 'seki': idr[base_month], 'gapPct': gap})
    if abs(gap) > 1:
        raise SystemExit(f'BI release of {h["date"]} implies {implied:.0f} at {base_month}, SEKI has {idr[base_month]}')

# ---------- decisions ----------
steps, prev = [], pol['biRate']['before']['rate']
for day, v in decisions:
    steps.append({'date': day, 'rate': v, 'changeBp': round((v - prev) * 100)})
    prev = v
cuts = [s for s in steps if s['changeBp'] < 0]
hikes = [s for s in steps if s['changeBp'] > 0]
low = min(s['rate'] for s in steps)
holds_at_low = sum(1 for s in steps if s['rate'] == low and s['changeBp'] == 0)

by = {r['month']: r for r in rows}
target = pol['inflationTarget']
above = [r['month'] for r in rows if r['cpiYoy'] > target['high']]
below = [r['month'] for r in rows if r['cpiYoy'] < target['low']]

# ---------- assumptions against the record ----------
annual = dict((int(y), v) for y, v in gdp['annual']['rows'])
last6 = max(y for y, v in annual.items() if v >= 6)
weo = lambda k: dict(S[k]['rows'])['2027']
vol = board['horizonVol']
p_stronger = norm_cdf(math.log(fact['apbn2027.assume.usdidr'] / board['lastLevel']) / vol)
cur = oil['results']['brent']['current']

assumptions = [
    {'key': 'growth', 'label': 'Growth', 'unit': '%', 'budget': fact['apbn2027.assume.growth'],
     'latest': fact['bps.gdp.q1q3_2026.ctc'], 'latestLabel': 'January to September 2026, BPS',
     'other': round(weo('imf.weo.NGDP_RPCH.IDN'), 2), 'otherLabel': 'IMF for 2027, October',
     'band': None, 'note': f'Last full year at 6% or more: {last6}, {annual[last6]:.2f}%.'},
    {'key': 'inflation', 'label': 'Inflation', 'unit': '%', 'budget': fact['apbn2027.assume.inflation'],
     'latest': by[LAST]['cpiYoy'], 'latestLabel': 'November 2026 on a year earlier, BPS',
     'other': round(weo('imf.weo.PCPIPCH.IDN'), 2), 'otherLabel': 'IMF for 2027, average, October',
     'band': [target['low'], target['high']], 'bandLabel': 'Inflation target, set by the government', 'bandShort': 'inflation target'},
    {'key': 'rupiah', 'label': 'Rupiah per dollar', 'unit': '', 'budget': fact['apbn2027.assume.usdidr'],
     'latest': board['lastLevel'], 'latestLabel': 'End of November 2026, JISDOR',
     'other': None, 'otherLabel': None, 'note': 'No published forecast for the rupiah is used. The board is centred on no change.',
     'band': [round(board['level']['p10']), round(board['level']['p90'])], 'bandLabel': 'Our board, November 2027, 1 in 10 to 9 in 10', 'bandShort': 'our board, Nov 2027',
     'probBudgetOrStronger': round(p_stronger, 3)},
    {'key': 'oil', 'label': 'Oil, dollars a barrel', 'unit': '$', 'budget': fact['apbn2027.assume.icp'],
     'latest': round(cur['latestCompleteMonthActual'], 2), 'latestLabel': 'Brent, November 2026 average',
     'other': cur['eia2027Average'], 'otherLabel': 'EIA Brent for 2027, ' + cur['release'].split()[0],
     'band': [round(v, 2) for v in cur['noChangeBand10to90_fromPastNoChangeErrors']], 'bandLabel': 'Brent 2027 average, no change, 1 in 10 to 9 in 10', 'bandShort': 'Brent 2027, no change',
     'note': 'The budget prices ICP, Indonesian crude. The readings and the band are Brent, so the comparison is rough.'},
]

out = {
    'model': 'The 2027 budget assumptions against the record, and Bank Indonesia policy in 2025 and 2026',
    'inputs': {k: {'file': str(p.relative_to(ROOT)).replace('\\', '/'), 'sha256': sha(p)} for k, p in paths.items()},
    'method': ('Monthly rows from ' + FIRST + ' to ' + LAST + '. Inflation is the change in the SEKI consumer price index on twelve '
               'months earlier, checked against every BPS release read. The rupiah is SEKI\'s end of month middle rate, with November '
               '2026 from JISDOR as on the range board. The BI-Rate is the rate in force at the end of each month. The chance that '
               'the rupiah ends November 2027 at or stronger than the budget figure uses the board\'s own lognormal range.'),
    'window': [FIRST, LAST],
    'rows': rows,
    'cpiCheckedAgainstBps': checked,
    'rupiahCheckedAgainstReleases': release_checks,
    'decisions': steps,
    'summary': {
        'cutsBp': sum(s['changeBp'] for s in cuts), 'cutCount': len(cuts), 'firstCut': cuts[0]['date'], 'lastCut': cuts[-1]['date'],
        'lowRate': low, 'holdsAtLow': holds_at_low,
        'hikesBp': sum(s['changeBp'] for s in hikes), 'hikeCount': len(hikes), 'firstHike': hikes[0]['date'], 'lastHike': hikes[-1]['date'],
        'rateNow': steps[-1]['rate'],
        'rupiahYearAgo': by['2025-11']['rupiah'], 'rupiahNow': by[LAST]['rupiah'],
        'rupiahChangeYearPct': round((by[LAST]['rupiah'] / by['2025-11']['rupiah'] - 1) * 100, 2),
        'rupiahBeforeFirstHike': by['2026-04']['rupiah'],
        'rupiahSinceFirstHikePct': round((by[LAST]['rupiah'] / by['2026-04']['rupiah'] - 1) * 100, 2),
        'monthsAboveTarget': above, 'monthsBelowTarget': below,
        'cpiPeak': max(rows, key=lambda r: r['cpiYoy'])['month'],
    },
    'target': target,
    'hikeReasons': [{k: h[k] for k in ('date', 'change', 'rate', 'reason', 'url')} for h in pol['hikeReasons']],
    'assumptions': assumptions,
    'budget2027': {'deficitPctGdp': fact['apbn2027.deficitPctGdp'], 'sbn10y': fact['apbn2027.assume.sbn10y'],
                   'sbn10yPress': [{k: r[k] for k in ('outlet', 'value', 'asOf', 'url')} for r in pol['sbn10yPress']['reports'] if r.get('used')]},
}

print(json.dumps(out['summary'], indent=1))
print(json.dumps([{k: a[k] for k in ('key', 'budget', 'latest', 'other', 'band')} for a in assumptions], indent=1))
print('release checks', release_checks)
print('probBudgetOrStronger', round(p_stronger, 3), 'last6', last6, annual[last6])
if '--write' in sys.argv:
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
    print('wrote', OUT)
