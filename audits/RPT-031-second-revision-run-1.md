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
- `check_drafts.py` traces each printed number to some file, so it cannot show a number is used in the right place. Every number printed in the drafts traces. That was also true of the first version.
- Search results for the Danantara dividend statement and the export duty target were read through search summaries and press reports, not the original documents.
- J.P. Morgan's forward P/E is taken as price over 2027 consensus earnings. The guide's definition was not confirmed.

## 6. Second pass, 20 December 2026

The same subagent (resumed, so it knew its own findings) read commits 6a957ce and 3ad7aa4. Verdict: pass with fixes. Of its 17 first-pass serious errors all were fixed or substantially fixed. It found one still not fixed, five new medium errors and a list of small ones.

| Finding | What was done |
|---|---|
| The first edition's currency base was described as missing. It converts every region at the median of the three banks' forecasts | Stage 3 text and report now say so, and our own base is described as the addition |
| "101 had no case from rates" ignored a rate case in words at `n01.md` line 142 | Reworded to a rate case in words with bank forecasts and no fitted link |
| Net interest "highest since 1940" rested on a FRED series that switches from net to gross in fiscal 2015 | Claim dropped. A net figure of 3.2% of GDP was suggested and could not be confirmed, so it is not used |
| CoreWeave equity read as zero, and "equity raised" included employee stock plans | New column of equity raised in offerings: $87bn for the five, $3.0bn for CoreWeave. The $90bn of stock issued is footnoted |
| The S&P 500 flat-price test divided a 12-month-forward P/E by 2027 growth, the same double count fixed for Korea | Rewritten on latest full-year earnings: 19.5x to 16.7x, a fall of 14.5% |
| Moody's actual defaults (4.3% worldwide, 5.2% US at end-October) were dropped | Reinstated with the first edition's own citation, Moody's via First Trust, 24 Nov |
| Fed's investment-grade wording ("listed companies") and its bond-default finding | Corrected to publicly traded nonfinancial firms, and the finding added |
| CAPE at the 3 Dec price | Rebased to the 11 Dec close: 36.6, 96th percentile |
| Baa low 1.47% | 1.46% in the monthly average. The 2.2% trigger is unchanged |
| X5 label and `calls_basis.csv` current probability, `score_register.py` counting additions as original | Label row U075, `calls_basis.py` reads the update log, the scorer marks additions |
| Brent spot gap mixed dates, copper and Brent spreads used different windows, Japan's lowest break was on the banks' base, others | Reworded in the chapters |

Not fixed, by choice: the Japanese 10-year odds of 65% reflect a yield-curve-control period and are kept at the stated 55%. The same band gave 54% on five years of history and 49% on three.

The third version has not been read by the reviewer. The reviewer could not open the Jakarta Post, Bisnis or CBO pages, and its live FRED and ADB checks were refused, so the Danantara statement, the Indonesian 10-year yield on 11 December (8.013%) and the Brent and S&P levels after 8 and 11 December rest on press reports and the files we hold.
