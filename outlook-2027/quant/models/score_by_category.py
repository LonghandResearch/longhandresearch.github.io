"""Stage 7: score the forecast ledger by category once outcomes exist, against the yardsticks fixed before they do.

Reads outputs/stage7/forecast_ledger.csv and the outcomes file (default outlook-2027/audit/forecast_outcomes.csv, columns
forecast_id, evaluation_date, actual_outcome, actual_outcome_updated, source, outcome 1 or 0, yes or no). It scores the
original record on its own probabilities and the updated record on the updated ones, writing nothing back to either.

For every category, and for all forecasts, and for model-derived against judgment:
  hits against expected hits and the 80% range if the odds are right
  Brier score and log loss
  Brier skill against two baselines: 50% on everything, and, where the ledger has one, the history no-view probability
  the bootstrap 80% interval of the Brier difference from 50% (1,000 resamples, seed 2027)
  a verdict: 'ahead of a coin' only if the whole interval is below zero and at least 10 forecasts are scored,
  'behind a coin' if it is all above zero, otherwise 'no verdict'. This rule is fixed here, before any outcome.
A calibration table pools all scored forecasts in five bins. Stances carry no probability and get a hit rate only, for both records.

A group gets a verdict and a range test only when every forecast in it has its outcome, because the rule and the ranges are for the full set.
The original record leaves out the two drafts. A forecast whose event or stance changed after the freeze is scored on the updated record
only if actual_outcome_updated is filled. A repeated ID or an answer the scorer cannot read stops the run.

    python outlook-2027/quant/models/score_by_category.py              scores the real outcomes file
    python outlook-2027/quant/models/score_by_category.py --selftest   checks the code on synthetic outcomes in a temp folder
"""
import sys
import tempfile
import pathlib

import numpy as np
import pandas as pd

import lib

LEDGER = lib.OUTPUTS / "stage7" / "forecast_ledger.csv"
EXPECTED = lib.OUTPUTS / "stage7" / "category_expected_scorecard.csv"
OUTCOMES = lib.AUDIT / "forecast_outcomes.csv"
N_MIN = 10
BINS = [0, 20, 40, 60, 80, 100.01]


def outcome(v):
    v = str(v).strip().lower()
    return 1.0 if v in ("1", "1.0", "yes", "true", "hit", "right") else 0.0 if v in ("0", "0.0", "no", "false", "miss", "wrong") else np.nan


def check_outcomes(outcomes):
    """Stop on a file that would be scored wrongly without saying so: a repeated ID, or a filled cell that is not a recognised answer."""
    dup = outcomes.forecast_id[outcomes.forecast_id.duplicated()].tolist()
    if dup:
        raise SystemExit(f"forecast_id repeated in the outcomes file: {sorted(set(dup))}")
    for col in ("actual_outcome", "actual_outcome_updated"):
        if col in outcomes.columns:
            filled = outcomes[outcomes[col].astype(str).str.strip() != ""]
            bad = filled[filled[col].map(outcome).isna()]
            if len(bad):
                raise SystemExit(f"{col} holds an answer the scorer does not read (use 1 or 0, yes or no): {bad[['forecast_id', col]].values.tolist()}")


def long_table(ledger, outcomes):
    """One row per forecast and record, with y empty where there is no outcome yet. The original record leaves out the two
    drafts, which have no frozen original. A forecast whose event or stance changed after the freeze is scored on the updated
    record only if actual_outcome_updated is filled, and never falls back to the original outcome."""
    check_outcomes(outcomes)
    o = outcomes.set_index("forecast_id") if len(outcomes) else outcomes.assign(forecast_id=[]).set_index("forecast_id")
    rows, warned = [], []
    for r in ledger.itertuples():
        have = r.forecast_id in o.index
        orig = outcome(o.loc[r.forecast_id, "actual_outcome"]) if have else np.nan
        upd = outcome(o.loc[r.forecast_id, "actual_outcome_updated"]) if have and "actual_outcome_updated" in o.columns else np.nan
        changed = r.event_definition_original != r.event_definition_current or "stance_changed_after_freeze" in str(r.definition_flags)
        if np.isnan(upd):
            if changed and not np.isnan(orig):
                warned.append(r.forecast_id)
            else:
                upd = orig
        for rec, p, y, lab in (("original", r.p_original_pct, orig, r.label_original), ("updated", r.p_current_pct, upd, r.label_current)):
            if rec == "original" and r.record != "original":
                continue
            rows.append({"forecast_id": r.forecast_id, "category": r.category, "record": rec, "p": p / 100 if p == p else np.nan, "y": y,
                         "basis": "model-derived" if str(lab).startswith("model") else "judgment",
                         "history_p": (r.benchmark_history_no_view_pct if rec == "original" else r.benchmark_history_no_view_current_pct) / 100})
    if warned:
        print(f"WARNING: {warned} changed after the freeze and have no actual_outcome_updated, so they are not scored on the updated record")
    return pd.DataFrame(rows)


