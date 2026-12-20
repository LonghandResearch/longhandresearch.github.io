"""Outlook 2027 predictions chapter: joint scenario model, version 1.1 (updated forecast record).

Copied from ../model.py (v1.0, frozen) and changed in four places only. Every change is
documented in inputs_v11.json ("note"/"source" fields) and in CHANGES.md:
  1. Brent (E8): within-state error is multiplicative (log space), Student-t df=5, sd 0.28 in
     logs, clipped at the largest 12-month log move in the FRED sample, mean-preserving, so the
     framework's state means ($62/$76/$100) and weights (20/50/30) are unchanged.
  2. Fat tails: Student-t (df=5, rescaled to the same sd) for the error of commodity- and
     memory-price-driven continuous calls and the idiosyncratic term of all market calls.
     Normal errors are kept elsewhere (official statistics, company/industry totals).
  3. USD factor: unit-variance factor correlated with the RATES state and the ENERGY high state.
     Calls load either the full factor (USD) or only its independent part (USD_RESID).
     Loadings are variance-preserving: the call's residual sd is shrunk so its within-state
     spread is the same as in v1.0.
  4. CHINA factor correlated with the AI state (rho 0.3). Not correlated with ENERGY.
No call definition, threshold, or v1.0 published probability is changed.

Run (from this folder):
  python3 -I model_v11.py inputs_v11.json outputs ../outputs/calls.csv ../outputs/estimates.csv \
      ../../audit/forecast_register_original.csv ../inputs.json
The last four arguments are read-only v1.0 references used for the comparison columns and for the
noise guard: a call whose v1.1 inputs are identical to v1.0 (ignoring note fields) and that loads no
factor whose construction changed (CHINA, USD) keeps its v1.0 published probability, because any
move in its simulated probability can only be Monte Carlo noise from the changed draw order.
Writes (in the output folder):
  calls_v11.csv       id, prob_v10_published, prob_v11_model, prob_v11_published, change_pts (+ extras)
  estimates_v11.csv   p10/p50/p90 per continuous/market metric and macro estimate, v1.1 and v1.0
  conditional_v11.csv P(call | AI state), P(call | ENERGY state)
  summary_v11.json    same definitions as v1.0 summary.json, plus expected log loss and v1.0 values
"""
import json, sys, os, csv
import numpy as np

inp = json.load(open(sys.argv[1]))
out = sys.argv[2]
os.makedirs(out, exist_ok=True)
ref = sys.argv[3:7] if len(sys.argv) >= 7 else None   # v1.0 calls.csv, estimates.csv, register, inputs.json (read-only)
rng = np.random.default_rng(inp["seed"])
N = inp["n_sims"]
D = inp["drivers"]
FACTORS = ["AI", "ENERGY", "RATES", "CHINA", "ELNINO", "MSCI", "USD", "USD_RESID"]


def unit_t(df, n):
    """Student-t draws rescaled to unit variance (requires df > 2)."""
    return rng.standard_t(df, n) * np.sqrt((df - 2.0) / df)


def draw_err(c, n):
    """Error draw with unit sd: normal (v1.0 default) or Student-t, per the call's error block."""
    e = c.get("error", {})
    if e.get("dist", "normal") == "student_t":
        return unit_t(e["df"], n)
    return rng.standard_normal(n)


def resid_sd(c):
    """v1.0 sd, reduced so that a USD loading leaves the call's own residual variance unchanged."""
    sd = float(c["sd"] if "sd" in c else c["idio"])
    b = float(c.get("USD", 0.0))
    br = float(c.get("USD_RESID", 0.0))
    if (b or br) and c.get("usd_variance_preserving", True):
        return float(np.sqrt(max(sd ** 2 - b ** 2 - br ** 2, 0.0)))
    return sd


