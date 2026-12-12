# RPT-030 Outlook 2027: preparation notes

Working notes for the Outlook 2027 report. Not reader copy.

## 1. Scorecard of the IHSG weekly calls

Script: `scripts/outlook-2027-scorecard.mjs`. Every close is read from the edition's own `observations.closes`. Each stance is quoted from that edition.

Grading rule: a cautious or defensive call is a hit if IHSG fell over the next week. A positive call is a hit if IHSG rose. A neutral call has no direction to grade, so it is judged only by the triggers that edition set. No other thresholds are used.

| Week ending | Stance | Close | Next week | Grade |
| --- | --- | --- | --- | --- |
| 25 Sep | Cautious | 6,241.892 | −3.28% | Hit |
| 2 Oct | Defensive | 6,036.888 | +0.94% | Miss |
| 9 Oct | Cautiously constructive | 6,093.759 | −14.91% | Miss |
| 16 Oct | Defensive, 4 to 12 weeks | 5,185.105 | +4.90% | Miss |
| 23 Oct | Defensive | 5,439.258 | −7.03% | Hit |
| 30 Oct | Would not buy | 5,057.050 | −0.13% | Hit |
| 6 Nov | Defensive | 5,050.429 | +5.82% | Miss |
| 13 Nov | Cautious | 5,344.406 | −3.71% | Hit |
| 20 Nov | Would not buy the index | 5,146.326 | +3.73% | Miss |
| 27 Nov | Neutral | 5,338.457 | +1.35% | Triggers only. Neither trigger fired (checked in the 4 Dec edition) |
| 4 Dec | Neutral | 5,410.689 | n/a | Pending the 11 Dec edition |

Week by week, 4 of 9 directional calls were right. That is no better than a coin.

Over the whole run the cautious stance was right. IHSG fell 13.32% from the first edition's close (6,241.892) to 4 December (5,410.689).

The one positive call was the worst. On 9 October we were "cautiously constructive on breadth", and IHSG then fell 14.91% in a week.

### The 16 October planning range

Planning case 4,437 to 5,185 over four to twelve weeks, with a relief case from 5,488. Daily closes from 19 October to 4 December (35 sessions):

- The lowest close was 4,904.287 on 3 November. The bottom of the range was never reached.
- 23 of 35 closes were above the top of the range, 5,185.
- No close reached the relief line of 5,488. The highest was 5,476.179 on 1 December.

So the range was too low. The market recovered more than the planning case allowed for, but never reached the relief case.

### What we got wrong (for the report, stated plainly)

The owner wants the mistakes admitted as they are, with no section promising fixes.

- Eight of nine directional calls were cautious, six of them in a row (16 October to 20 November; corrected on 8 December from "eight weeks running", since the 9 October call was positive), while the market alternated up and down, so we missed every rebound: +4.90% after the 16 October crash, +5.82% in the week to 13 November and +3.73% in the week to 27 November.
- Our only positive call, on 9 October, came the week before IHSG fell 14.91%.
- Our 16 October range of 4,437 to 5,185 was too low. The market spent 23 of 35 sessions above it.
- We moved to neutral only on 27 November.

### Earlier claim corrected

In chat on 7 December I said gradable calls only began on 30 October. That was wrong. Every edition from 25 September states a stance.

### Still to do for the scorecard

- Theme and macro reports (US Treasury Repricing, Dovish or Hawkish, The Memory War, nickel, coal): check whether each thesis held.
- Initiations (ADRO, INET, NVDA, TSMC): rating and target against a current price from a permitted source.
- Grade the 4 December neutral call once the 11 December edition exists.

## 2. Public data downloaded and frozen on 7 December 2026

The owner said to go ahead with the background work. Raw files sit outside the repo in the session scratchpad. `scripts/outlook-2027-freeze-data.py` turns them into `outlook-2027/data/series-2026-12-07.json`: 117 series (FRED 31, Shiller 6, NY Fed 6, Damodaran 3, World Bank 9, EIA 2, Census 3, French 12, IMF 37, BI 8), each with its source, URL and unit. A rerun rebuilds it from the raw files. Single figures read by hand from reports are in `outlook-2027/data/facts-2026-12-07.json` (56 facts, section 2.2).

| File | Source | Size |
| --- | --- | --- |
| 28 FRED series as CSV | fred.stlouisfed.org | about 2.8 MB in all |
| `ie_data.xls` | Robert Shiller, shillerdata.com | 1.67 MB |
| `ACMTermPremium.xls` | NY Fed | 10.2 MB |
| `allmonth.xls` (recession probability) | NY Fed | 139 KB |
| `gscpi_data.xlsx` | NY Fed | 279 KB |
| `ERPbymonth.xlsx` | Aswath Damodaran, NYU Stern | 48 KB |
| `histimpl.xls` | Aswath Damodaran | 113 KB, not used: its header says updated January 2024 |
| `CMO-Historical-Data-Monthly.xlsx` | World Bank Pink Sheet, updated 2 December 2026 | 589 KB |
| `STEO_m.xlsx` | EIA, November 2026 STEO, modelled 5 November 2026 | 1.1 MB |
| `12_Industry_Portfolios_CSV.zip` | Kenneth French Data Library, CRSP to September 2026 | 139 KB |

Checks run:

- Shiller's November 2026 price, 7,390.204, equals the mean of FRED's daily S&P 500 closes for November, 7,390.20.
- World Bank Brent for November 2026, $95.3, is close to the mean of FRED's daily Brent, $95.66. September and October differ by about $2.6 and $1.1 ($116.8 against $114.16, $125.0 against $123.93). The two use different price assessments, so the report must name which one it uses.
- FRED's 10-year stops at 3 December (5.08%). The Treasury's 4 December reading, 5.01%, is in the weekly's world file.

Limits to state in the report:

- FRED carries only about 10 years of the S&P 500 and the Dow, so long histories come from Shiller.
- FRED's ICE high-yield and corporate spreads start in December 2023 (three years, a licence limit).
- The December 2026 value of every daily series is a partial month. The JSON records the last daily date.
- NY Fed recession probabilities after October 2026 are the model's forward readings, 12 months ahead of each spread.
- EIA values from November 2026 on are forecasts.
- French industries follow Fama and French definitions, not GICS.

Readings worth noting (copied, not yet analysed): CAPE 38.33 for December 2026 (partial month). Damodaran's trailing ERP 3.97% at the start of December. ACM 10-year term premium 0.63% in November. NY Fed recession probability for October 2027 12.4%. GSCPI 1.08 in November. EIA's November STEO puts Brent at $75 in December 2027.

### IMF World Economic Outlook, October 2026

The IMF website refuses command-line requests, and the DataMapper page does not make clear which year it lists. The IMF's own public SDMX API (api.imf.org, dataflow IMF.RES:WEO version 9.0.0) answered normally. Saved as `weo_sdmx.csv` (164 KB): real GDP growth, inflation, government balance, government debt and the current account for the US, Indonesia, China, Japan, Korea, India, Taiwan and the world, 1980 to 2031. Country update dates run from 11 to 30 September 2026.

Check: the DataMapper page set to 2027 shows growth of 2.3 for the US, 5.1 for Indonesia, 4 for China, 0.7 for Japan and 2.8 for Korea. The API gives 2.29, 5.10, 4.01, 0.67 and 2.83 for 2027. They match.

### BI SEKI, Census and FRED genAI (added 7 December)

| File | Source | Used for |
| --- | --- | --- |
| SEKI tables 3_3, 5_1, 5_9, 5_40, 8_1, 9_8 (xls). The file TABEL5_40.xls is headed Table V.41 (middle rates), so the source label now says V.41 | Bank Indonesia, Statistik Ekonomi dan Keuangan Indonesia | IHSG monthly (2010 on), current account (quarterly), reserves, USD/IDR, CPI, BI and Fed policy rates |
| `privsatime` | US Census Bureau, construction spending | Data center, office and manufacturing construction (SAAR) |
| RPSGENAIUSAGESHARE ALL, WORK, NONWORK | FRED (St. Louis Fed Real-Time Population Survey) | Generative AI adoption in the US |

SEKI years sit inside merged header blocks, so the script counts Januaries (or Q1s) from the smallest year label and checks the count against the largest label. One sheet failed that check and was skipped: TABEL3_3 sheet "Th 2004-2009" (counted 2017, label 2018). The pre-2010 IHSG row also printed zeros, so `bi.ihsg` starts in 2010.

Readings: BI reserves $146,764.59m (October 2026). BI rate 5.75% (October 2026). USD/IDR 18,128 (October 2026). Current account −$2,021.75m (2026 Q3). CPI index 112.51 (November 2026, base year changes noted in the JSON). Census data center construction $105,186m SAAR in October 2026 against $58,121m in March 2026. GenAI adoption 60.8% overall and 40.5% at work (July 2026).

### 2.2 Report facts (`facts-2026-12-07.json`)

| Source | Published | What was taken |
| --- | --- | --- |
| IEA, Energy and AI, executive summary | 2025 (the page's own citation reads IEA (2025)) | Data centre electricity 2024, shares by region, growth since 2017, 2030 and 2035 cases, investment, projects at risk, emissions |
| WSTS Autumn 2026 forecast | 1 December 2026 | Market, Memory, Logic and regions for 2025, 2026 and 2027 |
| WSTS Q2 2026 release | before 1 December | First-half 2026 actuals only. Its full-year calculation ($1,655bn for 2026, about $2.1tn for 2027) is superseded by the Autumn forecast and must not be used |
| IFR World Robotics 2026, industrial | 24 September 2026 | Operational stock, installations, China, Japan, Korea, India |
| IFR World Robotics 2026, service | 30 September 2026 | Professional service robots, logistics, medical, consumer, humanoids |
| FBI IC3 2025 Annual Report | Not printed. PDF file created 16 April 2026 | Complaints, losses, cyber-enabled fraud, age 60 and over (pages 6, 9, 44) |
| Kemenkeu SP-172/KLI/2026 | 29 September 2026 | APBN 2027 revenue, spending, financing, deficit, education, social protection, food security, transfers |

Checks run:

- Every fact carries `check`, the text exactly as its source prints it. `scripts/outlook-2027-verify-facts.py` extracts each saved source and confirms all 56 are present. A planted wrong value (416 TWh for 415) made it fail, so the check does catch errors.
- A separate script pass confirmed each typed `value` matches the number inside its `check` text (56 of 56).
- Only Kemenkeu SP-172 was read for the APBN. The Media Keuangan, anggaran.kemenkeu.go.id and DPR pages that search results pointed to were not opened (they render with JavaScript and refused plain requests), so they are not cited. The DPR page was about the draft budget, not the final law.
- APBN 2027 figures from search summaries matched SP-172 exactly: revenue Rp3,435.1tn, spending Rp4,106.3tn, financing Rp671.2tn, deficit 2.40% of GDP.
- The WSTS page carried a newer release than the one first read. The Autumn 2026 table replaced the Q2 calculation.

The APBN 2027 macro assumptions are now verified, see 2.3.

### 2.3 Facts added on 7 and 8 December (63, now 119 in all)

| Source | Published | What was taken |
| --- | --- | --- |
| Media Keuangan (Kemenkeu), APBN 2027 Disahkan | 1 October 2026 | Macro assumptions: growth 6%, inflation 2.5%, 10-year SBN 6.9%, Rp17,500 per USD, ICP $75, oil lifting 612,500 bpd, gas lifting 954,000 boepd. Poverty and unemployment target ranges |
| BPS Berita Resmi Statistik, GDP Q3, Q2, Q1 2026 and full year 2025 | 5 Nov, 5 Aug, 5 May, 5 Feb 2026 | Q3 2026 +5.47% y/y (+1.59% q/q, 5.45% for Q1 to Q3), Q2 +5.29%, Q1 +5.61%, 2025 +5.11%, Q4 2025 +5.39%, nominal and real levels, 2025 GDP per capita $5,083.4 |
| SIA monthly sales, October and Q3 2026 | 4 Dec, 3 Nov 2026 | October $182.7bn (+149.9% y/y, +5.9% m/m, China −1.3% m/m), September $172.6bn, Q3 $517.7bn. Three-month moving averages |
| INSG October 2026 meetings | 13 October 2026 | Primary nickel production 3.868Mt (2026) and 4.071Mt (2027), usage 3.849Mt and 4.002Mt, surpluses of 299kt (2025), 19kt (2026) and 70kt (2027) |
| WGC Gold Demand Trends Q3 2026 | November 2026 | Demand 1,369t, central banks 321t (675t year to date), ETFs +211t, jewellery 313t, mine output 1,071t, LBMA average $4,262/oz |
| ICSG Copper Market Forecast 2026/2027 (Internet Archive copy of 15 October, because icsg.org refused connections) | 14 October 2026 | Mine growth 1.3% (2026) and 3.1% (2027), refined output 0.4% and 3.4%, usage 1.5% and 2.5%, China 59% of usage, refined surplus 104,000t (2026) and 368,000t (2027) |
| BSSN news releases (SUSEC 2026, Indonesia 4.0 Conference) | 13 and 14 October 2026 | About 5.2bn traffic anomalies from January to mid-November 2025, 182 a second, 94% malware, monitoring reaches under 10% of traffic. A 5.5bn "landscape 2026" figure whose year the release does not state |
| OJK RDK releases for October 2026 and December 2025 | 5 Nov 2026, 9 Jan 2026 | IASC 737,686 reports and Rp967.5bn blocked to 28 October 2026 (above the Rp950.98bn given for 30 November, unexplained). Reported losses Rp9tn to 23 December 2025 |
| OJK siaran pers on anti-scam cooperation | 3 December 2026 | IASC to 30 November 2026: 780,706 reports, 792,397 accounts blocked, Rp950.98bn frozen, Rp210.89bn returned. GASA survey estimates quoted by OJK (more than Rp100tn in Indonesia, $358bn a year worldwide), labelled as survey estimates |

Checks run: the verify script now covers all 119 facts and found every one in its saved source. A planted wrong value (322t for 321t central bank buying) made it fail. A second pass confirmed each typed value appears in its `check` text. The verify script now decodes all HTML entities.

Not obtained from a primary source, so not in the facts file:
- The Lanskap Keamanan Siber Indonesia report itself. bssn.go.id moved its uploads, the old PDF links return 404 and the Internet Archive copies are blocked (403). BSSN figures come from two BSSN news releases instead, found through the site's sitemap.
- A 2026 total of losses reported to the IASC. OJK's 2026 releases stopped printing it. The latest primary figure is Rp9tn to 23 December 2025. News reports of Rp9.1tn and Rp9.3tn were not traced to an OJK document.
- LME stocks and prices. Not attempted. LME history sits behind a login. The World Bank Pink Sheet in the series file covers metal prices.
- APBN 2027: read from Kemenkeu's own magazine, not the law text or the Nota Keuangan.

## 3. Data still to collect

| Data | Source | Use |
| --- | --- | --- |
| IHSG, LQ45, IDX30 and IDX-IC history | IDX index fact sheets, October 2026 | Collected 8 December, see section 8 |
| APBN 2027 macro assumptions | Budget law or Nota Keuangan 2027 (Kemenkeu) | Indonesia section |
| Indonesia GDP | BPS, or SEKI tables 7_x | Indonesia section |
| JISDOR daily | bi.go.id in the built-in browser | Rupiah section, if the SEKI monthly series is not enough |
| SIA monthly semiconductor sales | semiconductors.org (the news URL returned 404) | AI section, monthly pulse |
| Indonesian cyber figures | BSSN, OJK | Frontier section |
| Commodity balances | LME, World Gold Council, INSG (nickel), ICSG (copper) | Commodities section |
| FOMC decision and December SEP | Federal Reserve, after 9 December | US rates section |

## 4. Models built on 8 December, with out-of-sample tests

Every model reads only frozen files, so a rerun gives the same numbers (checked: all five model outputs came back byte for byte identical on a second run). Scripts are in `scripts/`, outputs in `outlook-2027/data/models/`. Shared helpers in `scripts/outlook2027_lib.py`. Run with the venv at `C:\Users\user\.venvs\longhand-outlook`.

New frozen inputs, built by `scripts/outlook-2027-freeze-data.py` from the raw folder:

- `outlook-2027/data/daily-2026-12-07.json`: daily FRED closes for the S&P 500, Nasdaq Composite, Nasdaq 100, Dow, the 10-year yield, the broad dollar, Brent and WTI.
- `outlook-2027/data/steo-vintages-2026-12-07.json`: 60 EIA STEO releases (January, April, July, October, 2011 to 2025) as printed at the time, Brent and WTI, from `https://www.eia.gov/outlooks/steo/archives/` (for example `oct25_base.xlsx`). Brent first appears in July 2012, so Brent has 54 releases and WTI 60.
- The monthly series file changed only in the `bi.usdidr` source label (V.40 to V.41). Its rows are unchanged.

Checks on inputs: BI's rupiah value for September 2026 (17,998) equals JISDOR on 29 September, and October (18,128) equals JISDOR on 29 October, from the weekly editions. So the BI series is a month-end rate, one working day before the last JISDOR fixing. The monthly average of FRED's daily Brent equals the EIA STEO history exactly for September and October 2026 (114.16, 123.93). WTI differs slightly for October (102.07 against 102.93).

### 4.1 CAPE regression (`outlook-2027-cape-regression.py`)

Campbell and Shiller regression of the annualised real total return on log CAPE, Newey-West errors, recursive out-of-sample test from 1950 against the historical mean (Goyal and Welch, Campbell and Thompson).

| Horizon | In-sample slope (HAC t) | In-sample R² | Out-of-sample R² | 1950-79 | 1980-99 | 2000-26 |
| --- | --- | --- | --- | --- | --- | --- |
| 10 years | −0.066 (−4.85) | 0.257 | 0.125 | 0.379 | 0.094 | −0.702 |
| 1 year | −0.090 (−2.64) | 0.038 | −0.070 | 0.024 | −0.335 | 0.008 |

Current: CAPE 38.33 (December 2026, partial month), above 97.8% of months since 1881. The 10-year fit gives 0.77% a year real, with a residual band of −5.47% to 6.71%. What to say: CAPE has worked over ten years on the full history, but its out-of-sample record since 2000 is worse than the historical mean, and it says nothing useful about one year.

### 4.2 S&P 500 bootstrap (`outlook-2027-sp-bootstrap.py`)

Stationary bootstrap (Politis and Romano), mean block 5.36 months (Politis and White rule), 76 annual out-of-sample origins from December 1950 to December 2025, scored with CRPS.

| Version | Mean CRPS | 10-90 coverage | Skill against unconditional (t) |
| --- | --- | --- | --- |
| Unconditional | 0.0906 | 0.83 | |
| Same CAPE quintile | 0.0923 | 0.79 | −1.8% (0.80) |
| CAPE quintile and 10-year above median (3.84%) | 0.0950 | 0.68 | −4.8% (1.28) |

Conditioning on valuation made the forecasts worse, not better. Use the unconditional distribution. Next 12 months, price return: p5 −21.9%, p10 −15.5%, p50 +6.4%, p90 +27.5%, p95 +34.2%. Probability of a loss 34.3%, of a fall of more than 20% 6.1%. These are Shiller monthly averages, so average to average.

### 4.3 Recession probit (`outlook-2027-recession-probit.py`)

Estrella and Mishkin probit on the NY Fed 10-year minus 3-month spread, 12 months ahead. Fit 1959 to November 2025: intercept −0.774, slope −0.552, pseudo R² 0.205. Against the NY Fed's published probabilities: mean gap 3.6 points, correlation 0.997, so the replication holds.

Out of sample from January 1985 (491 months): Brier 0.0725 against 0.0748 for the base rate, skill 3.1%. Highest probability in the year before each recession: 31% (1990), 22% (2001), 40% (2008), 26% (2020). None crossed 50%. It gave 17 false-alarm months above 50%, January 2023 to August 2024. Current: spread 0.98 in October 2026 gives 9.4% for October 2027. The NY Fed publishes 12.4%. What to say: the curve has only marginal skill, missed every recession's 50% line, and gave its loudest signal in 2023 with no recession.

### 4.4 GARCH ranges (`outlook-2027-garch-ranges.py`)

GARCH(1,1), Student t, zero mean. Out of sample against the rolling past-year variance (QLIKE, Diebold-Mariano with Newey-West errors; negative favours GARCH).

| Series | 1 day | 21 days | 252 days |
| --- | --- | --- | --- |
| S&P 500 (2021-26) | −2.64 | −1.64 | +1.12 (GARCH forecast vol 29.9%, realised 16.7%) |
| Nasdaq Composite (1976-2026) | −3.07 | −3.26 | −0.19 |
| Nasdaq 100 (1990-2026) | −3.20 | −2.54 | −0.20 |
| Dow (2021-26) | −2.14 | −1.06 | +1.01 |
| IHSG, monthly (one step, and 12 months) | −0.25 | | −1.01 |
| Rupiah, monthly | −1.26 | | −1.13 |

The 1-day test uses the second half of the last ten years (from late 2021) for every US series. The 21 and 252-day tests use the history in brackets. The monthly series use one month and 12 months.

GARCH helps for days and a month, ties or loses at a year because persistence near 1 (0.996 for the S&P 500) carries today's volatility too far. Decision: GARCH for the one-month read only. The 12-month ranges use the past-year variance (normal, zero mean, so the median is today's level and carries no view):

