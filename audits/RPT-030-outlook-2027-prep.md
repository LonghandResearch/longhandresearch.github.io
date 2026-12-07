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

The owner said to go ahead with the background work. Raw files sit outside the repo in the session scratchpad. `scripts/outlook-2027-freeze-data.py` turns them into `outlook-2027/data/series-2026-12-07.json`: 66 monthly series, each with its source, URL and unit. A rerun rebuilds it from the raw files.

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

## 3. Data still to collect

| Data | Source | Use |
| --- | --- | --- |
| Indonesia | BI SEKI and JISDOR, BPS, Kemenkeu APBN 2027 | Indonesia section |
| IHSG and IDX-IC history | IDX statistics files from the owner | IHSG and sector models. Waiting on the owner |
| AI market data | WSTS, SIA, IEA Energy and AI, Census construction spending | AI section |
| Robots, cyber crime | IFR World Robotics, FBI IC3 report | Frontier section |
