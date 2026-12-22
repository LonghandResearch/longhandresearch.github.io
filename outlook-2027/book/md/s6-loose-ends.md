## Loose ends, tied {deck=Inconsistencies of the first edition, resolved} {tag=Longhand Quant} {icon=magnifier} {from=Second revision, new chapter}

:::lede
The audit left loose ends: figures that seemed to contradict each other, odds with no stated reason, a stock target that looked wrong, and claims about the model and the sources that went further than the evidence. We checked each against its source. The dollar's 105.5 and 101 are two dates, not a contradiction. Tokyo Electron's target is not a split error, because the split is already in the price. History does not back a 55% base weight on rates. The first edition said one model produced every probability, and for 34 of the 71 it did not. This chapter changes no call, probability or stance. Where our updated record already holds a change, we show it beside the original.
:::

:::keyfigures
- 34 of 71 | Calls whose probability is analyst judgment, set directly. The first edition said one model made them all
- 3 of 4 | Rate series where ten years of history do not support our 55% base weight
- 5 for 1 | Tokyo Electron's split of 1 Oct 2026, already in its 8,220 yen price and 14,800 yen target
:::

### The dollar, 105.5 and 101

The dollar index was 105.5 on 11 December and our end-2027 base was 101. The two are consistent, a date apart, and imply a fall of 4.3%. What the first edition did not do was support the 101. It gave a rate case in words and fitted nothing.

The credit chapter, "Who pays for the machines", rebuilt the path. Our own yield forecasts narrow the US gap over German and Japanese 10-year yields by only 0.12 points. Since 1990 that gap has explained 3% of 12-month moves in an advanced-economy dollar index, and adding the Fed's balance sheet lifts it to 5% on data since 2003. Neither gets the dollar to 101. The rebuilt base is 105, with an 80% range of 97 to 114 and a 26% chance of 101 or lower. The index was 106.3 on 18 December. The original record keeps 101.0. Our updated record moved the base to 105.0 on 14 December, and the odds on the graded call from 50% to 45%. Both are scored, as "Ready to be graded" explains.

The 101 matters because the emerging-market calls lean on it. Our rupiah base of Rp18,500 assumes a dollar at 101. With the dollar at 105, the rupiah's measured sensitivity of 0.76 takes the base to Rp19,055, exactly the top of the call's band of 3% either side. At 109 it reaches Rp19,605, outside the band. The liquidity chapter, "The price of money, measured", measured the link directly. A 1% rise in the dollar index goes with a 0.53% rise in the rupiah price of a dollar and a 1.44% fall in the IHSG. The dollar index with the 10-year real yield explains about a fifth of their quarterly moves (R-squared 0.21).

### Two sets of odds, and no stated reason

The house view gives every target a low, a base and a high case, with a weight on each. Rates carry 20%, 55% and 25%, for the Fed funds rate, the US 10-year, the Bund and the JGB. The dollar, the rupiah, Brent and gold carry 20%, 50% and 30%. The first edition gives no reason for the difference, and we found none in the model files. So we say what the files show and what history says.

The files show this. The Fed and US 10-year cases sit evenly around the base, 0.50 and 0.65 points either side, and the Bund and JGB cases are uneven by 0.1 and 0.2 points. In the model the Fed weights are a starting point that moves with the oil and AI states, to 21%, 54% and 26% after simulation. The dollar has no states of its own. It is a factor tied to the Fed state and to oil, with a low case 5.0% below the base, a high case 7.9% above it, and Brent's weights.

We then set each distribution against the last 120 twelve-month changes in the series, with the bins cut halfway between neighbouring cases. Read one way, history treats the base as the median outcome, the reading most favourable to the call. Read the other way, it must carry the series from today's level to the base.

{{fig s6-odds-history | FRED and OECD series, Longhand calculation · last 120 twelve-month changes, 2016 to 2026 || Data in s6_three_case_test.csv}}

:::footnote
The dollar index is the Federal Reserve's advanced-economy index, used as a proxy for the DXY. Fed funds is the effective rate. A different cut or window moves the shares, though not the finding that no 55% base is supported on three of the four rate series.
:::