| Series | Last | p10 | p50 | p90 | Vol | P(fall over 20%) |
| --- | --- | --- | --- | --- | --- | --- |
| S&P 500 (3 Dec) | 7,405.98 | 6,111 | 7,406 | 8,976 | 15.0% | 6.8% |
| Nasdaq Composite (4 Dec) | 24,186.78 | 18,361 | 24,187 | 31,861 | 21.5% | 15.0% |
| Nasdaq 100 (4 Dec) | 26,895.39 | 19,896 | 26,895 | 36,357 | 23.5% | 17.1% |
| Dow (4 Dec) | 50,760.79 | 42,389 | 50,761 | 60,786 | 14.1% | 5.6% |
| IHSG (end November) | 5,394.30 | 4,047 | 5,394 | 7,191 | 22.4% | 16.0% |
| Rupiah (end October) | 18,128 | 16,703 | 18,128 | 19,675 | 6.4% | 0.0% |

### 4.5 Wall Street to Jakarta VAR (`outlook-2027-var-transmission.py`)

Monthly VAR, February 2010 to October 2026 (201 months): US 10-year change, Nasdaq Composite return, broad dollar, rupiah, IHSG. BIC picked one lag. Stable. Cholesky order with the US block first. Nasdaq Composite stands in for Wall Street because FRED's month-end S&P 500 starts only in 2017. The S&P 500 version (2017 to 2026, 118 months) is the check.

A one standard deviation US equity shock (5.0%):

| | Impact | Cumulative 12 months | 90% band |
| --- | --- | --- | --- |
| Nasdaq Composite | +5.02% | +4.77% | +4.08 to +5.44 |
| IHSG | +1.66% | +1.30% | +0.42 to +2.19 |
| Rupiah per dollar | −0.83% | −0.55% | −0.93 to −0.18 |

Pass-through over 12 months: 0.27% on IHSG and −0.12% on the rupiah per 1% on the Nasdaq. With the S&P 500 (short sample): 0.45% and −0.24%. The US block explains 22.5% of IHSG's 12-month forecast variance and 25.1% of the rupiah's. Granger tests from US equities: IHSG p = 0.17 (no lead), rupiah p = 0.046. The 36-month rolling IHSG beta has ranged from 0.03 (May 2015) to 0.68 (August 2013). It was 0.27 in October 2026. Putting IHSG before the rupiah leaves the responses to a US shock unchanged, as it should.

Out of sample, January 2017 to October 2026 (118 months), recursive:

| Test | IHSG | Rupiah |
| --- | --- | --- |
| VAR forecast of next month, R² against the mean | −0.004 (Clark-West t 0.50) | −0.076 (0.26) |
| Same month, given the US move, R² against the mean | 0.069 (Clark-West t 2.65) | 0.171 (2.57) |

What to say: Wall Street does not tell you next month in Jakarta. It does tell you how far Jakarta and the rupiah tend to move in the same month, and that mapping held out of sample. The outlook uses the VAR only for the second.

### 4.6 Oil forecasts against no change (`outlook-2027-oil-forecast-test.py`)

EIA STEO real-time vintages against a no-change forecast from the last full month known at each release (Alquist, Kilian and Vigfusson). Outcome: monthly average of EIA daily spot prices. Ratio below 1 means EIA did better. Negative DM favours EIA.

| Brent (54 releases, July 2012 to October 2025) | Ratio | DM t | Direction right |
| --- | --- | --- | --- |
| 1 month | 0.323 | −1.56 | 70% |
| 3 months | 1.111 | +0.76 | 46% |
| 6 months | 1.015 | +0.13 | 57% |
| 12 months | 0.983 | −0.11 | 54% |
| Average of the next 12 months | 1.020 | +0.15 | 61% |

WTI (60 releases) gives the same picture: 0.328, 1.085, 0.995, 0.987 and 1.010. EIA's 12-month error was about 35% (Brent, root mean square), the same as no change. Its edge is only in the current month. Dropping the 2019 and 2020 releases makes EIA look worse at every Brent horizon except 3 months, where it ties (ratio 1.000).

Current: the November 2026 STEO puts Brent at an average $86.0 in 2027 and WTI at $80.75. November has now ended: Brent averaged $95.66 against EIA's $104 for that month, WTI $89.38 against $97. The band from EIA's own past errors on the 12-month average: Brent $64.9 to $114.4, WTI $64.8 to $106.1. No change from November, with the band from past no-change errors: Brent $95.66 ($72.4 to $128.1), WTI $89.38 ($71.2 to $116.0). What to say: present EIA's path as one view beside the no-change level, with the empirical band, and do not claim the EIA path is more likely.

### 4.7 Not built yet

- A World Bank forecast test for coal, nickel, palm oil, gold and copper. The forecasts sit in one PDF or workbook per edition, twice a year (for example `CMO-October-2025-Forecasts.pdf` on thedocs.worldbank.org), with a different address for each edition. That gives at most about 18 vintages since 2017, so any test will be weak. Next installment, if the owner wants it.
- Futures as a benchmark. No futures history in the frozen data.


## 5. Design installment, 8 December

The page `outlook-2027.html` is built in the "ranges" style (see `docs/edition-styles.md`). It draws
eight exhibits straight from the model files: CAPE against ten-year returns with the out-of-sample
test by era, the S&P 500 bootstrap, the recession probit against the New York Fed, the GARCH table,
the VAR responses of the IHSG and the rupiah, the VAR out-of-sample test, Brent with the EIA path and
no change, and the EIA accuracy ratios. The model scripts gained chart exports only. Their results
were compared with the committed files after removing the chart keys, and nothing else changed.

The text on the page is a draft built from the results above. It will be rewritten in the copy
installment. Sections for the scorecard, Indonesia, AI, other commodities, sectors and scenarios are
placeholders. No cover yet: the cover is to be discussed with the owner first.

Checked: copy lint clean, `node --check` on both scripts, `check-site.mjs` passes, 179 tests pass,
no console errors, desktop dark and light, phone width (375 px) with no horizontal scroll, hover
tooltips. Not checked: a real phone, print, or a screen reader.

## 6. Copy installment, 8 December

The draft text was rewritten with a stance, following `writing-anti-ai` and the house rules. Every number in
the page text is traced by `scripts/outlook-2027-trace-copy.mjs`: 104 claims computed from the model files,
the scorecard script, the weekly editions and the facts file, plus checks on the sentences that carry no
single number (for example "clearly so for all four US indices" needs every one day Diebold and Mariano
statistic at or beyond 2). It fails if any number on the page is not traced. Board and chart values are drawn
by `page.js` from the same files, so they do not appear in the page text.

Stance taken:
- No directional call on Wall Street for 2027. The valuation signal is read as a poor decade, not a 2027 fall.
- The 2027 budget's oil price (ICP $75) is too low. It sits at the very bottom of the no change band and in
  the lower part of the EIA band. The page says plainly that ICP is not Brent, and names what would prove the
  view wrong: Brent's monthly average falling onto the EIA path in the first half of 2027.
- The board now centres Brent on no change ($95.66, band $72.4 to $128.1) instead of the EIA path, because the
  EIA did not beat no change. The EIA path stays in Exhibit 7.
- New Table 1 grades the weekly calls and states the mistakes without promising fixes.

Draft claims found wrong and corrected while tracing:
- "Indices and the rupiah use the past year of volatility, which beat GARCH at twelve months." No series gave
  a clear result at twelve months either way. The text now says the board uses the simpler of two equals.
- "At the twelve month horizon only two did better than a plain rule." Only the yield curve did, by 3.1%.
- Exhibit 4's title said GARCH wins over a month. Only the two Nasdaq indices show a clear result there.
- "Cautious for eight weeks running" in section 1 (see the correction there).

Still not written: Indonesia, AI and technology, the other commodities, sectors, scenarios and the prediction
log, and the grading of theme reports and initiations. The FOMC of 9 December is not in the data yet.

## 7. Type, fewer lines and a data audit, 8 December

The owner asked for better type with nothing generic, then for a check of data that was still wrong,
better narrative and fewer long lines.

- Type: Besley, Source Serif 4 and Archivo replace Fraunces and Geist. Italic accent words, tracked
  capital kickers and large section numerals were removed.
- Lines: every full-width rule went except table header rules and chart axes. Sections and notes open
  with short bars. The board lost its row separators and all tick lines except zero. The squared paper
  behind charts went from 5% to 3.5% ink.
- A hidden tooltip parked at its last position widened the page. `tooltip().hide()` now resets it.

Data audit:

- The board's rupiah started from end October (18,128) while the IHSG started from end November. BI's
  SEKI table stops at October. November's month end is now JISDOR on 30 November, 18,392, read from
  BI's JISDOR page on 6 December (`weekly/world-2026-12-04.json`). The IDX daily statistics print the
  same BI rate for that day (`weekly/market-2026-12-04.json`), and `usdidr_monthly()` asserts the two
  agree. The rupiah range is now 17,028 to 19,865, median 18,392. The GARCH and VAR models were rerun.
  The VAR sample still ends in October 2026 because its US series end there, so its results did not
  change.
- Not resolved: SEKI's October value (18,128) matches the IDX daily BI rate for 29 October, not
  30 October (18,138). The 0.06% gap does not move any figure on the page. Worth a look when SEKI
  publishes November.
- The GARCH simulation was not reproducible. The `random_state` argument did not seed the simulation, so the
  Student t draws came from an unseeded generator and the simulated percentiles moved on every run.
  The model is now built with a seeded `StudentsT`, and two reruns give identical files. The simulated
  GARCH ranges are not shown on the page (the board uses past year variance), so no published figure
  changed. The page's claim that a rerun gives the same answer is now true.
- The S&P 500 starts on 3 December because FRED had no 4 December value at the freeze. The board foot
  now says so. The 4 December close in the weekly data came from Yahoo and is not used.
- The key figures panel showed 34% and 35.5% while the prose said 34.3% and about 35%. The panel now
  shows 34.3% and the prose gives both year-ahead misses, 35.5% for the EIA and 35.8% for no change.
