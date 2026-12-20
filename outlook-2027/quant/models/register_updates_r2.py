"""Append the second-revision changes (fix F4) to the update log. Original register: read only.

F4: decision P1 had widened the framework grading bands so that the stated odds would fit. The 14 December fix
list prefers the opposite: keep the original bands and lower the odds. For each framework price target this
  - restores the original event definition where P1 had widened it, and
  - lowers the probability to the historical odds of the original band (nearest 5), where that is below the
    stated figure. Odds are never raised: there is no evidence of forecasting skill that would justify it.
Rows are appended with new update ids. Running the script again adds nothing.

Run from the repository root:
    python outlook-2027/quant/models/register_updates_r2.py
"""
import csv

import lib

UPDATE_DATE = "2026-12-14"
REVIEW_DATE = "2026-12-19"
COPPER_DATE = "2026-12-20"
AUTHOR = "Longhand second revision (F4)"
EVIDENCE = "quant/outputs/stage1/band_odds_original_bands.csv"


def read(path):
    with open(path, encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def main():
    log_path = lib.AUDIT / "forecast_register_updates.csv"
    original = {r["forecast_id"]: r for r in read(lib.AUDIT / "forecast_register_original.csv")}
    log = read(log_path)
    if any(r["author"] == AUTHOR for r in log):
        print("F4 rows already in the log; nothing added")
        return
    current = {k: dict(v) for k, v in original.items()}
    for u in log:
        if u["field_changed"] in current[u["forecast_id"]]:
            current[u["forecast_id"]][u["field_changed"]] = u["updated_value"]
    number = max(int(r["update_id"][1:]) for r in log)
    new = []
    for t in read(lib.OUTPUTS / "stage1" / "band_odds_original_bands.csv"):
        fid = t["forecast_id"]
        stated = int(float(t["stated_pct"]))
        odds = float(t["p_centred_10y"])
        lowered = min(stated, int(t["proposed_pct"]))
        why = (f"original band: 12-month moves of the last ten years put the odds of landing inside it at {odds:.0f}% "
               f"even if the base is the median outcome ({float(t['p_spot_10y']):.0f}% measured from today's level)")

        def add(field, old, value, reason):
            nonlocal number
            number += 1
            new.append({"update_id": f"U{number:03d}", "forecast_id": fid, "update_date": UPDATE_DATE,
                        "field_changed": field, "original_value": old, "updated_value": value, "reason": reason,
                        "evidence_source": EVIDENCE, "author": AUTHOR})

        if current[fid]["event_definition"] != original[fid]["event_definition"]:
            add("event_definition", current[fid]["event_definition"], original[fid]["event_definition"],
                "F4: band reverts to the original; widening it to fit the stated odds is withdrawn")
        if lowered < stated:
            add("probability_pct", current[fid]["probability_pct"], str(lowered), f"F4: {why}")
            add("label", current[fid]["label"], "model-derived (historical dispersion)",
                "F2: the updated probability is computed from the series' own history, not set by judgment")
    with open(log_path, "a", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(log[0]), lineterminator="\n")
        w.writerows(new)
    print(f"appended {len(new)} rows: {new[0]['update_id']} to {new[-1]['update_id']}")


def dollar_update():
    """F6: the dollar base rebuilt from rate gaps and the Fed balance sheet replaces 101 in the updated record."""
    author = "Longhand second revision (F6)"
    log_path = lib.AUDIT / "forecast_register_updates.csv"
    log = read(log_path)
    if any(r["author"] == author for r in log):
        print("F6 rows already in the log; nothing added")
        return
    path = read(lib.OUTPUTS / "stage2" / "dollar_path.csv")[0]
    base = round(float(path["rate_and_liquidity_central"]))
    # the odds of a ±3% band do not depend on where it is centred: the F4 figure (ten-year window) stands
    original = {r["forecast_id"]: r for r in read(lib.AUDIT / "forecast_register_original.csv")}
    current = dict(original["G-DXY"])
    for u in log:
        if u["forecast_id"] == "G-DXY":
            key = "expected_value_p50" if u["field_changed"].startswith("expected_value_p50") else u["field_changed"]
            current[key] = u["updated_value"]
    number = max(int(r["update_id"][1:]) for r in log)
    why = (f"F6: the rate gap narrows by only {abs(float(path['rate_gap_change_pts'])):.2f} points on the framework's own "
           "yields, and rates with the Fed balance sheet explain little of the dollar, so the base is rebuilt near spot")
    new = []
    for field, old, value in [
            ("expected_value_p50", current["expected_value_p50"] or "101.0", f"{base:.1f}"),
            ("event_definition", current["event_definition"], f"31 Dec 2027 close within ±3% of base {base:.1f}"),
            ("label", current["label"], "model-derived (rates and liquidity)")]:
        number += 1
        new.append({"update_id": f"U{number:03d}", "forecast_id": "G-DXY", "update_date": UPDATE_DATE,
                    "field_changed": field, "original_value": old, "updated_value": value, "reason": why,
                    "evidence_source": "quant/outputs/stage2/dollar_path.csv", "author": author})
    with open(log_path, "a", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(log[0]), lineterminator="\n")
        w.writerows(new)
    print(f"appended {len(new)} rows: {new[0]['update_id']} to {new[-1]['update_id']}")


def review_fixes():
    """Corrections after the independent review: odds measured on closing levels, and the label of the dollar row."""
    author = "Longhand second revision (review fixes)"
    log_path = lib.AUDIT / "forecast_register_updates.csv"
    log = read(log_path)
    if any(r["author"] == author for r in log):
        print("review-fix rows already in the log; nothing added")
        return
    original = {r["forecast_id"]: r for r in read(lib.AUDIT / "forecast_register_original.csv")}
    current = {k: dict(v) for k, v in original.items()}
    for u in log:
        key = "expected_value_p50" if u["field_changed"].startswith("expected_value_p50") else u["field_changed"]
        if key in current[u["forecast_id"]]:
            current[u["forecast_id"]][key] = u["updated_value"]
    number = max(int(r["update_id"][1:]) for r in log)
    new = []

    def add(fid, field, old, value, reason, evidence):
        nonlocal number
        number += 1
        new.append({"update_id": f"U{number:03d}", "forecast_id": fid, "update_date": REVIEW_DATE, "field_changed": field,
                    "original_value": old, "updated_value": value, "reason": reason, "evidence_source": evidence,
                    "author": author})

    for t in read(lib.OUTPUTS / "stage1" / "band_odds_original_bands.csv"):
        fid = t["forecast_id"]
        want = min(int(float(t["stated_pct"])), int(t["proposed_pct"]))
        have = int(float(current[fid]["probability_pct"]))
        if have != want:
            add(fid, "probability_pct", str(have), str(want),
                f"Review: the target is graded on a closing level, so the odds use month-end closes ({float(t['p_centred_10y']):.1f}% "
                "inside the original band over ten years, base taken as the median outcome)", EVIDENCE)
    wanted = "model-derived (rates and liquidity for the base, historical dispersion for the odds)"
    if current["G-DXY"]["label"] != wanted:
        add("G-DXY", "label", current["G-DXY"]["label"], wanted,
            "Review: the base comes from the rate-gap and balance-sheet fit, the 45% from ten years of dollar moves",
            "quant/outputs/stage2/dollar_path.csv")
    with open(log_path, "a", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(log[0]), lineterminator="\n")
        w.writerows(new)
    print(f"appended {len(new)} rows" + (f": {new[0]['update_id']} to {new[-1]['update_id']}" if new else ""))


def copper_reconciliation():
    """One event, one probability: X5 (v1.1) and G-CU (framework) both grade a close within 10% of $12,800. G-CU's odds
    come from ten years of copper's own 12-month moves. X5's rest on a spread narrower than that history, so X5 is
    set to G-CU's current figure."""
    author = "Longhand second revision (copper reconciliation)"
    log_path = lib.AUDIT / "forecast_register_updates.csv"
    log = read(log_path)
    if any(r["author"] == author for r in log):
        print("copper reconciliation already in the log; nothing added")
        return
    original = {r["forecast_id"]: r for r in read(lib.AUDIT / "forecast_register_original.csv")}
    current = {k: original[k]["probability_pct"] for k in ("X5", "G-CU")}
    for u in log:
        if u["forecast_id"] in current and u["field_changed"] == "probability_pct":
            current[u["forecast_id"]] = u["updated_value"]
    target = current["G-CU"]
    if current["X5"] == target:
        print("X5 already equals G-CU; nothing added")
        return
    spread = read(lib.OUTPUTS / "stage1" / "model_spread_vs_history.csv")
    cu = next(r for r in spread if r["call"] == "X5")
    row = {"update_id": f"U{max(int(r['update_id'][1:]) for r in log) + 1:03d}", "forecast_id": "X5", "update_date": COPPER_DATE,
           "field_changed": "probability_pct", "original_value": current["X5"], "updated_value": target,
           "reason": (f"X5 and G-CU grade the same event, a close within 10% of $12,800. G-CU's {target}% comes from ten years of copper's "
                      f"12-month moves. X5's spread is {float(cu['model_log_sd_80pct_range']):.2f} in log terms against "
                      f"{float(cu['history_log_sd_12m_last10y']):.2f} in that history, so its odds are too high"),
           "evidence_source": "quant/outputs/stage1/model_spread_vs_history.csv", "author": author}
    with open(log_path, "a", encoding="utf-8", newline="") as fh:
        csv.DictWriter(fh, fieldnames=list(log[0]), lineterminator="\n").writerow(row)
    print(f"appended {row['update_id']}: X5 {row['original_value']} to {row['updated_value']}")


def copper_label():
    """X5 now carries the history-based 35%, so its label changes from model output to model-derived (historical dispersion)."""
    author = "Longhand second revision (copper label)"
    log_path = lib.AUDIT / "forecast_register_updates.csv"
    log = read(log_path)
    if any(r["author"] == author for r in log):
        print("copper label already in the log; nothing added")
        return
    old = next(r["label"] for r in read(lib.AUDIT / "forecast_register_original.csv") if r["forecast_id"] == "X5")
    row = {"update_id": f"U{max(int(r['update_id'][1:]) for r in log) + 1:03d}", "forecast_id": "X5", "update_date": COPPER_DATE,
           "field_changed": "label", "original_value": old, "updated_value": "model-derived (historical dispersion)",
           "reason": "The odds now come from ten years of copper's 12-month moves, as for the framework target (row U074)",
           "evidence_source": "quant/outputs/stage1/model_spread_vs_history.csv", "author": author}
    with open(log_path, "a", encoding="utf-8", newline="") as fh:
        csv.DictWriter(fh, fieldnames=list(log[0]), lineterminator="\n").writerow(row)
    print(f"appended {row['update_id']}: X5 label")


STAGE6_DATE = "2026-12-20"
STAGE6 = [
    ("R2-S6-PARTC", STAGE6_DATE,
     "Drop Part C (the five fact checks) from the published edition and keep it in the repository as a record",
     "Appendix C leaves the book at Stage 8. The Fed decision and the EIA December figures it carries were matched to primary files, and the IHSG closes to a second source. The record is docs/second-revision/records/part-c-fact-checks-2026-12-11.md. No call or probability changes",
     "none", "Fix F10 of the owner's fix list of 14 Dec 2026, applied by Longhand second revision (Stage 6). Not yet applied to the book"),
    ("R2-S6-SRC", STAGE6_DATE,
     "Reclassify the source of the input register rows A1, A2 and W4 as secondary (read through YieldTheory, StockTitan and CFO Dive) and M1 to M10 as vendor data (Pluang)",
     "Labels only. No probability, estimate or call changes. The first edition's status for these rows was Primary",
     "none", "Part 6 item 8 of the second-revision assignment, applied by Longhand second revision (Stage 6). Not yet applied to the book"),
    ("R2-S7-LEDGER", STAGE6_DATE,
     "Keep the accountability ledger as a generated file outside the frozen register and the update log, with the seven categories fixed by a typed map",
     "outputs/stage7/forecast_ledger.csv is rebuilt from the registers and never written back. Metals, gold, palm oil, lithium and rare earths sit under Macro because the seven categories have no commodity group",
     "none", "Part 7 of the second-revision assignment, applied by Longhand second revision (Stage 7)"),
    ("R2-S7-NOCHANGE", STAGE6_DATE,
     "Stage 7 changes no call, probability, event definition, stance or target",
     "Gaps in event definitions, sources and evaluation dates are listed with suggested clarifications in outputs/stage7/definition_audit.csv and not applied, because a change to a graded event needs an update row decided by the owner",
     "none", "Longhand second revision (Stage 7)"),
    ("R2-S6-NOCHANGE", STAGE6_DATE,
     "Stage 6 changes no call, probability, estimate, stance or target",
     "The frozen original and the updates log are unchanged by Stage 6. The DXY and rates distributions, the independence assumptions and the Tokyo Electron figures are documented, not re-set",
     "none", "Longhand second revision (Stage 6)"),
]


def stage6_decisions():
    """Stage 6 appends decisions only. It adds no register row."""
    path = lib.AUDIT / "decision_log.csv"
    log = read(path)
    have = {r["decision_id"] for r in log}
    new = [dict(zip(["decision_id", "date", "decision", "effect", "register_rows", "decided_by"], row)) for row in STAGE6 if row[0] not in have]
    if not new:
        print("Stage 6 decisions already in the log; nothing added")
        return
    with open(path, "a", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(log[0]), lineterminator="\n")
        for row in new:
            w.writerow(row)
    print("appended decisions:", ", ".join(r["decision_id"] for r in new))


if __name__ == "__main__":
    main()
    if (lib.OUTPUTS / "stage2" / "dollar_path.csv").exists():
        dollar_update()
    review_fixes()
    copper_reconciliation()
    copper_label()
    stage6_decisions()
