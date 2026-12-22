## Marked against history {deck=Model validation: walk-forward test, correlations and sensitivity} {tag=Longhand Quant} {icon=magnifier} {from=Second revision, replaces "Better than a coin flip?"}

:::lede
We tested the forecasting method on years it could not see. It has no demonstrated edge. On the S&P 500, the US 10-year yield and Brent from 2018 to 2026, the published consensus beat a no-change forecast, clearly so for the S&P 500. Neither the consensus nor our correction of it beat the plain historical range by a margin we can rely on. The band odds we derived from history ran about six points too high when tested the same way.

The first edition proposed this test and did not run it. It was also wrong on four other points, set out below.
:::

:::keyfigures
- −0.07 | Skill of our correction step against the raw consensus, 2018 to 2026 (95% interval −0.20 to 0.06)
- 33% and 27% | Band odds the rule stated, and the share that came true, tested forward from 2008
- 34 of 71 | Calls set by analyst judgment. The 37 model-derived calls count as about 21 independent bets
:::

### What the first edition got wrong

1. It said Longhand had no earlier published forecasts, and it proposed a backtest on the sources' past forecasts without running one. We ran a backtest of that kind. Longhand's own record is small, and the next section sets it out.
2. It gave each of 17 framework targets odds of 50% to 55% on narrow grading bands. Ten years of history put the odds of those bands between 13% and 65%. The 12 December audit then widened the bands to fit the odds, which repaired the wrong thing. The original bands are back and 15 odds are lower.
3. It said every probability comes from one model. Of the 71 calls, 34 are analyst judgment set directly. The other 37 are model-derived, and 16 of those rest on inputs that are themselves judgment.
4. It said the model's cluster count was honest at an effective 51.3 independent bets. That count treats the 34 judgment calls as independent by construction. The 37 modelled calls count as about 21 bets, and the 12 AI calls as 4.8.
5. It gave one copper event two odds, 65% in prediction X5 and 50% in the framework target. Both now read 35%.

### What was tested

The test walks forward through time. At each past month the method sees only data published before that month, and only the errors of forecasts whose target date had already passed. The forecasts come from the Philadelphia Fed's Livingston survey (S&P 500, from 1990) and Survey of Professional Forecasters (10-year yield, from 1992), the Fed's Summary of Economic Projections (from 2015) and the EIA's Short-Term Energy Outlook (Brent, from 2012). We compare four things: the historical range of outcomes, a no-change forecast, the published consensus, and our method, which corrects the consensus by its own past mean error.

Timing is handled the same way for every method. Each sees data through the month before the forecast date. The range and no-change benchmarks are measured from the last observed month to the target, so they carry that extra month of horizon. Fed projections are matched to the month of the meeting that published them. Nothing is scored against a month that had not finished on 30 November 2026.

Only the mechanical part of the model can be tested. Scenario weights, index bases and judgment probabilities have no earlier forecast to be tested against. The simulation is not the weak point, since its 200,000 draws hold noise to about ±0.1 points per probability. Longhand has a small record of another kind. Of the 9 weekly directional calls since 25 September, 4 were right, no better than a coin. Of the 7 stock ratings, 2 were right by 8 December on the sign of the price change. Neither record tests the inputs of this model.

Skill is the drop in the continuous ranked probability score (CRPS) between a benchmark and a forecast, as a share of the score of the historical range. Zero means no gain. A positive number means the forecast did better.

| Test years 2018 to 2026, three long series | Skill gain | 95% interval |
|---|---|---|
| Consensus against historical range | 0.01 | −0.11 to 0.13 |
| Consensus against no change | 0.14 | 0.05 to 0.23 |
| Our method against historical range | −0.07 | −0.17 to 0.03 |
| Our method against no change | 0.07 | −0.05 to 0.18 |
| Our method against consensus | −0.07 | −0.20 to 0.06 |

