# Research gaps — Longhand Research Outlook 2027

Compiled 12 Dec 2026. Every figure below was read on the URL given. Labels: [A] actual/official, [C] consensus/forecast read on the institution's own page, [S] secondary/press report of someone else's figure. 'Derived' rows were computed by this audit from the cited inputs. Machine-readable copy: `research_gaps_2026-12-12.csv`.

## 1. Shiller CAPE (S&P 500)

**Status: primary value not found.** Shiller's own file (ie_data.xls, linked from shillerdata.com) could not be read: the fetch tool returns binary, and the file host is blocked from the shell. shillerdata.com itself shows no current value, mean or percentile. Only secondary figures [S] are below, and they disagree: GuruFocus (own computation) shows 36.57 for 1 Dec 2026, and the CFA Institute blog cites 40.3x in about Sep 2026. Do not use GuruFocus's "long-term average 32.86 / median 16.08". They are internally inconsistent. If you need a full-history mean or percentile, compute it from ie_data.xls downloaded manually.
Where I looked: shillerdata.com, its ie_data.xls, YCharts, GuruFocus (two pages), multpl.com (robots error), CFA Institute blog.

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| S&P 500 Shiller CAPE (GuruFocus calc) | 36.57 | x | 2026-12-01 | GuruFocus | 2026-12-12 (retrieved) | https://www.gurufocus.com/economic_indicators/56/sp-500-shiller-cape-ratio | S | GuruFocus own computation, not Shiller's file; same page shows 1y-earlier 39.59, record high 44.2, record low 4.78, 'long-term average' 32.86 and median 16.08 (internally inconsistent; do not use the stats) |
| S&P 500 Shiller PE live (GuruFocus) | 36.6 | x | 2026-12-12 | GuruFocus | 2026-12-12 | https://www.gurufocus.com/shiller-PE.php | S | Updated intraday; page gives 20-year mean 28, 20y low 13.3, 20y high 41.1 (no full-history mean) |
| S&P 500 Shiller CAPE (YCharts, source 'Robert Shiller') | 39.80 | x | 2026-02-28 | YCharts | unknown (stale copy) | https://ycharts.com/indicators/cyclically_adjusted_pe_ratio | S | Latest month YCharts showed; Jan-26 40.17; Dec-25 39.83 |
| S&P 500 CAPE 'recently achieved' | 40.3 | x | ~2026-09-09 | CFA Institute Enterprising Investor (Talley Leger) | 2026-11-18 | https://rpc.cfainstitute.org/blogs/enterprising-investor/2026/cape-fear-why-high-stock-market-valuations | S | Chart source FRED/Shiller/S&P 9/9/26; 10y moving average of CAPE 32.6x; 1999 peak 44.2x |
| Shiller primary data (ie_data.xls) latest CAPE | not found |  |  | shillerdata.com |  | https://shillerdata.com/ |  | Page links ie_data.xls on img1.wsimg.com; file is binary (unreadable by fetch) and host blocked from shell; page states no current value, mean or percentile |

## 2. Silver

