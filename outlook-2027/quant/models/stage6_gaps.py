"""Stage 6, item 5: the data gaps of page 37 of the first edition, what was filled and what was not.

The register `data/raw/report_inputs/data_gap_register.csv` is written by hand from what was searched or read on 20
December 2026, with the evidence level of each row (page opened, search summary only, or file in the repository).
This script checks the register, counts it, and builds the one derived table the register points to: month-end
closes of the TAIEX (Taiwan Stock Exchange) and of the dollar index (Yahoo Finance daily series stored by Stage 5).

    python outlook-2027/quant/models/stage6_gaps.py
"""
import datetime
import json

import pandas as pd

import lib

OUT = lib.OUTPUTS / "stage6"
INPUTS = lib.RAW / "report_inputs"
STATUS = ["closed", "closed by Stage 4", "partly", "found in press", "not found", "not attempted"]


def dxy_month_ends():
    d = json.loads((lib.RAW / "latest" / "yahoo_DX_Y_NYB_1y.json").read_text(encoding="utf-8"))["chart"]["result"][0]
    rows = []
    for t, c in zip(d["timestamp"], d["indicators"]["quote"][0]["close"]):
        if c is not None:
            day = (datetime.datetime.fromtimestamp(t, datetime.timezone.utc) + datetime.timedelta(hours=5)).date()
            rows.append((day, c))
    s = pd.Series({a: b for a, b in rows})
    s.index = pd.to_datetime(s.index)
    m = s.groupby(s.index.to_period("M")).last()
    return m


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    reg = pd.read_csv(INPUTS / "data_gap_register.csv")
    assert set(reg.status) <= set(STATUS), set(reg.status) - set(STATUS)
    counts = reg.groupby("status").size().reindex(STATUS).fillna(0).astype(int).rename("rows").reset_index()
    counts["share_pct"] = 100 * counts.rows / len(reg)
    counts = pd.concat([counts, pd.DataFrame([{"status": "all gap items", "rows": len(reg), "share_pct": 100.0}])], ignore_index=True)
    ev = reg.evidence_level.fillna("none").value_counts().rename_axis("evidence_level").reset_index(name="rows")
    lib.write_csv(counts, OUT / "data_gap_status.csv", float_format="%.5g")
    lib.write_csv(ev, OUT / "data_gap_evidence.csv")
    taiex = pd.read_csv(INPUTS / "taiex_month_end_2026.csv")
    taiex["month"] = pd.PeriodIndex(taiex.month, freq="M")
    taiex = taiex.set_index("month")
    dxy = dxy_month_ends()
    months = pd.period_range("2025-12", "2026-11", freq="M")
    out = pd.DataFrame({"taiex_close": taiex.taiex_close.reindex(months), "dxy_close": dxy.reindex(months)})
    out["taiex_change_pct"] = 100 * out.taiex_close.pct_change()
    out["dxy_change_pct"] = 100 * out.dxy_close.pct_change()
    out.index = out.index.astype(str)
    out = out.rename_axis("month").reset_index()
    summary = pd.DataFrame([
        {"item": "TAIEX, change from the end of 2025 to the 11 Dec 2026 close of 36814.39, %", "value": 100 * (36814.39 / float(taiex.loc["2025-12", "taiex_close"]) - 1)},
        {"item": "TAIEX, 2026 high among the month-ends", "value": float(taiex.taiex_close.max())},
        {"item": "TAIEX, 11 Dec close below the September month-end, %", "value": 100 * (36814.39 / float(taiex.loc["2026-09", "taiex_close"]) - 1)},
        {"item": "DXY, change from the end of 2025 to the end of November, %", "value": 100 * (float(out.dxy_close.iloc[-1]) / float(out.dxy_close.iloc[0]) - 1)},
    ])
    lib.write_csv(out, OUT / "month_end_indices_2026.csv", float_format="%.7g")
    lib.write_csv(summary, OUT / "month_end_summary.csv", float_format="%.7g")
    lib.manifest(OUT, __file__, [INPUTS / "data_gap_register.csv", INPUTS / "taiex_month_end_2026.csv", lib.RAW / "latest" / "yahoo_DX_Y_NYB_1y.json"])
    print(counts.to_string(index=False))
    print(ev.to_string(index=False))
    print(out.round(2).to_string(index=False))
    print(summary.round(2).to_string(index=False))


if __name__ == "__main__":
    main()
