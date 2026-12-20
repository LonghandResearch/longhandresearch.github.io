# Stage 6 report: inconsistencies in the first edition

Run date 20 December 2026. Branch `claude/outlook-stage6` in the worktree `C:\Users\user\Documents\claude-worktrees\outlook-stage6`, cut from `claude/laughing-agnesi-f8a74f` (Stages 1 to 5) with run 1's second-review fixes (`e2da6ea`, branch `claude/outlook-2027-quant`) merged in. Committed locally, nothing pushed, no page or PDF changed, `forecast_register_original.csv` untouched (SHA-256 `ebe1d628…98b1`). Draft chapter: `chapters/stage6-inconsistencies.md`. Issue log: `STAGE-6-ISSUES.csv`, 20 rows with the five fields the assignment asks for. Code: `outlook-2027/quant/models/stage6_*.py`, `page_map.py` and `original_index.py`. Outputs: `outlook-2027/quant/outputs/stage6/`.

## The files on disk are not the editions the assignment names

- `Outlook 2027.pdf` in Downloads has **104 pages**, not 133. It holds Parts A to C. Its text matches every page the assignment cites (4 to 7, 11, 15, 32, 37, 44 to 47, 52, 55, 73, 82 to 101), and all of them are 101 or lower. The revised book's own contents page says the first edition ran to 133 pages, so Part D (the audit) is on pages this file does not contain. Nothing in Part 6 or F10 points there.
- The repository's `longhand-outlook-2027-book.pdf` has **185 pages**, not 166. The page map uses it, with the book's own printed contents (printed page plus one is the PDF page).

## 1. What was added

- **Page map.** `page-map.csv` (the run 1 file, extended with PDF pages and six F10 rows) and `page-map-by-page.csv`, one row for each of the first edition's 104 pages with its chapter, markdown file and PDF page in the revised edition. `models/page_map.py` rebuilds it from the two PDFs and checks that all 43 contents entries resolve.
- **The 71 calls by page.** `models/original_index.py` reads where each call sits on the first edition's scorecard (pages 82 to 87) and estimates tables (87 to 94). Page 94 has no text layer and was read by eye from its image, as the output says.
- **Issue log.** 20 issues, each with the original assumption, the verified evidence, the nature of the issue, the correction and whether the conclusion changes.
- **DXY 101 against 105 and the odds on rates and the dollar** (`stage6_distributions.py`). A three-case reading of 12 targets against ten years of history, the Fed's own dots against the framework's cases, and the model's documented weights.
- **Tokyo Electron, and stock-level valuation for the Taiwan and Korea tables** (`stage6_stocks.py`). Consensus EPS, forward P/E, targets and their implied multiples for 12 stocks, from the 11 December close and the 18 December close.
- **Independence tests** (`stage6_independence.py`). The 11 measured pairs that involve China demand or El Niño, and a new scenario with El Niño tied to oil, which passes Stage 1's rule but was left out of its scenario B.
- **Model against judgment by page** (`stage6_calls_pages.py`).
- **Source reliability** (`stage6_sources.py`). A five-class scheme applied to the revised book's 118 numbered sources and to the input register, a census of the 49 lines flagged press only, and a check of Part C's figures against stored primary files.
- **F10 reconciliation** (`stage6_reconcile.py`). 31 rows setting each printed figure beside the register, the model or a primary page, with a note on whether the revised book still prints it.
- **Data gaps** (`stage6_gaps.py` and `data_gap_register.csv`). The gaps of page 37 split into 28 items with what was searched, the result and the evidence level. TAIEX and DXY month-ends for 2026.
- **New raw inputs**, all with a row in `sources.csv`: the Tokyo Electron split notice, the World Bank's October 2026 forecast table, TAIEX month-ends from the exchange, the Bank Indonesia decisions of 20 May to 18 November, consensus for 12 stocks, the Fed's dot counts, and the facts typed from the pages named in each row.
- **Part C record** `records/part-c-fact-checks-2026-12-11.md`, and three entries in `audit/decision_log.csv` through `register_updates_r2.py` (R2-S6-PARTC, R2-S6-SRC, R2-S6-NOCHANGE). No register row was added.

## 2. What was corrected

