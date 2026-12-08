"""Jakarta's indices in history: the IHSG since 1988, the large cap indices since 2017 and the
eleven IDX-IC sectors, with one test of a sector rule.

Inputs, all frozen in the repo:
- outlook-2027/data/idx-yearend-1987-2023.json: year-end JCI 1987 to 2023 from IDX's quarterly book.
- outlook-2027/data/series-2026-12-07.json, bi.ihsg: BI SEKI month-end IHSG, for the 2024 year end and
  as a check on the book.
- outlook-2027/data/idx-factsheets-2026-10.json: monthly price returns from the IDX fact sheets, with
  November 2026 from the weekly closes, and the closes for December 2025 and September to November 2026.
- outlook-2027/data/idx-yearly-statistics-2024-2025.json: IDX's own calendar returns for 2024 and 2025,
  printed to two decimals in its yearly statistics books.

Precision: compounding two-decimal monthly returns drifts in the second decimal (the IHSG's compounded
path ends 2025 0.01% above the true close ratio). So every return that has a close or a printed IDX
figure at both ends is taken from those, and only the rest is compounded.

Parts
1. Calendar-year IHSG price returns, 1988 to 2025, and 2026 to the end of November. Checks: the book's
   year ends against SEKI in every overlapping year within 0.01 points, and the book's returns for 2017
   to 2023 against the JCI row printed on the fact sheets within 0.1 points.
   Whether a bad year tells you anything about the next one is measured with Spearman's rank
   correlation between each year's return and the next year's. No threshold for a "bad" year is
   chosen: the page names the years that fell further than 2026 has so far.
2. IHSG, LQ45 and IDX30 from January 2017: monthly returns compounded into paths to December 2025, then
   the 2026 months that have closes set from the closes. The IHSG's figures since 2016 come from its
   closes. The LQ45 and IDX30 have no end of 2016 close in the inputs, so their figures since 2016 carry
   the compounding drift and the page rounds them to one decimal.
3. Sector calendar returns 2019 to 2025 and 2026 to November. IDX launched the IDX-IC sector indices on
   25 January 2021 with a base date of 13 July 2018, so every sector month before February 2021 is
   IDX's own back calculation. The model file says so and the tests are repeated from February 2021.
4. Sector momentum, the rule of Moskowitz and Grinblatt (1999, Journal of Finance): each month rank the
   sectors by their return over the past six months, buy the top three and sell the bottom three,
   hold for six months, with the overlapping portfolios averaged as in Jegadeesh and Titman (1993).
   A second version ranks on twelve months skipping the latest one and holds for one month, the
   convention of the Fama and French momentum factor. The rule has no fitted parameter, so every month
   it trades is out of sample. Newey and West t statistics, with K minus 1 lags for the overlapping
   six month holding and the Newey and West (1994) rule of thumb for the one month holding.

Usage: python scripts/outlook-2027-idx-history.py
"""
import hashlib
import json
import math

import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy import stats

import outlook2027_lib as L

BOOK = L.ROOT / 'outlook-2027' / 'data' / 'idx-yearend-1987-2023.json'
FS = L.ROOT / 'outlook-2027' / 'data' / 'idx-factsheets-2026-10.json'
YS = L.ROOT / 'outlook-2027' / 'data' / 'idx-yearly-statistics-2024-2025.json'
SECTORS = [('idxenergy', 'Energy'), ('idxbasic', 'Basic materials'), ('idxindust', 'Industrials'),
           ('idxnoncyc', 'Consumer non-cyclicals'), ('idxcyclic', 'Consumer cyclicals'), ('idxhealth', 'Healthcare'),
           ('idxfinance', 'Financials'), ('idxpropert', 'Property and real estate'), ('idxtechno', 'Technology'),
           ('idxinfra', 'Infrastructure'), ('idxtrans', 'Transport and logistics')]
LAUNCH = pd.Period('2021-02', 'M')  # first full month after the 25 January 2021 launch
TOP = 3  # Moskowitz and Grinblatt: top three against bottom three industries


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def monthly(fs, code):
    s = fs['indices'][code]['monthlyReturnPct']
    return pd.Series(list(s.values()), index=pd.PeriodIndex(list(s.keys()), freq='M'), dtype=float) / 100


def nw_t(x, lags):
    x = np.asarray(x, dtype=float)
    res = sm.OLS(x, np.ones(len(x))).fit(cov_type='HAC', cov_kwds={'maxlags': lags})
    return float(res.params[0]), float(res.tvalues[0])


def nw_rule(n):
    return int(math.floor(4 * (n / 100) ** (2 / 9)))