- The scorecard said we missed every rebound. Two small up weeks (+0.94% and +1.35%) were not listed,
  so it now says all three big rebounds.

Checks: copy trace 105 claims, 0 untraced numbers. Copy lint clean. `node --check`, `check-site` and 179
tests pass. Desktop light and dark and a 375 px phone checked in the browser, no horizontal scroll and
no console errors.

## 8. IDX index fact sheets, 8 December

The owner put IDX files in `Downloads/For outlook 2027`: index fact sheets for December 2023 to
2025 and October 2026, the 2024 and 2025 yearly statistics books, the 2023 fourth quarter statistics
book, LQ45 company fact sheets from 2020 to the August 2026 edition and two release calendars. The
missing October 2026 fact sheets (LQ45, IDX30 and the eleven IDX-IC sectors) were downloaded from
idx.co.id (Data Pasar, Laporan Statistik, Fact Sheet Indeks) in the owner's Chrome with the owner's
approval, not by CLI. Chrome saved some twice. The copies were identical by hash and went to the
Recycle Bin.

`scripts/outlook-2027-idx-factsheets.py` reads the fourteen October 2026 sheets into
`outlook-2027/data/idx-factsheets-2026-10.json`, with each file's SHA-256. The PDFs are not committed.

- The monthly heat map is read from the text layer by position. Blank cells hold a hidden "0.00%" in
  the cell's grey (#f2f2f2) and are treated as missing.
- The October 2026 cell is blank on every sheet. October comes from page 3's month to date change,
  which agrees with the September and October closes printed beside it.
- Coverage from the sheets: IHSG, LQ45 and IDX30 January 2017 to October 2026, 118 months. The eleven
  sectors August 2018 to October 2026, 99 months. November is added below.
- Checks, all passed: every full calendar year compounds to the printed calendar return within 0.1
  points. January to September 2026 compounds to the September close over the December 2025 close
  within 0.05 points, and January to October to the printed year to date change. The JCI and LQ45
  rows printed on every sheet agree with their own sheets.
- Independent checks: the IHSG months match month on month changes in BI SEKI levels plus the weekly
  closes in all 118 months, largest gap 0.02 points (May 2021, rounding of BI's levels). The 2024 and
  2025 December sheets in the owner's folder match the October 2026 sheets cell for cell in every
  overlapping month (77 to 108 months each).
- Spot check by eye: the 2019, 2021, 2024 and 2026 rows of IDXTRANS and IDX30 match the rendered heat
  maps.
- Not used: the December 2023 sheets carry their heat map as an image. They would add LQ45 for 2014
  and 2015 only.
- November 2026 is on no fact sheet yet. On the owner's instruction (8 December) it comes from our
  weekly data, for November alone: the 30 November close in weekly/idx-day-2026-11-30.json (IDX Daily
  Statistics ds_261130, sha a81b17cc) over the fact sheet's 30 October close, for all 14 indices.
  Before that the script checks every fact sheet October return against page 18 of IDX's October
  monthly statistics (ms_equity_2610, kept in weekly/idx-monthly-2026-10.json): all 14 agree to the
  printed two decimals. The IHSG and LQ45 October closes agree with its page 1 (5,057.050 and 515.166).
  The November IHSG return, 6.67%, equals monthPct in weekly/markets-2026-11.json. Coverage is now
  119 months for IHSG, LQ45 and IDX30 and 100 for the sectors. IHSG dropped 81 stocks on 2 November.
  IDX links the index across that change, so the close to close figure is the published index return.

Other useful tables found while reading the files, not yet extracted:
- 2023 quarterly book, printed page 253 (PDF page 258): Indonesia Stock Exchange activity 1987 to
  2023. The year-end JCI and dollar rate are now extracted, see section 9.
- 2024 and 2025 yearly books: PER and PBV of each IDX-IC sector and the market (page 10), and 1, 3, 5
  and 10 year returns with volatility for headline and sector indices (page 25).
- LQ45 company fact sheets: financial statements and ratios for each member, as of 31 July 2026 in the
  latest edition.

## 9. Indonesia installment: IHSG history, large caps and sectors, 8 December

Owner's go-ahead on 8 December to fill sections 05 and 08 with the IDX data already collected.

Data added
- `outlook-2027/data/idx-yearend-1987-2023.json`: year-end JCI and IDX's dollar rate, 1987 to 2023,
  from IDX Quarterly Statistics 4th Quarter 2023, printed page 253. The book's text layer is scrambled,
  so the page was rendered at 220 dpi and the yearly rows typed from the image. Checks: the JCI equals
  BI SEKI's December level in all 14 overlapping years (2010 to 2023), largest gap 0.004 points. The
  computed returns for 2017 to 2025 match the JCI row printed on the fact sheets within 0.1 points.
  The book's dollar rate differs from SEKI in seven of those years, so no dollar returns are used.
  The book's 2023 quarterly rows print 6,752.211 for Q4, which is the end of October 2023. Only the
  yearly rows are used.
- 2024 year end from SEKI (7,079.91), 2025 from the IHSG fact sheet (8,646.938, equal to SEKI).

Model: `scripts/outlook-2027-idx-history.py` writes `outlook-2027/data/models/idx-history.json`.
- IHSG calendar returns 1988 to 2025 and 2026 to 30 November (−37.62%). 2026 so far ranks fourth
  worst of 39, after 2008, 1991 and 2000. Spearman rank correlation of each year with the next,
  37 pairs: −0.087, p 0.61. No threshold for a bad year was chosen.
- IHSG, LQ45 and IDX30 rebased to December 2016. The compounded IHSG path reproduces the October 2026
  close within 0.2%. End 2016 to November 2026: IHSG +1.87%, LQ45 −36.40%, IDX30 −33.25%.
- Sector calendar returns 2019 to 2026, checked against each sheet's own calendar row. IDX launched the
  IDX-IC sectors on 25 January 2021 with base date 13 July 2018 (read from the fact sheets), so sector
  months before February 2021 are back calculations. This is stated on the page and in the model file.
  The 2025 against 2026 sector rank correlation is −0.78 (p 0.004, n 11). One cross section, a
  description and not a tested rule.
- Sector momentum, Moskowitz and Grinblatt (1999): six month ranking, top three against bottom three,
  six month overlapping holding. July 2019 to November 2026, 89 months: 1.46% a month, Newey West t
  1.76 (5 lags), right in 60% of months. Without 2021 (portfolio +122.39% that year): 0.49% a month,
  t 0.95. Twelve months ranked skipping one, one month held: 0.09% a month, t 0.09. From the February
  2021 launch the results are similar (t 1.79 and 0.66). Conclusion on the page: no sector calls from
  past returns.

Page: Exhibits 7 and 8 in section 05, Exhibits 11 and 12 in section 08. The two oil exhibits are now
9 and 10, and the reference in the Brent prose was updated. Cache tag `?v=2026-12-08n`.

Claim on the page that is an expectation, not a measured result: the IHSG after the 2 November
removal of 81 stocks should move more like the large caps than in the past decade. The page says it
will be checked against the 2027 monthly data.

Checks run: trace 141 claims with 0 untraced numbers, copy lint clean, `node --check` on page.js and
the trace script, JSON parse of the three data files, check-site passed, 179 tests passed. Preview:
desktop dark and light and a 375px phone, no horizontal overflow, no chart text outside its box, no
console errors.

Not checked: no second reader has reviewed these figures. The year-end table was typed from an image
by the same agent that wrote the copy. The SEKI comparison covers 2010 to 2023 only. For 1987 to 2009
the page was rendered a second time at 300 dpi and read again: all 23 year ends and dollar rates
matched the first reading. That is a self-check, not an independent one.

## 10. GDP from Longhand Office, checked against BPS, 8 December

The owner asked for GDP from Longhand Office and for every source to be checked.

Where the figures come from:

- Annual real GDP growth 1961 to 2025: World Bank WDI `NY.GDP.MKTP.KD.ZG`, as Longhand Office
  collected it on 7 December 2026 (`.pages-data/macro-context.json`, series `wdi-IDN-gdp`, retrieved
  2026-12-07T23:11Z). The World Bank takes Indonesia's national accounts from BPS.
- Quarterly growth 2026 Q1 to Q3: BPS releases, as stored in Longhand Office
  (`sources/macro-indonesia-reviewed.json`, series `id-gdp`).
- `scripts/outlook-2027-freeze-gdp.mjs` copies both into
  `outlook-2027/data/indonesia-gdp-2026-12-08.json` with a hash of each source file (line endings
  normalised) and stops if any figure below differs from BPS.

Checked on bps.go.id in the built-in browser on 8 December:

| Figure | BPS | Longhand Office or World Bank |
| --- | --- | --- |
| 2022 annual | 5.31 (release 6 Feb 2023) | 5.307 |
| 2024 annual | 5.03 (release 5 Feb 2025) | 5.033 |
| 2025 annual | 5.11 (release 5 Feb 2026) | 5.108 |
| 2026 Q1 y/y | 5.61 (release 5 May 2026) | 5.61 |
| 2026 Q2 y/y | 5.29 (release 5 Aug 2026) | 5.29 |
| 2026 Q3 y/y | 5.47 (release 5 Nov 2026) | 5.47 |
| January to September 2026 | 5.45 (Q3 release) | typed from BPS, not in Longhand Office |

Release URLs are in the data file under `checks` and `quarterly2026.rows`. Yahoo Finance prices in
Longhand Office were not used.

Test (`scripts/outlook-2027-growth-market.py`, `models/growth-market.json`): same year real GDP growth
against the IHSG price return, 1988 to 2025, the perfect foresight comparison Ritter (2005) made across
countries. n 38. Spearman 0.1148 (p 0.49), Pearson 0.064 (p 0.70), Pearson without 1988 and 1998
−0.037. 1998: GDP −13.13%, IHSG −0.91%. 1999: GDP 0.79%, IHSG +70.06%. Growth for January to
September 2026, 5.45%, is above every full year since 2013 (5.56%). Conclusion on the page: the IHSG
range does not lean on a growth forecast.

Page: new Exhibit 8 in section 05. Exhibits after it moved up one: large caps 9, oil 10 and 11,
sector heat map 12, sector momentum 13 (this replaces the numbering listed in section 9). Scatter
labels are drawn after the dots with a paper halo. On a phone the 2026 label is left off because it
covered the 2000 dot; the legend names the black dot. Cache tag `?v=2026-12-08p`.

Checks run: trace 152 claims with 0 untraced numbers, copy lint clean, `node --check` on page.js,
the trace script and the freeze script, JSON parse of both new files, check-site passed, 179 tests
passed. Preview: desktop light and dark and a 375px phone, no horizontal overflow, no overlapping
chart text in Exhibit 8, no console errors.

Second pass the same day, after the owner asked for a check:

- Recomputed the test from the raw files with a fresh script (IHSG returns rebuilt from the year end
  levels, GDP read straight from the Longhand Office file). Same n, Spearman, Pearson and pairs.
- Longhand Office's WDI copy against the live World Bank API (`api.worldbank.org`, last updated
  11 November 2026): all 65 years identical.
- BPS table "[Seri 2010] Laju Pertumbuhan PDB Seri 2010", c-to-c annual, read for every year 2011 to
  2025: all 15 equal the World Bank figures to two decimals. The same table for 2026 shows Q1 to Q3
  5.61, 5.29, 5.47 and January to September 5.45.
- BPS table "[Seri 1993] PDB Atas Dasar Harga Konstan Menurut Pengeluaran": 1997 433,245.9, 1998
  376,374.9, 1999 379,352.5 billion rupiah. Growth from these levels is −13.127% for 1998 and 0.791%
  for 1999, equal to the World Bank figures the prose cites.
- These BPS values are now in `scripts/outlook-2027-freeze-gdp.mjs`, which stops if any of them
  disagrees with the World Bank series.
- Two sentences were tightened. "Faster than any full year since 2013" could be read as including
  2013, which grew 5.56%, faster than 2026. It now says no full year after 2013 grew that fast. "Every
  quarter of 2026" became "each of the three quarters reported so far", since Q4 is not out.

Third pass, 1988 to 2010, after the owner asked to close the gap:

- BPS expenditure tables at constant prices, PRODUK DOMESTIK BRUTO row, read year by year on
  bps.go.id: Seri 1983 for 1987 to 1993, Seri 1993 for 1993 to 2000, Seri 2000 quarterly (Jumlah
  column) for 2000 to 2010. Growth computed within each base year.
- 21 of 23 years equal the World Bank to two decimals. 1991 and 1992 differ: BPS 6.950 and 6.459, World
  Bank 6.912 and 6.498. The two cancel, so only the World Bank's 1991 level differs, by 0.04%. The BPS
  production side table for Seri 1983 is not online, so the cause was not found. The page keeps the
  World Bank series, which it cites. With the BPS values the rank correlation would be 0.1168 instead of
  0.1148. Either way it is close to zero and the conclusion does not change.
- The freeze script now holds every BPS level read here and stops on any new difference, or if the
  1991 and 1992 differences change.

Mistake found and corrected in this pass: the page said the rank correlation was 0.12. The exact value
is 0.1148, which is 0.11. The model file stored it rounded to 0.115 and the page rounded that again.
The model file now keeps four decimals and the page says 0.11 in both places. A probe of every rounded
claim in the trace found one other value with that shape, the bootstrap loss probability. It is exactly
0.3425 (1,370 of 4,000 simulations), so 34.3% on the page is correct.

Not checked: World Bank figures for 1961 to 1987, which the test does not use. No second reader has
reviewed the figures. All three passes were done by the same agent.

## 11. Freshness check against the 7 December freeze, 8 December

Each frozen source was opened again on 8 December 2026 to see whether a newer release exists.

| Source | Frozen to | Latest on 8 Dec | Matters for the page |
| --- | --- | --- | --- |
| FRED SP500 | 3 Dec, 7,405.98 | 4 Dec 7,297.07, 7 Dec 7,222.54 | Yes. The board's S&P 500 start level and the bootstrap range start from 3 Dec |
| FRED DGS10 | 3 Dec, 5.08 | 4 Dec 5.01 | Yes, board |
| FRED DTWEXBGS | 27 Nov, 123.9881 | 4 Dec 124.5892 | Yes, board |
| FRED VIXCLS, HY spread, DJIA, T10Y3M | 3 Dec | 4 or 7 Dec | Board only |
| FRED Brent daily | 1 Dec, 98.28 | 1 Dec, unchanged | No |
| FRED monthly macro (CPI, PCE, UNRATE, PAYEMS, GDPC1, target range) | Oct or Nov | unchanged | No |
| NY Fed recession probability (allmonth.xls) | 2027-10, 12.4% | 2027-11, 15.7% (file hash changed, one new row) | Yes. Exhibit 3 and the sentence giving 12.4% |
| EIA STEO | November 2026 | November 2026. December release due 8 Dec, not posted when checked | Yes once posted |
| Bank Indonesia BI-Rate | SEKI to October, 5.75% | Raised to 6.00% on 18 November 2026 (BI-Rate page) | Not yet. The page does not use the BI rate. The BI section must start from 6.00% |
| Kenneth French industries | September 2026 | September 2026 | No |
| Shiller ie_data | December 2026 | not rechecked, already the current month | No |
| Damodaran implied ERP | December 2026 | already the current month | No |
| World Bank Pink Sheet | November 2026 | November 2026 is the latest month published | No |
| IDX and JISDOR | end of November | by design | No |

Decision: one refreeze after the FOMC meeting of 9 and 10 December and the December STEO, so the data
is frozen once rather than twice. Until then the page states its as-of dates, and the 12.4% sentence
names October 2027, the month that reading refers to. The refreeze reruns every model and the trace.

## 12. Independent figure review, 8 December