# --- drivers (identical to v1.0) -------------------------------------------
ai_idx = rng.choice(3, size=N, p=D["AI"]["probs"])
en_idx = rng.choice(3, size=N, p=D["ENERGY"]["probs"])
R = D["RATES"]
rt_idx = np.empty(N, dtype=int)
rate_cond = {}
for ei, en in enumerate(["low", "base", "high"]):
    for ai, a in enumerate(["bear", "base", "bull"]):
        p = np.array(R["cond_energy"][en]) + np.array(R["ai_adjust"][a])
        p = np.clip(p, 0.01, None); p = p / p.sum()
        rate_cond[(ei, ai)] = p
        m = (en_idx == ei) & (ai_idx == ai)
        rt_idx[m] = rng.choice(3, size=m.sum(), p=p)
zs = np.array([-1.0, 0.0, 1.0])
z = {"AI": zs[ai_idx], "ENERGY": zs[en_idx], "RATES": zs[rt_idx],
     "ELNINO": rng.standard_normal(N),
     "MSCI": (rng.random(N) < inp["independent_factors"]["MSCI"]["p"]).astype(float)}
state_names = {"AI": ["bear", "base", "bull"], "ENERGY": ["low", "base", "high"], "RATES": ["low", "base", "high"]}
state_idx = {"AI": ai_idx, "ENERGY": en_idx, "RATES": rt_idx}

# --- v1.1 change 4: CHINA correlated with the AI state -----------------------
pa = np.array(D["AI"]["probs"]); mAI = float(pa @ zs); sAI = float(np.sqrt(pa @ (zs - mAI) ** 2))
CH = inp["independent_factors"]["CHINA"]
rho_ai = float(CH.get("corr_AI_state", 0.0))
z["CHINA"] = rho_ai * (z["AI"] - mAI) / sAI + np.sqrt(1 - rho_ai ** 2) * rng.standard_normal(N)

# --- v1.1 change 3: USD factor ----------------------------------------------
# Exact joint law of (RATES z, ENERGY-high dummy) from the scenario inputs (no sampling error).
pe = np.array(D["ENERGY"]["probs"])
joint = np.zeros((3, 3))   # rows: energy state, columns: rates state
for ei in range(3):
    for ai in range(3):
        joint[ei] += pe[ei] * pa[ai] * rate_cond[(ei, ai)]
zr_vals = np.tile(zs, (3, 1)); he_vals = np.array([[0.0] * 3, [0.0] * 3, [1.0] * 3])
mR = float((joint * zr_vals).sum()); sR = float(np.sqrt((joint * (zr_vals - mR) ** 2).sum()))
mE = float((joint * he_vals).sum()); sE = float(np.sqrt((joint * (he_vals - mE) ** 2).sum()))
rRE = float((joint * (zr_vals - mR) * (he_vals - mE)).sum() / (sR * sE))
U = inp["usd_factor"]
target = np.array([U["corr_RATES_state"], U["corr_ENERGY_high"]])
S2 = np.array([[1.0, rRE], [rRE, 1.0]])
a_sys = np.linalg.solve(S2, target)                 # weights on the standardised state variables
var_sys = float(a_sys @ S2 @ a_sys)
assert var_sys < 1.0, "USD correlations too high for a unit-variance factor"
c_res = float(np.sqrt(1.0 - var_sys))
z["USD_RESID"] = rng.standard_normal(N)            # independent part of the dollar, unit variance
z["USD"] = (a_sys[0] * (z["RATES"] - mR) / sR + a_sys[1] * ((en_idx == 2).astype(float) - mE) / sE
            + c_res * z["USD_RESID"])
usd_info = {"corr_RATES_z_with_ENERGYhigh_exact": round(rRE, 4), "w_RATES_std": round(float(a_sys[0]), 4),
            "w_ENERGYhigh_std": round(float(a_sys[1]), 4), "w_USD_RESID": round(c_res, 4),
            "sample_corr_USD_RATES": round(float(np.corrcoef(z["USD"], z["RATES"])[0, 1]), 3),
            "sample_corr_USD_ENERGYhigh": round(float(np.corrcoef(z["USD"], (en_idx == 2))[0, 1]), 3),
            "sample_mean_sd_USD": [round(float(z["USD"].mean()), 3), round(float(z["USD"].std()), 3)],
            "sample_corr_CHINA_AI": round(float(np.corrcoef(z["CHINA"], z["AI"])[0, 1]), 3),
            "sample_corr_CHINA_ENERGY": round(float(np.corrcoef(z["CHINA"], z["ENERGY"])[0, 1]), 3),
            "sample_mean_sd_CHINA": [round(float(z["CHINA"].mean()), 3), round(float(z["CHINA"].std()), 3)]}

