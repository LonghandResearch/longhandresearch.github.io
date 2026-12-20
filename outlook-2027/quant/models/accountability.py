"""Stage 7: the forecast accountability ledger and its yardsticks, built from the registers and never written back to them.

Reads the frozen original register (96 rows), the two draft additions, the append-only update log, the v1.1 model's
unrounded probabilities, Stage 1's label of every call, the category map and the resolution rules (inputs typed in
Stage 7), the catalyst calendar and Stage 1's band odds. Writes to outputs/stage7:

  forecast_ledger.csv             one row per forecast with every field PART 7 asks for (the outcome, evaluation date and Brier
                                  columns stay blank until outcomes exist), plus category, basis, benchmarks
  revision_history.csv            every update row, plus the four pre-publication changes, with days since the freeze
  resolution_calendar.csv         forecasts that a dated or monthly event, from the end of 2026 to the end of 2027, can settle or move
  definition_audit.csv            gaps in the event definition, source or grading date, with a suggested clarification
  category_expected_scorecard.csv what hits and what Brier score the stated odds should produce in each category, with
                                  80% ranges if the odds are right, for independent calls and for the extreme scenario D
  accountability_summary.csv      counts quoted in the draft chapter

Nothing here edits forecast_register_original.csv, the updates log or the outcomes file.

    python outlook-2027/quant/models/accountability.py
"""
import csv
import re

import numpy as np
import pandas as pd

import correlation_scenarios as cs
import calibration_bands as cb
import joint
import lib

OUT = lib.OUTPUTS / "stage7"
INPUTS = lib.RAW / "report_inputs"
FREEZE = pd.Timestamp("2026-12-12")
N_MIN = 10          # fewer scored forecasts than this cannot carry a category scorecard on their own
ROUNDING = 5.0      # the model's odds are published to the nearest 5 points, so a gap this small is rounding and not a view
# A framework target that grades the same event as a call. E8 and G-BRENT are the same Brent band, and X5 and G-CU the same
# copper band (update U074 says so). They are drawn together so that one real outcome is not counted as two independent ones.
DUPLICATE_TARGETS = {"G-BRENT": "E8", "G-CU": "X5"}


def load_register():
    orig = pd.read_csv(lib.AUDIT / "forecast_register_original.csv", dtype=str, keep_default_na=False)
    orig["record"] = "original"
    adds = pd.read_csv(lib.AUDIT / "forecast_register_additions.csv", dtype=str, keep_default_na=False)
    adds["record"] = "addition"
    return pd.concat([orig, adds], ignore_index=True)


def apply_updates(reg):
    ups = pd.read_csv(lib.AUDIT / "forecast_register_updates.csv", dtype=str, keep_default_na=False)
    cur = reg.set_index("forecast_id")[["probability_pct", "event_definition", "label", "expected_value_p50"]].copy()
    for u in ups.itertuples():
        field = u.field_changed.split(" (")[0]
        if field not in cur.columns:
            raise SystemExit(f"{u.update_id}: unknown field {u.field_changed}")
        cur.loc[u.forecast_id, field] = u.updated_value
    return cur, ups


def to_float(s):
    try:
        return float(str(s).replace(",", ""))
    except ValueError:
        return np.nan


def calendar_map():
    cal = pd.read_csv(lib.MODEL / "outputs" / "catalyst_calendar.csv")
    rows = []
    for r in cal.itertuples():
        for cid in re.findall(r"\b[A-Z]\d{1,2}\b", r.Calls):
            rows.append({"forecast_id": cid, "when": r.When, "event": r.Event, "source": r.Source})
        if r.Event.startswith("MSCI decision on Standalone"):
            # the calendar lists calls by ID, and G-MSCI is the framework row for this same decision
            rows.append({"forecast_id": "G-MSCI", "when": r.When, "event": r.Event, "source": r.Source})
    return pd.DataFrame(rows)


