"""Does the EIA oil forecast beat a no-change forecast? A real-time test, 2011 to 2026.

Method (Alquist, Kilian and Vigfusson 2013, the standard benchmark for oil price forecasts):
- Forecasts: EIA Short-Term Energy Outlook, January, April, July and October releases from
  2011 to 2025, as printed at the time (archive vintages, frozen in steo-vintages-2026-12-07.json).
- Origin: a release in month M knows the full spot average of month M-1. The no-change
  (random walk) forecast for every horizon is that M-1 value as printed in the same release.
- Horizons h = 1, 3, 6, 12 months after the origin, plus the average of the 12 months
  M to M+11, which is the closest match to a calendar-year outlook.
- Outcome: the monthly average of EIA daily spot prices (FRED DCOILBRENTEU and DCOILWTICO,
  whose source is EIA), the same definition the STEO uses.
- Scores: ratio of mean squared log errors (EIA over no change; below 1 means EIA is better),
  Diebold and Mariano (1995) t statistic with Newey-West errors (lags cover the overlap of
  quarterly origins), and the share of releases that called the direction of the change right.
- Band for the current forecast: the 10th and 90th percentiles of EIA's own past 12-month
  log errors, applied to the 2027 average the EIA prints in Table 2 of its December 2026
  outlook (eia-steo-2026-12-table2.json). Empirical, not assumed.

Usage: python scripts/outlook-2027-oil-forecast-test.py
"""
import json

import numpy as np
import pandas as pd
import statsmodels.api as sm

import outlook2027_lib as L

VINT = L.ROOT / 'outlook-2027' / 'data' / 'steo-vintages-2026-12-07.json'
# The EIA's own quarterly and annual averages, copied from Table 2 of the December 2026 outlook
# (scripts/outlook-2027-freeze-steo-table2.py). STEO_m.xlsx has months only.
TABLE2 = L.ROOT / 'outlook-2027' / 'data' / 'eia-steo-2026-12-table2.json'
HORIZONS = (1, 3, 6, 12)


def realised(key):
    d = L.daily(key)
    m = d.groupby(d.index.to_period('M')).mean()
    last_day = d.index[-1]
    # drop the current month unless it is complete
    if last_day.to_period('M') == m.index[-1] and last_day.day < 28:
        m = m.iloc[:-1]
    return m


def dm(e_model, e_bench, lags):
    d = np.asarray(e_model) ** 2 - np.asarray(e_bench) ** 2
    ols = sm.OLS(d, np.ones_like(d)).fit(cov_type='HAC', cov_kwds={'maxlags': max(lags, 1)})
    return float(ols.tvalues[0])