outcomes = {}
means = {}
pct = {}
diag = {}


def mean_path(c):
    mu = np.full(N, float(c.get("base", 0.0)))
    if "by_state" in c:
        drv, table = next(iter(c["by_state"].items()))
        mu = np.array([table[s] for s in state_names[drv]], dtype=float)[state_idx[drv]]
    return mu


def add_loadings(mu, c):
    for f in FACTORS:
        if f in c and not ("by_state" in c and f in c["by_state"]):
            mu = mu + c[f] * z[f]
    return mu


def simulate_metric(c):
    err = c.get("error", {})
    if err.get("space") == "log":
        # Multiplicative error: X = state mean * exp(e). e is clipped and mean-corrected so that
        # the mean of X within each state equals the state mean (the framework's value).
        if any(f in c for f in FACTORS if not ("by_state" in c and f in c["by_state"])):
            raise ValueError("log-space calls take no factor loadings in v1.1")
        mu = mean_path(c)
        e = float(err["sd"]) * draw_err(c, N)
        e = np.clip(e, -float(err["clip"]), float(err["clip"]))
        if err.get("mean_preserving", True):
            e = e - np.log(np.mean(np.exp(e)))
        return mu * np.exp(e)
    mu = add_loadings(mean_path(c), c)
    return mu + resid_sd(c) * draw_err(c, N)


# --- continuous calls --------------------------------------------------------
for cid, c in inp["continuous_calls"].items():
    x = simulate_metric(c)
    means[cid] = float(np.mean(x))
    pct[cid] = tuple(float(np.percentile(x, q)) for q in (10, 50, 90))
    r = c["rule"]
    if r == ">=": o = x >= c["threshold"]
    elif r == "abs<=": o = np.abs(x) <= c["threshold"]
    elif r == "band": o = (x >= c["low"]) & (x <= c["high"])
    else: raise ValueError(r)
    outcomes[cid] = o
    if cid == "E8":
        diag["E8_brent_log_sd"] = round(float(np.log(x).std()), 4)
        diag["E8_state_means"] = [round(float(x[en_idx == i].mean()), 2) for i in range(3)]
        diag["E8_state_medians"] = [round(float(np.median(x[en_idx == i])), 2) for i in range(3)]
        diag["E8_min_max"] = [round(float(x.min()), 2), round(float(x.max()), 2)]

# --- macro estimates (no call) ------------------------------------------------
macro = {}
for mid, c in inp.get("macro_estimates", {}).items():
    macro[mid] = (c, simulate_metric(c))

# --- scenario-conditioned binary calls (unchanged) ---------------------------
for cid, c in inp["scenario_binary_calls"].items():
    drv = [k for k in c if k not in ("text", "note")][0]
    p = np.array([c[drv][s] for s in state_names[drv]])[state_idx[drv]]
    outcomes[cid] = rng.random(N) < p

# --- market calls (relative total return, %) ------------------------------
pm = inp["independent_factors"]["MSCI"]["p"]
for cid, c in inp["market_calls"].items():
    r = np.full(N, float(c["drift"]))
    for f in FACTORS:
        if f in c:
            r = r + c[f] * (z[f] - (pm if f == "MSCI" else 0.0))
    r = r + resid_sd(c) * draw_err(c, N)
    means[cid] = float(np.mean(r))
    pct[cid] = tuple(float(np.percentile(r, q)) for q in (10, 50, 90))
    outcomes[cid] = (r < 0) if c["rule"] == "<0" else (r > 0)

