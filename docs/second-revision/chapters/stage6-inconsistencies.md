## Loose ends, tied {deck=Inconsistencies of the first edition, resolved} {tag=Longhand Quant} {icon=magnifier} {from=Second revision, Stage 6}

:::lede
Eight points in the first edition were flagged as inconsistent or thinly supported, and a set of numbers did not agree from one chapter to another. We checked each against its source. The dollar's 105.5 and 101 are two dates and not a contradiction. Tokyo Electron's target is not a split error, because the split is already in the price. The odds on rates and the dollar had no stated reason, and history does not back the 55% base weight on rates. No call, probability or stance changes.
:::

:::keyfigures
- 5 for 1 | Tokyo Electron split on 1 Oct 2026. Its 8,220 yen price, 8.48 times book and 14,800 yen target are all on the new share count
- 4.3% | Fall in the dollar index implied by 105.5 now and a base of 101 at end-2027
- 34 of 71 | Calls whose probability is analyst judgment. The first edition's own scorecard labels exactly these 34
- 118 | Numbered sources in the revised book. 36 are press or secondary reports
:::

### The dollar, 105.5 and 101

The dollar index was 105.5 on 11 Dec, and our end-2027 base was 101. They are a date apart, so they do not contradict each other. They imply a fall of 4.3%. What the first edition did not do was support the 101. Stage 2 rebuilt the path from rate gaps and the Fed's balance sheet and put the base at 105, with an 80% range of 97 to 114 and a 26% chance of 101 or lower. The dollar index was 106.3 on 18 December.

The 101 matters because the emerging-market calls lean on it. At 105 the rupiah reaches the top of its call band, and a dollar at 109 breaks most of them. Stage 5 measured the link. A 1% rise in the dollar index goes with a 0.53% rise in the rupiah price of a dollar and a 1.44% fall in the IHSG, and the dollar index together with the 10-year real yield explains about a fifth of their quarterly moves (R-squared 0.21). The frozen record keeps 101, and the updated record carries 105.

### Two sets of odds, one reason each

The house view gives every target a low, a base and a high case. Rates use weights of 20%, 55% and 25% for the Fed, the US 10-year, the Bund and the JGB. The dollar, the rupiah, Brent and gold use 20%, 50% and 30%. The first edition gives no reason for the difference. We did not find one in the model files either, so we describe what the files show and what history says.

What the files show is this. The cases for the Fed funds rate and the US 10-year are evenly spaced around the base, 0.50 and 0.65 points either side, and the Bund and JGB cases are uneven by 0.1 and 0.2 points. In the model the Fed weights are the starting point and move with the oil and AI states, to 21%, 54% and 26% after simulation. The dollar has no states of its own in the model. It is a factor tied to the Fed state and to oil. Its cases are 5.0% below the base at the low end and 7.9% above it at the high end, and its weights match Brent's.

Each distribution was then set against history. The bins are cut halfway between neighbouring cases, and the test uses the last 120 twelve-month changes.

| Series | Stated low, base, high | History: low, base, high | Base share from today's level |
|---|---|---|---|
| Fed funds upper bound | 20, 55, 25 | 37, 20, 43 | 16 |
| US 10-year | 20, 55, 25 | 38, 41, 22 | 18 |
| German 10-year | 20, 55, 25 | 26, 45, 29 | 41 |
| Japan 10-year | 20, 55, 25 | 7, 65, 28 | 65 |
| Dollar index | 20, 50, 30 | 35, 48, 18 | 31 |

:::footnote
The first history column treats the base as the median outcome, the reading most favourable to the call. The last column asks whether history can carry the series from today's level to the base. Data: outputs/stage6/distribution_check.csv. The dollar uses an advanced-economy index as a proxy for the DXY.
:::

For rates, a 55% base is more than history supports on three of the four series. The Fed's own December projections sit closer to it. Nine of the 18 participants, or 50%, put end-2027 at an upper bound of 4.75%, which is our base. Eight, or 44%, put it at 5.00%, and one at 3.75%. No participant is at 4.25% or 5.25%, and our 5.25% high case is above every dot. The dots are not probabilities, but they do not support 25% on a case no participant holds. For the dollar, a base weight of 50% is close to what history gives if 101 is the median, but not if the starting point is today's 105.5. We keep the weights as the record and label them analyst judgment. The updated record already carries 45% on the dollar after Stage 2.

