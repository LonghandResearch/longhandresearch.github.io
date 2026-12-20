# Stage 7 report: forecast accountability

Run date 20 December 2026. Branch `claude/outlook-stage7` in the worktree `C:\Users\user\Documents\claude-worktrees\outlook-stage7`, cut from `claude/outlook-stage6`. Committed locally, nothing pushed, no page or PDF changed, `forecast_register_original.csv` untouched (SHA-256 `ebe1d628…98b1`). Draft chapter: `chapters/stage7-accountability.md`. Code: `outlook-2027/quant/models/accountability.py` and `score_by_category.py`. Outputs: `outlook-2027/quant/outputs/stage7/`.

## 1. What was added

- **The ledger** (`forecast_ledger.csv`). One row for each of the 98 forecasts (96 frozen, 2 drafts) with the fields Part 7 lists: ID, publication date, original and current probability, horizon, original and current event definition, source, evaluation rule, outcome, evaluation date, Brier score and revision history. For 58 of the 98 it also holds the original and current central estimate, and for 33 of those the 10th and 90th percentiles. The other 40 have none recorded, most because they are yes-or-no events. It adds a category, the model's unrounded probability for the 71 calls, a basis label before and after the updates, two benchmarks and the gaps in the definition. It is built from the registers and written nowhere else.
- **Seven categories** (`report_inputs/forecast_categories.csv`, typed). Commodities sit under Macro because the assignment's list has no commodity group.
- **Revision history.** Every update row with days after the freeze, and the four pre-publication changes. Of the 15 forecasts whose event definition was touched, only G-DXY differs from the original today (base 101 to 105). The other 14 were changed and changed back.
- **Yardsticks fixed before any outcome.** For each category, the hits and Brier score the stated odds should produce if they are right, with 80% ranges over the model's correlated draws and the extreme scenario D, and the share of years such odds would clearly beat a coin.
- **Two baselines.** 50% on everything, and the history no-view probability of Stage 1 for the 17 targets that have one.
- **A verdict rule**, written into the scorer: ahead of a coin only if the whole 80% bootstrap interval of the Brier difference from 0.25 is below zero and at least 10 forecasts are scored, and only when every forecast in the group has its outcome.
- **The scorer** `score_by_category.py` with a self-test on synthetic outcomes. It scores the original record (96 frozen rows, the two drafts left out) and the updated record, categories, model against judgment, a calibration table and the stance hit rate once `audit/forecast_outcomes.csv` is filled. A forecast whose event or stance changed is scored on the updated record only if its own updated outcome is filled. A repeated ID or an unreadable answer stops the run.
- **Gap audit** (`definition_audit.csv`, 122 flags), **resolution calendar** (25 forecasts that a dated or monthly event, from the end of 2026 to the end of 2027, can settle or move, 6 of them with a first such event in December 2027 or at the end of 2027) and an **outcomes template** with all 98 forecasts and both definitions.
- Two decision-log entries (R2-S7-LEDGER, R2-S7-NOCHANGE).

## 2. What was corrected

| Item | Was | Now |
|---|---|---|
| "Each row carries every field the audit brief listed" | Stated in the book | True for the fields, but 73 evaluation dates are a rule and not a date, 22 sources name no series (all 19 targets say "see framework PDF"), 9 give no cut-off for which print counts (6 of them say "latest"), 7 baskets have no weights, M5 is a first-half call with a year-end horizon, and G-S-IN and G-S-EU still open their definitions with the stance they held before the freeze |
| Scorecards by category | Not built | Built, with the yardstick each category must be read against |
| Baseline comparison | Described as a need in Stage 1 | Two baselines and a verdict rule, fixed before any outcome |
| The model-derived and judgment split in the record | Register labels only | Labels before and after the updates, with the unrounded model probability for the 71 calls: 37 and 53 among the 90 frozen forecasts with odds, 54 and 38 among the 92 in the current record (15 framework targets were relabelled and the two drafts are included) |
| Same-event pairs | Not noticed in the register | E8 with G-BRENT and X5 with G-CU grade the same event. The yardsticks draw each pair together, and the book says the pooled score counts both |
| History benchmark for G-DXY | Measured on the original base of 101 | Also measured on the current base of 105 (30.0% and 41.7%). The updated-record comparison uses the current one |

