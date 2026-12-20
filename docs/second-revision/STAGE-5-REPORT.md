# Stage 5 report: global liquidity and financial conditions

Run date 20 December 2026, data to 18 December where a source has it. Draft chapter: `chapters/stage5-liquidity.md`. Code: `outlook-2027/quant/models/liquidity.py`, `fetch_liquidity.py` and `fetch_latest.py`. Outputs: `outlook-2027/quant/outputs/stage5/`.

The first draft was written on data to 9 and 11 December and failed an independent figure review. It was then moved to the newest data available and every figure in the chapter was rerun. The newest files are in `data/raw/latest/`. Stages 1 to 3 do not read that folder and still read the book's data cut.

## 1. What was added

- **The plumbing.** Fed assets, Treasury and mortgage holdings, reserves, the Treasury's account, overnight and foreign reverse repo, currency, custody holdings for foreign officials, swap lines, and net liquidity as a market convention. Levels and changes over 13, 26 and 52 weeks, to the Fed's data of 16 December (18 December for the overnight reverse repo).
- **Reserves to the end of March 2027** from the balance sheet identity, in five cases and from two starting dates (16 and 9 December), using the Treasury's 2 November borrowing plan ($1.0tn of cash by the end of March) and the New York Fed's announced purchases.
- **The New York Fed's purchase schedule.** About $10bn of reserve management purchases and $12.4bn of reinvestment purchases for 14 December to 14 January, after four monthly periods with no reserve management purchases. Read from the New York Fed's operations page.
- **A measured test of when funding pressure shows.** Daily SOFR less the rate on reserves against the level of reserves, and against reserves as a share of bank assets, since 2024, to 17 December.
- **Dollar funding and financial conditions.** SOFR and repo use, swap lines, BIS dollar credit outside the US and to emerging markets, the NFCI and its parts, real yield, breakeven, term premium, Baa spread, three Fed dollar indexes with a percentile, and the DXY to 18 December.
- **Measured links from liquidity to prices.** Quarterly changes since 2003 for five drivers against seven outcomes, with the crisis years left out and with each half of the sample on its own. These use the book's monthly panel and end in the third quarter of 2026, so they did not move.
- **Rupiah and IHSG against the dollar and the real yield**, and the framework's dollar cases (DXY 101, 105 and 109) applied from the 18 December DXY of 106.29 and the JISDOR fixing of Rp18,423.
- **Bank Indonesia's rate decision of 16 December** (BI-Rate +25bp to 6.25%), read from its press release.
- **One reading for each of three groups** (quantity, funding, price), each a diffusion index with natural neutral points.

## 2. What was corrected

| Item | Was | Now |
|---|---|---|
| "The Fed's balance sheet is growing again" (first edition, "The price of money") | Total assets up from $6.57tn in January to $6.74tn | True for the year (+$193bn to 16 December) and not for the last two quarters: total assets are +$13bn in 26 weeks and +$3bn in 13, and reserves (Wednesday level) are $14bn lower than a year ago |
| "Funding markets are calm" | Stated | Not easy: SOFR was 13bp above the rate on reserves on 30 November, with reserves at $2.93tn and $2.91tn on the Wednesdays either side and the 99th percentile 20bp above, and the Fed's repo facility took $22.8bn on 27 November. SOFR sat above the rate on reserves on 46% of the last 63 trading days and was 5bp above on 15 December |
| Stage 2: "a dollar at the rebuilt base puts the Rp18,500 call on its edge" | Anchored on the framework's base | Still correct on the framework's base (Rp19,051 against an edge of Rp19,055). Anchored on the spot, the dollar alone leaves the rupiah near Rp18,300. The call turns on the Indonesia-specific pressure the base carries (4.4%), not on the dollar |
| The 2019 repo spike as the yardstick for scarce reserves | Implicit in the usual comparison | Reserves are $823bn above the 2019 share of bank assets, but pressure appeared at 11.6% of bank assets in October 2025. Today's share is 11.1%, the lowest since 2024 |

## 3. Which original conclusions changed

- No call, probability or stance changes, and nothing is appended to the update log.
- The first edition's reading that liquidity is benign and the risk lies only in the price of money is replaced by a reading that funding and price are tighter and the balance sheet is split. The plumbing needs Fed purchases of $84bn by the end of March to avoid reserves under $2.9tn, counting from 16 December ($62bn from 9 December). From the 16 December reading, the announced $10bn a month is less than half the pace that needs.
- The first edition's claim that the cost of money compresses multiples "through a channel the text does not show" has no measured support at quarterly frequency (correlation of real yield changes with CAPE changes of −0.09 without the crisis years). It stays as a judgment.
- The DXY base of 105 in the updated record is not contradicted. It is 1.2% below the 18 December close of 106.3, and we found no liquidity evidence for the 5% fall the original 101 needs.
- G-FED (4.75% upper bound at the end of 2027) matches the 9 December median projection of the FOMC, whose range is 4.50% to 4.75%. G-UST (4.75%) is 23bp under today's 4.98%, inside its band and 2bp from the upper edge.
- Bank Indonesia's hike, made in part to stabilise the rupiah, is consistent with the Indonesia-specific pressure in the rupiah call. We have no measure of its size and leave the 4.4% as it is.