def test(commodity, fred_key):
    vint = json.loads(VINT.read_text(encoding='utf-8'))['vintages']
    real = realised(fred_key)
    rows, check = [], []
    for rel, v in sorted(vint.items()):
        if commodity not in v:
            continue
        path = pd.Series({pd.Period(p, 'M'): x for p, x in v[commodity]})
        M = pd.Period(rel, 'M')
        origin = M - 1
        rw = path.get(origin)
        if rw is None or origin not in real.index:
            continue
        check.append(rw / real[origin] - 1)
        row = {'release': rel, 'rw': rw}
        for h in HORIZONS:
            tgt = origin + h
            if tgt in path.index and tgt in real.index:
                row[f'f{h}'], row[f'a{h}'] = path[tgt], real[tgt]
        avg_months = [M + i for i in range(12)]
        if all(m in path.index for m in avg_months) and all(m in real.index for m in avg_months):
            row['fAvg'], row['aAvg'] = path[avg_months].mean(), real[avg_months].mean()
        rows.append(row)
    df = pd.DataFrame(rows).set_index('release')

    res = {'releases': int(len(df)), 'first': df.index[0], 'last': df.index[-1],
           'originValueVsFred': {'meanAbsPctGap': float(np.mean(np.abs(check)) * 100), 'maxAbsPctGap': float(np.max(np.abs(check)) * 100)},
           'byHorizon': {}}
    for h in list(HORIZONS) + ['Avg']:
        f, a = f'f{h}', f'a{h}'
        sub = df.dropna(subset=[f, a])
        if sub.empty:
            continue
        e_m = np.log(sub[a] / sub[f])
        e_rw = np.log(sub[a] / sub['rw'])
        lags = int(np.ceil((12 if h == 'Avg' else h) / 3))
        dir_ok = np.sign(sub[f] - sub['rw']) == np.sign(sub[a] - sub['rw'])
        no2020 = ~sub.index.str.startswith(('2019-', '2020-'))
        out = {
            'n': int(len(sub)),
            'msleRatio_eiaOverNoChange': float(np.mean(e_m ** 2) / np.mean(e_rw ** 2)),
            'dmT_negativeFavoursEIA': dm(e_m, e_rw, lags),
            'directionRight': float(dir_ok.mean()),
            'rmsePctEIA': float(np.sqrt(np.mean(e_m ** 2)) * 100), 'rmsePctNoChange': float(np.sqrt(np.mean(e_rw ** 2)) * 100),
            'meanErrorPctEIA': float(e_m.mean() * 100),
            'msleRatioExcluding2019to2020Releases': float(np.mean(e_m[no2020] ** 2) / np.mean(e_rw[no2020] ** 2)),
        }
        if h in (12, 'Avg'):
            out['errorPercentilesPct'] = {f'p{q}': float(np.percentile(e_m, q) * 100) for q in (10, 50, 90)}
            out['_err'] = e_m.values
            out['_errRw'] = e_rw.values
            out['noChangeErrorPercentilesPct'] = {f'p{q}': float(np.percentile(e_rw, q) * 100) for q in (10, 50, 90)}
        res['byHorizon'][str(h)] = out
    return res, df


def current(commodity, key, fred_key, res):
    s = L.series(key)
    m = L.meta(key)
    fc_from = pd.Period(m['forecastFrom'], 'M')
    path = s.loc[fc_from:]
    y27 = path.loc['2027-01':'2027-12']
    last_actual = s.loc[:fc_from - 1].iloc[-1]
    e = res['byHorizon']['Avg']['_err']
    lo, mid, hi = np.percentile(e, [10, 50, 90])
    # The 2027 average is the one the EIA prints in Table 2. Each printed 2027 quarter must sit within
    # $0.50 of the simple mean of its three months in the spreadsheet, which ties both files to one forecast.
    monthly_mean = float(y27.mean())
    t2 = json.loads(TABLE2.read_text(encoding='utf-8'))
    if t2['release'] != m['release']:
        raise SystemExit(f"Table 2 is from the {t2['release']} outlook, the monthly path from {m['release']}")
    for q in range(4):
        printed, simple = t2['rows'][commodity][f'2027Q{q + 1}'], float(y27.iloc[3 * q:3 * q + 3].mean())
        if abs(printed - simple) > 0.5:
            raise SystemExit(f'{commodity} 2027Q{q + 1}: Table 2 prints {printed}, the months average {simple:.2f}')
    avg = float(t2['rows'][commodity]['2027'])
    real = realised(fred_key)
    latest_m, latest = real.index[-1], float(real.iloc[-1])
    er = res['byHorizon']['Avg']['_errRw']
    rlo, rhi = np.percentile(er, [10, 90])
    hist = real.loc['2022-01':]
    chart = {'actual': [[str(k), round(float(v), 2)] for k, v in hist.items()],
             'eiaPath': [[str(k), round(float(v), 2)] for k, v in path.items()]}
    # The forecast for the latest complete month comes from the release that was still forecasting it:
    # the latest release if that month is in its forecast, otherwise the release before it.
    if latest_m >= fc_from:
        fc_latest, fc_latest_rel = float(path[latest_m]), m['release']
    else:
        pk = key + '.prev'
        pm = L.meta(pk)
        if pd.Period(pm['forecastFrom'], 'M') > latest_m:
            raise SystemExit(f'{pk} does not forecast {latest_m}')
        fc_latest, fc_latest_rel = float(L.series(pk).loc[latest_m]), pm['release']
    return {'chart': chart, 'release': m['release'], 'lastActualMonth': str(fc_from - 1), 'lastActual': float(last_actual),
            'eia2027Average': avg, 'eia2027AverageSource': f"Table 2 of the {t2['release']} outlook, page {t2['pdfPage']}",
            'eia2027MonthlyMean': monthly_mean,
            'eiaForecastForLatestMonth': fc_latest, 'eiaForecastForLatestMonthRelease': fc_latest_rel,
            'latestCompleteMonth': str(latest_m), 'latestCompleteMonthActual': latest,
            'noChangeFromLatestMonth': latest,
            'noChangeBand10to90_fromPastNoChangeErrors': [latest * float(np.exp(rlo)), latest * float(np.exp(rhi))],
            'band10to90_fromPastAvgErrors': [avg * float(np.exp(lo)), avg * float(np.exp(hi))],
            'medianBiasAdjusted': avg * float(np.exp(mid)),
            'note': 'Band applies EIA past errors on the 12-month average (release month to 11 months later) to the EIA\'s printed 2027 calendar average, which starts two months later than that window.'}


