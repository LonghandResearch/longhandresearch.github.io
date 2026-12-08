"""Our own forecasts for six commodity prices in 2027 and 2028, and a real-time test of each method.

Question: from the November 2026 price, what will each commodity average in calendar 2027 and 2028?
The test asks the same question at every month in the past: standing at month t, with only the data
known then, forecast the average of months t+2 to t+13 (the next calendar year when t is November)
and of months t+14 to t+25 (the year after).

Methods, each a standard benchmark in the commodity forecasting literature:
  rw     No change. The forecast for every month is the price of month t.
         (Alquist, Kilian and Vigfusson 2013 for oil; Bowman and Husain 2004 for 15 commodities.)
  drift  No change plus the average monthly log change since 1960, estimated on data up to t.
  ar     Autoregression on monthly log changes. Lag order 1 to 12 chosen by BIC on data up to t,
         iterated forward. Captures momentum or reversal in recent changes.
  mr     Mean reversion of the real price (Pindyck 1999, Cashin, Liang and McDermott 2000).
         The log price deflated by US CPI follows an AR(1), estimated on data up to t, and reverts
         toward its own historical mean. Nominal forecast adds inflation at the past 12 months' rate.
         CPI is lagged one month, as it is published after the price.
  mom    Time-series momentum (Moskowitz, Ooi and Pedersen 2012) as a predictive regression: the
         future log change to the target average on the past 12 months' log change, fitted by least
         squares on the pairs whose outcome was already known at t.

Scores: ratio of mean squared log errors against no change (below 1 means better), the Diebold and
Mariano (1995) t statistic with Newey-West errors whose lags cover the overlapping windows, and the
share of origins that called the direction right. The forecast for the 2027 average is the chosen
method's value. For a reader who budgets in yearly averages, we also give the share of past errors
that would put the target average above the average of January to November 2026. Origins run monthly from January 1985 (coal: 1990)
so that every method has at least 15 years of data, to the last origin whose target is complete.

Rule, fixed before looking at the results: a method replaces no change only if its error ratio is
below 1 and its Diebold and Mariano t is below -1.96, the usual 5% test. If none passes, the forecast
is no change. The band is the 10th to 90th percentile of the chosen method's own past log errors at
that horizon, applied to its current forecast. Nothing is assumed about the shape of the errors.

Usage: python scripts/outlook-2027-commodity-forecast.py [--write]
"""
import sys

import numpy as np
import pandas as pd
import statsmodels.api as sm

import outlook2027_lib as L

KEYS = [('gasEurope', 'Gas, Europe'), ('coalAustralia', 'Coal, Australian'), ('palmOil', 'Palm oil'),
        ('copper', 'Copper'), ('nickel', 'Nickel'), ('gold', 'Gold')]
FIRST_ORIGIN = {'coalAustralia': '1990-01'}
DEFAULT_FIRST = '1985-01'
HORIZONS = {'next': (2, 13), 'after': (14, 25)}
METHODS = ['rw', 'drift', 'ar', 'mr', 'mom']
COVER_FROM = '2000-01'
SPLIT = '2005-01'   # origins before and after, to show whether a result holds in both halves
MAXLAG = 12


def ar_fit(dp):
    """Fit AR(p) on log changes with a constant, p by BIC in 1..12. Returns (const, coefs)."""
    best = None
    y_all = dp.values
    for p in range(1, MAXLAG + 1):
        y = y_all[MAXLAG:]
        X = np.column_stack([np.ones(len(y))] + [y_all[MAXLAG - k:len(y_all) - k] for k in range(1, p + 1)])
        beta, *_ = np.linalg.lstsq(X, y, rcond=None)
        resid = y - X @ beta
        n = len(y)
        bic = n * np.log(resid @ resid / n) + (p + 1) * np.log(n)
        if best is None or bic < best[0]:
            best = (bic, beta[0], beta[1:])
    return best[1], best[2]


def ar_path(dp, last, steps):
    c, phi = ar_fit(dp)
    hist = list(dp.values[-len(phi):])
    out, level = [], last
    for _ in range(steps):
        d = c + sum(phi[k] * hist[-1 - k] for k in range(len(phi)))
        hist.append(d)
        level += d
        out.append(level)
    return np.array(out)


def mr_path(real, last_real, infl, last_nominal_cpi, steps):
    y, x = real.values[1:], real.values[:-1]
    X = np.column_stack([np.ones(len(x)), x])
    (a, b), *_ = np.linalg.lstsq(X, y, rcond=None)
    if not (0 < b < 1):
        r = np.full(steps, last_real)
    else:
        mu = a / (1 - b)
        r = np.array([mu + b ** h * (last_real - mu) for h in range(1, steps + 1)])
    # back to nominal: real path plus CPI carried forward at the past 12 months' monthly rate
    cpi_path = last_nominal_cpi + infl * np.arange(2, steps + 2)   # CPI is one month behind the price
    return r + cpi_path