## 4. Which data remains unavailable

- **The New York Fed's reserve demand elasticity.** The page is an interactive chart with no file we could reach.
- **Cross-currency basis spreads.** Not in any free source we found.
- **Foreign portfolio flows into emerging markets by country** (paid sources: IIF, EPFR).
- **Indonesia's foreign holdings of government securities after May from the primary DJPPR file.** The file we found ends in May. A later figure appears in the first edition and was not checked.
- **The Fed's bill purchases after 14 January.** The New York Fed has scheduled only the month to that date.
- **IDX foreign flows for the week to 18 December.** The weekly file is the owner's and the latest one we hold is for 11 December.
- **FRED series after the dates in the chapter's table.** FRED answered our earlier requests and then returned "Access Denied" on 20 December, so the script stopped and did not work around it. The NFCI and its parts (4 December), the Baa spread (10 December) and the broad and advanced-economies dollar indexes (4 December) are copies taken on 14 December. The term premium and the emerging-market dollar index were taken on 19 December and the adjusted NFCI on 20 December, before the refusal, and all three stop at 11 December. The 10-year Treasury and real yields for 18 December come from the Treasury's own curves, and the dollar to 18 December is the DXY from Yahoo Finance.

## 5. Which assumptions remain uncertain

- Net liquidity (assets less the Treasury's account and overnight reverse repo) is a market convention, not an official measure.
- The reserves path holds everything but the Fed's purchases, the Treasury's cash and currency flat. Reserves moved $123bn in the week to 16 December as the Treasury's cash rose $101bn, so the starting date matters. For the end-March path, bank assets grow at their 52-week pace from the latest H.8 reading (week of 9 December). The 11.1% share on 16 December uses that 9 December level held flat. The announced-purchases case assumes $10bn a month continues to the end of March, which the New York Fed has not said.
- The funding-pressure table rests on 46 days under $2.9tn in six runs. The $2.9tn line is a bin edge chosen after seeing the table. Reserves demand grows with bank assets, so a dollar threshold drifts up over time. The share-of-bank-assets view has no sharp threshold and is the more cautious one.
- The readings use 26 weeks. Total assets (+$13bn) and net liquidity (+$42bn) read easy on small changes, and net liquidity read tighter on 9 December (−$4bn). SOFR above the rate on reserves on 46% of 63 days reads easy and three more days would flip it. The quantity group is split at 2 of 4.
- The correlation table has 35 pairs, so about two would pass at 5% by chance. Dropping 2008, 2009 and 2020 removes twelve quarters and is a judgment about what counts as a crisis.
- The NFCI is built partly from stock and credit prices, so its link to them is partly mechanical.
- The rupiah and IHSG regressions explain 21% of quarterly moves each. The real-yield terms are not significant. The IHSG series is the OECD monthly share price index. The IHSG level of 5,192 on 18 December is Yahoo Finance's close of the Jakarta Composite.
- The dollar cases use the advanced-economies index for the regression and the DXY level of 106.29 for the starting point. The two are different indexes and are mapped by percentage change.
- Custody holdings for foreign officials may fall from selling, a change of custodian or valuation, and the data do not say which.

## Source documents read

| Document | Date | Used for |
|---|---|---|
| Federal Reserve, FOMC statement and implementation note | 9 Dec 2026 | Target range, reserves policy |
| Federal Reserve, Summary of Economic Projections (through ALFRED) | 9 Dec 2026 | Median path for 2027 |
| Federal Reserve Bank of New York, Treasury securities operations page | Schedule of 14 Dec 2026 to 14 Jan 2027 | Reserve management and reinvestment purchases |
| US Treasury, marketable borrowing estimates and refunding statement | 2 and 4 Nov 2026 | Borrowing and cash balance plan |
| US Treasury Fiscal Data, Monthly Statement of the Public Debt and Daily Treasury Statement | To 30 Nov and 17 Dec 2026 | Marketable debt outstanding, the Treasury's account |
| US Treasury, daily par and real yield curves | To 18 Dec 2026 | 10-year yield and real yield |
| Federal Reserve H.4.1, H.8 and market rates, through FRED | To 16 and 17 Dec 2026 | Plumbing, funding, conditions |
| BIS, global liquidity indicators | Q2 2026 | Dollar credit abroad |
| DJPPR, non-resident holdings of tradable government securities | January to May 2026 | Indonesian bond flows |
| Bank Indonesia, press release and JISDOR | 16 Dec and 18 Dec 2026 | BI-Rate, rupiah fixing |
| Yahoo Finance daily closes | To 18 Dec 2026 | DXY, IHSG |
| IDX weekly statistics, through the site's weekly files | To 11 Dec 2026 | Foreign net sales of shares |