:::footnote
277 forecasts. Intervals resample whole target years. Adding the Fed's projections (38 more forecasts on three series with only a few years of errors) raises our method's gain over the historical range to 0.12 (0.01 to 0.27). On 2008 to 2017 our method scored below the historical range (−0.09, interval −0.13 to −0.04).
:::

The pooled result hides three different stories.

{{fig s1-skill | Philadelphia Fed Livingston Survey and Survey of Professional Forecasters, EIA Short-Term Energy Outlook, scored by Longhand · forecasts for 2018 to 2026 || Data in s1_skill.csv}}

Only one of the nine intervals excludes zero: consensus S&P 500 forecasts beat a no-change forecast. On the 10-year yield the consensus is better than no change but not clearly. On Brent it is no better than assuming nothing happens.

Our correction step helped a little on the S&P 500 and hurt on the other two, and no interval excludes zero. The harm is visible at 12 months. The corrected Brent forecast scored 0.15 below the historical range, while the uncorrected one scored 0.04 above it. Correcting by past errors carried the 2014 to 2016 oil crash into later years. The 10-year yield did the same thing (−0.17 against 0.09).

### Original bands, lower odds

The first edition gave each of the 17 framework targets odds of 50% to 55% on a narrow grading band, whatever the market. That was a template. Over the last ten years the share of 12-month moves that stayed inside those bands, centred on their median, ran from 13% for coal to 65% for the Japanese 10-year yield.

The 12 December audit widened the bands to fit the odds. We withdraw that. The original bands return, and the odds fall to what the last ten years give, rounded to the nearest 5 and never raised above the stated figure. The changes are in the updated record of 14 December. Two of them moved again on 19 December, the US 10-year yield from 35% to 30% and Brent from 20% to 25%, because those targets are graded on the close and the first pass had used monthly averages.

{{fig s1-moved | Longhand framework targets in the first edition and the updated record. OECD, World Bank, FRED, EIA and TWSE histories to Nov 2026 · updated record of 14 to 19 Dec 2026 || Data in s1_band_odds.csv}}

The Japanese 10-year yield (history 65%) and USD/IDR (history 61%) keep their stated odds of 55% and 50%. The Fed funds and MSCI calls are not price ranges and are unchanged. The frozen original record is untouched.

We then tested the rule as it would have been used. At each month from 2008 it took the previous 120 twelve-month moves, set the odds, and checked the next twelve months. The odds were too high. They averaged 33% and 27% came true.

{{fig s1-calibration | Longhand walk-forward test of the band-odds rule on the same histories · odds set each month from 2008 || Data in s1_calibration.csv}}

The first edition named overconfidence as its main risk, and said that odds half as sharp as stated would score no better than a coin flip. The band rule shows the pattern. From its lowest group to its highest, the odds the rule gave rose from 17% to 79% while the share that came true rose from 21% to 53%, about half as far.

The gap is widest at the top. On 14 of the 17 targets the odds ran high, among them Taiwan (39% against 20%), Korea (30% against 16%), copper (35% against 20%) and coal (27% against 11%). On three they ran low: USD/IDR, India and the euro area. We did not re-tune the odds on this result. Each target has about 18 independent years of tests, which is too few to tune 17 odds one by one. Read the odds in the updated record as upper estimates. The history behind most targets is smoother than the closing levels they are graded on. Only the US 10-year yield, Brent and TAIEX are month-end closes. The rest are monthly averages from the OECD, the World Bank or FRED, which move less than a closing level and so push the odds up.

:::footnote
Overlapping monthly origins are heavily correlated, so the cases overstate the evidence.
:::

