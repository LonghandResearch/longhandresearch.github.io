"""Build outlook-2027/data/models/commodities.json, the model file behind the section 06 commodity exhibits.

Usage:
    python -I scripts/outlook-2027-freeze-commodities.py [--write]

Inputs, already in the repo:
  outlook-2027/data/series-2026-12-07.json  World Bank Pink Sheet monthly prices
  outlook-2027/data/facts-2026-12-07.json   INSG, ICSG and World Gold Council figures with their checks

Prices are the World Bank's monthly averages in dollars. Changes are simple percentage changes between
monthly averages. The nickel and copper balances are the study groups' own figures, not ours.
Without --write the script prints the result and writes nothing.
"""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'outlook-2027' / 'data'
OUT = D / 'models' / 'commodities.json'
FIRST, LAST = '2021-01', '2026-11'
YEAR_AGO, YEAR_END = '2025-11', '2025-12'

paths = {'series': D / 'series-2026-12-07.json', 'facts': D / 'facts-2026-12-07.json'}
S = json.loads(paths['series'].read_text(encoding='utf-8'))['series']
facts = json.loads(paths['facts'].read_text(encoding='utf-8'))['facts']
fact = {f['key']: f['value'] for f in facts}

PANELS = [
    ('gasEurope', 'Gas, Europe', 'dollars per million Btu', 2),
    ('coalAustralia', 'Coal, Australian', 'dollars a tonne', 1),
    ('palmOil', 'Palm oil', 'dollars a tonne', 0),
    ('copper', 'Copper', 'dollars a tonne', 0),
    ('nickel', 'Nickel', 'dollars a tonne', 0),
    ('gold', 'Gold', 'dollars a troy ounce', 0),
]


def chg(a, b):
    return round((b / a - 1) * 100, 1)


panels = []
for key, label, unit, digits in PANELS:
    s = S[f'worldbank.{key}']
    if s['last'] != LAST:
        raise SystemExit(f'{key} ends at {s["last"]}, not {LAST}')
    rows = [r for r in s['rows'] if FIRST <= r[0] <= LAST]
    by = dict(rows)
    y26 = [r for r in rows if r[0].startswith('2026')]
    peak = max(y26, key=lambda r: r[1])
    low = min(y26, key=lambda r: r[1])
    panels.append({
        'key': key, 'label': label, 'unit': unit, 'digits': digits, 'pinkSheetLabel': s['label'],
        'rows': rows, 'last': by[LAST], 'yearAgo': by[YEAR_AGO], 'yearEnd2025': by[YEAR_END],
        'changeYearPct': chg(by[YEAR_AGO], by[LAST]), 'changeSince2025Pct': chg(by[YEAR_END], by[LAST]),
        'peak2026': peak, 'fromPeak2026Pct': chg(peak[1], by[LAST]), 'low2026': low,
        'max2021on': max(rows, key=lambda r: r[1]),
    })
# The order on the page is by change on a year, largest rise first
panels.sort(key=lambda p: -p['changeYearPct'])
falling = [p['key'] for p in panels if p['changeYearPct'] < 0]

balances = {
    'nickel': {'source': 'INSG, October 2026 meetings', 'unit': 'thousand tonnes, primary nickel, + means surplus',
               'years': {'2024': 116, '2025': fact['insg.balance.2025'], '2026': fact['insg.balance.2026'], '2027': fact['insg.balance.2027']},
               'forecastFrom': '2026', 'usage': {'2026': fact['insg.usage.2026'], '2027': fact['insg.usage.2027']},
               'note': 'The 2024 figure, 116, is printed in the same INSG sentence as the others (facts file check text).'},
    'copper': {'source': 'ICSG, October 2026 forecast', 'unit': 'thousand tonnes, refined copper, + means surplus',
               'years': {'2026': fact['icsg.balance.2026'] / 1000, '2027': fact['icsg.balance.2027'] / 1000},
               'forecastFrom': '2026', 'aprilBalance2026': fact['icsg.balance.2026.april'] / 1000,
               'oct2025Balance2026': fact['icsg.balance.2026.oct2025'] / 1000,
               'note': 'ICSG raised its 2026 surplus from about 96,000 tonnes in April. In October 2025 it had expected a 2026 deficit of 150,000 tonnes, as Reuters reported. Chinese usage is apparent usage, which ignores unreported stocks.'},
}
check = next(f['check'] for f in facts if f['key'] == 'insg.balance.2025')
if '116kt in 2024' not in check:
    raise SystemExit('INSG 2024 balance not in the check text')
balances['nickel']['shareOfUsagePct'] = {y: round(balances['nickel']['years'][y] / (balances['nickel']['usage'][y] * 1000) * 100, 1) for y in ('2026', '2027')}

gold = {k.split('.', 1)[1]: fact[k] for k in fact if k.startswith('wgc.')}

out = {
    'model': 'World Bank monthly prices for six commodities, and the nickel and copper balances from INSG and ICSG',
    'inputs': {k: {'file': str(p.relative_to(ROOT)).replace('\\', '/'), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()} for k, p in paths.items()},
    'method': ('Monthly averages from the World Bank Pink Sheet, January 2021 to November 2026. Change on a year compares '
               'November 2026 with November 2025. Peaks and lows are monthly averages within 2026. The Australian coal price '
               'is a benchmark for seaborne thermal coal, not the price of Indonesian coal.'),
    'window': [FIRST, LAST],
    'panels': panels,
    'fallingOnYear': falling,
    'balances': balances,
    'gold': gold,
}
for p in panels:
    print(f"{p['key']:14} last {p['last']:>9} yr {p['changeYearPct']:>6}% since Dec {p['changeSince2025Pct']:>6}% peak {p['peak2026']} from peak {p['fromPeak2026Pct']}% low {p['low2026']}")
print('falling', falling, 'nickel share', balances['nickel']['shareOfUsagePct'])
if '--write' in sys.argv:
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
    print('wrote', OUT)