| Item | Was | Now |
|---|---|---|
| Tokyo Electron "target looks inconsistent, check for a split" | A flag with no answer | The split is real (one into five, 1 Oct 2026) and is already in the price, the 8.48 times book and the 14,800 yen target. The target is 80% above the price, 3.3% above the mean of 18 Dec, and the printed 14.5 times is close to the multiple on the year to March 2028 |
| "Forward P/E and targets per stock were not found" (Taiwan) | Missing | Filled for 5 Taiwan and 5 Korea stocks, HDFC Bank and Schneider, as consensus |
| The three first-edition chart mismatches on pages 52 and 55 | Solar 630, storage 215, A1 at 60%, growth halves to 55% | Already fixed in the revised book (640, 222, 65%, 53%) |
| A fourth chart mismatch | Not found by anyone | The grey 2026 solar bar is 584, a press-reported client figure. BNEF's own page says 640. Still open |
| USD/KRW | 1,325 in the FX table, 1,327.7 in the Korea chapter | The Seoul close was 1,327.7. The end-2025 rate was 1,439.0 and not 1,444. The won's gain is 8.4% on Seoul closes and not 8.2% |
| FX table convention | Unstated | Two rows print the currency's own change and four print the size of the pair's move, differing by up to 0.8 points |
| Palm oil | 990 "between" the two reference prices | 990 is above both (978.90 and 951.18). 995 is the median 994 rounded to 5 |
| A1 big-four capex | "About 985" on pages 54 and 55, 993 on page 88, 1,000 in the register | 993 is the median, 987 the mean, 1,000 the base-state input |
| A11 input | 1.48 trillion dollars from TrendForce | TrendForce's figure is 1.46. The 1.48 is the model's base state |
| AI job cuts | 210k, 230k, 310k listed as Primary | They are the bull, base and bear states. 142,393 was read through the press |
| Bank Indonesia date | 125bp cited to the release of 18 Jun | That release reaches 5.75%. The step to 6.00% is the release of 18 Nov. The four releases are now listed |
| Input register status | Primary for A1, A2, W4 and M1 to M10 | Secondary for the first three, vendor data for the Pluang rows |
| "Every probability comes from one model" | Stated | 34 of 71 are judgment, set directly. The first edition's own scorecard labels exactly those 34 |
| DBS's "25% equity bust" matches our AI weights | Stated | Press only (The Standard, 1 Dec), not found in DBS's own CIO report, and a different cause |
| Page 37 gaps | 28 items open | 11 closed, 1 closed in Stage 4, 5 partly filled, 2 found in press, 4 not found, 5 not attempted |

## 3. Which original conclusions changed

None. No call, probability, estimate, stance or target changes, nothing is appended to the update log, and the frozen register is unchanged.

- DXY 101 and 105 are two dates. The 101 was unsupported, which Stage 2 already handled.
- The weights on rates and the dollar stay as the record. The new evidence says 55% on the base is high for rates against ten years of history. We do not re-tune them, because ten independent years per series would make a re-tune false precision.
- The independence assumptions are not exactly right (China demand and the dollar, El Niño and oil) but move no call by more than 1.4 points when the measured links are added.
- Tokyo Electron's target is a consensus data point and not a return estimate. Japan stays overweight.
- One side effect for Stage 8: the statements "all 71 probabilities come from one model", "three independent factors" and "the AI scenario weights match the houses" are wrong as written.

## 4. Which data remains unavailable

- **Part D of the first edition (pages 105 to 133).** The file on disk stops at page 104.
- **Primary pages not opened:** TrendForce's own 4 December release (the 1.46 trillion dollars is the first edition's text), Challenger's own release (the 142,393 rests on three press reports), MSCI's classification release (Korea stays off the watch list, per Korean press), The Economist's World Ahead report, Mirae's BI-Rate view, DBS's Group Research scenario note (only the CIO report was read), the first edition's UBS release, ADRO's own filings, MoSPI's GDP release.
- **Month-end TOPIX and KOSPI for 2026.** No scripted free source. CSI 300, Hang Seng and Nifty month-ends were not attempted.
- **Budgets:** Japan's FY2027 budget (not yet approved), what Taiwan's Legislative Yuan passed, India's progress against its deficit target.
- **Indonesia's final 2027 coal and nickel quotas.** Not published as of 20 December.
- **Year-to-date returns for the key stocks** (end-2025 closes were not collected), Korea's Value-up and dividend-tax changes, the end-2025 USD/TWD close, ICRA's FY28 warning.
- **A second Seoul source for the 11 December USD/KRW.** The 1,327.7 is the 14 December close less the reported change.