No exchange-grade latest price could be read. The LBMA price tables are behind the MyLBMA/IBA licence, and the CME settlements page loads dynamically. The latest price is therefore [S] (Trading Economics). The year-end 2025 level comes from LBMA's own market report [A]. The 2026 change is derived and mixes the two sources. No 2027 forecast could be read on an institution's own page, so all are via press [S]. The primary World Bank CMO Oct-2026 forecast PDF was not found.
Where I looked: lbma.org.uk (prices page, Q4-2025 report), cmegroup.com settlements, Trading Economics, USAGOLD, Kitco, FXStreet, SMM/news.metal.com, World Bank docs search.

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| Silver spot | 43.78 | USD/oz | 2026-12-11 | Trading Economics | 2026-12-12 | https://tradingeconomics.com/commodity/silver | S | Page value 43.783; 1y change -29.39%; 2026 all-time high 121.64 (Jan 2026); TE model 12m forecast 36.84 |
| Silver spot | 44.52 | USD/oz | 2026-12-02 | USAGOLD daily report | 2026-12-02 | https://www.usagold.com/daily-precious-metals-market-report-december-2-2026/ | S | +3.10% on day; cross-check only |
| Silver year-end 2025 close | 71.990 | USD/oz | 2025-12-31 | LBMA Precious Metals Market Report Q4 & FY2025 | 2026-01-07 | https://www.lbma.org.uk/articles/lbma-precious-metals-market-report-q4-and-full-year-2025 | A | LBMA states silver closed 2025 at $71.990; 2025 change +144.82% (2 Jan-31 Dec 2025) |
| Silver 2026 YTD change (derived) | -39.2 | % | 2025-12-31 to 2026-12-11 | Derived: TE 43.783 / LBMA 71.990 | 2026-12-12 |  | S | Derived by this audit; mixes LBMA year-end with TE spot - indicative only |
| Silver 2026 record high | just above 121 | USD/oz | late Jan 2026 | TD Securities via FXStreet | 2026-12-08 | https://www.fxstreet.com/news/silver-recovery-toward-60-expected-in-late-2027-td-securities-202612080923 | S | Then fell as much as 68% |
| World Bank silver forecast 2027 (annual average) | 62 | USD/oz | 2027 avg | World Bank CMO Oct 2026 via Kitco | 2026-11-05 | https://www.kitco.com/news/article/2026-11-05/world-bank-sees-gold-holding-above-4000-through-2028-warns-silver-faces | S | 2026 avg 70; 2028 avg 58; primary CMO Oct-2026 forecast PDF not found |
| TD Securities silver forecast 2027 (annual average) | 51 | USD/oz | 2027 avg | TD Securities via FXStreet | 2026-12-08 | https://www.fxstreet.com/news/silver-recovery-toward-60-expected-in-late-2027-td-securities-202612080923 | S | Trough ~40 in H1-2027; recovery toward ~60 late 2027 |
| Metals Focus silver forecast 2027 (annual average) | 84.40 | USD/oz | 2027 avg | Metals Focus via SMM (news.metal.com) | 2026-10-23 | https://news.metal.com/newscontent/HOQVH2TFYYSPYWIWP7N2TKP75PIAWR3QR5VQGFQ-gold-at-usd-6000-silver-at-usd-90-metals-focus-remains-bullish-for-2027 | S | 2026 avg 72.60; expects >90 in Q4-2027; 2027 surplus 37.3 Moz |

## 3. Speculative-grade default rates and maturity wall

