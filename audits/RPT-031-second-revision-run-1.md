# RPT-031 source record: Outlook 2027 second revision, run 1 (Stages 1 to 3)

Written by Claude on 19 December 2026. This covers the quantitative work and the three draft chapters in `docs/second-revision/`, built on branch `claude/outlook-2027-quant`. Nothing here is published. No page, catalogue entry or PDF was changed.

The owner has no Codex subscription. The figures were reviewed by a fresh Claude subagent (`longhand-fact-checker`), not by Codex and not by a human. That is a second reader in the sense of `AI_COLLABORATION.md`, but it is the same model family as the author. Treat it as a strong check, not an independent one.

## 1. What was reviewed

The three draft chapters, the three stage reports and the data behind them, as committed on 14 December (commits 6711bbe, f787c06 and d08f1e5). The reviewer read filings, FRED series and the cited publications again and left the worktree unchanged.

## 2. Verdict on the first version

FAIL. 17 errors that would have mis-stated a figure or a conclusion, 12 smaller ones, 9 wording points and 6 doubts. Do not publish the first version.

Confirmed correct: the frozen register checksum, the append-only update log, all 325 raw file hashes at the time, most Stage 1 outputs, the filing figures that were not listed below, and the J.P. Morgan and MSCI valuation figures.

## 3. What was wrong, and what was done

| Area | Error | Fix |
|---|---|---|
| Stage 2 | Meta's Q2 2026 debt issue was lost in the quarter arithmetic: net new debt was shown as $29.9bn, the filings give $54.8bn. Interest cover was 37x, the filings give 30x | `build_processed.py` now keeps a first cumulative fact at its own quarter end |
| Stage 2 | Alphabet's $61.9bn of equity (common and mandatory convertible preferred) was missing, so the "stopped paying for itself" narrative was unsupported | Equity added to every company and to the totals. Lede rewritten |
| Stage 2 | CoreWeave: $11.0bn "due within 12 months" did not match the 10-Q (current debt $10.6bn, principal $13.4bn due by end-2027) | Corrected, with the Q3 interest cover |
| Stage 2 | Overlapping credit episodes (2000 and 2001) were counted twice | Merged. 8 deterioration episodes and 1 systemic. Medians recomputed |
| Stage 2 | Scenario cards named chip shares and Indonesian foreign flows without a source. A table of US-dollar returns used hand-typed local returns | Cards rewritten from the medians. Table removed. Stage 3 holds the returns |
| Stage 2 | Wording stronger than the sources: BIS "could intensify", Fed "may be larger", "net interest", prospectus date | Reworded to the sources |
| Stage 3 | The US and IHSG ranges started from 3 Dec and 30 Nov while every other market started from 9 to 11 Dec | Both restarted at the 11 Dec closes |
| Stage 3 | Stance tests used two US cases and four cases in all. Taiwan's 57% break was the zero-return weight, not the weight at which the overweight stops beating the stand-in | Three US cases and six cases. Breaks recomputed (Japan 31% to 56%, Taiwan 25% to 46%) |
| Stage 3 | Korea "2.8x, below any in 15 years" mixed a 2027 multiple with a forward one that already uses 2027 earnings | Withdrawn and replaced by 3.4x and 4.0x on consensus and our 2027 earnings |
| Stage 3 | Brent compared on mismatched bases. Indonesian yield 7.72% against 8.01%. Rupiah 19,100 hard-coded | Bases flagged as not comparable. Yield and rupiah recomputed |
| Stage 1 | "Band odds held up" was not supported. "No earlier forecast exists" ignored the weekly stances and ratings | Walk-forward test added and reported (33% stated, 27% realised). Earlier record stated |
| Stage 1 | The backtest horizon left out the publication lag, scored months that had not finished, and the Brent reversal was tested on the mean | Fixed in `backtest.py` and `sensitivity.py` |
| Stage 1 | Pooled skill hid three different results | Per-series table added (`backtest_by_variable.csv`) |
| All | `calls_basis.csv` had no producing script, and manifests had no commit or run date | `calls_basis.py` added to `run_all.py`. Manifests record `git_commit` and `run_date` |

## 4. Review items not adopted

Some figures the reviewer proposed adding could not be sourced and are not in the chapters: a Moody's default-rate forecast of 4.3% and 5.2%, a Bloomberg survey of a 500bp default expectation, and a BNEF count of data-centre debt. They are listed as "not found" in the Stage 2 report. The J.P. Morgan default forecast and the $862bn maturity figure were confirmed through a Bloomberg report carried by EconoTimes, and Moody's refinancing vintage on its own page.

## 5. What has not been checked

- The fixes were checked by the author, against the sources and by rerunning the pipeline. The reviewer has not read the revised version. Ask for a second pass before the chapters go into the book.
- `check_drafts.py` traces each printed number to some file, so it cannot show a number is used in the right place. All 976 numbers trace. That was also true of the first version.
- Search results for the Danantara dividend statement and the export duty target were read through search summaries and press reports, not the original documents.
- J.P. Morgan's forward P/E is taken as price over 2027 consensus earnings. The guide's definition was not confirmed.
