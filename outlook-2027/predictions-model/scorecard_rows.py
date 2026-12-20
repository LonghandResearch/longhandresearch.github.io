# id | call | driver | graded on   (probabilities come from outputs/calls.csv)
ROWS = """E1|World electricity demand grows 3.0% or more in 2027 (base 3.7%)|AI, energy|IEA's latest 2027 estimate by 31 Dec 2027
E2|Renewables generate more power than coal across 2027|Judgment|IEA or Ember full-year 2027 data
E3|Solar installations in 2027 reach 600 GW DC or more (base 640)|Energy|BNEF's latest estimate
E4|Battery storage additions in 2027 reach 230 GW or more (base 222)|Energy, AI|BNEF's latest estimate
E5|US electricity demand grows 2.5% or more in 2027 (base 2.6%)|AI|EIA STEO, latest 2027 estimate
E6|No SMR is in commercial operation in North America or Europe|Judgment|Operator announcements, 31 Dec 2027
E7|World coal demand in 2027 is within 1.5% of 2026's 8.94 Gt|Energy, China|IEA Coal 2027 (December)
E8|Brent closes 2027 within 10% of $76 (framework call, kept at 50% there)|Energy|ICE Brent close, 31 Dec 2027
E9|World liquids consumption in 2027 is 104.0 mb/d or more|Energy|EIA STEO, December 2027
E10|EVs are 30% or more of new car sales worldwide in 2027 (base 32%)|Energy|IEA or Rho Motion full-year data
A1|Microsoft, Alphabet, Amazon and Meta report $950bn or more of 2027 capex|AI (cluster)|Company annual reports, early 2028
A2|Nvidia revenue in the quarter reported in Nov 2027 is $160bn or more|AI (cluster)|Nvidia Q3 FY2028 release
A3|METR reports a public model with a 50% time horizon of 150 hours or more|Judgment|METR, by 31 Dec 2027
A4|A model scores 70% or more on the Remote Labor Index|Judgment|Vendor or benchmark report
A5|The price of fixed AI capability still falls 10x or more a year|Judgment|Epoch AI's latest update
A6|A big-four hyperscaler cuts its 2027 capex guide during 2027|AI (cluster)|Company earnings calls
A7|EU high-risk (Annex III) duties start on 2 Dec 2027 with no new delay|Judgment|Official Journal of the EU
A8|Congress enacts federal preemption of state AI laws|Judgment|Congress.gov
A9|An AI data-centre borrower with over $10bn of liabilities defaults or files|AI (cluster)|Court filings, rating agencies
A10|OpenAI or Anthropic prices an IPO|AI|Exchange listing
A11|TrendForce's 2027 top-9 cloud capex estimate stays at $1.4tn or more|AI (cluster)|TrendForce, latest 2027 release
S1|SPARC makes first plasma|Judgment|CFS announcement
S2|IBM demonstrates its linked 1,040-qubit system|Judgment|IBM
S3|FDA approves CagriSema|Judgment|FDA
S4|FDA approves a drug whose molecule was discovered with AI|Judgment|FDA, company release
S5|Starship transfers propellant ship to ship in orbit|Judgment|SpaceX, NASA
S6|Artemis III launches|Judgment|NASA
S7|Vast Haven-1 launches|Judgment|Vast
S8|Humanoid robot shipments in 2027 reach 100,000 or more|Judgment|TrendForce or Counterpoint full-year data
S9|Waymo announces 1 million paid rides a week|Judgment|Waymo
S10|Tesla customer cars drive unsupervised on public roads anywhere|Judgment|Tesla, regulators
S11|China's BEST fusion machine is declared complete|Judgment|Chinese Academy of Sciences
S12|14% or more of US adults take a GLP-1 for weight loss|Judgment|Gallup's next reading
S13|Quantinuum launches Sol|Judgment|Quantinuum
S14|SPARC shows Q above 1 in 2027|Judgment|CFS, peer review
X1|WSTS puts the 2027 chip market at $2.4tn or more (base $2.45tn)|AI (cluster)|WSTS autumn 2027 release
X2|DRAM contract prices fall quarter on quarter in some quarter of 2027|AI (cluster)|TrendForce
X3|TSMC's 2027 revenue grows 30% or more in US dollars|AI (cluster)|TSMC full-year results, Jan 2028
X4|EU-27 defence spending in 2027 is €490bn or more (base €495bn)|Judgment|EDA defence data
X5|LME copper closes 2027 within 10% of $12,800/t (framework call, kept at 50% there)|AI, China|LME cash, 31 Dec 2027
X6|LME nickel closes a month at $17,000/t or more|China|LME month-end cash
X7|China lithium carbonate averages CNY 80k to 120k/t|Judgment|SMM or Mysteel average
X8|Kemendag CPO reference price averages US$950/t or more in 2027|El Niño, energy|Kemendag monthly reference prices
X9|Lilly's 2027 revenue is $110bn or more|Judgment|Lilly full-year results, early 2028
X10|China lets its paused extra rare-earth controls take effect|Judgment|MOFCOM
W1|US unemployment for Nov 2027 is 3.8% to 4.6% (base 4.3%)|AI, rates|BLS, December 2027 release
W2|US productivity grows 2.0% or more on the year in Q3 2027|AI (cluster)|BLS
W3|60% or more of US employees use AI at work|Judgment|Gallup 2027 reading
W4|AI-attributed US job cuts reach 200,000 or more in Jan to Nov 2027|AI|Challenger, Gray & Christmas
W5|The young, most-exposed workers' gap reaches 22% or more|Judgment|Stanford Digital Economy Lab
W6|Recent graduates' unemployment is 6.0% or more|Judgment|NY Fed, latest 2027 reading
I1|Indonesia's 2027 coal output is 700 Mt or less (base 690)|Judgment|ESDM full-year data
I2|Indonesia's approved 2027 nickel ore quota is 260 Mt or less|Judgment|ESDM RKAB approvals
I3|Indonesia's operating data-centre capacity reaches 800 MW (base 820)|AI (cluster)|Komdigi or IDPRO
I4|At least 1 GWp of the 100 GW solar programme is operating|Judgment|ESDM, PLN, Danantara
I5|PLN launches its nuclear tender or partner selection|Judgment|PLN
I6|The Firmus and DayOne AI campus in Batam starts operating|AI|Company announcements
I7|Indonesian CPO output in 2027 is below 2026's|Judgment|GAPKI full-year data
I8|The B50 biodiesel mandate is still in force at end-2027|Judgment|ESDM regulation
I9|BI-Rate is above 6.00% at end-2027|Rates|Bank Indonesia
U1|The next PJM base auction held in 2027 clears at its price cap|AI|PJM results
M1|Coal basket (ADRO, AADI, PTBA, ITMG) underperforms the IHSG|Energy, China|Total return, calendar 2027
M2|Nickel ore owners (ANTM, INCO) beat smelters (NCKL, MBMA)|China|Total return, calendar 2027
M3|Palm-oil basket (TAPG, AALI, LSIP) outperforms the IHSG|El Niño, energy|Total return, calendar 2027
M4|PGEO outperforms the IHSG|Energy, rates|Total return, calendar 2027
M5|Big-four banks (BBCA, BBRI, BMRI, BBNI) underperform the IHSG in 1H27|MSCI, rates|Total return, Jan to Jun 2027
M6|US power and grid basket (VST, CEG, GEV, ETN, PWR, VRT) beats the S&P 500|AI|Total return, calendar 2027
M7|NVDA underperforms the US power and grid basket|AI|Total return, calendar 2027
M8|MU underperforms the S&P 500|AI|Total return, calendar 2027
M9|XOM and CVX underperform the S&P 500|Energy|Total return, calendar 2027
M10|CRWV ends 2027 below $40.75 (11 Dec 2026 close)|AI|Nasdaq close, 31 Dec 2027"""