### Tokyo Electron

The first edition printed a price of 8,220 yen, a forward multiple of 14.5 times and a consensus target of 14,800 yen, and noted that the target looked inconsistent and might reflect a split. Tokyo Electron did split, one share into five, effective 1 Oct 2026. Its 8,220 yen is the post-split price, since 8,220 yen over its book value per share of 969.57 yen gives the 8.48 times book that the table printed. A pre-split price would give 42.4 times. The 14,800 yen target is on the same basis, and 14,800 times five is 74,000 yen before the split.

So the target is not a basis error. It is 80% above the 27 Nov price, and on 18 December the mean target of 21 analysts was 14,329 yen, with a range of 9,000 to 19,800. The first edition's 14.5 times is close to the multiple on earnings for the year to March 2028, which is 15.0 times, within 3.4%, and well below the 21.2 times on the year to March 2027. We could not reproduce 14.5 from the vendor's own forward multiple, which reads 17.75 at 8,606 yen and would be 17.0 at 8,220. At 14,800 yen the market would pay 27.0 times the 2028 estimate. Two analysts cut targets in December, SMBC Nikko and Morgan Stanley, which also moved to Hold. Bernstein's entry reads 79,300 to 16,300, which mixes share bases, since 79,300 over five is 15,860. We keep the number in the table as a consensus figure and do not use it as a return estimate. Japan stays overweight, and the sector table already rates semiconductor equipment neutral.

### Taiwan and Korea, stock by stock

The first edition said forward multiples and targets for the Taiwan and Korea stocks were not found. These are consensus earnings and targets as S&P Global Market Intelligence shows them on 18 December, set against the 11 December close.

| Stock | Close, 11 Dec | EPS growth, 2027 | P/E on 2026 | P/E on 2027 | Mean target | Above close |
|---|---|---|---|---|---|---|
| TSMC | NT$2,010 | 35.5% | 18.2 | 13.4 | NT$3,423 | 70% |
| MediaTek | NT$3,485 | 111.5% | 47.7 | 22.5 | NT$6,126 | 76% |
| Delta Electronics | NT$955 | 58.4% | 25.2 | 15.9 | NT$2,142 | 124% |
| Hon Hai | NT$206 | 25.9% | 10.4 | 8.3 | NT$337 | 64% |
| ASE Technology | NT$490 | 59.7% | 23.1 | 14.4 | NT$830 | 69% |

| Stock | Close, 11 Dec | EPS growth, 2027 | P/E on 2026 | P/E on 2027 | Mean target | Above close |
|---|---|---|---|---|---|---|
| Samsung Electronics | 175,900 won | 58.8% | 3.7 | 2.3 | 422,389 won | 140% |
| SK hynix | 1,165,000 won | 47.7% | 3.2 | 2.2 | 2,719,845 won | 133% |
| HD Hyundai Electric | 511,000 won | 31.1% | 21.2 | 16.1 | 802,682 won | 57% |
| KB Financial | 143,400 won | 6.9% | 7.6 | 7.1 | 215,000 won | 50% |
| Hyundai Motor | 271,500 won | 11.8% | 7.6 | 6.8 | 476,369 won | 75% |

TSMC, the largest weight in the TAIEX, trades at 13.4 times 2027 earnings, close to the 12.9 times that J.P. Morgan shows for Taiwan on 11 December. The consensus targets sit 50% to 140% above the close for all ten names. The Taiwan targets sit 64% to 124% above the close in a market that closed 23% below its September month-end, so we treat them as a record of what analysts expect and not as a return forecast. The two Korean memory makers trade at about 2 times 2027 earnings.

Two more points on the list were closed. HDFC Bank's multiple, which the first edition took from a lower price, is 16.4 times the year to March 2027 and 14.2 times the year to March 2028 at the 11 December close. Its price rose from 692.80 rupees on 23 Oct to 862.10 on 4 Dec. Schneider Electric's target no longer looks inconsistent. The mean of 23 analysts is 315.18 euros against 230.80 on 18 December. The first edition printed 323.48 euros, marked check, beside a price of 220.20 on 27 Nov. That is the same price basis, so no split is involved, and today's mean is 2.6% below the printed target.

