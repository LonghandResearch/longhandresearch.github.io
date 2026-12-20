# v1.0 → v1.1 diff: calls whose published probability moves by 5 points or more (12 Dec 2026)

## How to read this

- **v1.0 values** are the published values in `audit/forecast_register_original.csv`. **v1.1 values** come from `outputs/calls_v11.csv`.
- **Attribution** comes from `outputs/attribution_v11.csv`, which switches each v1.1 change off in turn.
- **Noise.** Reruns change the draw order, so a difference of under about 0.5 point is noise.
- **Rounding.** Published probabilities are rounded to 5 points, so a small underlying move can show up as a 5-point change when it crosses a boundary (x2.5 or x7.5).

## Calls that moved

| Call | v1.0 published | v1.1 published | Change | v1.0 model | v1.1 model | Main driver |
|---|---|---|---|---|---|---|
| E8 Brent end-2027 within $68.4–83.6 | 40 | 25 | −15 | 37.7% | 25.7% | Brent widening (change 1) |
| M2 ANTM/INCO beat NCKL/MBMA | 65 | 70 | +5 | 66.2% | 69.3% | Student-t (change 2) |
| M3 Palm-oil basket beats IHSG | 65 | 70 | +5 | 67.4% | 68.8% | Student-t (change 2), crosses 67.5 |
| M4 PGEO beats IHSG | 60 | 65 | +5 | 60.9% | 63.0% | Student-t (change 2), crosses 62.5 |
| M5 Big-four banks lag IHSG in 1H27 | 60 | 65 | +5 | 61.2% | 63.0% | Student-t (change 2), crosses 62.5 |
| M6 US power and grid basket beats S&P 500 | 55 | 60 | +5 | 57.6% | 58.5% | v1.0 publication value (see below); v1.1 adds only +0.9 pt |
| X5 LME copper end-2027 within $11,520–14,080 | 65 | 60 | −5 | 63.6% | 60.9% | China–AI correlation (change 4) |

## Reasons

**E8 (−15).**
- v1.0's within-state error of $8 gave end-2027 Brent a log sd of 0.20. Brent's own 12-month log sd is 0.37 (FRED MCOILBRENTEU, `audit/vol.py`). v1.1 widens it to 0.325.
- The ±10% band around $76 therefore holds less probability.
- By energy state, P(in band) moves from 21/66/2% (low/base/high) to 18/33/18%.
- With Brent widening switched off, E8 returns to 37.8%.
- Across the requested range of total log sd (0.30 to 0.37), E8 is 23% to 28%.

**M2, M3, M4, M5 (+5 each).**
- A Student-t error with the same sd puts more mass near the centre. When a call's drift is smaller than about one residual sd, the probability that the outcome lands on the drift's side rises.
- The underlying moves are +3.1, +1.4, +2.1 and +1.8 points. The last three cross a rounding boundary.
- With Student-t switched off, all four return to within 0.2 point of v1.0.
- Neither the USD factor nor the China–AI correlation moves them. M2 loads CHINA, but switching that off leaves M2 at 69.3%.

**M6 (+5).**
- The v1.0 register publishes 55. The v1.0 model output was 57.6%, which rounds to 60, and v1.0 `outputs/calls.csv` itself shows 60; only the scorecard and register show 55.
- v1.1's own effect is +0.9 point (Student-t), to 58.5%, which rounds to 60.
- So most of this 5-point change reflects the v1.0 publication value, not a v1.1 model change.

**X5 (−5).**
- X5's centre already varies by AI state (bear $11,300, base $12,800, bull $13,800), and it loads CHINA (+$600 per sd).
- Correlating CHINA with the AI state (rho 0.30) widens copper's spread across AI states, so the band holds less probability.
- By AI state, P(in band) moves from 41/76/59% to 31/79/50%.
- With the China–AI correlation switched off, X5 is 64.8%. Student-t alone pushes the other way, by about +0.5 point. The USD loading has no visible effect (it is variance-preserving).

## Not listed

- **I6** (scenario call, inputs unchanged). Its simulated value went from 52.7% to 52.4% by Monte Carlo noise. The exact value is 52.75%, so it stays at 55 under the noise guard (`CHANGES.md`).
- **Everything else.** Every other call moves by less than 5 points after rounding. Expert calls are unchanged by construction.
