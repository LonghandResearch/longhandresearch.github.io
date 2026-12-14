"""Scenarios for 2027: what a bad year on Wall Street implies for the IHSG and the rupiah, and the calls we log.

Method (standard, documented):
- The transmission VAR of outlook-2027-var-transmission.py (Sims 1980, monthly changes, 2010 to October 2026,
  Nasdaq Composite as the US equity variable, BIC lag length), fitted again here on the same frozen data.
- Conditional forecast by Gaussian conditioning on the VAR's forecast errors (Doan, Litterman and Sims 1984,
  Waggoner and Zha 1999). Twelve months of errors summed give the joint distribution of the cumulative changes.
  Conditioning that distribution on the Nasdaq's twelve month change gives the IHSG's and the rupiah's
  conditional median and spread. No parameter is set by hand. The VAR adds no drift of its own, so the answer
  depends on the Nasdaq scenario and the model's error covariance only.
- The US scenarios are the Nasdaq's own 10th, 50th and 90th percentiles on the range board (garch-ranges.json,
  past year of volatility, centred by the stance model's drift). The board gives the Nasdaq a 1 in 10 chance of ending at or below its 10th percentile.
- Out-of-sample test of the twelve month mapping: origins December 2016 to October 2025 (windows January 2017
  to December 2017 through November 2025 to October 2026), the VAR refitted on data
  up to each origin, the forecast is the conditional median given the Nasdaq's realised twelve month change.
  Benchmarks: no change (the board's convention) and the historical mean twelve month change up to the origin.
  Campbell and Thompson (2008) out-of-sample R squared, Clark and West (2007) t against no change with Newey and
  West errors over 11 lags, because the twelve month windows overlap.
- Two replays: 2008, before the VAR sample (Nasdaq year end closes and IDX's printed IHSG return), and 2022,
  inside it.
- Calls for the prediction log come from the frozen model files, each with its probability and its resolution
  rule. They are scored with the Brier score (Brier 1950) when they resolve.

Usage: python scripts/outlook-2027-scenarios.py
"""
import hashlib
import importlib.util
import json
import math
import warnings

import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy import stats

import outlook2027_lib as L

warnings.filterwarnings('ignore')
H = 12
Z90 = stats.norm.ppf(0.9)
OOS_FIRST = pd.Period('2017-01', 'M')

spec = importlib.util.spec_from_file_location('vt', L.ROOT / 'scripts' / 'outlook-2027-var-transmission.py')
VT = importlib.util.module_from_spec(spec)
spec.loader.exec_module(VT)


def sha(path):
    return hashlib.sha256(path.read_bytes().replace(b'\r\n', b'\n')).hexdigest()


def cumulative_cov(res):
    """Covariance of the sum of the next H months of forecast errors."""
    psi = res.ma_rep(H - 1)  # psi[k], k = 0..H-1
    sig = np.asarray(res.sigma_u)
    k = sig.shape[0]
    cov = np.zeros((k, k))
    for s in range(1, H + 1):
        a = psi[:H - s + 1].sum(axis=0)
        cov += a @ sig @ a.T
    return cov


def mapping(res):
    names = list(res.names)
    c = cumulative_cov(res)
    u = names.index('usEq')
    out = {'usEqSd12': math.sqrt(c[u, u])}
    for t in ('ihsg', 'usdidr'):
        i = names.index(t)
        beta = c[i, u] / c[u, u]
        out[t] = {'beta12': beta, 'condSd12': math.sqrt(c[i, i] - c[i, u] ** 2 / c[u, u]),
                  'uncondSd12': math.sqrt(c[i, i]), 'corr12': c[i, u] / math.sqrt(c[i, i] * c[u, u])}
    return out


def clark_west_nw(actual, model, bench, lags):
    a, m, b = map(np.asarray, (actual, model, bench))
    f = (a - b) ** 2 - ((a - m) ** 2 - (b - m) ** 2)
    ols = sm.OLS(f, np.ones_like(f)).fit(cov_type='HAC', cov_kwds={'maxlags': lags})
    return float(ols.tvalues[0])