**2027 default-rate forecasts from Moody's or S&P on their own pages: not found.** Moody's latest readable figures (Oct-2026 actuals and Dec-2026 baseline) come via First Trust's factoid [S]. Moody's 2027 Outlook (primary) gives no rate. It says only that a broad rise is not expected, and that more than 60% of global HY bonds maturing 2027-29 were issued in 2019-21. S&P's 2027 outlook press release (4 Dec 2026) gives no rates, and S&P's research articles returned no body text. A maturity-wall amount specific to 2027-2028 was not found. The closest figure is JPMorgan's US$862bn of leveraged loans maturing 2027-29 [S].
Where I looked: moodys.com (2027 outlook, leveraged-finance page), the Moody's 2027 outlook PDF (hosted on acionista.com.br), spglobal.com/ratings (sector page, regulatory articles), press.spglobal.com, GlobalCapital, 9fin, ROIC.ai, First Trust.

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| Moody's global spec-grade default rate (TTM) | 4.3 | % | 2026-10-31 | Moody's via First Trust Factoid | 2026-11-24 | https://www.ftportfolios.com/Blogs/InvestBlog/2026/11/24/factoid---tuesday,-november-24,-2026 | S | Global historical average 4.2% |
| Moody's US spec-grade default rate (TTM) | 5.2 | % | 2026-10-31 | Moody's via First Trust Factoid | 2026-11-24 | https://www.ftportfolios.com/Blogs/InvestBlog/2026/11/24/factoid---tuesday,-november-24,-2026 | S |  |
| Moody's baseline global default rate forecast | 3.9 | % | 2026-12 | Moody's via First Trust Factoid | 2026-11-24 | https://www.ftportfolios.com/Blogs/InvestBlog/2026/11/24/factoid---tuesday,-november-24,-2026 | S | Forecast horizon Dec-2026, not 2027 |
| Moody's baseline US default rate forecast | 4.8 | % | 2026-12 | Moody's via First Trust Factoid | 2026-11-24 | https://www.ftportfolios.com/Blogs/InvestBlog/2026/11/24/factoid---tuesday,-november-24,-2026 | S | Forecast horizon Dec-2026, not 2027 |
| Moody's global spec-grade default rate (TTM), prior month | 4.3 | % | 2026-09-30 | Moody's via First Trust Factoid | 2026-10-28 | https://www.ftportfolios.com/retail/blogs/investmentinsights/index.aspx?ID=9004&Print=Y | S | 4.7% in Sep-2025; US 5.2% Sep-2026; Dec-2026 baseline then: global 3.8%, US 4.6% |
| Moody's 2027 Outlook: share of global HY bonds maturing 2027-29 issued in 2019-21 | >60 | % | 2027-2029 maturities | Moody's Ratings, Credit Conditions - Global: 2027 Outlook | 2026-11-09/12 | https://www.moodys.com/web/en/us/insights/credit-risk/outlooks/2027-global-credit-outlook-credit-will-weaken-as-higher-rates-and-energy-costs-offset-the-ai-tailwind.html | A | New issues ~100bp above debt replaced; 'broad rise in spec-grade default rates is not expected'; no 2027 default-rate number on page |
| S&P global corporate defaults YTD (count) | 101 | defaults | 2026-12-07 (approx.) | S&P Global Ratings, This Week In Credit (listing summary) | 2026-12-07 | https://www.spglobal.com/ratings/en/research-insights/credit-market-research/default-transition-and-recovery-sector | A | vs 109 at same point last year; article body not readable |
| JPMorgan US leveraged loan default rate | 1.96 | % | 2026-10 | JPMorgan via ROIC.ai | 2026-11-17 | https://www.roic.ai/news/jpmorgan-warns-leveraged-loan-defaults-could-more-than-double-by-2027-11-17-2026 | S |  |
| JPMorgan US leveraged loan default forecast 2027 | 4.5 | % | 2027 | JPMorgan via ROIC.ai | 2026-11-17 | https://www.roic.ai/news/jpmorgan-warns-leveraged-loan-defaults-could-more-than-double-by-2027-11-17-2026 | S | 2028: 4.75% |
| JPMorgan US high-yield bond default forecast 2027 | 2.75 | % | 2027 | JPMorgan via ROIC.ai | 2026-11-17 | https://www.roic.ai/news/jpmorgan-warns-leveraged-loan-defaults-could-more-than-double-by-2027-11-17-2026 | S |  |
| US leveraged loans maturing 2027-2029 | 862 | USD bn | 2027-2029 | JPMorgan via ROIC.ai | 2026-11-17 | https://www.roic.ai/news/jpmorgan-warns-leveraged-loan-defaults-could-more-than-double-by-2027-11-17-2026 | S | ~397bn (46%) rated B3 or lower; 2027-2028-only figure not found |
| Moody's / S&P spec-grade default forecasts for 2027 | not found |  |  | moodys.com; spglobal.com/ratings; press.spglobal.com |  |  |  | S&P 2027 outlook press release (2026-12-04) gives no rates; S&P articles not machine-readable |

## 4. USD/IDR history (JISDOR)

BI's JISDOR page only shows the latest ~10 fixings. Its date filter and download are not reachable by fetch, and bi.go.id is blocked from the shell. Substitutes:
- `usdidr_monthend_oecd_fred_CCUSSP02IDM650N_2015-12_2023-12.csv`: OECD spot end-of-period, 97 months. The series stops at 2023-12.
- `usdidr_monthly_average_oecd_fred_CCUSMA02IDM618N_2015-12_2026-10.csv`: OECD monthly average of daily rates, 131 months.
- `usdidr_jisdor_points_2024-2026.csv`: actual JISDOR points (BI 30 Nov-11 Dec 2026 [A]; end-2024 and end-2025 via Kontan [S]; 12 Oct 2026 via Bisnis [S]).

