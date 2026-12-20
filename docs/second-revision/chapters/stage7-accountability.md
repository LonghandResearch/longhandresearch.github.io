## Ready to be graded {deck=Forecast accountability, upgraded} {tag=Longhand Quant} {icon=calendar} {from=Second revision, Stage 7}

:::lede
The register already holds the fields an audit needs. What it lacked was a way to grade them. Every one of the 98 forecasts now has a category, a basis, a revision history, a coin-flip benchmark and a list of gaps in its definition, in a ledger that is built from the registers and never written back to them. The first scorecard will not prove skill category by category. Only the pooled set can, and only if the odds are right.
:::

:::keyfigures
- 98 | Forecasts in the ledger: 96 frozen on 12 Dec 2026 and 2 drafts added since
- 75 | Update rows on 25 forecasts since the freeze. The originals are untouched
- 73 | Forecasts whose evaluation date is a rule and not a date
- 81% | Share of years in which odds that are exactly right would clearly beat a coin on the pooled set
:::

### What the record holds

Each forecast has an ID, a publication date, an original probability, a horizon, an event definition, a source, an evaluation date and room for the outcome and the Brier score. Fifty-eight of the 98 carry a central estimate and 33 of those an 80% range. The other 40 have none recorded, most because they are yes-or-no events. Ninety-two carry a probability. The six regional stances do not, so they cannot be Brier-scored. Their outcome will be right or wrong against MSCI ACWI.

The update record holds 75 rows on 25 forecasts. Twenty-nine rows touch an event definition on 15 forecasts, 25 change a probability, 18 a label and three a central estimate. Only one of the 15 definitions differs from the original today. That is G-DXY, whose base moved from 101 to 105. The others were changed and changed back. Four more changes were logged before the freeze. Twenty-two probabilities have moved, and each move is in the update log with its reason and evidence. The original is scored on its own odds and the updated record on the updated ones.

### Model or judgment

Under the current labels 54 of the 92 forecasts with odds are model-derived and 38 are analyst judgment. Among the 90 frozen forecasts with odds the split was 37 and 53. Stage 1 relabelled 15 framework targets after replacing their odds with ones from history, and the two drafts make up the rest of the difference. The ledger also holds the model's own unrounded probability for the 71 calls, so the 5-point rounding is visible there. The framework targets and the two drafts have no such figure.

### Seven categories

Each forecast sits in one of the seven categories the assignment names. The list has no commodity group, so metals, gold, palm oil, lithium and rare earths sit under Macro. AI and technology also holds the S series of frontier calls, which covers space, fusion, quantum, drugs, robotics and driverless cars, because no category fits them better. The map is a typed input and can be changed. The table shows what the stated odds should score if they are right.

| Category | Forecasts | Model, judgment | Expected hits | 80% range | Expected Brier | Years it clearly beats a coin |
|---|---|---|---|---|---|---|
| Energy | 13 | 11, 2 | 8.0 | 6 to 10 | 0.161 | 59% |
| AI and technology | 25 | 5, 20 | 12.7 | 10 to 15 | 0.211 | 50% |
| Semiconductors | 4 | 4, 0 | 2.0 | 1 to 3 | 0.244 | 0% |
| Macro | 20 | 13, 7 | 9.2 | 6 to 12 | 0.228 | 33% |
| Market and stock-level calls | 11 | 10, 1 | 7.0 | 5 to 9 | 0.230 | 24% |
| Indonesia | 12 | 4, 8 | 6.3 | 4 to 8 | 0.212 | 38% |
| Global equities | 13 (7 scored) | 7, 0 | 1.9 | 0 to 3 | 0.196 | 0% |
| All scored forecasts | 98 (92 scored) | 54, 38 | 47.0 | 41 to 53 | 0.210 | 81% |

:::footnote
Global equities has 13 forecasts, and 7 carry odds. The other six are the stances. A coin scores 0.25. The ranges come from 200,000 draws of the model for the 71 calls, of which 70 use the model's draw and X5 is drawn at its stated 35%. The framework targets and the two drafts are drawn independently of one another and of the calls, at their stated odds, so the ranges for categories with many targets are narrower than the truth. E8 and G-BRENT grade the same Brent band, and X5 and G-CU the same copper band, so each pair is drawn together. The last column uses the rule below on a normal approximation. Under the extreme scenario D the shares are within one point of these. Data: outputs/stage7/category_expected_scorecard.csv.
:::

Only the pooled set can show skill. If our odds are exactly right, the pooled score clearly beats a coin in 81% of years. Energy does it in 59%, AI and technology in 50%, and no other category in more than 38%. Semiconductors and Global equities have too few forecasts to be scored alone at all. A category that scores badly in December 2027 will therefore most often be noise, and one that scores well will not prove much.

Two pairs of forecasts grade the same real event, E8 with G-BRENT and X5 with G-CU. When Brent or copper settles, it will be scored twice, once as a call and once as a target. The pooled score counts both.

### Two baselines, one rule

The first baseline is 50% on every forecast, which scores 0.25. The second is the history no-view probability from Stage 1, which exists for the 17 framework targets that have a series. On those 17 the frozen odds averaged 52.6%, and history gives 30.7%. If history is right, the frozen odds would score 0.261 and history's own odds 0.199. History is measured on the bands as they stand now, and only G-DXY's moved. Its history odds are 30.0% on the original base of 101 and 41.7% on 105. On the current bands history averages 31.4%. The updated odds average 33.5% and would score 0.205 if history is right, against 0.201 for history's own.

The verdict rule is fixed now. A category is ahead of a coin only if the whole 80% bootstrap interval of its Brier difference from 0.25 is below zero and at least 10 forecasts were scored. It is behind a coin if the interval is all above zero, and otherwise there is no verdict. The verdict is made only when every forecast in the group has its outcome. With part of the year in, the scorer reports the Brier score and says it is not final. We make no claim of edge that the rule does not allow.

### Gaps that make a call hard to grade

Every forecast has at least one flag, and the ledger lists 122 in all. Fifty-two carry only the flag that the evaluation date is a rule. The other 46 have a gap in the event, the source, the grading series or the probability. Seventy-three give a rule where a date should be, since the register says "first official print after 2027-12-31". Twenty-two name a type of source and not a series, including all 19 targets, whose source is "see framework PDF pp.4-6". Nine give no cut-off for which print counts, and six of them name a "latest" estimate. Seven are baskets whose weights, rebalancing and dividends are not stated, and two more name no benchmark series. M5 is a first-half call with a year-end horizon. The two stances whose view changed after the freeze still open their definitions with the original view. The six stances have no probability. Twenty-five forecasts have a dated or monthly event, from the end of 2026 to the end of 2027, that can settle or move them. Six of those have their first such event in December 2027 or at the end of the year.

None of these has been applied to the register, because a change to a graded event needs an update row. Each has a suggested clarification in outputs/stage7/definition_audit.csv, with a proposed series for each target, for the owner to accept or change. The proposed series are our choice. The register names none.

### How the scoring will run

In December 2027 the outcomes go into audit/forecast_outcomes.csv, starting from outputs/stage7/outcomes_template.csv, which lists every forecast with its original and current definition and its source. `score_by_category.py` then scores the original and updated records, each category, model against judgment, a calibration table, the stance hit rate and the verdict. A forecast whose event or stance changed needs its own updated outcome, and the scorer will not reuse the original one. A repeated ID or an answer it cannot read stops the run. It has a self-test that runs on synthetic outcomes and checks that a calibrated forecaster is not marked behind a coin, that inverted outcomes are, and that a partial year gets no verdict.
