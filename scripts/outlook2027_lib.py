"""Shared helpers for the Outlook 2027 model scripts.

Every model reads only the frozen series file, so a rerun gives the same numbers.
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SERIES = ROOT / 'outlook-2027' / 'data' / 'series-2026-12-07.json'
OUT_DIR = ROOT / 'outlook-2027' / 'data' / 'models'

_cache = None


def series(key):
    """Return a frozen monthly series as a pandas Series on a month PeriodIndex."""
    global _cache
    if _cache is None:
        _cache = json.loads(SERIES.read_text(encoding='utf-8'))['series']
    rows = _cache[key]['rows']
    idx = pd.PeriodIndex([r[0] for r in rows], freq='M')
    return pd.Series([r[1] for r in rows], index=idx, name=key, dtype=float)


def meta(key):
    series(key)
    m = dict(_cache[key])
    m.pop('rows', None)
    return m


def shiller_frame():
    """Shiller monthly data with nominal and real total return indices.

    Total return follows Shiller's own construction: the monthly dividend is the
    annualised dividend divided by 12, reinvested at month end.
    """
    df = pd.concat([series('shiller.price'), series('shiller.dividend'), series('shiller.cpi'),
                    series('shiller.gs10'), series('shiller.cape')], axis=1)
    df.columns = ['price', 'dividend', 'cpi', 'gs10', 'cape']
    gross = (df['price'] + df['dividend'] / 12) / df['price'].shift(1)
    gross.iloc[0] = 1.0
    last_div = df['dividend'].last_valid_index()
    tr = gross.loc[:last_div].cumprod()
    if tr.isna().any():
        raise ValueError('gap in Shiller dividends before the last dividend month')
    df['tr'] = tr  # NaN after the last month with a dividend: no total return is invented
    df['real_tr'] = df['tr'] / df['cpi'] * df['cpi'].iloc[0]
    return df


def write(name, payload):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / f'{name}.json'

    def conv(o):
        if isinstance(o, (np.floating,)):
            return float(o)
        if isinstance(o, (np.integer,)):
            return int(o)
        if isinstance(o, (pd.Period,)):
            return str(o)
        if isinstance(o, np.ndarray):
            return o.tolist()
        raise TypeError(type(o))

    path.write_text(json.dumps(payload, indent=1, default=conv, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
    return path


def oos_r2(actual, model, bench):
    """Campbell and Thompson (2008) out-of-sample R squared against a benchmark forecast."""
    a, m, b = map(np.asarray, (actual, model, bench))
    return 1 - np.sum((a - m) ** 2) / np.sum((a - b) ** 2)


def crps_sample(draws, y):
    """CRPS of an empirical forecast sample for outcome y (Gneiting and Raftery 2007, energy form)."""
    x = np.sort(np.asarray(draws))
    n = x.size
    term1 = np.mean(np.abs(x - y))
    # E|X - X'| for the empirical distribution, computed in O(n log n)
    i = np.arange(1, n + 1)
    term2 = 2 * np.sum((2 * i - n - 1) * x) / (n * n)
    return term1 - 0.5 * term2


DAILY = ROOT / 'outlook-2027' / 'data' / 'daily-2026-12-07.json'
_daily = None


def daily(key):
    """Return a frozen daily FRED series on a DatetimeIndex."""
    global _daily
    if _daily is None:
        _daily = json.loads(DAILY.read_text(encoding='utf-8'))['series']
    rows = _daily[key]['rows']
    return pd.Series([r[1] for r in rows], index=pd.to_datetime([r[0] for r in rows]), name=key, dtype=float)


def weekly_close(date):
    """An IHSG close from a published Longhand weekly edition (IDX statistics), with its file."""
    for f in sorted((ROOT / 'weekly').glob('20*.json')):
        d = json.loads(f.read_text(encoding='utf-8'))
        for c in (d.get('observations') or {}).get('closes') or []:
            if c['date'] == date:
                return c['close'], f'weekly/{f.name}'
    raise KeyError(date)


def ihsg_monthly():
    """BI SEKI month-end IHSG, extended with month-end closes from the weekly editions.

    The BI table ends in September 2026. Its September value (6,071.14) equals the
    IDX close on 30 September in the 2 October edition (6,071.138), so the two agree.
    """
    s = series('bi.ihsg')
    ext = {}
    for month, date in (('2026-10', '2026-10-30'), ('2026-11', '2026-11-30')):
        close, src = weekly_close(date)
        s.loc[pd.Period(month, 'M')] = close
        ext[month] = {'date': date, 'close': close, 'file': src}
    sep, _ = weekly_close('2026-09-30')
    assert abs(sep - series('bi.ihsg').loc['2026-09']) < 0.01
    return s.sort_index(), ext

def usdidr_monthly():
    """BI SEKI month-end rupiah per dollar, extended to November 2026 with BI's JISDOR.

    The SEKI table ends in October 2026. November's month end is JISDOR on 30 November
    as read from BI's JISDOR page on 6 December (weekly/world-2026-12-04.json). The IDX
    daily statistics for that day print the same BI rate (weekly/market-2026-12-04.json),
    so the two sources agree. JISDOR has been BI's reference middle rate since 2013.
    """
    s = series('bi.usdidr')
    world = json.loads((ROOT / 'weekly' / 'world-2026-12-04.json').read_text(encoding='utf-8'))
    jisdor = dict(world['jisdor']['rows'])
    market = json.loads((ROOT / 'weekly' / 'market-2026-12-04.json').read_text(encoding='utf-8'))
    idx = {d['date']: d['biUsdIdr'] for d in market['daily']}
    nov = jisdor['2026-11-30']
    assert idx['2026-11-30'] == nov
    s.loc[pd.Period('2026-11', 'M')] = float(nov)
    ext = {'2026-11': {'date': '2026-11-30', 'value': nov, 'file': 'weekly/world-2026-12-04.json',
                       'check': 'weekly/market-2026-12-04.json'}}
    return s.sort_index(), ext
