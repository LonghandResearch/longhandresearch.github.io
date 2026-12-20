## How many companies carry the market {deck=Earnings revisions, breadth and concentration} {tag=New research} {icon=scales} {from=Second revision, Stage 4}

:::lede
Profits that have been reported are broad. In the first nine months of 2026, 82% of S&P 500 companies with an operating income line earned more than a year before, and the median grew 16%. What is expected for 2027 is not broad. Technology supplies 84% of the earnings growth analysts expect, FactSet's company view has NVIDIA and Micron alone supplying at least 42% of it, and the other ten sectors together are expected to grow 3.6%. Estimate changes since 30 September come from two sectors, energy and technology. The index closed on 18 December at 7,301, 6.6% below its October peak, after a 3.3% rebound in the last week. Its equal-weight twin is 5.2 points ahead for the year. That lead has come and gone during the year and was rebuilt after the peak, as the largest stocks fell.
:::

:::keyfigures
- 82% | Companies whose operating income rose in the first nine months of 2026 (343 companies)
- 84% | Technology's share of the S&P 500 earnings growth expected for 2027
- 50% | S&P 500 members above their 200-day average on 18 December, against 61% at end-2025
:::

### The reading

We reduce the indicators to one reading for each of three questions. Each indicator reads broad or narrow against its own neutral point: half for a share, zero for a change, a majority for a count of sectors, or its own recent average where it has one. A pillar takes the majority of its indicators, and its confidence is the share that agree. The neutral points come from definitions where one exists. A few are judgments, such as growth without the Magnificent 7 being at least half the index's, and the reading would change if they were moved. Two price indicators sit exactly on their line on 18 December, with 250 of 500 members above the 200-day average and 250 beating the index. Both read narrow because the test is more than half, so the price reading is a close call and a one-day move could turn it. Counting one tie as broad would make the reading split, and counting both would make it broad. The share above the 200-day average also depends on a rule that carries a missing close forward for up to five days. Without that rule 455 members have a 200-day average and 51.4% are above it, which would read broad.

| Question | Reading | Indicators broad | Confidence | What drives it |
|---|---|---|---|---|
| Is price action broad? | Narrow, a close call | 1 of 4 | 75% by the count, weaker in practice | Equal weight is ahead of cap weight, but exactly half of members sit above their 200-day average, exactly half beat the index, and the advance-decline line is below its own 200-day average |
| Are reported earnings broad? | Broad | 4 of 4 | 100% | 82% of companies earned more and the top ten took a smaller share of the gain than in 2024 and 2025 |
| Are expected earnings broad? | Narrow | 2 of 5 | 60% | Technology is most of the 2027 increase and only two sectors drive the upward revisions |

:::footnote
Data: outputs/stage4/diffusion.csv. Indicators are listed there one by one. Prices are closes to Friday 18 December. FactSet's Earnings Insight is the 18 December edition and J.P. Morgan's guide is the 17 December edition. Company earnings are from filings made to 14 December.
:::

### Reported earnings are broad, and broader than two years ago

The table uses the first nine months of each year against the same months a year earlier, from company filings. Net income includes gains on investments. Operating income does not, but banks and some other companies do not report it, so it covers 74% of the index's weight and net income covers 92%.

| First nine months | Net income growth | Without the Magnificent 7 | Operating income growth | Without the Magnificent 7 | Top ten share of the operating income increase | Companies with higher operating income |
|---|---|---|---|---|---|---|
| 2024 | 6% | −1% | 11% | 2% | 109% | 64% |
| 2025 | 14% | 10% | 10% | 6% | 87% | 71% |
| 2026 | 45% | 33% | 40% | 41% | 65% | 82% |

:::footnote
A share above 100% means the other companies together earned less. Companies are those in the S&P 500 on 17 December with all three quarters in both years: 450 for net income and 343 for operating income in 2026. Companies that had not yet filed the quarter, such as Broadcom, drop out of that year's sample. Growth is the change in the sum of the companies' earnings, so it follows the large movers. The share of companies that grew and the median are the breadth measures. The median leaves out the companies whose earnings a year earlier were zero or negative: 24 of the 343 for operating income and 30 of the 450 for net income. Data: outputs/stage4/earnings_reported.csv.
:::

Two years ago the Magnificent 7 made 87% of the rise in operating income and the rest of the index grew 2%. This year they made 36%, and the rest grew 41%, as fast as they did. The median company grew 16% in operating income and 18% in net income, and 79% of companies earned more net income than a year before.

