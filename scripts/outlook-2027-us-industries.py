"""US industries for the Outlook 2027 sector section, from the Kenneth French 12 industry portfolios.

Input, frozen in the repo: outlook-2027/data/french-industries-2026-10.json (value weighted monthly
returns July 1926 to October 2026 and annual returns 1927 to 2025, dividends included). These are SIC
industries, not GICS sectors. Free GICS sector history does not exist, so the page says so.

Parts
1. Calendar returns 2016 to 2025 from French's annual rows, and 2026 to October compounded from the
   monthly rows. Check: every annual row 1927 to 2025 against the compounded monthly rows.
2. The 2025 ranking against 2026 so far (Spearman, one cross section, a description).
3. Does a year's industry ranking carry into the next year? Spearman's rank correlation between each
   year's twelve returns and the next year's, for every pair from 1927 and 1928 to 2024 and 2025.
   Newey and West (1994) rule of thumb lags for the t statistic of the mean.
4. Industry momentum exactly as for Jakarta: the momentum() function of outlook-2027-idx-history.py,
   the rule of Moskowitz and Grinblatt (1999): rank on the past six months, buy the top three, sell the
   bottom three, hold six months with overlapping portfolios averaged (Jegadeesh and Titman 1993), and
   the twelve months skipping one, held one month. No fitted parameter. Reported for the whole record,
   for the months after the paper was published (August 1999), and for Jakarta's window from July 2019.

Usage: python scripts/outlook-2027-us-industries.py
"""
import hashlib
import importlib.util
import json

import numpy as np
import pandas as pd
from scipy import stats

import outlook2027_lib as L

DATA = L.ROOT / 'outlook-2027' / 'data' / 'french-industries-2026-10.json'
spec = importlib.util.spec_from_file_location('idxh', L.ROOT / 'scripts' / 'outlook-2027-idx-history.py')
idxh = importlib.util.module_from_spec(spec)
spec.loader.exec_module(idxh)
NAMES = {'NoDur': 'Consumer nondurables', 'Durbl': 'Consumer durables', 'Manuf': 'Manufacturing', 'Enrgy': 'Oil, gas and coal',
         'Chems': 'Chemicals', 'BusEq': 'Business equipment', 'Telcm': 'Telephone and television', 'Utils': 'Utilities',
         'Shops': 'Shops', 'Hlth': 'Healthcare', 'Money': 'Finance', 'Other': 'Other'}
WINDOWS = {'full': None, 'afterPublication': pd.Period('1999-08', 'M'), 'jakartaWindow': pd.Period('2019-07', 'M')}


def window_stats(df, start, lags_fn):
    part = df if start is None else df[df.index >= start]
    n = len(part)
    lags = lags_fn(n)
    m, t = idxh.nw_t(part['ls'], lags)
    m2, t2 = idxh.nw_t(part['topVsAll'], lags)
    return {'months': [str(part.index[0]), str(part.index[-1])], 'n': n, 'neweyWestLags': lags,
            'longShortMeanMonthlyPct': round(m * 100, 3), 'longShortT': round(t, 2),
            'longShortHitRate': round(float((part['ls'] > 0).mean()), 3),
            'longShortCumulativePct': round(float(((1 + part['ls']).prod() - 1) * 100), 1),
            'topVsAllMeanMonthlyPct': round(m2 * 100, 3), 'topVsAllT': round(t2, 2)}


