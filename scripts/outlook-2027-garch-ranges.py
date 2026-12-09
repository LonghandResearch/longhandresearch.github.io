"""GARCH(1,1) volatility ranges for 2027, tested against a historical-variance benchmark.

Method:
- Bollerslev (1986) GARCH(1,1) with Student t errors and a zero mean, fitted with the
  arch package by maximum likelihood on log returns in percent. A zero mean is the usual
  choice for volatility ranges: the ranges then say how far prices may move, not which way.
- US indices use daily closes (FRED): S&P 500, Nasdaq Composite, Nasdaq 100, Dow. The
  12-month range is the distribution of the summed daily returns over 252 trading days,
  simulated from the fitted model (arch forecast, method="simulation").
- IHSG and the rupiah use month-end values (BI SEKI, IHSG extended with IDX closes from
  the weekly editions), horizon 12 months.
- Out-of-sample test (Patton 2011): fit on data up to a cut-off, then roll forward one
  step at a time with the parameters re-estimated every 21 days (daily) or 12 months
  (monthly). Compare the one-step variance forecast with the squared return, using
  QLIKE and MSE losses, against a rolling sample variance over the past 252 days (daily)
  or 36 months (monthly). Diebold and Mariano (1995) t statistic on the loss difference,
  with Newey-West errors.
- Horizon test: the same comparison for the summed variance over the next 21 and 252
  trading days, because a one-day test says little about a 12-month range.
- The board (next12mHistVariance) is centred by the stance model (stance.json, board block).
  Where a market's base rate of up years beat a coin flip and its historical mean beat zero out
  of sample, the board's log drift is sigma * PHI^-1(p), so that its chance of a rise equals the
  tested base rate p. Other series (Dow, rupiah) keep a zero drift. GARCH ranges stay zero mean.
  Run scripts/outlook-2027-stance.mjs first.

Usage: python scripts/outlook-2027-garch-ranges.py
"""
import json
import warnings

import numpy as np
import pandas as pd
import statsmodels.api as sm
from arch import arch_model
from arch.univariate import GARCH, StudentsT, ZeroMean

import outlook2027_lib as L

warnings.filterwarnings('ignore')
SEED = 20261208
SIMS = 4000


def fit(r):
    # The same model as arch_model(mean='Zero', vol='GARCH', dist='t'), built by hand so the Student t
    # draws used in the simulated ranges come from a seeded generator. With an unseeded distribution
    # the simulated percentiles moved a little on every run (found 8 December 2026).
    am = ZeroMean(r, volatility=GARCH(p=1, q=1), distribution=StudentsT(seed=np.random.default_rng(SEED)), rescale=False)
    return am.fit(disp='off')


def range_forecast(res, last_level, horizon):
    f = res.forecast(horizon=horizon, method='simulation', simulations=SIMS, reindex=False,
                     random_state=np.random.RandomState(SEED))
    paths = f.simulations.values[-1]  # SIMS x horizon, percent log returns
    cum = paths.sum(axis=1) / 100
    q = np.percentile(cum, [5, 10, 25, 50, 75, 90, 95])
    keys = ['p5', 'p10', 'p25', 'p50', 'p75', 'p90', 'p95']
    return {
        'lastLevel': last_level,
        'logReturn': dict(zip(keys, q)),
        'level': dict(zip(keys, last_level * np.exp(q))),
        'probFall10pct': float((cum < np.log(0.9)).mean()),
        'probFall20pct': float((cum < np.log(0.8)).mean()),
        'horizonVolPct': float(np.sqrt(f.variance.values[-1].sum())),  # over the whole horizon, not annualised
    }


def oos_test(r, start_frac, refit_every, window):
    n = len(r)
    first = int(n * start_frac)
    g_fc, h_fc, actual = [], [], []
    res = None
    for i in range(first, n):
        if res is None or (i - first) % refit_every == 0:
            res = fit(r.iloc[:i])
            params = res.params
        # one-step GARCH variance from data up to i-1 with fixed params
        am = arch_model(r.iloc[:i], mean='Zero', vol='GARCH', p=1, q=1, dist='t', rescale=False)
        f = am.fix(params).forecast(horizon=1, reindex=False)
        g_fc.append(f.variance.values[-1, 0])
        h_fc.append(r.iloc[i - window:i].var(ddof=1))
        actual.append(r.iloc[i] ** 2)
    g, h, a = map(np.asarray, (g_fc, h_fc, actual))

    out = {}
    for name, loss in (('QLIKE', lambda fc: a / fc + np.log(fc)), ('MSE', lambda fc: (a - fc) ** 2)):
        lg, lh = loss(g), loss(h)
        d = lg - lh
        ols = sm.OLS(d, np.ones_like(d)).fit(cov_type='HAC', cov_kwds={'maxlags': int(np.ceil(4 * (len(d) / 100) ** (2 / 9)))})
        out[name] = {'garchMean': lg.mean(), 'histMean': lh.mean(), 'dmT_negativeFavoursGarch': ols.tvalues[0]}
    out['n'] = int(len(a))
    out['start'] = str(r.index[first].date()) if hasattr(r.index[first], 'date') else str(r.index[first])
    return out