def momentum(R, form, skip, hold):
    """Long top three, short bottom three. R: months x sectors of simple returns."""
    months = R.index
    legs = {}
    for i in range(len(months)):
        end = i - skip
        start = end - form + 1
        if start < 0:
            continue
        past = (1 + R.iloc[start:end + 1]).prod() - 1
        order = past.sort_values(ascending=False)
        legs[months[i]] = (list(order.index[:TOP]), list(order.index[-TOP:]))
    out = []
    for j in range(len(months)):
        s = months[j]
        cohorts = [months[j - k] for k in range(1, hold + 1) if j - k >= 0 and months[j - k] in legs]
        if len(cohorts) < hold:
            continue
        ls, lw = [], []
        for c in cohorts:
            top, bot = legs[c]
            ls.append(R.loc[s, top].mean() - R.loc[s, bot].mean())
            lw.append(R.loc[s, top].mean() - R.loc[s].mean())
        out.append((s, float(np.mean(ls)), float(np.mean(lw))))
    return pd.DataFrame(out, columns=['month', 'ls', 'topVsAll']).set_index('month'), legs


def summarise(df, lags_fn):
    res = {}
    for name, part in (('full', df), ('sinceLaunch', df[df.index >= LAUNCH])):
        n = len(part)
        lags = lags_fn(n)
        m, t = nw_t(part['ls'], lags)
        m2, t2 = nw_t(part['topVsAll'], lags)
        res[name] = {
            'months': [str(part.index[0]), str(part.index[-1])], 'n': n, 'neweyWestLags': lags,
            'longShortMeanMonthlyPct': round(m * 100, 3), 'longShortT': round(t, 2),
            'longShortHitRate': round(float((part['ls'] > 0).mean()), 3),
            'longShortCumulativePct': round(float(((1 + part['ls']).prod() - 1) * 100), 1),
            'topVsAllMeanMonthlyPct': round(m2 * 100, 3), 'topVsAllT': round(t2, 2),
        }
    return res