Two framework targets repeat a prediction made elsewhere in the book. The Brent target now carries 25% (50% in the original) and the Brent prediction E8 carries the same 25% (40% in the original). Copper did not match. The copper prediction X5 gave 65% in the frozen original and 60% in model v1.1 on 12 December. The framework target gave 50% in the original. Both grade the same event, a close within 10% of $12,800. The model behind X5 uses a spread of 0.12 in log terms, narrower than the 0.19 that copper's own 12-month moves have shown over the last ten years. The Brent spread (0.31) is also narrower than its last ten years (0.41). We measure both spreads from the model's 80% range. The history-based 35% for copper is the safer reading, so the updated record has set X5 to 35% since 20 December. The frozen original keeps its figure.

### Are the bases optimistic?

Every regional base sits above its probability-weighted level. That alone does not show bias, because a most likely outcome sits above the mean when the large risk is on the downside. Against each market's own history the picture is mixed.

| Market | Base move | Weighted move | Share of past 12-month periods at least as strong as the base |
|---|---|---|---|
| Japan | +12.4% | +8.1% | 40% |
| Taiwan | +19.5% | +16.0% | 24% |
| Korea | +14.5% | +8.6% | 37% |
| China | +8.9% | +6.3% | 35% |
| India | +7.1% | +5.5% | 51% |
| Euro area | +4.1% | +1.8% | 59% |

The bases for Japan, Taiwan, Korea and China sit above those markets' median 12-month moves (6.6%, 9.8%, 5.8% and −0.6%). The weighted levels are at or below each market's average 12-month move, except Taiwan's (16.0% against 11.5%). The stated bear weights of 20% to 30% are higher than the historical frequency of a fall that deep in every market. Consensus S&P 500 forecasts were on average too low from 2018 to 2025, and the index finished below forecast in 3 of 16 of those years, 19%.

:::footnote
Index histories are OECD monthly share prices in local currency (Japan, Korea, China, India, euro area) and TAIEX month-end closes. They are proxies for TOPIX, KOSPI, CSI 300, Nifty 50, STOXX 600 and TAIEX, so the shares are indicative.
:::

### What moves together

We tested each link on 12-month changes from 1990, and kept it only if the interval excluded zero and the sign held before and after 2013.

| Link | Correlation | Verdict |
|---|---|---|
| China demand and copper | 0.39 | Holds, and rises to 0.52 in stress |
| China demand and nickel | 0.39 | Not stable: −0.03 since 2013 |
| China demand and chip sales | 0.09 | Not at the same time. It holds with a six-month lag (0.34) |
| Oil and US inflation | 0.69 | Holds |
| Oil and the Fed funds rate | 0.23 | Holds, weakly |
| AI capex and chip sales | 0.68 | Only one regime of data (since 2016) |
| AI capex and data-centre financing | Not estimable | The financing data cover only the current build-out |
| El Niño and Indonesian and Malaysian palm output | −0.59 | Holds |
| Dollar and emerging Asian currencies | 0.49 | Holds |
| Fed funds and the dollar | 0.04 | No link |
| Oil and the dollar | −0.47 | Holds, and runs against the model's assumption |

Model v1.1 assumes the dollar rises with US rates (0.30) and with high oil (0.10). History supports neither. We left the model as published, because a version with measured links would move published probabilities. The dollar base has its own treatment in "Who pays for the machines".

We then ran all 71 calls under four assumptions. A keeps the added factors independent. B uses only the links that hold. C uses stress-period values. D ties every factor to one bad-world factor with joint extremes. Expected hits stay at 40.0 to 40.1 of 71 in all four. What changes is how the calls fail together, and the count of independent bets shows it. A count of 71 would mean no call tells us anything about another. A count of 1 would mean all 71 move as one.

{{fig s1-bets | Longhand model v1.1, rebuilt for the correlation test of Dec 2026 · 200,000 simulated years per scenario || Data in s1_bets.csv}}

The first edition's count of 51.3 overstated the spread of risk. Our rebuild gives 50.5 with independent factors. That count includes the 34 judgment calls, which are drawn independently by construction. The 37 modelled calls count as 20.8 bets, 19.5 under stress and 17.7 in the extreme case. The 12 AI calls behave like 4.7 to 4.8 bets under every scenario, and in about 24% of simulated years four or fewer of them come true.

