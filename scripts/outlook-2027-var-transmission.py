"""How a Wall Street shock reaches Jakarta: a monthly VAR, tested out of sample.

Method (standard, documented):
- Sims (1980) vector autoregression on monthly changes, month-end values:
    US 10-year Treasury yield change (FRED DGS10, points),
    US equity log return (Nasdaq Composite, FRED NASDAQCOM, the longest month-end US
      index series in the frozen file; the S&P 500 month-end series starts only in 2017),
    broad dollar index log change (FRED DTWEXBGS),
    rupiah per dollar log change (BI SEKI Table V.41, middle rate),
    IHSG log return (BI SEKI Table III.3, extended with IDX closes from the weekly editions).
- Lag length by the Bayesian information criterion (Schwarz), up to 6 lags.
- Shocks identified by a Cholesky ordering with the US block first, because Indonesia is
  a small open economy whose markets do not move US yields or Wall Street within a month.
  Within the US block: yield, equities, dollar. The Indonesian answer to the US block as a
  whole does not depend on that inner order. A second ordering (IHSG before the rupiah) is
  run as a check.
- Impulse responses and their cumulative sums over 12 months, with 90% Monte Carlo bands
  (Lutkepohl 2005), and the 12-month forecast error variance decomposition.
- Granger causality tests from US equities to IHSG and to the rupiah.

Out-of-sample tests, recursive, January 2017 onward (lag length re-chosen each month):
- Unconditional one-step forecasts of IHSG and the rupiah from the VAR against the
  historical mean and against no change. Clark and West (2007) test for the nested
  comparison with the mean.
- Conditional test, which is how the outlook uses the model: given the realised US equity
  return in a month, does the beta estimated only on earlier months forecast the IHSG
  return better than the historical mean? Same for the rupiah.
- Robustness: the same VAR with the S&P 500 month-end series (2017 onward, short sample).

Usage: python scripts/outlook-2027-var-transmission.py
"""
import warnings

import numpy as np
import pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.api import VAR

import outlook2027_lib as L

warnings.filterwarnings('ignore')
SEED = 20261208
H = 12
MAXLAGS = 6
OOS_START = pd.Period('2017-01', 'M')
END = pd.Period('2026-10', 'M')  # last month in which every series has a value


def build(equity_key='fred.NASDAQCOM'):
    ihsg, ext = L.ihsg_monthly()
    lv = pd.DataFrame({
        'us10y': L.series('fred.DGS10'),
        'usEq': L.series(equity_key),
        'dollar': L.series('fred.DTWEXBGS'),
        'usdidr': L.usdidr_monthly()[0],
        'ihsg': ihsg,
    })
    df = pd.DataFrame({
        'us10y': lv['us10y'].diff(),
        'usEq': 100 * np.log(lv['usEq']).diff(),
        'dollar': 100 * np.log(lv['dollar']).diff(),
        'usdidr': 100 * np.log(lv['usdidr']).diff(),
        'ihsg': 100 * np.log(lv['ihsg']).diff(),
    }).loc[:END].dropna()
    return df, ext


def fit(df, order=None):
    m = VAR(df[order] if order else df)
    p = max(1, int(m.select_order(MAXLAGS).bic))
    return m.fit(p), p


def responses(res, shock, targets, repl=2000):
    irf = res.irf(H)
    names = list(res.names)
    j = names.index(shock)
    cum = irf.orth_cum_effects
    lo, hi = res.irf_errband_mc(orth=True, repl=repl, steps=H, signif=0.10, seed=SEED, cum=True)
    out = {}
    for t in targets:
        i = names.index(t)
        out[t] = {
            'impact': float(irf.orth_irfs[0, i, j]),
            'cum12': float(cum[H, i, j]), 'cum12Band90': [float(lo[H, i, j]), float(hi[H, i, j])],
            'path': [round(float(v), 4) for v in cum[:, i, j]],
            'pathLo': [round(float(v), 4) for v in lo[:, i, j]], 'pathHi': [round(float(v), 4) for v in hi[:, i, j]],
        }
    out['shockSize'] = float(np.sqrt(res.sigma_u.loc[shock, shock]))
    return out


