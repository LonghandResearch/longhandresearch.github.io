# Outlook 2027 predictions model (12 Dec 2026)

Joint scenario Monte Carlo behind the 71 calls in the Claude Doc "Outlook 2027 predictions chapter".

- `inputs.json`: drivers (AI 25/55/20, energy 20/50/30 on the framework's Brent $62/$76/$100, rates on the framework's Fed 4.25/4.75/5.25%, linked to energy and AI), independent factors (China, El Nino, MSCI Standalone 55%), and every call's centre, spread, driver loadings and threshold.
- `model.py`: run `python3 -I model.py inputs.json outputs` (200,000 draws, fixed seed).
- `scorecard_rows.py`: call wording, driver and grading source for the scorecard table.
- `outputs/calls.csv`: model and published probability per call. `outputs/conditional.csv`: probability by AI and energy state. `outputs/summary.json`: effective independent bets (about 51.4; AI cluster of 10 about 4.0), expected hits (about 39.9, 80% range 34 to 46), expected Brier if calibrated (0.212). `outputs/scorecard.csv`: the section 8 table.
- `prices_2026-12-11.csv`, `valuations_2026-12-11.csv`: Pluang closes and P/E, P/B used for the market calls.

Expert-judgment calls (no measurable driver) are published as set in `expert_calls`. Global-framework calls (E8 Brent, X5 copper) are kept at the framework's 50%; the model's own odds (40% and 65%) are shown as notes in the chapter.


## Update 12 Dec 2026 (primary-data rework)
- model.py now writes outputs/estimates.csv: p10, p50, p90 and mean of every modelled metric, with source_status and sources.
- inputs.json: every continuous call carries source_status (primary, mixed, model, news-only). Analyst sums and broker views are no longer inputs.
- X8 redefined: Kemendag CPO reference price, 2027 average >= US$950/t (base 990, El Nino +60, energy +35, sd 85); 65%.
- outputs/call_reasoning.md: estimate, reasoning and what would prove each call wrong (same as the doc's section 8 table).

## Update, 12 Dec 2026 (round 6)
- I9 is now a continuous call on the end-2027 BI-Rate: p50 6.14% (80% range 5.69 to 6.71), P(>=6.125) = 50% (was 45%). By Fed state: 15% / 45% / 95%.
- macro_estimates.IDR: our own 2027 rupiah average, p50 Rp18,488 (80% range 17,916 to 19,090). Not graded.
- sensitivity.py reruns the model with one scenario weight shifted at a time; outputs/sensitivity.csv. No call moves 10 points or more; expected hits move at most 0.46.
- valuations_us_2026-12-11.csv: Pluang EV/EBITDA, P/E, P/B, ROE for the US names in M6 to M10. Favoured M6 median about 21x EV/EBITDA vs about 8x for the lag group.
- outputs/catalyst_calendar.csv: 14 dated 2027 events that settle or move the calls.
- Scorecard moved to an appendix in the doc; summary now 40.1 expected hits, N_eff 51.3.
