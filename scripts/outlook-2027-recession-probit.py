"""Yield-curve recession probit, checked against the New York Fed and tested out of sample.

Method (Estrella and Mishkin 1998; Estrella and Trubin 2006, the New York Fed model):
- y(t) = 1 if month t + 12 is an NBER recession month (FRED USREC).
- x(t) = the 10-year minus 3-month Treasury spread, bond-equivalent, monthly average
  (New York Fed series, so the input is the one the New York Fed uses).
- Probit P(y=1) = Phi(a + b x).

Checks:
- Re-estimate on the New York Fed's own sample start (1959) and compare the fitted
  probabilities with the New York Fed's published probability series.
- Out of sample from January 1985: re-estimate each month on pairs whose outcome was
  already known (t' + 12 <= t), forecast month t + 12. Score with the Brier score
  against the base rate known at t (the share of recession months so far).
- Is the Brier edge more than chance? Diebold and Mariano (1995) t statistic on the loss gap
  (base - y)^2 - (p - y)^2, with a Newey and West (1987) variance over 11 lags for the 12 month horizon.
  The oil forecast test on the page uses the same rule.

Usage: python scripts/outlook-2027-recession-probit.py
"""
import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy.stats import norm

import outlook2027_lib as L

H = 12
OOS_START = pd.Period('1985-01', 'M')


