"""Freeze the public data used by the Outlook 2027 models.

Reads the raw downloads (kept outside the repo) and writes one JSON file of
monthly series, each with its source, URL and unit, so every model input can
be traced and the build can be rerun.

Usage (any Python with pandas, openpyxl and xlrd):
    python -I scripts/outlook-2027-freeze-data.py <raw folder> outlook-2027/data/series-2026-12-07.json

Rules: values are copied, never adjusted. Daily FRED series become month-end
values (the last observation in each month). Missing markers become null.
"""
import json
import sys
import warnings
from pathlib import Path

import pandas as pd

warnings.filterwarnings('ignore')
RAW = Path(sys.argv[1])
OUT = Path(sys.argv[2])
READ_ON = '2026-12-07'


def clean(v):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    if f != f or f in (-99.99, -999.0):
        return None
    return round(f, 6)


def rows_of(series):
    return [[k, clean(v)] for k, v in series.items() if clean(v) is not None]


out = {'readOn': READ_ON, 'note': 'Monthly series copied from primary or institutional sources. Daily FRED series are month-end values.', 'series': {}}


def put(key, source, url, unit, rows, **extra):
    out['series'][key] = {'source': source, 'url': url, 'unit': unit, 'first': rows[0][0], 'last': rows[-1][0], 'count': len(rows), **extra, 'rows': rows}


# FRED
fred_units = {
    'DGS10': '% 10-year Treasury', 'DGS2': '% 2-year Treasury', 'DGS3MO': '% 3-month Treasury',
    'T10Y3M': 'percentage points', 'T10Y2Y': 'percentage points', 'DFEDTARU': '% upper target', 'DFEDTARL': '% lower target',
    'FEDFUNDS': '% effective', 'CPIAUCSL': 'index 1982-84=100', 'CPILFESL': 'index 1982-84=100', 'PCEPI': 'index 2017=100',
    'PCEPILFE': 'index 2017=100', 'UNRATE': '%', 'PAYEMS': 'thousands', 'GDPC1': 'billions of chained 2017 dollars, SAAR',
    'BAMLH0A0HYM2': 'percentage points', 'BAMLC0A0CM': 'percentage points', 'VIXCLS': 'index', 'DTWEXBGS': 'index Jan 2006=100',
    'SP500': 'index', 'NASDAQCOM': 'index', 'NASDAQ100': 'index', 'DJIA': 'index', 'DCOILBRENTEU': '$/bbl', 'DCOILWTICO': '$/bbl',
    'GFDEBTN': 'millions of dollars', 'FYFSD': 'millions of dollars, fiscal year', 'USREC': '1 = NBER recession month',
}
# Series downloaded again after the first freeze, with the day of the new download. The Fed target
# range was read again after the FOMC decision of 9 December 2026, which took effect on 10 December.
FRED_READ_LATER = {'DFEDTARU': '2026-12-12', 'DFEDTARL': '2026-12-12'}
for sid, unit in fred_units.items():
    df = pd.read_csv(RAW / 'fred' / f'{sid}.csv')
    df.columns = ['date', 'value']
    df['date'] = pd.to_datetime(df['date'])
    df['value'] = pd.to_numeric(df['value'], errors='coerce')
    df = df.dropna().set_index('date')['value']
    m = df.groupby(df.index.to_period('M')).last()
    m.index = m.index.astype(str)
    later = {'readOn': FRED_READ_LATER[sid]} if sid in FRED_READ_LATER else {}
    put(f'fred.{sid}', 'FRED, Federal Reserve Bank of St. Louis', f'https://fred.stlouisfed.org/series/{sid}', unit, rows_of(m),
        lastDaily=str(df.index[-1].date()), **later)

# Shiller
d = pd.read_excel(RAW / 'shiller_ie_data.xls', sheet_name='Data', header=None, skiprows=8)
d = d[pd.to_numeric(d[0], errors='coerce').notna()]
dates = d[0].map(lambda x: f'{int(x):04d}-{int(round((x - int(x)) * 100)):02d}')
for col, key, unit in [(1, 'price', 'index'), (2, 'dividend', '$ per share, annualised'), (3, 'earnings', '$ per share, trailing 12 months'),
                       (4, 'cpi', 'index'), (6, 'gs10', '% long rate'), (12, 'cape', 'ratio')]:
    put(f'shiller.{key}', 'Robert J. Shiller, Yale, ie_data.xls', 'https://shillerdata.com/', unit, rows_of(pd.Series(d[col].values, index=dates.values)))