The dollars are still concentrated. Ten companies made 65% of the rise in operating income, and six made half of it. NVIDIA, Micron, Alphabet and Amazon are the first four on both lists.

Net income overstates the strength of the biggest companies. The Magnificent 7 grew net income 74% and operating income 40%. The six of them that file a non-operating line reported $226bn of it in the nine months, against $43bn a year earlier. FactSet's edition of 11 December attributes unusually large investment gains in the second quarter to Alphabet and Amazon. We use operating income when the question is breadth.

### What is expected for 2027 is narrow

FactSet's sector growth rates for 2027, weighted by each sector's share of 2026 earnings from filings, give 15.5% for the index. FactSet's own figure is 16.4%, so the weights are close.

| Sector | Share of 2026 earnings | Growth expected in 2027 | Points of index growth |
|---|---|---|---|
| Information Technology | 30% | 43.1% | 13.0 |
| Health Care | 7% | 23.0% | 1.7 |
| Financials | 18% | 7.9% | 1.4 |
| Industrials | 7% | 14.7% | 1.0 |
| Consumer Staples | 4% | 5.9% | 0.3 |
| Materials | 2% | 12.6% | 0.2 |
| Consumer Discretionary | 10% | −4.0% | −0.4 |
| Energy | 5% | −12.4% | −0.6 |
| Communication Services | 15% | −7.9% | −1.2 |

:::footnote
Real estate and utilities are under 1% of earnings and are left out of the table, but not of the total. Shares come from net income in filings. The weights leave out 49 companies with no net income found in filings, which carry 8.5% of the index's weight (Broadcom, because it has not filed its latest quarter, and ExxonMobil, whose filings sit under a new identifier, are two of them), and 21 companies with a loss, which carry 2.4%. Scaling each sector's earnings up to its full index weight leaves technology at 30.0% of earnings and 83.8% of the increase, so the result does not hinge on the missing names. Growth rates were read from the tables in FactSet's Earnings Insight of 18 December. Data: outputs/stage4/expectations_by_sector.csv.
:::

Technology supplies 84% of the expected increase. The other ten sectors grow 3.6%. Three of them are negative: energy, communication services and consumer discretionary. FactSet said on 11 December that the 2026 figures include large investment gains at Alphabet and Amazon, which fits a high base for communication services and consumer discretionary, but it gives no cause for the 2027 declines. Without those two and without technology the remaining eight sectors grow 9.1%. FactSet reports the same shape for the fourth quarter: technology's 62.0% growth falls to 20.3% without semiconductors.

FactSet's 18 December edition adds a view by company. NVIDIA and Micron are the top two contributors to the growth expected for 2027. Without them, the index's growth is 9.5% and not 16.4%, a drop of 6.9 points. The two also leave the 2026 base when they are taken out, so the drop understates their share and 42% of the increase is a lower bound. At their 12% share of the 2026 earnings found in filings it is about half. The Magnificent 7 are expected to grow 14.0%, less than the other 493 companies at 17.3%, which FactSet notes would be the first time since 2022. The two views point the same way. The sector view isolates technology, the company view puts at least 42% of the growth in two names, and FactSet's fourth-quarter figures put technology's growth at 62.0% with 20.3% without semiconductors. The expected growth is not carried by the Magnificent 7 as a group, since only one of the two is among the seven and the group is expected to grow more slowly than the rest.

This matters for the US view. Each 10 points of technology growth is 3.0 points of index growth.

| Technology growth in 2027 | 43% (consensus) | 30% | 20% | 10% | 0% |
|---|---|---|---|---|---|
| Index earnings growth | 15.5% | 11.5% | 8.5% | 5.5% | 2.5% |

Stage 3 puts the S&P 500 base at 7,504, which is 2.8% above the 18 December close. That needs the multiple to fall 12.2% if earnings grow 17% as J.P. Morgan's consensus has it, or 11.7% on FactSet's 16.4%. On these weights the same price move at an unchanged multiple needs technology to grow only 1.0%, not 43%. On 11 December the base was 6.2% away and needed technology to grow 12%. The rebound of the last week closed most of that gap. Our US range is therefore a statement about the multiple, since consensus earnings are expected to grow 16.4% to 17% and the base is only 2.8% above the market. We change no call. The base now sits closer to the market than when Stage 3 was run, and whether it still marks the middle of the range is a decision for the call book and not for this stage. Stage 1 counted 12 of the 71 calls as one AI cluster, so that exposure is already in the call book.