## 3. Which original conclusions changed

None. No call, probability, definition, stance or target changes, and nothing is appended to the update log. The decision log gets two entries.

## 4. Which data remains unavailable

- **Outcomes.** All of them. The first can come in 2027 (25 forecasts have a dated or monthly event that can settle or move them, 6 of them with a first such event in December 2027 or at the end of the year) and most in early 2028.
- **A probability for each of the six stances.** The register has none, so they get a hit rate only.
- **A consensus or market benchmark** for the calls. Past consensus vintages outside the US were not found in Stage 1, and the calls have no market price.
- **A history benchmark for 75 of the 92 forecasts with odds.** Only the 17 targets have a series long enough.
- **Base rates for the 34 judgment milestones.** No reference class was found for first-of-a-kind engineering dates, so their only benchmark is 50%.

## 5. Which assumptions remain uncertain

- **The ranges.** They use the model's draws for the 71 calls and independent draws at the stated odds for the 19 targets and 2 drafts, so categories with many targets have ranges that are too narrow. A call keeps the model's draw when the stated odds are within 5 points of the model's own (the rounding step). X5 after update U074 and E8 in the original record are further off and are drawn at their stated odds. Scenario D moves the shares by under one point.
- **The categories.** Several calls could sit in two (Nvidia revenue is a semiconductor call and an AI one, palm oil is a commodity and an Indonesian one). The S series of frontier calls, which includes space, fusion, drugs and robotics, sits under AI and technology because no category fits it better. W3 (AI use at work) is in AI and technology while W4 to W6 (AI and jobs) are in Macro. The map is a typed input.
- **The proposed sources for the 19 targets** are standard official series chosen by us. The register names none. The history benchmarks use monthly series (some are monthly averages) while the proposed grading series are daily closes or fixings, and "front-month settlement on the last trading day" can be ambiguous on a contract-expiry day. Neither was checked against the exchange rules.
- **The bootstrap rule** needs at least 10 forecasts. A smaller category can never get a verdict, which is a choice, not a finding.
- **The self-test** uses synthetic outcomes drawn from the stated odds. It checks the code and says nothing about skill.

## Choices made without asking

1. The ledger is a separate generated file. The register and update log stay as they are.
2. Metals, gold, palm oil, lithium and rare earths are under Macro.
3. Definition gaps are listed and not applied, since a change to a graded event needs an update row.
4. Stances get no invented probability.
5. The verdict rule uses a 50% baseline and an 80% interval, chosen to match the book's own 80% ranges.
6. Same-event pairs (E8 with G-BRENT, X5 with G-CU) are drawn together in the yardsticks, and a call keeps the model's draw only when the stated odds are within the 5-point rounding step of the model's own.

## Decisions for you

1. **Stances.** Attach a probability to each of the six, or score them by hit rate only. This has been open since Stage 1.
2. **Definition gaps.** Accept the suggested clarifications as update rows (dates, series for the 19 targets, a "latest on or before 31 Jan 2028" rule, basket weights), or leave the definitions as printed.
3. **Categories.** Keep commodities under Macro, or add a group. Also whether the drug calls (S3, S4, S12) belong in AI and technology.
4. **Same-event pairs.** Keep E8 with G-BRENT and X5 with G-CU as four scored forecasts, or retire the target of each pair so each event is scored once.
5. **A market benchmark.** If you want one for the calls, it needs a data source we do not have.
6. **Publish the yardsticks.** The category table and the verdict rule can go in the book before the year starts, which is the point of fixing them now.
7. **Stance changes.** The ledger flags G-S-IN and G-S-EU, whose definitions still open with the stance held before the freeze. An update row would fix the wording.
8. **Voiding.** The scorer has no way to void a forecast that becomes ungradable. A blank keeps its group at "not final" for good, and an "n/a" stops the run. Decide a void rule now, before any outcome, so it cannot be chosen after one.

## How it was checked

`check_drafts.py` traces the chapter's numbers. `score_by_category.py --selftest` passes. The full pipeline reproduces every output. A fresh `longhand-fact-checker` subagent, which is Claude and not Codex or a person, reviewed the figures and the code. `audits/RPT-034-second-revision-stage-7.md` records what it checked, what it did not and what was fixed.
