## Who pays for the machines {deck=Global credit markets, debt refinancing and financial stress} {tag=Credit and stress} {icon=coins} {from=Second revision, Stage 2}

:::lede
The AI buildout now takes nearly all of its builders' operating cash. The five largest spent 95% of operating cash flow on capital in the year to September 2026, against 41% in 2023, and still kept $33bn of free cash flow between them. Amazon and Oracle spent more than they earned. The five also raised $306bn of net new debt and $87bn of equity, and have signed $1.3tn of leases that have not started. Broad credit spreads are still low. The stress shows first among the weakest borrowers and the AI borrowers with the least cash.
:::

:::keyfigures
- 95% | Capital spending as a share of operating cash flow, five hyperscalers, year to Q3 2026 (41% in 2023)
- $1.3tn | Leases they have signed that have not started, mostly data centres
- 13.81% | US spread on CCC and lower debt on 10 Dec, against 0.97% on investment grade
:::

### Where credit stands

Long history says credit is still cheap. The Baa spread over the 10-year Treasury was 1.56% on 10 Dec, lower than in 90% of days since 1986. The excess bond premium, a measure of investors' appetite, sat near its middle in November. The bottom of the market says otherwise. The CCC spread was 13.81%, higher than on 99% of days in the three years FRED carries, while investment grade paid 0.97%.

| Indicator | Latest | Standing in its own history |
|---|---|---|
| US high-yield spread | 3.76% (10 Dec) | 98th percentile of three years |
| US investment-grade spread | 0.97% (10 Dec) | 86th percentile of three years |
| Baa less 10-year Treasury | 1.56% (10 Dec) | 10th percentile since 1986 |
| Banks tightening business loans, large firms | 1.7% net (Q4 survey) | Middle of the range since 1990 |
| Banks tightening business loans, small firms | 5.1% net (Q4 survey) | 61st percentile since 1990 |
| Business loan delinquency | 1.27% (Q3) | 30th percentile since 1987 |
| Bank loans to non-bank lenders | $2.15tn (2 Dec) | 15% of all bank loans, up 18.8% in a year |
| Chicago Fed financial conditions | −0.42 (4 Dec) | Looser than average |

:::footnote
Data: outputs/stage2/credit_indicators.csv. FRED, Federal Reserve H.8 and FEDS Notes. Loans to non-banks stepped up by $40bn in the single week of 1 April 2026, which may be a reclassification and would overstate the 12-month growth.
:::

Banks are not the main constraint so far. The pressure sits outside them, and the survey already shows some tightening for smaller firms. The Fed reports that the default rate on private credit loans is at the upper end of its short history and that payment-in-kind use remains high (Financial Stability Report, 13 Nov 2026). Fitch put the US private credit default rate at 6.3% in the 12 months to Q3, the highest quarterly reading on its record, and at 6.2% for October (ABF Journal). Non-investment-grade public firms have weak interest cover, while investment-grade firms, which owe more than three quarters of the debt of publicly traded nonfinancial firms, remain strong, and the 12-month corporate bond default rate stayed below its median since the financial crisis (Fed).

Defaults are rising among the weakest borrowers, and a large refinancing calendar is coming. The BIS reports that US and euro-area high-yield defaults and downgrades rose about 40% from a year earlier, and that one-year expected default frequencies for high-yield borrowers rose above their 2006 averages (Quarterly Review, December 2026). Moody's trailing 12-month speculative-grade default rate was 4.3% worldwide and 5.2% in the US at the end of October, against a global average of 4.2% (Moody's via First Trust, 24 Nov, as cited in the first edition). J.P. Morgan expects the US leveraged loan default rate to rise from 1.96% in October to 4.5% in 2027 and 4.75% in 2028. It counts $862bn of such debt due from 2027 to 2029, 46% of it rated B3 or lower (Bloomberg, 17 Nov 2026). Moody's says more than 60% of global high-yield bonds maturing from 2027 to 2029 were issued in 2019 to 2021, but it does not expect a broad rise in speculative-grade defaults (12 Nov 2026).