def clark_west(actual, model, bench):
    """Clark and West (2007) adjusted MSPE statistic for nested models (one-sided, model better if large)."""
    a, m, b = map(np.asarray, (actual, model, bench))
    f = (a - b) ** 2 - ((a - m) ** 2 - (b - m) ** 2)
    ols = sm.OLS(f, np.ones_like(f)).fit(cov_type='HAC', cov_kwds={'maxlags': 1})
    return float(ols.tvalues[0])


def oos(df):
    rows = []
    for t in df.index[df.index >= OOS_START]:
        hist = df.loc[:t - 1]
        res, p = fit(hist)
        fc = res.forecast(hist.values[-p:], 1)[0]
        names = list(res.names)
        # conditional: beta of target on same-month US equity return, estimated on months before t
        row = {'t': t, 'lags': p}
        for v in ('ihsg', 'usdidr'):
            b = np.polyfit(hist['usEq'], hist[v], 1)
            row.update({f'{v}_actual': df.at[t, v], f'{v}_var': fc[names.index(v)],
                        f'{v}_mean': hist[v].mean(), f'{v}_cond': b[0] * df.at[t, 'usEq'] + b[1]})
        rows.append(row)
    o = pd.DataFrame(rows).set_index('t')
    out = {'start': str(o.index[0]), 'end': str(o.index[-1]), 'n': int(len(o)),
           'lagsChosen': {str(k): int(v) for k, v in o['lags'].value_counts().items()}}
    for v in ('ihsg', 'usdidr'):
        a = o[f'{v}_actual']
        out[v] = {
            'unconditional': {
                'oosR2_vsMean': L.oos_r2(a, o[f'{v}_var'], o[f'{v}_mean']),
                'oosR2_vsNoChange': L.oos_r2(a, o[f'{v}_var'], np.zeros(len(a))),
                'clarkWestT_vsMean': clark_west(a, o[f'{v}_var'], o[f'{v}_mean']),
            },
            'conditionalOnUSEquity': {
                'oosR2_vsMean': L.oos_r2(a, o[f'{v}_cond'], o[f'{v}_mean']),
                'clarkWestT_vsMean': clark_west(a, o[f'{v}_cond'], o[f'{v}_mean']),
            },
        }
    return out


def rolling_beta(df, window=36):
    out = {}
    for v in ('ihsg', 'usdidr'):
        b = []
        for i in range(window, len(df) + 1):
            w = df.iloc[i - window:i]
            b.append((str(df.index[i - 1]), float(np.polyfit(w['usEq'], w[v], 1)[0])))
        vals = np.array([x[1] for x in b])
        out[v] = {'window': window, 'min': float(vals.min()), 'max': float(vals.max()),
                  'minMonth': b[int(vals.argmin())][0], 'maxMonth': b[int(vals.argmax())][0],
                  'latest': b[-1][1], 'latestMonth': b[-1][0]}
    return out


