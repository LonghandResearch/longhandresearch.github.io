"""Outlook 2027 predictions chapter: joint scenario model.

Driver-based scenario tree (AI investment, energy/Hormuz, rates/dollar) plus three
independent factors (China demand, El Nino, MSCI Standalone). Every driver-linked call is
simulated from the same draws, so correlated calls move together. Outputs:
  outputs/calls.csv            probability per call, rounded to 5 points
  outputs/conditional.csv      P(call | AI state) for driver-linked calls
  outputs/estimates.csv        p10/p50/p90 of each modelled metric (our central estimate and 80% range)
  outputs/summary.json         scenario marginals, effective independent bets, expected Brier
Run: python3 -I model.py inputs.json outputs/
"""
import json, sys, os, csv
import numpy as np

inp = json.load(open(sys.argv[1]))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(inp["seed"])
N = inp["n_sims"]
D = inp["drivers"]

# --- drivers -------------------------------------------------------------
ai_idx = rng.choice(3, size=N, p=D["AI"]["probs"])
en_idx = rng.choice(3, size=N, p=D["ENERGY"]["probs"])
R = D["RATES"]
rt_idx = np.empty(N, dtype=int)
for ei, en in enumerate(["low", "base", "high"]):
    for ai, a in enumerate(["bear", "base", "bull"]):
        p = np.array(R["cond_energy"][en]) + np.array(R["ai_adjust"][a])
        p = np.clip(p, 0.01, None); p = p / p.sum()
        m = (en_idx == ei) & (ai_idx == ai)
        rt_idx[m] = rng.choice(3, size=m.sum(), p=p)
z = {"AI": np.array([-1, 0, 1])[ai_idx], "ENERGY": np.array([-1, 0, 1])[en_idx],
     "RATES": np.array([-1, 0, 1])[rt_idx],
     "CHINA": rng.standard_normal(N), "ELNINO": rng.standard_normal(N),
     "MSCI": (rng.random(N) < inp["independent_factors"]["MSCI"]["p"]).astype(float)}
state_names = {"AI": ["bear", "base", "bull"], "ENERGY": ["low", "base", "high"], "RATES": ["low", "base", "high"]}
state_idx = {"AI": ai_idx, "ENERGY": en_idx, "RATES": rt_idx}

outcomes = {}   # call id -> boolean array (True = call comes true)
means = {}
pct = {}        # call id -> (p10, p50, p90) of the simulated metric

# --- continuous calls ----------------------------------------------------
for cid, c in inp["continuous_calls"].items():
    mu = np.full(N, float(c.get("base", 0.0)))
    if "by_state" in c:
        drv, table = next(iter(c["by_state"].items()))
        vals = np.array([table[s] for s in state_names[drv]], dtype=float)
        mu = vals[state_idx[drv]]
    for f in ["AI", "ENERGY", "RATES", "CHINA", "ELNINO", "MSCI"]:
        if f in c and not ("by_state" in c and f in c["by_state"]):
            mu = mu + c[f] * z[f]
    x = mu + c["sd"] * rng.standard_normal(N)
    means[cid] = float(np.mean(x))
    pct[cid] = tuple(float(np.percentile(x, q)) for q in (10, 50, 90))
    r = c["rule"]
    if r == ">=": o = x >= c["threshold"]
    elif r == "abs<=": o = np.abs(x) <= c["threshold"]
    elif r == "band": o = (x >= c["low"]) & (x <= c["high"])
    else: raise ValueError(r)
    outcomes[cid] = o

# --- macro estimates (no call; reported in estimates.csv) --------------------
macro = {}
for mid, c in inp.get("macro_estimates", {}).items():
    mu = np.full(N, float(c.get("base", 0.0)))
    if "by_state" in c:
        drv, table = next(iter(c["by_state"].items()))
        mu = np.array([table[s] for s in state_names[drv]], dtype=float)[state_idx[drv]]
    for f in ["AI", "ENERGY", "RATES", "CHINA", "ELNINO", "MSCI"]:
        if f in c and not ("by_state" in c and f in c["by_state"]):
            mu = mu + c[f] * z[f]
    x = mu + c["sd"] * rng.standard_normal(N)
    macro[mid] = (c, x)

# --- scenario-conditioned binary calls ------------------------------------
for cid, c in inp["scenario_binary_calls"].items():
    drv = [k for k in c if k != "text"][0]
    p = np.array([c[drv][s] for s in state_names[drv]])[state_idx[drv]]
    outcomes[cid] = rng.random(N) < p

# --- market calls (relative total return, %) ------------------------------
for cid, c in inp["market_calls"].items():
    r = np.full(N, float(c["drift"]))
    for f in ["AI", "ENERGY", "RATES", "CHINA", "ELNINO", "MSCI"]:
        if f in c:
            r = r + c[f] * (z[f] - (0.55 if f == "MSCI" else 0.0))
    r = r + c["idio"] * rng.standard_normal(N)
    means[cid] = float(np.mean(r))
    pct[cid] = tuple(float(np.percentile(r, q)) for q in (10, 50, 90))
    outcomes[cid] = (r < 0) if c["rule"] == "<0" else (r > 0)

