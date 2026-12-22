# Stage 8 report: the second revision goes into the book

22 December 2026. Branch `claude/outlook-stage8`, cut from `main` at f7c0113. The frozen register is untouched
(SHA-256 `ebe1d628...98b1`).

## 1. What was added

- Seven chapters from the drafts of Stages 1 to 7, with 26 new charts in the book's crayon style: `s1-validation`,
  `s2-credit`, `s3-valuation`, `s4-breadth`, `s5-liquidity`, `s6-loose-ends`, `s7-accountability` in
  `outlook-2027/book/md/`. Chart specs are in `book/charts-s1.json` to `charts-s7.json`, plotted values in
  `book/data/s*_*.csv`.
- "Our assumptions, on one page" near the front (owner's request of 22 December): ten assumptions with the figure,
  where it comes from and what would break it.
- "How each was settled" under the ten audit findings, and a table of the 15 framework targets whose odds changed.
- The two added calls, R2-US and R2-ID, are published with this edition (decision R2-S8-PUBLISH).

## 2. What was replaced, moved or dropped

| Old | Now |
| --- | --- |
| Credit, the weakest link | Who pays for the machines |
| The price of money | The price of money, measured |
| What a dollar of earnings costs | Priced for what |
| The rally broadens | How many companies carry the market. The sector-fund chart is retired |
| Better than a coin flip? | Marked against history |
| A record we cannot rewrite | Ready to be graded |
| A blueprint for the next edition | Dropped. This edition carries out the blueprint |
| Thirteen proposals, with the case for each | The same thirteen with what became of each |
| Integration log with editor's notes | Settled and still open |
| Appendix C, five fact checks | Dropped on fix F10. The record is in `records/` |
| Appendix A, B, D, E | Same content under plain titles, no letters (owner's request) |

Thirteen first-edition chart specs carry a `retired` reason in `charts.json`, and a test checks they are not drawn.
`n05.md` and `n06.md` are split into a and b halves around the new chapters.

## 3. What was corrected in the kept chapters

The house view, predictions, eight market chapters and method now print the original and the updated figure
together: the dollar base (101 and 105), 15 band odds, copper X5 (65, 60, 35), the two stances. "One model prices
every call" is corrected to 37 model and 34 judgment, 51.3 effective bets to about 21 for the 37. The FX table prints
each currency's own change. Korea's 2.8 times multiple, the Bank Indonesia citation, the Tokyo Electron note, the
solar bar vintages, the A1, A11, palm oil and job-cut inputs and the unsourced subsidy claim are fixed where they stood.

## 4. Which original conclusions changed

None in this stage. No probability, target or stance moved. The book now shows the changes the log already held.

## 5. Decisions taken without asking

- FX rows print the currency's own change. The consensus tables sit in the Taiwan and Korea chapters with a caveat.
- The 20/55/25 and 20/50/30 weights stay as judgment. The S&P 500 base of 7,504 stays, and the text says it was
  2.8% above the 18 December close. Model v1.2 is not built.

## 6. How it was checked

- `check_drafts.py` on each new chapter against its own stages' outputs: 2,232 numbers, 0 not traced.
- The print edition has 229 pages, no text under 8 pt, no overlaps, and 114 figures each on one page with title and source.
  Desktop and phone runs in Edge: 0 problems.
- All 31 new or corrected charts looked at one by one. Tests and `check-site.mjs` pass.
- The drafts were reviewed by a fresh Claude subagent in Stages 1 to 7. The assembled book first went live
  on a self-audit. A fresh subagent reviewed it later on 22 December, and its fixes are in section 3 of the audit record.

## 7. Still open

Everything under "Still open" and "What we could not verify" in the book. Stage 1's and 6's licence notes stand:
consensus figures for 12 stocks and FactSet and J.P. Morgan readings are quoted with their source, and no provider
file is in the repository.