def history_on_current_bands(ledger):
    """Stage 1's history no-view probability, redone on the base the definition has now. It differs from the original-band
    figure only where an update moved the base, which is G-DXY (101 to 105)."""
    targets = pd.read_csv(cb.TARGETS).set_index("forecast_id")
    panel = lib.panel()
    out = {}
    for fid, r in targets.iterrows():
        if not isinstance(r.series, str):
            continue
        m = re.search(r"base ([\d,\.]+)", ledger.loc[ledger.forecast_id == fid, "event_definition_current"].iloc[0])
        base = float(m.group(1).rstrip(".").replace(",", ""))
        s = panel[r.series].dropna()
        s = s[s.index <= cb.LAST_COMPLETE]
        d = cb.changes(s, r.kind, "2016-12")
        shift = np.log(base / r.level_now) if r.kind == "level" else base - r.level_now
        out[fid] = 100 * cb.inside(d, r.kind, shift, r.band)
    return pd.Series(out)


def build_ledger():
    reg = load_register()
    cur, ups = apply_updates(reg)
    cats = pd.read_csv(INPUTS / "forecast_categories.csv").set_index("forecast_id")
    rules = pd.read_csv(INPUTS / "resolution_rules.csv", keep_default_na=False)
    basis = pd.read_csv(lib.OUTPUTS / "stage1" / "calls_basis.csv").set_index("id")
    calls = pd.read_csv(lib.MODEL / "v1_1" / "outputs" / "calls_v11.csv").set_index("id")
    odds = pd.read_csv(lib.OUTPUTS / "stage1" / "band_odds_original_bands.csv").set_index("forecast_id")
    cal = calendar_map()
    first_cal = cal.groupby("forecast_id").first()

    rows = []
    for r in reg.itertuples():
        fid = r.forecast_id
        rl = rules[rules.forecast_id == fid]
        u = ups[ups.forecast_id == fid]
        p0, p1 = to_float(r.probability_pct), to_float(cur.loc[fid, "probability_pct"])
        flags = list(rl.flag)
        if r.evaluation_date.startswith("first official print"):
            flags.append("evaluation_not_a_date")
        if u.field_changed.str.contains("stance").any():
            flags.append("stance_changed_after_freeze")
        flags = sorted(set(flags))
        pub = r.publication_date.split(" ")[0]
        row = {
            "forecast_id": fid, "category": cats.loc[fid, "category"], "record": r.record, "publication_date": pub,
            "publication_status": r.status, "horizon_end": r.horizon_end,
            "event_definition_original": r.event_definition, "event_definition_current": cur.loc[fid, "event_definition"],
            "resolution_source_register": r.data_source,
            "resolution_source_proposed": rl.resolution_source_proposed.iloc[0] if len(rl) and rl.resolution_source_proposed.iloc[0] else "",
            "evaluation_rule_register": r.evaluation_date,
            "settled_or_moved_earlier_by": f"{first_cal.loc[fid, 'when']}: {first_cal.loc[fid, 'event']}" if fid in first_cal.index else "",
            "p_original_pct": p0, "p_current_pct": p1,
            "p_model_v11_pct": round(100 * float(calls.loc[fid, "prob_v11_model"]), 1) if fid in calls.index else np.nan,
            "label_original": r.label, "label_current": cur.loc[fid, "label"],
            "basis_stage1": basis.loc[fid, "basis"] if fid in basis.index else "not a call",
            "central_original": r.expected_value_p50, "p10_original": r.p10, "p90_original": r.p90, "unit_note": r.unit_note,
            "central_current": cur.loc[fid, "expected_value_p50"],
            "revision_count": len(u), "revision_ids": " ".join(u.update_id), "last_revision_date": u.update_date.max() if len(u) else "",
            "benchmark_uninformative_pct": 50.0,
            "benchmark_history_no_view_pct": float(odds.loc[fid, "p_spot_10y"]) if fid in odds.index else np.nan,
            "expected_brier_original": p0 / 100 * (1 - p0 / 100) if p0 == p0 else np.nan,
            "expected_brier_current": p1 / 100 * (1 - p1 / 100) if p1 == p1 else np.nan,
            "definition_flags": " ".join(flags),
            "actual_outcome": "", "evaluation_date": "", "outcome_source": "", "brier_original": "", "brier_current": "",
        }
        rows.append(row)
    ledger = pd.DataFrame(rows)
    cur_hist = history_on_current_bands(ledger)
    ledger["benchmark_history_no_view_current_pct"] = ledger.forecast_id.map(cur_hist)
    return ledger, ups, cal