Neither OECD series is JISDOR. Both CSVs include a `log_change_12m` column. Derived SDs of the overlapping 12m log changes: 0.0430 (month-end, 2016-12..2023-12) and 0.0402 (monthly average, 2016-12..2026-10). Month-end JISDOR for Jan-2024 to Oct-2026 was not found.

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| USD/IDR JISDOR month-end | 18392 | IDR per USD | 2026-11-30 | Bank Indonesia | 2026-11-30 | https://www.bi.go.id/id/statistik/informasi-kurs/jisdor/Default.aspx | A |  |
| USD/IDR JISDOR latest | 18423 | IDR per USD | 2026-12-11 | Bank Indonesia | 2026-12-11 | https://www.bi.go.id/id/statistik/informasi-kurs/jisdor/Default.aspx | A |  |
| USD/IDR JISDOR end-2025 | 16782 | IDR per USD | 2025-12-30 | Kontan Pusat Data | 2025-12-30 | https://pusatdata.kontan.co.id/news/rupiah-akhir-2025-menguat-010-di-perdagangan-terakhir-pelemahan-tahunan-396 | S | -3.87% y/y vs end-2024 JISDOR 16,157 |
| USD/IDR JISDOR end-2024 | 16157 | IDR per USD | 2024-12 year-end | Kontan Pusat Data | 2025-12-30 | https://pusatdata.kontan.co.id/news/rupiah-akhir-2025-menguat-010-di-perdagangan-terakhir-pelemahan-tahunan-396 | S |  |
| USD/IDR spot end-of-period series (OECD) | 97 obs 2015-12..2023-12 | IDR per USD | 2015-12 to 2023-12 | OECD via FRED CCUSSP02IDM650N | 2024-01-12 | https://fred.stlouisfed.org/data/CCUSSP02IDM650N.txt | A | See usdidr_monthend_oecd_fred_CCUSSP02IDM650N_2015-12_2023-12.csv; series not updated after 2023-12 |
| USD/IDR monthly average series (OECD) | 131 obs 2015-12..2026-10 | IDR per USD | 2015-12 to 2026-10 | OECD via FRED CCUSMA02IDM618N | 2026-11-16 | https://fred.stlouisfed.org/data/CCUSMA02IDM618N | A | See usdidr_monthly_average_oecd_fred_CCUSMA02IDM618N_2015-12_2026-10.csv |
| SD of 12m log change, month-end OECD series (derived) | 0.0430 | log units | 2016-12 to 2023-12 (n=85) | Derived from CCUSSP02IDM650N | 2026-12-12 |  | A | Overlapping 12m windows; derived by this audit |
| SD of 12m log change, monthly-average OECD series (derived) | 0.0402 | log units | 2016-12 to 2026-10 (n=119) | Derived from CCUSMA02IDM618N | 2026-12-12 |  | A | Overlapping windows; averaging smooths volatility; derived by this audit |
| JISDOR month-ends Jan-2024..Oct-2026 | not found |  |  | bi.go.id (table shows only latest ~10 days; download/date filter not accessible); FRED |  |  |  | BI host blocked from shell; FRED OECD EOP series stops 2023-12 |

## 5. ICE US Dollar Index (DXY)

ICE's own pages show no values in fetch, and FRED carries no ICE DXY. The latest level is [S] (Trading Economics). End-2025 is 98.32, as printed in a Bank Indonesia infographic (official, but citing a third-party index, so [S]). Trading Economics said "98.2" on 31 Dec 2025. **Month-end history 2016-2026: not found.**

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| ICE US Dollar Index (DXY) latest | 105.4968 | index | 2026-12-11 | Trading Economics | 2026-12-12 | https://tradingeconomics.com/united-states/currency | S | 1y change +7.21%; FXStreet 2026-12-10: tested 21-month high 105.54 |
| DXY end-2025 | 98.32 | index | 2025-12-31 | Bank Indonesia infographic (Perkembangan Indikator Stabilitas Nilai Rupiah, 2 Jan 2026) | 2026-01-02 | https://www.bi.go.id/id/edukasi/Documents/Infografis-Perkembangan-Indikator-Stabilitas-Nilai-Rupiah-2-Januari-2026.pdf | S | Official BI publication citing DXY; TE 2025-12-31 article: 'held steady 98.2', 2025 change -9.4% |
| DXY 2026 YTD change (derived) | +7.3 | % | 2025-12-31 to 2026-12-11 | Derived: TE 105.4968 / BI 98.32 | 2026-12-12 |  | S | Derived by this audit; mixed sources |
| DXY month-end history 2016-2026 / ICE primary close | not found |  |  | ice.com product/data pages (no values in fetch); FRED has no ICE DXY |  | https://www.ice.com/products/194/US-Dollar-Index-Futures |  |  |

## 6. MSCI ACWI factsheet (30 Nov 2026)

