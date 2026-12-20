# Stage 4 report: earnings revisions and market breadth

Run date 20 December 2026, data to the close of Friday 18 December. Draft chapter: `chapters/stage4-breadth.md`. Code: `outlook-2027/quant/models/breadth.py`, `fetch_breadth.py`, `fetch_latest.py` and `extract_stage4_docs.py`. Outputs: `outlook-2027/quant/outputs/stage4/`.

The first draft was written on data to 11 December and failed an independent figure review. It was then moved to the newest data available (prices and holdings to 18 December, FactSet's edition of 18 December, J.P. Morgan's guide of 17 December) and every figure in the chapter was rerun. Stages 1 to 3 were not touched and still read the book's data cut.

## 1. What was added

- **A breadth dashboard for the S&P 500.** Share of members above the 200-day average, the advance-decline line, new highs and lows, equal weight against cap weight, and each member's contribution to the year's return. Prices are closes to 18 December for the 503 shares held by SPY on 17 December, with their weights moved to the 18 December close using each member's return.
- **Concentration.** Top-ten share, effective number of stocks and sector weights for the S&P 500, and top-ten shares from MSCI factsheets for eight markets and the world.
- **Reported earnings breadth from filings.** Net income and operating income for the first nine months of 2024, 2025 and 2026, from SEC company data: growth with and without the Magnificent 7, the share of companies that grew, the median, and how much of the increase the top ten made.
- **Expected earnings breadth.** FactSet's sector growth for 2026 and 2027 and how it moved since 30 September, weighted by each sector's share of earnings, to show technology's share of the 2027 increase and a sensitivity to technology growth. FactSet's fourth-quarter revisions, guidance and the third-quarter beat rate. New in the 18 December edition and now used: FactSet's company view of 2027, in which expected growth falls from 16.4% to 9.5% without NVIDIA and Micron (so they supply at least 42% of it, and about half at their share of 2026 earnings), and the Magnificent 7 are expected to grow 14.0% against 17.3% for the other 493.
- **Regional earnings momentum.** The change in the level of 2027 consensus earnings between 13 October and 17 December for eight markets, from J.P. Morgan Asset Management's guide.
- **One reading for each of three questions** (price, reported earnings, expected earnings), each a diffusion index with natural neutral points and a confidence.

## 2. What was corrected

| Item | Was | Now |
|---|---|---|
| "Equal weight beat cap weight by about 6 points, which confirms broadening" (first edition, "The rally broadens") | Read as broadening in the market | Equal weight led on 193 of 243 trading days, but the lead came and went: 6.3 points at the end of February, −2.0 at the end of May and −3.2 on 30 September. The lead of 5.2 points on 18 December was made after the 6 October peak, when the cap-weighted index fell 6.6% and equal weight rose 0.9% |
| "Earnings momentum is negative in Korea" | From a cut of 4.55tn won to SK hynix's consensus | The 2027 earnings level of the MSCI Korea index rose 5.6% in two months. China is the only market with a cut (−5.1%) |
| "We did not compute the share above the 200-day average or the advance-decline line" | Not computed | Computed from constituent closes: exactly half (250 of 500 members with a 200-day average) above, advance-decline line below its own 200-day average |
| "US earnings revisions are positive, which is unusual" | Stated for the index | Still true for the index (+1.1% against an average fall of 2.4%), and now qualified: three sectors raised and eight cut, and energy and technology carry the rise |

Corrections to our own first draft, found while rerunning it: the chapter said two sectors with negative 2027 growth where energy is a third, and it printed 9% for 2025 net income growth without the Magnificent 7 where the figure is 9.5%, which rounds to 10%.

## 3. Which original conclusions changed

- No call, probability or stance changes, and nothing is appended to the update log.
- The first edition's conclusion "US performance is broadening and becoming less concentrated" is split in three. Reported profits are broadening, the price lead of equal weight has come and gone during the year and is large now because the leaders fell, and the profits expected for 2027 are concentrated (technology is 84% of the increase and two companies are at least 42%).
- Stage 3's US base is 2.8% above the 18 December close, against 6.2% above the 11 December close, because the index rose 3.3% in the week. It now needs the multiple to fall 12.2% on consensus earnings (it was 9.2%) and, at an unchanged multiple, technology earnings growth of only about 1% (it was about 12%). Whether the base still marks the middle of the range is a decision for the call book. This stage does not make it.

## 4. Which data remains unavailable