def revision_history(ups):
    pre = pd.read_csv(lib.AUDIT / "forecast_revision_log_prepublication.csv", dtype=str, keep_default_na=False)
    a = ups.assign(stage="after the freeze", days_after_freeze=(pd.to_datetime(ups.update_date) - FREEZE).dt.days)
    a = a[["update_id", "forecast_id", "update_date", "days_after_freeze", "field_changed", "original_value", "updated_value", "reason", "evidence_source", "author", "stage"]]
    p = pre.copy()
    p["stage"] = "before the freeze"
    return a, p


def definition_audit(ledger):
    rules = pd.read_csv(INPUTS / "resolution_rules.csv", keep_default_na=False).set_index("forecast_id")
    rows = []
    for r in ledger.itertuples():
        for flag in r.definition_flags.split():
            if flag == "evaluation_not_a_date":
                gap = "The evaluation date is a rule ('first official print after 2027-12-31'), not a date"
                fix = "Give the date by which the graded value is read, or the release that fixes it"
            elif flag == "stance_changed_after_freeze":
                gap = "The stance changed after the freeze, but the event definition still opens with the original stance, so the current stance is only in central_current"
                fix = "Open the definition with the current stance, or drop the stance word from it"
            else:
                gap, fix = rules.loc[r.forecast_id, "definition_gap"], rules.loc[r.forecast_id, "suggested_clarification"]
                if isinstance(gap, pd.Series):
                    gap, fix = gap[rules.loc[r.forecast_id, "flag"] == flag].iloc[0], fix[rules.loc[r.forecast_id, "flag"] == flag].iloc[0]
            rows.append({"forecast_id": r.forecast_id, "category": r.category, "flag": flag, "gap": gap, "suggested_clarification": fix,
                         "applied_to_the_register": "no, a change to a graded event needs an update row"})
    return pd.DataFrame(rows)


