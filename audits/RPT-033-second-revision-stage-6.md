# RPT-033 source record: Outlook 2027 second revision, Stage 6 (inconsistencies)

Written by Claude on 20 December 2026. This covers the Stage 6 scripts, outputs, inputs and draft chapter in `docs/second-revision/` and `outlook-2027/quant/` on branch `claude/outlook-stage6`, cut from `claude/laughing-agnesi-f8a74f` (Stages 1 to 5) with run 1's second-review fixes (`e2da6ea`, branch `claude/outlook-2027-quant`) merged in. Nothing is pushed or published. No page, catalogue entry or PDF was changed, and `forecast_register_original.csv` is untouched (SHA-256 `ebe1d628…98b1`).

The owner has no Codex subscription. The figures were reviewed by a fresh Claude subagent (`longhand-fact-checker`), not by Codex and not by a human. It is the same model family as the author, so treat it as a strong check and not an independent one. The reviewer had no writing context and was given the repository, the assignment and a list of what to check, and was told to read sources and not only files.

## What the reviewer did

It ran `check_drafts.py` (0 not traced) and the 188 site tests, confirmed the frozen register's hash and that no Stage 6 commit touches either register file, and confirmed there is no em dash, en dash or semicolon in the new prose. It then traced the chapter's tables and the issue log to sources, opening the pages itself:

- Tokyo Electron's split notice, closes, consensus EPS and targets, and the first edition's page 11 row.
- Every close, EPS, target and analyst count for the 12 stocks, against the live StockAnalysis pages.
- Bank Indonesia's releases of 20 May, 9 Jun, 18 Jun, 21 Oct and 18 Nov.
- The Fed's dot counts and the 9 December statement.
- The Seoul close of 14 December, the Korea Times year-end close, all 12 TAIEX month-ends and the 11 December close from the exchange.
- The OECD, World Bank, Kemendag, BMVg, Focus Taiwan, Korea Times, PIB, Shanghai government, BNEF, The Standard and CFO Dive pages.
- DBS's 112-page CIO report, searched in full text.
- The F10 check values against the register, `inputs.json` and `estimates_v11.csv`, and the printed values against pages 35, 48, 52, 54, 55, 63, 73, 88 and 89 of the first edition.
- The 34 Judgment labels on pages 82 to 87, the class table, all 101 heading rows of the page map and the Part 6 rows of `page-map.csv`.
- The distribution table against `distribution_check.csv` (the reviewer recomputed only the 21, 54 and 26% weights of the Fed state), the independence table against its output and the register, and the data-gap counts.

## Verdict on the first version