A 55% base is more than history supports on three of the four rate series. For the Fed funds rate history puts only 20% on the base, with 37% on our low case and 43% on our high case, where we put 20% and 25%. The Japanese 10-year is the exception, at 65%. For the dollar, 50% is close to what history gives if 101 is the median (48%), but not from today's 105.5 (31%).

The Fed's own December projections sit closer to our base. Nine of the 18 participants, or 50%, put end-2027 at an upper bound of 4.75%, which is our base. Eight, or 44%, put it at 5.00%, and one at 3.75%. None is at 4.25% or 5.25%, so our high case is above every projection. The projections are not probabilities, but they do not support 25% on a case no participant holds.

{{fig s6-fed-dots | Federal Reserve, Summary of Economic Projections, 9 Dec 2026 · end-2027 federal funds rate, 18 participants || Data in s6_fed_dots.csv}}

We keep the weights as the record and label them analyst judgment. We do not re-tune them. Ten years hold about ten independent twelve-month changes per series, too few to fit three weights, and a re-tune would claim a precision we do not have. The graded dollar call uses a band of 3% either side of the base, a narrower event than the bins in the first chart, which is why its updated odds of 45% differ from the 48% and 31%.

### Tokyo Electron

The first edition printed a price of 8,220 yen for Tokyo Electron on 27 November, a forward multiple of 14.5 times and a consensus target of 14,800 yen. It flagged the target as possibly reflecting a split and did not settle the point. Tokyo Electron did split, one share into five, effective 1 October 2026, on a notice of 29 June. The 8,220 yen is the post-split price. Over a book value of 969.57 yen a share it gives 8.48 times, the figure the first edition printed. A pre-split price of 41,100 yen would give 42.4 times. The 14,800 yen target is on the same basis, and before the split it would be 74,000 yen.

So the target is not a basis error. It is 80% above the 27 November price. On 18 December the mean target of 21 analysts was 14,329 yen, in a range of 9,000 to 19,800, and the printed target sat 3.3% above it. The printed 14.5 times is within 3.4% of the multiple on earnings for the year to March 2028, which is 15.0 times, and well below the 21.2 times on the year to March 2027. We could not reproduce it from the vendor's own forward multiple, which reads 17.75 at 8,606 yen and would be 17.0 at 8,220. At 14,800 yen the market would pay 27.0 times the 2028 estimate.

SMBC Nikko and Morgan Stanley cut targets in December, and Morgan Stanley also moved to Hold. Bernstein's entry reads 79,300 to 16,300, which mixes share bases, since 79,300 over five is 15,860. We keep 14,800 yen as a consensus figure and do not use it as a return estimate. Japan stays overweight, and the sector table already rates semiconductor equipment neutral.

### Taiwan and Korea, stock by stock

The first edition said forward multiples and targets for the Taiwan and Korea stocks were not found. The earnings and targets below are S&P Global Market Intelligence consensus as of 18 December, read through StockAnalysis, so they come from one vendor. We set them against the 11 December close, Taiwan first and then Korea.

| Stock | Close, 11 Dec (NT$) | EPS growth, 2027 | P/E on 2026 | P/E on 2027 | Mean target (NT$) | Above close |
|---|---|---|---|---|---|---|
| TSMC | 2,010 | 35.5% | 18.2 | 13.4 | 3,423 | 70% |
| MediaTek | 3,485 | 111.5% | 47.7 | 22.5 | 6,126 | 76% |
| Delta Electronics | 955 | 58.4% | 25.2 | 15.9 | 2,142 | 124% |
| Hon Hai | 206 | 25.9% | 10.4 | 8.3 | 337 | 64% |
| ASE Technology | 490 | 59.7% | 23.1 | 14.4 | 830 | 69% |