def simulate_categories(ledger):
    """Hits and Brier scores per category if the stated odds are right, over the model's own correlated draws.

    A call keeps the model's draw when the stated odds are within the rounding step of the model's own probability.
    Where they are further apart (X5 after update U074, E8 in the original record) and for every framework target and
    draft, the outcome is an independent draw at the stated probability of the record being scored. A target that grades
    the same event as a call is drawn together with that call, so one real outcome is not counted as two. A pair whose stated
    odds differ (X5 at 65% and G-CU at 50% in the original record) is drawn from one shared uniform at those odds, even where
    the call alone would have kept the model's draw."""
    inp = joint.load_inputs()
    B, C, err_b, err_c, _ = cs.scenario_inputs()
    runs = {"A": dict(pairs={}), "D": dict(pairs={}, error_pairs=err_c, tail_df=4, common=(cs.COMMON_LOADING, cs.COMMON_SIGNS),
                                           expert_link=(cs.AI_TECH_EXPERT, cs.EXPERT_LOADING))}
    led = ledger.set_index("forecast_id")
    sims = {}
    for name, kw in runs.items():
        ids, M, _, _ = joint.simulate(inp, **kw)
        sims[name] = ({c: i for i, c in enumerate(ids)}, M.astype(float))
    n = sims["A"][1].shape[0]
    order = {f: k for k, f in enumerate(sorted(led.index))}
    cache = {}

    def uni(f):
        if f not in cache:
            cache[f] = np.random.default_rng([lib.SEED, order[f]]).random(n)
        return cache[f]

    pr = {"original": {f: led.loc[f, "p_original_pct"] / 100 for f in led.index if led.loc[f, "record"] == "original" and led.loc[f, "p_original_pct"] == led.loc[f, "p_original_pct"]},
          "updated": {f: led.loc[f, "p_current_pct"] / 100 for f in led.index if led.loc[f, "p_current_pct"] == led.loc[f, "p_current_pct"]}}
    model_p = {f: led.loc[f, "p_model_v11_pct"] / 100 for f in led.index if led.loc[f, "p_model_v11_pct"] == led.loc[f, "p_model_v11_pct"]}
    partner = {**DUPLICATE_TARGETS, **{v: k for k, v in DUPLICATE_TARGETS.items()}}

    def use_model(g, rec, idx):
        return g in idx and g in pr[rec] and g in model_p and abs(pr[rec][g] - model_p[g]) <= ROUNDING / 100 + 1e-9

    def draw(f, rec, idx, M):
        if f in partner:
            a, b = (partner[f], f) if f in DUPLICATE_TARGETS else (f, partner[f])
            if a in pr[rec] and b in pr[rec] and abs(pr[rec][a] - pr[rec][b]) < 1e-9 and use_model(a, rec, idx):
                return M[:, idx[a]]
            return (uni(a) < pr[rec][f]).astype(float)
        if use_model(f, rec, idx):
            return M[:, idx[f]]
        return (uni(f) < pr[rec][f]).astype(float)

    result = []
    for cat in list(dict.fromkeys(ledger.category)) + ["All scored forecasts"]:
        members = [f for f in led.index if (cat == "All scored forecasts" or led.loc[f, "category"] == cat)]
        for rec in ("original", "updated"):
            members_rec = [f for f in members if rec == "updated" or led.loc[f, "record"] == "original"]
            ps = {f: pr[rec][f] for f in members_rec if f in pr[rec]}
            if not ps:
                continue
            lab = "label_current" if rec == "updated" else "label_original"
            row = {"category": cat, "record": rec, "n_forecasts": len(members_rec), "n_scored": len(ps),
                   "n_model_derived": sum(1 for f in ps if str(led.loc[f, lab]).startswith("model")),
                   "n_judgment": sum(1 for f in ps if str(led.loc[f, lab]).startswith("analyst")),
                   "mean_p_pct": 100 * np.mean(list(ps.values())), "expected_hits": sum(ps.values()),
                   "expected_brier_if_odds_right": np.mean([p * (1 - p) for p in ps.values()]),
                   "brier_of_fifty_percent": 0.25, "too_few_to_stand_alone": len(ps) < N_MIN}
            for name, (idx, M) in sims.items():
                out = np.column_stack([draw(f, rec, idx, M) for f in ps])
                p = np.array(list(ps.values()))
                hits = out.sum(axis=1)
                brier = ((p - out) ** 2).mean(axis=1)
                for q in (5, 10, 90, 95):
                    row[f"hits_p{q}_{name}"] = np.percentile(hits, q)
                    row[f"brier_p{q}_{name}"] = np.percentile(brier, q)
                d = (p - out) ** 2 - 0.25
                se = d.std(axis=1, ddof=1) / np.sqrt(len(p)) if len(p) > 1 else np.full(len(d), np.inf)
                ok = len(p) >= N_MIN
                row[f"share_years_ahead_of_coin_{name}"] = float(np.mean(d.mean(axis=1) + 1.2816 * se < 0)) if ok else 0.0
                row[f"share_years_behind_coin_{name}"] = float(np.mean(d.mean(axis=1) - 1.2816 * se > 0)) if ok else 0.0
            result.append(row)
    return pd.DataFrame(result)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ledger, ups, cal = build_ledger()
    hist_after, hist_before = revision_history(ups)
    audit = definition_audit(ledger)
    exp = simulate_categories(ledger)
    lib.write_csv(ledger, OUT / "forecast_ledger.csv", float_format="%.7g")
    lib.write_csv(hist_after, OUT / "revision_history.csv")
    lib.write_csv(hist_before, OUT / "revision_history_prepublication.csv")
    lib.write_csv(cal, OUT / "resolution_calendar.csv")
    lib.write_csv(audit, OUT / "definition_audit.csv")
    lib.write_csv(exp, OUT / "category_expected_scorecard.csv", float_format="%.5g")
    probs = ledger[ledger.p_current_pct.notna()]
    h = ledger[ledger.benchmark_history_no_view_pct.notna()]
    ph, ph1, p0, p1 = h.benchmark_history_no_view_pct / 100, h.benchmark_history_no_view_current_pct / 100, h.p_original_pct / 100, h.p_current_pct / 100
    # expected Brier of a stated probability if the history no-view probability were the true one
    cost = lambda p, q: float(np.mean(q * (1 - q) + (p - q) ** 2))
    only_eval = ledger.definition_flags == "evaluation_not_a_date"
    tmpl = ledger[["forecast_id", "category", "event_definition_original", "event_definition_current", "resolution_source_register", "resolution_source_proposed", "evaluation_rule_register", "p_original_pct", "p_current_pct"]].copy()
    for c in ("actual_outcome", "actual_outcome_updated", "evaluation_date", "source"):
        tmpl[c] = ""
    lib.write_csv(tmpl, OUT / "outcomes_template.csv", float_format="%.7g")
    s = pd.DataFrame([
        {"measure": "forecasts in the ledger", "value": len(ledger)},
        {"measure": "original rows, frozen on 12 Dec 2026", "value": int((ledger.record == "original").sum())},
        {"measure": "additions after the freeze, drafts", "value": int((ledger.record == "addition").sum())},
        {"measure": "forecasts with a probability", "value": len(probs)},
        {"measure": "forecasts with no probability (the six stances)", "value": int(ledger.p_current_pct.isna().sum())},
        {"measure": "forecasts revised after the freeze", "value": int((ledger.revision_count > 0).sum())},
        {"measure": "update rows after the freeze", "value": len(ups)},
        {"measure": "update rows on event definitions", "value": int((ups.field_changed == "event_definition").sum())},
        {"measure": "update rows on probabilities", "value": int((ups.field_changed == "probability_pct").sum())},
        {"measure": "update rows on labels", "value": int((ups.field_changed == "label").sum())},
        {"measure": "update rows on central estimates", "value": int(ups.field_changed.str.startswith("expected_value_p50").sum())},
        {"measure": "pre-publication changes logged before the freeze", "value": len(hist_before)},
        {"measure": "forecasts whose probability moved", "value": int(((ledger.p_original_pct != ledger.p_current_pct) & ledger.p_original_pct.notna() & ledger.p_current_pct.notna()).sum())},
        {"measure": "forecasts with a definition flag", "value": int((ledger.definition_flags != "").sum())},
        {"measure": "definition flags raised", "value": len(audit)},
        {"measure": "forecasts whose evaluation date is a rule and not a date", "value": int(ledger.definition_flags.str.contains("evaluation_not_a_date").sum())},
        {"measure": "forecasts with a history benchmark", "value": int(ledger.benchmark_history_no_view_pct.notna().sum())},
        {"measure": "forecasts whose only flag is the evaluation date", "value": int(only_eval.sum())},
        {"measure": "forecasts with a gap in the event, source, grading series or probability", "value": int(((ledger.definition_flags != "") & ~only_eval).sum())},
        {"measure": "forecasts with a dated or monthly event that can settle or move them", "value": int((ledger.settled_or_moved_earlier_by != "").sum())},
        {"measure": "of those, first such event in December 2027 or end-2027", "value": int(ledger.settled_or_moved_earlier_by.str.contains("Dec 2027|End-2027").sum())},
        {"measure": "targets with a history benchmark: mean stated probability, original record", "value": float(p0.mean() * 100)},
        {"measure": "the same, updated record", "value": float(p1.mean() * 100)},
        {"measure": "the same targets: mean history no-view probability, original bands", "value": float(ph.mean() * 100)},
        {"measure": "the same, on the current bands", "value": float(ph1.mean() * 100)},
        {"measure": "G-DXY history no-view probability, original band (base 101)", "value": float(ledger.loc[ledger.forecast_id == "G-DXY", "benchmark_history_no_view_pct"].iloc[0])},
        {"measure": "G-DXY history no-view probability, current band (base 105)", "value": float(ledger.loc[ledger.forecast_id == "G-DXY", "benchmark_history_no_view_current_pct"].iloc[0])},
        {"measure": "expected Brier of the original odds if history were right", "value": cost(p0, ph)},
        {"measure": "expected Brier of the updated odds if history were right (current bands)", "value": cost(p1, ph1)},
        {"measure": "Brier of the history odds themselves if history were right (original bands)", "value": float(np.mean(ph * (1 - ph)))},
        {"measure": "Brier of the history odds themselves if history were right (current bands)", "value": float(np.mean(ph1 * (1 - ph1)))},
        {"measure": "forecasts labelled model-derived, original record", "value": int(ledger[ledger.record == "original"].dropna(subset=["p_original_pct"]).label_original.str.startswith("model").sum())},
        {"measure": "forecasts labelled analyst judgment, original record", "value": int(ledger[ledger.record == "original"].dropna(subset=["p_original_pct"]).label_original.str.startswith("analyst").sum())},
        {"measure": "forecasts in the original record with a probability", "value": int(ledger[ledger.record == "original"].p_original_pct.notna().sum())},
        {"measure": "update rows on event definitions: forecasts touched", "value": int(ups[ups.field_changed == "event_definition"].forecast_id.nunique())},
        {"measure": "forecasts whose event definition differs from the original today", "value": int((ledger.event_definition_original != ledger.event_definition_current).sum())},
        {"measure": "forecasts with a central estimate", "value": int((ledger.central_original.astype(str).str.strip() != "").sum())},
        {"measure": "forecasts with a central estimate and an 80% range", "value": int((ledger.p10_original.astype(str).str.strip() != "").sum())},
        {"measure": "forecasts labelled model-derived, current record", "value": int(probs.label_current.str.startswith("model").sum())},
        {"measure": "forecasts labelled analyst judgment, current record", "value": int(probs.label_current.str.startswith("analyst").sum())},
        {"measure": "mean stated probability, current", "value": float(probs.p_current_pct.mean())},
        {"measure": "expected hits, current odds", "value": float(probs.p_current_pct.sum() / 100)},
    ])
    lib.write_csv(s, OUT / "accountability_summary.csv", float_format="%.5g")
    lib.manifest(OUT, __file__, [lib.AUDIT / "forecast_register_original.csv", lib.AUDIT / "forecast_register_additions.csv",
                                 lib.AUDIT / "forecast_register_updates.csv", lib.AUDIT / "forecast_revision_log_prepublication.csv",
                                 INPUTS / "forecast_categories.csv", INPUTS / "resolution_rules.csv", lib.OUTPUTS / "stage1" / "calls_basis.csv",
                                 lib.OUTPUTS / "stage1" / "band_odds_original_bands.csv", lib.MODEL / "outputs" / "catalyst_calendar.csv",
                                 lib.MODEL / "v1_1" / "outputs" / "calls_v11.csv"],
                 {"joint_py_sha256": lib.sha256(joint.__file__), "n_sims": joint.N})
    pd.set_option("display.width", 250)
    print(s.round(2).to_string(index=False))
    print(exp[exp.record == "updated"][["category", "n_scored", "n_judgment", "mean_p_pct", "expected_hits", "hits_p10_A", "hits_p90_A", "expected_brier_if_odds_right", "brier_p10_A", "brier_p90_A", "brier_p5_D", "brier_p95_D", "share_years_ahead_of_coin_A", "share_years_ahead_of_coin_D"]].round(3).to_string(index=False))
    print(audit.groupby("flag").size())


if __name__ == "__main__":
    main()
