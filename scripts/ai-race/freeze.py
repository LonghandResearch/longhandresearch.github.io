"""Freeze the figures behind ai-race.html.

Usage: python scripts/ai-race/freeze.py <folder with the downloaded sources>
Reads SEC XBRL company facts, the Census BTOS workbook, Epoch AI's model and chip tables and the
checked release list. Writes updates/ai-race-2026-12-22.json. Figures typed by hand carry the
document they were read in (see audits/RPT-040-2026-12-23.md).
"""
import csv, json, os, re, sys, statistics
from collections import defaultdict
from datetime import date

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CUT = '2026-12-22'
p = lambda *a: os.path.join(SRC, *a)
out = {'asOf': CUT, 'published': '2026-12-23'}

# ---------- cash capex and operating cash flow by quarter, from SEC XBRL ----------
TAG = {'AMZN': 'PaymentsToAcquireProductiveAssets'}
def quarters(k, tag):
    f = json.load(open(p(f'facts_{k}.json'), encoding='utf8'))['facts']['us-gaap'][tag]
    items = {(x['start'], x['end']): x['val'] for u in f['units'].values() for x in u if 'start' in x}
    d = lambda a, b: (date.fromisoformat(b) - date.fromisoformat(a)).days
    q = {e: v for (s, e), v in items.items() if d(s, e) < 100}
    for (s, e), v in items.items():
        if d(s, e) >= 100:
            for (s2, e2), v2 in items.items():
                if s2 == s and 80 < d(e2, e) < 100 and e not in q: q[e] = v - v2
    return q
ENDS = ['2024-03-31', '2024-06-30', '2024-09-30', '2024-12-31', '2025-03-31', '2025-06-30', '2025-09-30', '2025-12-31', '2026-03-31', '2026-06-30', '2026-09-30']
ORCL = {'03-31': '02', '06-30': '05', '09-30': '08', '12-31': '11'}  # Oracle's quarter ends one month earlier
def pick(k, q, e):
    if k != 'ORCL': return q[e]
    m = ORCL[e[5:]]; return next(v for d, v in q.items() if d[:7] == f'{e[:4]}-{m}')
cash = []
Q = {k: (quarters(k, TAG.get(k, 'PaymentsToAcquirePropertyPlantAndEquipment')), quarters(k, 'NetCashProvidedByUsedInOperatingActivities')) for k in ['AMZN', 'MSFT', 'GOOGL', 'META', 'ORCL']}
for e in ENDS:
    row = {'end': e, 'capex': {}, 'ocf': {}}
    for k, (c, o) in Q.items():
        row['capex'][k] = round(pick(k, c, e) / 1e9, 2); row['ocf'][k] = round(pick(k, o, e) / 1e9, 2)
    row['capexTotal'] = round(sum(row['capex'].values()), 1); row['ocfTotal'] = round(sum(row['ocf'].values()), 1)
    cash.append(row)
out['cash'] = cash
oc, oo = Q['ORCL']; last4 = sorted(oc)[-4:]
out['oracleTTM'] = {'capex': round(sum(oc[x] for x in last4) / 1e9, 1), 'ocf': round(sum(oo[x] for x in last4) / 1e9, 1), 'to': last4[-1]}

# ---------- capex on each company's own guided definition, $bn, calendar years ----------
# Amazon: purchases net of sale proceeds and incentives, TTM table in each Q4 release. Microsoft: including finance
# leases, quarterly earnings calls. Meta: including principal payments on finance leases. Alphabet: purchases of property.
msft = {'2023': [7.8, 10.7, 11.2, 11.5], '2024': [14.0, 19.0, 20.0, 22.6], '2025': [21.4, 24.2, 34.9, 37.5], '2026 to Sep': [31.9, 41.0, 45.2]}
guided = {'2023': {'Amazon': 48.133, 'Alphabet': 32.251, 'Meta': 27.045 + 1.058}, '2024': {'Amazon': 77.658, 'Alphabet': 52.535, 'Meta': 37.256 + 1.969}, '2025': {'Amazon': 128.32, 'Alphabet': 91.447, 'Meta': 69.691 + 2.52}, '2026 to Sep': {'Amazon': 175.670 - 3.482, 'Alphabet': 131.953, 'Meta': 83.055 + 2.769}}
for y in guided: guided[y]['Microsoft'] = sum(msft[y]); guided[y] = {k: round(v, 1) for k, v in guided[y].items()}; guided[y]['total'] = round(sum(guided[y].values()), 1)
guided['2026 guidance'] = {'Amazon': 220, 'Alphabet': 200, 'Meta': 140, 'Microsoft': 170, 'total': 730}
out['guided'] = guided

