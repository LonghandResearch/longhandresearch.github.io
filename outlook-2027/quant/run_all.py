"""Rebuild processed data, rerun every model and check the drafts. Downloads nothing.

    python outlook-2027/quant/run_all.py
"""
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
STEPS = ["build_processed", "backtest", "calibration_bands", "correlations", "correlation_scenarios", "sensitivity", "calls_basis",
         "credit", "register_updates_r2", "valuation", "breadth", "liquidity", "stage6_stocks", "stage6_distributions",
         "stage6_independence", "stage6_calls_pages", "stage6_sources", "stage6_reconcile", "stage6_gaps", "accountability", "check_drafts"]

for name in STEPS:
    script = HERE / "models" / f"{name}.py"
    if not script.exists():
        continue
    print(f"--- {name}", flush=True)
    subprocess.run([sys.executable, str(script)], check=True, stdout=subprocess.DEVNULL if name != "check_drafts" else None)
