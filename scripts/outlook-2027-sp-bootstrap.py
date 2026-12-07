"""Conditional block bootstrap of 12-month S&P 500 price returns, tested out of sample.

Method:
- Monthly log price returns from Shiller's S&P series (monthly averages of daily closes).
- Stationary bootstrap (Politis and Romano 1994) with the mean block length chosen by
  the Politis and White (2004, corrected 2009) automatic rule, via arch.bootstrap.optimal_block_length.
- Conditioning: each block starts in a month that shared today's state. Two states are used:
  (a) CAPE in the same quintile as today, (b) that and the 10-year yield above its median.
  Quintile and median cut-offs come only from data up to the forecast date. The block then
  runs forward through the real history, so each draw is a stretch of what actually followed
  a similar valuation.
- Benchmark: the same bootstrap with no conditioning (every month can start a block).
- Out of sample: one forecast each December from 1950 to 2025 for the next 12 months, built
  only from data up to that December. Scored with CRPS (Gneiting and Raftery 2007; lower is
  better) and the coverage of the 10th to 90th percentile band.

Usage: python scripts/outlook-2027-sp-bootstrap.py
"""
import numpy as np
import pandas as pd
from arch.bootstrap import optimal_block_length

import outlook2027_lib as L

H = 12
DRAWS = 4000
SEED = 20261208


def simulate(r, starts, block, draws, rng):
    """Sum of H monthly returns built from geometric blocks that start in `starts`.

    r: numpy array of monthly log returns. starts: allowed start positions (a block must
    have at least one month after the start inside r). Each block runs forward in r until
    its geometric length ends or r ends, then a new start is drawn.
    """
    p = 1.0 / block
    out = np.empty(draws)
    n = len(r)
    for d in range(draws):
        total, need = 0.0, H
        while need > 0:
            i = starts[rng.integers(len(starts))] + 1  # the month after the matched state
            while need > 0 and i < n:
                total += r[i]
                need -= 1
                i += 1
                if rng.random() < p:
                    break
        out[d] = total
    return out


def state_starts(df, t, use_yield):
    """Positions (within df up to t) whose state matches the state at t, using cut-offs known at t."""
    hist = df.loc[:t]
    cape = hist['cape']
    q = pd.qcut(cape.dropna(), 5, labels=False)
    match = q == q.iloc[-1]
    if use_yield:
        y = hist['gs10']
        match &= (y > y.median()).reindex(match.index) == (y.iloc[-1] > y.median())
    pos = np.flatnonzero(match.reindex(hist.index, fill_value=False).to_numpy())
    return pos