def main():
    spread = L.series('nyfed.spread10y3m')
    rec = L.series('fred.USREC')
    nyfed = L.series('nyfed.recessionProbability')

    df = pd.DataFrame({'x': spread, 'rec_ahead': rec.shift(-H)}).dropna(subset=['x'])
    pairs = df.dropna()
    pairs = pairs.loc['1959-01':]

    fit = sm.Probit(pairs['rec_ahead'], sm.add_constant(pairs['x'])).fit(disp=0)
    a, b = fit.params['const'], fit.params['x']

    # Compare with the New York Fed probability, which is dated at the target month.
    ours = pd.Series(norm.cdf(a + b * df['x']), index=df.index + H)
    both = pd.concat([ours.rename('ours'), nyfed.rename('nyfed')], axis=1).dropna()
    gap = (both['ours'] - both['nyfed']).abs()

    # Out of sample
    rows = []
    for t in pairs.index:
        if t < OOS_START:
            continue
        known = pairs.loc[:t - H]
        f = sm.Probit(known['rec_ahead'], sm.add_constant(known['x'])).fit(disp=0)
        p = norm.cdf(f.params['const'] + f.params['x'] * pairs.at[t, 'x'])
        base = known['rec_ahead'].mean()
        rows.append((t, pairs.at[t, 'rec_ahead'], p, base))
    oos = pd.DataFrame(rows, columns=['t', 'y', 'p', 'base']).set_index('t')
    brier_model = np.mean((oos['p'] - oos['y']) ** 2)
    brier_base = np.mean((oos['base'] - oos['y']) ** 2)

    # How the model did around each recession in the test window
    episodes = []
    y = oos['y']
    starts = y[(y == 1) & (y.shift(1, fill_value=0) == 0)].index
    for s in starts:
        target = s + H  # first recession month
        lead = oos.loc[s - 12:s, 'p']  # forecasts made 12 to 24 months before the recession began
        episodes.append({'firstRecessionMonth': str(target), 'maxProbIn12mBeforeOrigin': lead.max(),
                         'probAtOrigin': oos.at[s, 'p']})
    false_alarms = oos[(oos['p'] > 0.5) & (oos['y'] == 0)]

    # Diebold-Mariano on the Brier loss gap, Newey-West variance with H - 1 lags
    d = ((oos['base'] - oos['y']) ** 2 - (oos['p'] - oos['y']) ** 2).to_numpy()
    e = d - d.mean()
    lr = e @ e / len(d)
    for k in range(1, H):
        lr += 2 * (1 - k / H) * (e[k:] @ e[:-k]) / len(d)
    dm_t = d.mean() / np.sqrt(lr / len(d))

    # Highest reading made in the 12 months before each recession began, dated by the month of the reading
    r_all = rec.dropna()
    rec_starts = r_all[(r_all == 1) & (r_all.shift(1, fill_value=0) == 0)].index
    before = []
    for s0 in rec_starts:
        if s0 < OOS_START + H:
            continue
        win = oos.loc[s0 - 12:s0 - 1, 'p']
        before.append({'firstRecessionMonth': str(s0), 'readingMonth': str(win.idxmax()), 'probability': float(win.max())})

    x_now = spread.dropna()
    t_now = x_now.index[-1]
    p_now = norm.cdf(a + b * x_now.iloc[-1])

    out = {
        'model': 'Yield-curve recession probit (10-year minus 3-month)',
        'method': 'Estrella and Mishkin (1998) probit of NBER recession 12 months ahead on the New York Fed 10y-3m spread. Recursive out-of-sample Brier test against the base rate.',
        'data': ['nyfed.spread10y3m', 'fred.USREC', 'nyfed.recessionProbability'],
        'fullSample': {'sample': [str(pairs.index[0]), str(pairs.index[-1])], 'n': int(len(pairs)),
                       'intercept': a, 'slope': b, 'pseudoR2': fit.prsquared},
        'checkAgainstNYFed': {'overlapMonths': int(len(both)), 'meanAbsGap': gap.mean(), 'maxAbsGap': gap.max(),
                              'correlation': both['ours'].corr(both['nyfed']),
                              'note': 'The New York Fed estimates on its own sample, so small gaps are expected.'},
        'outOfSample': {'start': str(oos.index[0]), 'end': str(oos.index[-1]), 'n': int(len(oos)),
                        'brierModel': brier_model, 'brierBaseRate': brier_base,
                        'brierSkill': 1 - brier_model / brier_base,
                        'brierLossGapDmT': float(dm_t), 'dmNeweyWestLags': H - 1,
                        'baseRateAtLastOrigin': float(oos['base'].iloc[-1]),
                        'recessions': episodes,
                        'highestReadingIn12mBeforeRecession': before,
                        'falseAlarmMonthsAbove50pct': int(len(false_alarms)),
                        # Dated by the month of the spread reading. The chart is dated by the month the reading is about.
                        'falseAlarmSpan': [str(false_alarms.index.min()), str(false_alarms.index.max())] if len(false_alarms) else None,
                        'falseAlarmTargetSpan': [str(false_alarms.index.min() + H), str(false_alarms.index.max() + H)] if len(false_alarms) else None,
                        'highest': {'readingMonth': str(oos['p'].idxmax()), 'targetMonth': str(oos['p'].idxmax() + H),
                                    'probability': float(oos['p'].max())}},
        'current': {'spreadMonth': str(t_now), 'spread': x_now.iloc[-1], 'targetMonth': str(t_now + H),
                    'probability': p_now, 'nyfedPublishedForTarget': nyfed.get(t_now + H)},
    }
    # Monthly chart series dated at the target month: recursive out-of-sample probability,
    # the New York Fed's published probability, our full-sample fit and the NBER indicator.
    oos_t = pd.Series(oos['p'].values, index=oos.index + H)
    months = pd.period_range(OOS_START + H, max(ours.index.max(), nyfed.index.max()), freq='M')
    def r(v):
        return None if v is None or pd.isna(v) else round(float(v), 4)
    out['chart'] = {'fields': ['month', 'oosProbability', 'nyfedPublished', 'fullSampleFit', 'nberRecession'],
                    'rows': [[str(m), r(oos_t.get(m)), r(nyfed.get(m)), r(ours.get(m)), (None if pd.isna(rec.get(m, np.nan)) else int(rec.get(m)))] for m in months]}
    path = L.write('recession-probit', out)
    print('fit', round(a, 3), round(b, 3), 'pseudoR2', round(fit.prsquared, 3))
    print('vs NYFed mean gap', round(gap.mean(), 4), 'corr', round(out['checkAgainstNYFed']['correlation'], 4))
    print('OOS Brier', round(brier_model, 4), 'base', round(brier_base, 4), 'skill', round(1 - brier_model / brier_base, 3))
    print('DM t', round(dm_t, 3), 'base rate now', round(oos['base'].iloc[-1], 4))
    print('episodes', episodes)
    print('readings before', before)
    print('false alarms >50%', len(false_alarms), out['outOfSample']['falseAlarmSpan'])
    print('now', out['current'])
    print('wrote', path)


if __name__ == '__main__':
    main()