Read directly from MSCI's factsheet PDF [A]. One caution: P/E forward 14.80 against trailing 19.52 is an unusually wide gap. Re-check it visually against the PDF before you publish.

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| MSCI ACWI dividend yield | 1.66 | % | 2026-11-30 | MSCI ACWI Index (USD) factsheet | 2026-11-30 | https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf | A |  |
| MSCI ACWI P/E | 19.52 | x | 2026-11-30 | MSCI ACWI Index (USD) factsheet | 2026-11-30 | https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf | A |  |
| MSCI ACWI P/E forward | 14.80 | x | 2026-11-30 | MSCI ACWI Index (USD) factsheet | 2026-11-30 | https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf | A | As extracted; check visually (gap to trailing P/E is unusually wide) |
| MSCI ACWI P/BV | 3.56 | x | 2026-11-30 | MSCI ACWI Index (USD) factsheet | 2026-11-30 | https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf | A |  |
| MSCI ACWI net return 1M / 3M / 1Y / YTD | -3.08 / -5.73 / 8.88 / 7.76 | % USD | 2026-11-30 | MSCI ACWI Index (USD) factsheet | 2026-11-30 | https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf | A |  |
| MSCI ACWI annualised net return 3Y / 5Y / 10Y / since 29-Dec-2000 | 17.52 / 9.95 / 11.95 / 7.16 | % p.a. USD | 2026-11-30 | MSCI ACWI Index (USD) factsheet | 2026-11-30 | https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf | A |  |
| MSCI ACWI annualised std dev 3Y / 5Y / 10Y | 11.32 / 14.88 / 14.78 | % | 2026-11-30 | MSCI ACWI Index (USD) factsheet | 2026-11-30 | https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf | A | Sharpe 3Y 1.10, 5Y 0.46, 10Y 0.67, since 2000 0.39; max drawdown 58.38% (2007-10-31 to 2009-03-09) |
| MSCI ACWI calendar 2025 net return | 22.34 | % USD | 2025 | MSCI ACWI Index (USD) factsheet | 2026-11-30 | https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf | A | 2024 17.49; 2023 22.20; 2022 -18.36 |

## 7. S&P 500 Equal Weight vs S&P 500, 2026 YTD

Primary figures come from an S&P DJI-authored monthly update (Chinese version, 3 Dec 2026). It does not say whether these are price or total returns. The English S&P DJI index page and the US sector dashboard did not return data. The First Trust figures to 10 Nov 2026 are a cross-check [S].

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| S&P 500 Equal Weight YTD 2026 | 13.44 | % | 2026-11-30 | S&P Dow Jones Indices (Marco Zhang, monthly US update, Chinese) | 2026-12-03 | https://www.spglobal.com/spdji/zh/documents/blog/indexology-marco-zhang-monthly-us-update-2026-12-zh.pdf | A | Price vs total return not stated; Nov-2026 -0.39% |
| S&P 500 YTD 2026 | 7.29 | % | 2026-11-30 | S&P Dow Jones Indices (Marco Zhang, monthly US update, Chinese) | 2026-12-03 | https://www.spglobal.com/spdji/zh/documents/blog/indexology-marco-zhang-monthly-us-update-2026-12-zh.pdf | A | Price vs total return not stated; Nov-2026 -3.10% |
| EW minus cap-weight, November 2026 (TR) | +3 | pp | 2026-11 | S&P DJI Equal Weight Dashboard | 2026-11-30 | https://www.spglobal.com/spdji/en/documents/performance-reports/dashboard-us-equal-weight-sector-2026-11.pdf | A | Trailing-12m TR differential 7pp |
| S&P 500 EW / S&P 500 YTD price return | 16.9 / 10.9 | % | 2026-11-10 | First Trust 'Worth the Weight' | 2026-11-12 | https://www.ftportfolios.com/Blogs/MarketBlog/2026/11/12/worth-the-weight | S | Cross-check |

## 8. End-2027 FX forecasts

