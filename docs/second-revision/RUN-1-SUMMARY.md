# Run 1 summary: Outlook 2027 second revision, Stages 1 to 3

First written 14 December 2026, revised 19 December 2026 after an independent review. Branch `claude/outlook-2027-quant`, in the worktree `C:\Users\user\Documents\claude-worktrees\outlook-quant`. Committed locally. Nothing pushed, no page or PDF changed.

## Review result

A fresh Claude subagent checked the figures on 19 December. It was not Codex and not a human. It failed the first version: 17 errors that would have mis-stated a figure or conclusion, 12 smaller ones, 9 wording points and 6 doubts. All are fixed or answered in the chapters and reports, the pipeline was rerun, and the three chapters were rewritten from the new outputs. The same reviewer then read the fixes on 20 December and passed them with fixes: all 17 serious errors were fixed or substantially fixed, and it found one serious error left (the first edition's currency base) and five medium new ones. All of those are now fixed too. The third version has not been read again. The record is `audits/RPT-031-second-revision-run-1.md`.

## Read these

| File | What it is |
|---|---|
| `chapters/stage1-model-validation.md` | Draft chapter: backtest, correlations, sensitivity |
| `chapters/stage2-credit.md` | Draft chapter: credit markets, AI financing, stress scenarios, the dollar |
| `chapters/stage3-valuation.md` | Draft chapter: valuation, expected returns, theses, Indonesia |
| `STAGE-1-REPORT.md` to `STAGE-3-REPORT.md` | Added, corrected, changed, unavailable, uncertain |
| `page-map.csv` | Part 6 and F10 page numbers mapped to chapters of the revised edition |
| `../../audits/RPT-031-second-revision-run-1.md` | The review and what was done about it |
| `../../outlook-2027/quant/README.md` | How to rerun everything |

## The findings that matter

1. **No demonstrated forecasting edge.** On 2018 to 2026 the method's correction of consensus forecasts does not beat the raw consensus, and neither clearly beats the historical range. Consensus beats a no-change forecast clearly only on the S&P 500.
2. **The stated odds of the framework targets were far too high on their own bands, and the odds we replaced them with ran high too.** 15 of 17 are lowered and the original bands restored. TOPIX goes from 55% to 20%, Brent from 50% to 25%. Tested forward from 2008, the history-based odds averaged 33% and 27% came true. They are upper estimates.
3. **The AI buildout takes nearly all its builders' cash and now needs outside money.** Five hyperscalers spent 95% of operating cash flow on capex, against 41% in 2023, and still kept $33bn of free cash flow. They raised $306bn of net new debt and $87bn of equity, and have $1.3tn of leases not yet started. CoreWeave and Oracle are the weakest.
4. **The dollar base of 101 rested on a rate case in words and bank forecasts, with no fitted link.** It is 105 in the updated record. At 105 the rupiah reaches the top of its call band.
5. **No stance changes.** India's underweight holds in all six cases. Japan's and Taiwan's overweights hold but are thin when US earnings match consensus, and Japan's rests on the yen. The euro area is a split decision.

## What changed in the register

The frozen original is byte-identical (SHA-256 `ebe1d628…98b1`).

- `forecast_register_updates.csv`: U024 to U067 (bands and odds, fix F4), U068 to U070 (DXY, fix F6), U071 to U073 (review: closing-level odds for US 10-year and Brent, DXY label) and U074 (copper X5 from 60% to 35%, to match the framework target).
- `forecast_register_additions.csv`: new calls R2-US and R2-ID (fix F1), restarted at the 11 December close and marked as drafts.
- `decision_log.csv`: R2-F4, R2-F6, R2-REV1 and R2-REV2.
- `score_register.py` now also reads the additions.

## Choices made without asking

1. **Model and register files.** They were not in the repository. They are restored verbatim from `OUTLOOK-2027-HANDOFF.md`, found in an earlier session's uploads. The register's checksum and the model outputs match.
2. **Folder names.** The restored files sit in `outlook-2027/predictions-model/` and `outlook-2027/audit/`, as your prompt names them.
3. **Page numbers.** Only the 104-page edition is on disk. The handoff says its pages are unchanged in the 133-page edition, so the page map uses it.
4. **Decision P1 superseded.** The 12 December decision to widen the bands is reversed on your 14 December instruction.
5. **DXY.** The base moves to 105 in the updated record only. The odds stay at 45%.
6. **Euro area.** The evidence splits, so the updated stance of 12 December stays and is flagged. No stance update was appended.
7. **New US and IHSG calls.** Restarted at the 11 December close, dated 19 December. Re-date them at publication.
8. **Odds not re-tuned.** The walk-forward test says the ten-year odds ran high. With about 18 independent years per target, tuning 17 odds one by one would be false precision. The chapter says to read them as upper estimates.
9. **Unsourced items left out.** A Moody's default forecast of 4.3% and 5.2%, a Bloomberg survey figure and a BNEF count were suggested in review and could not be sourced. They are not used.
10. **Energy subsidy claim removed.** No source was found for the first edition's statement that oil keeps the subsidy within budget.
11. **Copper odds reconciled (your call, 20 December).** X5 and the framework target grade the same event. X5 is set to 35% in the updated record.

## Decisions for you

1. Should a model v1.2 use the measured dollar links and add a credit driver? Both change published probabilities.
2. Before any push: the repository is public, and `quant/data/raw/` holds ICE BofA spreads from FRED and WSTS billings, whose terms restrict redistribution.
3. Before publication: Appendix B's line that every probability comes from one model, the audit's "51.3 effective bets", and the Korea text at `n02.md` lines 401 and 408 need the corrected wording.
4. The chapters quote Anthropic's prospectus. Keep the disclosure that Anthropic makes the model used for this work.

## Not done

- Stages 4 to 8 (breadth, liquidity, inconsistencies, accountability, integration).
- Charts. The drafts cite their data files. Stage 8 draws them.
- A second read of the fixes. The review covered the first version.

## Data still unavailable

Past consensus vintages outside the US, futures curve history and December 2027 Brent futures, long valuation histories outside the US, first-release macro vintages, maturity schedules of data-centre vehicles, a primary 2027 maturity table, a Moody's default forecast by year, the IMF October stability report (site refused) and a clean Indonesian dividend yield.

## Disclosure

The chapters quote Anthropic's prospectus on compute commitments. Anthropic makes the AI model used for this work.
