# Stage 2 report: global credit markets and financial stress

First run 14 December 2026, revised 19 December 2026 after an independent review (see RUN-1-SUMMARY). Draft chapter: `chapters/stage2-credit.md`. Code: `outlook-2027/quant/models/credit.py`.

## 1. What was added

- A credit chapter: spreads against their history, lending, defaults, refinancing, sovereign pressure, non-bank lenders.
- AI infrastructure financing from company filings to Q3 2026: capex, free cash flow, net new debt, equity raised, leases not started, purchase commitments, contingent exposure, CoreWeave maturities.
- Answers to the six AI financing questions, and a transmission chain that the chapter labels as our reading.
- Three scenarios with the median move of 18 series in past episodes since 1990.
- Default and maturity evidence: BIS on high-yield defaults, J.P. Morgan's leveraged loan forecast and the $862bn due 2027 to 2029 (Bloomberg report, read through EconoTimes), Moody's on the 2019 to 2021 vintage.
- The dollar rebuilt from rate gaps and the Fed balance sheet, and each currency's sensitivity to a stronger dollar (fix F6).

## 2. What was corrected

| Item | Was | Now |
|---|---|---|
| DXY base for end-2027 | 101.0, with a rate case in words (gaps trimmed by about 25bp) and bank euro forecasts but no fitted link | 105.0 in the updated record (rows U068 to U070, decision R2-F6). The frozen original keeps 101.0. The first edition did cite bank euro forecasts. The odds on a ±3% band stay at the F4 figure of 45%. The rate model's own spread would give 35%. The label now reads model-derived for the base and for the odds separately (row U073) |
| DXY 105.5 against 101 | Read as a possible inconsistency | Consistent. 105.5 is the 11 December spot and 101 the end-2027 base |
| Credit coverage | The audit section quoted HY and IG spreads over three years | Adds long-history series, which show broad credit still cheap, and the CCC tail, which is not |
| Meta net new debt (review) | $29.9bn | $54.8bn. The first run lost the Q2 2026 debt issue in the quarter arithmetic |
| Meta interest cover (review) | 37x | 30x |
| Alphabet financing (review) | Equity omitted | $61.9bn raised in nine months: $42.9bn common stock and $19.1bn mandatory convertible preferred |
| Five hyperscalers' equity (review) | Not shown | $87bn raised in offerings (Alphabet $61.9bn, Oracle $24.9bn). The cash flow statements show $90bn of stock issued, because they include employee plans. The second review caught this. CoreWeave sold $3.0bn in private placements, which the first pipeline read as zero |
| CoreWeave maturities (review) | $11.0bn "due within 12 months" | $10.6bn classed as current, and $13.4bn of principal due by end-2027. Operating income of $207m in Q3 covered 27% of the $769m interest on debt |
| Narrative that the buildout "stopped paying for itself" (review) | Stated | Replaced. The five kept $33bn of free cash flow between them. Amazon and Oracle were negative. The money raised is $306bn of debt and $90bn of equity |
| Federal interest burden (review) | "Net interest 3.9% of GDP, the most on record" | Gross interest outlays, 3.9% of GDP in fiscal 2025. The FRED series switches from net to gross interest in fiscal 2015 (1.3% to 2.2%), so it cannot rank the level against earlier years. The first fix claimed "the highest since 1940" and the second review showed that was wrong |
| Episode count and medians (review) | 9 deterioration episodes, with the 2000 and 2001 episodes counted twice | 8 deterioration and 1 systemic. Overlapping episodes are merged |
| Scenario cards (review) | Said chip and equipment shares lead the fall and foreign money leaves Indonesia | Rewritten from the medians. Neither claim had a source |
| Baa trigger (review) | 2.3% | 2.2%, which is 0.75 points above the 12-month low of 1.46% in the monthly average |
| Wording (review) | BIS and Fed statements as findings | BIS says issuance "could intensify" competition. The Fed says exposure "may be" larger than balance sheets show |
| Emerging-market returns under a stronger dollar (review) | A table of US-dollar returns built on hand-typed local returns | Removed. The table now gives only each currency's sensitivity and move. Stage 3 holds the dollar returns |
| Prospectus date | 19 Nov | Dated 18 Nov, filed 19 Nov |
| Banks "are not the constraint yet" (review) | Unqualified | "Not the main constraint so far", with the small-firm survey reading, and a caveat that a $40bn one-week step in non-bank loans on 1 April may be a reclassification |