def paths(p, cpi, t, steps):
    """All method paths for months t+1..t+steps, in log price, using data up to t only."""
    hist = p.loc[:t]
    last = hist.iloc[-1]
    dp = hist.diff().dropna()
    out = {'rw': np.full(steps, last),
           'drift': last + dp.mean() * np.arange(1, steps + 1),
           'ar': ar_path(dp, last, steps)}
    c = cpi.loc[:t - 1]
    real = (hist.loc[:t - 1] - c.reindex(hist.loc[:t - 1].index)).dropna()
    last_real = last - c.iloc[-1]
    # yearly inflation by date, not by position: BLS published no CPI for October 2025, so the
    # series has a gap and twelve rows back is not always twelve months back
    prior = c.loc[:c.index[-1] - 12]
    infl = (c.iloc[-1] - prior.iloc[-1]) / (c.index[-1] - prior.index[-1]).n
    out['mr'] = mr_path(real, last_real, infl, c.iloc[-1], steps)
    return out


def avg_log(path_logs, a, b):
    """Log of the average price over steps a..b (1-based), from a log path."""
    return float(np.log(np.mean(np.exp(path_logs[a - 1:b]))))


def dm(e_model, e_bench, lags):
    d = np.asarray(e_model) ** 2 - np.asarray(e_bench) ** 2
    if np.allclose(d, 0):
        return 0.0
    ols = sm.OLS(d, np.ones_like(d)).fit(cov_type='HAC', cov_kwds={'maxlags': lags})
    return float(ols.tvalues[0])


def run(key):
    p = np.log(L.series(f'worldbank.{key}')).dropna()
    cpi = np.log(L.series('fred.CPIAUCSL'))
    first = pd.Period(FIRST_ORIGIN.get(key, DEFAULT_FIRST), 'M')
    steps = max(b for _, b in HORIZONS.values())
    rows = []
    # momentum regression pairs: x = past 12 month log change, y = log change to each target average
    idx = list(p.index)
    pos = {m: i for i, m in enumerate(idx)}
    pv = p.values
    x_all = np.full(len(pv), np.nan)
    x_all[12:] = pv[12:] - pv[:-12]
    y_all = {}
    for hn, (a, b) in HORIZONS.items():
        y = np.full(len(pv), np.nan)
        for i in range(len(pv) - b):
            y[i] = np.log(np.mean(np.exp(pv[i + a:i + b + 1]))) - pv[i]
        y_all[hn] = y

    def mom(t, hn):
        i, b = pos[t], HORIZONS[hn][1]
        known = np.arange(12, i - b + 1)
        xs, ys = x_all[known], y_all[hn][known]
        X = np.column_stack([np.ones(len(xs)), xs])
        (al, be), *_ = np.linalg.lstsq(X, ys, rcond=None)
        return float(pv[i] + al + be * x_all[i])

    for t in p.index[(p.index >= first)]:
        if t + 13 > p.index[-1]:
            break
        pa = paths(p, cpi, t, steps)
        row = {'origin': str(t), 'now': float(p[t])}
        for hn, (a, b) in HORIZONS.items():
            months = [t + i for i in range(a, b + 1)]
            if months[-1] > p.index[-1]:
                continue
            row[f'actual_{hn}'] = float(np.log(np.mean(np.exp(p[months]))))
            for m in METHODS[:-1]:
                row[f'{m}_{hn}'] = avg_log(pa[m], a, b)
            row[f'mom_{hn}'] = mom(t, hn)
        rows.append(row)
    df = pd.DataFrame(rows).set_index('origin')

    test = {}
    for hn, (a, b) in HORIZONS.items():
        sub = df.dropna(subset=[f'actual_{hn}'])
        e_rw = sub[f'actual_{hn}'] - sub[f'rw_{hn}']
        lags = b
        res = {'origins': int(len(sub)), 'first': sub.index[0], 'last': sub.index[-1],
               'rmseRw': float(np.sqrt(np.mean(e_rw ** 2))), 'methods': {}}
        for m in METHODS[1:]:
            e = sub[f'actual_{hn}'] - sub[f'{m}_{hn}']
            ratio = float(np.mean(e ** 2) / np.mean(e_rw ** 2))
            up_actual = np.sign(sub[f'actual_{hn}'] - sub['now'])
            up_model = np.sign(sub[f'{m}_{hn}'] - sub['now'])
            halves = {}
            for name, mask in (('before', sub.index < SPLIT), ('from', sub.index >= SPLIT)):
                halves[name] = float(np.mean(e[mask] ** 2) / np.mean(e_rw[mask] ** 2))
            res['methods'][m] = {'msfeRatio': ratio, 'dmT': dm(e, e_rw, lags),
                                 'directionHit': float(np.mean(up_actual == up_model)),
                                 'ratioByHalf': halves}
        passing = [m for m, r in res['methods'].items() if r['msfeRatio'] < 1 and r['dmT'] < -1.96]
        chosen = min(passing, key=lambda m: res['methods'][m]['msfeRatio']) if passing else 'rw'
        e_ch = sub[f'actual_{hn}'] - sub[f'{chosen}_{hn}']
        res['chosen'] = chosen
        res['passing'] = passing
        res['errorQuantiles'] = {q: float(np.quantile(e_ch, q / 100)) for q in (10, 25, 50, 75, 90)}
        res['shareAboveForecast'] = float(np.mean(e_ch > 0))
        res['_errors'] = [float(v) for v in e_ch]
        # Real-time check of the band: at each origin from 2000, the 10th to 90th percentile of the
        # errors whose outcome was already known, applied to that origin's forecast. Should hold ~80%.
        org = pd.PeriodIndex(sub.index, freq='M')
        inside, below, above = 0, 0, 0
        for j, t in enumerate(org):
            if t < pd.Period(COVER_FROM, 'M'):
                continue
            known = e_ch.values[(org + b) <= t]
            lo, hi = np.quantile(known, 0.10), np.quantile(known, 0.90)
            v = e_ch.values[j]
            inside += lo <= v <= hi
            below += v < lo
            above += v > hi
        n = inside + below + above
        res['bandCheck'] = {'from': COVER_FROM, 'origins': int(n), 'inside': inside / n, 'below': below / n, 'above': above / n}
        test[hn] = res

    # Current forecast from the last month, November 2026
    t = p.index[-1]
    pa = paths(p, cpi, t, steps)
    now = float(np.exp(p[t]))
    y26 = np.exp(p[[x for x in p.index if x.year == 2026]])
    avg26 = float(y26.mean())
    cur = {'origin': str(t), 'price': now, 'avg2026JanNov': avg26, 'byHorizon': {}}
    for hn, (a, b) in HORIZONS.items():
        months = [str(t + i) for i in (a, b)]
        per = {m: float(np.exp(avg_log(pa[m], a, b))) for m in METHODS[:-1]}
        per['mom'] = float(np.exp(mom(t, hn)))
        ch = test[hn]['chosen']
        base = np.log(per[ch])
        q = test[hn]['errorQuantiles']
        errs = np.array(test[hn]['_errors'])
        cur['byHorizon'][hn] = {
            'months': months, 'byMethod': per, 'chosen': ch, 'forecast': per[ch],
            'p10': float(np.exp(base + q[10])), 'p25': float(np.exp(base + q[25])),
            'p75': float(np.exp(base + q[75])), 'p90': float(np.exp(base + q[90])),
            'p10VsNowPct': (float(np.exp(base + q[10])) / now - 1) * 100,
            'p90VsNowPct': (float(np.exp(base + q[90])) / now - 1) * 100,
            'probAboveAvg2026': float(np.mean(base + errs > np.log(avg26))),
            'probAboveNow': float(np.mean(base + errs > np.log(now))),
        }
    for hn in HORIZONS:
        test[hn].pop('_errors')
    return {'test': test, 'current': cur}