### Revisions come from two sectors

The fourth-quarter estimate for the S&P 500 rose 1.1% between 30 September and 18 December. In an ordinary quarter it falls 2.4% on average over ten years. That supports the first edition's remark that positive revisions are unusual. Underneath, three sectors raised their estimates and eight cut them.

| Sector | Change in fourth-quarter earnings since 30 September | Detail |
|---|---|---|
| Energy | +19.4% | 12 of 21 companies raised |
| Information Technology | +4.8% | 56 of 76 companies raised |
| Utilities | −10.5% | 23 of 30 companies cut |
| Materials | −6.2% | 18 of 24 companies cut |
| Consumer Discretionary | −4.8% | 38 of 48 companies cut |
| Health Care | −4.6% | 43 of 59 companies cut |

:::footnote
Dollar-level earnings, from FactSet's Earnings Insight of 18 December. The report names only the largest rises and falls, so the other five sectors are not listed. Data: data/raw/report_inputs/factset_insight.csv.
:::

The 2027 estimates show a similar split. Taking each sector's growth rates for 2026 and 2027, the level of 2027 earnings changed since 30 September by +6.4% for energy and +4.6% for technology, by +0.4% for health care and by less than 0.1% for financials, and fell in the other seven sectors. The index figure is +1.7%. FactSet attributes the energy sector's year-over-year growth to higher oil prices and names ExxonMobil and Chevron as the largest contributors to the upgrades there, and Micron and NVIDIA in technology. It gives no cause for the technology upgrades.

Guidance is better than usual. Of 113 companies that guided for the fourth quarter, 59 guided up, against a five-year average of 42 guiding up. For the current fiscal year, 88 of 271 guided down. In the third quarter 85% of companies beat estimates, against 77% on average over ten years, and Materials and Consumer Discretionary had the most misses.

We could not count upgrades and downgrades company by company. Nasdaq's analyst pages carry them, but the service refused further requests and we did not work around that. The sector and company counts above are FactSet's.

### Price action: the largest stocks lagged and the rest carried the year

| | Level or change | Reference |
|---|---|---|
| S&P 500 on 18 December | 7,301 | 6.6% below the 7,819 close of 6 October, up 3.3% in the week |
| Price return in 2026 | +6.7% | +11.8% to 30 September, −4.6% since |
| S&P 500 Equal Weight, 2026 | +11.9% | +8.6% to 30 September, +3.0% since |
| Equal weight relative to cap weight, 12 months to 30 November, total return | +6.5% | 91st percentile since 2004 |
| The same over 3 years and 10 years | −7.5% and −22.7% | |
| Members above their 200-day average | 50% | 61% at end-2025, 40% on 30 September, 43% at the low of the last five sessions |
| Advance-decline line | 1,247 net advances below its 12-month high | Below its own 200-day average |
| 52-week highs and lows | 8 and 5 | |

:::footnote
Prices are closes to 18 December. The members are the 503 shares held by SPY on 17 December, and their weights are moved to the 18 December close with each member's return. The share above the 200-day average uses the 500 members with 200 days of closes, and a missing close takes the last one for up to five days. The breadth series use today's members, so they leave out companies that left the index and flatter earlier readings. The monthly equal-weight figures use RSP and SPY and stop at 30 November. Data: outputs/stage4/breadth_summary.csv. The daily series, breadth_daily.csv, is not in the repository because it carries Yahoo index levels, and running breadth.py writes it again.
:::

Equal weight leads this year, as the first edition said, but the lead has come and gone. It was 6.3 points at the end of February, 0.8 at the end of April and −2.0 at the end of May. It trailed the S&P 500 on 50 of 243 trading days, the last on 21 October, and was 3.2 points behind on 30 September (8.6% against 11.8%) and 3.4 points behind at the 6 October peak. It was ahead on 193 days, peaked at 7.9 points on 4 December and stands at 5.2 on 18 December, against a median of 2.2 over the year. The current lead was made since the peak, when the S&P 500 fell 6.6% and equal weight rose 0.9%. Its twelve-month lead of 6.5% to 30 November is higher than in 91% of rolling twelve-month periods since 2004. It reads as a fall at the top more than a rise below.

The last three sessions changed the level more than the breadth. The index rose 5.9% from its 15 December close of 6,893, and on 18 December 405 members rose and 97 fell. The share above the 200-day average went from 43% to 50%. That is back to half and not above it, so the rebound has not yet repaired the breadth measures.