# NY Fed recession probability (12 months ahead, from the 10-year less 3-month spread)
r = pd.read_excel(RAW / 'nyfed_recession_allmonth.xls', header=0)
r['m'] = pd.to_datetime(r['Date']).dt.to_period('M').astype(str)
put('nyfed.recessionProbability', 'Federal Reserve Bank of New York, yield curve as a leading indicator', 'https://www.newyorkfed.org/research/capital_markets/ycfaq',
    'probability of a recession 12 months ahead', rows_of(r.set_index('m')['Rec_prob']))
put('nyfed.spread10y3m', 'Federal Reserve Bank of New York, yield curve as a leading indicator', 'https://www.newyorkfed.org/research/capital_markets/ycfaq',
    'percentage points, bond-equivalent', rows_of(r.set_index('m')['Spread']))

# ACM term premium
a = pd.read_excel(RAW / 'ACMTermPremium.xls', sheet_name='ACM Monthly', header=0)
a['m'] = pd.to_datetime(a['DATE'], format='%d-%b-%Y').dt.to_period('M').astype(str)
for col, key, unit in [('ACMTP10', 'termPremium10y', '% 10-year term premium'), ('ACMY10', 'yield10y', '% 10-year fitted yield'),
                       ('ACMRNY10', 'riskNeutral10y', '% 10-year risk-neutral yield')]:
    put(f'nyfed.acm.{key}', 'Federal Reserve Bank of New York, ACM term premium', 'https://www.newyorkfed.org/research/data_indicators/term-premia-tabs', unit,
        rows_of(a.set_index('m')[col]))

# GSCPI
g = pd.read_excel(RAW / 'gscpi_data.xlsx', sheet_name='GSCPI Monthly Data', header=None)
g = g[pd.to_datetime(g[0], errors='coerce', format='mixed').notna()]
g['m'] = pd.to_datetime(g[0], format='mixed').dt.to_period('M').astype(str)
put('nyfed.gscpi', 'Federal Reserve Bank of New York, Global Supply Chain Pressure Index', 'https://www.newyorkfed.org/research/policy/gscpi',
    'standard deviations from average', rows_of(g.set_index('m')[1]))

# Damodaran implied equity risk premium
e = pd.read_excel(RAW / 'damodaran_ERPbymonth.xlsx', sheet_name=0, header=0)
e = e[pd.to_datetime(e['Start of month'], errors='coerce').notna()]
e['m'] = pd.to_datetime(e['Start of month']).dt.to_period('M').astype(str)
for col, key in [('ERP (T12m)', 'erpTrailing12m'), ('T.Bond Rate', 'tbond'), ('Expected Return', 'expectedReturn')]:
    put(f'damodaran.{key}', 'Aswath Damodaran, NYU Stern, implied ERP by month', 'https://pages.stern.nyu.edu/~adamodar/',
        'decimal, start of month', rows_of(e.set_index('m')[col]))

# World Bank Pink Sheet
w = pd.read_excel(RAW / 'CMO-Historical-Data-Monthly.xlsx', sheet_name='Monthly Prices', header=None)
names, units = list(w.iloc[4]), list(w.iloc[5])
body = w.iloc[6:]
body = body[body[0].astype(str).str.match(r'^\d{4}M\d{2}$')]
idx = body[0].map(lambda s: f'{s[:4]}-{s[5:]}')
for name, key in [('Crude oil, Brent', 'brent'), ('Crude oil, WTI', 'wti'), ('Coal, Australian', 'coalAustralia'), ('Nickel', 'nickel'),
                  ('Gold', 'gold'), ('Copper', 'copper'), ('Palm oil', 'palmOil'), ('Natural gas, Europe', 'gasEurope'), ('Iron ore, cfr spot', 'ironOre')]:
    j = names.index(name)
    put(f'worldbank.{key}', 'World Bank Commodity Price Data (Pink Sheet), monthly', 'https://www.worldbank.org/en/research/commodity-markets',
        units[j], rows_of(pd.Series(body[j].values, index=idx.values)), label=name)