# ---------- payoff model ----------
CAP = {2023: 150, 2024: 245, 2025: 410, 2026: 730}
def need(year, life, margin, ret, share=1.0, flat=0):
    s = 0
    for y in range(2023, year + 1):
        if y > year - life: s += CAP.get(y, flat) * share
    return s * (1 / life + ret) / margin
LAB = {'OpenAI': 50, 'Anthropic': 81}; lab = sum(LAB.values())
rows = [{'life': L, 'margin': m, 'need': round(need(2026, L, m, .10)), 'cover': round(lab / need(2026, L, m, .10) * 100)} for L in (4, 5, 6) for m in (.5, .6, .7)]
first = {}
for name, flat in (('bear', 657), ('base', 876), ('bull', 1022)):
    for g in (.5, 1.0, 1.5):
        yr = next((y for y in range(2027, 2031) if lab * (1 + g) ** (y - 2026) >= need(y, 5, .6, .10, flat=flat)), None)
        first[f'{name}-{int(g*100)}'] = yr or 'after 2030'
out['payoff'] = {'labs': LAB, 'total': lab, 'capex': CAP, 'need': round(need(2026, 5, .6, .10)), 'cover': round(lab / need(2026, 5, .6, .10) * 100), 'grid': rows, 'first': first,
                 'quarterBasis': {'OpenAI': 40, 'Anthropic': round(16.956 * 4, 1), 'cover': round((40 + 16.956 * 4) / need(2026, 5, .6, .10) * 100)}}

# ---------- Census BTOS ----------
import openpyxl
wb = openpyxl.load_workbook(p('web', 'nat.xlsx'), read_only=True, data_only=True)
dates = {str(r[3]): str(r[5])[:10] for r in wb['Collection and Reference Dates'].iter_rows(values_only=True) if r[3]}
def series(sheet):
    r = list(wb[sheet].iter_rows(values_only=True)); h = r[0]; q = next(x for x in r if str(x[0]) == '7' and str(x[3]).strip() == 'Yes')
    return {str(a): float(str(b).strip('%')) for a, b in zip(h[4:], q[4:]) if str(b) not in ('.', 'None')}
est, se = series('Response Estimates'), series('Response Standard Errors')
out['btos'] = [{'cycle': c, 'end': dates[c], 'share': est[c], 'se': se[c]} for c in sorted(est)]

# ---------- Epoch AI ----------
E = list(csv.DictReader(open(p('web', 'ep_all.csv'), encoding='utf8')))
yr = defaultdict(lambda: defaultdict(int))
for r in E:
    d = r['Publication date']
    if 'Language' not in r['Domain'] or not '2020' <= d[:4] <= '2026' or d > CUT: continue
    a = r['Model accessibility']; c = r['Country (of organization)']
    reg = 'China' if c.startswith('China') else 'US' if c.startswith('United States') else 'Other'
    yr[d[:4]]['total'] += 1; yr[d[:4]][reg] += 1
    if a: yr[d[:4]][('open' if a.startswith('Open') else 'closed') + reg] += 1
out['epochLanguageModels'] = {y: dict(v) for y, v in sorted(yr.items())}
def flop(r):
    try: return float(r['Training compute (FLOP)'])
    except ValueError: return 0
out['epoch1e26'] = [{'date': r['Publication date'], 'model': r['Model'], 'org': r['Organization'], 'flop': flop(r), 'confidence': r['Confidence']} for r in sorted(E, key=lambda r: r['Publication date']) if flop(r) >= 1e26]
ch = defaultdict(float); inc = set()
for r in csv.DictReader(open(p('web', 'chips', 'timelines_by_chip.csv'), encoding='utf8')):
    ch[r['End date']] += float(r['Compute estimate in H100e (median)'] or 0)
    if r['Incomplete']: inc.add(r['End date'])
