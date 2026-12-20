# RPT-032 source record: Outlook 2027 second revision, run 2 (Stages 4 and 5)

Written by Claude on 20 December 2026. This covers the Stage 4 and Stage 5 models, outputs and draft chapters in `docs/second-revision/` on branch `claude/laughing-agnesi-f8a74f`, built on the fixed run 1 (`6a957ce`) and its later copper fix (`3ad7aa4`). Nothing is published. No page, catalogue entry or PDF was changed.

The owner has no Codex subscription. The figures were reviewed by a fresh Claude subagent (`longhand-fact-checker`), not by Codex and not by a human. It is the same model family as the author, so treat it as a strong check and not an independent one.

## Verdict on the first version

Fail. Six errors that changed a printed figure or a conclusion, four smaller ones and five wording points. Confirmed correct: FactSet, MSCI and the SEC de-cumulation (checked against EDGAR for NVIDIA, Microsoft and Apple), the price figures, the sector weights and technology share, the Stage 5 plumbing, funding, conditions and regression figures, and every digit of `factset_sectors.csv` against the page images.

## What was wrong, and what was done

The figures in the Fix column are those of the first version's data cut (11 December). They were replaced by the refresh described in the next section, and the chapters now carry the newer ones.

| Area | Error | Fix |
|---|---|---|
| Stage 4 | Monthly RSP and SPY bars were dated one month early, so the 12-month, 3-year and 10-year equal-weight figures and their percentile were wrong | Dates read in UTC and the partial December bar dropped. Figures are to 30 November: +6.5% over 12 months (91st percentile), −7.5% over 3 years, −22.7% over 10 |
| Stage 4 | "Cap weight led until 30 September" and "equal weight beat it only since the leaders fell" | Equal weight led on 188 of 238 days. It trailed by 3.2 points on 30 September and led by 7.1 on 11 December, so the gap was made after the October peak |
| Stage 4 | "The two overweights are more concentrated than the US" | Japan is not. Rewritten from the MSCI top-ten shares |
| Stage 4 | A standalone quarter had no lower bound, so short stub quarters counted | 60-day floor. Companies up 82%, 343 companies, median 16%, net income without the Magnificent 7 33% |
| Stage 5 | Reserves were a weekly average and the Treasury's account a Wednesday level | Both Wednesday levels, and a second start at the 16 December reading. End-March reserves $2.8tn to $2.9tn, purchases needed $62bn to $84bn |
| Stage 5 | "A single episode" under $2.9tn | Six runs, 46 days, 76% of them with SOFR above the rate on reserves |
| Stage 4 | 48 members with a missing close dropped out of the 200-day average | A missing close takes the last one for up to five days. 500 members, 49% above, 61% at end-2025 |
| Both | Wording stronger than the sources (causes for the 2027 declines, "oil and memory prices", "the dollar is where liquidity reaches Indonesia", "we did not tune") | Softened, with the close calls stated |

## Refresh of 20 December

After the review the owner asked for the newest data. Stages 4 and 5 were rerun on closes to 18 December, SPY holdings of 17 December, FactSet's edition of 18 December, J.P. Morgan's guide of 17 December, the Fed's H.4.1 of 16 December, funding rates to 17 December, the Treasury's curves to 18 December, the DXY, the IHSG and JISDOR to 18 December, the New York Fed's purchase schedule and Bank Indonesia's decision of 16 December. Stages 1 to 3 were left at the book's data cut. Every figure in both chapters and in the reports was replaced from the new outputs, and `check_drafts.py` traces all of them.

Found while rerunning, and corrected in the draft: the Stage 4 chapter said two sectors have negative 2027 growth where energy is a third, and printed 9% for 2025 net income growth without the Magnificent 7 where 9.5% rounds to 10%. Two price indicators sit exactly on their line on 18 December (250 of 500 members above the 200-day average and 250 beating the index), and the chapter says the price reading is a close call.

FRED refused requests on 20 December, so a few series stop earlier than 18 December and are dated in the chapter. The script did not work around the refusal.

## Second review, on the refreshed state