- **Company-level analyst upgrades and downgrades for the S&P 500.** Searched: Nasdaq's analyst pages (carry up and down counts by company), FactSet's weekly report (sector-level only, six sectors with company counts) and Yahoo Finance (needs a session token and was not tried). Nasdaq answered the first requests and then refused all further ones, so the data were not obtained. The script does not work around that.
- **Constituent-level breadth outside the US.** No free source found for Japan, Europe, Korea, Taiwan, China or India.
- **Breadth history before December 2021 and history that follows membership changes.** The five years of closes cover today's members only.
- **Company-level consensus for 2027 beyond FactSet's two named contributors.** Needed for a full company-level concentration of expected growth. The sector weighting stands in for it.
- **The currency basis of J.P. Morgan's growth rates** for single Asian markets. The guide does not state it.
- **Filings after 14 December.** The SEC company files were taken on 14 December and not refreshed. Calendar-year companies filed their third quarter by early November, so the first nine months are complete. Companies with off-cycle years that file later drop out of the sample.

## 5. Which assumptions remain uncertain

- Sector weights in the 2027 table are shares of 2026 earnings from net income in filings, which include investment gains at Alphabet and Amazon. The weighted total (15.5%) is 0.9 points under FactSet's 16.4%. The weights cover 89% of the index's weight: 49 companies with no net income found (8.5% of the weight) and 21 with a loss (2.4%) are left out. Scaling each sector up to its full index weight leaves technology at 83.8% of the increase, so 84% is a good estimate and not an exact figure, and FactSet's company view (at least 42% from two companies) points the same way.
- Two price indicators sit exactly on their line on 18 December: 250 of 500 members above the 200-day average, and 250 of 500 beating the index. Both read narrow because the test is more than half. One day earlier the share above the average was 47%, and on 15 and 16 December it was 43%. The price reading is a close call. The share above the average also depends on carrying a missing close forward for up to five days: without that rule 455 members have an average and 51.4% are above it, which would read broad.
- Operating income covers 74% of the index's weight, because banks and some others do not report it. Growth is a sum, so it follows the large movers (NVIDIA, Micron, Alphabet, Amazon). The median and the share of companies that grew are the breadth measures.
- The share above the 200-day average and the advance-decline line leave out companies that left the index, and the percentile of 19% uses about four years, since the average needs 200 days of closes. A missing close takes the last close for up to five days.
- Weights of the SPY holdings of 17 December are moved to the 18 December close with each member's return. Any change of share counts at the index's quarterly rebalance around 18 December is not reflected.
- Contribution to the year's return backs start-of-year weights out of today's weights and returns. It ignores changes in share counts.
- Regional momentum for the US, Japan and the euro area comes from whole-number growth rates and is good to about one point.
- The sector table and the third-quarter beat shares were read by eye from tables printed in FactSet's report (images in the PDF), at 300 dpi for the growth tables. The file `factset_sectors.csv` says so. The Magnificent 7 growth for 2026 comes from a chart table and is in `factset_chart_reads.csv`.
- The diffusion readings have no weights and treat each indicator alike. Neutral points come from definitions where one exists, and a few are judgments (for example growth without the Magnificent 7 being at least half the index's).
- Net income and operating income samples differ by year, because companies that had not filed a quarter, such as Broadcom, drop out. Standalone quarters shorter than 60 days are not counted as quarters.
- The monthly equal-weight figures use RSP and SPY and stop at 30 November.

## Source documents read

| Document | Date | Used for |
|---|---|---|
| FactSet, Earnings Insight | 18 Dec 2026, 11 Dec 2026 (one sentence on investment gains at Alphabet and Amazon, page 6, recorded with its URL and hash in `factset_20261211_note.csv`) and 6 Nov 2026 | Revisions, guidance, sector growth, company view of 2027, surprise averages |
| J.P. Morgan Asset Management, Guide to the Markets, Asia | Data of 13 Oct 2026 (Internet Archive copy) and 17 Dec 2026 | Regional earnings momentum |
| MSCI index factsheets | 30 Nov 2026 | Concentration by market |
| State Street, SPY holdings | 17 Dec 2026 | Weights, share counts |
| SEC XBRL company data, 5 tags | Taken 14 Dec 2026 | Reported earnings |
| Yahoo Finance daily closes | To 18 Dec 2026 | Breadth, contribution, equal weight |
| Wikipedia, list of S&P 500 companies | 14 Dec 2026 | Sector and SEC identifier of each member |

The price and holdings files carry their providers' terms and sit in commits of their own so they can be dropped before any push.