Institution pages read directly [C]: MUFG (1 Dec 2026) and OCBC (7 Dec 2026), both with the full Asia set, and Scotiabank (5 Nov 2026), JPY and EUR only. Mizuho's latest readable outlook (31 Jul 2026) stops at Q3-2027. Via press [S]: Deutsche Bank and J.P. Morgan. ABN AMRO's FX Outlook 2027 (11 Nov 2026) gives directional views only, with no levels. Rabobank gives only a 3m USD/JPY of 156. The Reuters poll (1 Dec 2026) is available only for EUR/USD, via Kitco [S]. **The Bloomberg FX poll and Reuters medians for the other pairs were not found.**

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| MUFG end-2027 (Q4-27) USD/JPY | 152.00 | JPY per USD | Q4-2027 | MUFG Research forecasts | 2026-12-01 | https://www.mufgresearch.com/forecasts/ | C |  |
| MUFG end-2027 (Q4-27) EUR/USD | 1.1500 | USD per EUR | Q4-2027 | MUFG Research forecasts | 2026-12-01 | https://www.mufgresearch.com/forecasts/ | C |  |
| MUFG end-2027 (Q4-27) USD/CNY | 6.5000 | CNY per USD | Q4-2027 | MUFG Research forecasts | 2026-12-01 | https://www.mufgresearch.com/forecasts/ | C |  |
| MUFG end-2027 (Q4-27) USD/KRW | 1280.0 | KRW per USD | Q4-2027 | MUFG Research forecasts | 2026-12-01 | https://www.mufgresearch.com/forecasts/ | C |  |
| MUFG end-2027 (Q4-27) USD/TWD | 31.800 | TWD per USD | Q4-2027 | MUFG Research forecasts | 2026-12-01 | https://www.mufgresearch.com/forecasts/ | C |  |
| MUFG end-2027 (Q4-27) USD/INR | 94.500 | INR per USD | Q4-2027 | MUFG Research forecasts | 2026-12-01 | https://www.mufgresearch.com/forecasts/ | C | Also USD/IDR 18,600 |
| OCBC Dec-27 USD/JPY | 150 | JPY per USD | Dec-2027 | OCBC FX Weekly 7 Dec 2026 | 2026-12-07 | https://www.ocbc.com/iwov-resources/sg/ocbc/gbc/pdf/FX Outlook/FX Ideas/FX Weekly 120726.pdf | C | Spot ref 159.12 (20 Nov) |
| OCBC Dec-27 EUR/USD | 1.13 | USD per EUR | Dec-2027 | OCBC FX Weekly 7 Dec 2026 | 2026-12-07 | https://www.ocbc.com/iwov-resources/sg/ocbc/gbc/pdf/FX Outlook/FX Ideas/FX Weekly 120726.pdf | C | Spot ref 1.0988 |
| OCBC Dec-27 USD/CNY | 6.4600 | CNY per USD | Dec-2027 | OCBC FX Weekly 7 Dec 2026 | 2026-12-07 | https://www.ocbc.com/iwov-resources/sg/ocbc/gbc/pdf/FX Outlook/FX Ideas/FX Weekly 120726.pdf | C | Spot ref 6.6693 |
| OCBC Dec-27 USD/KRW | 1260 | KRW per USD | Dec-2027 | OCBC FX Weekly 7 Dec 2026 | 2026-12-07 | https://www.ocbc.com/iwov-resources/sg/ocbc/gbc/pdf/FX Outlook/FX Ideas/FX Weekly 120726.pdf | C | Spot ref 1336.65 |
| OCBC Dec-27 USD/TWD | 32.00 | TWD per USD | Dec-2027 | OCBC FX Weekly 7 Dec 2026 | 2026-12-07 | https://www.ocbc.com/iwov-resources/sg/ocbc/gbc/pdf/FX Outlook/FX Ideas/FX Weekly 120726.pdf | C | Spot ref 32.98 |
| OCBC Dec-27 USD/INR | 92.10 | INR per USD | Dec-2027 | OCBC FX Weekly 7 Dec 2026 | 2026-12-07 | https://www.ocbc.com/iwov-resources/sg/ocbc/gbc/pdf/FX Outlook/FX Ideas/FX Weekly 120726.pdf | C | Spot ref 92.97; USD/IDR Dec-27 18,200 |
| Scotiabank Q4-27 USD/JPY | 148 | JPY per USD | Q4-2027 | Scotiabank Economics FX Outlook | 2026-11-05 | https://www.scotiabank.com/content/dam/scotiabank/sub-brands/scotiabank-economics/english/documents/foreign-exchange-outlook/fxoutlookNovember2026.pdf | C | PDF header garbled; value confirmed by matching 2027f annual column (148) |
| Scotiabank Q4-27 EUR/USD | 1.20 | USD per EUR | Q4-2027 | Scotiabank Economics FX Outlook | 2026-11-05 | https://www.scotiabank.com/content/dam/scotiabank/sub-brands/scotiabank-economics/english/documents/foreign-exchange-outlook/fxoutlookNovember2026.pdf | C | Same caveat; 2027f annual column 1.20; no Asia EM pairs |
| Deutsche Bank end-2027 USD/JPY | 145 | JPY per USD | end-2027 | Deutsche Bank 2027 World Outlook via investingLive | 2026-11-25 | https://investinglive.com/forex/yen-and-euro-both-seen-gaining-on-the-dollar-by-end-2027-but-on-different-paths/ | S |  |
| Deutsche Bank end-2027 EUR/USD | 1.15 | USD per EUR | end-2027 | Deutsche Bank 2027 World Outlook via investingLive | 2026-11-25 | https://investinglive.com/forex/yen-and-euro-both-seen-gaining-on-the-dollar-by-end-2027-but-on-different-paths/ | S |  |
| J.P. Morgan EUR/USD 'over the coming year' | 1.05 | USD per EUR | ~late 2027 (horizon not exact) | J.P. Morgan via Pound Sterling Live | 2026-11-26 | https://www.poundsterlinglive.com/eurusd/23940-euro-to-dollar-forecast-2027-jp-morgan-yield-supremacy | S | Previous call 1.10 for Sep-2027 (21 Nov note) |
| Mizuho Q3-2027 (Jul-Sep) USD/JPY / EUR/USD | 165 / 1.18 |  | end Q3-2027 | Mizuho Bank Medium-Term FX Outlook | 2026-07-31 | https://library.mizuhogroup.com/asset/bffc37e2-a727-41cb-9fda-3a4e37777ca6/FX-Medium-Term-Outlook-Aug-2026.pdf | C | No end-2027 horizon; dated (July 2026) |
| Reuters poll median EUR/USD 12-month | 1.14 | USD per EUR | ~Dec-2027 (12m from poll) | Reuters poll via Kitco | 2026-12-01 | https://www.kitco.com/news/off-the-wire/2026-12-01/resurgent-us-dollar-pushes-fx-forecasters-weakness-calls-further-2027 | S | Poll 27 Nov-1 Dec 2026; 3m 1.10, 6m 1.11; spot ~1.09; other pairs not in article |
| Bloomberg FX poll median end-2027 | not found |  |  |  |  |  |  |  |