def _d(x):
    return str(x.date()) if hasattr(x, 'date') and not isinstance(x, pd.Period) else str(x)


def horizon_test(r, h, step=21, refit=252, window=252, min_train=1260, per_year=252):
    """Cumulative variance over the next h days: GARCH against the past-year sample variance.

    Origins every `step` days once `min_train` days are available, parameters refitted every
    `refit` days. Realised variance is the sum of squared daily returns over the next h days.
    Origins overlap when h > step, so the Diebold-Mariano errors use Newey-West with h/step lags.
    """
    n = len(r)
    g, b, a, dates = [], [], [], []
    params = None
    last_fit = None
    for i in range(min_train, n - h, step):
        if params is None or i - last_fit >= refit:
            params = fit(r.iloc[:i]).params
            last_fit = i
        am = arch_model(r.iloc[:i], mean='Zero', vol='GARCH', p=1, q=1, dist='t', rescale=False)
        g.append(am.fix(params).forecast(horizon=h, reindex=False).variance.values[-1].sum())
        b.append(r.iloc[i - window:i].var(ddof=1) * h)
        a.append(float((r.iloc[i:i + h] ** 2).sum()))
        dates.append(r.index[i])
    g, b, a = map(np.asarray, (g, b, a))
    lg, lb = a / g + np.log(g), a / b + np.log(b)
    d = lg - lb
    lags = max(1, int(np.ceil(h / step)))
    t = sm.OLS(d, np.ones_like(d)).fit(cov_type='HAC', cov_kwds={'maxlags': lags}).tvalues[0]
    return {'horizonDays': h, 'origins': int(len(a)), 'first': _d(dates[0]), 'last': _d(dates[-1]),
            'qlikeGarch': lg.mean(), 'qlikeHist': lb.mean(), 'dmT_negativeFavoursGarch': t,
            'meanForecastVolGarch': float(np.sqrt(np.mean(g) * per_year / h)), 'meanForecastVolHist': float(np.sqrt(np.mean(b) * per_year / h)),
            'meanRealisedVol': float(np.sqrt(np.mean(a) * per_year / h))}


STANCE = json.loads((L.OUT_DIR / 'stance.json').read_text(encoding='utf-8'))['board']


def hist_range(r, last_level, window, horizon, key):
    """Range from the past-window sample variance, scaled to the horizon, centred by the stance model.

    Quantiles of the normal distribution, since this is the benchmark the horizon test uses. The log
    drift is sigma * PHI^-1(p) where the stance gives the market a say, so P(rise) on the board = p.
    """
    from scipy.stats import norm
    sigma = np.sqrt(r.iloc[-window:].var(ddof=1) * horizon) / 100
    st = STANCE.get(key)
    p_up = st['probabilityHigher'] if st and st['applies'] else 0.5
    mu = float(sigma * norm.ppf(p_up))
    keys = ['p5', 'p10', 'p25', 'p50', 'p75', 'p90', 'p95']
    z = norm.ppf([0.05, 0.10, 0.25, 0.50, 0.75, 0.90, 0.95])
    return {'lastLevel': last_level, 'horizonVol': float(sigma), 'driftLog': mu, 'probRise': float(norm.cdf(mu / sigma)),
            'driftFrom': (f"stance.json board['{key}'], base rate {p_up:.4f}" if st and st['applies'] else 'none, zero drift'),
            'level': dict(zip(keys, last_level * np.exp(mu + z * sigma))),
            'probFall10pct': float(norm.cdf((np.log(0.9) - mu) / sigma)), 'probFall20pct': float(norm.cdf((np.log(0.8) - mu) / sigma))}


