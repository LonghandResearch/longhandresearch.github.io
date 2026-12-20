# Stage 3 report: global equity valuation and expected returns

First run 14 December 2026, revised 19 December 2026 after an independent review (see RUN-1-SUMMARY). Draft chapter: `chapters/stage3-valuation.md`. Code: `outlook-2027/quant/models/valuation.py` and `extract_jpm_ranges.py`.

## 1. What was added

- One table for eight markets: forward and trailing P/E, earnings yield, 15-year range and average, P/BV, ROE, dividend yield, consensus and Longhand EPS growth.
- Return decomposition, weighted, bull and bear returns in local currency and US dollars, and three readings of downside.
- A currency base for every market (fix F7), shown beside bank forecasts.
- Each stance tested under three US cases and two currency bases (six cases), with break levels for Japan's overweight, the euro area's neutral and the bear weights at which the Japan and Taiwan overweights stop beating the stand-in.
- S&P 500 and IHSG calls (fix F1) in `audit/forecast_register_additions.csv`, scored by `score_register.py` beside the original.
- Indonesia: budget stress against the 3% ceiling, Danantara, export duties, household consumption and the rupiah at 20,000 and at the level the dollar path implies (fix F9).
- Oil bases compared, with the latest spot print (fix F5).

## 2. What was corrected

| Item | Was | Now |
|---|---|---|
| US and IHSG start dates (review) | S&P 500 from 7,406 (3 Dec) and IHSG from 5,394 (30 Nov), while every other market was measured from 9 to 11 Dec | Both restarted at the 11 Dec closes of 7,066.17 and 5,194.49, with the board's own 10th, 50th and 90th percentile ratios. Bases are 7,504 and 5,784 |
| R2-US and R2-ID calls (review) | Bases 7,865 and 6,007 | 7,504 and 5,784, with the odds unchanged at 25% and 15%. Re-dated 19 December |
| US case for the stance test (review) | Two cases | Three, adding the first edition's published level held (13.7%) |
| Stance counts (review) | "Four cases" | "Six cases". India's underweight is right in 6 of 6 and the original neutral in 2. The euro area's original underweight is right in 5 of 6 and the updated neutral in 4 |
| Taiwan bear-weight break (review) | 57%, the weight at which the weighted return reaches zero | The overweight stops beating the stand-in at 25% to 46%, against our 20%. For Japan 31% to 56%, against 25% |
| Korea multiple (review) | "About 2.8 times 2027 earnings, below any forward multiple in 15 years" | Withdrawn. J.P. Morgan's 3.0x is already on 2027 earnings. The 5,800 base is 3.4 times consensus 2027 earnings and 4.0 times ours. "Multiple change" is defined as price over the latest full-year earnings |
| Indonesian 10-year yield (review) | 7.72% (Kontan, 4 Nov) | 8.01% on 11 Dec (ADB AsianBondsOnline). Budget stress recomputed: extra deficit Rp93tn, 135tn and 325tn |
| Rupiah at DXY 105 (review) | Hard-coded 19,100 | Computed: 18,500 moved by the measured sensitivity gives 19,055, exactly the top of the USD/IDR band |
| Export duties (review) | "Mostly palm oil" | Removed. Quoted as Rp26.8tn, 19% below the 2026 outlook of Rp33.1tn (DDTC) |
| Brent and EIA (review) | "On the same basis they are close at year end" | The bases differ: front-month futures against EIA spot. EIA's spot was $101.36 on 8 December against a front-month of $84.90 on 11 December. Stated as not comparable |
| Energy subsidy claim (first edition p.36) | "Within budget" | No source found. The claim is removed. The budget's $75 is below both price paths |
| Currency base (review) | "The first edition set no currency base" | The first edition converted every region at the median of the MUFG, OCBC and Scotiabank forecasts. That is the banks base. We add a base tied to our own dollar path |
| Valuation table (review) | No trailing P/E or earnings yield | Both added, with the P/BV source labelled (MSCI 30 Nov against J.P. Morgan 11 Dec) |
| China row (review) | MSCI China only | Footnote for the graded CSI 300 (China A): 11.7x forward, 42% of its range |
| Downside proxies (review) | Not disclosed | Disclosed. The euro-area series ends in January 2026 |
| S&P 500 forward P/E in the sensitivity (review) | 17.5x (4 Dec) | 16.7x (11 Dec) on 2027 earnings, 19.5x on 2026 earnings. Flat price needs a 14.5% fall in the multiple on latest full-year earnings |
| CAPE (second review) | 38.3, 98th percentile, at the 3 Dec price | 36.6 at the 11 Dec close, 96th percentile |
| Brent spot gap (second review) | "$16 above" | About $16 above, with the dates stated as different (spot 8 Dec, front-month 11 Dec) |
| Lede (review) | "Japan and Taiwan lead" and "Korea needs a multiple lower than any in 15 years" | Japan and Taiwan stay ahead in every case but by only about two points on consensus US earnings. The Korea claim is gone |

## 3. Which original conclusions changed

- No stance changed and no stance update was appended. Japan and Taiwan overweight hold in all six cases. India underweight (12 December) holds in all six, and the original neutral fails in four.
- The euro area is a split decision, five of six for the original underweight and four of six for the updated neutral. The 12 December move to neutral is slightly less supported than what it replaced. We flag it and leave the record as it was, because the answer turns on EUR/USD.
- Japan's overweight depends on the yen: it fails above USD/JPY 162 on our US range, 157 if the first edition's US level holds and 153 if US earnings match consensus.
- Korea and China neutral miss only on our currency base with consensus US earnings.
- The S&P 500 range implies the multiple falls about 9% if consensus earnings arrive. The first edition's US chapter did not say this.
- The Indonesian budget's own sensitivities put the 2027 deficit at 2.7% to 2.9% of GDP on our oil paths, and 3.6%, above the 3% ceiling, in the stress case.

## 4. Which data remains unavailable

- Long histories of forward P/E or CAPE outside the US: not found on a free basis (tried JPX, TWSE, J.P. Morgan AM). The position in a 15-year range is shown instead and is not a percentile.
- Consensus targets on a common basis for all eight indices: not collected.
- A clean Indonesian dividend yield: MSCI's 8.5% and J.P. Morgan's 9.2% look inflated by one-off payments.
- Indonesia's official 2027 net bond issuance and the budget sensitivities: taken from press reports of the budget documents, one outlet each.
- December 2027 Brent futures: not found, so oil is not compared on a futures basis.
- The definition of J.P. Morgan's forward P/E in the guide: taken as price over 2027 consensus earnings and not confirmed.

## 5. Which assumptions remain uncertain

- The currency bases follow a dollar model that explains little. The bank forecasts are shown beside them because the euro and won results turn on the choice.
- The ACWI stand-in is the US weight plus a simple average of six markets. It is not the index.
- Brent's 2027 average assumes a straight path from the 11 December close to $76.
- The US and Indonesian ranges are built from each index's own history, not from valuation.
- The 15-year ranges are read from the vector drawing in J.P. Morgan's guide. Every latest value matched the printed label.
- The PDF is not stored in the repository because of its terms. Its SHA-256 is recorded with each figure.
- The Indonesian budget stress takes the oil price as a stand-in for the Indonesian crude price.

## Notes for Stage 8

- The published book (`outlook-2027/book/md/n02.md`, lines 401 and 408) carries the Korea text with the 2.8x multiple. Replace it with the corrected reading.
- The copper close within 10% of $12,800 now carries 35% on both X5 and the framework target (row U074). Check that the book text for X5 says 35%.