def main():
    out = {'model': 'EIA STEO oil forecasts against a no-change forecast',
           'method': 'Real-time vintages of the EIA Short-Term Energy Outlook (quarterly releases 2011 to 2025) scored against the monthly average of EIA daily spot prices. Mean squared log error ratio, Diebold-Mariano t with Newey-West errors, direction hit rate (Alquist, Kilian and Vigfusson 2013).',
           'data': ['steo-vintages-2026-12-07.json', 'daily fred.DCOILBRENTEU, fred.DCOILWTICO', 'eia.steo.brent, eia.steo.wti (December 2026 release), eia.steo.brent.prev and eia.steo.wti.prev (November 2026 release, for its forecast of November)',
                    'eia-steo-2026-12-table2.json (the 2027 averages printed in Table 2 of the December 2026 outlook)'],
           'results': {}}
    for c, fk, sk in (('brent', 'fred.DCOILBRENTEU', 'eia.steo.brent'), ('wti', 'fred.DCOILWTICO', 'eia.steo.wti')):
        res, _ = test(c, fk)
        res['current'] = current(c, sk, fk, res)
        for v in res['byHorizon'].values():
            v.pop('_err', None)
            v.pop('_errRw', None)
        out['results'][c] = res
    out['decision'] = None  # filled below from the results
    b = out['results']['brent']['byHorizon']
    beats = [h for h, v in b.items() if v['msleRatio_eiaOverNoChange'] < 1 and v['dmT_negativeFavoursEIA'] < -1.96]
    out['decision'] = ('EIA beat no change with a significant Diebold-Mariano statistic at horizons ' + ', '.join(beats)) if beats else \
        'EIA did not beat a no-change forecast at any horizon with statistical significance. Present the EIA path as one view, with the empirical error band, and keep the no-change level beside it.'
    path = L.write('oil-forecast-test', out)
    for c, r in out['results'].items():
        print(c, r['releases'], r['first'], r['last'], 'origin gap', r['originValueVsFred'])
        for h, v in r['byHorizon'].items():
            print(f"   h={h:>3} n={v['n']:2d} MSLE ratio {v['msleRatio_eiaOverNoChange']:.3f} DM {v['dmT_negativeFavoursEIA']:+.2f} dir {v['directionRight']:.2f} "
                  f"rmse eia {v['rmsePctEIA']:.1f}% rw {v['rmsePctNoChange']:.1f}% bias {v['meanErrorPctEIA']:+.1f}% ex19-20 {v['msleRatioExcluding2019to2020Releases']:.3f} {v.get('errorPercentilesPct', '')}")
        print('   now', r['current'])
    print(out['decision'])
    print('wrote', path)


if __name__ == '__main__':
    main()