Pass with fixes. Three printed claims were wrong, about seven smaller statements were wrong or mislabelled (among them the Published column of the independence table, the palm oil 0.7 and Hon Hai's growth) and one conclusion went beyond the evidence.

| Area | Finding | Fix |
|---|---|---|
| Tokyo Electron | "Three analysts cut targets". Bernstein's entry 79,300 to 16,300 mixes share bases and is a 2.8% rise on one basis. Only SMBC Nikko and Morgan Stanley cut | Two cut, and Bernstein's entry is described as a mixed basis |
| Independence table | The "Published" column was the v1.1 update of 12 Dec, not the first edition. The scorecard printed X5 at 65 and M5 at 60 | Two columns, first edition and v1.1 |
| Fed dots | "Both our low and high cases lie outside the Fed's range". The 4.25% low case is inside it | Only the 5.25% high case is above every dot |
| Independence | "It does not drive a result". The published 0.30 China to AI tie moves copper from 65.0 to 60.9 | The 4-point effect is stated |
| Bank Indonesia | The file lacked the 23 Sep hold and the 16 Dec hike, and "extra meeting" for 9 Jun was a press label | Both rows added, 9 Jun described by its dates |
| Schneider | "The first edition did not record the target". Page 30 prints 323.48 euros marked check | Stated, and today's mean is 2.6% below it |
| Source classes | The Fed's Summary of Economic Projections matched the word "summary" and was classed S. "OECD via FRED" was classed S. A bundle line with Challenger was classed P | Rules fixed. The first fix also moved source 15, OECD figures via StockAnalysis, to V by mistake, which the second pass caught. Counts are now 69 P, 36 S, 11 V, 1 bundle, 1 unclassified |
| Palm oil | 0.7 points from rounded cells | 0.6 from the exact 66.33 and 66.96 |
| Hon Hai | EPS growth 25.8% | 25.9% |
| FX rupee row | The check said the printed figure was the currency's own change | It is the size of the pair's move |
| Yahoo | Used as a second source for the DXY and IHSG | Labelled a vendor cross-check, not a source of record. DXY month-ends moved from closed to partly filled |
| DBS date | The PDF has no date, its metadata says 15 Dec | "Dated 4 Dec on DBS's web page" |
| 14.5 times | "Is the year-to-March-2028 multiple" is only proximity, and the vendor's own forward field gives 17.75 | "Close to, within 3.4%", with the vendor figure |
| Solar chart | The suggested redraw (2026 at 640, 2027 at 618) would show a fall under a title that says recovery | Label the vintage of each bar |
| Smaller wording | Evenly spaced rates cases hold for two of four, R-squared belongs to the dollar and the real yield together, "targets lag" was not measured, "the dollar is not a state" | Reworded |
| Doubts | TrendForce's own release was not found, the BNEF storage page has no date, the 11 Dec USD/KRW is derived | Stated in the report and the log |

## What has not been checked

- The fixes above were read again by the same reviewer. See the second pass below. Its own leftovers were fixed afterwards and not read a third time.
- Stage 2 and Stage 5 figures (the dollar path, the 0.53, 1.44 and 0.21) are traced only to their output files, not to FRED.
- TheStreet's and IBTimes' reports of Challenger's release were not opened, only CFO Dive's.
- The reviewer did not check Yahoo's DXY values against ICE, the J.P. Morgan Taiwan multiple against its PDF, Challenger's own release, the Mirae and UBS views, The Economist, MSCI's Korea decision, Anadolu, Bloomberg Technoz or MoSPI.
- It did not rerun the Stage 6 scripts, rebuild the history bins from FRED, or rerun the 200,000-draw simulation. The author reran the full pipeline after the fixes and every output reproduced.
- It spot-checked six of the 71 call page numbers and did not match each of the 118 source rows to the book.
- Part D of the first edition (pages 105 to 133) is not on this computer.
- `check_drafts.py` traces each number to some file and cannot show a number is used in the right place. The reviewer's cell-by-cell comparison and the author's own comparison of the stock, distribution and independence tables did.

## Second pass on the fixes

The same reviewer, resumed, read the fixes against commit b22e450 and said they largely hold. All first-round errors were fixed. It found no wrong figure and no changed conclusion in them, and four mechanical checks passed (2,248 numbers traced, the frozen register hash unchanged, no forbidden punctuation, 188 tests). It found these leftovers, all fixed since:

| Finding | Fix |
|---|---|
| The source rule change moved source 15 (OECD figures via StockAnalysis) from S to V, against the book's own wording that it is a secondary summary | Rule narrowed to FRED, Trading Economics, Yahoo and Pluang. Source 15 is S again |
| "Targets lag" survived in the issue log and the report | Reworded as targets sitting far above prices |
| "A Trading Economics reading from another time" survived in the reconciliation script and file | Reworded as unchecked |
| "Matches the two-year-ahead multiple within 4%" survived in the Tokyo Electron check | "Close to, within 4%" |
| Palm oil "0.6 points" beside table cells that subtract to 0.7 | "0.63 points, from 66.33 to 66.96" |
| The Bund and JGB cases called close to even | "Uneven by 0.1 and 0.2 points" |
| The solar row's Corrected cell still said 640 | "Label each bar's vintage. BNEF's own figure is 640 GW" |
| S6-16 said "cite the four releases" | Names the four dates |

It also found that this record undercounted its first-round findings, said "recomputed" where it compared, had a garbled line about the second review and left two items off the not-checked list. Those are corrected above.
