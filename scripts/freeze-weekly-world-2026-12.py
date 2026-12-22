"""Freezes the United States and world readings for the IHSG weeks of 7-11 and 14-18 December 2026.
FRED, Treasury, Fed, BLS, BI and AP values were read on their own pages on 22 December 2026 and are typed here once.
US stock and fund closes come from the owner's Longhand Office price history (path passed as argument 1).
Run: python -I scripts/freeze-weekly-world-2026-12.py "<Longhand Office>/.pages-data/history"
"""
import json, sys
H = sys.argv[1]
DAYS = ['2026-12-04', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']
F = {
 'SP500': [7297.07, 7222.54, 7257.08, 7258.07, 7046.57, 7066.17, 6984.58, 6893.46, 6974.08, 7196.60, 7301.33],
 'NASDAQCOM': [24186.78, 23826.04, 24026.10, 24063.38, 23334.34, 23587.96, 23308.75, 23106.43, 23448.50, 24420.18, 24888.18],
 'NASDAQ100': [26895.39, 26454.18, 26691.38, 26852.44, 25980.12, 26312.85, 25951.63, 25728.48, 26252.68, 27406.29, 27826.76],
 'DJIA': [50760.79, 50420.61, 50738.80, 50735.17, 49148.59, 48993.88, 48499.55, 47713.51, 47916.42, 48973.79, 49574.63],
 'NIKKEI225': [59944.73, 59623.36, 60012.33, 59354.99, 59814.04, 57564.61, 58683.56, 58198.21, 58033.11, 59765.96, 60482.35],
 'VIXCLS': [21.67, 23.26, 21.83, 20.73, 26.23, 23.25, 24.61, 25.40, 23.77, 20.38, 17.39],
 'BAMLH0A0HYM2': [3.55, 3.63, 3.60, 3.65, 3.76, 3.80, 3.85, 3.91, 3.89, 3.71, 3.65],
 'T5YIE': [2.12, 2.11, 2.13, 2.14, 2.14, 2.09, 2.07, 2.03, 2.07, 2.11, 2.13],
}
CURVE = {'2026-12-04': [4.34, 4.79, 5.01, 5.37], '2026-12-07': [4.37, 4.79, 5.01, 5.37], '2026-12-08': [4.37, 4.83, 5.01, 5.38], '2026-12-09': [4.38, 4.78, 4.92, 5.31], '2026-12-10': [4.36, 4.78, 4.93, 5.30], '2026-12-11': [4.37, 4.74, 4.88, 5.26],
 '2026-12-14': [4.39, 4.72, 4.86, 5.24], '2026-12-15': [4.39, 4.67, 4.84, 5.24], '2026-12-16': [4.39, 4.71, 4.90, 5.30], '2026-12-17': [4.40, 4.81, 4.99, 5.38], '2026-12-18': [4.42, 4.81, 4.98, 5.37]}
JIS = [18417, 18404, 18380, 18391, 18387, 18423, 18421, 18438, 18417, 18448, 18423]
T = ['XLB', 'XLE', 'XLF', 'XLK', 'XLP', 'XLRE', 'XLU', 'XLV', 'XLY', 'NVDA', 'MSFT', 'AAPL', 'GOOGL', 'AMZN', 'META', 'AVGO', 'TSLA', 'ORCL', 'MU', 'AMD', 'JPM']
office = {}
for t in T:
    rows = {r['date']: r['rawClose'] for r in json.load(open(f'{H}/US-{t}.json', encoding='utf8'))['rows']}
    office[t] = {d: round(rows[d], 2) for d in DAYS}
AP = {
 '2026-12-07': 'Nvidia, the heaviest weight, fell after it put off its quarterly report. Tesla ended merger talks with SpaceX',
 '2026-12-08': 'Microsoft and Apple led a partial rebound while oil rose',
 '2026-12-09': 'The Fed raised rates by a quarter point. The index fell as much as 1.4% and then recovered',
 '2026-12-10': 'Nearly 95% of S&P 500 stocks fell after the inflation report and the Fed forecasts. Nvidia fell 5.5%',
 '2026-12-11': 'Stocks steadied after a worldwide slide, and Brent crude fell about 6%',
 '2026-12-14': 'An early gain of almost 1% turned into a loss. Banks weighed most',
 '2026-12-15': 'More than 80% of S&P 500 stocks fell on worries about AI profits, inflation and rates. Oracle jumped after its results',
 '2026-12-16': 'Micron, Nvidia and other AI stocks led a rebound. Oil and yields rose',
 '2026-12-17': 'The second best day of the year. Nvidia rose 11.9%, Micron and Jabil 7.2% each and Oracle 6.8%',
 '2026-12-18': 'A third gain in a row, the best three days since April 2025',
}
COMMON = {
 'fed': {'source': 'Federal Reserve Board statement and projections of 9 December 2026, federalreserve.gov, read 22 December 2026', 'rangePct': [4.0, 4.25], 'risePoints': 0.25, 'vote': [12, 0], 'medianFedFunds': {'2026': 4.1, '2027': 4.6, '2028': 4.1, 'longerRun': 3.4}, 'medianFedFundsSeptember': {'2027': 4.1, '2028': 3.9, 'longerRun': 3.2}, 'gdp2027': [2.4, 2.5], 'corePce2027': [2.5, 2.7]},
 'bls': {'source': 'BLS Consumer Price Index, November 2026, USDL-26-1764, released 10 December 2026, read on bls.gov 22 December 2026', 'cpiMoM': -0.1, 'cpiYoY': 3.7, 'coreMoM': 0.2, 'coreYoY': 2.9, 'gasolineMoM': -8.6, 'energyYoY': 13.9},
}
for end in ('2026-12-11', '2026-12-18'):
    j = DAYS.index(end); i = j - 5; d = DAYS[i:j + 1]
    out = {'weekEnding': end, 'days': d,
      'fred': {'source': 'FRED series read on fred.stlouisfed.org on 22 December 2026', 'series': {k: v[i:j + 1] for k, v in F.items()}},
      'longhandOffice': {'source': "Owner's Longhand Office price history, unadjusted closes", 'closes': {t: {x: office[t][x] for x in d} for t in T}},
      'treasury': {'source': 'US Treasury Daily Par Yield Curve, December 2026 CSV, home.treasury.gov, read 22 December 2026', 'yieldCurve': {x: dict(zip(['3M', '2Y', '10Y', '30Y'], CURVE[x])) for x in d}},
      'jisdor': {'source': 'Bank Indonesia JISDOR page, read 22 December 2026', 'rows': [[x, JIS[DAYS.index(x)]] for x in d], 'recordBefore': {'value': 18431, 'date': '2026-12-03'} if end == '2026-12-11' else {'value': 18431, 'date': '2026-12-03'}},
      'apNotes': {'source': 'AP daily market stories as carried by member stations, read 22 December 2026, in our words', 'days': {x: AP[x] for x in d[1:]}},
      **COMMON}
    if end == '2026-12-11':
        out['oil'] = {'source': 'The Nation (Thailand) and AP, 11 December 2026', 'brentSettle': 84.77, 'fallPct': 6, 'weekPct': -7.49, 'houseVote': [213, 208]}
        out['funding'] = {'source': 'NPR, stopgap passed 11 December 2026 and signed 12 December', 'house': [344, 74], 'senate': [82, 14], 'through': '2027-03-19'}
        out['mts'] = {'source': 'Treasury Monthly Statement table 1 for 30 November 2026, fiscaldata.treasury.gov, read 22 December 2026, US$bn', 'november': {'deficit': 182.58, 'receipts': 357.10, 'outlays': 539.68, 'deficitYearEarlier': 173.28}, 'fytd': {'deficit': 586.64, 'deficitYearEarlier': 457.61}}
        out['press'] = {'cnbc11Dec': {'source': 'CNBC Indonesia, 12 December 2026', 'regularNetTn': -1.05, 'negotiatedNetTn': -1.80, 'sohoTn': 1.83, 'regularNet10DecBn': -179.63}, 'ap10Dec': {'source': 'AP, 10 December 2026', 'belowRecordPct': 9.9, 'shareOfStocksDownPct': 95, 'dowPoints': 1586.58, 'broadcomAiRevenueGrowthPct': 245}}
    else:
        out['bankIndonesia'] = {'source': 'Bank Indonesia press release 28/271/DKom of 16 December 2026, bi.go.id, read 22 December 2026', 'biRate': 6.25, 'deposit': 5.5, 'lending': 7.0, 'risePoints': 0.25, 'inflationTarget2027': [2.5, 1], 'capitalInflowQ4UsdBn': 5.09, 'stockOutflowQ4UsdBn': 1.31, 'flowsTo': '2026-12-14', 'reservesUsdBn': 147.9}
        out['centralBanks'] = {'ecb': {'date': '2026-12-17', 'depositRate': 2.75, 'risePoints': 0.25, 'source': 'ECB decision, ecb.europa.eu'}, 'cbc': {'date': '2026-12-17', 'risePoints': 0.125, 'rate': 2.125, 'source': 'Central Bank of the Republic of China (Taiwan), cbc.gov.tw'}, 'boj': {'date': '2026-12-18', 'rate': 1.5, 'vote': [7, 2], 'source': 'Bank of Japan statement of 18 December 2026, boj.or.jp'}}
        out['indonesiaBudget'] = {'source': 'Finance minister Suahasil Nazara, 14 December 2026, as reported by CNBC Indonesia and ANTARA', 'revenueTn': 2919.0, 'revenueSharePct': 92.6, 'revenueYoY': 24.1, 'spendingTn': 3383.7, 'spendingSharePct': 88.1, 'spendingYoY': 16.2, 'deficitTn': 464.7, 'deficitGdpPct': 1.8, 'outlookGdpPct': 2.85, 'octoberDeficitTn': 379.3, 'octoberGdpPct': 1.47}
        out['press'] = {'kontan18Dec': {'source': 'Kontan, 18 December 2026', 'regularNetBn': -221.20, 'negotiatedNetBn': -94.02}, 'ap18Dec': {'source': 'AP, 17 and 18 December 2026', 'belowRecordPct': 6.6, 'worstBelowRecordPct': 12, 'dowPoints17Dec': 1057.37}, 'cnbcPoll': {'source': 'CNBC Indonesia, 16 December 2026', 'expectedHold': 6, 'expectedRise': 6}}
        out['bankDividends'] = {'source': 'IDX disclosures of 18 December 2026: BMRI letter CRL.CSC/CMA.4399/2026 at 08:51 and CRL.CSC/CMA.4403./2026, BBRI letter R.7237-DIR/PPM/12/2026 at 10:06, read in the idx.co.id page on 22 December 2026', 'BBRI': {'perShare': 140, 'totalBn': 21091.23}, 'BMRI': {'perShare': 129, 'totalBn': 12040.0}, 'cumDate': '2026-12-30', 'payment': '2027-01-15'}
    json.dump(out, open(f'weekly/world-{end}.json', 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False); open(f'weekly/world-{end}.json', 'a', newline='\n').write('\n')
    s = out['fred']['series']; print(end, {k: round((v[-1] / v[0] - 1) * 100, 2) for k, v in s.items() if k in ('SP500', 'NASDAQCOM', 'NASDAQ100', 'DJIA', 'NIKKEI225')}, {t: round((v[d[-1]] / v[d[0]] - 1) * 100, 2) for t, v in out['longhandOffice']['closes'].items()})