def summary(df, label):
    res, p = fit(df)
    fevd = res.fevd(H).decomp  # (equation, step, shock)
    names = list(res.names)
    us = [names.index(k) for k in ('us10y', 'usEq', 'dollar')]
    fe = {}
    for t in ('usdidr', 'ihsg'):
        i = names.index(t)
        fe[t] = {'fromUSBlock': float(fevd[i, H - 1, us].sum()),
                 'fromUSEquity': float(fevd[i, H - 1, names.index('usEq')]),
                 'fromOwnAndRupiahOrIHSG': float(fevd[i, H - 1, [names.index('usdidr'), names.index('ihsg')]].sum())}
    gc = {t: {'F': float(r.test_statistic), 'p': float(r.pvalue)}
          for t, r in ((t, res.test_causality(t, ['usEq'], kind='f')) for t in ('ihsg', 'usdidr'))}
    resp = responses(res, 'usEq', ['usEq', 'ihsg', 'usdidr'])
    # pass-through: cumulative IHSG move per 1% cumulative US equity move after a US equity shock
    pt = {t: resp[t]['cum12'] / resp['usEq']['cum12'] for t in ('ihsg', 'usdidr')}
    return {
        'label': label, 'sample': [str(df.index[0]), str(df.index[-1])], 'n': int(len(df)), 'lagsBIC': p,
        'stable': bool(res.is_stable()), 'residCorr': res.resid.corr().round(3).to_dict(),
        'usEquityShock': resp, 'passThrough12m': pt,
        'fevd12m': fe, 'grangerFromUSEquity': gc,
    }, res


def main():
    df, ext = build('fred.NASDAQCOM')
    main_res, res = summary(df, 'Nasdaq Composite as the US equity variable')

    # Ordering check: IHSG before the rupiah
    alt, _ = fit(df, ['us10y', 'usEq', 'dollar', 'ihsg', 'usdidr'])
    alt_resp = responses(alt, 'usEq', ['usEq', 'ihsg', 'usdidr'], repl=500)

    # S&P 500 robustness, short sample
    sp, _ = build('fred.SP500')
    sp_res, _ = summary(sp, 'S&P 500 as the US equity variable (short sample)')

    test = oos(df)
    rb = rolling_beta(df)

    out = {
        'model': 'Wall Street to Jakarta transmission VAR',
        'method': 'Sims (1980) VAR on monthly changes, BIC lag length, Cholesky ordering US 10-year yield, US equities, broad dollar, rupiah, IHSG. Cumulative orthogonalised impulse responses with 90% Monte Carlo bands, 12-month variance decomposition, Granger tests. Recursive out-of-sample tests from January 2017 against the historical mean (Clark and West 2007).',
        'data': ['fred.DGS10', 'fred.NASDAQCOM', 'fred.SP500', 'fred.DTWEXBGS', 'bi.usdidr plus JISDOR for November 2026', 'bi.ihsg plus weekly edition closes'],
        'units': 'Changes in percent (log points times 100), yield change in percentage points, monthly.',
        'ihsgExtendedWith': ext,
        'main': main_res,
        'orderingCheck_ihsgBeforeRupiah': alt_resp,
        'sp500Robustness': sp_res,
        'outOfSample': test,
        'rollingBeta36m': rb,
        'note': 'The VAR describes average co-movement since 2010. It does not forecast next month: see outOfSample. Its use in the outlook is the conditional mapping, how far IHSG and the rupiah have tended to move when Wall Street moves.',
    }
    path = L.write('var-transmission', out)

    def show(r):
        s = r['usEquityShock']
        print(f"{r['label']}: {r['sample']} n={r['n']} lags={r['lagsBIC']} stable={r['stable']} shock {s['shockSize']:.2f}%")
        for t in ('usEq', 'ihsg', 'usdidr'):
            print(f"   {t:7s} impact {s[t]['impact']:+.2f}  cum12 {s[t]['cum12']:+.2f}  band {s[t]['cum12Band90'][0]:+.2f}..{s[t]['cum12Band90'][1]:+.2f}")
        print('   pass-through', {k: round(v, 3) for k, v in r['passThrough12m'].items()})
        print('   fevd12', {k: {a: round(b, 3) for a, b in v.items()} for k, v in r['fevd12m'].items()})
        print('   granger', r['grangerFromUSEquity'])
    show(main_res)
    print('ordering check', {k: (round(v['cum12'], 2) if isinstance(v, dict) else round(v, 2)) for k, v in alt_resp.items()})
    show(sp_res)
    print('OOS', test)
    print('rolling beta', rb)
    print('wrote', path)


if __name__ == '__main__':
    main()