def main():
    results = {}
    # Daily US indices
    for key, label in (('fred.SP500', 'S&P 500'), ('fred.NASDAQCOM', 'Nasdaq Composite'),
                       ('fred.NASDAQ100', 'Nasdaq 100'), ('fred.DJIA', 'Dow Jones Industrial Average')):
        px = L.daily(key)
        r = 100 * np.log(px).diff().dropna()
        res = fit(r)
        p = res.params
        results[key] = {
            'label': label, 'frequency': 'daily', 'sample': [str(r.index[0].date()), str(r.index[-1].date())], 'n': int(len(r)),
            'params': {k: float(v) for k, v in p.items()}, 'persistence': float(p['alpha[1]'] + p['beta[1]']),
            'next12m': range_forecast(res, float(px.iloc[-1]), 252),
            'lastDate': str(px.index[-1].date()),
            'outOfSample': oos_test(r.iloc[-2520:] if len(r) > 2520 else r, 0.5, 21, 252),
            'horizonTests': [horizon_test(r, h) for h in (21, 252)],
            'next12mHistVariance': hist_range(r, float(px.iloc[-1]), 252, 252, key),
            'next1mGarch': range_forecast(res, float(px.iloc[-1]), 21),
        }
        print(label, 'done')

    # Monthly IHSG and rupiah
    ihsg, ext = L.ihsg_monthly()
    usdidr, uext = L.usdidr_monthly()
    for key, label, s, extra in (('ihsg', 'IHSG (Jakarta Composite)', ihsg, {'extendedWith': ext}),
                                 ('usdidr', 'Rupiah per US dollar (BI middle rate)', usdidr, {'extendedWith': uext})):
        r = 100 * np.log(s).diff().dropna()
        res = fit(r)
        p = res.params
        results[key] = {
            'label': label, 'frequency': 'monthly', 'sample': [str(r.index[0]), str(r.index[-1])], 'n': int(len(r)),
            'params': {k: float(v) for k, v in p.items()}, 'persistence': float(p['alpha[1]'] + p['beta[1]']),
            'next12m': range_forecast(res, float(s.iloc[-1]), 12),
            'lastMonth': str(s.index[-1]),
            'outOfSample': oos_test(r, 0.5, 12, 36),
            'horizonTests': [horizon_test(r, 12, step=1, refit=12, window=36, min_train=100, per_year=12)],
            'next12mHistVariance': hist_range(r, float(s.iloc[-1]), 36, 12, key),
            **extra,
        }
        print(label, 'done')

    out = {
        'model': 'GARCH(1,1) volatility ranges',
        'method': 'Bollerslev (1986) GARCH(1,1), zero mean, Student t errors, simulated 12-month return distribution. Out-of-sample QLIKE and MSE against rolling historical variance (Patton 2011), Diebold-Mariano t with Newey-West errors.',
        'data': ['daily fred.SP500, fred.NASDAQCOM, fred.NASDAQ100, fred.DJIA', 'bi.ihsg plus weekly edition closes', 'bi.usdidr plus JISDOR for November 2026'],
        'results': results,
        'decision': 'Use GARCH for the one-month read only. For 12-month ranges use next12mHistVariance: in the horizon tests GARCH was no better than the past-year variance over 252 days on the long Nasdaq samples and worse on the ten-year S&P 500 and Dow samples, where it overstated 12-month volatility.',
        'note': 'GARCH ranges (next12m, next1mGarch) describe volatility only, with a zero mean. The board ranges (next12mHistVariance) are centred by the stance model: where a market has a say, the log drift is sigma times the normal quantile of its base rate of up years, so the board gives the same chance of a rise as stance.json. The Dow and the rupiah have no drift. Monthly fits rest on about 200 observations, so their parameters are rough.',
    }
    path = L.write('garch-ranges', out)
    for k, v in results.items():
        n = v['next12m']
        o = v['outOfSample']
        print(f"{v['label']:38s} last {n['lastLevel']:.2f}  p10 {n['level']['p10']:.0f}  p50 {n['level']['p50']:.0f}  p90 {n['level']['p90']:.0f}  "
              f"vol {n['horizonVolPct']:.1f}%  persist {v['persistence']:.3f}  "
              f"QLIKE g {o['QLIKE']['garchMean']:.3f} h {o['QLIKE']['histMean']:.3f} DM {o['QLIKE']['dmT_negativeFavoursGarch']:.2f}  n {o['n']}")
    for k, v in results.items():
        for ht in v.get('horizonTests', []):
            print(f"  {v['label']:30s} h={ht['horizonDays']:3d} n={ht['origins']:4d} {ht['first']}..{ht['last']} QLIKE garch {ht['qlikeGarch']:.3f} hist {ht['qlikeHist']:.3f} DM {ht['dmT_negativeFavoursGarch']:.2f}  vol fc g {ht['meanForecastVolGarch']*1:.1f} h {ht['meanForecastVolHist']:.1f} realised {ht['meanRealisedVol']:.1f}")
    for k, v in results.items():
        hr = v['next12mHistVariance']
        print(f"  12m hist-variance {v['label']:30s} p10 {hr['level']['p10']:.0f} p50 {hr['level']['p50']:.0f} p90 {hr['level']['p90']:.0f} vol {hr['horizonVol']*100:.1f}%  drift {hr['driftLog']*100:.2f}%  P(rise) {hr['probRise']:.3f}  P(fall>20%) {hr['probFall20pct']:.3f}")
    print('wrote', path)


if __name__ == '__main__':
    main()