# --- expert (independent) calls (unchanged) ---------------------------------
for cid, p in inp["expert_calls"].items():
    outcomes[cid] = rng.random(N) < p

# --- results -------------------------------------------------------------
order = sorted(outcomes, key=lambda k: (k[0], int(''.join(ch for ch in k[1:] if ch.isdigit()))))
probs = {k: float(outcomes[k].mean()) for k in order}
rounded = {k: int(round(probs[k] * 20) * 5) for k in order}
rounded = {k: min(max(v, 5), 95) for k, v in rounded.items()}
for k, pe_ in inp["expert_calls"].items():
    rounded[k] = int(round(pe_ * 100))   # expert calls are published as set (as in v1.0)


def ctype(k):
    return ("continuous" if k in inp["continuous_calls"] else "scenario" if k in inp["scenario_binary_calls"]
            else "market" if k in inp["market_calls"] else "expert")


v10_pub, v10_est, v10_calls = {}, {}, {}
touched = {}
if ref:
    v10_calls = {r["id"]: r for r in csv.DictReader(open(ref[0]))}
    v10_est = {r["id"]: r for r in csv.DictReader(open(ref[1]))}
    v10_pub = {r["forecast_id"]: int(r["probability_pct"]) for r in csv.DictReader(open(ref[2]))
               if r["series"].startswith("P ") and r["probability_pct"] != ""}
    inp0 = json.load(open(ref[3]))
    strip = lambda c: {k: v for k, v in c.items() if not k.endswith("note")} if isinstance(c, dict) else c
    for grp in ("continuous_calls", "scenario_binary_calls", "market_calls", "expert_calls"):
        for k, c in inp[grp].items():
            changed = strip(c) != strip(inp0[grp][k])
            if isinstance(c, dict) and any(f in c for f in ("CHINA", "USD", "USD_RESID")):
                changed = True
            touched[k] = changed
    for k in order:   # noise guard (see docstring)
        if not touched[k]:
            rounded[k] = v10_pub[k]

with open(os.path.join(out, "calls_v11.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["id", "prob_v10_published", "prob_v11_model", "prob_v11_published", "change_pts",
                "prob_v10_model", "type", "changed_in_v11", "mean_metric_v11"])
    for k in order:
        p0 = v10_pub.get(k, "")
        w.writerow([k, p0, round(probs[k], 3), rounded[k], (rounded[k] - p0) if p0 != "" else "",
                    v10_calls.get(k, {}).get("prob_model", ""), ctype(k), touched.get(k, ""),
                    round(means.get(k, float('nan')), 3)])

with open(os.path.join(out, "estimates_v11.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["id", "metric", "p10_v11", "p50_v11", "p90_v11", "mean_v11", "p10_v10", "p50_v10", "p90_v10",
                "mean_v10", "threshold", "prob_v11_model", "prob_v10_model", "error_v11", "usd_loading_v11"])
    rows = [(k, inp["continuous_calls"].get(k) or inp["market_calls"][k], pct[k], means[k], probs[k]) for k in order if k in pct]
    rows += [(mid, c, tuple(float(np.percentile(x, q)) for q in (10, 50, 90)), float(x.mean()), None) for mid, (c, x) in macro.items()]
    for k, c, pc, mn, pr in rows:
        thr = c.get("threshold", f'{c.get("low","")}-{c.get("high","")}' if "low" in c else ("0" if "rule" in c else ""))
        e = c.get("error", {})
        etxt = (("log-space " if e.get("space") == "log" else "") + (f't(df={e["df"]})' if e.get("dist") == "student_t" else "normal"))
        usd = ";".join(f"{f}={c[f]}" for f in ("USD", "USD_RESID") if f in c)
        o = v10_est.get(k, {})
        w.writerow([k, c.get("metric", c.get("text")), *[round(v, 2) for v in pc], round(mn, 2),
                    o.get("p10", ""), o.get("p50", ""), o.get("p90", ""), o.get("mean", ""), thr,
                    round(pr, 3) if pr is not None else "", o.get("prob_model", ""), etxt, usd])