out['chips'] = [{'end': e, 'h100e': round(v / 1e6, 2)} for e, v in sorted(ch.items()) if e not in inc and '2024' <= e[:4]]

# ---------- flagship releases ----------
F = json.load(open(p('flag_checked.json'), encoding='utf8'))
FIX = {  # date or weights corrected against Epoch AI, Wikipedia or the developer
    'DeepSeek-V2': {'iso': '2024-05-07'}, 'Grok 4.20': {'iso': '2026-02-17'}, 'MiMo-V2.5-Pro': {'weights': 'open'}, 'GLM-5.4': {'weights': 'closed'},
    'o3 / o4-mini': {'model': 'o3 and o4-mini'}, 'Muse Wonder (API only)': {'model': 'Muse Wonder'}, 'Step-5 Preview': {'iso': '2026-09-18', 'weights': 'closed'}, 'Gemini 4 Argon (limited partners)': {'model': 'Gemini 4 Argon', 'iso': '2026-10-13'}, 'Step 3.5 Flash': {'iso': '2026-02-02'}}
DROP = {'Bard', 'Qwen2.5 (Jan 2025 entry)', 'Hy3 preview', 'Hy4 preview', 'MiniMax M3.1 Flash'}
ADD = [('2024-09-19', 'Alibaba (Qwen)', 'China', 'Qwen2.5', 'open'), ('2026-02-02', 'Moonshot (Kimi)', 'China', 'Kimi K2.5', 'open'), ('2026-02-12', 'MiniMax', 'China', 'MiniMax-M2.5', 'open'), ('2026-02-19', 'Google', 'US', 'Gemini 3.1 Pro', 'closed'),
       ('2026-03-18', 'MiniMax', 'China', 'MiniMax-M2.7', 'open'), ('2026-05-19', 'Alibaba (Qwen)', 'China', 'Qwen3.7-Max', 'closed'), ('2026-08-05', 'Meta', 'US', 'Muse Spark 1.2', 'closed'), ('2026-09-02', 'Meta', 'US', 'Muse Spark 1.3', 'closed'), ('2026-11-04', 'Tencent', 'China', 'Hy4', 'open'), ('2026-12-01', 'Amazon', 'US', 'Amazon Ergo', 'open'),
       ('2026-12-14', 'DeepSeek', 'China', 'DeepSeek-V4.1-Flash-1214', 'open'), ('2026-12-17', 'Mistral', 'Europe', 'Mistral 5 Flash', 'open'), ('2026-12-18', 'Google', 'US', 'Gemini Helium', 'closed'), ('2026-12-21', 'Anthropic', 'US', 'Claude Opus 5.6', 'closed')]
R = []
for f in F:
    if f['model'] in DROP: continue
    x = {'date': f['iso'], 'dev': f['dev'], 'region': f['ctry'], 'model': f['model'], 'weights': f['weights']}; x.update({('date' if k == 'iso' else k): v for k, v in FIX.get(f['model'], {}).items()})
    R.append(x)
R += [dict(zip(('date', 'dev', 'region', 'model', 'weights'), a)) for a in ADD]
assert all(r['weights'] in ('open', 'closed') for r in R)
R.sort(key=lambda r: (r['date'] + '-15')[:10]); out['releases'] = R
full = lambda r: date.fromisoformat((r['date'] + '-15')[:10])
half = defaultdict(lambda: {'releases': 0, 'devs': set(), 'open': 0})
split = defaultdict(lambda: defaultdict(int))
for r in R:
    h = r['date'][:4] + (' H1' if int(r['date'][5:7]) <= 6 else ' H2'); half[h]['releases'] += 1; half[h]['devs'].add(r['dev']); half[h]['open'] += r['weights'] == 'open'
    split[r['date'][:4]][f"{r['region']} {r['weights']}"] += 1