def oos_test(df):
    cum = df.rolling(H).sum().shift(-H)  # change over the H months after each origin
    rows = []
    for t in df.index:
        if t < OOS_FIRST - 1 or pd.isna(cum.loc[t, 'usEq']):
            continue
        hist = df.loc[:t]
        res, _ = VT.fit(hist)
        mp = mapping(res)
        past = hist.rolling(H).sum().dropna()
        row = {'origin': str(t), 'usEq': cum.loc[t, 'usEq']}
        for v in ('ihsg', 'usdidr'):
            row[f'{v}_actual'] = cum.loc[t, v]
            row[f'{v}_cond'] = mp[v]['beta12'] * cum.loc[t, 'usEq']
            row[f'{v}_mean'] = past[v].mean()
        rows.append(row)
    o = pd.DataFrame(rows)
    out = {'origins': [o['origin'].iloc[0], o['origin'].iloc[-1]], 'n': int(len(o)), 'neweyWestLags': H - 1}
    for v in ('ihsg', 'usdidr'):
        a, m = o[f'{v}_actual'], o[f'{v}_cond']
        out[v] = {
            'oosR2_vsNoChange': L.oos_r2(a, m, np.zeros(len(a))),
            'oosR2_vsMean': L.oos_r2(a, m, o[f'{v}_mean']),
            'clarkWestT_vsNoChange': clark_west_nw(a, m, np.zeros(len(a)), H - 1),
        }
    return out, o


def level(last, logchg):
    return last * math.exp(logchg / 100)


def scenario(name, us_log, mp, last):
    out = {'name': name, 'nasdaqLogChange': us_log, 'nasdaqPct': (math.exp(us_log / 100) - 1) * 100,
           'nasdaqLevel': level(last['nasdaq'], us_log)}
    for v in ('ihsg', 'usdidr'):
        m = mp[v]['beta12'] * us_log
        sd = mp[v]['condSd12']
        out[v] = {'medianLevel': level(last[v], m), 'medianPct': (math.exp(m / 100) - 1) * 100,
                  'p10Level': level(last[v], m - Z90 * sd), 'p90Level': level(last[v], m + Z90 * sd)}
    return out