linked = [k for k in order if ctype(k) != "expert"]
with open(os.path.join(out, "conditional_v11.csv"), "w", newline="") as f:
    w = csv.writer(f); w.writerow(["id", "P_AI_bear", "P_AI_base", "P_AI_bull", "P_EN_low", "P_EN_base", "P_EN_high"])
    for k in linked:
        o = outcomes[k]
        w.writerow([k] + [round(float(o[ai_idx == i].mean()), 3) for i in range(3)] + [round(float(o[en_idx == i].mean()), 3) for i in range(3)])

# --- summary (same definitions as v1.0 summary.json) -------------------------
M = np.column_stack([outcomes[k].astype(float) for k in order])
C = np.nan_to_num(np.corrcoef(M, rowvar=False))
ev = np.clip(np.linalg.eigvalsh(C), 0, None)
neff = float(ev.sum() ** 2 / (ev ** 2).sum())
a1 = order.index("A1")
cluster = [order[j] for j in range(len(order)) if abs(C[a1, j]) >= 0.3]
ci = [order.index(k) for k in cluster]
evc = np.clip(np.linalg.eigvalsh(C[np.ix_(ci, ci)]), 0, None)
neff_cluster = float(evc.sum() ** 2 / (evc ** 2).sum())


def scores(pub):
    p = np.array([pub[k] / 100 for k in order])
    return (float(sum(p)), float(np.mean(p * (1 - p))),
            float(-np.mean(p * np.log(p) + (1 - p) * np.log(1 - p))))


eh, eb, el = scores(rounded)
hits_dist = M.sum(axis=1)
summary = {
    "version": "v1.1 (updated forecast record; v1.0 published probabilities unchanged)",
    "as_of": inp["as_of"], "n_calls": len(order), "n_sims": N, "seed": inp["seed"],
    "marginals": {"AI": [float((ai_idx == i).mean()) for i in range(3)],
                  "ENERGY": [float((en_idx == i).mean()) for i in range(3)],
                  "RATES": [float((rt_idx == i).mean()) for i in range(3)]},
    "factor_construction": usd_info,
    "brent_check": diag,
    "effective_independent_bets": round(neff, 1),
    "ai_cluster_abs_corr_ge_0.3": cluster,
    "ai_cluster_effective_bets": round(neff_cluster, 1),
    "expected_hits_published": round(eh, 1),
    "hits_p10_p50_p90": [int(np.percentile(hits_dist, q)) for q in (10, 50, 90)],
    "hits_by_AI_state_mean": [round(float(hits_dist[ai_idx == i].mean()), 1) for i in range(3)],
    "expected_brier_if_calibrated": round(eb, 3),
    "expected_logloss_if_calibrated": round(el, 4),
    "prob_buckets": {f"{lo}-{lo+9}": int(sum(1 for v in rounded.values() if lo <= v <= lo + 9)) for lo in range(0, 100, 10)},
    "definitions": {"expected_hits_published": "sum of published probabilities (as v1.0 summary.json)",
                    "hits_p10_p50_p90": "percentiles of the simulated number of calls that come true; 80% range = p10 to p90 (as v1.0)",
                    "effective_independent_bets": "participation ratio of the eigenvalues of the simulated outcome correlation matrix (as v1.0)",
                    "expected_brier_if_calibrated": "mean of p(1-p) over published probabilities (as v1.0)",
                    "expected_logloss_if_calibrated": "mean of -[p ln p + (1-p) ln(1-p)] over published probabilities (as audit/diag.py)"},
}
if v10_pub:
    h0, b0, l0 = scores({k: v10_pub[k] for k in order})
    summary["v10_published_recomputed_from_register"] = {"expected_hits": round(h0, 1), "expected_brier": round(b0, 3),
                                                         "expected_logloss": round(l0, 4)}
json.dump(summary, open(os.path.join(out, "summary_v11.json"), "w"), indent=2)
print(json.dumps(summary, indent=2))
for k in order:
    print(k, v10_pub.get(k, ""), rounded[k], round(probs[k], 3))
