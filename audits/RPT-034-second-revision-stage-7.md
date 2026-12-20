# RPT-034 source record: Outlook 2027 second revision, Stage 7 (forecast accountability)

Written by Claude on 20 December 2026. This covers the Stage 7 scripts, outputs, typed inputs and draft chapter in `docs/second-revision/` and `outlook-2027/quant/` on branch `claude/outlook-stage7`, cut from `claude/outlook-stage6` at `3b4f160`. Nothing is pushed or published. No page, catalogue entry or PDF was changed. `forecast_register_original.csv` (SHA-256 `ebe1d628…98b1`), `forecast_register_updates.csv` and `forecast_outcomes.csv` are untouched. The only audit file Stage 7 changes is `decision_log.csv`, which gets two appended rows (R2-S7-LEDGER and R2-S7-NOCHANGE).

The owner has no Codex subscription. The figures and code were reviewed by a fresh Claude subagent (`longhand-fact-checker`), not by Codex and not by a human. It is the same model family as the author, so treat it as a strong check and not an independent one. The reviewer had no writing context. It was given the repository, the assignment and a list of what to check, and was told to rebuild the ledger from the registers and not only to read the files.

## What the reviewer did

It confirmed the frozen register's hash and that neither Stage 7 commit touches the original register, the update log or the outcomes file. It ran `check_drafts.py` (0 not traced, 2,365 numbers at that commit), the self-test and the 188 site tests, and found no em dash, en dash or semicolon in the chapter and report. It then:

- Rebuilt every ledger field it could from the registers, replaying all 75 update rows (the original-value chain matched with 0 mismatches), and compared probabilities, definitions, central estimates, labels, revision counts and IDs, the 71 unrounded model probabilities against `calls_v11.csv`, the Stage 1 basis labels, the calendar and the category map (98 IDs, counts 25, 20, 13, 13, 12, 11, 4).
- Recomputed the 17 history benchmarks from the monthly panel through Stage 1's own functions.
- Re-aggregated the 71 model draws from a fresh run of the repository's simulator with its own draws for the 21 independent rows, and ran a separate Monte Carlo. Every cell of the category table agreed within rounding and the shares of years agreed within 2.5 points.
- Checked the definition-audit counts against the register text, and read the scorer's Brier, log loss, bootstrap, verdict rule, calibration bins and stance branch, including edge cases.

## Verdict on the first version

Pass with fixes. One printed figure was wrong, the scorer had four logic gaps that would matter once outcomes arrive, and several statements claimed more than the files showed.

| Area | Finding | Fix |
|---|---|---|
| Model and judgment split | "39 and 53 in the frozen record" counted the two unfrozen drafts. The 90 frozen forecasts with odds split 37 and 53 | Chapter and report say 37 and 53 among the 90, 54 and 38 among the 92, with the 15 relabelled targets and 2 drafts explaining the gap. The summary file carries the counts |
| Scorer, basis | The original record was split model against judgment by the current label | The original record uses the original label |
| Scorer, drafts | The original record included R2-US and R2-ID, which have no frozen original | The original record is 96 rows and scores 90. The expected scorecard does the same |
| Expected scorecard | The original-record rows drew the framework rows at the current probability, so Global equities showed 3.50 expected hits against a 0 to 3 range | Every row is drawn at the stated odds of the record being scored |
| Duplicates and X5 | E8 and G-BRENT, and X5 and G-CU, grade the same event and were drawn independently. X5 was drawn at the model's 61% after its odds fell to 35% | Each pair is drawn together. A call keeps the model's draw only when the stated odds are within the 5-point rounding step of the model's own, so X5 after U074 and E8 in the original record use their stated odds. The chapter says the pooled score counts each event twice. Macro moved from 27% to 33% and the pooled share from 80% to 81% |
| Scorer, partial year | A partial outcome set got a verdict and a range test | A group gets both only when every forecast in it has its outcome. Otherwise it says how many are in |
| Scorer, input | A repeated ID dropped rows silently and an answer such as "partial" scored as nothing | Both stop the run with a message |
| Scorer, stances | Only the original stance record was scored. G-S-IN and G-S-EU changed after the freeze, and their ledger definitions still open with the old stance | Both records are scored. The ledger flags the two stances, and the audit has a suggested wording |
| Scorer, changed events | A forecast with no updated outcome fell back to the original one, which is the wrong event for G-DXY | A changed forecast is scored on the updated record only if its own outcome is filled, with a warning. The template carries both definitions |
| G-DXY history benchmark | The 30.0% belongs to the original base of 101. On 105 it is 41.7% | A second ledger column on the current bands. The updated comparison uses it (31.4%, 0.205 against 0.201) |
| Calendar | G-MSCI, due by 30 Jun 2027, was missing because the calendar lists calls by call ID | Added by hand and said so in the code. 25 forecasts, 6 in December 2027 or end-2027 |
| Rule text | X2, S12 and W3 were said to have a "latest" source, which they do not. Four target rows carried a generic "31 Dec 2027 close" clarification, including G-MSCI, G-FED, G-IDR and G-GOLD | The text says "next or 2027 reading". Targets whose proposed source states its own date say so, and G-MSCI names the announcement |
| M5 | A first-half call with a year-end horizon, not flagged | New flag with a suggested grading date. Flags are now 122 |
| Wording | "Each forecast has … central estimate" (58 of 98 do, 33 have a range), "unrounded probability" (71 calls only), "29 rows change a definition" (on 15 forecasts, 14 changed back, only G-DXY differs), "Nine rely on latest" (six do), "every forecast has a gap" (52 carry only the evaluation-date flag, 46 have a real gap), "24 before year-end" (6 are dated December or end-2027), the 98 against 92 in the table, and a Stage 6 disclosure about a prospectus that this chapter does not use | Each reworded or removed. The table shows "98 (92 scored)" and "13 (7 scored)" |