No single probability moves by more than 1.4 points under B, 3.4 under C or 11.4 under D (copper). In the worst tenth of the D worlds, expected hits fall from 40 to 36. The odds of big-four capex above $950bn fall from 65% to 14%, copper inside its band from 65% to 15%, and TSMC growth above the threshold from 56% to 13%. The odds of a BI-Rate hit rise from 52% to 96%, a CRWV fall from 59% to 87% and a hyperscaler capex cut from 28% to 72%. The copper figures are the model's own. The updated record carries 35%.

:::footnote
Scenario D is an assumption for stress testing. The other three leave the model's structural link between the Fed path, oil and AI in place. The first edition's model printed 51.3 independent bets for all 71 calls and model v1.1 prints 50.4. Our rebuild of v1.1 gives 50.2, and its call probabilities match the model's to within 0.46 points.
:::

### What would reverse a conclusion

For twelve conclusions in the book we found the setting at which each one reverses. Six of them reverse only when a scenario weight moves by 20 points or more.

{{fig s1-reversal | Longhand model v1.1 and the framework scenario tables, sensitivity test · market levels of 10 to 11 Dec 2026 || Data in s1_reversal.csv}}

Copper and capex also reverse if every scenario value is a few percent lower. The other conclusions turn on a level, a multiple or a drift.

| Conclusion | It reverses if |
|---|---|
| Copper ends 2027 above today's $12,270 | Every copper case is 4% lower |
| Big-four capex of $950bn or more is likelier than not | Every capex case is 5% lower |
| Nickel is unlikely to touch $17,000 | The nickel base is 6% higher |
| The S&P 500 rises on consensus earnings | The multiple on latest full-year earnings falls 14.5%, from 19.5 times to 16.7 times (11 December) |
| The S&P 500 is likelier to rise than fall (range board: 66%) | The yearly drift falls from +6.0% to zero or below |
| The Nasdaq is likelier to rise than fall (range board: 74%) | The yearly drift falls from +13.9% to zero or below |
| IHSG is likelier to rise than fall (range board: 68%) | The yearly drift falls from +10.8% to zero or below |
| The rupiah averages below Rp19,000 in 2027 | A dollar shock of 5.75 standard deviations, and 17 for Rp20,000 |

The first edition's sensitivity test shifted the scenario weights and left the distributions unchanged. The level assumed in each scenario matters more than its weight. Moving every case by 10% changes the odds on capex, data centres, copper and nickel by about 15 to 53 points. Moving a driver weight by 15 points changes them by about 13 points at most. The rupiah estimate hardly responds to the dollar: the model needs a dollar shock of 5.75 standard deviations to average Rp19,000.

### Model or judgment

Of the 71 calls, 34 are analyst judgment set directly. The other 37 are model-derived: 21 from a sourced central estimate with an error spread, and 16 (six scenario calls and ten market calls) simulated from inputs that are themselves judgment. The first edition's line that every probability comes from one model was wrong. "Every call, on the record" lists every call, and "How a probability is made" describes how a probability is made. The 15 framework targets whose odds we reset come from ten years of each series, so the updated record labels them model-derived and not analyst judgment.

### What we could not get

We found no free archive of past consensus forecasts for non-US indices, copper, nickel or currencies, so those series were tested against history only. Past futures curves, which would give a market benchmark, were not obtained. The official series used as last known values are the latest revisions rather than first releases. The link between AI capex and the cost of data-centre financing cannot be estimated from one regime of data. "Who pays for the machines" covers the financing itself.

The judgment inputs cannot be tested before December 2027. To test them, the register needs, for each future call: the date, the information used, the probability, a benchmark probability fixed on the same day, and the outcome. The benchmark should be the historical range or the market price. "Ready to be graded" sets out how the register will be kept.
