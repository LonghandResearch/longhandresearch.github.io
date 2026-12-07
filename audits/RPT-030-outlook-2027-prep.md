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

- We were cautious for eight weeks running while the market alternated up and down, so we missed every rebound: +4.90% after the 16 October crash, +5.82% in the week to 13 November and +3.73% in the week to 27 November.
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
| SEKI tables 3_3, 5_1, 5_9, 5_40, 8_1, 9_8 (xls) | Bank Indonesia, Statistik Ekonomi dan Keuangan Indonesia | IHSG monthly (2010 on), current account (quarterly), reserves, USD/IDR, CPI, BI and Fed policy rates |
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
| IHSG, LQ45, IDX30 and IDX-IC history | IDX statistics files from the owner (Fact Books, monthly statistics) | IHSG and sector models. Waiting on the owner |
| APBN 2027 macro assumptions | Budget law or Nota Keuangan 2027 (Kemenkeu) | Indonesia section |
| Indonesia GDP | BPS, or SEKI tables 7_x | Indonesia section |
| JISDOR daily | bi.go.id in the built-in browser | Rupiah section, if the SEKI monthly series is not enough |
| SIA monthly semiconductor sales | semiconductors.org (the news URL returned 404) | AI section, monthly pulse |
| Indonesian cyber figures | BSSN, OJK | Frontier section |
| Commodity balances | LME, World Gold Council, INSG (nickel), ICSG (copper) | Commodities section |
| FOMC decision and December SEP | Federal Reserve, after 9 December | US rates section |