def block(d, expected_row=None, seed=2027):
    """Score a group. 'd' holds every forecast in the group with a probability, y empty where there is no outcome yet. The verdict
    and the range test are made only when every forecast in the group has its outcome, because the rule and the ranges are for the full set."""
    universe = d.dropna(subset=["p"])
    s = universe.dropna(subset=["y"])
    if s.empty:
        return None
    complete = len(s) == len(universe)
    p, y = s.p.to_numpy(), s.y.to_numpy()
    pc = np.clip(p, 1e-6, 1 - 1e-6)
    brier = float(np.mean((p - y) ** 2))
    diff = (p - y) ** 2 - 0.25
    rng = np.random.default_rng(seed)
    boot = np.array([diff[rng.integers(0, len(diff), len(diff))].mean() for _ in range(1000)])
    lo, hi = float(np.percentile(boot, 10)), float(np.percentile(boot, 90))
    verdict = "no verdict"
    if not complete:
        verdict = f"not final: {len(s)} of {len(universe)} outcomes in"
    elif len(s) >= N_MIN:
        verdict = "ahead of a coin" if hi < 0 else "behind a coin" if lo > 0 else "no verdict"
    row = {"n_forecasts": len(universe), "n_scored": len(s), "hits": float(y.sum()), "expected_hits": float(p.sum()), "mean_p": float(p.mean()), "brier": brier,
           "log_loss": float(-np.mean(y * np.log(pc) + (1 - y) * np.log(1 - pc))), "brier_of_fifty_percent": 0.25,
           "skill_vs_fifty_percent": 1 - brier / 0.25, "brier_minus_fifty_p10": lo, "brier_minus_fifty_p90": hi, "verdict": verdict}
    h = s.dropna(subset=["history_p"])
    row["n_with_history_benchmark"] = len(h)
    if len(h):
        bh = float(np.mean((h.history_p - h.y) ** 2))
        row["brier_history_no_view"] = bh
        row["brier_longhand_on_same"] = float(np.mean((h.p - h.y) ** 2))
        row["skill_vs_history_no_view"] = 1 - row["brier_longhand_on_same"] / bh
    if expected_row is not None:
        row["expected_brier_if_odds_right"] = float(expected_row["expected_brier_if_odds_right"])
        row["hits_range_if_right"] = f"{expected_row['hits_p10_A']:.0f} to {expected_row['hits_p90_A']:.0f}"
        row["hits_inside_range"] = bool(expected_row["hits_p10_A"] <= row["hits"] <= expected_row["hits_p90_A"]) if complete else "not final"
    return row


def score(ledger, outcomes, expected):
    t = long_table(ledger, outcomes)
    if t.empty or t.y.notna().sum() == 0:
        return pd.DataFrame(), pd.DataFrame(), pd.DataFrame()
    rows, calib, stance = [], [], []
    for rec in ("original", "updated"):
        tr = t[t.record == rec]
        groups = [("All scored forecasts", tr)] + [(c, tr[tr.category == c]) for c in ledger.category.unique()] + \
                 [("Model-derived", tr[tr.basis == "model-derived"]), ("Analyst judgment", tr[tr.basis == "judgment"])]
        for name, d in groups:
            e = expected[(expected.category == name) & (expected.record == rec)]
            b = block(d, e.iloc[0] if len(e) else None)
            if b:
                rows.append({"group": name, "record": rec, **b})
        s = tr.dropna(subset=["p", "y"])
        s = s.assign(bin=pd.cut(100 * s.p, BINS, right=False, labels=[f"{BINS[i]} to {BINS[i + 1]:.0f}" for i in range(5)]))
        for b_, g in s.groupby("bin", observed=True):
            calib.append({"record": rec, "bin_pct": b_, "n": len(g), "mean_p": g.p.mean(), "hit_rate": g.y.mean()})
        st = tr[tr.p.isna()]
        if st.y.notna().any():
            stance.append({"record": rec, "stances_in_record": len(st), "stances_scored": int(st.y.notna().sum()), "stances_right": float(st.y.sum())})
    return pd.DataFrame(rows), pd.DataFrame(calib), pd.DataFrame(stance)