A fresh Claude subagent (longhand-fact-checker) with no writing context reviewed the page. It was not
Codex. It recomputed all prose numbers from the data and model files and checked about 60 values
against primary sources. It found no invented figure. Each of its findings was checked again here
before anything was changed.

Confirmed and fixed:

- Rounding drift in the second decimal. Compounding the fact sheets' two-decimal monthly returns
  gave IHSG +1.87% since end 2016 (true close ratio +1.84%), −41.51% from December 2025 to October
  (true −41.52%, which IDX's October fact sheet also prints), Financials −17.64% and Technology
  −55.50% in 2026 (closes give −17.65% and −55.49%), Energy +65.58% and Infrastructure +80.59% in 2025.
  IDX's 2025 yearly statistics book, printed page 23, gives 65.60% and 80.62%, and 138.35% for
  Technology. Fix: new frozen file `idx-yearly-statistics-2024-2025.json`
  (`scripts/outlook-2027-freeze-idx-yearly.py`) with IDX's printed 2024 and 2025 calendar returns,
  read from the text layer and checked against the page image. The model now takes 2024 and 2025
  sector returns from that file, 2026 from the closes, and scales the IHSG path to its year end
  closes. The LQ45 and IDX30 have no end of 2016 close in our inputs, so the page now gives their
  long run figures to the nearest whole percent (about 36%, about 33%, about 49% below the peak).
- The recession text mixed two datings. Exhibit 3 is dated by the month a reading is about. The 17
  months above 50% were readings taken January 2023 to August 2024, about January 2024 to August
  2025. The page said the former while the chart shows the latter. Both are now stated. "Loudest in
  2023" is now "May 2023, at 71% for the following May". The model file records both spans and the
  highest reading.
- "A 9.4% chance of recession by October 2027" was wrong. The Estrella and Mishkin probit gives the
  chance of being in recession in that month. Changed to "in October 2027", and "a US recession in
  2027 is unlikely" to "both put the odds low". The New York Fed figure is now in the past tense,
  since its November reading has replaced it (section 11).
- Uneven standard on "beating a plain rule". The EIA's year ahead error ratio is 0.983, 1.7% better
  than no change, not significant. The standfirst now says so beside the yield curve's 3.1%. The
  one month EIA result is now described with its significance (DM t −1.56). "Six models" is now
  eight. The 35.5% "typical miss" was a root mean square of log errors, now written as 0.355.
- The 0.27 pass through is per 1% on the Nasdaq Composite. The page now says so and gives the S&P
  500 figure, 0.45, from the shorter 2017 sample.
- The ICP caveat now appears in section 01 as well as section 07.
- "The IHSG kept rising until December 2025" is now "peaked in December 2025". "Eight years" is now
  nine. "Came from outside the 45 most liquid stocks" is now stated as a clue, not a measurement.
  "The large caps" is now "the LQ45".
- "It was too low" for a four to twelve week range judged after seven weeks is now "so far".
- "Fourth worst" in section 05 now says "so far". The fact checker notes that a 1.02% rise from 30
  November makes 2026 the fifth worst. Recheck at year end.
- The banner, the method standfirst, the opener and the footer now say data were frozen on 7 and 8
  December, and that the scorecard comes from the weekly editions.
- The deck and the note on the CAPE section said a model is used only if it beats a simple rule,
  while the CAPE fit lost to the mean after 2000. They now say a model sets a forecast only if it
  beats a simple rule, and the CAPE paragraph says it is a warning, not a forecast.

Stale but correct at the freeze, held for the refreeze in section 11: the NY Fed November reading,
the S&P 500 and yields after 3 December, and the December STEO.

Not verified by either reader: Shiller CAPE 38.33 (needs the ie_data.xls download), IHSG closes for
24 to 26 November and 1 to 4 December (IDX returned HTTP 429 to both readers), LQ45 and IDX30 end of
2016 closes, the count of 81 removals (sourced to the weekly edition's IDX notice only).

## 13. Section 09: judgement, the bad year and the prediction log (8 December 2026)

Model: `scripts/outlook-2027-scenarios.py` writes `outlook-2027/data/models/scenarios.json`. It reads only
frozen files (series file and five model files, sha256 recorded in `inputs`). A second run gave the same
file byte for byte (sha256 a60ad9d9...).

Method, all standard and documented in the script:
- Conditional forecast from the transmission VAR (same data, sample and BIC lag as
  `outlook-2027-var-transmission.py`) by Gaussian conditioning of the summed twelve month forecast errors on
  the Nasdaq's twelve month change (Doan, Litterman and Sims 1984, Waggoner and Zha 1999). No drift, as on
  the range board.
- Out of sample test of that twelve month translation: 107 overlapping windows, origins December 2016 to
  October 2025, VAR refitted at each origin. Against no change, out of sample R² was −24.9% for the IHSG
  and −30.5% for the rupiah (Clark and West t 0.65 and −0.22, Newey and West over 11 lags). It also lost to
  the historical mean. Cross check: the least squares slope of overlapping twelve month changes since 2010
  is 0.076 for the IHSG, against the VAR's implied 0.274. The model therefore does not set twelve month
  scenarios for Jakarta.
- Bad case: each market's own 10th and 5th percentile (90th and 95th for the rupiah) from the board's
  past year volatility ranges (garch-ranges.json). No threshold was chosen by hand.
- History against the bad case: Nasdaq calendar years from the frozen December closes (1972 to 2025), 6 of
  54 worse than the board's 1 in 20 (1973, 1974, 2000, 2002, 2008, 2022). IHSG calendar years from
  idx-history.json (1988 to 2025), 4 of 38 (1991, 1997, 2000, 2008). The IHSG range test in
  garch-ranges.json shows mean forecast volatility 13.3% against realised 15.6% (90 origins from 2018-06).
- Replays: 2008 (outside the VAR sample) and 2022 (inside it). Nasdaq year ends from the frozen series,
  IHSG returns from IDX via idx-history.json.
- Calls: probabilities read from recession-probit, sp-bootstrap and garch-ranges, plus the five board ranges
  at 80%. Scored with the Brier score (Brier 1950) as each resolves.

Correction made with this section: section 01 and Exhibit 6 said the transmission model turns US scenarios
into Jakarta ones. That rested on the one month test only. The twelve month test above failed, so both now
say the model describes the reaction within a month and not where Jakarta ends the year. Key figure 3 now
says the 0.27 is the move a year after a one month shock. Exhibit 6 is retitled.

Judgement roll up: Table 2 lists every model's read for 2027 from the files. Only the yield curve passed its
test and leans (against a recession). The rest did not earn a say. The roll up is neutral on both markets
with low confidence. The one directional view kept is the budget oil price from section 07.

Checks: trace 180 claims, 0 untraced numbers (19 board values drawn by page.js). New assertions cover "about
twice as often", "a quarter below", "far more than the model", the 2022 rise, the sign of both twelve month
R² values and the five range calls at 80%. Copy lint clean on the page and scenarios.json. check-site
passed, 179 tests passed, `node --check` on page.js and the trace script, JSON parse, `git diff --check`.
Preview at 1280 px and 375 px: no page overflow, 16 charts, no console errors, no label overlaps in Exhibit
14 at 339 px. The wide tables scroll inside their box on a phone.

Not yet done: an independent read of section 09 by the fact checker.

## 14. Story order and new visuals (8 December 2026)

The page now reads in this order: 01 Our judgement, 02 Our scorecard, 03 Wall Street, 04 Wall Street to
Jakarta, 05 Indonesia, 06 Oil and the budget, 07 Sectors, 08 AI and technology, 09 The bad year, 10 Calls,
11 Method and data. The verdict moved to the top and merged with the brief, so the judgement is no longer
repeated near the end. Oil now sits next to Indonesia, where the budget price is discussed. The bad year
and the calls are now two separate sections. Section references in the prose follow the new numbers.

Visuals:
- The model reads at the top are drawn as an evidence board of eight cards. Each card is stamped with
  whether its model beat a simple rule out of sample. The board uses the same strings and the same
  scenarios.json fields as the old Table 1, so no figure changed. The scorecard is now Table 1 and the
  prediction log Table 2.
- Exhibit 14 replaces the bad case table with a chart. It shows each market's 1 in 10 and 1 in 20 outcome
  from `badCase` and the worst calendar year from `history`, with the Nasdaq at −40.5% in 2008 and the
  IHSG at −50.6% in 2008. The S&P 500 and the rupiah have no worst year marked, for the reasons in the
  footnote. The full table stays under "Show the numbers". The replay is now Exhibit 15.
- Exhibit 5's left margin is wider, so the axis labels no longer clip at 375 px.

Checks: trace exits 0 (180 claims, 0 untraced numbers), copy lint clean, check-site passed, 179 tests
passed, `node --check` on page.js, `git diff --check`. Preview at 375 px: no page overflow, 17 charts, no
text clipped in any chart, no label overlaps in Exhibit 14.

Not yet done at that commit: the fact checker's read of section 09. Its result and fixes are in section 15.

## 15. Independent read of section 09 and the fixes (8 December 2026)

A Claude subagent with no writing context reviewed section 09 and the corrections at commit 2449bdd. It was
not Codex. It reran `outlook-2027-scenarios.py` on a clean copy and got a byte-identical file. It also
checked the covariance formula three ways, and checked the Nasdaq years and the 2008 and 2022 closes on live
FRED. It found no wrong figure. It found 14 wording, method or resolution issues. I rechecked each one
against the model files before changing anything.

We were wrong in section 13 to say the yield curve passed its test. Its Brier edge over the base rate is
3.1%, but a Diebold and Mariano test on the loss gap gives t 0.21 (Newey and West, 11 lags). That is no
more distinguishable from chance than the EIA oil forecast, which the page rejects on the same ground.
`outlook-2027-recession-probit.py` now computes this test (`brierLossGapDmT`), the base rate known at the
last origin (12.0%) and the highest reading made in the 12 months before each recession
(`highestReadingIn12mBeforeRecession`). Rerunning the script only added these fields. Every existing value
is unchanged.

Fixes:
1. Yield curve. It is now "Not quite" on the evidence board and gets no weight in the stance. It is still
   described as leaning weakly against a recession, because 9.4% is below the 12.0% base rate. The board's
   title is now "Eight models, none with a say". The stance is unchanged: neutral, low confidence.
2. Peaks before a recession. These are now dated by the month of the reading: 29% to 44%. The old 22% to
   40% was dated by forecasts made 12 to 24 months ahead. "Never reached even odds" still holds both ways.
   The trace asserts it on both datings.
3. "Too narrow". The 1 in 10 broke at close to its stated rate, 6 of 54 and 4 of 38. Every year that broke
   it also broke the 1 in 20. The page now says the bad tail is too thin, and keeps "too narrow" for the
   IHSG only, because of the volatility test. It also says the counts are small.
4. S&P 500 lower, 34.3%. Dropped from the log. History's drift contradicts the board, which is centred on
   today's level. The log now has nine calls.
5. 0.27. Now described as the in-model figure, next to the actual twelve month slope since 2010, 0.08
   (`crossCheckOverlappingOLS`), in key figure 3 and in section 04.
6. and 7. Resolution rules. The recession call resolves no if the NBER has announced no dates by
   31 December 2028. The S&P call compares December averages on Shiller's data. The Nasdaq and S&P calls
   use the last close on or before the date, because 4 December 2027 is a Saturday. IHSG calls use the IDX
   close, the rupiah call uses JISDOR, and Brent uses the average of FRED DCOILBRENTEU daily prices.
8. The rupiah is "8.0% more rupiah per dollar", not "8.0% weaker".
9. Key figure 3 now reads "for each 1% the Nasdaq has moved".
10. to 12. "In May 2023 it put 71% on a recession in May 2024". Nasdaq calendar years 1972 to 2025. "Five of
   the calls are the board's own ranges".
13. The `note` in scenarios.json now says the IHSG and rupiah scenarios failed the out of sample test and
   are not used on the page, and that the no drift choice sets the VAR's own mean aside.
14. The Exhibit 14 footnote gives the date of each latest level.

The trace now asserts |t| < 1.96 for the yield curve, the forecast below the base rate, the 1 in 10 lists
matching the 1 in 20 lists and within 2 points of 10%, and the actual slope below the in-model figure.

Checks: trace exits 0 (184 claims, 0 untraced numbers), copy lint clean on the page and scenarios.json,
check-site passed, 179 tests passed, `node --check` on page.js and the trace script, `git diff --check`.
Preview at 1024 px and 375 px: 17 charts, 9 evidence cards, nine calls with their rules, no page overflow, no
text clipped in a chart, no console errors.

Still not checked independently: IHSG year ends against IDX directly (IDX returned 429), JISDOR 18,392
against BI directly, CAPE 38.3, the New York Fed 12.4%, the EIA $86.0 and Brent $95.66. These are carried
over from earlier sections.

## 16. AI and cyber sources, read in the owner's Chrome (8 December 2026)

The owner asked for these sources to be read in their Chrome. Nothing was downloaded. Every figure is in
`outlook-2027/data/ai-cyber-2026-12-08.json` with its URL. None of it is on the page yet.

- IEA, Key Questions on Energy and AI (April 2026). Data centres used 485 TWh in 2025, up 17%. AI focused
  data centres grew 50%. The base case is 950 TWh in 2030. The largest technology companies spent more than
  USD 400 billion on capex in 2025, and a further 75% rise is expected in 2026. IEA, Powering Artificial
  Intelligence (October 2026): hyperscalers will spend more than USD 700 billion in 2026. The chart series
  behind the download button were not read.
- SEC EDGAR XBRL. Quarterly cash capex for Microsoft, Alphabet, Amazon and Meta, Q1 2021 to Q3 2026. The
  four together spent 376,051 million in 2025 and 496,723 million in the first nine months of 2026. Checks
  against the companies' annual totals: Amazon 2024 82,999, Alphabet 2024 52,535, Meta 2025 69,691.
- WSTS, Autumn 2026 forecast (1 December 2026). The world chip market was 795,640 million in 2025, and the
  forecast is 1,803,240 million for 2026 (+126.6%) and 2,598,558 million for 2027 (+44.1%). Memory grows
  344.8% in 2026. The figures were read from the release's table image. Growth rates recompute exactly. The products
  and the regions each add up to within 1 million of the total, which is WSTS's own rounding (corrected after
  the section 08 review, see section 18).
- CISA KEV feed (7 December 2026). 1,815 entries, 331 added in 2026 so far. Ransomware flags lag, so they
  are not used as a trend.
- CVE Program metrics. 48,244 CVE records were published in 2025, and 72,812 in the first three quarters of
  2026, with 36,962 in Q3. The page does not give the cause.
- FBI IC3 2025 Annual Report, page 4. Reported losses were USD 20.877 billion in 2025, on 1,008,597
  complaints.
- BSSN. The RUU KKS working committee had finished 28% of its problem list by 7 December 2026. BSSN's
  yearly landscape report was not found, so the page has no Indonesian cyber incident figures yet.

## 17. Section 08, AI and technology (8 December 2026)

The owner said to download what the section needs. What was fetched and what it showed:

- SEC EDGAR companyconcept files for Microsoft, Alphabet, Amazon and Meta, fetched by curl with a generic
  User-Agent into a scratch folder of their own. `scripts/outlook-2027-freeze-ai.py` (run with `python -I`)
  rebuilds every quarter as year to date minus the previous year to date inside the same fiscal year, with the
  latest filed value for each period. All 92 quarters matched the frozen arrays. Four-company totals by year
  are now in the data file and checked by the trace script.
- IEA chart series. Both chart pages (data centre electricity 2020 to 2035, hyperscaler capex) say the data
  from the chart is not available for download. Only the PNG is offered. So the IEA figures on the page are the
  ones printed in the report text, and the data file says so.
- Census construction spending was not used. Company filings are the primary record of what was paid.
- CVE quarterly counts 2019 to 2025 added from the CVE Program metrics page read earlier. Each year's quarters
  add up to its published total, and the data edit script stops if one does not.
- WSTS release page re-read on 8 December. Two statements now in the data file and used in the copy: memory's
  2026 growth reflected AI demand and significant increases in average selling prices, and the 2026 forecast
  was raised by about USD 292 billion against spring after strong results in the first three quarters.

Copy and argument:

- Stance: the AI money is real cash, and the 2027 chip forecast leans on memory prices. Memory supplies 72.4%
  of the rise in chip sales from 2025 to 2027 in the WSTS forecast. We do not lean on the 2027 number. The
  change-of-mind trigger is a cut to 2027 memory in the WSTS spring forecast, a judgement and not a fitted
  threshold.
- Cyber: published CVE records in Q3 2026 were 3.1 times Q3 2025. The CVE page gives no cause, and the copy
  says so without guessing. Known exploited flaws added by CISA rose 35% (2026 to 7 December against all of
  2025), far slower than the record count.
- No Indonesian power or incident figure is shown, because none from a primary source was found. The RUU KKS
  status is from BSSN's own news page.
- Exhibits 14 to 16 are new. The bad year exhibits are now 17 and 18, and both prose references were updated.
- Every number in the new copy is a claim in `scripts/outlook-2027-trace-copy.mjs` (36 new claims, with checks
  for "more than twice", "tripled", "nearly doubles" and "about five times"). The run ends with 0 untraced
  numbers. Lint is clean, the site check passes, and 179 tests pass.
- Preview at 841 px and 375 px: no clipped or colliding labels in the new exhibits, no horizontal scroll, no
  console errors. The tooltips were checked against the data file.

Reviewed afterwards by a subagent with no writing context. See section 18.

## 18. Independent read of section 08 and the fixes (8 December 2026)

Reviewer: the longhand-fact-checker subagent, which had no writing context. This is not a Codex review. It
re-fetched the EDGAR files, the WSTS release, three IEA pages, the CVE metrics page, the CISA KEV feed
(catalog 2026.12.07), the IC3 2025 report and the BSSN news item. Every number on the page matched its source.
That covers 39 numbers in the copy, all 92 capex quarters, the WSTS cells and the CVE quarters. The findings
were about claims and wording. Each one was checked again before it was applied.

Mistakes in the first draft, stated plainly:

- The capex footnote said Oracle's quarters end a month later than the others. They end a month earlier
  (February, May, August and November).
- The copy explained the gap with the IEA's "more than $400 billion" by saying the IEA counts more companies.
  The IEA does not list its companies, so that explanation was unsupported. It now says the IEA does not list
  them or say whether leased equipment is included.
- The KEV comparison set 2026 to 7 December against all of 2025 and called it a 35% rise. Counted from the
  feed over the same dates, it is 331 against 229, a rise of 45%. The copy now uses the like-for-like figures
  and compares them with the 105% rise in CVE records over the first three quarters. Exploited flaws grew at
  less than half that pace, and the trace script checks this.
- The Exhibit 16 title said flaws tripled in a year. That holds only for Q3. Over nine months records more
  than doubled, and the title now says that. The subhead "flaws are found faster than they are used" implied
  a cause the CVE page does not give, so it now describes the counts only.

Wording made closer to the sources:

- The IEA's high bandwidth memory shortage is now dated to its April report and limited to that part of the
  market.
- The 50% growth is now electricity use by AI data centres, and the IEA's case is now its central projection.
- IC3 figures are now losses reported to the FBI's Internet Crime Complaint Center, not losses reported by
  victims.
- The RUU KKS committee had finished discussing 28% of the problem list. The draft said "settled".
- The footnote now says the quarters are calendar quarters. The CVE table's last column is now "Full year".

Data file:

- The EDGAR companyconcept URLs were added.
- Meta's 2022 restatement is now noted. The full year went from 31,431 to 31,186 in the 10-K filed
  30 January 2025, and the nine months were never restated. So Q4 2022 takes the whole difference, 8,798
  against 9,043 as first reported. This was checked in the downloaded file. No prose figure changes.
- The KEV feed URL, the catalog version and the same-date counts were added.
- The WSTS first-half block was removed. Its link now shows the newest release, a permanent link could not be
  found (wsts.org would not load in the browser pane), and the page does not use it.
- The RUU KKS wording was changed to match the page.

Checks after the fixes: the trace script has 221 claims and 0 untraced numbers, the freeze script still
matches all 92 quarters, lint is clean, the site check passes and 179 tests pass. The preview shows no
clipped labels, no horizontal scroll and no console errors.

Not checked by the reviewer: the IEA report dates, and a BSSN item from 8 December that may update the 28%.

## 19. Section 05 budget, BI and the rupiah, and the Indonesian parts of section 08 (8 December 2026)

Items left open in section 18, now checked:

- IEA report dates, read on iea.org: Energy and AI, 10 April 2025. Key Questions on Energy and AI, 16 April
  2026. Powering AI, 14 October 2026. The page's April dating of the memory shortage holds.
- The BSSN item of 8 December does not change the RUU KKS figure. The page keeps 28%.

Sources read on 8 December 2026 in the built-in browser. No cookie banner was accepted.

- Bank Indonesia's BI-Rate table, every meeting from 15 January 2025 to 18 November 2026. The four meetings
  from January to April 2025 were missed in the first draft and added after the review (section 20).
- BI press releases No.28/107/DKom (20 May 2026), No.28/119/DKom (9 June 2026, a weekly board meeting),
  No.28/126/DKom (18 June 2026) and No.28/254/DKom (18 November 2026), for the stated reasons. Each says the
  rise is to steady the rupiah and a pre-emptive step for inflation in 2026 and 2027. The May and June releases
  tie the turmoil to the war in the Middle East. The 9 June release adds that the rupiah had been weaker than
  expected, with foreign portfolio outflows.
- BPS inflation release titles, September 2025 to November 2026 (November 2026: 3.01%, released 1 December).
- Press, for the 10-year yield only: Kontan, 5 November 2026 (7.72% on 4 November) and Bisnis, 13 November
  2026 (7.59%). No primary daily series was found, and FRED has no OECD long-term rate for Indonesia. After
  the review the page names Kontan only (section 20). The yield is not drawn.
- OJK, BSSN and IFR figures in section 08 were already in the facts file with their checks, read earlier.

Method:

- scripts/outlook-2027-freeze-policy.py builds outlook-2027/data/models/indonesia-policy.json from the new
  hand-read file outlook-2027/data/indonesia-policy-2026-12-08.json, the SEKI series, the facts file, the range
  board and the oil model.
- Inflation is the SEKI consumer price index on twelve months earlier. It matches all 15 BPS figures read, to
  the second decimal. The window starts in January 2025 so that no change crosses the 2024 base change.
- The rupiah is SEKI's month-end middle rate, with November 2026 from JISDOR as on the range board. BI's
  release sentences imply month-end levels that match SEKI within 0.03% for April and October 2026. The
  June release implies 17,866 for the end of May against SEKI's 17,789, a gap of 0.43%. The release probably
  quotes a different market rate. The gap is kept in the model file and the page uses SEKI.
- "About one time in five" is the board's own lognormal range, centred on 18,392 with a twelve-month
  volatility of 6.01%. The probability of 17,500 or stronger in November 2027 is 20.4%. The page says the
  budget figure is a yearly average and the board's is a month end.
- The exhibits after Exhibit 9 were renumbered by two. The prose references were renumbered with them.

The trace script now has 258 claims and 0 untraced numbers. Lint is clean, the site check passes, 179 tests
pass, and the preview at desktop and phone width shows no clipped or colliding labels, no horizontal scroll
and no console errors.

Not verified: the 2027 budget assumptions still come from Media Keuangan, not the law text. The 10-year
yield is press only.

## 20. Independent read of the section 05 policy part and the fixes (8 December 2026)

A fresh Claude subagent with no part in the writing reviewed sections 05 and 08 against the primary pages. It
was not Codex. It checked 61 of the 66 new prose figures at source, reran the freeze script (same output,
all input hashes match) and the trace script, and found the exhibit renumbering correct. Its verdict was pass
with fixes. Every finding below was applied. The January 2025 cut was re-read on the BI-Rate table before
it went in.

Mistakes, stated plainly:

- The BI-Rate history started at 21 May 2025 and missed the cut of 15 January 2025, from 6.00% to 5.75%,
  inside the exhibit's own window. The page said BI cut four times by 100 basis points. It cut five times by
  125 basis points, the same size as the rises since, and the step line now starts at 6.00%.
- The robots sub-heading said robots are "mostly in factories". The IFR counts far more consumer robots, so
  that was wrong. It now says factory robots are mostly in China, which is what the IFR figures show.
- The BI paragraph called the rupiah's bad case a 1 in 20 year. Section 09 builds its bad case on the 1 in 10.
  The sentence now just points to section 09.
- "Growth is the furthest from the record" did not name a yardstick, and against the latest readings it is
  not true, since inflation is about as far off. The sentence now says growth has the least history behind
  it, and the Exhibit 10 title now names forecasts for 2027 as the yardstick.
- The 9 June meeting was called an extra meeting. BI holds a weekly board meeting every Tuesday. The page now
  calls it a weekly board meeting between the monthly ones, and the holds are "seven monthly meetings".

Sources and wording:

- The 10-year yield now cites Kontan only, as one day's reading (7.72% on 4 November) against a yearly
  assumption. Bisnis is not on the house list of outlets and gave no as-of date, so its 7.59% is kept in the
  data file as not used.
- The oil sentence and the Exhibit 10 footnote now say the budget's price is the ICP and the readings are
  Brent, so the comparison is rough. The footnote now lists the EIA as a source of readings.
- The inflation target is now the government's, which BI aims for, as every BI release says.
- The Exhibit 11 footnote now says changes to November mix SEKI's middle rate and JISDOR.
- Inflation below the band in early 2025 is now mentioned, down to −0.09% in February 2025.
- The OJK sentence now says the frozen and returned amounts are separate items, and that Rp9 trillion is the
  latest loss total we found in an OJK release, not the last one OJK published.
- The humanoid comparison now says what is counted: industrial robots installed for each full-size humanoid
  sold.

Checks after the fixes: the trace script has 258 claims and 0 untraced numbers, with new checks for five
cuts, the January to September span, equal cuts and rises, and the early 2025 months below the band. The
freeze script reproduces the model. Lint is clean, the site check passes, 179 tests pass, and the preview at
desktop and phone width shows no clipped or colliding labels, no horizontal scroll and no console errors.

Not verified: the EIA's $86.0 was not re-read in the November STEO by the reviewer. SEKI month-end levels were
not re-read on SEKI by the reviewer. CPI for January, February and June 2025 rests on the SEKI index, because
those BPS release titles were not in the pages read. The budget law text and Nota Keuangan were not opened,
so whether the 2.5% inflation assumption is a yearly average or a year-end figure is not confirmed. OJK
releases for January to April, June and July 2026 were not searched for a newer loss total.

## 21. Section 06 commodities, our forecasts and the map of Indonesia (8 and 9 December 2026)

Data. `scripts/outlook-2027-freeze-commodities.py` builds `outlook-2027/data/models/commodities.json` from the six World Bank monthly series in the frozen series file (World Bank CMO monthly file, updated 2 December 2026) and from the INSG (13 October 2026), ICSG (14 October 2026) and WGC (Gold Demand Trends Q3 2026) figures in `facts-2026-12-07.json`. INSG balances: 116, 299, 19 and 70 thousand tonnes for 2024 to 2027.

Forecasts. `scripts/outlook-2027-commodity-forecast.py` writes `commodity-forecast.json`. Four standard methods (drift, AR on log changes with BIC lags, real price mean reversion deflated by CPI lagged one month, twelve month momentum regression) against no change, monthly origins from January 1985 (coal 1990) to October 2025, targets the next and following calendar year averages. Rule: MSFE ratio below 1 and Diebold-Mariano t below −1.96 with HAC lags equal to the horizon. None passed for any commodity at either horizon. Bands are the 10th to 90th percentiles of no change's own errors, with a real time band check from 2000.

Map of Indonesia. `scripts/outlook-2027-build-map.mjs` writes `map-indonesia.json` from the Natural Earth outlines already in the repo. Sources, each read by Claude: BPS palm oil 2024 table (updated 27 August 2026), Katadata on coal by province, FCX, AMMAN, bp Tangguh, and the IMIP, IWIP, Badan Geologi and ESDM pages inherited from the nickel study (re-read 9 December 2026). Bontang LNG was dropped because no primary page could be opened (esdm.go.id refused navigation, minerba.esdm.go.id was under maintenance).

Mistake, stated plainly. The Katadata coal article was labelled 8 December 2026. That was the day it was read. It was published on 9 July 2026 (`article:published_time` 2026-07-09 12:24). Fixed in the build script and data file. The province split (East Kalimantan 368 Mt, South Kalimantan 237 Mt) rests on that one reputable outlet, which the map footer names.

## 22. Independent read of section 06 and the fixes (9 December 2026)

A fresh Claude subagent with no writing context reviewed section 06 (not Codex). It checked 77 figures and confirmed 76, found no P1, and reproduced every published ratio, DM statistic, band check, range and probability with its own numpy implementation. It could not run our script itself because its environment had no statsmodels. Fixes made:

- Katadata date corrected to 9 July 2026 (above).
- The sentence that no dated source explains the energy rise contradicted the section's own source. INSG's October release says "The conflict in the Middle East has pushed up energy prices" (checked in the PDF with PyMuPDF). The page now cites that and says no source singles out European gas or Australian coal. ICSG mentions the conflict only as a risk to its projections, so it is not cited for prices.
- Gas and coal definition changes disclosed under Exhibit 17 and in the method text, read from the World Bank file's Description sheet: European gas is the Dutch TTF only from April 2015 (an import border price with a spot component from April 2010, excluding the UK from June 2000 to March 2010). Australian coal is a futures price from February 2022, a spot price from 2015 and a 6,300 kcal price from 2002 to 2014. Palm oil also changes definition several times, which the method text now notes in general terms.
- Exhibit 16 title now says no method "reliably" beat no change. "Leaves out changes in stocks nobody reports". Trend "since 1960, coal since 1970". Table header compares with January to November 2026. FCX note says "province of Papua" as the page does. Read dates added to the four inherited map sources.
- The real price method took yearly inflation twelve rows back, which crossed the missing October 2025 CPI. It now works by date. The rerun left `commodity-forecast.json` unchanged.
- Not done: copper context on ICSG's October 2025 deficit forecast (press reports only, not ICSG's own release) and moving the April copper balance of 96 into the facts file. Both are P3.

