"""Stage 6, item 6: how well do the independence assumptions of pages 44 to 47 hold, and does it matter?

The first edition says the model has "three linked drivers, three independent factors": China demand, El Nino strength
and MSCI Standalone are drawn independently of everything else. Stage 1 measured 20 factor pairs and ran four
correlation scenarios. This script goes one step further for the three independent factors:

1. It lists every measured pair that involves one of them, with Stage 1's verdict.
2. It finds the one pair that passes the reliability rule and was left out of Stage 1's scenario B (El Nino and oil)
   and runs it as scenario B+.
3. It reports, for every call that loads on one of the three factors, the probability under the published v1.1
   structure, the independent baseline A, B, B+, the stress scenario C and the extreme scenario D.

MSCI Standalone has no history (one decision, due by 30 June 2027), so no pair can be measured. Scenario D is the only
place it is tied to other factors, and the table shows what that does to the two calls that load on it.

    python outlook-2027/quant/models/stage6_independence.py
"""
import json

import numpy as np
import pandas as pd

import correlation_scenarios as cs
import joint
import lib

OUT = lib.OUTPUTS / "stage6"
S1 = lib.OUTPUTS / "stage1"
FACTORS = ("CHINA", "ELNINO", "MSCI")


def loaded_calls(inp):
    """Calls whose equation loads on China demand, El Nino or MSCI Standalone, and the loading."""
    rows = []
    for sec in ("continuous_calls", "market_calls", "scenario_binary_calls", "macro_estimates"):
        for k, v in inp[sec].items():
            if isinstance(v, dict):
                hit = {f: v[f] for f in FACTORS if f in v}
                if hit:
                    rows.append({"id": k, "section": sec, "factors": ";".join(hit), "loadings": json.dumps(hit)})
    return pd.DataFrame(rows)