# EIA STEO: Brent and WTI history and forecast from the latest release (STEO_m.xlsx), and the
# release before it (STEO_m_prev.xlsx, if present) so the page can compare that release's forecast
# for the month just ended with the outcome. The release month is read from the file's "Dates" sheet,
# and values from the release month on are forecasts.
STEO_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
STEO_READ_ON = {'STEO_m.xlsx': '2026-12-09', 'STEO_m_prev.xlsx': '2026-12-07'}


def steo_file(fname, suffix):
    x = pd.ExcelFile(RAW / fname)
    dates = pd.read_excel(x, 'Dates', header=None)
    rel = str(dates.iat[0, 3]).strip()
    mname, yr = rel.split()
    release = f'{int(yr)}-{STEO_MONTHS.index(mname) + 1:02d}'
    modelled = str(pd.Timestamp(dates.iat[1, 3]).date())
    t = pd.read_excel(x, '2tab', header=None)
    years, months = t.iloc[2].ffill(), t.iloc[3]
    cols = [c for c in range(2, t.shape[1]) if pd.notna(months[c]) and pd.notna(years[c])]
    mnum = {m: i + 1 for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}
    for code, key in [('BREPUUS', 'brent'), ('WTIPUUS', 'wti')]:
        row = t[t[0] == code].iloc[0]
        s = pd.Series({f'{int(years[c])}-{mnum[str(months[c]).strip()]:02d}': row[c] for c in cols})
        put(f'eia.steo.{key}{suffix}', f'US EIA Short-Term Energy Outlook, {rel}, table 2', 'https://www.eia.gov/outlooks/steo/', '$/bbl', rows_of(s),
            release=rel, modelledBy=modelled, readOn=STEO_READ_ON[fname], forecastFrom=release,
            note=f'Values from {rel} on are EIA forecasts')


steo_file('STEO_m.xlsx', '')
if (RAW / 'STEO_m_prev.xlsx').exists():
    steo_file('STEO_m_prev.xlsx', '.prev')

# US Census, value of private construction put in place, seasonally adjusted annual rate
cfile = RAW / 'census' / 'privsatime.xlsx'
if cfile.exists():
    c = pd.read_excel(cfile, header=None)
    hdr = next(i for i in range(10) if str(c.iat[i, 0]).strip() == 'Date')
    cols = {' '.join(str(v).replace('_x000D_', ' ').split()): j for j, v in enumerate(c.iloc[hdr])}
    body = c.iloc[hdr + 1:]
    body = body[pd.to_datetime(body[0].astype(str).str.rstrip('pr'), format='%b-%y', errors='coerce').notna()]
    idx = pd.to_datetime(body[0].astype(str).str.rstrip('pr'), format='%b-%y').dt.strftime('%Y-%m')
    for name, key in [('Data center', 'dataCenter'), ('Office', 'office'), ('Power', 'power'), ('Manufacturing', 'manufacturing')]:
        j = next((v for k, v in cols.items() if k == name), None)
        if j is None:
            continue
        put(f'census.construction.{key}', 'US Census Bureau, Value of Construction Put in Place, private, seasonally adjusted (privsatime.xlsx)',
            'https://www.census.gov/construction/c30/historical_data.html', 'million dollars, seasonally adjusted annual rate',
            rows_of(pd.Series(body[j].values, index=idx.values).sort_index()), note='The latest months are preliminary (p) or revised (r)')

# St. Louis Fed Real-Time Population Survey, generative AI adoption (on FRED)
for sid, label in [('RPSGENAIUSAGESHAREALL', 'overall, working-age adults'), ('RPSGENAIUSAGESHAREWORK', 'for work, employed adults'),
                   ('RPSGENAIUSAGESHARENONWORK', 'outside work, working-age adults')]:
    f = RAW / 'fred' / f'{sid}.csv'
    if f.exists():
        df = pd.read_csv(f)
        df.columns = ['date', 'value']
        df['date'] = pd.to_datetime(df['date']).dt.strftime('%Y-%m')
        put(f'fred.{sid}', 'Federal Reserve Bank of St. Louis, Real-Time Population Survey, via FRED', f'https://fred.stlouisfed.org/series/{sid}',
            f'% adopting generative AI, {label}', rows_of(df.set_index('date')['value']))