## 23. Map of the United States and the road through 2027 (9 December 2026)

Map. `scripts/outlook-2027-build-map-us.mjs` writes `map-us.json` from the same Natural Earth outlines. They carry no state borders and no lakes, so the Great Lakes are not drawn, and the footer says so. Every site was read by Claude on 9 December 2026 on the company's own page:

| Site | Source | What it supports |
|---|---|---|
| Microsoft Fairwater, Mount Pleasant, Wisconsin | Microsoft On the Issues, 18 September 2025 | Location, "the world's most powerful AI datacenter" |
| Meta, Richland Parish, Louisiana | Meta Data Centers page | Announced December 2024, 5 gigawatts for Hyperion, more than $50 billion in Louisiana |
| Amazon Project Rainier, St. Joseph County, Indiana | aboutamazon.com Project Rainier article | One of the Project Rainier sites |
| Google, Armstrong and Haskell Counties, Texas | blog.google, 14 November 2025 | $40 billion in Texas through 2027, new campuses in both counties |
| TSMC, Phoenix, Arizona | pr.tsmc.com news 3358, 4 December 2026 | Groundbreaking of the fifth Arizona fab |
| Samsung, Taylor, Texas | Samsung Austin Semiconductor release, October 2026 | Construction progressed through 2025 |
| Micron, Clay, New York | Micron release, 16 January 2026 | $100 billion, up to four fabs |
| Micron, Boise, Idaho | micron.com Idaho page | Two leading-edge fabs, ID1 under construction |
| SK hynix, West Lafayette, Indiana | SK hynix Newsroom, 28 August 2026 | Groundbreaking 27 August 2026, over $4 billion |