def main():
    df = L.shiller_frame()
    df['r'] = np.log(df['price']).diff()
    df = df.dropna(subset=['r'])
    r_all = df['r'].to_numpy()
    block = float(optimal_block_length(df['r'].loc[:'2025-12']).loc[:, 'stationary'].iloc[0])
    block = max(block, 1.0)
    rng = np.random.default_rng(SEED)

    # Out-of-sample test
    rows = []
    for year in range(1950, 2026):
        t = pd.Period(f'{year}-12', 'M')
        pos_t = df.index.get_loc(t)
        r_hist = r_all[:pos_t + 1]
        actual = r_all[pos_t + 1:pos_t + 1 + H].sum()
        allpos = np.arange(len(r_hist) - 1)
        sims = {'unconditional': simulate(r_hist, allpos, block, 1500, rng)}
        for name, use_y in (('cape', False), ('capeYield', True)):
            sp = state_starts(df, t, use_y)
            sp = sp[sp < len(r_hist) - 1]
            sims[name] = simulate(r_hist, sp, block, 1500, rng)
        row = {'t': str(t), 'actual': actual}
        for k, s in sims.items():
            row[f'crps_{k}'] = L.crps_sample(s, actual)
            lo, hi = np.percentile(s, [10, 90])
            row[f'cover_{k}'] = bool(lo <= actual <= hi)
        rows.append(row)
    oos = pd.DataFrame(rows)

    def summary(k):
        return {'meanCRPS': oos[f'crps_{k}'].mean(), 'coverage10to90': oos[f'cover_{k}'].mean()}

    test = {k: summary(k) for k in ('unconditional', 'cape', 'capeYield')}
    for k in ('cape', 'capeYield'):
        diff = oos[f'crps_{k}'] - oos['crps_unconditional']
        # Annual, non-overlapping origins, so a plain t statistic on the loss difference is fair.
        test[k]['crpsSkillVsUnconditional'] = 1 - test[k]['meanCRPS'] / test['unconditional']['meanCRPS']
        test[k]['lossDiffT'] = diff.mean() / (diff.std(ddof=1) / np.sqrt(len(diff)))

    # Forecast for the next 12 months from the latest month
    t_now = df.index[-1]
    sp_now = {}
    for name, use_y in (('unconditional', None), ('cape', False), ('capeYield', True)):
        if use_y is None:
            starts = np.arange(len(r_all) - 1)
        else:
            starts = state_starts(df, t_now, use_y)
            starts = starts[starts < len(r_all) - 1]
        s = simulate(r_all, starts, block, DRAWS, rng)
        if use_y is None:
            edges = np.arange(-0.50, 0.725, 0.025)
            simple = np.clip(np.expm1(s), edges[0], edges[-1] - 1e-9)
            counts, _ = np.histogram(simple, bins=edges)
            hist = {'binEdgesSimpleReturn': [round(float(e), 3) for e in edges], 'share': [round(float(c) / DRAWS, 5) for c in counts],
                    'note': 'Outcomes beyond the end bins are counted in them.'}
        pct = np.percentile(s, [5, 10, 25, 50, 75, 90, 95])
        sp_now[name] = {
            'startMonths': int(len(starts)),
            'logReturnPercentiles': dict(zip(['p5', 'p10', 'p25', 'p50', 'p75', 'p90', 'p95'], pct)),
            'simpleReturnPercentiles': dict(zip(['p5', 'p10', 'p25', 'p50', 'p75', 'p90', 'p95'], np.expm1(pct))),
            'probLoss': float((s < 0).mean()),
            'probFallOver20pct': float((s < np.log(0.8)).mean()),
        }

    out = {
        'model': 'Conditional stationary bootstrap of 12-month S&P 500 price returns',
        'method': 'Politis and Romano (1994) stationary bootstrap, Politis and White (2004) block length, blocks start in months that share the current CAPE quintile (and 10-year yield side of the median). CRPS out-of-sample test against the unconditional bootstrap.',
        'data': ['shiller.price', 'shiller.cape', 'shiller.gs10'],
        'meanBlockLengthMonths': block,
        'state': {'month': str(t_now), 'cape': df['cape'].dropna().iloc[-1], 'gs10': df['gs10'].iloc[-1],
                  'gs10MedianSince1881': df['gs10'].median()},
        'outOfSample': {'origins': f'December 1950 to December 2025, {len(oos)} annual forecasts', 'results': test},
        'forecastNext12m': sp_now,
        'chart': {'unconditionalHistogram': hist},
        'note': 'Shiller prices are monthly averages of daily closes, so returns are average to average, not close to close.',
    }
    path = L.write('sp-bootstrap', out)
    print('block', round(block, 2), 'state', out['state'])
    for k, v in test.items():
        print('OOS', k, {a: round(b, 4) for a, b in v.items()})
    for k, v in sp_now.items():
        print('NOW', k, v['startMonths'], {a: round(b, 3) for a, b in v['simpleReturnPercentiles'].items()}, 'P(loss)', round(v['probLoss'], 3), 'P(<-20%)', round(v['probFallOver20pct'], 3))
    print('wrote', path)


if __name__ == '__main__':
    main()
