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

## 2. Data still to collect (free primary sources)

Nothing below has been downloaded yet. Each download needs the owner's go-ahead.

| Data | Source | Use |
| --- | --- | --- |
| US macro, yields, inflation, jobs, credit spreads | FRED | Fed, rates and recession sections |
| S&P composite since 1871, earnings, CAPE | Robert Shiller, Yale (`ie_data.xls`) | Valuation base rates and long return distributions |
| US industry returns since 1926 | Kenneth French Data Library (industry portfolios) | Sector base rates. Not GICS, so this must be stated |
| Equity risk premium, sector multiples | Aswath Damodaran, NYU | Valuation context |
| Recession probability, ACM term premium | Federal Reserve Bank of New York | Recession and 10-year sections |
| Monthly commodity prices since 1960 | World Bank Pink Sheet (`CMO-Historical-Data-Monthly.xlsx`) | Oil, coal, nickel, gold, copper |
| Energy projections | EIA Short-Term Energy Outlook tables | Oil scenarios |
| Global growth and inflation projections | IMF World Economic Outlook database | Global section |
| Supply chain pressure | NY Fed GSCPI | Global section |
| Indonesia | BI SEKI and JISDOR, BPS, Kemenkeu APBN 2027 | Indonesia section |
| IHSG and IDX-IC history | IDX statistics files from the owner | IHSG and sector models. Waiting on the owner |