Coordinates are the town or county named in each release, to about a tenth of a degree. The trace script checks each prose figure against the note copied from the release. The statement that none of the memory plants on the map is producing yet rests on the three Micron and SK hynix pages above, each describing construction or a groundbreaking.

Road through 2027. `outlook-2027/data/road-2027.json` lists the dates that test this outlook. Every stop repeats a trigger or call already on the page, except MSCI's decision. MSCI release of 15 October 2026, read by Claude on ir.msci.com on 9 December 2026: "MSCI will announce its final decision by the end of June 2027" and the existing freeze stays in place. The section 01 narrative uses only figures already traced elsewhere on the page plus that MSCI date. The 30 April 2027 feedback deadline in the MSCI consultation paper was not reopened, so it is not used.

Not verified. The US outline is low resolution. The Adoption card in section 08 is still pending.

## 24. US map: lakes and state lines (9 December 2026)

The owner approved downloading two Natural Earth 1:50m files on 9 December 2026. Both came from naciscdn.org, the host naturalearthdata.com links to, into `Downloads/natural-earth-50m`:

| File | Version | SHA256 |
| --- | --- | --- |
| ne_50m_lakes.zip | 5.0.0 | f28d42c286d96b57a17aac2cbeb432f8c65532c20063495711fbc64e24666df3 |
| ne_50m_admin_1_states_provinces_lines.zip | 5.1.0 | 464e762020d198257a07f5f62eb7cbfc287fccbc0a6db788d8068b49844d951e |

`scripts/outlook-2027-build-map-us.mjs` now reads both with its own small shapefile reader. It keeps every lake that reaches the crop (69 named lakes, the Great Lakes among them) and the boundary lines whose ADM0_A3 is USA. The lakes sit on the coarser 1:110m country outline, so a shore can be a few map units off the coast line. State lines are clipped to the country outline when drawn. Every site centre was tested and none falls in a lake. Fairwater is about 2 map units from the Lake Michigan shore, which fits Mount Pleasant's distance from the lake. The map footer no longer says the outlines lack lakes and state borders.

Still low resolution: the country outline itself stays at 1:110m.

## 25. Copper context and the April balance (9 December 2026)

Both P3 items from section 22 are done.

- The April 2026 copper balance of 96,000 tonnes is now fact `icsg.balance.2026.april`. Its check is ICSG's own October 2026 sentence, "slightly higher than the 96,000 tonnes anticipated at the Group’s April 2026 forecast", found in the saved PDF. `freeze-commodities.py` reads it from the facts file instead of a typed number.
- ICSG's October 2025 forecast. icsg.org still refused connections, and the Internet Archive was not used. The figure therefore rests on one reputable outlet, Reuters (Andy Home's column of 27 October 2025, read on its MINING.COM republication on 9 December 2026), and the page names Reuters. The column says ICSG then expected 2026 refined production to "fall short by 150,000 metric tons", against a 209,000 tonne surplus in April 2025. Fact `icsg.balance.2026.oct2025`, value −150,000. The excerpt checked by `verify-facts.py` is saved as `reuters_icsg_2025-10-27.txt` in the raw reports folder.
- The copper paragraph now says that for the first part of the year in which copper rose 21.2%, ICSG still expected 2026 to run short, and that it turned to a surplus in April. The old sentence read as if the rise had come only under surplus forecasts.
- The facts file grew to 121 facts. Its new SHA256 is recorded in `commodities.json` and `indonesia-policy.json`. Rerunning both freezes changed nothing else.

## 26. Adoption in section 08 (9 December 2026)

The pending Adoption card is replaced by a crayon picture, "Out of every 100", and three paragraphs.

Firms. `scripts/outlook-2027-freeze-btos.mjs` fetches the Census Bureau's Business Trends and Outlook Survey from its public API (no key, generic User-Agent) and writes `outlook-2027/data/btos-ai-2026-12-09.json`. It keeps the national rows only (no state, sector, metro area or size class) for the 84 two week periods from 11 September 2023 to 29 November 2026, the range of the Census release updated 3 December 2026. BTOS is an experimental data product, and the page says so. Checks on the pull:

- The same 81 national readings were pulled twice, once by Claude in the built-in browser and once by the script in Node. They match on every period.
- The national rows are the rows with every stratum empty. They carry the smallest standard errors in each period, as a national estimate should. We did not compare them with Census's National.xlsx, which would need a file download.
- Three periods from 6 October to 16 November 2025 have no data. The script lists them as missing.
- The question was reworded twice. First wording, "in producing goods or services": 11 September 2023 to 5 October 2025, from 3.7% to 10.0%. Second wording, "in any of its business functions": first data 17 to 30 November 2025 at 17.3%, last 5 to 18 October 2026 at 24.6%. Third wording, from 19 October 2026, calls AI "Super Intelligence or SI (formerly referred to as Artificial Intelligence or AI)" and gives wider examples: 24.2%, 25.0% and 24.6%. The latest period also gives 28.3% expecting to use it in the next six months. The page never joins readings across a change of wording. The picture compares the first and last readings of the second wording.
- The data rows of one period, 9 to 22 March 2026, print the first wording, while the API's question list for that period gives the second. Its 18.9% fits the second series, so the script takes each period's wording from the question list and records the mismatch.

Adults. St. Louis Fed Real-Time Population Survey, from the series already frozen on 7 December: 44.6% of working-age adults used generative AI in July 2024 and 60.8% in July 2026. Use for work was 45.2% in April and 40.5% in July 2026. FRED gives no error margins for these readings, and the page says one fall is not yet a trend.

Picture. `drawTally` in `crayon-map.js` draws two ten by ten grids. Shares are rounded to whole dots: 17 and 25 firms, 45 and 61 adults. Checked at desktop and phone width and in dark mode, with no clipped labels.

Not done. We did not search for an official Indonesian survey of AI use by firms, so the page makes no claim about Indonesia here.

## 27. Stance: from neutral to a base-rate lean (9 December 2026)

The draft called both markets neutral because none of eight models beat its simple rule. That misread
our own test. For direction the simple rule is a market's record of up years, and that record is not
50:50. Calling the year neutral put a coin flip in place of the rule we could not beat.

`scripts/outlook-2027-stance.mjs` now tests the record against a coin flip, one calendar year at a time,
using only earlier years (expanding window, 10 years before the first scored year). Score: Brier.
Test: Diebold and Mariano with the Harvey, Leybourne and Newbold correction, t with n − 1 df. Full-sample
shares carry a Wilson 90% interval and an exact one-sided binomial test. Output:
`outlook-2027/data/models/stance.json`.

| Market | Up years | OOS years | Brier skill vs 0.5 | HLN t | p |
| --- | --- | --- | --- | --- | --- |
| S&P 500 (Dec avg to Dec avg) | 101 of 154, 1872 to 2025 | 1882 to 2025, 144 | 8.3% | 2.45 | 0.015 |
| Nasdaq (Dec close) | 40 of 54, 1972 to 2025 | 1982 to 2025, 44 | 21.8% | 1.83 | 0.074 |
| IHSG (year end) | 26 of 38, 1988 to 2025 | 1998 to 2025, 28 | 8.3% | 0.63 | 0.535 |

Rule (same as every model here): the record earns a say only if it beat the coin flip out of sample.
Confidence is moderate only if p < 0.05, else low. A market of two indices takes the lower confidence.
Result: Wall Street leans higher, low confidence (S&P moderate, Nasdaq low). Jakarta leans higher, low.

Checked independently with scipy and statsmodels in the outlook venv: skill, t, p, Wilson bounds and binomial p match
to four decimals. Not done: the range board still has no drift (it starts at today's level and measures
spread only), so its median does not carry the 65.6% to 74.1% odds. The page says so in section 01.

## 28. Copy pass and one model file (9 December 2026)

Read the whole page and rewrote stock patterns: "So" openers, "X, not Y" reveals, quotable one-liners
("The spending is real", "A surplus forecast is not a price forecast"), and lines repeated across
sections. Numbers unchanged, checked by the trace script (353 claims, 0 untraced). The thirteen model
files are bundled by `scripts/outlook-2027-bundle-models.mjs` into
`outlook-2027/data/outlook-2027-models.json`, which the page loads. `tests/outlook-2027-models.test.mjs`
checks the bundle against every model file.

## 29. Range board centred on the stance (9 December 2026)

The board used to sit at today's level while section 01 leaned higher, so the page gave two answers.
Now `scripts/outlook-2027-stance.mjs` writes a `board` block and `scripts/outlook-2027-garch-ranges.py`
centres each board range with a log drift of sigma × Φ⁻¹(p), where sigma is the board's own spread and
p the tested base rate of up years. The board's chance of a rise then equals the stance odds exactly
(the trace script checks this). A market gets a drift only if two out-of-sample tests both favour it:
the base rate beat a coin flip (Brier), and the historical mean log change beat zero drift (squared
error, the Goyal and Welch prevailing mean, HLN-corrected Diebold and Mariano).

| Series | p (up years) | Mean log change, se | OOS R² vs zero, t | Board drift | Median vs latest |
| --- | --- | --- | --- | --- | --- |
| S&P 500 | 65.6% | 4.72%, 1.44 | 5.2%, 2.23 | 6.02% | +6.2% |
| Nasdaq Composite | 74.1% | 9.85%, 3.35 | 13.0%, 1.28 | 13.88% | +14.9% |
| Nasdaq 100 | 82.1% (32 of 39) | 13.29%, 4.57 | 6.7%, 0.36 | 21.58% | |
| IHSG | 68.4% | 12.24%, 5.91 | 7.5%, 0.40 | 10.75% | +11.4% |
| Dow, rupiah | none | | | 0 | 0 |

Why not the mean itself as the drift: the IHSG's mean carries 1988 (+269.48%) and has a standard error
near six points, and at the board's one-year spread it would put the chance of a rise far above the
record's. Matching the probability keeps the two on one number. The Dow has ten years in the frozen file,
too few to test, so it keeps no drift. GARCH ranges (next12m) are unchanged and stay zero mean.

Knock-on changes, all recomputed by `scripts/outlook-2027-scenarios.py`: bad cases (S&P 500 −12.4%,
Nasdaq −12.8%, IHSG −16.5% at the 1 in 10), the IHSG 10% fall call (31.9% to 17.1%), the scenario
paths, and the history tally. With the board centred higher, history beats its bad tail more often:
the Nasdaq fell past the 1 in 20 in 7 of 54 years and the IHSG in 4 of 38, more than twice the implied
rate, and the 1 in 10 broke in 8 and 5 years. The page says so in section 09.

## 30. Cover (9 December 2026)

The owner approved a crayon block cover on 9 December after five rejected drafts. It is drawn in code
with no image model: `scripts/covers/outlook-2027/outlook-2027-crayon.js` with `engine.js`, and the title
layout in `cover.html`. The range bars in the art are read from `garch-ranges.json` and
`oil-forecast-test.json` at render time, not typed. Files: `assets/img/research/covers/outlook-2027-art*.webp`
(no lettering, for the library card) and `outlook-2027-cover*.webp` (full cover with title and deck), with
the record in `outlook-2027-art.json`. Not yet wired into `research-art.js`, which keys covers by catalogue
id. That waits for the catalogue entry at publication. If the board numbers change after the refreeze, the
art should be rendered again.

## 31. Print edition (9 December 2026)

The owner asked for a tidy print file with the cover first. `scripts/outlook-2027-print.mjs` builds
`outlook-2027/longhand-outlook-2027.pdf` from the page itself, so it carries the same frozen figures. It
opens the page in headless Edge in print media at the A4 text width, prints once, finds the page each section
starts on, numbers the contents page, prints again and checks nothing moved, then PyMuPDF adds the cover as an
unnumbered first page with bookmarks and document details. Layout: A4, the opener and range board on page one,
a contents page, each section on a new page, prose in two columns, exhibits full width, a running footer with
the draft notice and page number. The interactive number tables and the "still to come" boxes are left out of
print. Rerun the script after any change to the page or the refreeze.

The first build showed the board's three value columns too narrow at 665 px, so the 90th percentile
values ran off the right edge. That also happened on screen at tablet widths. The columns now take at least
180 px and are spaced evenly. Checked: every page rendered and looked over as a contact sheet, pages 1 to 3
and the scorecard at full size, the board values in the file match the page, and the desktop board after the
change. Not checked: printing on paper.

## 32. US industries in section 07 (9 December 2026)

Source. The owner allowed the download on 9 December. From the Kenneth R. French Data Library:
`12_Industry_Portfolios_CSV.zip` (built from the 202610 CRSP database, monthly July 1926 to October 2026,
annual 1927 to 2025, zip SHA-256 3b8d703f...2e7c) and `Siccodes12.zip`, the industry definitions (SHA-256
d801141a...9fff). Both were saved to their own new folder and read with Python in isolated mode by
`scripts/outlook-2027-freeze-french.py`, which writes `outlook-2027/data/french-industries-2026-10.json`
with the zip and CSV hashes. The detail page says each stock is assigned by four digit SIC code at the end
of June. These are SIC industries, not GICS sectors, and their returns include dividends. We found no free
GICS sector history, and the page says so.

Model. `scripts/outlook-2027-us-industries.py` writes `models/us-industries.json`, now the fourteenth file
in the bundle. It loads `momentum()` and `nw_t()` from the Jakarta script, so both markets use one rule:
Moskowitz and Grinblatt (1999), six months ranked, top three less bottom three, six months held,
overlapping portfolios averaged. Check: French's annual rows 1927 to 2025 against the compounded monthly
rows, largest gap 0.044 points. Windows: the whole record from June 1927, the months since publication
(August 1999, Journal of Finance 54(4)) and Jakarta's window from July 2019. The year to next year rank
link uses all 98 pairs with no threshold. Results: since 1927, 0.264% a month, t 2.83. Since publication,
0.348%, t 1.80. Jakarta's window, 0.454%, t 1.07. Year to next year link 0.058, t 1.83. 2025 against 2026,
−0.007. The page takes the weaker reading and makes no US industry call, the same rule as for Jakarta.

Self audit, not an independent reviewer. A separate numpy script written from scratch, sharing no code
with the model, recomputed from the raw CSV: every 2026 return, the 2025 against 2026 link, and the three
momentum means and t statistics. All matched. The trace script now carries 375 claims, with checks that
fail if the leaders, losers, worst reversal pair, windows or signal change. Exhibits 20 and 21 are new, so
the later exhibits moved up two numbers. The frozen data date now reads 7 to 9 December, because the BTOS
file (read on 9 December, before this change) and the French file are from 9 December.

## 33. Scorecard: stock ratings and theme reports (9 December 2026)

The owner said to go on with the grading. No file was downloaded. Prices were read on 9 December in the
built-in browser, each inside a page of its own site, and typed into
`outlook-2027/data/scorecard-ratings-2026-12-08.json` with the source of every number.

