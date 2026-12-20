"""Stage 1.2: the 71 calls under four assumptions about how the factors move together.

A  independent   China demand, El Nino, MSCI Standalone and the dollar unrelated to anything. The only link left
                 is the model's own: the Fed path depends on the oil and AI states.
B  historical    correlations measured over 1990 to 2026 where they pass the reliability rule and have a
                 plausible channel. Nothing is imposed where the evidence is weak.
C  stress        the same pairs, and the AI pairs from the semiconductor cycle, at their values in stress quarters.
D  extreme       every factor tied to one bad-world factor (AI bust, China weak, oil and rates high, dollar up,
                 MSCI Standalone, strong El Nino) with joint fat tails, and the AI technology judgment calls tied
                 to the AI state. An assumption for stress testing, not an estimate.
v11              the published v1.1 structure (China-AI 0.30, dollar-rates 0.30, dollar-oil-high 0.10), used to
                 check that this rebuild reproduces the model.

Run from the repository root:
    python outlook-2027/quant/models/correlation_scenarios.py
"""
import numpy as np
import pandas as pd

import joint
import lib

OUT = lib.OUTPUTS / "stage1"
AI_TECH_EXPERT = ("A3", "A4", "A5", "S8", "S9", "S10")
EXPERT_LOADING = 0.4
COMMON_LOADING = 0.775        # pairwise 0.6, close to the highest stress correlation measured (0.67)
COMMON_SIGNS = {"AI": -1, "CHINA": -1, "ENERGY": 1, "RATES": 1, "USD": 1, "MSCI": 1, "ELNINO": 1}


def estimates():
    f = pd.read_csv(OUT / "correlation_factor_pairs.csv")
    f = f.set_index(["factor_a", "factor_b"])
    r = pd.read_csv(OUT / "correlation_commodity_residuals.csv").set_index(["a", "b"])
    return f, r


def scenario_inputs():
    f, res = estimates()
    # pairs with a good historical proxy for both factors
    pairs = [("CHINA", "USD"), ("ENERGY", "USD"), ("RATES", "USD"), ("ENERGY", "CHINA"), ("RATES", "CHINA")]
    key = {p: (p if p in f.index else (p[1], p[0])) for p in pairs}
    B, rows = {}, []
    for p in pairs:
        row = f.loc[key[p]]
        if bool(row["reliable"]):
            B[p] = float(row["corr"])
        rows.append({"pair": "-".join(p), "historical": row["corr"], "used_in_B": B.get(p, 0.0),
                     "stress": row["corr_stress"], "used_in_C": row["corr_stress"]})
    C = {p: float(f.loc[key[p]]["corr_stress"]) for p in pairs}
    for p in [("AI", "CHINA"), ("AI", "ENERGY"), ("AI", "USD"), ("AI", "RATES")]:
        row = f.loc[(p[0], p[1])] if (p[0], p[1]) in f.index else f.loc[(p[1], p[0])]
        C[p] = float(row["corr_stress"])
        rows.append({"pair": "-".join(p), "historical": row["corr"], "used_in_B": 0.0, "stress": row["corr_stress"],
                     "used_in_C": row["corr_stress"]})
    err_b, err_c = {}, {}
    for a, b, ca, cb in [("copper", "nickel", "X5", "X6"), ("copper", "palm_oil", "X5", "X8"),
                         ("nickel", "palm_oil", "X6", "X8")]:
        row = res.loc[(a, b)]
        if bool(row["reliable"]):
            err_b[(ca, cb)] = float(row["residual_corr"])
            err_c[(ca, cb)] = float(row["residual_corr_stress"])
    return B, C, err_b, err_c, pd.DataFrame(rows)