## Doubts the reviewer raised and what was done

- **The category map.** S3, S4 and S12 are drug calls under AI and technology, and W3 is AI and technology while W4 to W6 are Macro. Left as is, noted in the chapter and report, and put to the owner. Moving them would change the AI and technology row.
- **Proposed grading series.** Honestly labelled as proposals. The reviewer could not open the framework PDF pages 4 to 6, and did not verify ICE's contract expiry on the last business day of December 2027. The history series are monthly (World Bank monthly averages for gold and metals) and the proposed grading series are daily. Stated in the report as an uncertain assumption.
- **Ranges for categories with many targets** are narrower than the truth because targets are drawn independently of one another. Stated in the chapter's footnote.

## What has not been checked

- The reviewer did not rerun the full pipeline or the 200,000-draw `accountability.py`, because both write into the repository. Its one-run check of the simulator was not an independent reimplementation of the model.
- It did not trace the model or Stage 1 inputs, or open the framework PDF.
- It did not check ICE, LBMA or LME contract rules.
- The category map and the choice of an 80% interval and a 50% baseline for the verdict rule are judgments. The reviewer read them and did not reject them.

## Second pass on the fixes

The same reviewer, resumed, read the fixes against commit `baa0395` (fixes in `8b36afe`) and said all 20 first-pass findings are fixed except one wording item, which was only partly fixed. It found no regression. Its checks:

- The register hash is unchanged and no commit from `3b4f160` on touches the original register, the update log, the additions file, the pre-publication log or the outcomes file. `check_drafts.py` traced 2,382 numbers with 0 not traced, the self-test passed, the 188 site tests passed, and the chapter, report and this record have no forbidden punctuation. The manifest's input hashes match the files.
- Every cell of the category table, the history paragraph (52.6%, 30.7%, 0.261, 0.199, 31.4%, 33.5%, 0.205, 0.201, 41.7%, 30.0%), the flag counts (122 = 73 + 22 + 9 + 7 + 6 + 2 + 2 + 1), the calendar (25) and the revision counts matched `outputs/stage7`. The largest gap between scenario D and scenario A shares is 0.84 points.
- It replayed all 75 updates and rebuilt the current probability, definition, label and central estimate of all 98 forecasts with 0 mismatches.
- It re-implemented the new coupling (a call keeps the model draw within 5 points of the model's own odds, same-event pairs drawn together, original record without the drafts) with its own random draws, using the repository's `joint.simulate`. Every row matched within 0.01 and the largest gap was 0.001.
- It ran scorer probes for a full year, a partial year, changed forecasts, both stance records, drafts, labels, a repeated ID, an unreadable answer and a void.

| Finding | Fix |
|---|---|
| "58 of the 98 carry a central estimate and an 80% range" is wrong. 58 have a central estimate and 33 have a range. The other 25 are the 19 targets and 6 stances. Some of the 40 with no central estimate do grade a number (X4, I1, X7, X9, W5, W6, S8) | "58 carry a central estimate and 33 of those an 80% range. The other 40 have none recorded, most because they are yes-or-no events", in the chapter, the report and this record. A summary row traces the 33 |
| X5's original odds (65%) are within 5 points of the model's, but X5 is drawn at 65% because its partner G-CU has different odds (50%). Effect on Macro (original) 0.288 to 0.286 | The docstring states the exception. No printed figure changes |
| The scorer drops a row that has only `actual_outcome_updated` filled | The filter reads either column |
| "Twenty-five forecasts have a dated event in 2027" is loose. I8 and M3 have End-Dec 2026, X8 and M3 have a monthly event, and the six count each forecast by its first event | "A dated or monthly event, from the end of 2026 to the end of 2027", and six have their first such event in December 2027 or at the end of the year |
| The footnote says 200,000 draws of the model for the 71 calls, but X5 is drawn at its stated odds | The footnote says 70 use the model's draw |
| The `accountability.py` docstring says "every field PART 7 asks for" while the outcome columns are blank | The docstring says so |

Left as owner decisions or doubts, and now listed in the report: no way to void an ungradable forecast, which would keep its group at "not final" for good, the categories (S3, S4, S12 and the W series), same-event pairs, and the proposed grading series, which neither reviewer checked against the framework PDF or exchange rules. The targets are still drawn independently of one another and the reviewer could not size the effect.

The fixes in this section were not read a third time. The author reran `accountability.py`, `check_drafts.py`, the self-test and the site tests after them.