## 9. Bitcoin (context only)

Context only. No exchange or index-provider (XBX/BRR) print could be read. The CoinDesk price page is the closest [S]. The 2026 change is about -45% to -46%. The 1 Dec 2026 EconoTimes figure of -32% YTD predates the early-December drop.

| item | value | unit | observation date | source | publication date | URL | label | note |
|---|---|---|---|---|---|---|---|---|
| Bitcoin price | 47522.66 | USD | 2026-12-12 03:29 EST | CoinDesk price page | 2026-12-12 | https://www.coindesk.com/price/bitcoin | S | Not the XBX index print; Fortune 2026-12-10 08:00 ET: 48,234.81 |
| Bitcoin end-2025 | ~87000-88000 | USD | 2025-12-31 | Bitcoin Magazine | 2025-12-31 | https://bitcoinmagazine.com/featured/bitcoin-limps-into-new-year-at-87000 | S | Approximate (no exact close given) |
| Bitcoin 2026 YTD change | -45.8 | % | 2026-12-04 (at 47,458) | Coinpaper (CoinCodex data) | 2026-12-04 | https://coinpaper.com/39915/bitcoin-crashes-below-45-000-as-nearly-half-of-its-2026-value-disappears | S | Derived check: 47,522.66 vs 87-88k = -45.4% to -46.0%; EconoTimes 2026-12-01 cites -32% YTD at 61,127 (Coinglass) |

## Files

- research_gaps_2026-12-12.md (this file)
- research_gaps_2026-12-12.csv
- usdidr_monthend_oecd_fred_CCUSSP02IDM650N_2015-12_2023-12.csv
- usdidr_monthly_average_oecd_fred_CCUSMA02IDM618N_2015-12_2026-10.csv
- usdidr_jisdor_points_2024-2026.csv