def selftest():
    ledger = pd.read_csv(LEDGER, keep_default_na=False, na_values=[""])
    expected = pd.read_csv(EXPECTED)
    rng = np.random.default_rng(2027)
    ids = ledger.forecast_id.tolist()
    p = ledger.p_current_pct.to_numpy() / 100
    y = np.where(np.isnan(p), rng.random(len(p)) < 0.5, rng.random(len(p)) < np.nan_to_num(p, nan=0.5)).astype(int)
    changed = ledger[(ledger.event_definition_original != ledger.event_definition_current) | ledger.definition_flags.fillna("").str.contains("stance_changed")].forecast_id
    isch = np.isin(ids, changed)

    def make(yy):
        return pd.DataFrame({"forecast_id": ids, "evaluation_date": "2027-12-31", "actual_outcome": yy.astype(str),
                             "actual_outcome_updated": np.where(isch, yy.astype(str), ""), "source": "synthetic"})
    good, bad = make(y), make(1 - y)
    ok = True
    with tempfile.TemporaryDirectory() as tmp:
        for name, df in (("calibrated forecaster", good), ("inverted outcomes", bad)):
            path = pathlib.Path(tmp) / f"{name.replace(' ', '_')}.csv"
            df.to_csv(path, index=False)
            sc, cal, st = score(ledger, pd.read_csv(path, dtype=str, keep_default_na=False), expected)
            allrow = sc[(sc.group == "All scored forecasts") & (sc.record == "updated")].iloc[0]
            orow = sc[(sc.group == "All scored forecasts") & (sc.record == "original")].iloc[0]
            print(f"{name}: updated n {allrow.n_scored}, hits {allrow.hits:.0f} against {allrow.expected_hits:.1f} expected, Brier {allrow.brier:.3f}, verdict {allrow.verdict}; original n {orow.n_scored}")
            ok &= orow.n_scored == 90 and allrow.n_scored == 92 and len(st) == 2
            if name == "calibrated forecaster":
                ok &= allrow.verdict in ("ahead of a coin", "no verdict") and 0.12 < allrow.brier < 0.30
                ok &= len(cal) >= 8 and {"original", "updated"} <= set(cal.record)
            else:
                ok &= allrow.verdict == "behind a coin"
        # only the first 24 forecasts in: the Brier score is reported but no verdict and no range test are made
        part = good.head(24)
        sc, _, _ = score(ledger, part, expected)
        r = sc[(sc.group == "All scored forecasts") & (sc.record == "updated")].iloc[0]
        ok &= r.verdict.startswith("not final")
        # a changed forecast with no updated outcome is not scored on the updated record, and a repeated ID or an unreadable answer stops the run
        gap = good.assign(actual_outcome_updated="")
        sc, _, _ = score(ledger, gap, expected)
        ok &= sc[(sc.group == "All scored forecasts") & (sc.record == "updated")].iloc[0].n_scored == 92 - int(ledger[ledger.forecast_id.isin(changed)].p_current_pct.notna().sum())
        for broken in (pd.concat([good, good.head(1)]), good.assign(actual_outcome=lambda d: np.where(d.index == 0, "partial", d.actual_outcome))):
            try:
                score(ledger, broken.astype(str), expected)
                ok = False
            except SystemExit:
                pass
        # a file with no outcomes must say so and not fail
        empty = pd.DataFrame(columns=["forecast_id", "evaluation_date", "actual_outcome", "actual_outcome_updated", "source"])
        sc, cal, st = score(ledger, empty, expected)
        ok &= sc.empty
    print("selftest", "PASS" if ok else "FAIL")
    if not ok:
        raise SystemExit(1)


def main():
    if "--selftest" in sys.argv:
        return selftest()
    ledger = pd.read_csv(LEDGER, keep_default_na=False, na_values=[""])
    expected = pd.read_csv(EXPECTED)
    outcomes = pd.read_csv(OUTCOMES, dtype=str, keep_default_na=False)
    filled = outcomes.actual_outcome.astype(str).str.strip() != ""
    if "actual_outcome_updated" in outcomes.columns:
        filled |= outcomes.actual_outcome_updated.astype(str).str.strip() != ""
    outcomes = outcomes[filled]
    if outcomes.empty:
        print("no outcomes yet: audit/forecast_outcomes.csv has no filled rows")
        return
    sc, cal, st = score(ledger, outcomes, expected)
    out = lib.OUTPUTS / "stage7" / "live"
    lib.write_csv(sc, out / "category_scores.csv", float_format="%.5g")
    lib.write_csv(cal, out / "calibration.csv", float_format="%.5g")
    if len(st):
        lib.write_csv(st, out / "stance_hits.csv")
    print(sc[["group", "record", "n_forecasts", "n_scored", "hits", "expected_hits", "brier", "skill_vs_fifty_percent", "verdict"]].round(3).to_string(index=False))


if __name__ == "__main__":
    main()
