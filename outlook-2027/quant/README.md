# Longhand Quant: reproducible research for Outlook 2027

Code, inputs and outputs are kept as files, so that every number in the second-revision drafts can be rerun.

## Rerun everything

From the repository root, with Python 3.12 and `numpy pandas scipy openpyxl xlrd` (`pymupdf` only for `extract_jpm_ranges.py` and `extract_stage4_docs.py`, which are not part of the rerun):

```
python outlook-2027/quant/run_all.py
```

`run_all.py` builds the processed files from `data/raw/`, runs every model and checks the draft chapters' figures
against the outputs. It does not download anything. `python outlook-2027/quant/models/fetch_data.py` downloads any
raw file that is missing and never overwrites one that exists. `fetch_breadth.py` (Stage 4) and `fetch_liquidity.py` (Stage 5)
do the same for their files. `fetch_latest.py` takes a newer snapshot of the market, funding and policy series into
`data/raw/latest/` and overwrites its own files (git keeps the earlier ones). Stages 1 to 3 never read that folder, so their
outputs stay at the book's data cut, and Stages 4 and 5 read it when it exists. Three published documents are read by script and not stored (FactSet Earnings Insight,
J.P. Morgan Asset Management's Guide to the Markets and MSCI factsheets): `extract_stage4_docs.py FOLDER` writes their
figures to `data/raw/report_inputs/` with the SHA-256 of each file. The downloaded PDFs are not in the repository. Put them in one folder under these names: `EarningsInsight_121826.pdf` and
`EarningsInsight_110626.pdf` (FactSet), `jpm_20261013.pdf` and `jpm_20261217.pdf` (J.P. Morgan) and the `msci-*.pdf` files.
Figures read by eye from chart tables are in `factset_sectors.csv` and `factset_chart_reads.csv`, and their `how_read` column
says so.

## Layout

| Folder | Contents |
|---|---|
| `models/` | Code only. Every script runs from the command line with seed 2027 |
| `data/raw/` | Source files as downloaded, listed with URL, dates and SHA-256 in `data/raw/sources.csv`. `report_inputs/` holds the levels and scenarios read from the Outlook's own chapters |
| `data/processed/` | Built by `models/build_processed.py` only |
| `outputs/stage1..7/` | Results as CSV, each folder with a `manifest.json` (script and input hashes, seed, git commit and run date) |

The full rerun takes about ten minutes. `calls_basis.py` labels the 71 calls as model-derived or judgment, and `register_updates_r2.py` only appends rows that are not yet in the update log.

Stage 6 (`stage6_*.py`) resolves the first edition's inconsistencies. `page_map.py` and `original_index.py` read the first edition PDF, which is not in the repository, so they are not part of the rerun: pass the path of `Outlook 2027.pdf` (the 104-page file holds Parts A to C) and they write `docs/second-revision/page-map-by-page.csv`, `outputs/stage6/page_map_checks.csv` and `data/raw/report_inputs/original_edition_index.csv`, with the file's SHA-256. The facts the other Stage 6 scripts read were typed in from pages opened on 20 December 2026: `report_inputs/stage6_facts.csv`, `stock_consensus_2026-12-20.csv`, `bi_rate_decisions_2026.csv`, `taiex_month_end_2026.csv`, `world_bank_cmo_oct2026.csv`, `framework_three_cases.csv`, `source_overrides.csv` and `data_gap_register.csv`. Each row names its source and date.

Stage 7 (`accountability.py`) builds the forecast ledger in `outputs/stage7/` from the registers and writes nothing back to them. `score_by_category.py` scores it against `audit/forecast_outcomes.csv` once outcomes exist, and `score_by_category.py --selftest` checks it on synthetic outcomes in a temp folder. The category map and the resolution rules are typed inputs: `report_inputs/forecast_categories.csv` and `resolution_rules.csv`.

The frozen forecast register is `../audit/forecast_register_original.csv`. No script writes to it.

## Files not in the repository

These files were used for the Stage 1 to 7 figures but are not committed here. Either their providers' terms restrict redistribution,
or (the saved web pages) their links fail the site's link check. All paths are under `data/raw/`.

- Yahoo Finance: `yahoo_RSP_monthly.json`, `yahoo_SPY_monthly.json`, `yahoo_sp500_close_5y.jsonl.gz`, `latest/yahoo_GSPC_1y.json`, `latest/yahoo_JKSE_1y.json`, `latest/yahoo_DX_Y_NYB_1y.json`, and `outputs/stage4/breadth_daily.csv` (the project's own daily breadth counts, removed because it also carried two Yahoo index level columns, `sp500` and `sp500_equal_weight`)
- State Street: `ssga_spy_holdings.xlsx`
- ICE BofA spreads from FRED: `fred_BAMLC0A0CM.csv`, `fred_BAMLC0A4CBBB.csv`, `fred_BAMLH0A0HYM2.csv`, `fred_BAMLH0A3HYC.csv`
- WSTS: `wsts_historical_billings.xlsx`
- MSCI: `report_inputs/msci_concentration.csv`
- StockAnalysis (S&P Global consensus): `report_inputs/stock_consensus_2026-12-20.csv`
- Saved web pages: `wikipedia_sp500.html`, `fomc_statement_2026-12-09.html`, `fomc_implementation_2026-12-09.html`, `treasury_refunding_2026-11-04.html`, `treasury_borrowing_2026-11-02.html`, `latest/bi_jisdor.html`, `latest/bi_rate_release_2026-12-16.html`, `latest/nyfed_treasury_operations.html`

`sources.csv` still lists the downloaded ones with their URL and SHA-256. The scripts that read them (`breadth.py`, `credit.py` and
others) cannot recompute their outputs until the files are put back; `breadth.py` keeps the committed `outputs/stage4/` and says so.
The committed `outputs/` and `check_drafts.py` do not need them.
Running `breadth.py` writes `outputs/stage4/breadth_daily.csv` again. Do not commit it.

## Not obtained

Company-level analyst revision counts for the S&P 500 (Nasdaq's analyst pages refused further requests after repeated ones and
the script does not work around that), FRED series after 20 December (FRED answered our earlier requests and then refused further ones that day, so `fetch_latest.py`
was stopped and the series keep the dates shown in the Stage 5 chapter; run `fetch_latest.py --missing` when the refusal lifts), the New York Fed's reserve demand elasticity (the page is an interactive chart with no
file), cross-currency basis swap spreads, and the Treasury's own table of maturing debt by month.

## Licences

Raw files keep their providers' terms. FRED's ICE BofA spread series, WSTS billings and MSCI factsheet figures
restrict redistribution, so those files are not in the repository (see above).