def main():
    inp = joint.load_inputs()
    B, C, err_b, err_c, pair_table = scenario_inputs()
    scenarios = {
        "v11": dict(pairs={("AI", "CHINA"): 0.30, ("RATES", "USD"): 0.30, ("ENERGY", "USD"): 0.10}),
        "A": dict(pairs={}),
        "B": dict(pairs=B, error_pairs=err_b),
        "C": dict(pairs=C, error_pairs=err_c),
        "D": dict(pairs={}, error_pairs=err_c, tail_df=4, common=(COMMON_LOADING, COMMON_SIGNS),
                  expert_link=(AI_TECH_EXPERT, EXPERT_LOADING)),
    }
    ref = pd.read_csv(lib.MODEL / "v1_1" / "outputs" / "calls_v11.csv").set_index("id")
    cluster = __import__("json").loads((lib.MODEL / "v1_1" / "outputs" / "summary_v11.json")
                                       .read_text(encoding="utf-8"))["ai_cluster_abs_corr_ge_0.3"]
    ai_market = ["M6", "M7", "M8", "M10"]
    probs, summary, conditional = {}, [], {}
    for name, kw in scenarios.items():
        ids, M, z, info = joint.simulate(inp, **kw)
        probs[name] = M.mean(axis=0)
        hits = M.sum(axis=1)
        ci = [ids.index(k) for k in cluster]
        ch = M[:, ci].sum(axis=1)
        mi = [ids.index(k) for k in ai_market]
        summary.append({
            "scenario": name, "expected_hits": float(hits.mean()), "hits_p5": float(np.percentile(hits, 5)),
            "hits_p10": float(np.percentile(hits, 10)), "hits_p50": float(np.percentile(hits, 50)),
            "hits_p90": float(np.percentile(hits, 90)), "share_years_30_or_fewer": float(np.mean(hits <= 30)),
            "effective_bets_all": joint.effective_bets(M),
            "effective_bets_37_modelled": joint.effective_bets(M[:, [i for i, k in enumerate(ids) if k not in inp["expert_calls"]]]),
            "effective_bets_ai_cluster": joint.effective_bets(M[:, ci]),
            "ai_cluster_hits_p10": float(np.percentile(ch, 10)), "ai_cluster_hits_p50": float(np.percentile(ch, 50)),
            "share_ai_cluster_4_or_fewer_of_12": float(np.mean(ch <= 4)),
            "share_all_4_ai_market_calls_miss": float(np.mean(M[:, mi].sum(axis=1) == 0)),
            "latent_matrix_adjustment": info.get("latent_adjustment", 0.0),
        })
        if name == "D":
            bad = info["common"] >= np.quantile(info["common"], 0.9)
            conditional["D_worst_tenth"] = M[bad].mean(axis=0)
            conditional["D_worst_tenth_hits"] = float(hits[bad].mean())

    table = pd.DataFrame({"id": ids, "type": ref.loc[ids, "type"].to_numpy(),
                          "published_v11": ref.loc[ids, "prob_v11_published"].to_numpy(),
                          "model_v11_file": ref.loc[ids, "prob_v11_model"].to_numpy()})
    for name in scenarios:
        table[name] = probs[name]
    table["D_worst_tenth"] = conditional["D_worst_tenth"]
    for name in ("B", "C", "D"):
        table[f"{name}_minus_A_pts"] = 100 * (table[name] - table["A"])
    table["worst_minus_published_pts"] = 100 * table.D_worst_tenth - table.published_v11

    # does the rebuild reproduce the model? expert calls are compared with their set value
    check = table[table.type != "expert"]
    gap = 100 * (check.v11 - check.model_v11_file).abs()
    lib.write_csv(table, OUT / "correlation_scenarios_calls.csv", float_format="%.4f")
    s = pd.DataFrame(summary)
    s["expected_hits_D_worst_tenth"] = np.where(s.scenario == "D", conditional["D_worst_tenth_hits"], np.nan)
    lib.write_csv(s, OUT / "correlation_scenarios_summary.csv", float_format="%.4f")
    lib.write_csv(pair_table, OUT / "correlation_scenarios_inputs.csv", float_format="%.3f")
    lib.manifest(OUT, __file__, [lib.MODEL / "v1_1" / "inputs_v11.json", OUT / "correlation_factor_pairs.csv",
                                 OUT / "correlation_commodity_residuals.csv"],
                 {"joint_py_sha256": lib.sha256(joint.__file__), "n_sims": joint.N,
                  "replication_max_gap_pts": round(float(gap.max()), 3), "common_loading": COMMON_LOADING,
                  "expert_loading": EXPERT_LOADING, "expert_calls_linked_in_D": list(AI_TECH_EXPERT)})
    pd.set_option("display.width", 220)
    print("replication of v1.1: max gap %.2f pts, mean %.3f pts over %d modelled calls" % (gap.max(), gap.mean(), len(check)))
    print(pair_table.round(3).to_string(index=False))
    print(s.round(3).to_string(index=False))
    moved = table[(table[["B_minus_A_pts", "C_minus_A_pts", "D_minus_A_pts"]].abs().max(axis=1) >= 3)
                  | (table.worst_minus_published_pts.abs() >= 20)]
    cols = ["id", "published_v11", "A", "B", "C", "D", "D_worst_tenth"]
    print(moved[cols].round(3).to_string(index=False))


if __name__ == "__main__":
    main()