| Stock | Source | Price at call, checked | Close 8 Dec |
| --- | --- | --- | --- |
| ADRO | IDX GetStockSummary, Close | 2,740 on 3 Sep, matches the report | 2,590 |
| INET | IDX GetStockSummary, Close | 290 on 25 Sep, matches | 172 |
| Micron | Nasdaq historical quotes | report printed US$1,050, rounded from closes of 21 and 22 Sep. Nasdaq: 1,043.96 on 21 Sep, 1,096.16 on 22 Sep. We grade from the printed figure | 665.15 |
| SK hynix | SK hynix IR share price tool (Euroland), daily view | 1,840,000 on 22 Sep, matches | 1,270,000 |
| Samsung Electronics | Samsung IR share price tool (Euroland), daily view | 276,500 on 22 Sep, matches | 187,000 |
| NVIDIA | Nasdaq historical quotes | 210.96 on 23 Oct, matches | 129.86 |
| TSMC ADS | Nasdaq historical quotes | 406.13 on 30 Oct, matches | 337.64 |

KRX's data portal now needs a login and Naver is blocked in the browser, so the Korean closes rest on one
source each, the companies' own IR price pages. Each matched the reference price printed in The Memory War.

Rule, no threshold added: the sign of each report's own rating key. A BUY or HOLD is right so far if the
8 December close is above the price at the call, a SELL if below. Every key makes a BUY positive and a SELL
negative. The one HOLD, Micron, was defined in The Memory War as 0% to 25%. NVIDIA's key puts HOLD at minus
15% to plus 15%, but no NVIDIA HOLD was issued. All targets are twelve months, so the grades are interim.

Price change only. Dividends checked: Samsung's Euroland total return marks a dividend on 29 September with a
factor of 1.016883, which makes its fall 31.23% instead of 32.37%, and the page says so. Micron US$0.15 (ex
14 October) and NVIDIA US$0.25 (ex 2 December) are each under 0.2% of the call price. Nasdaq returned no TSM
dividend rows and ADRO dividends were not checked. IDX corporate actions show no split, bonus or rights issue
for ADRO or INET in their windows, only small INET warrant exercises. IDX began returning 429 after the first
batch of daily requests, so the full ADRO and INET paths from 19 October to 7 December were not read. The
page therefore makes no claim about when INET first crossed its target. TSM's first close at or below
US$351 was 20 November, from the Nasdaq path stored in the data file.

Result: all seven rated stocks are below the call price. Right so far: INET and TSM, both sells, both past
target on 8 December. Wrong so far: ADRO, NVIDIA, Micron, SK hynix and Samsung.

Theme and macro reports. Eight since 24 September. Read for a forward call:

| Report | Call we can grade | Finding |
| --- | --- | --- |
| Dovish or Hawkish (24 Sep) | Table 6 put the Fed's follow-up hike at the 27 and 28 October meeting. The report said to watch the long end, not the policy rate | FRED DFEDTARL and DFEDTARU stay at 3.75 and 4.00 at every month end from September to the last daily value, 6 December. DGS10 month ends 5.29 (Sep) and 4.94 (Oct). IHSG 6,071.138 on 30 Sep to 5,057.05 on 30 Oct, minus 16.70%, from the weekly editions. VAR residual correlations, 10-year with IHSG 0.115, US shares with IHSG 0.366 |
| The Memory War (23 Sep) | Three ratings | In Table 2 |
| The Power Behind AI (24 Sep) and its checkpoint (9 Oct) | None. The page says it is not a recommendation | No grade |
| AI Runs on Power and Water (5 Oct) | None. Conditional scenarios | No grade |
| Higher Yields, Uneven Effects (8 Oct) | None. It says a broad downturn from the repricing is not established and lists what to check | No grade |
| Coal Still Burns (9 Oct) | None. Conditions for turning more constructive or more cautious, no stock rating | No grade |
| More Nickel (15 Oct) | None. An opinion that the next phase needs a tougher measure of success | No grade |

The October yield comparison describes one month and is not a test. The page says only that the
long-end claim did not hold in October and that the section 04 model gives the 10-year a weaker link than
US shares.

Checks: `scripts/outlook-2027-scorecard.mjs` grades the ratings from the data file and fails if a call price
does not match its source without a note. The trace script now carries 420 claims, with guards for "all
seven fell", "only the two sells right", "roughly a third each", the TSM date and the Fed range. Table 2 is
new, so the prediction log is now Table 3. Self audit only.

## 34. Scorecard: did any price reach its target, and why the buys failed (9 December 2026)

The owner asked whether any price passed its target from the date each report was released, and for the
wrong calls to be explained: an error in the sums, or a risk. No file was downloaded.

Daily paths. `outlook-2027/data/scorecard-paths-2026-12-08.json` holds the daily high, low and close of all
seven stocks from the call date to 8 December, read on 9 December inside each source's own page: Nasdaq
historical quotes (NVDA, TSM, MU), IDX GetStockSummary one day at a time (ADRO, INET, 69 sessions each, now
complete, with no 429 this time at about 2 seconds between requests), and the Samsung and SK hynix Euroland IR
tools in their daily view over one custom range (52 sessions each). The rows were typed from the browser
output, so every series was checked against sums of high, low and close computed in the source page:

| Series | Rows | Sum of highs | Sum of lows | Sum of closes | Source sum |
| --- | --- | --- | --- | --- | --- |
| NVDA | 32 | 5,624.004 | 5,363.3371 | 5,471.37 | match |
| TSM | 27 | 10,296.4564 | 9,891.3694 | 10,038.76 | match |
| MU | 56 | 49,712.3184 | 47,187.3791 | 48,400.41 | match |
| ADRO | 69 | 174,790 | 169,310 | 171,900 | match |
| INET | 69 | 16,664 | 15,537 | 15,996 | match |
| SK hynix | 52 | 73,485,000 | 69,036,000 | 70,937,000 | match (source page to 7 Dec plus the 8 Dec row) |
| Samsung | 52 | 11,678,050 | 11,080,800 | 11,342,500 | match (same) |

Window. Sessions after the call price date and on or after the catalogue date in `reports/reports.js`:
ADRO 3 Sep, The Memory War 24 Sep, INET 27 Sep, NVDA 25 Oct, TSM 1 Nov. No Korean rows exist for 24 and 25
September, so the Korean window starts on 28 September. The catalogue dates differ from the dates printed on
two reports (NVDA 23 Oct, The Memory War 23 Sep). We use the catalogue date because that is when readers
could see the call.

Result, intraday. No buy or hold touched its target. Closest: Micron, best high US$1,108.72 on 25 Sep, 12.74%
short of US$1,250. Samsung and ADRO never closed above the call price after release. SK hynix did once, 2 Oct,
by KRW 1,000. NVDA closed above US$210.96 in its first four sessions (26 to 29 Oct) only. Both sells went
through: INET traded at Rp174 all day on 19 Oct (high, low and close 174), 17 closes at or below Rp175 since.
TSM missed by US$0.19 on 5 Nov (low 351.1911) and US$0.14 on 19 Nov (low 351.1362), traded through on 20 Nov
(low 318.481), five closes below US$351. TSM closed above the call price once, 11 Nov at US$413.35. The first
draft said 5 November was the nearest miss. The trace guard caught it, and the copy now gives both days.

Arithmetic. Recomputed from the printed inputs: NVDA target equals its base case US$285 (35.1% over
US$210.96). The Memory War weights 25, 50, 25 give US$1,250, KRW 390,000 and KRW 2,587,500, which the report
printed as KRW 2,600,000 (upside +41% on the rounded figure, 40.6% on the unrounded). ADRO 3,354 over 2,740 is
22.4%. The models were not rerun. No arithmetic error found in what could be checked.

Why, with sources:

| Call | Finding | Source |
| --- | --- | --- |
| NVDA | Q3 FY27 revenue US$115.8bn against the US$108bn (plus or minus 2%) guidance in our report. Board investigation from 8 Nov, Huang resigned 11 Nov, reinstated 22 Nov, NT 10-Q 4 Dec citing material weaknesses in ICFR. The report's seven risks (page 15) cover customer returns, execution, competition, commitments, ecosystem assets, policy and discount rate. None covers key person or governance. Bear case US$182, first close below 5 Nov (ninth session after release), 8 Dec close 28.65% below it. Monte Carlo 92% above the call price (page 1) | SEC EDGAR: 8-K 0001045810-26-000082, 8-K 0001045810-26-000090, 8-K ex 99.1 0001045810-26-000088, NT 10-Q 0001045810-26-000095. Report PDF pages 1 and 15 |
| NVDA, 5 Nov fall of 9.26% | CNBC tied the chip sell-off to the Democratic sweep of Congress and data-center buildout fears. Single outlet, named in the copy | CNBC live blog updated 5 Nov 2026 4:18 PM EST, read through the web-fetch tool. Axios returned 403 |
| Memory trio | The Memory War page 18 calls an AI capex slowdown "the biggest single risk". Bears on page 17: MU US$600 (-43%), SK hynix KRW 1,150,000 (-38%), Samsung KRW 180,000 (-35%), timed to 2H27 and 2028, weight 25%. First closes below bear: SK hynix 6 Nov, MU 20 Nov, Samsung 23 Nov | Report PDF pages 17 and 18. Paths file |
| Memory trio, causes | 6 Nov: SK hynix -10.44%, Samsung -6.35% on the midterm result and data-center restrictions. 25 Nov: Samsung -9.87%, SK hynix -11.05% on AI spending sustainability beyond 2027 (quoted analyst). Samsung moves match Euroland closes | CNBC, 6 Nov 2026 (Lee Ying Shan, Jenny Lee) and 25 Nov 2026 (Lee Ying Shan, Kai Nicol-Schwarz, Chloe Taylor). Single outlet. Bloomberg headlines on the same days seen in search only, not read |
| ADRO | IHSG 6,667.891 (3 Sep) to 5,352.618 (8 Dec), -19.73%. ADRO -5.47%. 16 Oct: ADRO -10.16%, IHSG -11.57% (5,863.78 to 5,185.105). No close above Rp2,740 since release. Thesis is the smelter ramp (pages 1 and 5). Q3 2026 accounts not yet checked against it, and the copy says so | IDX GetIndexSummary COMPOSITE. Paths file. Report PDF |
| Sells | INET through target on 19 Oct, the session after the IHSG fell 11.57%. TSM -10.78% on 5 Nov and -9.48% on 20 Nov, the days of the wider chip falls | Paths file |
| Updates | No later catalogue entry revisits any of the seven ratings (five reports). Weekly editions report NVIDIA's moves but publish no rating change. Correction from section 35: the 20 November weekly already tied NVIDIA's 14% fall to a reported SEC probe, citing CNBC | reports/reports.js, weekly/*.json |

Not used: low tier pages that came up in search (gurufocus, heygotrade, admiralmarkets, webtech360, tradingkey,
AOL, el7.ai and others), including a claimed Micron Taiwan fab suspension and a Reuters SEC probe report on 20
Nov, because no reputable page was read for either. The 20 November fall of NVIDIA (-14.01%) is therefore not
explained in the copy.

Checks: trace 495 claims, 0 untraced, with guards for every new claim (nearest misses, close counts, first
breaches of bear cases, weighted values, filing dates). Copy lint clean. Desktop 1280 and mobile 375: no page
overflow, Table 3 scrolls inside its box on mobile. Table 3 is new, so the prediction log is Table 4.

## 35. Independent review of section 02 and section 07, fixes, and print density (9 December 2026)

Reviewer: a longhand-fact-checker subagent with no part in the writing (not Codex). It stopped once on the
5-hour usage limit and was resumed after the reset. It rechecked all 98 cells of Tables 2 and 3 against
Nasdaq, Euroland (inside each page) and IDX GetStockSummary (18 of 138 ADRO and INET stock-days spot
checked), the IHSG closes, the SEC filings by accession, FRED, and every prose number in sections 02 and 07
with its own script. No price, target or percentage was wrong. Each finding below was reread by the writer
before any change.

| # | Finding | Checked by the writer | Change |
| --- | --- | --- | --- |
| P1 | Dovish or Hawkish was graded as failed on the rate call | `Dovish_or_Hawkish.pdf` p8 Table 5: "the Fed hikes again in October or December". The December FOMC decision is due 9 December, after the data close | Copy now says one claim failed (the long end) and the rate call is still open. Recorded in `reports.dovishOrHawkish` |
| P2 | "The shares fell for reasons our risk list did not contain" overstated it | Our own paths: first close below the US$182 bear case on 5 November (181.60), before the 8 November investigation. The report's p2 "what would make us wrong" names a hyperscaler capex cut | Copy now splits the fall: first leg on a listed risk, the rest (6 Nov close 186.64 to 129.86, −30.42%) alongside events the list did not cover |
| P2 | "The business did what we expected" | 8-K ex 99.1 (0001045810-26-000088), Outlook: Q4 FY27 GAAP and non-GAAP gross margin 71.0% to 72.0%. Report p1 and p2: Q3 guided at 74.0%, FY28 assumed 73.5%, margin short of 73.5% is a "what would make us wrong" trigger | Copy says revenue beat and the margin guide fell below the assumption |
| P2 | Memory bear cases were not built on an AI capex slowdown | `The_Memory_War.pdf` printed p18: "a bear case built around new supply arriving in 2028" | Copy says the named risk had no scenario |
| P2 | Causes rest on CNBC alone | 5 Nov: the reviewer read Dow Jones via Morningstar. The writer's fetch got 403, so it is not cited. 25 Nov: the "beyond 2027" line is a quoted analyst | Copy names the analyst quote. 20 Nov now explained: CNBC (John Melloy, 20 Nov 2026 6:53 PM EST) reported the 14% fall followed a Reuters report of an SEC probe into NVIDIA's accounting, read through the web-fetch tool. Reuters itself not read. Matches the 20 November weekly |
| P2 | "Every target is for twelve months" | ADRO PDF p1, p4, p5: fair value IDR 3,354, no horizon | Table 2 note corrected |
| P3 | INET "17 days since" counted 19 October | Paths: 17 closes at or below Rp175 including 19 October | "17 days, that one included" |
| P3 | Samsung "paid a dividend on 29 September" | Euroland marks the event on 29 September, total return factor from 30 September | "went ex-dividend" |
| P3 | Micron priced US$1,050 without a note | Memory War methodology note: rounded from US$1,040 to US$1,053. Nasdaq 1,043.96 (21 Sep) and 1,096.16 (22 Sep) | Table 2 note added |
| P3 | 92% read as a share price probability | NVDA PDF p1: 92% of simulated 12-month values above the price | Reworded |
| P3 | ADRO "mostly with the market" | −5.47% against −19.73%, no co-movement measured | "far less than the market" |
| P3 | Short of target undefined, risk list missed "ecosystem assets", November monthly not mentioned | NVDA PDF p15 lists seven risks. The November monthly is the 27 November edition in Table 1 | Table 3 note, full risk list, one sentence added |

Not verified by anyone: ADRO, Micron, NVIDIA and TSM dividends. A second source for the Korean prices
(KRX needs a login). The Reuters SEC probe report itself.

Trace: 505 claims, 0 untraced. New guards: Q4 margin guide below the FY28 assumption, the 20 November fall,
no session between 6 and 9 November, the Micron reference closes, the Dovish or Hawkish record.

Print density. The owner found the print edition loose. `scripts/outlook-2027-print-gaps.py` measures the
blank foot of each page and the tallest blank band inside the text area. Before: 46 pages, 15 flagged,
blank feet adding up to 8.9 pages, an 18 mm band on most pages. The band came from a screen rule setting
exhibits 56 px apart, which also applied in print. Changes, all print only: exhibits 16 px from the text,
headings hug their exhibit, sections run on under a heavy rule instead of each starting a page, multi-panel
exhibits may split between panels, long tables continue with a repeated header row and rows never split.
Edge in a fresh headless profile has no hyphenation dictionary, so justified prose printed with wide word
gaps. The print script now inserts soft hyphens from pyphen 0.19.0 (en_US patterns, three letters each side,
lowercase words of eight letters or more), installed in the venv and the user Python. After: 42 pages, blank
feet 6.5 pages, no inner band over 11 mm except next to the opening board and one wide chart. The remaining
gaps sit before charts that cannot split (maps, scatter plots).

## 36. Dividends in the rating windows and ADRO's third quarter accounts (9 December 2026)

No file was downloaded to disk by hand. SEC filings came through curl with a generic User-Agent. ADRO's
accounts were read inside an idx.co.id page: the submission's `inlineXBRL.zip` was fetched and unzipped in
the page (DecompressionStream) and its statements read as text. Opening the statement file itself in the
browser starts a download, so it was not opened.

Dividends, from the companies' own filings:

| Stock | Finding | Source |
| --- | --- | --- |
| Micron | US$0.15 declared 30 September, record date 14 October, paid 29 October. In the window, 0.014% of US$1,050 | 8-K 0000723125-26-000018, ex 99.1 |
| NVIDIA | US$0.25, record date 2 December, paid 23 December. In the window, 0.12% of US$210.96. The earlier US$0.25 had a record date of 10 September, before the call | 8-K 0001045810-26-000088 and 0001045810-26-000073, ex 99.1 |
| TSMC ADS | Q2 2026 dividend NT$7.0, ADS ex and record date 10 December 2026. Q3 2026 dividend NT$9.0, ADS ex 11 March 2027. None in the window to 8 December | 6-K 0001046179-26-000536 (board, 11 Aug) and 0001046179-26-000797 (board, 10 Nov) |
| ADRO | FY2025 final dividend, ex 28 April 2026, before the call. FY2026 interim cash dividend, cum 8 December, ex 9 December, paid 17 December. The 8 December close still carries it. None in the window | IDX GetCompanyProfilesDetail ADRO, Dividen table. The interim total is listed as 350,000,000 with no currency, so no per share figure is stated |

Nothing changes a grade. The Table 2 note now says Micron and NVIDIA paid under 0.2% of the call price and
that the ADRO and TSMC dividends go ex after our close. Recorded in `dividendsChecked` in the ratings file
and `reports.ADRO.dividend` in the paths file.

ADRO third quarter accounts. Interim consolidated statements to 30 September 2026, unaudited, US$ thousand,
submitted to IDX on 30 October 2026 (board statement 29 October). Inline XBRL notes 1617000 (revenue by
type), 1321000 (profit or loss) and 1510000 (cash flows):

| Line | 9M 2026 | 9M 2025 |
| --- | --- | --- |
| Aluminium sales | 522,411 | none |
| Mining product sales | 725,074 | 670,918 |
| Mining services | 623,046 | 645,929 |
| Revenue | 1,901,504 | 1,348,178 |
| Profit for the period | 606,651 | 332,515 |
| Payments for fixed assets | 131,091 | 562,614 |

Against the report (ADRO_Initiation_Report.pdf page 4 assumptions and page 5 triggers): use of the 500,000
tpa smelter 25% in 2026 and 70% in 2027, aluminium US$2,600 a tonne both years, 2026 capex guidance
US$400 million to US$420 million. The report prints US$910 million of smelter revenue for 2027, which is
500,000 x 70% x 2,600, so the same rule gives US$325 million for 2026. Nine months of aluminium sales,
US$522.4 million, are already above that full year figure. Fixed asset payments of US$131.1 million are 32%
of the guidance midpoint. The XBRL gives no tonnes, so the downgrade trigger in tonnes (use materially below
25% in 2026) cannot be tested and the page says so. The met-coal price trigger was not tested, because the
XBRL does not split mining product sales into volume and price.

Copy: the ADRO paragraph now says the accounts show the ramp running ahead of our case, that they are
unaudited and give no tonnes, and that the call is wrong on the price, not on the smelter. Trace guards: the
2027 rule reproduces the printed US$910 million, nine month aluminium sales above US$325 million, "about a
third" of guidance within four points, no aluminium sales a year earlier, the dividend dates, and Micron and
NVIDIA dividends under 0.2% of the call price.

Checks: trace 514 claims, 0 untraced (19 board values drawn by page.js). Copy lint clean. Scorecard script
unchanged (7 rated, 7 fell, 2 right). check-site passed, 181 of 181 tests. Print 42 pages, 12 flagged,
blank feet 6.1 pages. Self audit only, not reviewed by a second agent.

Still open: the December FOMC decision (announced 9 December at 2 pm Eastern, 10 December about 02.00 WIB,
after this entry), the refreeze with the December STEO (needs the owner's approval to download the file),
and the 4 December neutral call (graded after the 11 December weekly).

## 37. Refreeze with the December STEO (9 December 2026)

The owner approved the download on 9 December. `STEO_m.xlsx` was fetched from
https://www.eia.gov/outlooks/steo/xls/STEO_m.xlsx (1,097,176 bytes). Its Dates sheet reads "December 2026",
modelling completed 3 December 2026. The November file (1,096,645 bytes, modelled 5 November) is kept in the
raw folder as `STEO_m_prev.xlsx`.

Before changing anything, the freeze script was rerun on the unchanged raw folder: `series`, `daily` and
`steo-vintages` came out byte for byte identical to the committed files.

Script changes:
- `outlook-2027-freeze-data.py` reads the release month and modelling date from each STEO file's Dates sheet
  instead of a typed "November 2026", sets `forecastFrom` to the release month, and stores the release before
  it as `eia.steo.brent.prev` and `eia.steo.wti.prev`. Only those four series differ from the old file. The
  file name stays `series-2026-12-07.json`. Each STEO entry carries its own `readOn`.
- `outlook-2027-oil-forecast-test.py` takes the release label from the series, and takes the forecast for the
  latest complete month from whichever release was still forecasting it, here November's.
- `outlook-2027-freeze-policy.py` and `page.js` (numbers table under Exhibit 12) took the release name as
  typed text. Both now read it from the model. `page.js?v=2026-12-09s`.

| Brent, $/bbl | November STEO | December STEO |
| --- | --- | --- |
| November 2026 | 104 (forecast) | 95.66 (actual, matches FRED daily average 95.66) |
| December 2026 | 99 | 95 |
| December 2027 | 75 | 75 |
| 2027 average | 86.0 | 85.2 (85.1667) |
| 2027 band, 10th to 90th, from EIA past errors | 64.9 to 114.4 | 64.3 to 113.3 |

The backtest is unchanged (it uses only the 2011 to 2025 archive vintages, 54 Brent and 60 WTI releases). The
no change band, 72.4 to 128.1, is unchanged. The ICP checks still hold: $75 sits in the lower part of the EIA
band, at the bottom of the no change band, and equals the EIA's December 2027 value.

Reruns: oil-forecast-test, indonesia-policy (EIA 2027 value and label), scenarios (eia2027), then commodities
and stance, whose only change is the recorded hash of the series file. commodity-forecast is unchanged. The
policy model had recorded an older hash of `garch-ranges.json`, and its rerun records the current one. The
GARCH file itself is unchanged.

Copy: four mentions of $86.0 now read $85.2 (sections 01, 05 and 06), the Exhibit 12 legend and footer name the
December outlook, and the section 06 paragraph keeps November's $104 forecast against the $95.66 outcome, then
says the December outlook starts at $95 for December. Trace guards: December release, November forecast of
November, path starting in December 2026, and the $95 starting value. The board card on page 6 of the print
edition reads $85.2.

Checks: trace 515 claims, 0 untraced (19 drawn by page.js). Copy lint clean. check-site passed, 181 of 181
tests. Exhibit 12 checked in the browser at desktop width, no console errors, no page overflow. Print 42
pages, 12 flagged, blank feet 6.1 pages. Self audit only.

The Fed range is not refrozen yet. FRED DFEDTARL and DFEDTARU will be downloaded after the FOMC statement.

## 38. Handoff Part 2: the Fed and 4 December calls graded, 11 December fact checks (12 December 2026)

Run under `OUTLOOK-2027-HANDOFF.md`, Stage A Part 2. Downloads approved by the owner ("Ya, download").

### The Fed

- FRED `DFEDTARU` and `DFEDTARL` downloaded again on 12 December (105,162 bytes each). The upper limit moves
  from 4.00 to 4.25 and the lower from 3.75 to 4.00 on 10 December 2026. The earlier move, 3.50 to 3.75 up to
  3.75 to 4.00, is dated 17 September. The files read on 7 December are kept in `raw/fred/_read-2026-12-07/`.
- Federal Reserve statement and implementation note of 9 December 2026 (`monetary20261209a.htm`, sha256
  a645f4cb...aa8a, and `monetary20261209a1.htm`, sha256 750092f0...3e42): the Committee raised the target range
  by 1/4 point to 4 to 4-1/4 percent, statement approved by a 12-0 vote. Interest on reserve balances 4.15%,
  overnight reverse repo offering rate 4.0%, standing repo 4.25%, primary credit 4.25%, all effective 10 December.
- Before the swap, the freeze script was rerun on the unchanged raw folder: series, daily and steo-vintages came
  out byte for byte identical. After it, only `fred.DFEDTARU` and `fred.DFEDTARL` differ (December rows 4.25 and
  4.00, last daily 12 December). The script records `readOn: 2026-12-12` on those two series.
- Dovish or Hawkish called "the Fed hikes again in October or December, fed funds 4.00 to 4.25% by year end". It
  is graded right. The record is in `scorecard-paths-2026-12-08.json` (`decision`), and the section 02 paragraph
  now reads one right and one failed. The 3.75% to 4.00% range is kept only for 17 September to 9 December.
- The page quotes no Summary of Economic Projections and lists no administered rates, so the December SEP
  medians and the IORB, ON RRP and primary credit rates in the handoff are stored in the record and not printed.

### Oil: $85.2 or $85.00

The EIA's own 2027 Brent average is $85.00, printed in Table 2 of the December 2026 outlook (page 33 of
https://www.eia.gov/outlooks/steo/archives/dec26.pdf, sha256 c7ae559c...e2d5) and on page 3 as "$85/b in 2027".
The repo's $85.2 (85.1667) was the simple mean of the twelve monthly forecasts in `STEO_m.xlsx` (93, 92, 91, 90,
89, 87, 85, 83, 81, 79, 77 and 75). That is not the EIA's figure, so the copy was wrong to call it the EIA's
average. The EIA's quarters and years reproduce exactly when each month is weighted by its weekdays less US
market holidays that fall on a weekday: 1Q27 91.95, 2Q27 88.66, 3Q27 83.03, 4Q27 76.94, 2027 85.00, and for
history 1Q26 81.11 and 4Q26 105.15. That weighting is our reconstruction, not a rule the EIA states.

Fix: `scripts/outlook-2027-freeze-steo-table2.py` copies the crude rows of Table 2 into
`outlook-2027/data/eia-steo-2026-12-table2.json`. `outlook-2027-oil-forecast-test.py` takes the 2027 average from
it, keeps the simple mean as `eia2027MonthlyMean`, and stops unless the releases match and each printed 2027
quarter sits within $0.50 of its three months in the spreadsheet.

| | Before | After |
| --- | --- | --- |
| Brent 2027, EIA | 85.17 (simple mean) | 85.00 (Table 2) |
| Brent band, 10th to 90th, EIA past errors | 64.31 to 113.27 | 64.18 to 113.05 |
| Brent median, bias adjusted | 87.03 | 86.86 |
| WTI 2027, EIA | 79.00 | 78.85 |
| WTI band | 63.42 to 103.79 | 63.30 to 103.59 |

The backtest and the no change band (72.4 to 128.1) are unchanged. The ICP checks still hold. Copy: the four
mentions of $85.2 (sections 01, 05 and 06) read $85.00, and the scenario card prints two decimals.

Reruns: oil-forecast-test, indonesia-policy (`--write`, EIA value and input hashes), scenarios, commodities
(`--write`, series hash), stance (series hash), bundle. commodity-forecast was rerun too and its committed file did
not match its own script, even on the committed series file: 12 values of the "Real price reverts" method's
current forecasts (copper, gold, European gas, palm oil, nickel and Australian coal, both horizons) differ, the
largest nickel after the next year, 18,101.0 to 18,005.8 (0.53% lower). No chosen method changes. The file is
regenerated so that a rerun gives the same answer, as section 11 says.

### Dividends and ADRO

- Ex-dates against each rating window (call date to the 8 December mark): ADRO from 3 September, FY2025 final ex
  28 April (before) and FY2026 interim ex 9 December (after). Micron from 22 September, US$0.15 ex 14 October
  inside, 30 March and 6 July before. NVIDIA from 23 October, US$0.25 with record date 2 December inside, 11 March,
  4 June and 10 September before. TSMC ADS from 30 October, 17 March, 11 June and 16 September before, 10 December
  after. Nothing changes the grades, which use price change only. The Table 2 note now says TSMC's dividend went ex
  on 10 December.
- ADRO is marked "supported, with the ramp-up not yet complete". Not added: the nine month revenue, profit and
  segment figures (the page already carries aluminium sales from the XBRL), the analyst estimate of about 146,000
  tonnes (one analyst via one outlet, and the copy says the accounts give no tonnes), and the press and broker
  risks on ADMR and coal volumes, which were not checked against primary sources in this pass. No EBITDA is stated.

### The week to 11 December and the 4 December call

- Source: the owner's `ws_261211.pdf` (IDX Weekly Statistics, December 7-11, 2026, sha256 2632b422...d40f), read from
  rendered pages. Closes 5,357.995, 5,352.618, 5,262.599, 5,312.355 and 5,194.490 (page 1 chart labels at 300 dpi),
  week 4.00% lower with a low of 5,189.997 and a high of 5,420.570 (page 1 table), net foreign selling Rp3,346.1bn
  against Rp1,407.26bn (page 2), SMC Composite 3.23% and LQ45 3.86% lower (page 7). JISDOR from BI, read 12
  December: 18,404, 18,380, 18,391, 18,387 and 18,423. The record of 18,431 on 3 December stands.
- The handoff marked the 10 December close as derived and foreign flow as not found. Both are printed in the IDX
  weekly file, so the file values are used.
- Rule (Table 1): a neutral call has no direction and is judged by its own triggers. The 4 December edition kept
  the positive trigger and moved the negative one to "a close below 5,338.457, giving back this week, with a new
  JISDOR record". The IHSG closed below 5,338.457 on 9, 10 and 11 December, but JISDOR peaked at 18,423, below the
  record. Foreign investors sold. Grade: neither trigger fired. Next week 4.00% lower. The prose says plainly that
  the call missed the fall. Of the other signposts in Exhibit 21, only the foreign flow line for turning negative was
  met. The path that fits the week is The selling returns, all but its rupiah sign.
- `outlook-2027/data/ihsg-week-2026-12-11.json` holds the week, and the scorecard script reads its close for the
  last edition only after checking that it starts from that edition's close. Four of nine directional calls and the
  13.32% fall from 25 September to 4 December are unchanged.

### Labels and checks

Data freeze dates read 7 to 12 December 2026 in the page meta, section 11, the page footer and the print footer.
`page.js?v=2026-12-12a`. Trace: 527 claims, 0 untraced, 19 drawn by page.js. New guards cover the Fed path and
record, the Table 2 average, the 4 December triggers and the week to 11 December. Copy lint clean. check-site
passed, 181 of 181 tests, changed JSON parsed. In the browser at desktop width: Table 1, the Exhibit 12 numbers
table ($85.00, $64.18 to $113.05) and the scenario card show the new values, no console errors, no page overflow.
Print 43 pages (42 before, the extra one from the new paragraph), 14 flagged, blank feet 7.1 pages. Self audit only.
