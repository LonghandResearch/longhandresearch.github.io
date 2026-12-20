# Run 2 summary: Outlook 2027 second revision, Stages 4 and 5

20 December 2026, data to the close of 18 December. Branch `claude/laughing-agnesi-f8a74f`, in the worktree `.claude/worktrees/gifted-ramanujan-df2935`, built on the fixed run 1 (`6a957ce`) and its later copper fix (`3ad7aa4`, merged locally on 20 December). Committed locally. Nothing pushed, no page or PDF changed, `forecast_register_original.csv` untouched (SHA-256 `ebe1d628…98b1`).

## Data cut

The first draft used data to 9 and 11 December. On 20 December the user asked for the newest data, so the two chapters were rerun on it: closes to 18 December, SPY holdings of 17 December, FactSet's Earnings Insight of 18 December, J.P. Morgan's guide of 17 December, the Fed's H.4.1 of 16 December, funding rates to 17 December, the Treasury's yield curves to 18 December, the DXY and the IHSG to 18 December, the JISDOR fixing of 18 December, the New York Fed's purchase schedule and Bank Indonesia's rate decision of 16 December. Stages 1 to 3 still read the book's data cut, so their outputs and the numbers carried over from run 1 did not move. The newest files sit in `data/raw/latest/`.

FRED answered our earlier requests and then returned "Access Denied" on 20 December. The script stopped and did not work around it. The NFCI and its parts, the Baa spread and the broad and advanced-economies dollar indexes therefore stay at copies taken on 14 December, and the term premium, the adjusted NFCI and the emerging-market dollar index stop at 11 December. The chapter dates every row.

## Review result