### Independence of China demand, El Niño and MSCI

The model treats China demand, El Niño strength and MSCI Standalone as unrelated to the three drivers and to each other. Stage 1 measured 11 pairs that involve China demand or El Niño. Nine show no link. Two do. China demand moves against the dollar, at −0.38, and El Niño moves against oil, at −0.28. MSCI Standalone cannot be tested, because it is one decision due by 30 June 2027.

The published model also differs from the text. It ties China demand to the AI state at 0.30, an assumption. The measured link is 0.09, with an interval of −0.06 to 0.36, so 0.30 is inside the evidence but not found by it.

What matters is whether any of this moves a call. Nine calls load on these three factors. We ran them with no links, with the links that pass Stage 1's rule, with El Niño and oil added, and under the stress and extreme scenarios.

| Call | First edition | v1.1 | No links | Historical links | Plus El Niño and oil | Stress | Extreme |
|---|---|---|---|---|---|---|---|
| X5 copper in band | 65 | 60 | 65.0 | 63.8 | 63.8 | 62.0 | 53.6 |
| X6 nickel peak | 25 | 25 | 22.7 | 24.1 | 24.1 | 24.8 | 26.3 |
| X8 palm oil price | 65 | 65 | 66.8 | 66.3 | 67.0 | 66.3 | 67.7 |
| E7 coal demand | 65 | 65 | 66.3 | 66.3 | 66.3 | 62.9 | 74.6 |
| I9 BI-Rate | 50 | 50 | 51.8 | 51.6 | 51.6 | 51.6 | 51.7 |
| M5 banks lag the index | 60 | 65 | 63.0 | 63.0 | 63.0 | 63.0 | 62.4 |

:::footnote
Probabilities in percent. M1, M2 and M3 move by less than 2 points in every scenario and are in outputs/stage6/independence_test.csv. The updated record carries X5 at 35%, which comes from copper's own history and not from this test. The v1.1 column is the model update of 12 December, which changed X5 from 65 to 60 and M5 from 60 to 65.
:::

Adding El Niño and oil changes the palm oil call by 0.63 points, from 66.33 to 66.96. Against the independent baseline, the measured links move no call by more than 1.4 points. The stress scenario moves none by more than 3.4. The extreme scenario moves copper by 11.4 points, coal demand by 8.3 and nickel by 3.6, and the other six calls by less than 2. The two calls that load on MSCI Standalone move by less than 1 point even then. The one tie the published model imposes does matter for copper. Tying China demand to the AI state at 0.30 lowers copper's in-band odds by 4 points against no tie, from 65.0 to 60.9. Otherwise the assumption is not exactly right but drives no result, and that is the justification we can offer for it.

### Model or judgment, call by call

The first edition said every probability comes from one model. It does not. Of the 71 calls, 34 are analyst judgment, set directly. The first edition's own scorecard says so, since it labels exactly 34 calls Judgment in its Driver column, on pages 82 to 87. The 29 in the fix list could not be traced to any file.

| Class | Calls | Share | Mean original probability |
|---|---|---|---|
| A. Analyst judgment, probability set directly | 34 | 48% | 54% |
| B. Model-derived from a sourced estimate and the source's own error | 21 | 30% | 60% |
| C. Model-derived, but simulated from inputs set by judgment | 16 | 23% | 55% |

Classes B and C are both model output, and only B rests on a measured spread. The list of calls with their page in the scorecard and the estimates table is in outputs/stage6/calls_basis_pages.csv.

### Which sources carry the weight

We classify each source by what was read. P is the publisher's own page or file. V is a primary figure read through a database or vendor, such as FRED, Trading Economics, StockAnalysis, Yahoo or Pluang. S is a press report or broker summary of a document we did not read in full. N is news only, a figure found nowhere else. M is our own model or judgment.

Of the 118 numbered sources in the revised book, 69 are P, 36 are S and 11 are V. One is a bundle of publishers that includes Challenger and one could not be classified by rule. The input register had marked every row Primary or Mixed. Four of its 23 rows change. A1 and A2 were read through YieldTheory and a StockTitan summary, W4 through CFO Dive's report on Challenger, and M1 to M10 through Pluang's app. All are now S or V. Press-only flags appear on 49 lines of the book, 14 in the predictions chapters, 14 in the appendices and 13 in the source list.