## 3. Which original conclusions changed

- DXY: the softer-dollar base is withdrawn in the updated record. The framework says the emerging-market calls depend on it, so they are tested at 105 and 109.
- A dollar at 105 puts the rupiah at Rp19,055, exactly at the top of the band of the USD/IDR call. The call is flagged and not changed.
- At DXY 105 the euro area is the currency most affected (4.8% weaker than at 101). Stage 3 re-grades the euro stance and finds it a split decision.
- "AI spending peaks in growth, not in size" stands. Its funding does not: the base case for 2027 needs 48% more operating cash flow than the four firms made in the year to September, or more borrowing or equity.
- No probability on a predictions call changed in this stage.

## 4. Which data remains unavailable

- Net interest as a share of GDP over a long history: not obtained. The FRED series is gross from 2015 and net before.
- Company-level maturity schedules for data-centre special-purpose vehicles: not public.
- Size of private-credit lending to data centres: the Fed's debt count excludes private placements.
- A primary S&P table of 2027 and 2028 maturities: not found (searched S&P Global Ratings and news coverage). A Moody's default-rate forecast by year, a Bloomberg survey of expected defaults and a BNEF count of data-centre debt were looked for on Moody's own page and on the web, and not found. None is quoted.
- The J.P. Morgan and $862bn figures come from the Bloomberg report as carried by EconoTimes, not from J.P. Morgan's own page.
- ICE BofA spreads before December 2023: FRED no longer carries them.
- IMF Global Financial Stability Report of October 2026: the IMF site refused the download. Not quoted.
- Fitch's own release: the site asks automated clients for a reason. The 6.3% and 6.2% are quoted from ABF Journal's reports of it.
- OpenAI's commitments: private company, no filing.

## 5. Which assumptions remain uncertain

- The four warning thresholds are judgment.
- The episode medians rest on eight deterioration episodes and a single systemic one (2007 to 2008). Taiwan has four, China six and Indonesia seven.
- The dollar model explains about 5% of past moves. 105 is close to "no change", which is what the backtest supports for currencies, and banks forecast a weaker dollar.
- Currency sensitivities to the dollar are full-sample slopes since 2000.
- A credit driver is still not in model v1.1. Adding one changes published probabilities and is the owner's decision.
- The non-bank loan series may contain a reclassification in April 2026.

## Source documents read

| Document | Date | Used for |
|---|---|---|
| Federal Reserve, Financial Stability Report (pages 9 to 33, 44 and 55 of the file) | 13 Nov 2026 | Data-centre debt, obligations, lenders, private credit, coverage |
| BIS Quarterly Review, "Rising financing costs bite into markets" and box B | December 2026 | CDS repricing, sovereign refinancing, issuance shares, high-yield defaults |
| BIS Quarterly Review, on- and off-balance sheet borrowing | 16 Mar 2026 | Vehicle structures |
| Forms 10-Q of Microsoft, Alphabet, Amazon, Meta, Oracle and CoreWeave | Q3 2026 | Commitments, concentration, equity and debt flows |
| Anthropic prospectus, Form 424(b)(4), dated 18 Nov, filed 19 Nov | Nov 2026 | Commitments, revenue |
| Moody's 2027 Global Credit Outlook (summary page) | 12 Nov 2026 | Refinancing vintage, default outlook |
| EconoTimes report of Bloomberg on J.P. Morgan | 18 Nov 2026 | Leveraged loan default forecast, maturities |

Disclosure: Anthropic makes the AI model that was used to prepare this revision. Its figures here are read from its filing.