# Kenneth French 12 industry portfolios, value-weighted monthly returns
lines = (RAW / 'french' / '12_Industry_Portfolios.csv').read_text(encoding='latin-1').splitlines()
start = next(i for i, l in enumerate(lines) if 'Average Value Weighted Returns -- Monthly' in l)
hdr = [h.strip() for h in lines[start + 1].split(',')]
recs = []
for l in lines[start + 2:]:
    p = [x.strip() for x in l.split(',')]
    if len(p) != len(hdr) or not p[0].isdigit() or len(p[0]) != 6:
        break
    recs.append(p)
for j, ind in enumerate(hdr[1:], start=1):
    s = pd.Series({f'{r[0][:4]}-{r[0][4:]}': r[j] for r in recs})
    put(f'french.vw.{ind}', 'Kenneth R. French Data Library, 12 industry portfolios (CRSP), value-weighted', 'https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html',
        '% monthly return', rows_of(s), note='Fama-French industry definitions, not GICS')

# IMF World Economic Outlook, October 2026, from the IMF's public SDMX API:
# https://api.imf.org/external/sdmx/3.0/data/dataflow/IMF.RES/WEO/~/USA+IDN+CHN+JPN+KOR+IND+TWN+G001.NGDP_RPCH+PCPIPCH+GGXCNL_NGDP+GGXWDG_NGDP+BCA_NGDPD.A
imf_file = RAW / 'imf' / 'weo_sdmx.csv'
if imf_file.exists():
    w = pd.read_csv(imf_file, dtype=str)
    w = w[w['TIME_PERIOD'].notna() & w['OBS_VALUE'].notna()]
    imf_units = {'NGDP_RPCH': '% real GDP growth', 'PCPIPCH': '% average consumer price inflation', 'GGXCNL_NGDP': '% of GDP, general government net lending',
                 'GGXWDG_NGDP': '% of GDP, general government gross debt', 'BCA_NGDPD': '% of GDP, current account balance'}
    for (country, ind), grp in w.groupby(['COUNTRY', 'INDICATOR']):
        s = pd.Series(grp['OBS_VALUE'].values, index=grp['TIME_PERIOD'].values).sort_index()
        upd = grp['COUNTRY_UPDATE_DATE'].dropna()
        put(f'imf.weo.{ind}.{country}', 'IMF World Economic Outlook, October 2026 (dataflow IMF.RES:WEO 9.0.0)', 'https://data.imf.org/en/datasets/IMF.RES:WEO',
            imf_units.get(ind, ind), rows_of(s), country=country, countryUpdate=upd.iloc[0] if len(upd) else None,
            note='Annual. Years after the latest actual are IMF projections. G001 is the world aggregate')

# Bank Indonesia SEKI tables (https://www.bi.go.id/id/statistik/ekonomi-keuangan/seki/default.aspx)
MONTHS = {m: i + 1 for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}
MONTHS.update({'Mei': 5, 'Agu': 8, 'Agt': 8, 'Okt': 10, 'Des': 12, 'Ags': 8})


SKIPPED = []


def seki_sheet(d):
    """Return (header columns -> period, data frame). Period is YYYY-MM or YYYY-Qn."""
    hdr = None
    for r in range(2, min(15, len(d))):
        vals = [str(v).strip().rstrip('*') for v in d.iloc[r]]
        if sum(v[:3] in MONTHS for v in vals) >= 3 or sum(v in ('Q1', 'Q2', 'Q3', 'Q4') for v in vals) >= 2:
            hdr = r
            break
    if hdr is None:
        return {}, hdr
    # SEKI places each year label anywhere inside its merged block (often at the
    # end), so years are assigned by counting: the first year in the label row,
    # then one more at every January (or Q1) after the first period.
    yrs = pd.to_numeric(d.iloc[hdr - 1], errors='coerce')
    yrs = yrs[(yrs > 1900) & (yrs < 2100)]
    if not len(yrs):
        return {}, hdr
    y = int(yrs.min())
    periods, seen = {}, False
    for c in range(d.shape[1]):
        v = str(d.iat[hdr, c]).strip().rstrip('*')
        if v[:3] in MONTHS:
            m = MONTHS[v[:3]]
            if m == 1 and seen:
                y += 1
            seen = True
            periods[c] = f'{y}-{m:02d}'
        elif v in ('Q1', 'Q2', 'Q3', 'Q4'):
            if v == 'Q1' and seen:
                y += 1
            seen = True
            periods[c] = f'{y}-{v}'
    # check: the last labelled year must match the counted year
    if int(yrs.max()) != y:
        SKIPPED.append(f'counted {y}, label {int(yrs.max())}')
        return {}, hdr
    return periods, hdr