A fresh Claude subagent (`longhand-fact-checker`) checked the first version on 20 December. It was not Codex and not a human. It failed it: 6 errors that changed a printed figure or a conclusion, 4 smaller ones and 5 wording points. The main ones, all fixed: the monthly equal-weight series was dated one month early and the claim that cap weight led until 30 September was wrong for most of the year, reserves mixed a weekly average with a Wednesday level, the funding-pressure table was called one episode when it is six runs, short stub quarters were counted as quarters, a missing close dropped 48 members from the breadth base, and the overweights were said to be more concentrated than the US when Japan is not. Wording that claimed more than the sources say was softened. The data refresh changed most printed figures after that review. A second pass on the refreshed state returned PASS WITH FIXES: one wrong figure (Apple's contribution), a share (42%) that was really a lower bound, four claims the data did not support (the pattern of the equal-weight lead, "funding is calm", the causes of the revisions and "conservative" technology weights) and a set of smaller wording and labelling points. All are fixed and the pipeline rerun. A third pass read those fixes and returned PASS WITH FIXES: no wrong figure and no changed conclusion, six small label and wording points, all fixed since. The last round of wording fixes has not been read again, and it changes no figure.

## Read these

| File | What it is |
|---|---|
| `chapters/stage4-breadth.md` | Draft chapter: earnings revisions, breadth, concentration, regional momentum |
| `chapters/stage5-liquidity.md` | Draft chapter: Fed balance sheet, reserves to March, funding, conditions, rupiah and IHSG |
| `STAGE-4-REPORT.md`, `STAGE-5-REPORT.md` | Added, corrected, changed, unavailable, uncertain |
| `../../outlook-2027/quant/README.md` | How to rerun everything, files that can be dropped before a push |

## The findings that matter

1. **Reported profits are broad and broadening. Expected profits are not.** In the first nine months of 2026, 82% of companies with an operating income line grew it, and the median grew 16%. Without the Magnificent 7, operating income grew 41%, against 2% two years ago. For 2027, technology supplies 84% of the expected increase in S&P 500 earnings and the other ten sectors are expected to grow 3.6%. FactSet's company view of 18 December points the same way: expected growth is 9.5% without NVIDIA and Micron, against 16.4%, so they supply at least 42% of it, and the Magnificent 7 are expected to grow 14.0% against 17.3% for the rest. The expected growth is not carried by the Magnificent 7 as a group.
2. **The equal-weight lead has come and gone.** Equal weight led on 193 of 243 days, but the lead was 6.3 points at the end of February, −2.0 at the end of May and −3.2 on 30 September. Since the 6 October peak the S&P 500 fell 6.6% and equal weight rose 0.9%, so the lead is 5.2 points. The index closed at 7,301 on 18 December, 6.6% below its October peak, after rising 3.3% in the week. Exactly half the members are above their 200-day average (50%), and exactly half beat the index, so the price reading is a close call.
3. **Estimate changes since 30 September come from energy and technology.** The fourth-quarter estimate rose 1.1%, where it normally falls 2.4%, but three sectors raised and eight cut.
4. **Korea's earnings momentum is positive, not negative.** MSCI Korea's 2027 earnings rose 5.6% in two months. China is the only market with a cut (−5.1%).
5. **Reserves head toward the zone where funding pressure appeared.** The Fed's balance sheet is up $3bn in 13 weeks, and reserves fell from $3.04tn to $2.92tn in the week to 16 December. If the Treasury's cash reaches $1.0tn by March, reserves fall to $2.8tn to $2.9tn. Since 2024, SOFR sat above the Fed's rate on reserves on 76% of days when reserves were under $2.9tn. The New York Fed has scheduled about $10bn of bill purchases for 14 December to 14 January, after four months with none. Holding $2.9tn would take a net $84bn by March, so the announced pace is less than half of what is needed.
6. **The Fed's quantities do not explain asset prices, the dollar does.** Without 2008, 2009 and 2020, only 5 of 14 pairs for net liquidity and reserves are significant, and 12 of the 14 reverse sign between halves of the sample. The dollar keeps its link to the rupiah and IHSG, about a fifth of their quarterly moves. The DXY is 106.3, near its one-year high of 106.6, and the 10-year real yield is at its 99th percentile.
7. **The framework's rupiah base carries 4.4% of Indonesia-specific pressure on top of the dollar** (3.8% on the 11 December spot, because the dollar rose and JISDOR did not). Stage 2's "edge of the band at DXY 105" holds on that base (Rp19,051 against an edge of Rp19,055). On the spot, the dollar alone leaves the rupiah near Rp18,300. Bank Indonesia raised its rate 25bp to 6.25% on 16 December, giving the rupiah and 2027 inflation as its reasons.
8. **The week's rally narrows the distance to Stage 3's S&P 500 base.** The base of 7,504 is 2.8% above the 18 December close, against 6.2% above the 11 December close. At consensus earnings it now needs the multiple to fall 12.2% (it was 9.2%). Whether the base still marks the middle of the range is for the call book.
9. **No call, probability or stance changes.** The updates log is not touched.

## Choices made without asking

1. **Diffusion readings.** One reading per question, with neutral points set by definition (half, zero, majority, the indicator's own average) and not tuned. Where an indicator sits exactly on its line it is reported as a close call.
2. **Technology's share of 2027 growth.** FactSet publishes only sector growth rates, so the weights come from 2026 net income in filings. The weighted total (15.5%) is 0.9 points under FactSet's 16.4%.
3. **Operating income, not net income, for breadth.** Net income carries large investment gains at two of the Magnificent 7.
4. **Newest data for Stages 4 and 5 only.** Stages 1 to 3 keep the book's data cut so that run 1's numbers stay as the parent session fixed them.
5. **Weights moved one day.** The SPY holdings are dated 17 December and the last close is 18 December, so each member's weight was moved with its 18 December return.
6. **The Treasury's curves extend two FRED series.** The 10-year yield and real yield of 18 December come from the Treasury's own published curves, which are the series FRED carries.
7. **Price and holdings files in their own commits** so they can be dropped before a push.
8. **Two inputs read by eye** (FactSet sector tables and chart tables from images, at 300 dpi). They are flagged in `factset_sectors.csv` and `factset_chart_reads.csv`.
9. **Stage 5 rupiah framing.** Both anchors are shown (framework base and spot), and neither replaces Stage 2's table.

## Decisions for you

1. **Before any push:** drop the commits that hold the Yahoo and State Street files (`66239c5` and the refresh commit that replaces them). Run 1's open item on ICE BofA and WSTS data still applies.
2. **Stage 3's S&P 500 base.** After the 3.3% rally it is 2.8% from the market. Keep it, or append a dated update to the log. This stage does not decide that.
3. **First edition wording** (for Stage 8): "US performance is broadening and becoming less concentrated", "earnings momentum is negative in Korea", "funding markets are calm" and "the balance sheet is growing again" need the corrected wording in the Stage 4 and 5 reports.
4. **Nasdaq analyst data:** if you want company-level upgrade and downgrade counts, they need a licensed source or another day, since Nasdaq refused further requests.
5. **FRED:** once its block lifts, `fetch_latest.py --missing` takes the series that stopped early. Delete the stale files in `data/raw/latest/` first if you want them replaced.
6. **Model v1.2 with a credit and a dollar driver** (carried over from run 1). Stage 5's dollar slopes (rupiah 0.53, IHSG −1.44 per 1% of dollar) are measured and would feed it.

## Not done

- Stages 6 to 8 (inconsistencies, accountability, integration).
- Charts. The drafts cite their data files.

## Data still unavailable

Run 1's list, plus: company-level analyst revisions for the S&P 500, constituent-level breadth outside the US, breadth history before December 2021, the New York Fed's reserve demand elasticity, cross-currency basis spreads, emerging-market portfolio flows by country, Indonesia's foreign bond holdings after May from the primary file, the Fed's purchases after 14 January, IDX foreign flows after 11 December, and FRED series after the dates shown in the Stage 5 chapter.

## Disclosure

The run 1 chapters quote Anthropic's prospectus. Anthropic makes the AI model used for this work.