Refinancing costs more. Moody's says new issues price about 100bp above the debt they replace. Treasury yields rose markedly in the six months to late October (Fed), and advanced-economy governments must refinance debt worth 10% to 40% of GDP in 2026 and 2027 (BIS). US federal debt is 121% of GDP. Federal interest outlays, gross of interest received, were 3.9% of GDP in fiscal 2025. We cannot rank that against earlier years: the FRED series switches from net to gross interest in fiscal 2015, and jumps from 1.3% to 2.2% of GDP that year. The BIS says that rising issuance by hyperscalers could intensify competition for investor demand and leave weaker sovereigns more exposed to higher borrowing costs. It finds the effect on government yields small so far. Hyperscaler bond issuance equals 3.2% of US government issuance this year, and in dollar markets a doubling of issuance size went with a rise of about 2bp that did not last.

### Who finances the buildout

| Company, year to latest quarter | Capex, $bn | Share of operating cash flow | Free cash flow, $bn | Net new debt, $bn | Equity raised in offerings, $bn | Leases not started, $bn | Operating income to interest |
|---|---|---|---|---|---|---|---|
| Microsoft | 135.9 | 69% | 60.0 | −7.8 | 0.0 | 364.6 | 51x |
| Alphabet | 159.8 | 89% | 19.8 | 96.6 | 61.9 | 130.5 | 51x |
| Amazon | 215.2 | 128% | −46.9 | 126.0 | 0.0 | 164.9 | 23x |
| Meta | 104.4 | 78% | 28.6 | 54.8 | 0.0 | 355.7 | 30x |
| Oracle (to Aug) | 75.7 | 161% | −28.7 | 36.0 | 24.9 | 288.0 | 4.5x |
| CoreWeave | 27.6 | 384% | −20.4 | 23.4 | 3.0 | 47.4 | below zero |

:::footnote
Company filings on Form 10-Q. Net new debt is debt issued less debt repaid in the cash flow statement. Equity raised in offerings counts stock sold to investors and leaves out employee plan proceeds. Alphabet's $61.9bn is $42.9bn of common stock and $19.1bn of mandatory convertible preferred in the nine months to September. Oracle's $24.9bn is $19.9bn of common stock in the quarter to August and $5.0bn of convertible preferred. CoreWeave sold $3.0bn in private placements. The cash flow statements show more stock issued, $90bn for the five, because they include employee plans. Data: outputs/stage2/ai_financing_summary.csv and data/raw/report_inputs/ai_commitments.csv.
:::

Cash flow pays for most of it. On top of that the five raised $306bn of net new debt and $87bn of equity in a year, and kept $33bn of free cash flow between them. Amazon and Oracle spent more than they earned in cash. Oracle sold $19.9bn of shares and received $11.4bn of customer deposits in the quarter to August alone. The Fed counts more than $680bn of debt issued for advanced computing by October 2026, against $130bn in all of 2023. Investment-grade technology firms issued most of it, and it made up about 31% of non-financial investment-grade issuance.

The base case needs more. Our capex call assumes $1,000bn for Microsoft, Alphabet, Amazon and Meta in 2027. To pay that from cash, their operating cash flow would have to be 48% higher than in the year to September.

The larger number is off the balance sheet. The five have signed $1.3tn of leases that have not started. Alphabet reports $924bn of purchase commitments, $213bn of them due within a year, and $76bn of backstops for data-centre deals. Meta's largest possible loss on data-centre ventures it does not consolidate is $68bn, of which $41bn is a guarantee of what the assets will be worth.

### How data centres are financed

A growing share sits in joint ventures and special-purpose vehicles. Sponsors put in equity, the vehicle borrows through private placements, and the technology firm signs a long lease or guarantee that the lender relies on (BIS, March 2026). Chip makers guarantee the resale value of their chips and take equity in their customers, which the Fed calls circular financing.