def seki_series(fname, pick):
    """pick(row_labels_list, row_index) -> True for the wanted row. Joins all sheets, later sheets win."""
    x = pd.ExcelFile(RAW / 'bi' / fname)
    out_s = {}
    for sh in x.sheet_names:
        d = pd.read_excel(x, sh, header=None)
        periods, hdr = seki_sheet(d)
        if not periods:
            if SKIPPED and SKIPPED[-1].startswith('counted'):
                SKIPPED[-1] = f'{fname} sheet {sh}: {SKIPPED[-1]}'
            continue
        labels = [' '.join(str(v) for v in d.iloc[i, :d.shape[1]].values if isinstance(v, str)) for i in range(len(d))]
        rows = [i for i in range(hdr + 1, len(d)) if pick(labels, i)]
        if not rows:
            continue
        i = rows[0]
        for c, p in periods.items():
            v = clean(d.iat[i, c])
            if v is not None:
                out_s[p] = v
    return pd.Series(out_s).sort_index()


def lab_is(text):
    t = text.lower()
    return lambda L, i: any(t == s.strip().lower() for s in [str(v) for v in L[i].split('  ')]) or f' {t} ' in f' {L[i].lower()} '


bi_src = 'Bank Indonesia, SEKI'
bi_url = 'https://www.bi.go.id/id/statistik/ekonomi-keuangan/seki/default.aspx'
if (RAW / 'bi').exists():
    picks = [
        ('TABEL5_9.xls', lambda L, i: 'Total' in L[i] and 'Cadangan' not in L[i] and i > 10, 'bi.reserves', 'million USD, official reserve assets', 'Table V.9'),
        ('TABEL5_9.xls', lambda L, i: 'Emas Moneter' in L[i], 'bi.reservesGold', 'million USD, monetary gold', 'Table V.9'),
        ('TABEL9_8.xls', lambda L, i: 'Indonesia' in L[i], 'bi.policyRate.IDN', '% a year, period average', 'Table IX.8, from Bloomberg'),
        ('TABEL9_8.xls', lambda L, i: 'Amerika Serikat' in L[i], 'bi.policyRate.USA', '% a year, period average', 'Table IX.8, from Bloomberg'),
        ('TABEL3_3.xls', lambda L, i: 'IHSG' in L[i] or 'CSPI' in L[i], 'bi.ihsg', 'index, end of period', 'Table III.3, from capital market statistics'),
        ('TABEL5_40.xls', lambda L, i: L[i].strip().startswith('USD') or ' USD ' in f' {L[i]} ', 'bi.usdidr', 'rupiah per US dollar, BI middle rate', 'Table V.41 (file TABEL5_40.xls)'),
        ('TABEL5_1.xls', lambda L, i: 'Current Account' in L[i] or 'Transaksi Berjalan' in L[i], 'bi.currentAccount', 'million USD, quarterly', 'Table V.1'),
    ]
    for fname, pick, key, unit, table in picks:
        s = seki_series(fname, pick)
        if key == 'bi.ihsg':
            # Only the 2010 onward sheet reads cleanly. The 1990-2003 sheet gives zeros on
            # this row and the 2004-2009 sheet has inconsistent year labels, so both are dropped.
            s = s[(s.index >= '2010-01') & (s != 0)]
        if len(s):
            put(key, f'{bi_src}, {table}', bi_url, unit, rows_of(s))
    # CPI general index and change: the two rows after the UMUM heading
    x = pd.ExcelFile(RAW / 'bi' / 'TABEL8_1.xls')
    cpi = {}
    for sh in x.sheet_names:
        d = pd.read_excel(x, sh, header=None)
        periods, hdr = seki_sheet(d)
        if not periods:
            continue
        um = [i for i in range(len(d)) if any(isinstance(v, str) and v.strip().upper() == 'UMUM' for v in d.iloc[i].values)]
        if not um:
            continue
        for c, p in periods.items():
            v = clean(d.iat[um[0] + 1, c])
            if v is not None:
                cpi[p] = v
    if cpi:
        s = pd.Series(cpi).sort_index()
        put('bi.cpi', f'{bi_src}, Table VIII.1 (BPS consumer price index, general)', bi_url, 'index, base changes across sheets', rows_of(s),
            note='Base year changes between sheets (2018=100 then 2022=100). Do not compute changes across a base change')

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(out, separators=(',', ':')), encoding='utf-8')
for k, v in out['series'].items():
    print(f"{k:34s} {v['first']} to {v['last']}  n={v['count']}  last={v['rows'][-1][1]}")