def main():
    book = json.loads(BOOK.read_text(encoding='utf-8'))
    fs = json.loads(FS.read_text(encoding='utf-8'))
    ys = json.loads(YS.read_text(encoding='utf-8'))
    printed = {int(y): {k.lower(): r['oneYearPct'] for k, r in v['indices'].items()} for y, v in ys['years'].items()}
    seki = L.series('bi.ihsg')
    problems = []

    # 1. Year ends and calendar returns
    ye = {r['year']: r['jci'] for r in book['rows']}
    for y, v in ye.items():
        k = pd.Period(f'{y}-12', 'M')
        if k in seki.index and abs(seki[k] - v) > 0.01:
            problems.append(f'book {y} {v} vs SEKI {seki[k]}')
    seki_checked = [y for y in ye if pd.Period(f'{y}-12', 'M') in seki.index]
    ye[2024] = float(seki[pd.Period('2024-12', 'M')])
    comp = fs['indices']['composite']
    ye[2025] = comp['closes']['2025-12']
    if abs(seki[pd.Period('2025-12', 'M')] - ye[2025]) > 0.01:
        problems.append('2025 year end: fact sheet vs SEKI')
    years = sorted(ye)
    rets = {y: (ye[y] / ye[y - 1] - 1) * 100 for y in years[1:]}
    jci_row = comp['calendarReturnPct']['JCI']
    fs_checked = []
    for y in range(2017, 2026):
        if str(y) in jci_row or y in jci_row:
            sheet = jci_row.get(str(y), jci_row.get(y))
            fs_checked.append(y)
            if abs(rets[y] - sheet) > 0.1:
                problems.append(f'{y}: computed {rets[y]:.2f} vs fact sheet {sheet}')
    # The year ends against IDX's printed calendar returns for 2024 and 2025
    for y in (2024, 2025):
        if abs(rets[y] - printed[y]['composite']) > 0.005:
            problems.append(f'{y}: close to close {rets[y]:.3f} vs IDX yearly statistics {printed[y]["composite"]}')
    nov_close = comp['closes']['2026-11']
    ytd = (nov_close / ye[2025] - 1) * 100
    ranked = sorted(list(rets.items()) + [(2026, ytd)], key=lambda kv: kv[1])
    rank = [y for y, _ in ranked].index(2026) + 1
    worse = [{'year': y, 'returnPct': round(r, 2), 'nextYearPct': round(rets[y + 1], 2) if y + 1 in rets else None}
             for y, r in ranked if r < ytd]
    ys = [y for y in years[1:] if y + 1 in rets]
    rho, p = stats.spearmanr([rets[y] for y in ys], [rets[y + 1] for y in ys])

    # 2. IHSG, LQ45 and IDX30 since 2017
    heads = {c: monthly(fs, c) for c in ('composite', 'lq45', 'idx30')}
    H = pd.DataFrame(heads).loc['2017-01':]
    paths = (1 + H).cumprod() * 100
    base = pd.DataFrame([[100.0] * 3], columns=H.columns, index=pd.PeriodIndex(['2016-12'], freq='M'))
    paths = pd.concat([base, paths])
    # 2026 months with closes: set from the closes over the December 2025 close
    for c in H.columns:
        closes = fs['indices'][c]['closes']
        for m in ('2026-09', '2026-10', '2026-11'):
            paths.loc[pd.Period(m, 'M'), c] = paths.loc[pd.Period('2025-12', 'M'), c] * closes[m] / closes['2025-12']
        # Compounded 2025 against IDX's printed 2025 return, a check on the sheets
        comp25 = (paths.loc[pd.Period('2025-12', 'M'), c] / paths.loc[pd.Period('2024-12', 'M'), c] - 1) * 100
        if abs(comp25 - printed[2025][c]) > 0.1:
            problems.append(f'{c} 2025: compounded {comp25:.2f} vs IDX {printed[2025][c]}')
    # The IHSG has true closes at both ends, so its path is scaled to them: December 2016 from the book
    paths['composite'] = paths['composite'] * (ye[2025] / ye[2016] * 100) / paths.loc[pd.Period('2025-12', 'M'), 'composite']
    paths.loc[pd.Period('2016-12', 'M'), 'composite'] = 100.0
    # The compounded IHSG path against the closes: December 2016 from the book, the rest from the sheets
    implied_oct = ye[2016] * float(np.prod(1 + H['composite'].loc[:'2026-10']))
    if abs(implied_oct / comp['closes']['2026-10'] - 1) > 0.002:
        problems.append(f"IHSG path implies {implied_oct:.2f} for October 2026, close {comp['closes']['2026-10']}")
    big = {}
    for c in H.columns:
        p_ = paths[c]
        peak_m = p_.idxmax()
        trough = p_.loc[peak_m:].idxmin()
        big[c] = {
            'since2016EndPct': round(float(p_.iloc[-1] - 100), 2),
            'peakMonth': str(peak_m), 'troughMonth': str(trough),
            'peakToTroughPct': round(float((p_[trough] / p_[peak_m] - 1) * 100), 2),
            'fromPeakToNovPct': round(float((p_.iloc[-1] / p_[peak_m] - 1) * 100), 2),
            'ytd2026Pct': round(float((p_.iloc[-1] / p_.loc['2025-12'] - 1) * 100), 2),
        }

    # 3. Sector calendar returns
    R = pd.DataFrame({c: monthly(fs, c) for c, _ in SECTORS}).dropna()
    cal = {}
    for c, _ in SECTORS:
        row = {}
        for y in range(2019, 2027):
            if y in printed:
                row[str(y)] = printed[y][c]
            elif y == 2026:
                cl = fs['indices'][c]['closes']
                row[str(y)] = round((cl['2026-11'] / cl['2025-12'] - 1) * 100, 2)
            else:
                part = R[c][R.index.year == y]
                row[str(y)] = round(float(((1 + part).prod() - 1) * 100), 2)
        cal[c] = row
        # The sheets print their own calendar row: compare 2019 to 2025
        own = fs['indices'][c]['calendarReturnPct'][c.upper()]
        for y in range(2019, 2026):
            v = own.get(str(y), own.get(y))
            if v is not None and abs(cal[c][str(y)] - v) > 0.1:
                problems.append(f'{c} {y}: {cal[c][str(y)]} vs sheet {v}')
    r25 = [cal[c]['2025'] for c, _ in SECTORS]
    r26 = [cal[c]['2026'] for c, _ in SECTORS]
    rho_s, p_s = stats.spearmanr(r25, r26)
    ihsg_cal = {str(y): round(rets[y], 2) for y in range(2019, 2026)}
    ihsg_cal['2026'] = round(ytd, 2)

    # 4. Momentum
    m66, legs66 = momentum(R, form=6, skip=0, hold=6)
    m121, _ = momentum(R, form=11, skip=1, hold=1)
    last = R.index[-1]
    top_now, bot_now = legs66[last]
    past6 = ((1 + R.iloc[-6:]).prod() - 1) * 100

    if problems:
        raise SystemExit('\n'.join(problems))

    names = dict(SECTORS)
    payload = {
        'model': 'IHSG calendar years since 1988, the large cap indices since 2017, IDX-IC sectors and a sector momentum test',
        'inputs': {
            'yearEnds': {'file': 'outlook-2027/data/idx-yearend-1987-2023.json', 'sha256': sha(BOOK), 'from': book['source']},
            'factSheets': {'file': 'outlook-2027/data/idx-factsheets-2026-10.json', 'sha256': sha(FS)},
            'yearlyStatistics': {'file': 'outlook-2027/data/idx-yearly-statistics-2024-2025.json', 'sha256': sha(YS)},
            'seki': L.meta('bi.ihsg'),
        },
        'checks': {
            'bookAgainstSekiYears': seki_checked, 'bookAgainstSekiTolerance': 0.01,
            'returnsAgainstFactSheetYears': fs_checked, 'returnsTolerancePoints': 0.1,
            'sectorCalendarAgainstSheets': '2019 to 2025, within 0.1 points',
            'ihsgPathAgainstOctoberClose': round(implied_oct, 3),
        },
        'ihsgYears': {
            'yearEnds': {str(y): ye[y] for y in years},
            'returnsPct': {str(y): round(r, 2) for y, r in rets.items()},
            'note': 'Price returns. 2024 year end from BI SEKI, 2025 from the IHSG fact sheet.',
            'ytd2026': {'through': '2026-11', 'close': nov_close, 'returnPct': round(ytd, 2), 'rankFromWorst': rank,
                        'of': len(ranked), 'note': 'Through 30 November. December is still to trade.'},
            'yearsWorseThan2026SoFar': worse,
            'nextYearSpearman': {'rho': round(float(rho), 3), 'p': round(float(p), 3), 'n': len(ys),
                                 'pairs': f'{ys[0]} and {ys[0] + 1} to {ys[-1]} and {ys[-1] + 1}'},
        },
        'largeCaps': {
            'rebasedDec2016': [[str(m), round(float(r['composite']), 2), round(float(r['lq45']), 2), round(float(r['idx30']), 2)]
                               for m, r in paths.iterrows()],
            'columns': ['month', 'IHSG', 'LQ45', 'IDX30'],
            'summary': big,
            'note': 'Compounded monthly returns to December 2025, then September to November 2026 from the closes. The IHSG path is scaled to its true year end closes. The LQ45 and IDX30 have no end of 2016 close here, so their figures since 2016 can be off by a few hundredths of a point.',
        },
        'sectors': {
            'names': names,
            'launchNote': 'IDX launched the IDX-IC sector indices on 25 January 2021, base date 13 July 2018. Sector months before February 2021 are IDX back calculations.',
            'calendarPct': cal, 'ihsgCalendarPct': ihsg_cal,
            'columns': [str(y) for y in range(2019, 2026)] + ['2026'],
            'note2026': 'January to November 2026.',
            'calendarSource': '2024 and 2025 are the calendar returns IDX prints in its yearly statistics. 2026 is the 30 November close over the December 2025 close. 2019 to 2023 compound the monthly returns on the fact sheets.',
            'rank2025Against2026': {'spearmanRho': round(float(rho_s), 3), 'p': round(float(p_s), 3), 'n': len(r25),
                                    'note': 'One cross section of eleven sectors. A description of 2026, not a tested rule.'},
        },
        'momentum': {
            'rule': 'Moskowitz and Grinblatt (1999): rank the eleven sectors on their past six month return, buy the top three, sell the bottom three, hold six months, overlapping portfolios averaged (Jegadeesh and Titman 1993).',
            'sixSix': summarise(m66, lambda n: 5),
            'twelveOneOne': {'rule': 'Rank on months t minus 11 to t minus 1, hold month t plus 1.',
                             **summarise(m121, nw_rule)},
            'monthlyLongShortPct': [[str(m), round(v * 100, 3)] for m, v in m66['ls'].items()],
            'sixSixByYearPct': {str(y): round(float(((1 + g).prod() - 1) * 100), 2) for y, g in m66['ls'].groupby(m66.index.year)},
            'sixSixExcluding2021': dict(zip(('meanMonthlyPct', 't'), (lambda r: (round(r[0] * 100, 3), round(r[1], 2)))(nw_t(m66['ls'][m66.index.year != 2021], 5)))),
            'signalNow': {'formedAt': str(last), 'past6mPct': {c: round(float(past6[c]), 2) for c, _ in SECTORS},
                          'top': top_now, 'bottom': bot_now},
        },
    }
    path = L.write('idx-history', payload)
    print('wrote', path)
    print(f"2026 to Nov {ytd:.2f}%  rank {rank} of {len(ranked)} from worst  worse: {[(w['year'], w['returnPct'], w['nextYearPct']) for w in worse]}")
    print(f"Spearman year to next {rho:.3f} p {p:.3f} n {len(ys)}")
    for c, v in big.items():
        print(c, v)
    for k in ('full', 'sinceLaunch'):
        a, b = payload['momentum']['sixSix'][k], payload['momentum']['twelveOneOne'][k]
        print('6/6', k, a)
        print('12-1/1', k, b)
    print('6/6 by year', payload['momentum']['sixSixByYearPct'], 'ex 2021', payload['momentum']['sixSixExcluding2021'])
    print('sectors 2025 vs 2026 spearman', payload['sectors']['rank2025Against2026'])
    print('signal now top', [names[c] for c in top_now], 'bottom', [names[c] for c in bot_now])


if __name__ == '__main__':
    main()