out['halves'] = [{'half': h, 'releases': v['releases'], 'developers': len(v['devs']), 'open': v['open']} for h, v in sorted(half.items())]
out['split'] = {y: dict(v) for y, v in sorted(split.items())}
fam = {}
FAM = {'GPT': lambda r: r['dev'] == 'OpenAI' and r['model'] != 'gpt-oss', 'Claude': lambda r: r['dev'] == 'Anthropic', 'Gemini': lambda r: r['model'].startswith('Gemini'), 'DeepSeek': lambda r: r['dev'] == 'DeepSeek', 'Qwen': lambda r: 'Qwen' in r['dev'], 'Grok': lambda r: r['dev'] == 'xAI', 'Llama and Muse': lambda r: r['dev'] == 'Meta'}
for k, fn in FAM.items():
    s = [r for r in R if fn(r)]; late = [r for r in s if r['date'] >= '2025' and len(r['date']) == 10]
    gaps = [(full(b) - full(a)).days for a, b in zip(late, late[1:])]
    fam[k] = {'n': len(s), 'n2026': sum(r['date'][:4] == '2026' for r in s), 'median': round(statistics.median(gaps)), 'last': s[-1]['model'], 'lastDate': s[-1]['date'], 'first': s[0]['model'], 'firstDate': s[0]['date']}
out['families'] = fam

# ---------- market prices: Pluang daily candles and key statistics; market value moved from the 21 to the 22 December close ----------
M = {'NVDA': ('Nvidia', 3390, 141.4681, 134.91, 239.27, 361.81), 'AVGO': ('Broadcom', 1910, 399.79, 388.94, 481.57, 106.53), 'AMD': ('AMD', 835.71, 504.94, 475.64, 649.42, 45.44), 'MU': ('Micron', 904.52, 800, 773.915, 1210, 183.16),
     'MSFT': ('Microsoft', 3410, 458.76, 458.91, 555.80, 346.45), 'GOOGL': ('Alphabet', 3540, 290.16, 289.92, 402.62, 471.10), 'AMZN': ('Amazon', 2920, 269.62, 272.83, 284.02, 797.46), 'META': ('Meta', 1850, 722.49, 732.04, 777.59, 241.61), 'ORCL': ('Oracle', 379.81, 121.01, 118.02, 248.07, 77.81)}
out['market'] = [{'t': t, 'name': n, 'close': c, 'high': hi, 'off': round((c / hi - 1) * 100), 'cap': round(cap * c / c0), 'ps': round(cap * c / c0 / rev, 1)} for t, (n, cap, c0, c, hi, rev) in M.items()]
out['market'].append({'t': 'TSM', 'name': 'TSMC', 'close': 347.09, 'high': 485.80, 'off': round((347.09 / 485.80 - 1) * 100), 'cap': round(1720 * 347.09 / 358.04), 'ps': round(11.86 * 347.09 / 358.04, 1)})
ANT_SH, ANT_PX = 13.366642276, 137.85
out['labValue'] = {'anthropicIPO': round(ANT_SH * 83), 'anthropicNow': round(ANT_SH * ANT_PX), 'antPx': ANT_PX, 'antRunRate': round(ANT_SH * ANT_PX / 81, 1), 'antQ3': round(ANT_SH * ANT_PX / (16.956 * 4), 1), 'openaiClosed': round(852 / 50, 1), 'openaiSought': round(1250 / 50, 1), 'xaiDeal': round(250 / 3.201), 'spacexNow': round((8.246541218 + 5.334522491) * 150.35)}

for m in out['market']: m['kind'] = 'chip' if m['t'] in ('NVDA', 'AVGO', 'AMD', 'MU', 'TSM') else 'cloud'

