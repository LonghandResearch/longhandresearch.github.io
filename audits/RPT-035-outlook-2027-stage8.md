# RPT-035 Outlook 2027, Stage 8: audit record

Each section below is written by the agent that owned the change. Section 1 is the market report page.

## 1. RPT-030 refresh, 21 December 2026

Task as given: the market report page (`outlook-2027.html`) was said to be frozen on 7 to 9 December, to call the
FOMC meeting of 8 and 9 December "not in our data", to call the Dovish or Hawkish rate call "still open", and to show
a Fed range of 3.75% to 4.00%. The Fed raised to 4.00% to 4.25% on 9 December, so the rate call should be graded as
held, and the page should say that the paragraph was updated on 21 December.

### Finding: the page was already updated, on 12 December

None of those statements is on the page. They were in the working drafts of 9 December and are described in section
34 and section 35 of `RPT-030-outlook-2027-prep.md` (finding P1). Section 38 of the same file records the change
made on 12 December (commit `cb1d6e1`): the rate call was graded right, the range 3.75% to 4.00% was kept only for
17 September to 9 December, and the data freeze label moved from 7 to 9 December to 7 to 12 December. The page first
went live on 14 December (PR #155, merge commit `fe15747`), so no reader ever saw the "still open" wording. The page
carries "Data frozen 7 to 12 December 2026" in its meta line, in section 11 and in the footer.

So nothing on the live page needed rewriting. In particular I did not add a note that the paragraph was "updated on
21 December". It was updated on 12 December, inside the freeze window the page prints, before first publication.
A 21 December date would be false.

### What I checked

| Check | Result |
| --- | --- |
| Grep of `outlook-2027.html` for "not in our data", "still open", "December decision", "meeting of 8 and 9", "range has stayed", "3.75", "4.00", "FOMC", "Dovish", "Hawkish" | The only Fed text is the Theme and macro reports paragraph (graded right, hike on 9 December by 12 votes to none, range 3.75% to 4.00% from 17 September, 4.00% to 4.25% from 10 December). The other "4.00%" hits are the IHSG's fall of 4.00% in the week to 11 December, in Table 1 and in the paragraph under it |
| Forward-looking or "now" wording about the Fed, BI or any December event | None. The road through 2027 (`road-2027.json`) holds only 2027 dates. The BI paragraph states past facts to 18 November and makes no claim about the current rate |
| `scorecard-paths-2026-12-08.json`, block `dovishOrHawkish` | Already has status "Right", the decision date 2026-12-09, effective 2026-12-10, range 4.00 to 4.25, previous range 3.75 to 4.00 from 2026-09-17, vote 12-0, and the two federalreserve.gov addresses and FRED as sources. Not edited |
| `scorecard-ratings-2026-12-08.json` | No Fed content. Not edited |
| Frozen series `series-2026-12-07.json` | The two Fed series carry the December rows (4.25 and 4.00, read 12 December, as the freeze script records). The page draws neither series, so there is no chart to correct and no text needs to say a series ends before the meeting |
| Print edition of the page, `longhand-outlook-2027.pdf` (43 pages) | Page 12 has the updated paragraph, word for word as on the page |
| Book PDF (185 pages) | Page 138 has the same paragraph. Appendix C of the first edition carries the fact check. Other agents own those files |

### Sources for the decision

- Federal Reserve Board, FOMC statement of 9 December 2026,
  `https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a.htm`. Read again on 21 December
  through a web-fetch tool. It reports that the Committee raised the target range by 1/4 point to 4 to 4-1/4
  percent, a 12-0 vote, released 9 December 2026 at 2:00 p.m. EST.
- Federal Reserve Board, implementation note of 9 December 2026,
  `https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a1.htm`. Read again on 21 December.
  Target range 4 to 4-1/4 percent, interest on reserve balances 4.15%, overnight reverse repo offering rate 4.0%,
  standing repo 4.25%, primary credit 4.25%, all effective 10 December 2026. These match the record in
  `scorecard-paths-2026-12-08.json`.
- FRED `DFEDTARL` and `DFEDTARU`, committed in `outlook-2027/quant/data/raw/fred_DFEDTARL.csv` and
  `fred_DFEDTARU.csv`. Lower limit 3.50 on 16 September, 3.75 from 17 September, 3.75 on 9 December, 4.00 from 10
  December. Upper limit 3.75 on 16 September, 4.00 from 17 September, 4.00 on 9 December, 4.25 from 10 December.
  The files run to 14 December.

Caveats. The web-fetch tool answers a question about the page and returns a short summary, not the raw HTML, so the
wording above is the tool's reading of the Federal Reserve pages. The raw copies saved on 12 December and 20
December are not in the repository (`outlook-2027/quant/data/raw/sources.csv` lists the 20 December copies with their
SHA-256 values, and section 38 of the RPT-030 prep notes gives different values for the 12 December copies of the
same two addresses). Neither set of files can be compared here. The FRED rows and the Fed's text agree on the
dates, the range and the vote, so I treat the decision as confirmed. I did not read the Summary of Economic
Projections, and the page does not print it.

### What changed

| File | Where | Before | After | Reason |
| --- | --- | --- | --- | --- |
| `outlook-2027.html` | Section 11, Method and data, first paragraph | "...and inflation from BPS releases. Brent and WTI are monthly averages..." | "...and inflation from BPS releases. The Fed's decision of 9 December is from its own statement and implementation note, and the target range from FRED. Brent and WTI are monthly averages..." | The page states the decision, the vote and both ranges and named no source for them. The sentence names the Federal Reserve's own statement and FRED. No fact was added |
| `scripts/outlook-2027-trace-copy.mjs` | After the "December FOMC record changed" guard | no guard on the source | A guard that fails if the decision record stops listing the two Federal Reserve addresses and the FRED series, or if the page loses the new sentence | The new sentence rests on that record |

The existing guards in the trace script already match the page text: "Fed range path changed" (month-end rows
for September to December on both series, last daily row on or after 10 December), "December FOMC record changed"
(date, effective date, vote, both ranges, status starting "Right"), and the claims for "3.75% to 4.00%", "4.00% to
4.25%", "12 votes to none", "17 September" and "10 December". The guard named "Fed range moved after September" in
the task does not exist in the script. The equivalent guard is "Fed range path changed".

No asset was changed, so no cache tag was bumped (`page.js?v=2026-12-12a`, the style sheets and `charts.js` stay).

### What was not changed, and why

- The scorecard paragraph. It is already correct and says both claims plainly: the rate call was right, the long end
  claim did not hold, with the 5.29% to 4.94% fall in the 10-year yield in October and the IHSG fall of 16.70%.
- The freeze label. The task said to keep 7 to 9 December. The page says 7 to 12 December, and the models and
  scorecard use data read up to 12 December, so I kept the page's own label.
- Charts, models and the frozen series. Not touched.
- The print edition of the page. Not rebuilt, as instructed. It carries the Fed paragraph but not the new Method and
  data sentence, which is why the Method paragraph and the printed copy differ by one sentence until it is rebuilt.
- The ECB, Bank of Japan, Bank of Korea and Taiwan decisions of 17 and 18 December, and Bank Indonesia's December
  meeting. The page makes no statement about any of them. Only the data file `outlook-2027/data/global/policy-rates.csv`
  (the book's global data) lists them as expected moves.
- The IHSG weekly record. The newest edition in `weekly/` is 4 December. The page's "Our last call, neutral on 4
  December" and Table 1 are true only while no later edition is published. No IDX file for the week to 18 December
  was found in the owner's folders (the newest is `ws_261211.pdf`, already used).

### Checks run

- `node scripts/outlook-2027-trace-copy.mjs`: 527 claims, 19 drawn by `page.js`, 0 numbers on the page not traced.
- `node C:/Users/user/.claude/skills/longhand-publish/scripts/lint-copy.mjs outlook-2027.html`: copy is clean.
- `node scripts/check-site.mjs`: all checks passed (109 scripts, 308 JSON files).
- `node --test tests/*.test.mjs`: 188 tests, 188 pass.
- Both scorecard JSON files parse.
- `BOOK_OUT=_tmp-rp.html BOOK_ORDER=n01,n06,n07 node scripts/outlook-2027-book.mjs`: builds with no error. The
  scorecard section (chapter 5 of that build) and the method section (chapter 19) were photographed and read. The new
  sentence sits in the Method paragraph, which the book embeds in the market models appendix, and the Fed
  paragraph renders unchanged.

Self audit only. The change is one sentence and one guard, and no second reader checked it.

## 2. The book, 22 December 2026

Self-audit by the writer. See `docs/second-revision/STAGE-8-REPORT.md` for the change log.

| Check | Result |
| --- | --- |
| Numbers in s1 to s7 against their stages' outputs | 272, 223, 415, 350, 430, 373 and 169 numbers, 0 not traced |
| Assumptions page, ten rows | Read against n01, s1, s2, s3 and the update log. The yen break is 162.2, the capex cut weight 25%, A9 20% and 55% |
| Framework odds table (n06b) | Read against U024 to U075 |
| Leaks in the built page (stage names, paths, decision ids, appendix letters) | None |
| Frozen register hash | ebe1d628f674..., unchanged |
| Market report page trace | 527 claims, 0 untraced |

Not checked: no second reader has read the assembled book. Press sources were not reopened in this stage.

## 3. Central bank decisions and the independent review, 22 December 2026

Decisions of 16 to 18 December, read at the publishers: ECB 2.75% (press release of 17 December), Taiwan's CBC 2.125%
(board decision and 2027 schedule of 17 December), BOJ 1.50% by 7 to 2 (guideline of 18 December), Bank Indonesia
6.25% (release of 16 December, stored on 20 December). No call changed.

A fresh longhand-fact-checker subagent (Claude, not Codex, no part in the writing) then read what was written during
assembly and these updates. It passed the work with fixes: 3 wrong statements, 11 weak ones, 10 wording points. The
register numbers, the 15 odds, the gap totals and the four decisions all traced. The writer checked each finding
before changing the text.

| Finding | Check | Change |
| --- | --- | --- |
| "At DXY 109 most emerging-market calls break" had no test. A first-edition claim | New script `quant/models/dollar_109_stances.py`, output `outputs/stage2/dollar_109_stances.csv` | Withdrawn. At 109 the rupiah leaves its band and the euro area's neutral fails in all three US cases. The first version of the script inverted a currency convention and put Korea in one case. Section 4 corrects it |
| Rupiah break condition on the assumptions page contradicted two chapters | `s5-liquidity.md`: the call depends on Indonesia-specific pressure | Rewritten |
| Chart f-074-049 still said 6.00% was today's BI-Rate | Bank Indonesia, 16 December | Corrected spec |
| I9 "now too low" was too strong | Same section said a cut to 6% was likely | "may now be low", and the conflict is named |
| Yen break gave only the most lenient of three levels | `stance_break_levels.csv` 162.2, 157.4, 153.5 | 162 and 153 both given |
| Closed-gap list did not match the register | `data_gap_register.csv` | India's target moved to partial, four closed items added |
| Source list incomplete, some classes wrong | `n08.md`, `s6-loose-ends.md` | Ten sources added. Sources 70, 91 and 92 are M, 83 and 88 are V. Counts now 66 P, 34 S, 13 V, 3 M |
| Smaller points | | Fixed: log loss 0.610, DXY gain 7.3%, stale RBI date, "Eurosystem staff", X5 exception, Taiwan growth bases |

The reviewer did not open the sources of the Reuters polls, the $935bn estimate or the FactSet and J.P. Morgan figures.
The fixes were not read a second time.

## 4. Second independent check, 22 December 2026

A second longhand-fact-checker subagent, on the Opus model at the owner's request, read only the changes of section 3.
It passed them with fixes and found two errors that the fixes themselves had brought in. Both were confirmed by the writer.

| Finding | Cause | Change |
| --- | --- | --- |
| Korea at DXY 109 was said to hold in one case | `credit.py` stores minus the dollar's rise against a currency. The new script used it as the currency's own return | Script and output corrected. Korea holds in two cases, as at 105, the second by 0.09 points. No emerging-market stance changes grade between 105 and 109 |
| Rupiah break "well above 105" | With the 4.4% pressure kept, the band edge is reached at 105.0. At 106.3 the rupiah is about Rp19,234 | "above 105 while the pressure lasts" |
| The euro area's neutral was said to break at 109 | It breaks from 105.8 on our US range and already at 105 in the other two cases | Break level restated as 105 to 106 |
| "It is wrong" claimed too much for a currency-only test | Local returns are held fixed and the IHSG is left out | Reworded, limits stated, Japan's yen assumption stated |
| BOJ dates skipped 17 to 18 March | BOJ 2027 schedule | Added |
| Currency table in the credit chapter read as currency losses | It shows the dollar's rise | Columns and footnote relabelled |
| Smaller points | | Probability rule, triggers, sources (OECD and four budgets), gap list, DBS label, wording |

Not verified by either reviewer: the Reuters polls, the $935bn estimate, and the FactSet and J.P. Morgan figures at source.

## 5. Third read and the open sources, 22 December 2026

A third longhand-fact-checker run (Opus) read the fixes of section 4: no figure wrong, two sentences to make clearer, two
small points. All four are fixed. Its recomputation of the dollar test matches all 18 gaps.

The sources that both earlier reviewers had left open were then read by the writer:

| Figure | Where read | Result |
| --- | --- | --- |
| Reuters ECB poll | Global Banking and Finance reprint, 9 Dec (web-fetch tool) | The book quoted the November poll (71 and 46). Updated to 7 to 9 December: 73 economists, 38 see 3.00% next quarter, 34 see December as the last. 2027 inflation 2.9%, growth 1.2% |
| Reuters BOJ poll | investingLive, 10 Dec | 70 economists and the 2.0% median hold. Added 47 of 65 for 1.75% by end-March |
| Fubon and SinoPac on the CBC | Focus Taiwan, 2 Dec | Hold. Ten unchanged quarters confirmed (Focus Taiwan, 17 Dec) |
| $935bn for four companies | YieldTheory (13 Dec) and I/O Fund (5 Aug) | The sum holds ($934.5bn), and it is an estimate of 5 August. The book now dates it and gives newer, wider counts: $1.1tn (Bloomberg, cited by J.P. Morgan AM, as reported by YieldTheory) and $1.2tn for six companies (Morningstar, 16 Dec) |
| FactSet 2027 growth | FactSet's 18 December edition, through a search summary of the document | 16.4%, and 9.5% without NVIDIA and Micron. Hold. The sector rates were not reread |
| OECD, India, China, Korea and Taiwan budgets | Publisher pages named in `n08.md` | All hold |

The J.P. Morgan guide was read a second time in its edition of 18 December (page 34, text layer and image). The 15-year
averages and ranges agree by eye with the ones the book prints for 11 December, and the latest multiples moved little:
S&P 500 17.2, Japan 13.4, Taiwan 13.4, Korea 3.1, China 9.3, India 20.2, Europe 13.7, Indonesia 8.0. The book keeps its
11 December readings, because every return in the valuation chapter starts from that week.
Print: two charts in the Korea and India chapters moved to the text they belong to, which had left loose pages.