Contribution to the year's return shows the same thing. We back each member's weight at the start of the year out of today's weight and its return. The ten largest contributors added 6.0 points. Apple added 1.6, Micron 1.0, AMD 0.8. NVIDIA took away 1.9, and the Magnificent 7 together took away 0.7. The members as a group returned 7.5% at start-of-year weights. Without the ten largest contributors they would have returned 1.8%. Without the Magnificent 7 they returned 12.7%. The median member gained 6.7%, 50% of members beat the index and 61% rose. The group's 7.5% differs from the index's 6.7% partly because the members are today's and not those of January, and share counts are held fixed.

### Concentration is a feature of the market, and larger elsewhere

| Market | Top ten share of the index | Largest company | Its weight |
|---|---|---|---|
| World (MSCI ACWI) | 24.0% | Apple | 5.3% |
| United States (MSCI USA) | 36.3% | Apple | 8.2% |
| Japan | 30.2% | Mitsubishi UFJ | 4.4% |
| Taiwan | 75.8% | TSMC | 57.1% |
| Korea | 76.3% | Samsung Electronics | 34.0% |
| China | 41.6% | Tencent | 12.6% |
| India | 36.4% | HDFC Bank | 7.1% |
| Europe | 21.3% | ASML | 3.9% |
| Indonesia (nine stocks) | 100% | Bank Central Asia | 31.6% |

:::footnote
MSCI index factsheets, 30 November 2026. Samsung Electronics' preference shares add 4.7% and SK hynix is 25.9%. The S&P 500 held by SPY has a top ten share of 36.4% and 51.2 effective stocks. Data: outputs/stage4/market_concentration.csv and breadth_summary.csv.
:::

The US is not the most concentrated market. Taiwan and Korea are twice as concentrated, China more so, India matches it, and Japan and Europe are less. Taiwan's overweight is mostly a view on TSMC, and Korea's neutral is mostly a view on two companies, Samsung Electronics and SK hynix. The three markets and US technology share one driver, the AI cycle. Stage 1's model counts the 12 AI calls as about 4.8 independent bets.

### Regional earnings momentum

We take FactSet consensus as printed in J.P. Morgan Asset Management's Guide to the Markets on 13 October and 17 December. The level of 2027 earnings, relative to 2025, is one plus the growth expected for 2026 times one plus the growth expected for 2027. Its change over the two months is the revision.

| Market | Change in 2027 earnings, 13 Oct to 17 Dec |
|---|---|
| Korea | +5.6% |
| Taiwan | +4.9% |
| Japan | +2.7% |
| Indonesia | +1.7% |
| United States | +1.6% |
| India | +0.4% |
| Euro area | 0.0% |
| China | −5.1% |

:::footnote
Japan, the United States and the euro area are printed in whole percentages, so their figures are good to about one point. The US figure from FactSet's own sector tables is +1.7% since 30 September. Data: outputs/stage4/regional_momentum.csv.
:::

China is the only market where 2027 earnings are being cut, which fits its neutral stance. Korea and Taiwan are being raised, and both rest on chips. The first edition says earnings momentum is negative in Korea and cites a fall of 4.55tn won in SK hynix's consensus. This measure covers the whole index and is positive. A cut to one company does not make the market's earnings fall.

### What this changes

No call and no stance changes. Two statements of the first edition need a qualifier, and one is better supported.

The statement that US performance is broadening and becoming less concentrated is half right. Reported profits are broadening. The price lead of equal weight has come and gone during the year and is large now because the largest shares fell. The expected profits for 2027 are concentrated, with 84% of the growth from one sector and at least 42% from two companies, and the concentration is not in the Magnificent 7 as a group.

The reading that rising revisions support the market needs a qualifier. Two sectors carry them. FactSet ties the energy sector's year-over-year growth to oil prices and gives no cause for the upgrades in either sector.

The neutral view on US equities is better supported than before, because the growth expected for 2027 rests on one sector for 84% of the total. We have no measure of a link between that concentration and the multiple, so it does not by itself settle whether the multiple can rise. The last week's rally also shows how little the base case now asks of the market, which is a point for the call book to weigh.

### What we could not get

Company-level counts of analyst upgrades and downgrades for the S&P 500 (Nasdaq refused further requests). Constituent-level breadth for Japan, Europe, Korea, Taiwan, China and India. We found no free source. Histories of breadth before December 2021, and any history that follows changes in the index's membership. The currency basis of the guide's growth rates for single markets, which it does not state.