DBS and The Economist are press only. The 25% equity-bust case that the first edition sets beside our own AI weights comes from The Standard's report of 1 Dec on DBS's chief economist. We did not find it in DBS's CIO report, dated 4 Dec on DBS's web page, whose full text we searched. It describes a bust from a US regulatory backlash on AI and not a capex cut, so it is a loose comparison with our 25% bear case and we no longer say the two match. DBS's own report does give a terminal BI-Rate of 6.5% with hikes through the first quarter of 2027, earlier than the first edition's mid-2027. The Economist's World Ahead was read through press coverage only.

### Part C leaves the book

Part C, the five fact checks, is dropped from the published edition and kept in the repository. Three of its checks carry numbers the Outlook uses elsewhere. The Fed decision and the December EIA figures match the files we store. The IHSG closes of 4 to 11 December match a vendor's daily series, a cross-check and not a source of record, and 19 of 19 figures checked in all agree. The other two checks are about dividends and ADRO's results. They serve the stock ratings, rest on press reports and were not checked against ADRO's own filings.

### Numbers that did not agree

| Item | First edition | Corrected | Status |
|---|---|---|---|
| Solar, Longhand 2027 bar | 630 GW | 640 GW | Fixed in the revised book |
| Storage, Longhand 2027 bar | 215 GW | 222 GW | Fixed in the revised book |
| A1 probability in the chart note | 60% | 65% | Fixed in the revised book |
| Top-9 capex growth in the chart title | 55% | 53% | Fixed in the revised book |
| Solar bar for 2026 | 584 GW | Label each bar's vintage. BNEF's own figure is 640 GW | Open. The 584 and the 618 for 2027 come from the press, so label the vintage of each bar |
| Big-four capex, model centre | 985 | 993 median, 987 mean, 1,000 base-state input | Wording. Say which statistic |
| TrendForce top-9 estimate, input register | 1.48 | 1.46 trillion dollars | Open |
| Palm oil starting point | 990 between the two reference prices | 990 is above both, and the midpoint is 965.04 | Open, wording |
| USD/KRW on 11 Dec | 1,325 | 1,327.7, the Seoul close | Open |
| USD/KRW at end-2025 and the won's gain | 1,444 and 8.2% | 1,439.0 and 8.4% | Open |
| BI rise to 6.00%, 125bp in all | Cited to the release of 18 Jun | The 18 Jun release reaches 5.75%. The step to 6.00% is the 18 Nov release | Sentence dropped from the revised book |

The FX table mixes two conventions. For the euro and the rupiah it prints the currency's own change against the dollar. For the yen, yuan, won and rupee it prints the size of the pair's move, which differs from the currency's own change by up to 0.8 points. The won's own gain is 9.0% on the table's rates and 8.4% on Seoul closes. Bank Indonesia raised its rate from 4.75% to 6.00% in four steps. It added 50bp on 20 May, 25bp on 9 Jun between its May and June meetings, 25bp on 18 Jun and 25bp on 18 Nov. It held at 5.75% on 22 Jul, 19 Aug, 23 Sep and 21 Oct, and added 25bp on 16 Dec, after the book's data cut, to reach 6.25%.

### What the data gaps look like now

We split the gaps listed on page 37 into 28 items. Eleven are closed and one was closed in Stage 4. Five are partly filled, two were found in the press and not opened at source, four are not found and five were not attempted. Some of the closed items rest on a press agency page or a government summary page, and the register says which. The 11 include the World Bank's own October forecasts for 2027, which give coal at 130 dollars a tonne, copper at 13,000, aluminium at 3,100 and nickel at 17,250, matching the aluminium and nickel figures first read from a secondary site. They also include the OECD's December outlook, with US growth of 2.4% in 2027 as the first edition said, and the TAIEX's month-end closes for 2026, from 28,964 at the end of 2025 to 47,940 in September and 41,120 in November.

Still missing are month-end TOPIX and KOSPI series, the Japanese FY2027 budget, which the Cabinet has not yet approved, Indonesia's final 2027 coal and nickel quotas and year-to-date returns for the key stocks. The dollar index's month-end closes are only partly filled, from a vendor series that is not a source of record.
