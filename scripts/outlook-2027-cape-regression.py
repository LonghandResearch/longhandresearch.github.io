"""CAPE against subsequent S&P 500 real total returns, in sample and out of sample.

Method (standard, documented):
- Campbell and Shiller (1998): regress the annualised real total return over the next
  h months on log CAPE. In-sample standard errors are Newey and West (1987) HAC with
  h lags, because overlapping windows make residuals serially correlated.
- Goyal and Welch (2008), Campbell and Thompson (2008): out of sample, re-estimate the
  regression each month using only windows that had finished by that month, forecast
  the next h months, and compare with the historical mean of finished windows.
  Out-of-sample R squared above zero means CAPE beat the historical mean.

Horizons: 120 months (10 years) and 12 months (1 year). Forecasts start in January 1950.

Usage: python scripts/outlook-2027-cape-regression.py
"""
import numpy as np
import pandas as pd
import statsmodels.api as sm

import outlook2027_lib as L

OOS_START = pd.Period('1950-01', 'M')


def forward_return(real_tr, h):
    return (real_tr.shift(-h) / real_tr) ** (12 / h) - 1


def run(h):
    df = L.shiller_frame()
    data = pd.DataFrame({'y': forward_return(df['real_tr'], h), 'x': np.log(df['cape'])})
    pairs = data.dropna()

    X = sm.add_constant(pairs['x'])
    fit = sm.OLS(pairs['y'], X).fit(cov_type='HAC', cov_kwds={'maxlags': h})

    # Out of sample. At origin t, only windows that ended by t are known: origins s with s + h <= t.
    origins = [t for t in pairs.index if t >= OOS_START]
    rows = []
    for t in origins:
        known = pairs.loc[:t - h]
        if len(known) < 120:
            continue
        b = np.polyfit(known['x'], known['y'], 1)
        rows.append((t, pairs.at[t, 'y'], b[0] * pairs.at[t, 'x'] + b[1], known['y'].mean()))
    oos = pd.DataFrame(rows, columns=['t', 'actual', 'cape', 'mean']).set_index('t')
    r2 = L.oos_r2(oos['actual'], oos['cape'], oos['mean'])

    # Sub-period check: the result should not rest on one era.
    split = {}
    for a, b in [('1950-01', '1979-12'), ('1980-01', '1999-12'), ('2000-01', '2026-12')]:
        part = oos.loc[a:b]
        if len(part) > 24:
            split[f'{a[:4]}-{b[:4]}'] = {'n': len(part), 'oosR2': L.oos_r2(part['actual'], part['cape'], part['mean'])}

    # Current forecast: latest full CAPE month, full-sample fit, with an empirical band
    # from the in-sample residuals (10th and 90th percentiles).
    cape_now = df['cape'].dropna()
    t_now = cape_now.index[-1]
    x_now = np.log(cape_now.iloc[-1])
    point = fit.params['const'] + fit.params['x'] * x_now
    resid = fit.resid
    band = [point + np.percentile(resid, 10), point + np.percentile(resid, 90)]

    # How unusual is today's CAPE in the history used?
    pct_rank = (df['cape'].dropna() < cape_now.iloc[-1]).mean()

    chart = None
    if h == 120:
        # every month's CAPE and the real return over the following ten years, for the scatter
        chart = {'points': [[str(t), round(float(np.exp(x)), 2), round(float(y), 4)] for t, x, y in zip(pairs.index, pairs['x'], pairs['y'])],
                 'fields': ['month', 'cape', 'annualRealReturnNext10y']}
    return {
        'chart': chart,
        'horizonMonths': h,
        'sample': [str(pairs.index[0]), str(pairs.index[-1])],
        'n': int(len(pairs)),
        'inSample': {
            'intercept': fit.params['const'], 'slopeLogCape': fit.params['x'],
            'slopeT_HAC': fit.tvalues['x'], 'r2': fit.rsquared,
        },
        'outOfSample': {
            'start': str(oos.index[0]), 'end': str(oos.index[-1]), 'n': int(len(oos)),
            'oosR2_vsHistoricalMean': r2,
            'rmseCape': float(np.sqrt(np.mean((oos['actual'] - oos['cape']) ** 2))),
            'rmseMean': float(np.sqrt(np.mean((oos['actual'] - oos['mean']) ** 2))),
            'bySubperiod': split,
            'note': 'Overlapping windows: the out-of-sample observations are not independent, so no p-value is given.',
        },
        'current': {
            'capeMonth': str(t_now), 'cape': cape_now.iloc[-1], 'capePercentileSince1881': pct_rank,
            'forecastAnnualRealReturn': point, 'band10to90': band,
            'note': 'December 2026 CAPE uses a partial month of prices (Shiller file).',
        },
    }


def main():
    out = {
        'model': 'CAPE regression on forward S&P 500 real total returns',
        'method': 'Campbell and Shiller (1998) regression on log CAPE, Newey-West HAC errors, recursive out-of-sample test against the historical mean (Goyal and Welch 2008, Campbell and Thompson 2008).',
        'data': ['shiller.price', 'shiller.dividend', 'shiller.cpi', 'shiller.cape'],
        'results': {f'{h}m': run(h) for h in (120, 12)},
    }
    path = L.write('cape-regression', out)
    for k, r in out['results'].items():
        print(k, 'in-sample slope', round(r['inSample']['slopeLogCape'], 4), 't', round(r['inSample']['slopeT_HAC'], 2),
              'R2', round(r['inSample']['r2'], 3), '| OOS R2', round(r['outOfSample']['oosR2_vsHistoricalMean'], 3),
              r['outOfSample']['bySubperiod'], '| now', r['current']['capeMonth'], round(r['current']['cape'], 2),
              'fc', round(r['current']['forecastAnnualRealReturn'], 4), [round(b, 4) for b in r['current']['band10to90']])
    print('wrote', path)


if __name__ == '__main__':
    main()