print('series', len(out['series']), 'bytes', OUT.stat().st_size)
print('SEKI sheets skipped:', SKIPPED)

# Daily closes for the volatility models (GARCH needs close-to-close returns, which the
# monthly averages in Shiller's file and the month-end values above cannot give).
daily = {'readOn': READ_ON, 'note': 'Daily FRED observations copied as published. Holidays and missing days are left out.', 'series': {}}
for sid in ['SP500', 'NASDAQCOM', 'NASDAQ100', 'DJIA', 'DGS10', 'DTWEXBGS', 'DCOILBRENTEU', 'DCOILWTICO']:
    df = pd.read_csv(RAW / 'fred' / f'{sid}.csv')
    df.columns = ['date', 'value']
    df['value'] = pd.to_numeric(df['value'], errors='coerce')
    df = df.dropna()
    rows = [[d, round(float(v), 6)] for d, v in zip(df['date'], df['value'])]
    daily['series'][f'fred.{sid}'] = {'source': 'FRED, Federal Reserve Bank of St. Louis', 'url': f'https://fred.stlouisfed.org/series/{sid}',
                                      'unit': fred_units[sid], 'first': rows[0][0], 'last': rows[-1][0], 'count': len(rows), 'rows': rows}
DAILY = OUT.with_name(OUT.name.replace('series-', 'daily-'))
DAILY.write_text(json.dumps(daily, separators=(',', ':')), encoding='utf-8')
print('daily series', {k: v['count'] for k, v in daily['series'].items()}, 'bytes', DAILY.stat().st_size)

# EIA Short-Term Energy Outlook archive vintages (January, April, July, October 2011 to 2025),
# table 2, Brent and WTI spot averages as printed in each release, history and forecast.
# Files from https://www.eia.gov/outlooks/steo/archives/ (for example oct25_base.xlsx).
# The release month comes from the file's own "Dates" sheet. Brent first appears in July 2012.
arch = RAW / 'eia_steo_archive'
if arch.exists():
    mnum = {m: i + 1 for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}
    months_full = {m: i + 1 for i, m in enumerate(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
                                                    'September', 'October', 'November', 'December'])}
    vint = {'readOn': READ_ON, 'source': 'US EIA Short-Term Energy Outlook archives, table 2 (2tab)',
            'url': 'https://www.eia.gov/outlooks/steo/outlook.php', 'unit': '$/bbl, monthly spot average', 'vintages': {}}
    for f in sorted(arch.glob('*_base.xls*')):
        x = pd.ExcelFile(f)
        rel = str(pd.read_excel(x, 'Dates', header=None).iat[0, 3]).strip()
        mname, yr = rel.split()
        release = f'{int(yr)}-{months_full[mname]:02d}'
        t = pd.read_excel(x, '2tab', header=None)
        years, months = t.iloc[2].ffill(), t.iloc[3]
        cols = [c for c in range(2, t.shape[1]) if isinstance(months[c], str) and months[c].strip() in mnum and pd.notna(years[c])]
        entry = {'file': f.name, 'release': release}
        codes = t[0].astype(str).str.strip()
        for code, key in [('BREPUUS', 'brent'), ('WTIPUUS', 'wti')]:
            if (codes == code).any():
                row = t[codes == code].iloc[0]
                entry[key] = rows_of(pd.Series({f'{int(years[c])}-{mnum[months[c].strip()]:02d}': row[c] for c in cols}))
        vint['vintages'][release] = entry
    VFILE = OUT.with_name(OUT.name.replace('series-', 'steo-vintages-'))
    VFILE.write_text(json.dumps(vint, separators=(',', ':')), encoding='utf-8')
    print('steo vintages', len(vint['vintages']), 'with brent', sum('brent' in v for v in vint['vintages'].values()), 'bytes', VFILE.stat().st_size)