# ---------- read by hand from the named document ----------
# Arena text board of 20 December 2026 as copied by BenchLeader; the top two match Arena's own post of 15 December
out['arena'] = [['GPT-6.3 Astra', 'OpenAI', 1552, 'k4'], ['Gemini 4 Carbon', 'Google', 1528, 'k1'], ['Gemini 4 Argon', 'Google', 1523, 'k1'], ['Gemini 4 Neon', 'Google', 1514, 'k1'], ['Muse Wonder', 'Meta', 1514, 'k3'], ['Claude Fable 5.2', 'Anthropic', 1506, 'k2'], ['Claude Fable 5', 'Anthropic', 1504, 'k2'], ['Claude Opus 5.5', 'Anthropic', 1503, 'k2'], ['Claude Opus 4.6 (high)', 'Anthropic', 1503, 'k2'], ['Claude Fable 5.1', 'Anthropic', 1501, 'k2'], ['Claude Opus 4.7', 'Anthropic', 1501, 'k2'], ['Muse Spark 1.3', 'Meta', 1498, 'k3'], ['Gemini 3.8 Flash', 'Google', 1497, 'k1'], ['Gemini Helium', 'Google', 1497, 'k1'], ['Claude Opus 4.6', 'Anthropic', 1496, 'k2']]
# Best closed model over best open model: AI Index 2026 chapter 2 (May 2023, Aug 2024, Mar 2026), AI Index 2025 (Jan 2024, Feb 2025)
out['openGap'] = [['2023-05', 15.2], ['2024-01', 8.04], ['2024-08', 0.5], ['2025-02', 1.7], ['2026-03', 3.3]]
# Anthropic prospectus of 18 November 2026, quarterly statements of operations, $bn: revenue, compute and infrastructure
out['anthropicQ'] = [['Q1 2025', 0.376, 0.944], ['Q2 2025', 0.787, 1.390], ['Q3 2025', 1.382, 2.047], ['Q4 2025', 2.040, 2.945], ['Q1 2026', 4.731, 3.387], ['Q2 2026', 11.555, 5.558], ['Q3 2026', 16.956, 9.863]]
# Each developer's own price page, 23 December 2026 (Muse Wonder: TechCrunch, 12 October 2026). DeepSeek is the peak rate
out['prices'] = [['GPT-6.3 Astra', 'OpenAI', 8, 40, 'c-us'], ['Claude Fable 5.2', 'Anthropic', 8, 40, 'c-us'], ['Claude Opus 5.6', 'Anthropic', 4, 20, 'c-us'], ['Gemini 4 Carbon', 'Google', 4, 20, 'c-us'], ['Muse Wonder', 'Meta', 4, 20, 'c-us'], ['Gemini 4 Neon', 'Google', 3, 15, 'c-us'], ['Gemini Helium', 'Google', 1.5, 7.5, 'c-us'], ['Grok 4.7', 'xAI', 2, 6, 'c-us'], ['Qwen4-Max', 'Alibaba', 1.5, 4.5, 'c-cn'], ['DeepSeek V4.1 Flash', 'DeepSeek', 0.3, 1.2, 'c-cn']]
# Shares bought in the labs and spending the labs have promised, $bn. Anthropic: prospectus and 8-K. OpenAI: company announcements. Microsoft's range at its midpoint
out['flows'] = {'in': [['Amazon', 'OpenAI', 50], ['Nvidia', 'OpenAI', 30], ['Seven suppliers', 'Anthropic', 26]],
                'out': [['OpenAI', 'Microsoft', 250], ['OpenAI', 'Amazon', 138], ['Anthropic', 'Microsoft', 48.2], ['Anthropic', 'Amazon', 110], ['Anthropic', 'SpaceX', 120.5], ['Anthropic', 'Google', 121.3], ['Anthropic', 'Broadcom', 161.2]]}
# Menlo Ventures, 3 November 2026 (enterprise API spend) and Ramp AI Index, week to 18 December 2026 (token spend)
out['spend'] = [['Anthropic', 55, 56.5], ['OpenAI', 31, 38.8], ['Google', 9, 2.3]]
json.dump(out, open(os.path.join(ROOT, 'updates', 'ai-race-2026-12-22.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
for k in ('guided', 'payoff', 'halves', 'split', 'families', 'labValue', 'oracleTTM', 'epochLanguageModels', 'chips'): print(k, json.dumps(out[k]))
print([(c['end'], c['capexTotal'], c['ocfTotal']) for c in cash]); print([(m['t'], m['off'], m['ps'], m['cap']) for m in out['market']]); print(out['btos'][0], out['btos'][-6:]); print(len(R))