The lenders are spread wide. Mutual funds, pension funds and insurers hold most of the large firms' bonds. High-yield funds, life insurers, business development companies and private debt funds hold the riskier tranches of the vehicles. The largest US bank holding companies have close to $1tn of exposure to technology firms, data-centre developers, their vehicles, private credit funds and utilities (Fed). Banks' credit commitments to other financial institutions passed $2.8tn in Q2. Securitisation of data centres is growing and is still small.

### Who carries the risk

CoreWeave carries the most. Its capital spending is 3.8 times its operating cash flow. It owes $47.5bn, of which $10.6bn is classed as current and $13.4bn of principal falls due by the end of 2027. Over the last twelve months its operating result was a loss of $76m against about $2.1bn of interest expense. In the third quarter, operating income of $207m covered 27% of the $769m of interest on its debt. Two customers gave about 30% and 24% of its third-quarter revenue.

Oracle comes next. It earns 4.5 times its interest bill, against 23 to 51 times for the other four, and has $288bn of leases that start between late 2026 and fiscal 2029 with terms of 15 to 19 years.

The model builders are the source of the revenue that the leases count on. Anthropic's prospectus, dated 18 Nov and filed 19 Nov, shows $900.9bn of compute commitments, $451.6bn of them before 2031, against revenue of $33.2bn and an operating loss of $1.3bn in the nine months to September.

:::footnote
Disclosure: Anthropic also develops Claude, the model used to prepare this research.
:::

Credit investors have started to tell them apart. Between 1 June and 21 October the median price of insuring hyperscaler debt rose 36bp, and that of other AI firms, mostly chip makers, 64bp. It moved by single digits for the rest of the market. The widening was largest where free cash flow was weakest (BIS, 7 Dec 2026).

### If the returns disappoint

This is our reading of how it would run, not a finding. AI revenue falls short of the commitments. Builders cut capex and lessees renegotiate or walk away from capacity. Vehicles that depend on one tenant cannot refinance, and their subordinated debt takes the first losses. Life insurers, private debt funds and bank credit lines absorb the next ones. Spreads widen for borrowers with negative free cash flow.

The strong firms stand behind the leases and guarantees. The Fed notes that this may make their economic exposure to a downturn substantially larger than their balance sheets show.

### Three scenarios

We define the scenarios by the Baa spread, which has a long record. The changes below are medians over past episodes, measured from the low in the spread to its high. They describe what happened. They are no forecast, and several episodes overlap with other shocks.

| | Base case | Credit deterioration | Systemic stress |
|---|---|---|---|
| Trigger | Spread stays within 0.75 points of its low | Spread up 0.75 to 2 points | Spread up 2 points or more |
| Episodes since 1990 | The rest of the time | 8 | 1 (2007 to 2008) |
| S&P 500 | Earnings driven | −4% | −39% |
| Nasdaq Composite | | −1% | −35% |
| Chip sales | | −8% | −12% |
| Japan / Korea / Taiwan shares | | −19% / −15% / −5% | −53% / −22% / −42% |
| India / euro area shares | | −13% / −16% | −33% / −47% |
| Indonesia shares | | −26% | −27% |
| Brent / copper / gold | | −14% / −16% / 0% | −31% / −46% / +23% |
| US 10-year yield | | −1.2 points | −2.3 points |
| Rupiah / won per dollar | | +9% / +4% | +24% / +45% |

:::footnote
A positive change in rupiah or won per dollar means a weaker currency. Taiwan has four deterioration episodes, China six and Indonesia seven because their histories are shorter. Episodes whose windows overlapped (2000 and 2001) are one episode. Data: outputs/stage2/stress_episodes.csv and stress_episode_medians.csv.
:::

Nine episodes in 37 years, eight of them deterioration, is about one every four years. That is a historical frequency and we do not attach our own probability to either scenario.

How each scenario travels, from the medians above:

:::cards
- Base | Equities follow earnings {icon=scales} | AI capex grows, funded more by debt. Spreads stay low for strong borrowers and wide for weak ones. The model's base states apply.
- Deterioration | Weak markets fall most {icon=coins} | The S&P 500 fell a median 4% and the Nasdaq 1%, while Japanese, euro-area and Indonesian shares fell 16% to 26%. Brent and copper fell about 15% and gold did not move. The rupiah weakened 9% and the won 4%.
- Systemic | Everything but gold falls {icon=shield} | In 2007 to 2008 shares in every market in the table fell 22% to 53%, copper fell 46% and Brent 31%. Gold rose 23%, the 10-year yield fell 2.3 points and the Fed funds rate 5.1 points. The rupiah weakened 24% and the won 45%. This is one episode, not a distribution.
:::

We would move from the base case on any two of these: the Baa spread above 2.2%, the CCC spread above 15%, a net 20% of banks tightening business loans, or the private credit default rate above 7%. The first is 0.75 points above the 12-month low of 1.46% in the monthly average. These thresholds are our judgment.

### The dollar, rebuilt

The first edition's pages give 105.5 as the DXY on 11 December and 101 as the end-2027 base, so the two figures are consistent. They imply a 4% fall in the dollar. The first edition gave a rate case in words, with the gaps to the yen and the euro trimmed by about 25bp each, and cited bank forecasts of EUR/USD at 1.15 to 1.17. It did not fit rates to the dollar. Its own yield forecasts narrow the US gap over German and Japanese 10-year yields by only 0.12 points. Since 1990 the rate gap has explained 3% of 12-month moves in an advanced-economy dollar index, and adding the Fed balance sheet lifts that to 5% since 2003. Neither gets the dollar to 101. The rebuilt base is 105, with an 80% range of 97 to 114. The chance of 101 or lower is 26%.

The updated record moves the DXY base to 105 and relabels the call as model-derived, from rates and liquidity for the base and from historical dispersion for the odds. The original stays in the frozen record. The odds stay at 45%, the ten-year share of 12-month moves that fall within 3% of the median. The rate model's own spread around 105 would give 35%.

A stronger dollar weakens each of these currencies. The table shows how much weaker each is at the rebuilt and high dollar than in the framework's DXY 101 world, from each currency's measured sensitivity to the dollar since 2000. Stage 3 restates the stance returns in US dollars.

| Currency | Sensitivity to the dollar | Weaker at DXY 105 | Weaker at DXY 109 |
|---|---|---|---|
| Euro | 1.20 | 4.8% | 9.6% |
| Korean won | 0.82 | 3.2% | 6.4% |
| Indonesian rupiah | 0.76 | 3.0% | 6.0% |
| Japanese yen | 0.73 | 2.9% | 5.7% |
| Indian rupee | 0.59 | 2.3% | 4.6% |
| Taiwan dollar | 0.47 | 1.8% | 3.6% |
| Chinese yuan | 0.22 | 0.9% | 1.7% |

The euro moves most. Applied to the framework's base of Rp18,500, the same sensitivity gives Rp19,055 at DXY 105 and Rp19,605 at 109. The first is exactly the top of the band of the USD/IDR call (±3% of 18,500), so a dollar at our rebuilt base puts that call on its edge. We have not changed the call, and the Indonesian stress test in Stage 3 uses Rp20,000.

### What this means for the AI thesis

Our view that AI spending peaks in growth and not in size stands. Its funding has changed. The capex calls now depend on bond, equity and lease markets staying open. That makes the credit spread an input to the AI scenario, which model v1.1 does not have. Call A9, a default by a large data-centre borrower, stays at 20%. CoreWeave's maturities make it the case to watch.

### What we could not get

Public data do not show the full size of private credit to data centres. The Fed's debt count leaves out private placements. We did not get a current company-level maturity schedule for the special-purpose vehicles, or a primary S&P table of 2027 and 2028 maturities. We searched Moody's 2027 outlook and the web for a Moody's default-rate forecast by year, a Bloomberg survey of expected defaults and a BNEF count of data-centre debt, and did not find them, so none is used. The J.P. Morgan and Moody's maturity and default figures above come from the Bloomberg report as carried by EconoTimes and from Moody's own summary page. The ICE spread series on FRED cover only three years.
