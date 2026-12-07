# RPT-030 next session prompt

Paste this into a new Claude Code session opened in the site repo.

---

Continue RPT-030, the Longhand Outlook 2027 report, on branch `claude/outlook-2027`. Load the longhand-publish skill. Read `audits/RPT-030-outlook-2027-prep.md` first, then the memory notes outlook-2027-plan and admit-mistakes-plainly.

Already done on the branch:
- `scripts/outlook-2027-scorecard.mjs`: grades every weekly call since 25 September. Week by week 4 of 9 directional calls were right. The cautious stance held over the whole run (IHSG −13.32%). The 9 October positive call was followed by a 14.91% fall. Admit these plainly, with no section promising fixes.
- `scripts/outlook-2027-freeze-data.py` and `outlook-2027/data/series-2026-12-07.json`: 117 series from FRED, Shiller, NY Fed, Damodaran, World Bank, EIA STEO, Census, Kenneth French, the IMF October 2026 WEO (from the official SDMX API at api.imf.org, because imf.org blocks command-line requests) and BI SEKI. The raw files were in the old session scratchpad. If they are gone, download them again from the URLs in the prep notes, then rerun the script.
- `outlook-2027/data/facts-2026-12-07.json`: 56 single figures read by hand from IEA Energy and AI, the WSTS Autumn 2026 forecast (1 December 2026), IFR World Robotics 2026, the FBI IC3 2025 report and Kemenkeu SP-172 on the APBN 2027. Use the WSTS Autumn figures, not the older Q2 calculation.
- Python venv with pandas, statsmodels, arch, scipy and scikit-learn at `C:\Users\user\.venvs\longhand-outlook`.

Do next, in this order:
1. Check whether the owner has put IDX history files (monthly statistics or Fact Books) under `C:\Users\user\OneDrive\Documents\Equity Research\` or Downloads. Never download IDX files by CLI.
2. Collect what is still missing, from primary sources, and add it to the freeze script or the facts file:
   - Done on 7 and 8 December (see prep notes 2.3): APBN 2027 macro assumptions, BPS GDP, SIA monthly sales, INSG nickel, ICSG copper (Internet Archive copy), WGC gold, OJK IASC, BSSN anomalies. 119 facts verified.
   - Still missing: the BSSN Lanskap report itself, a 2026 IASC reported loss total (OJK stopped printing it), JISDOR daily if the SEKI monthly series is not enough
3. Done on 8 December (prep notes section 4): CAPE regression, S&P 500 bootstrap, recession probit, GARCH ranges, Wall Street to Jakarta VAR and the EIA oil forecast test, each tested out of sample. Still open: the World Bank commodity forecast test (4.7). The original list was:
   - bootstrap of S&P return distributions conditioned on CAPE and the 10-year yield
   - CAPE regression on forward returns
   - recession probit check against the NY Fed series
   - VAR for the transmission from US yields, Nasdaq and the dollar to IHSG and the rupiah
   - GARCH ranges
   - futures and institutional forecasts against a random walk for commodities

   Test each one out of sample against a naive benchmark and report it honestly, including where a model is no better than the benchmark.
4. Grade the theme reports and the ADRO, INET, NVDA and TSMC initiations for the scorecard.
5. After the 9 December FOMC, add its decision and the December SEP.

Scope (agreed with the owner on 7 December 2026):
- Global research in the manner of The Economist and J.P. Morgan.
- Markets: US (S&P 500, Nasdaq Composite, Nasdaq 100, Dow) and Indonesia (IHSG, LQ45, IDX30 and others), with Asia as context.
- AI and technology as the biggest section, analysed as a market, never stock by stock. It covers size, demand, compute, power, geopolitics, capital markets in aggregate, and Asia and Indonesia, plus frontier markets: AI agents, humanoid and industrial robots, and cyber crime and cybersecurity.
- All 11 IDX-IC and all 11 GICS sectors, as themes with no stock lists.
- World commodities (oil, coal, nickel, gold, copper) without listed companies.
- Forecasts as probability ranges per scenario, scored later with Brier.
- Media kept to a minimum.
- A strong argument in every section: thesis, primary evidence, an ACH table, base rates, the counter-argument, then checkable triggers.

Extras to include:
- Longhand concentration index
- Wall Street to Jakarta transmission model
- registered prediction log
- consensus against Longhand table
- pre-mortem
- interactive scenario tool
- methodology appendix
- downloadable data

Follow the house copy rules. Don't invent thresholds. Trace every figure to its source. Talk to the owner in casual Indonesian. Don't push, open a PR or merge without the owner's say-so.