| Stock | Close, 11 Dec (won) | EPS growth, 2027 | P/E on 2026 | P/E on 2027 | Mean target (won) | Above close |
|---|---|---|---|---|---|---|
| Samsung Electronics | 175,900 | 58.8% | 3.7 | 2.3 | 422,389 | 140% |
| SK hynix | 1,165,000 | 47.7% | 3.2 | 2.2 | 2,719,845 | 133% |
| HD Hyundai Electric | 511,000 | 31.1% | 21.2 | 16.1 | 802,682 | 57% |
| KB Financial | 143,400 | 6.9% | 7.6 | 7.1 | 215,000 | 50% |
| Hyundai Motor | 271,500 | 11.8% | 7.6 | 6.8 | 476,369 | 75% |

:::footnote
Korea's 2025 and 2027 earnings per share were read from figures rounded to thousands.
:::

TSMC, the largest weight in the TAIEX, trades at 13.4 times 2027 earnings, close to the 12.9 times that J.P. Morgan shows for Taiwan on 11 December. The two Korean memory makers trade at about 2 times 2027 earnings. The caveat is the targets. They sit 50% to 140% above the close for all ten names, and the Taiwan ones sit 64% to 124% above in a market that closed 23% below its September month-end. We treat them as a record of what analysts expect and not as a return forecast.

Two more items on the list are closed. HDFC Bank's multiple, which the first edition took from a lower price, is 16.4 times the year to March 2027 and 14.2 times the year to March 2028 at the 11 December close. Its price rose from 692.80 rupees on 23 October to 862.10 on 4 December. Schneider Electric's target no longer looks inconsistent. The mean of 23 analysts is 315.18 euros against a price of 230.80 on 18 December. The first edition printed 323.48 euros, marked check, beside a price of 220.20 on 27 November. That is the same price basis, so no split is involved, and today's mean is 2.6% below the printed target.

### Independence of China demand, El Niño and MSCI

The first edition's text calls China demand, El Niño strength and MSCI Standalone unrelated to the three drivers and to each other. In the validation chapter, "Marked against history", we measured the 11 pairs that involve China demand or El Niño. Nine show no link. Two do. China demand moves against the dollar, at −0.38, and El Niño against oil, at −0.28. MSCI Standalone cannot be tested, because it is one decision due by 30 June 2027. Model v1.1 is not quite independent either. It ties China demand to the AI state at 0.30, an assumption. The measured link is 0.09, with an interval of −0.06 to 0.36, so 0.30 is inside the evidence but not found by it.

What matters is whether any of this moves a call. Nine calls load on these three factors. We ran them with no links, with the links that pass our rule (the interval excludes zero and the sign holds before and after 2013), with El Niño tied to oil as well, and under the stress and extreme scenarios.

| Call | First edition | Model v1.1 | No links | Historical links | Plus El Niño and oil | Stress | Extreme |
|---|---|---|---|---|---|---|---|
| X5 copper in band | 65 | 60 | 65.0 | 63.8 | 63.8 | 62.0 | 53.6 |
| X6 nickel peak | 25 | 25 | 22.7 | 24.1 | 24.1 | 24.8 | 26.3 |
| X8 palm oil price | 65 | 65 | 66.8 | 66.3 | 67.0 | 66.3 | 67.7 |
| E7 coal demand | 65 | 65 | 66.3 | 66.3 | 66.3 | 62.9 | 74.6 |
| I9 BI-Rate | 50 | 50 | 51.8 | 51.6 | 51.6 | 51.6 | 51.7 |
| M5 banks lag the index | 60 | 65 | 63.0 | 63.0 | 63.0 | 63.0 | 62.4 |

:::footnote
Probabilities in percent. M1, M2 and M3 move by less than 2 points in every scenario. The model v1.1 column is the update of 12 December, which changed X5 from 65 to 60 and M5 from 60 to 65. Our updated record carries X5 at 35% since 20 December. That comes from copper's own history and not from this test.
:::

Adding El Niño and oil changes the palm oil call by 0.63 points, from 66.33 to 66.96. Against the independent baseline, the measured links move no call by more than 1.4 points, and the stress scenario moves none by more than 3.4. The extreme scenario, which ties every factor to one bad-world factor, moves copper by 11.4 points, coal demand by 8.3 and nickel by 3.6, and the other six calls by less than 2. The two calls that load on MSCI Standalone move by less than 1 point even then.

