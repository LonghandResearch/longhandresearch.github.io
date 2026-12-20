# Stage 1 report: quantitative model validation and correlation testing

First run 14 December 2026, revised 19 December 2026 after an independent review (see RUN-1-SUMMARY). Draft chapter: `chapters/stage1-model-validation.md`. Code and data: `outlook-2027/quant/`.

## 1. What was added

- **Restored model and register.** `predictions-model/` and `audit/` were never committed. They are now written verbatim from the Appendix D blocks of `OUTLOOK-2027-HANDOFF.md`. The frozen register matches its recorded SHA-256, and `model.py` and `model_v11.py` reproduce their tracked outputs.
- **Walk-forward backtest** (`backtest.py`): 1990 to 2026, horizons of 3 to 12 months, validation 2008 to 2017, test 2018 to 2026, four consensus sources, 25 market series. Nothing is scored against a month that had not finished on 30 November 2026. The range and no-change benchmarks are measured from the last observed month, so they carry the one-month publication lag. Pooled and per-series results are in `backtest_pooled.csv` and `backtest_by_variable.csv`.
- **Correlation tests** (`correlations.py`) and **scenarios A to D** for all 71 calls (`correlation_scenarios.py`, `joint.py`). The rebuild reproduces v1.1 within 0.46 points.
- **Sensitivity** (`sensitivity.py`): one-at-a-time effects and reversal points, now including the S&P 500, Nasdaq, IHSG and rupiah.
- **F3 and F4** (`calibration_bands.py`): optimism in the scenario tables, the odds of the original bands, and a walk-forward test of how those odds would have performed (`band_odds_walkforward.csv`). It also compares the v1.1 spreads for copper and Brent with the series' own history (`model_spread_vs_history.csv`).
- **F2**: `calls_basis.py` writes `outputs/stage1/calls_basis.csv`, labelling all 71 calls. **F8**: AI cluster concentration under each scenario.

## 2. What was corrected

| Item | Was | Now |
|---|---|---|
| Framework band odds (F4) | Bands widened to fit 50% to 55% (decision P1) | Original bands restored and 15 odds lowered. Appended rows U024 to U067 and decision R2-F4 |
| X5 copper odds (owner decision, 20 Dec) | 60% in v1.1, against 35% for the same event in the framework | 35% in the updated record (row U074). The frozen original keeps 65% |
| Odds for US 10-year and Brent (review) | Measured on monthly averages | Measured on month-end closes, the graded basis: 35 to 30 and 20 to 25 (rows U071, U072, decision R2-REV1) |
| Label of the 15 re-priced targets | analyst judgment | model-derived (historical dispersion), in the same update rows |
| "Every probability comes from one model" (Appendix B) | Stated as fact | 34 judgment, 37 model-derived, of which 16 rest on judgment inputs. Text change pending Stage 8 |
| "Cluster count is honest at an effective 51.3 bets" (audit verdict) | Stated as fact | The count includes 34 calls drawn independently. The 37 modelled calls give about 21 bets |
| Chapter claim that band odds "held up" (first run) | Based on a test of stated against realised odds that was not run forward | Withdrawn. The walk-forward test from 2008 shows the odds ran high: 33% stated, 27% realised. The chapter says so |
| Chapter claim that "no earlier forecast exists" | Stated | Withdrawn. Longhand's weekly stances (4 of 9 right) and stock ratings (2 of 7 right by 8 December) are a record, though not one that tests the model's inputs |
| Brent reversal point | 50% oil-shock weight, tested on the mean | 60%, tested on the median as copper is |
| S&P 500 reversal point | Forward P/E 17.5 to 15.0 (4 Dec) | The multiple on latest full-year earnings falls 14.5%, from 19.5x to 16.7x (11 Dec, J.P. Morgan AM). The 16.7x already rests on 2027 earnings, so the second review caught a repeat of the Korea double count |
| Band history (second review) | Not said that most series are monthly averages | Stated: only the US 10-year, Brent and TAIEX are month-end closes, so the other odds are pushed up |
| X5 label (second review) | model output | model-derived (historical dispersion), row U075 |
| `calls_basis.csv` (second review) | Showed X5 at 60 | Reads the update log, so it shows 35 |
| `score_register.py` (second review) | Counted the two new calls inside the frozen original | Scores them as additions with no original |
| Backtest benchmark horizon | Left out the publication lag | Includes it. Pooled results moved by up to 0.02 |
| Scale of scenario shifts | "16 to 53 points" | "15 to 53 points" |

F2 count: the fix list says the register labels 29 calls as analyst judgment. The restored register labels 34, which equals the 34 `expert` calls in `calls_v11.csv`. No gap between the two files exists. The source of "29" was not found.

## 3. Which original conclusions changed

- No call, target or original probability was edited. The updated record changes 15 framework probabilities from the original bands (table in the draft chapter), then two of them again on the review. This supersedes owner decision P1 on the strength of the 14 December fix list.
- The view that the model has no evidence of edge is tested and holds on the three long series. Adding the three short Fed series gives our method a gain over the historical range of 0.12 (0.01 to 0.27), which rests on a few years of errors. The correction step helps on the S&P 500 and hurts on the 10-year yield and Brent, and no interval excludes zero.
- Consensus S&P 500 forecasts beat a no-change forecast clearly (0.28, 0.09 to 0.47). The consensus is not clearly better than no change on the yield or Brent.
- F3: the reviewer's reading of optimistic bias is confirmed for the base levels of Japan, Taiwan, Korea and China, and for Taiwan's weighted level. It is not confirmed for the other weighted levels. Consensus S&P 500 forecasts were too low, and the index finished below forecast in 3 of 16 years.
- New: the odds from the ten-year window were too high in the walk-forward test on 14 of 17 targets. We left them as set. Treat them as upper estimates.
- New: copper had two odds for one event (X5 60%, framework 35%). The v1.1 copper spread is narrower than copper's recent history. On 20 December X5 was set to 35% in the updated record (row U074, decision R2-REV2).

## 4. Which data remains unavailable

- Past consensus vintages for non-US equity indices, metals and currencies: not found (searched FRED, Philadelphia Fed, World Bank, EIA).
- Past futures curves for a market benchmark: not obtained.
- Daily histories for KOSPI, CSI 300, Nifty 50 and STOXX 600: not obtained. OECD monthly share prices stand in, and the OECD China series is not the CSI 300. The euro-area series ends January 2026.
- First-release vintages of unemployment and PCE inflation: latest revisions used.
- A history of AI capex financing with more than one regime: none exists, so the capex and financing link is not estimable.
- Brent is graded on the ICE close. The history used is EIA spot month-end closes.
- A semiconductor equity series: not obtained. Chip sales stand in.

## 5. Which assumptions remain uncertain

- Scenario weights, state values, market-call drifts and judgment probabilities are untested.
- The v1.1 dollar links (Fed 0.30, high oil 0.10) are not supported by history. The model was not changed. A v1.2 with measured links is the owner's call.
- The AI investment factor has no adequate history. Its links come from the semiconductor cycle and are used only in the stress scenario.
- Scenario D's loading (0.775) and the 0.4 link of six AI technology calls are stress assumptions.
- The band odds use the last ten years. A longer window moves individual figures by up to 20 points (coal). The walk-forward test has about 18 independent years per target.
- `check_drafts.py` shows that each number printed in the drafts appears in some output file. It does not show that the number is used in the right place. The independent review read the numbers against sources and found errors the script could not.
