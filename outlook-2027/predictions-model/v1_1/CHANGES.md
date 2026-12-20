# Predictions model v1.1: changes from v1.0 (12 Dec 2026)

v1.1 is a separate updated-forecast record. v1.0 (`../model.py`, `../inputs.json`, `../outputs/*`, `../../audit/forecast_register_original.csv`) is frozen and was not modified (SHA-256 checked before and after this work).

No call definition, threshold, scenario state value or scenario weight was changed. Same seed (2027) and draw count (200,000) as v1.0.

**Run (from this folder):**
`python3 -I model_v11.py inputs_v11.json outputs ../outputs/calls.csv ../outputs/estimates.csv ../../audit/forecast_register_original.csv ../inputs.json`

The four trailing arguments are read-only v1.0 references. They supply the comparison columns and the noise guard (see below).

Every parameter below is either sourced or labelled **Longhand assumption**.

## 1. Brent (E8) dispersion

- **Problem.** In v1.0, end-2027 Brent is the state value ($62/$76/$100, weights 0.2/0.5/0.3) plus N(0, $8). That gives a log sd of 0.202 (`audit/model_diag.json`). Brent's own 12-month log changes have an sd of 0.368. Source: FRED MCOILBRENTEU monthly, Dec 2015 to Nov 2026, held in `audit/brent.txt`; computed in `audit/vol.py`.
- **v1.1 error form.** The within-state error is now multiplicative:
  - Brent = state mean × exp(e).
  - e is Student-t with df 5, rescaled to an sd of **0.28** in log units.
  - e is clipped at ±1.355.
  - e is mean-corrected, so the state means stay $62/$76/$100. Simulated means are 61.97, 75.95 and 100.15. Medians are 59.7, 73.2 and 96.4.
  - The state weights are unchanged.
- **Result.** The simulated end-2027 Brent log sd is **0.325**. The between-state log sd of the framework cases alone is 0.171.
- **Why a total of about 0.33 (Longhand assumption).**
  - The FRED 12-month log-change sd is 0.368 over all windows. Excluding windows that end in 2020 or 2021 it is 0.266 (computed here from `audit/brent.txt`). The midpoint is 0.317.
  - It is rounded up for two reasons. E8 is graded on one end-2027 price, which moves more than the monthly average that FRED reports. The horizon is also slightly over 12 months.
- **Clip at 1.355.** This is the largest absolute 12-month log change in the same data (Apr 2019 to Apr 2020: −1.355). The clip is computed from the data. Without it, a Student-t error in logs has no finite mean.
- **Sensitivity** (`outputs/attribution_v11.csv`). With sd_log 0.24 the total log sd is 0.293 and P(E8) is 28%. With sd_log 0.33 the total is 0.366 and P(E8) is 23%. Both are well below v1.0's 37.7%.
- **Supporting backtest** (`backtest_brent_steo.py`). We compared EIA's December STEO forecast of next-year average Brent with the actual average. The log error has an RMSE of 0.233 for 2016 to 2025. It is 0.279 when 2026 is included (2026 actual uses Jan to Nov only). Those figures are for annual averages, which are smoother than an end-of-year price, so v1.0's total of 0.20 was narrower than EIA's own track record.

## 2. Fat tails (Student-t, df 5, same sd)

The error is t(df=5) × sqrt(3/5) × the v1.0 sd. df 5 is a **Longhand assumption** (a conventional fat-tail choice). For reference, Brent's 12-month log changes have excess kurtosis of 1.57, against 0 for a normal (computed from `audit/brent.txt`).

**Changed to Student-t:**
- X5 (LME copper), X6 (LME nickel) and X8 (Kemendag CPO reference price): commodity prices.
- X1 (WSTS 2027 market): memory-price-driven. v1.0's `outputs/call_reasoning.md` attributes the gap to WSTS to memory prices.
- E8: Student-t in log space (see 1).
- All market calls M1 to M10: the idiosyncratic term only.

**Kept normal**, because these are slow-moving official statistics or company and industry totals, not market prices:
- E1 and E5 (electricity demand), E3, E4, E7, E9, E10.
- W1 (unemployment), W2, W4.
- A1, A2, A11, X3, I3.
- I9 (policy rate).
- The IDR macro estimate. It is not a call and is outside the named groups.

**No continuous call is credit-price-driven.** A9 (default) is a scenario-binary call with no error term, so it is unchanged.

## 3. USD factor

**Construction.** USD = w_R·RATES_std + w_E·ENERGYhigh_std + w_U·USD_RESID.
- It has unit variance and mean 0. It is not exactly normal, because two of its terms are discrete.
- The weights are solved exactly from the scenario inputs. The RATES z and the energy-high dummy correlate at 0.156.
- Resulting weights: w_R 0.2915, w_E 0.0545, w_U 0.9524.
- Sample correlations in the run: 0.300 with RATES and 0.101 with energy-high.