The one tie the published model imposes does matter for copper. Tying China demand to the AI state at 0.30 lowers copper's in-band odds by 4 points against no tie, from 65.0 to 60.9. Otherwise the independence assumption is not exactly right but drives no result. That is all we can say for it.

### Model or judgment, call by call

The first edition said every probability comes from one model. It does not. Of the 71 calls, 34 are analyst judgment, set directly. The scorecard in Appendix A shows it, since it labels exactly 34 calls Judgment in its Driver column (pages 82 to 87 of the first edition).

| Class | Calls | Share | Mean original probability |
|---|---|---|---|
| A. Analyst judgment, probability set directly | 34 | 48% | 54% |
| B. Model-derived from a sourced estimate and the source's own error | 21 | 30% | 60% |
| C. Model-derived, but simulated from inputs set by judgment | 16 | 23% | 55% |

Classes B and C are both model output, and only B rests on a measured spread. In class C the inputs are our own judgment, so the simulation carries our assumptions through and adds nothing to them. Appendix B describes how each class is made.

### Which sources carry the weight

We class each source by what we actually read. P is the publisher's own page or file. V is a primary figure read through a database or vendor, such as FRED, Trading Economics, StockAnalysis, Yahoo or Pluang. S is a press report or broker summary of a document we did not read in full. N is news only, a figure found nowhere else. M is our own model or judgment. A written rule assigns each class, and a person can overrule the rule. Appendix B applies them to each model input, and the source list applies them to each numbered source.

Of the 118 numbered sources in the first edition's list, 69 are P, 36 are S and 11 are V. None is N or M. One is a bundle of publishers that includes Challenger, whose figure we read through the press, and one could not be classified by rule. The input register in Appendix B had four labels, Primary, Mixed, News only and Model. Four of its 23 rows change. A1 and A2 were read through YieldTheory and a StockTitan summary, and W4 through CFO Dive's report on Challenger, so these are S. M1 to M10 were read through Pluang's app, so these are V. Press-only flags appear on 49 lines of the first edition's text, 14 of them in the predictions chapters, 14 in the appendices and 13 in the source list.

Some comparisons the first edition drew were weaker than they looked. The 25% equity-bust case that we set beside our own AI weights comes from The Standard's report of 1 December on DBS's chief economist. We searched the full text of DBS's CIO report, dated 4 December on DBS's web page, and did not find it. It describes a bust from a US regulatory backlash on AI and not a capex cut, so it is a loose comparison with our 25% bear case, and we no longer say the two match. UBS's 20% AI-bust weight reaches us only through ROIC's coverage of its release of 18 November. DBS's report does give a terminal BI-Rate of 6.5% with hikes through the first quarter of 2027, earlier than the first edition's mid-2027. The Economist's World Ahead we read through press coverage only.

### Part C leaves the book

The first edition's Part C, five fact checks of 11 December, is no longer printed in this book. It was written as working notes for our market report. It tells us what to do ("grade the call correct", "re-freeze the oil data") and refers to a session note. Notes of that kind belong in a record and not in a book. The record is kept on file, unchanged.

Three of its checks carry numbers the Outlook uses elsewhere, so we checked them again. The Fed decision and the December EIA figures match the files we store. The IHSG closes of 4 to 11 December match a vendor's daily series, which is a cross-check and not a source of record. In all, 19 of 19 figures checked agree. The other two checks, on dividends and on ADRO's results, serve the stock ratings. They rest on press reports, and we did not check them against ADRO's own filings.

### Numbers that did not agree