A fresh `longhand-fact-checker` subagent read the chapters at commit 30b507a and returned PASS WITH FIXES. It re-derived or traced about 200 figures from raw files and primary documents, and reproduced `check_drafts.py` (1,771 numbers, none untraced) and the 188 site tests. It confirmed the frozen register hash, that no call or stance changed, and that Stage 1 to 3 outputs differ from run 1 only in manifest dates. Every digit of the hand-read FactSet tables, the J.P. Morgan pages, the MSCI factsheets, the Fed's H.4.1 of 17 December, the Treasury statement and curves, the New York Fed schedule and Bank Indonesia's release matched.

What it found, all fixed in the following commit:

| Finding | Fix |
|---|---|
| The equal-weight lead was described as narrow for most of the year and large only at the end. The series is 6.3 points at the end of February, below zero in May and on 30 September, and 7.9 at its peak on 4 December | Rewritten as a lead that came and went, with the dates and values, and the moves since the 6 October peak (S&P 500 −6.6%, equal weight +0.9%) |
| "NVIDIA and Micron supply 6.9 points, or 42%" read FactSet's growth without the two as if the base were unchanged | The 6.9 points is the drop in the growth rate and 42% a lower bound. At their 12% share of the 2026 earnings found in filings the share is about half |
| "Funding has been calm, no rate spiked" ignored 13bp above the rate on reserves on 30 November with reserves at $2.91tn to $2.93tn | Replaced, with the date, the 99th percentile and the repo take-up |
| "More concentrated, not less" had no earlier vintage to compare with | "Concentrated" |
| Causes for the revisions beyond the source (chip prices) | Oil is tied to the energy sector's year-over-year growth only, and no cause is given for the upgrades in either sector |
| "Probably low, if anything conservative" for the technology weight | Coverage stated (49 companies and 8.5% of weight with no net income found, 21 loss-makers and 2.4%). Scaling to full weights leaves 83.8% |
| Apple's contribution printed 1.7 | 1.6 |
| "Less than half of the pace needed" held only from the 16 December start | Stated from the latest reading |
| The share above the 200-day average depends on a carry-forward rule. Without it 51.4% of 455 members are above | Disclosed in the reading, and the confidence cell now says weaker in practice |
| "The dollar is the one channel we could measure" | The real yield's own correlations are given and the claim is limited to the regression |
| Bank Indonesia's measures paraphrased too loosely, one reason given for the hike instead of two | Reworded from the release |
| FRED refusal described as one request answered | Described by what was taken on 14, 19 and 20 December and which series stay at which date |
| Smaller points | The 11.1% share of bank assets now says its denominator is carried forward from 9 December. The median's exclusions (24 of 343) and the group return against the index are explained. The week to 11 December is named. The IHSG sentence no longer says the base does not rest on the dollar. The Stage 4 manifest lists `factset_chart_reads.csv`, SEC-based notes carry the filing date and a source that says SEC, and the README no longer implies the PDFs are in the repository |

## Third review, on the fixes

A third fresh subagent checked all 20 findings against commit 3ef4255 and returned PASS WITH FIXES. It found every earlier finding fixed or mostly fixed, no wrong printed figure and no changed conclusion. It rebuilt the equal-weight series, the SEC quarters, the coverage and scaled weights, the NVIDIA and Micron share, the funding peak and the reserve path with its own code, and confirmed that every diffusion lookup still resolves. Its six small findings and its wording points are fixed in the next commit: one summary sentence still tied the revisions to oil, one line still called the dollar the one channel that held up, the Bank Indonesia hike was said to confirm the pressure where it is consistent with it, the adjusted NFCI date was wrong, one metric lookup matched a new row by prefix (renamed), three notes lacked the SEC source, and the share "49%" is now "about half". The 11 December FactSet sentence now has its URL and hash in `factset_20261211_note.csv`.

## What has not been checked

- The reviewer has not read the last round of wording fixes. They change no figure and no conclusion.
- The J.P. Morgan guide of 17 December is the live copy and can be fetched again. The 13 October copy matched in the first review. The 11 December copy is no longer used.
- JISDOR is read from Bank Indonesia's page and the DXY from Yahoo Finance's close of the ICE index. They were not checked against a second source, though the DXY of 11 December (105.51) agrees with the 105.50 the first edition prints.
- The New York Fed schedule and Bank Indonesia's decision were read from their own pages, and the decision was also reported by secondary outlets with the same numbers.
- `check_drafts.py` traces each number to some file and cannot show a number is used in the right place.