# --- expert (independent) calls --------------------------------------------
for cid, p in inp["expert_calls"].items():
    outcomes[cid] = rng.random(N) < p

# --- results -------------------------------------------------------------
order = sorted(outcomes, key=lambda k: (k[0], int(''.join(ch for ch in k[1:] if ch.isdigit()))))
probs = {k: float(outcomes[k].mean()) for k in order}
rounded = {k: int(round(probs[k] * 20) * 5) for k in order}
rounded = {k: min(max(v, 5), 95) for k, v in rounded.items()}
for k, pe in inp["expert_calls"].items():
    rounded[k] = int(round(pe * 100))   # expert calls are published as set

with open(os.path.join(out, "calls.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["id", "prob_model", "prob_published", "mean_metric", "type"])
    for k in order:
        t = ("continuous" if k in inp["continuous_calls"] else "scenario" if k in inp["scenario_binary_calls"]
             else "market" if k in inp["market_calls"] else "expert")
        w.writerow([k, round(probs[k], 3), rounded[k], round(means.get(k, float('nan')), 3), t])

with open(os.path.join(out, "estimates.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["id", "metric", "p10", "p50", "p90", "mean", "threshold", "prob_model", "source_status", "sources"])
    for k in order:
        if k not in pct: continue
        c = inp["continuous_calls"].get(k) or inp["market_calls"][k]
        thr = c.get("threshold", f'{c.get("low","")}-{c.get("high","")}' if "low" in c else ("0" if "rule" in c else ""))
        w.writerow([k, c.get("metric", c.get("text")), *[round(v, 2) for v in pct[k]], round(means[k], 2), thr,
                    round(probs[k], 3), c.get("source_status", ""), c.get("sources", "")])

with open(os.path.join(out, "estimates.csv"), "a", newline="") as f:
    w = csv.writer(f)
    for mid, (c, x) in macro.items():
        w.writerow([mid, c["metric"], *[round(float(np.percentile(x, q)), 2) for q in (10, 50, 90)], round(float(x.mean()), 2), "", "", c.get("source_status", ""), c.get("sources", "")])

linked = [k for k in order if k in inp["continuous_calls"] or k in inp["scenario_binary_calls"] or k in inp["market_calls"]]
with open(os.path.join(out, "conditional.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["id", "P_AI_bear", "P_AI_base", "P_AI_bull", "P_EN_low", "P_EN_base", "P_EN_high"])
    for k in linked:
        o = outcomes[k]
        row = [k] + [round(float(o[ai_idx == i].mean()), 3) for i in range(3)] + [round(float(o[en_idx == i].mean()), 3) for i in range(3)]
        w.writerow(row)

# effective independent bets: participation ratio of the eigenvalues of the outcome correlation matrix
M = np.column_stack([outcomes[k].astype(float) for k in order])
C = np.corrcoef(M, rowvar=False)
C = np.nan_to_num(C)
ev = np.clip(np.linalg.eigvalsh(C), 0, None)
neff = float(ev.sum() ** 2 / (ev ** 2).sum())
# largest correlation cluster: calls with |corr| >= 0.3 to A1
a1 = order.index("A1")
cluster = [order[j] for j in range(len(order)) if abs(C[a1, j]) >= 0.3]
ci = [order.index(k) for k in cluster]
evc = np.clip(np.linalg.eigvalsh(C[np.ix_(ci, ci)]), 0, None)
neff_cluster = float(evc.sum() ** 2 / (evc ** 2).sum())
expected_hits = float(sum(rounded[k] / 100 for k in order))
p = np.array([rounded[k] / 100 for k in order])
expected_brier = float(np.mean(p * (1 - p)))   # expected Brier if probabilities are calibrated
# distribution of total hits (accounts for correlation)
hits_dist = (M.sum(axis=1))
summary = {
    "as_of": inp["as_of"], "n_calls": len(order), "n_sims": N,
    "marginals": {"AI": [float((ai_idx == i).mean()) for i in range(3)],
                  "ENERGY": [float((en_idx == i).mean()) for i in range(3)],
                  "RATES": [float((rt_idx == i).mean()) for i in range(3)]},
    "effective_independent_bets": round(neff, 1),
    "ai_cluster_abs_corr_ge_0.3": cluster,
    "ai_cluster_effective_bets": round(neff_cluster, 1),
    "expected_hits_published": round(expected_hits, 1),
    "hits_p10_p50_p90": [int(np.percentile(hits_dist, q)) for q in (10, 50, 90)],
    "hits_by_AI_state_mean": [round(float(hits_dist[ai_idx == i].mean()), 1) for i in range(3)],
    "expected_brier_if_calibrated": round(expected_brier, 3),
    "prob_buckets": {f"{lo}-{lo+9}": int(sum(1 for v in rounded.values() if lo <= v <= lo + 9)) for lo in range(0, 100, 10)},
}
json.dump(summary, open(os.path.join(out, "summary.json"), "w"), indent=2)
print(json.dumps(summary, indent=2))
for k in order:
    print(k, rounded[k], round(means.get(k, float('nan')), 2))