## 5. Which assumptions remain uncertain

- **The three-case test.** The bins are cut halfway between neighbouring cases, the window is the last 120 twelve-month changes, the dollar index is an advanced-economy proxy and Fed funds is the effective rate. A different cut or window moves the shares, though not the finding that no 55% base is supported on three of four rate series.
- **Consensus.** One vendor (S&P Global Market Intelligence via StockAnalysis), read on 18 to 20 December. Korea's 2025 and 2027 EPS were read from figures rounded to thousands. Targets sit far above prices in a market that fell hard.
- **The source classes are rule-based. The review caught three rule errors (a 'summary' match on the Fed's Summary of Economic Projections, 'OECD via FRED' read as press, and a Challenger bundle line read as primary), all fixed. The counts are 69 P, 36 S and 11 V, with one bundle and one unclassified source.** The rules are written to the output and a person can overrule them. One source is unclassified. "Read through the press" is taken from the book's own wording and was not rechecked source by source.
- **Independence.** Stage 1's proxies are semiconductor sales for the AI regime and a China demand index. The factor pairs have no AI history beyond one regime.
- **"Still printed in the revised book"** is a text search of the markdown sources, not a read of the PDF.

## Choices made without asking

1. **Page maps use the 104-page and the 185-page files** and say so, since the 133 and 166 are not on disk.
2. **No weight was re-tuned and no call changed.** The three-case work documents and tests.
3. **Part C is dropped by decision and kept as a record**, not removed from the book, because Stage 8 builds the book.
4. **Primary sources over press** wherever they opened. DBS's own report, the World Bank's own table, the OECD's own release and the Bank Indonesia releases replace what the first edition read through summaries.
5. **A handful of provider figures are stored as cited facts, not as price series.** No provider price file was added. The DXY month-ends are derived from the file Stage 5 already stored.
6. **El Niño with oil was added as scenario B+** because it passes Stage 1's own rule. It changes no call by more than 0.63 points.
7. **Source classes P, V, S, N and M** replace Primary, Mixed, News only and Model for the Stage 8 text.

## Decisions for you

1. **FX table convention.** Print the currency's own change for every row. The Stage 8 text changes four rows by up to 0.8 points.
2. **The Taiwan and Korea consensus tables.** Include them as a record with the caveat that targets sit far above prices, or leave the stock tables as they are.
3. **The 20/55/25 and 20/50/30 weights.** Keep them as analyst judgment, as proposed, or ask for a re-tune that history cannot support well.
4. **Part D pages.** If a checked Part D matters, the 133-page file needs to be put on this computer.
5. **Before any push** the open items from run 1 and Stages 4 and 5 stand. Stage 6 adds no provider price data, but `report_inputs` holds S&P Global consensus figures for 12 stocks read from StockAnalysis, which restricts redistribution of its data.

## How it was checked

- `check_drafts.py` traces all 2,252 numbers in the five draft chapters. The author compared the stock, distribution and independence tables with their output files cell by cell.
- `node --test tests/*.test.mjs` passes (188 tests). The full pipeline was rerun and every output reproduced. Afterwards three Stage 6 scripts were rerun on small wording fixes.
- A fresh `longhand-fact-checker` subagent (a Claude subagent, not Codex and not a human) reviewed the work in two passes. The first returned pass with fixes: three wrong printed claims, about seven smaller errors, wording that claimed too much, and doubts. The second read the fixes and found them holding, with eight leftovers and one rule error the fixes had introduced. All are fixed. The leftovers' fixes were not read a third time. `audits/RPT-033-second-revision-stage-6.md` lists what it checked and what it did not.

## Disclosure

The chapters quote Anthropic's prospectus on compute commitments. Anthropic makes the AI model used for this work.