def main():
    d = json.loads(DATA.read_text(encoding='utf-8'))
    cols = d['monthlyValueWeightedPct']['columns'][1:]
    rows = d['monthlyValueWeightedPct']['rows']
    R = pd.DataFrame([r[1:] for r in rows], index=pd.PeriodIndex([r[0] for r in rows], freq='M'), columns=cols) / 100
    A = pd.DataFrame([r[1:] for r in d['annualValueWeightedPct']['rows']], index=[int(r[0]) for r in d['annualValueWeightedPct']['rows']], columns=cols)

    # 1. Calendar returns, with the check of French's annual rows against the monthly rows
    comp = ((1 + R[R.index.year <= 2025]).groupby(R.index.year[R.index.year <= 2025]).prod() - 1) * 100
    comp = comp.loc[A.index]
    gap = (comp - A).abs()
    worst = gap.stack().idxmax()
    if gap.values.max() > 0.05:
        raise SystemExit(f'Annual rows and compounded months differ by {gap.values.max():.3f} at {worst}')
    ytd = ((1 + R[R.index.year == 2026]).prod() - 1) * 100
    years = list(range(2016, 2026))
    cal = {c: {**{str(y): round(float(A.loc[y, c]), 2) for y in years}, '2026': round(float(ytd[c]), 2)} for c in cols}
    rho_s, p_s = stats.spearmanr(A.loc[2025], ytd)

    # 3. Year to next year rank correlation
    pairs = [(y, float(stats.spearmanr(A.loc[y], A.loc[y + 1])[0])) for y in A.index[:-1]]
    rhos = np.array([r for _, r in pairs])
    lags = idxh.nw_rule(len(rhos))
    mean_rho, t_rho = idxh.nw_t(rhos, lags)
    # Last year's top three industries against its bottom three, in the next calendar year
    tb = []
    for y in A.index[:-1]:
        order = A.loc[y].sort_values(ascending=False)
        tb.append((y + 1, float(A.loc[y + 1, order.index[:3]].mean() - A.loc[y + 1, order.index[-3:]].mean())))
    tb_arr = np.array([v for _, v in tb])
    tb_mean, tb_t = idxh.nw_t(tb_arr, lags)
    order25 = A.loc[2025].sort_values(ascending=False)
    tb26 = float(ytd[order25.index[:3]].mean() - ytd[order25.index[-3:]].mean())

    # 4. Momentum, the same function as Jakarta's
    m66, legs66 = idxh.momentum(R, form=6, skip=0, hold=6)
    m121, _ = idxh.momentum(R, form=11, skip=1, hold=1)
    last = R.index[-1]
    top_now, bot_now = legs66[last]
    past6 = ((1 + R.iloc[-6:]).prod() - 1) * 100
    decade = {f'{k}s': round(float(g.mean() * 100), 3) for k, g in m66['ls'].groupby((m66.index.year // 10) * 10)}
    growth = (1 + m66['ls']).cumprod() * 100
    yearly_growth = [[int(y), round(float(g.iloc[-1]), 2)] for y, g in growth.groupby(growth.index.year)]

    payload = {
        'model': 'US industries from the Kenneth French 12 industry portfolios: calendar returns, rank persistence and the industry momentum test',
        'inputs': {'file': 'outlook-2027/data/french-industries-2026-10.json', 'sha256': hashlib.sha256(DATA.read_bytes()).hexdigest(),
                   'crspVintage': d['crspVintage'], 'source': d['source']},
        'industryNames': NAMES,
        'definitions': {i['code']: i['definition'] for i in d['industries']},
        'note': 'SIC industries, value weighted, dividends included. Not GICS sectors, and not price returns like the IDX-IC sectors.',
        'checks': {'annualAgainstCompoundedMonthly': {'years': [int(A.index[0]), int(A.index[-1])], 'maxGapPoints': round(float(gap.values.max()), 3), 'tolerance': 0.05}},
        'calendar': {'columns': [str(y) for y in years] + ['2026'], 'pct': cal, 'note2026': 'January to October 2026.'},
        'rank2025Against2026': {'spearmanRho': round(float(rho_s), 3), 'p': round(float(p_s), 3), 'n': len(cols),
                                'top3of2025': list(order25.index[:3]), 'bottom3of2025': list(order25.index[-3:]),
                                'top3MinusBottom3In2026Pct': round(tb26, 2)},
        'yearToNextYear': {
            'pairs': f'{pairs[0][0]} and {pairs[0][0] + 1} to {pairs[-1][0]} and {pairs[-1][0] + 1}', 'n': len(pairs),
            'meanSpearman': round(mean_rho, 3), 't': round(t_rho, 2), 'neweyWestLags': lags,
            'sharePositive': round(float((rhos > 0).mean()), 3),
            'rhoBelowMinus05': sorted([{'from': y, 'to': y + 1, 'rho': round(r, 3)} for y, r in pairs if r <= -0.5], key=lambda x: x['rho']),
            'byPair': [[y, y + 1, round(r, 3)] for y, r in pairs],
            'top3MinusBottom3NextYear': {'meanPct': round(tb_mean, 2), 't': round(tb_t, 2), 'shareAbove0': round(float((tb_arr > 0).mean()), 3)},
        },
        'momentum': {
            'rule': 'The function used for Jakarta: rank the twelve industries on their past six month return, buy the top three, sell the bottom three, hold six months, overlapping portfolios averaged.',
            'sixSix': {k: window_stats(m66, s, lambda n: 5) for k, s in WINDOWS.items()},
            'twelveOneOne': {k: window_stats(m121, s, idxh.nw_rule) for k, s in WINDOWS.items()},
            'sixSixByDecadeMeanMonthlyPct': decade,
            'sixSixGrowthOf100YearEnd': yearly_growth,
            'signalNow': {'formedAt': str(last), 'past6mPct': {c: round(float(past6[c]), 2) for c in cols}, 'top': top_now, 'bottom': bot_now},
        },
    }
    path = L.write('us-industries', payload)
    print('wrote', path)
    print('annual check max gap', payload['checks'])
    print('2026 ytd', {c: cal[c]['2026'] for c in cols})
    print('2025', {c: cal[c]['2025'] for c in cols})
    print('rank 2025 v 2026', payload['rank2025Against2026'])
    print('year to next', {k: v for k, v in payload['yearToNextYear'].items() if k != 'rhoBelowMinus05'})
    print('very negative years', payload['yearToNextYear']['rhoBelowMinus05'])
    for k in WINDOWS:
        print('6/6', k, payload['momentum']['sixSix'][k])
        print('12-1/1', k, payload['momentum']['twelveOneOne'][k])
    print('by decade', decade)
    print('signal', top_now, bot_now, payload['momentum']['signalNow']['past6mPct'])


if __name__ == '__main__':
    main()
