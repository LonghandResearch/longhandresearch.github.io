"""Does Indonesia's growth tell you what the IHSG will do? A check over 1988 to 2025.

Inputs, frozen in the repo:
- outlook-2027/data/indonesia-gdp-2026-12-08.json: real GDP growth, World Bank annual 1961 to 2025, checked
  against BPS, and BPS quarterly 2026 with growth for January to September.
- outlook-2027/data/models/idx-history.json: IHSG calendar returns 1988 to 2025 and 2026 to 30 November.

Method: Spearman's rank correlation, with Pearson's beside it, between each year's real GDP growth and the
IHSG's price return in the same year. Using the same year is the most generous test there is, because it
assumes the year's growth was known in advance. If growth cannot sort good market years from bad ones even
then, a growth forecast cannot either. This is the comparison Ritter (2005, Pacific-Basin Finance Journal)
made across countries. No parameter is fitted.

Usage: python scripts/outlook-2027-growth-market.py
"""
import hashlib
import json

from scipy import stats

import outlook2027_lib as L

GDP = L.ROOT / 'outlook-2027' / 'data' / 'indonesia-gdp-2026-12-08.json'
IH = L.OUT_DIR / 'idx-history.json'


def sha(path):
    return hashlib.sha256(path.read_bytes().replace(b'\r\n', b'\n')).hexdigest()


def main():
    gdp = json.loads(GDP.read_text(encoding='utf-8'))
    ih = json.loads(IH.read_text(encoding='utf-8'))
    g = {int(y): v for y, v in gdp['annual']['rows']}
    r = {int(y): v for y, v in ih['ihsgYears']['returnsPct'].items()}
    years = sorted(set(g) & set(r))
    x = [g[y] for y in years]
    y_ = [r[y] for y in years]
    rho, p = stats.spearmanr(x, y_)
    pr, pp = stats.pearsonr(x, y_)
    # Pearson again without 1988 and 1998, the two years that dominate a linear fit
    keep = [k for k in years if k not in (1988, 1998)]
    pr2, pp2 = stats.pearsonr([g[k] for k in keep], [r[k] for k in keep])

    cum = gdp['quarterly2026']['cumulativeToQ3Pct']
    faster_than = [k for k in g if g[k] > cum]
    last_faster = max(faster_than)
    top = sorted(years, key=lambda k: g[k], reverse=True)[:5]
    bottom = sorted(years, key=lambda k: g[k])[:5]

    payload = {
        'model': 'Real GDP growth against the IHSG in the same year, 1988 to 2025',
        'inputs': {
            'gdp': {'file': 'outlook-2027/data/indonesia-gdp-2026-12-08.json', 'sha256': sha(GDP)},
            'ihsg': {'file': 'outlook-2027/data/models/idx-history.json', 'sha256': sha(IH)},
        },
        'method': 'Spearman rank correlation, with Pearson beside it, between real GDP growth and the IHSG price return in the same calendar year. Same year growth assumes perfect foresight, the most generous test.',
        'pairs': [[k, round(g[k], 3), r[k]] for k in years],
        'sameYear': {
            'n': len(years), 'years': [years[0], years[-1]],
            # Four decimals, so the page can round once to two without rounding a rounded value
            'spearmanRho': round(float(rho), 4), 'spearmanP': round(float(p), 4),
            'pearsonR': round(float(pr), 4), 'pearsonP': round(float(pp), 4),
            'pearsonWithout1988And1998': {'r': round(float(pr2), 4), 'p': round(float(pp2), 4), 'n': len(keep)},
        },
        'fastestGrowthYears': [{'year': k, 'gdpPct': round(g[k], 2), 'ihsgPct': r[k]} for k in top],
        'slowestGrowthYears': [{'year': k, 'gdpPct': round(g[k], 2), 'ihsgPct': r[k]} for k in bottom],
        'y2026': {
            'gdpJanToSepPct': cum, 'ihsgToNovPct': ih['ihsgYears']['ytd2026']['returnPct'],
            'lastFullYearFaster': last_faster, 'lastFullYearFasterPct': round(g[last_faster], 2),
            'quarterly': gdp['quarterly2026']['rows'],
            'note': 'Growth is January to September on the same months of 2025 (BPS). The IHSG return runs to 30 November.',
        },
        'gdp2025Pct': round(g[2025], 2),
    }
    path = L.write('growth-market', payload)
    print('wrote', path)
    print(payload['sameYear'])
    print('2026 growth', cum, 'last full year faster', last_faster, g[last_faster])
    print('fastest', payload['fastestGrowthYears'])
    print('slowest', payload['slowestGrowthYears'])


if __name__ == '__main__':
    main()