**Target correlations (Longhand assumptions, kept modest):**
- **RATES 0.30.** A higher Fed means a stronger dollar, as the framework states (2026: Fed hikes and DXY +7.4%). As a sanity check, 12-month changes of `audit/usd.txt` and FRED GS10 (`audit/gs10.txt`) correlate at 0.16 (windows Dec 2016 to Feb 2026, overlapping).
- **ENERGY high 0.10.** Kept small because the 2016 to 2026 data do **not** support a positive sign: the 12-month correlation of the dollar with Brent is −0.15 over the same windows. The positive link is an assumption specific to a Hormuz supply shock. The dollar data end in Feb 2026, before the 2026 shock, so they cannot test it.
- **Data caveat.** `audit/usd.txt` is labelled "Broad USD" in `audit/vol.py`, but its exact FRED series is not confirmed. Its values do not match FRED TWEXBGSMTH monthly averages (checked 12 Dec 2026 at https://fred.stlouisfed.org/data/TWEXBGSMTH.txt). It is used only for these sanity checks, never as a model input.

**Loading rule (Longhand assumption).**
- Each loaded call gives the dollar term 10% of its v1.0 residual variance: the loading is sqrt(0.10) × the v1.0 sd.
- The residual sd is cut to sqrt(0.90) × the v1.0 sd.
- So each call's own spread is unchanged, and only correlation is added.
- In dollar terms, one sd of the factor corresponds to about 4.6% on the broad dollar (`audit/band_check.json`). The implied commodity elasticities are therefore about −0.4 to −0.6, which is modest.

| Call | Factor | Loading | v1.0 sd → residual sd | Sign rationale |
|---|---|---|---|---|
| X5 copper | USD | −285 $/t | 900 → 853.8 | US$-priced metal falls when the dollar strengthens |
| X6 nickel | USD | −285 $/t | 900 → 853.8 | same |
| X8 CPO HRP | USD | −27 $/t | 85 → 80.6 | US$ reference price falls when the dollar strengthens |
| I9 BI-Rate | USD_RESID | +0.08 pt | 0.25 → 0.237 | BI tightens to defend the rupiah |
| IDR (estimate) | USD_RESID | +Rp89 | 280 → 265.5 | framework: "The 20,000 high case is Standalone plus a dollar at 109" |

**Why I9 and IDR load only USD_RESID.** USD_RESID is the part of the dollar that is independent of the scenario states. Their RATES tables and ENERGY loadings already carry the Fed and oil channels, so loading the full factor would count those channels twice.

**Left unloaded:**
- **E8.** Its error is calibrated to Brent's own history, which already contains dollar moves, and the historical dollar–Brent correlation is weak and negative.
- **M1 to M10.** These are relative returns. The dollar acts on both legs, and no input gives a sign.
- **Gold and absolute EM-price calls.** None exists among the 71 predictions-chapter calls; G-GOLD is a framework row and is not modelled.

## 4. CHINA factor correlated with AI

- CHINA = 0.30·AI_std + sqrt(1−0.09)·ε. It has unit variance. Sample correlation with the AI state: 0.301.
- rho 0.30 is a **Longhand assumption**, as requested. The idea is that strong AI capex and stronger Chinese industrial demand both lift metals and power demand.
- **Not correlated with ENERGY (sample correlation 0.001).** The framework does not say what drives the $62 low case. A demand-led low (weak China) and a supply-led low (EIA's 2027 surplus) imply opposite signs, so the inputs support no defensible sign.

## Noise guard (publication rule, not a model change)

- **The problem.** Changing the draw order moves every simulated probability by Monte Carlo noise. I6 is unchanged in v1.1, but its simulated probability went from 52.7% to 52.4%, which crosses the 52.5% rounding boundary. Its exact value from the inputs is 0.25×0.30 + 0.55×0.55 + 0.20×0.75 = 52.75%, which rounds to 55.
- **The rule.** A call keeps its v1.0 published probability when both of these hold:
  - its v1.1 inputs are identical to v1.0, ignoring note fields;
  - it loads no factor whose construction changed (CHINA, USD).
- **Effect.** This applied only to I6. Expert calls are published as set, as in v1.0.

## v1.0 reference values

- **Source of prob_v10_published.** It is taken from `audit/forecast_register_original.csv`.
- **The M6 discrepancy.** That register has **M6 = 55**, as does `outputs/scorecard.csv`. But v1.0 `outputs/calls.csv` shows M6 prob_published = 60, because the model's 0.576 rounds to 60.
- **Effect on expected hits.** v1.0 `summary.json` (40.1 expected hits) uses the calls.csv value. The register values give 40.0.

## Files

- `model_v11.py`: the model.
- `inputs_v11.json`: inputs with note and source fields.
- `attribution_v11.py`: each change switched off in turn, plus sensitivities.
- `backtest_brent_steo.py`: the STEO backtest.
- `outputs/calls_v11.csv`, `estimates_v11.csv`, `summary_v11.json`, `conditional_v11.csv`, `attribution_v11.csv`, `backtest_brent_steo.csv` and `run_log.txt`.
- `DIFF.md`.