def main():
    g = json.loads((L.OUT_DIR / 'garch-ranges.json').read_text(encoding='utf-8'))['results']
    probit = json.loads((L.OUT_DIR / 'recession-probit.json').read_text(encoding='utf-8'))
    boot = json.loads((L.OUT_DIR / 'sp-bootstrap.json').read_text(encoding='utf-8'))
    oil = json.loads((L.OUT_DIR / 'oil-forecast-test.json').read_text(encoding='utf-8'))
    ih = json.loads((L.OUT_DIR / 'idx-history.json').read_text(encoding='utf-8'))

    df, _ = VT.build('fred.NASDAQCOM')
    res, p = VT.fit(df)
    mp = mapping(res)
    sp_df, _ = VT.build('fred.SP500')
    sp_res, _ = VT.fit(sp_df)
    sp_mp = mapping(sp_res)

    # Cross-check: least squares slope of overlapping twelve month changes, same sample
    roll = df.rolling(H).sum().dropna()
    ols_slope = {v: float(np.polyfit(roll['usEq'], roll[v], 1)[0]) for v in ('ihsg', 'usdidr')}

    test, _ = oos_test(df)

    nq = g['fred.NASDAQCOM']['next12mHistVariance']
    last = {'nasdaq': nq['lastLevel'], 'ihsg': g['ihsg']['next12mHistVariance']['lastLevel'],
            'usdidr': g['usdidr']['next12mHistVariance']['lastLevel']}
    lg = {q: 100 * math.log(nq['level'][q] / nq['lastLevel']) for q in ('p10', 'p50', 'p90')}
    scen = [scenario('bad', lg['p10'], mp, last), scenario('middle', lg['p50'], mp, last),
            scenario('good', lg['p90'], mp, last)]
    bad_sp = scenario('bad, S&P 500 version of the model', lg['p10'], sp_mp, last)

    # Replays
    nas = L.series('fred.NASDAQCOM')
    ye = {y: float(nas.loc[f'{y}-12']) for y in (2007, 2008, 2021, 2022)}
    ihsg_ret = {int(y): v for y, v in ih['ihsgYears']['returnsPct'].items()}
    replays = []
    for y in (2008, 2022):
        us_log = 100 * math.log(ye[y] / ye[y - 1])
        m = mp['ihsg']['beta12'] * us_log
        sd = mp['ihsg']['condSd12']
        replays.append({'year': y, 'nasdaqPct': (ye[y] / ye[y - 1] - 1) * 100,
                        'nasdaqYearEnds': [ye[y - 1], ye[y]],
                        'ihsgModelPct': (math.exp(m / 100) - 1) * 100,
                        'ihsgModelBandPct': [(math.exp((m - Z90 * sd) / 100) - 1) * 100,
                                             (math.exp((m + Z90 * sd) / 100) - 1) * 100],
                        'ihsgActualPct': ihsg_ret[y], 'insideVarSample': y >= 2011})

    # The bad case: each market's own 1 in 10 and 1 in 20 outcome on the range board. For the rupiah the bad side
    # is a weaker rupiah, more rupiah per dollar, so its 90th and 95th percentiles.
    bad_side = {'fred.SP500': ('p10', 'p5'), 'fred.NASDAQCOM': ('p10', 'p5'), 'ihsg': ('p10', 'p5'), 'usdidr': ('p90', 'p95')}
    bad_case = []
    for k, (q10, q20) in bad_side.items():
        h = g[k]['next12mHistVariance']
        bad_case.append({'key': k, 'label': g[k]['label'], 'last': h['lastLevel'],
                         'oneIn10': h['level'][q10], 'oneIn20': h['level'][q20],
                         'oneIn10Pct': (h['level'][q10] / h['lastLevel'] - 1) * 100,
                         'oneIn20Pct': (h['level'][q20] / h['lastLevel'] - 1) * 100})
    bc = {r['key']: r for r in bad_case}

    # How often history was worse than the board's bad case, in calendar years
    nas_ye = {int(str(p)[:4]): float(v) for p, v in nas.items() if str(p).endswith('-12')}
    nas_years = {y: (nas_ye[y] / nas_ye[y - 1] - 1) * 100 for y in sorted(nas_ye) if y - 1 in nas_ye and y <= 2025}
    ih_years = {y: v for y, v in ihsg_ret.items() if y <= 2025}

    def tally(years, cut10, cut20):
        w10 = sorted(y for y, v in years.items() if v <= cut10)
        w20 = sorted(y for y, v in years.items() if v <= cut20)
        worst = min(years, key=years.get)
        return {'years': [min(years), max(years)], 'n': len(years), 'worseThanOneIn10': w10,
                'worseThanOneIn20': w20, 'worstYear': worst, 'worstPct': years[worst]}
    history = {
        'nasdaq': tally(nas_years, bc['fred.NASDAQCOM']['oneIn10Pct'], bc['fred.NASDAQCOM']['oneIn20Pct']),
        'ihsg': tally(ih_years, bc['ihsg']['oneIn10Pct'], bc['ihsg']['oneIn20Pct']),
        'nasdaqSource': 'fred.NASDAQCOM December closes in the frozen series file',
        'ihsgSource': 'idx-history.json ihsgYears.returnsPct',
        'ihsgVolTest': {k: g['ihsg']['horizonTests'][0][k] for k in ('origins', 'first', 'last', 'meanForecastVolHist', 'meanRealisedVol')},
    }

    # Each model's read for 2027, the numbers behind the judgement table
    unc = boot['forecastNext12m']['unconditional']
    cape = json.loads((L.OUT_DIR / 'cape-regression.json').read_text(encoding='utf-8'))['results']
    gm = json.loads((L.OUT_DIR / 'growth-market.json').read_text(encoding='utf-8'))['sameYear']
    vt = json.loads((L.OUT_DIR / 'var-transmission.json').read_text(encoding='utf-8'))
    oil12 = oil['results']['brent']['byHorizon']['12']
    reads = {
        'cape': {'cape': boot['state']['cape'], 'oosR2_1y': cape['12m']['outOfSample']['oosR2_vsHistoricalMean'],
                 'oosR2_10y_since2000': cape['120m']['outOfSample']['bySubperiod']['2000-2026']['oosR2']},
        'bootstrap': {'probLoss': unc['probLoss'], 'probLossCape': boot['forecastNext12m']['cape']['probLoss'],
                      'crpsSkillCape': boot['outOfSample']['results']['cape']['crpsSkillVsUnconditional']},
        'probit': {'probability': probit['current']['probability'], 'targetMonth': probit['current']['targetMonth'],
                   'nyfed': probit['current']['nyfedPublishedForTarget'], 'brierSkill': probit['outOfSample']['brierSkill'],
                   'dmT': probit['outOfSample']['brierLossGapDmT'], 'baseRate': probit['outOfSample']['baseRateAtLastOrigin']},
        'oil': {'eia2027': oil['results']['brent']['current']['eia2027Average'],
                'noChange': oil['results']['brent']['current']['noChangeFromLatestMonth'],
                'msleRatio12': oil12['msleRatio_eiaOverNoChange'], 'dmT12': oil12['dmT_negativeFavoursEIA']},
        'ihsgSerial': ih['ihsgYears']['nextYearSpearman'],
        'growth': {'rho': gm['spearmanRho'], 'p': gm['spearmanP'], 'n': gm['n']},
        'momentum': ih['momentum']['sixSix']['full'],
        'link': {'sameMonthR2': vt['outOfSample']['ihsg']['conditionalOnUSEquity']['oosR2_vsMean'],
                 'sameMonthT': vt['outOfSample']['ihsg']['conditionalOnUSEquity']['clarkWestT_vsMean'],
                 'twelveMonthR2': test['ihsg']['oosR2_vsNoChange'], 'twelveMonthSlope': ols_slope['ihsg']},
    }

    # Prediction log
    cur = probit['current']
    b = oil['results']['brent']['current']
    board = lambda k, lab, unit, dig: {
        'call': f'{lab} ends inside its range', 'probability': 0.8,
        'range': [g[k]['next12mHistVariance']['level']['p10'], g[k]['next12mHistVariance']['level']['p90']],
        'unit': unit, 'digits': dig, 'source': 'garch-ranges.json, next12mHistVariance, 10th to 90th percentile'}
    calls = [
        {'id': 'us-recession', 'call': f'The US is in recession in {cur["targetMonth"]}, as the NBER dates it',
         'probability': cur['probability'], 'secondOpinion': cur['nyfedPublishedForTarget'],
         'resolves': 'Yes once the NBER dates a recession that includes ' + cur['targetMonth'] + '. No if it has announced no such dates by 31 December 2028',
         'source': 'recession-probit.json, current'},
        # The S&P 500's direction call comes from stance.json (65.6% higher). The board is centred to give the same
        # chance, so no second direction call is logged here (fact check, 8 December 2026, board drift 9 December).
        {'id': 'sp-fall20', 'call': 'The S&P 500\'s December 2027 average is more than 20% below its December 2026 average',
         'probability': unc['probFallOver20pct'], 'resolves': 'January 2028, on Shiller\'s monthly S&P 500 data',
         'source': 'sp-bootstrap.json, forecastNext12m.unconditional.probFallOver20pct'},
        {'id': 'nasdaq-bad', 'call': f'The Nasdaq Composite ends at or below {nq["level"]["p10"]:.0f}, its bad case',
         'probability': 0.1, 'resolves': 'Last close on or before 4 December 2027',
         'source': 'garch-ranges.json, Nasdaq 10th percentile'},
        {'id': 'ihsg-fall10', 'call': 'The IHSG ends November 2027 at least 10% below 5,394.30',
         'probability': g['ihsg']['next12mHistVariance']['probFall10pct'], 'resolves': 'IDX close on the last trading day of November 2027',
         'source': 'garch-ranges.json, ihsg next12mHistVariance.probFall10pct'},
        dict(board('fred.SP500', 'The S&P 500', 'index', 0), id='range-sp', resolves='Last close on or before 3 December 2027'),
        dict(board('fred.NASDAQCOM', 'The Nasdaq Composite', 'index', 0), id='range-nasdaq', resolves='Last close on or before 4 December 2027'),
        dict(board('ihsg', 'The IHSG', 'index', 0), id='range-ihsg', resolves='IDX close on the last trading day of November 2027'),
        dict(board('usdidr', 'The rupiah per dollar', 'rupiah', 0), id='range-rupiah', resolves='Bank Indonesia\'s JISDOR rate on the last business day of November 2027'),
        {'id': 'range-brent', 'call': 'Brent\'s 2027 average lands inside its range', 'probability': 0.8,
         'range': b['noChangeBand10to90_fromPastNoChangeErrors'], 'unit': 'dollars', 'digits': 1,
         'resolves': 'January 2028, on the average of daily Brent spot prices (FRED DCOILBRENTEU)', 'source': 'oil-forecast-test.json, noChangeBand10to90_fromPastNoChangeErrors'},
    ]

    inputs = {f: {'file': f'outlook-2027/data/models/{f}', 'sha256': sha(L.OUT_DIR / f)}
              for f in ('garch-ranges.json', 'recession-probit.json', 'sp-bootstrap.json', 'oil-forecast-test.json',
                        'idx-history.json')}
    inputs['series'] = {'file': 'outlook-2027/data/series-2026-12-07.json', 'sha256': sha(L.SERIES)}

    payload = {
        'model': 'Scenarios for 2027 and the prediction log',
        'method': 'Conditional forecast from the transmission VAR by Gaussian conditioning of the summed twelve month forecast errors on the Nasdaq\'s twelve month change (Doan, Litterman and Sims 1984, Waggoner and Zha 1999). No drift. US scenarios are the Nasdaq\'s 10th, 50th and 90th percentiles on the range board. Calls are scored with the Brier score.',
        'inputs': inputs,
        'var': {'sample': [str(df.index[0]), str(df.index[-1])], 'n': int(len(df)), 'lagsBIC': p,
                'units': 'log points times 100 over twelve months'},
        'mapping': mp,
        'mappingSP500': {'sample': [str(sp_df.index[0]), str(sp_df.index[-1])], **sp_mp},
        'crossCheckOverlappingOLS': ols_slope,
        'outOfSample': test,
        'lastLevels': last,
        'scenarios': scen,
        'badScenarioSP500Model': bad_sp,
        'badCase': bad_case,
        'history': history,
        'reads': reads,
        'replays': replays,
        'calls': calls,
        'note': 'A scenario is a conditional range, not a forecast of the US path. The VAR spread comes from 2010 to 2026, so it is narrower than the board\'s past year spread for the IHSG. The twelve month translation failed its out of sample test (outOfSample), so the page does not use the IHSG and rupiah scenarios. It uses each market\'s own board tails (badCase). No drift means the VAR\'s own twelve month mean is set aside, so these are not the full Waggoner and Zha conditional means.',
    }
    path = L.write('scenarios', payload)
    print('wrote', path)
    print('lags', p, 'mapping', json.dumps(mp, indent=0))
    print('S&P mapping', json.dumps(sp_mp))
    print('OLS overlapping', ols_slope)
    print('OOS', json.dumps(test, indent=0))
    for s in scen + [bad_sp]:
        print(s['name'], round(s['nasdaqPct'], 2), round(s['nasdaqLevel']),
              {v: (round(s[v]['medianLevel']), round(s[v]['medianPct'], 2), round(s[v]['p10Level']), round(s[v]['p90Level'])) for v in ('ihsg', 'usdidr')})
    for r in replays:
        print(r)
    for c in calls:
        print(c['id'], round(c['probability'], 4), c.get('range'))
    for r in bad_case:
        print(r['label'], round(r['oneIn10']), round(r['oneIn10Pct'], 2), round(r['oneIn20']), round(r['oneIn20Pct'], 2))
    print(json.dumps(history))
    print(json.dumps(reads))


if __name__ == '__main__':
    main()