| Item | First edition | Corrected | Where it stands |
|---|---|---|---|
| Solar, Longhand 2027 bar | 630 GW | 640 GW | Corrected in this book's chart |
| Storage, Longhand 2027 bar | 215 GW | 222 GW | Corrected in this book's chart |
| A1 probability in the chart note | 60% | 65% | Corrected. The register and scorecard say 65% |
| Top-9 capex growth in the chart title | 55% | 53% | Corrected. The chart's own bars give 52.6%. TrendForce states 55% on its own 2026 base |
| Solar bar for 2026 | 584 GW | BNEF's own figure is 640 GW | The 584 and the 618 for 2027 are client-report figures that only the press carries, so they are not comparable with BNEF's public 640. Each bar needs its vintage labelled, since 640 then 618 would draw a fall in 2027 under a title that says solar recovers |
| Big-four capex, model centre | About 985, 993 and 1,000 in three places | 993 median, 987 mean, 1,000 base-state input | Three statistics were quoted as one number. The median is 993 |
| TrendForce top-9 estimate, input register | 1.48 trillion dollars | 1.46 trillion dollars | 1.48 is the model's base state, not TrendForce's figure |
| Palm oil starting point | 990, said to sit between the two reference prices | 990 is above both, at 978.90 and 951.18. The midpoint is 965.04 | Wording error. The median is 994, and 995 is that rounded to 5 |
| AI job cuts, input register | 210k, 230k and 310k, listed as primary | The bull, base and bear states, unlabelled | The 142,393 cuts attributed to AI were read through three press reports of Challenger's release |
| BI rise to 6.00%, 125bp in all | Cited to the release of 18 Jun | The 18 Jun release reaches 5.75%. The step to 6.00% is the release of 18 Nov | The total was right and the citation was not |

Bank Indonesia raised its rate from 4.75% to 6.00% in four steps. It added 50bp on 20 May, 25bp on 9 Jun between its May and June meetings, 25bp on 18 Jun and 25bp on 18 Nov. It held at 5.75% on 22 Jul, 19 Aug, 23 Sep and 21 Oct. It added 25bp on 16 Dec, after the first edition's data cut, to reach 6.25%.

The FX table in the cross-asset chapter mixed two conventions. For the euro and the rupiah it printed the currency's own change against the dollar. For the yen, yuan, won and rupee it printed the size of the pair's move, which differs from the currency's own change by up to 0.8 points. This table prints every row as the currency's own change.

| Currency | 11 Dec | End-2025 | Printed in the first edition | Currency's own change |
|---|---|---|---|---|
| Euro, EUR/USD | 1.0766 | 1.1750 | −8.4% | −8.4% |
| Yen, USD/JPY | 161.40 | 156.67 | −3.0% | −2.9% |
| Yuan, USD/CNY | 6.684 | 7.001 | +4.5% | +4.7% |
| Won, USD/KRW | 1,325 | 1,444 | +8.2% | +9.0% |
| Won, on Seoul closes | 1,327.7 | 1,439.0 | | +8.4% |
| Rupee, USD/INR | 92.60 | 89.87 | −3.0% | −2.9% |
| Rupiah, USD/IDR | 18,423 | 16,782 | −8.9% | −8.9% |

:::footnote
The first edition's end-2025 rates are derived from ECB reference rates and are not market closes. The Seoul close of 30 December 2025 was 1,439.0. The 1,327.7 is the Seoul close of 14 December, 1,322.3, plus the 5.4 it fell, and we found no second Seoul source for it. The 1,325 may be an intraday or later reading, which we could not check.
:::

### What we could not get

We split the gaps listed on page 37 of the first edition into 28 items. Eleven are closed. One more was closed from J.P. Morgan AM's guide of 11 December, which gives 15-year average forward multiples. Five are partly filled and two were found in the press and not opened at source. Four are not found and five were not attempted. Some closed items rest on a press agency page or a government summary page, and we mark which.

The 11 include the World Bank's own October forecasts for 2027, which give coal at 130 dollars a tonne, copper at 13,000, aluminium at 3,100 and nickel at 17,250. The aluminium and nickel figures match what we first read from a secondary site. They include the OECD's December outlook, with US growth of 2.4% in 2027 as the first edition said, and the TAIEX's month-end closes for 2026, from 28,964 at the end of 2025 to 47,940 in September and 41,120 in November. Germany's 2027 defence budget is closed too. Page 37 said it was not found, and the first edition's own source list cites the ministry page that holds it.

Still missing are month-end TOPIX and KOSPI series, the Japanese FY2027 budget, which the Cabinet has not yet approved, Indonesia's final 2027 coal and nickel quotas and year-to-date returns for the key stocks. The dollar index's month-end closes are only partly filled, from a vendor series that is not a source of record. Appendix C lists what remains unverified.