def pair_table():
    f = pd.read_csv(S1 / "correlation_factor_pairs.csv")
    keep = f[f.factor_a.isin(FACTORS) | f.factor_b.isin(FACTORS)].copy()
    keep["involves"] = np.where(keep.factor_a.isin(FACTORS), keep.factor_a, keep.factor_b)
    keep["partner"] = np.where(keep.factor_a.isin(FACTORS), keep.factor_b, keep.factor_a)
    keep["sign_holds_both_halves"] = np.sign(keep.corr_before_2013.fillna(0)) == np.sign(keep.corr_2013_on.fillna(0))
    keep["interval_excludes_zero"] = (keep.ci_lo > 0) | (keep.ci_hi < 0)
    keep["verdict"] = np.where(keep.reliable, "linked, reliable",
                               np.where(keep.interval_excludes_zero, "interval excludes zero but sign changes", "no link shown"))
    cols = ["involves", "partner", "x", "y", "n_quarters", "first", "last", "corr", "ci_lo", "ci_hi", "corr_before_2013",
            "corr_2013_on", "corr_stress", "reliable", "verdict"]
    out = keep[cols].sort_values(["involves", "partner"]).reset_index(drop=True)
    msci = pd.DataFrame([{"involves": "MSCI", "partner": "all", "x": "Standalone decision", "y": "any factor", "n_quarters": 0,
                          "verdict": "no history: one decision, due by 30 Jun 2027"}])
    return pd.concat([out, msci], ignore_index=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    inp = joint.load_inputs()
    B, C, err_b, err_c, _ = cs.scenario_inputs()
    f = pd.read_csv(S1 / "correlation_factor_pairs.csv").set_index(["factor_a", "factor_b"])
    eo = f.loc[("ENERGY", "ELNINO")]
    assert bool(eo["reliable"]), "the pair no longer passes Stage 1's reliability rule"
    b_plus = dict(B)
    b_plus[("ENERGY", "ELNINO")] = float(eo["corr"])
    runs = {"A": dict(pairs={}), "B": dict(pairs=B, error_pairs=err_b), "B_plus": dict(pairs=b_plus, error_pairs=err_b),
            "v11": dict(pairs={("AI", "CHINA"): 0.30, ("RATES", "USD"): 0.30, ("ENERGY", "USD"): 0.10})}
    probs = {}
    for name, kw in runs.items():
        ids, M, _, _ = joint.simulate(inp, **kw)
        probs[name] = pd.Series(M.mean(axis=0), index=ids)
    s1 = pd.read_csv(S1 / "correlation_scenarios_calls.csv").set_index("id")
    calls = loaded_calls(inp)
    first = pd.read_csv(lib.AUDIT / "forecast_register_original.csv").set_index("forecast_id").probability_pct
    rows = []
    for r in calls.itertuples():
        if r.id not in probs["A"].index:
            continue
        row = {"id": r.id, "factors": r.factors, "loadings": r.loadings,
               "v11_pct": 100 * probs["v11"][r.id], "A_pct": 100 * probs["A"][r.id], "B_pct": 100 * probs["B"][r.id],
               "B_plus_pct": 100 * probs["B_plus"][r.id], "C_pct": 100 * s1.loc[r.id, "C"], "D_pct": 100 * s1.loc[r.id, "D"],
               "first_edition_pct": float(first[r.id]), "v11_published_pct": s1.loc[r.id, "published_v11"]}
        row["B_plus_minus_A_pts"] = row["B_plus_pct"] - row["A_pct"]
        row["C_minus_A_pts"] = row["C_pct"] - row["A_pct"]
        row["D_minus_A_pts"] = row["D_pct"] - row["A_pct"]
        rows.append(row)
    res = pd.DataFrame(rows)
    # the macro estimate IDR is not a call and has no probability, so it is absent from the table by design
    lib.write_csv(pair_table(), OUT / "independence_pairs.csv", float_format="%.3f")
    lib.write_csv(res, OUT / "independence_test.csv", float_format="%.2f")
    summary = pd.DataFrame([
        {"measure": "calls that load on China demand, El Nino or MSCI", "value": len(res)},
        {"measure": "largest move from A under B+ (points)", "value": res.B_plus_minus_A_pts.abs().max()},
        {"measure": "largest move from A under C (points)", "value": res.C_minus_A_pts.abs().max()},
        {"measure": "largest move from A under D (points)", "value": res.D_minus_A_pts.abs().max()},
        {"measure": "El Nino and oil correlation added in B+", "value": float(eo["corr"])},
        {"measure": "China demand and AI correlation in published v1.1", "value": inp["independent_factors"]["CHINA"]["corr_AI_state"]},
        {"measure": "China demand and AI correlation measured by Stage 1", "value": float(f.loc[("AI", "CHINA"), "corr"])},
        {"measure": "China demand and AI interval low", "value": float(f.loc[("AI", "CHINA"), "ci_lo"])},
        {"measure": "China demand and AI interval high", "value": float(f.loc[("AI", "CHINA"), "ci_hi"])},
    ])
    lib.write_csv(summary, OUT / "independence_summary.csv", float_format="%.3f")
    lib.manifest(OUT, __file__, [S1 / "correlation_factor_pairs.csv", S1 / "correlation_scenarios_calls.csv", lib.AUDIT / "forecast_register_original.csv",
                                 S1 / "correlation_commodity_residuals.csv", lib.MODEL / "v1_1" / "inputs_v11.json"],
                 {"joint_py_sha256": lib.sha256(joint.__file__), "n_sims": joint.N})
    pd.set_option("display.width", 220)
    print(res[["id", "factors", "first_edition_pct", "v11_published_pct", "v11_pct", "A_pct", "B_pct", "B_plus_pct", "C_pct", "D_pct"]].round(1).to_string(index=False))
    print(summary.round(3).to_string(index=False))
    print(pair_table()[["involves", "partner", "corr", "ci_lo", "ci_hi", "verdict"]].round(2).to_string(index=False))


if __name__ == "__main__":
    main()