def main():
    out = {'model': 'Own forecasts of six commodity prices for 2027 and 2028, with a real-time test of four standard methods',
           'method': __doc__.split('Usage:')[0].strip(),
           'inputs': {'series': 'outlook-2027/data/series-2026-12-07.json', 'prices': 'World Bank Pink Sheet monthly, nominal dollars',
                      'cpi': 'FRED CPIAUCSL, lagged one month'},
           'rule': 'A method replaces no change only if its error ratio is below 1 and its Diebold and Mariano t is below -1.96. Otherwise no change.',
           'results': {}}
    for key, label in KEYS:
        r = run(key)
        r['label'] = label
        out['results'][key] = r
        for hn in HORIZONS:
            te, cu = r['test'][hn], r['current']['byHorizon'][hn]
            ms = ' '.join(f"{m}:{v['msfeRatio']:.3f}/{v['dmT']:+.2f}/hit{v['directionHit']:.2f}/[{v['ratioByHalf']['before']:.2f},{v['ratioByHalf']['from']:.2f}]" for m, v in te['methods'].items())
            print(f"{key:13} {hn:5} band {te['bandCheck']['inside']:.2f} in, {te['bandCheck']['below']:.2f} below, {te['bandCheck']['above']:.2f} above, n {te['bandCheck']['origins']}")
            print(f"{key:13} {hn:5} n={te['origins']} {te['first']}..{te['last']} rmseRw={te['rmseRw']:.3f} {ms} -> {te['chosen']}")
            print(f"{'':13} now {r['current']['price']:.2f} avg26 {r['current']['avg2026JanNov']:.2f} fc {cu['forecast']:.2f} P>avg26 {cu['probAboveAvg2026']:.2f} P>now {cu['probAboveNow']:.2f} band {cu['p10']:.2f}..{cu['p90']:.2f} ({cu['p10VsNowPct']:+.1f}%..{cu['p90VsNowPct']:+.1f}%) methods {{{', '.join(f'{m}:{v:.2f}' for m, v in cu['byMethod'].items())}}}")
    if '--write' in sys.argv:
        L.write('commodity-forecast', out)


if __name__ == '__main__':
    main()
