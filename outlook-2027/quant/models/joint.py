"""The v1.1 scenario model rebuilt so that the dependence between its factors can be changed.

Every factor keeps its own distribution exactly (the state weights, the normal factors, the MSCI odds). Only
the correlation between them changes, through a latent normal vector (a Gaussian copula, or a Student-t copula
for joint extremes). Definitions of the calls, thresholds, loadings and error terms are those of
predictions-model/v1_1/inputs_v11.json and are not edited.
"""
import json

import numpy as np
from scipy import stats

import lib

N = 200_000
LATENT = ["AI", "ENERGY", "RATES", "CHINA", "ELNINO", "MSCI", "USD"]
STATES = {"AI": ["bear", "base", "bull"], "ENERGY": ["low", "base", "high"], "RATES": ["low", "base", "high"]}
Z = np.array([-1.0, 0.0, 1.0])


def load_inputs():
    return json.loads((lib.MODEL / "v1_1" / "inputs_v11.json").read_text(encoding="utf-8"))


def nearest_correlation(m):
    """Closest positive-definite correlation matrix (eigenvalue clipping)."""
    w, v = np.linalg.eigh(m)
    if w.min() > 1e-8:
        return m, 0.0
    fixed = v @ np.diag(np.clip(w, 1e-4, None)) @ v.T
    d = np.sqrt(np.diag(fixed))
    fixed = fixed / np.outer(d, d)
    return fixed, float(np.abs(fixed - m).max())


def attenuation(probs):
    """Correlation between a standard normal and the -1/0/+1 state cut from it."""
    probs = np.asarray(probs, float)
    cuts = stats.norm.ppf(np.cumsum(probs)[:-1])
    mean = probs @ Z
    sd = np.sqrt(probs @ (Z - mean) ** 2)
    return float((stats.norm.pdf(cuts[0]) + stats.norm.pdf(cuts[1])) / sd)


def latent_matrix(pairs, inp):
    """pairs: {(factor_a, factor_b): correlation between the factor values}. Converted to latent correlations,
    allowing for the information lost when a factor is cut into three states."""
    loss = {"AI": attenuation(inp["drivers"]["AI"]["probs"]), "ENERGY": attenuation(inp["drivers"]["ENERGY"]["probs"]),
            "RATES": attenuation(inp["drivers"]["RATES"]["base_probs"])}
    p = inp["independent_factors"]["MSCI"]["p"]
    loss["MSCI"] = float(stats.norm.pdf(stats.norm.ppf(1 - p)) / np.sqrt(p * (1 - p)))
    m = np.eye(len(LATENT))
    for (a, b), r in pairs.items():
        i, j = LATENT.index(a), LATENT.index(b)
        m[i, j] = m[j, i] = np.clip(r / (loss.get(a, 1.0) * loss.get(b, 1.0)), -0.97, 0.97)
    return nearest_correlation(m)


def simulate(inp, pairs, *, error_pairs=None, tail_df=None, common=None, expert_link=None, usd_on=True, seed=lib.SEED):
    """Run all 71 calls once. Returns (ids, outcome matrix [N x 71], factor values, info).

    common       {factor: sign} ties the named latents to one adverse factor with the given loading (scenario D)
    expert_link  (call ids, loading): judgment calls tied to the AI latent
    error_pairs  {(call_a, call_b): correlation} between the error terms of continuous calls
    """
    rng = np.random.default_rng(seed)
    D = inp["drivers"]
    info = {}
    if common:
        loading, signs = common
        L = rng.standard_normal((N, len(LATENT)))
        W = rng.standard_normal(N)                      # one bad-world factor, high = bad
        for i, f in enumerate(LATENT):
            if f in signs:
                L[:, i] = signs[f] * loading * W + np.sqrt(1 - loading ** 2) * L[:, i]
        info["common"] = W
    else:
        m, adj = latent_matrix(pairs, inp)
        info["latent_adjustment"] = adj
        L = rng.standard_normal((N, len(LATENT))) @ np.linalg.cholesky(m).T
    if tail_df:
        k = np.sqrt(tail_df / rng.chisquare(tail_df, N))
        L = stats.norm.ppf(np.clip(stats.t.cdf(L * k[:, None], tail_df), 1e-12, 1 - 1e-12))
    col = {f: L[:, i] for i, f in enumerate(LATENT)}

    def cut(x, probs):
        return np.searchsorted(stats.norm.ppf(np.cumsum(probs)[:-1]), x)

    ai = cut(col["AI"], D["AI"]["probs"])
    en = cut(col["ENERGY"], D["ENERGY"]["probs"])
    u_rt = stats.norm.cdf(col["RATES"])
    rt = np.empty(N, dtype=int)
    for ei, e in enumerate(STATES["ENERGY"]):
        for a, s in enumerate(STATES["AI"]):
            p = np.clip(np.array(D["RATES"]["cond_energy"][e]) + np.array(D["RATES"]["ai_adjust"][s]), 0.01, None)
            p = p / p.sum()
            mask = (en == ei) & (ai == a)
            rt[mask] = np.minimum(np.searchsorted(np.cumsum(p), u_rt[mask]), 2)
    state = {"AI": ai, "ENERGY": en, "RATES": rt}
    pm = inp["independent_factors"]["MSCI"]["p"]
    z = {"AI": Z[ai], "ENERGY": Z[en], "RATES": Z[rt], "CHINA": col["CHINA"], "ELNINO": col["ELNINO"],
         "MSCI": (col["MSCI"] > stats.norm.ppf(1 - pm)).astype(float)}

    # dollar factor: unit variance. The part independent of the rate and oil-high states feeds the rupiah calls,
    # as in v1.1, so that the Fed and oil channels are not counted twice.
    usd = col["USD"] if usd_on else rng.standard_normal(N)
    sr = (z["RATES"] - z["RATES"].mean()) / z["RATES"].std()
    he = (en == 2).astype(float)
    he = (he - he.mean()) / he.std()
    X = np.column_stack([sr, he])
    resid = usd - X @ np.linalg.lstsq(X, usd, rcond=None)[0]
    z["USD"], z["USD_RESID"] = usd, resid / resid.std()

    # error terms: one normal per call, optionally correlated, then mapped to each call's own distribution
    cont = list(inp["continuous_calls"])
    em = np.eye(len(cont))
    for (a, b), r in (error_pairs or {}).items():
        i, j = cont.index(a), cont.index(b)
        em[i, j] = em[j, i] = r
    em, adj = nearest_correlation(em)
    info["error_adjustment"] = adj
    E = rng.standard_normal((N, len(cont))) @ np.linalg.cholesky(em).T

    def shaped(g, err):
        if err.get("dist") == "student_t":
            df = err["df"]
            return stats.t.ppf(np.clip(stats.norm.cdf(g), 1e-12, 1 - 1e-12), df) * np.sqrt((df - 2) / df)
        return g

    def mean_path(c):
        mu = np.full(N, float(c.get("base", 0.0)))
        if "by_state" in c:
            drv, table = next(iter(c["by_state"].items()))
            mu = np.array([table[s] for s in STATES[drv]], dtype=float)[state[drv]]
        return mu

    def loadings(c):
        return [f for f in z if f in c and not ("by_state" in c and f in c["by_state"])]

    def residual_sd(c, key):
        sd = float(c[key])
        b = [float(c.get(f, 0.0)) for f in ("USD", "USD_RESID")]
        if any(b) and c.get("usd_variance_preserving", True):
            return float(np.sqrt(max(sd ** 2 - b[0] ** 2 - b[1] ** 2, 0.0)))
        return sd

    out, metrics = {}, {}
    info["metrics"] = metrics
    for i, (cid, c) in enumerate(inp["continuous_calls"].items()):
        err = c.get("error", {})
        if err.get("space") == "log":
            e = np.clip(float(err["sd"]) * shaped(E[:, i], err), -float(err["clip"]), float(err["clip"]))
            x = mean_path(c) * np.exp(e - np.log(np.mean(np.exp(e))))
        else:
            x = mean_path(c)
            for f in loadings(c):
                x = x + c[f] * z[f]
            x = x + residual_sd(c, "sd") * shaped(E[:, i], err)
        r = c["rule"]
        metrics[cid] = x
        out[cid] = (x >= c["threshold"] if r == ">=" else np.abs(x) <= c["threshold"] if r == "abs<="
                    else (x >= c["low"]) & (x <= c["high"]))
    for cid, c in inp["scenario_binary_calls"].items():
        drv = [k for k in c if k not in ("text", "note")][0]
        out[cid] = rng.random(N) < np.array([c[drv][s] for s in STATES[drv]])[state[drv]]
    for cid, c in inp["market_calls"].items():
        x = np.full(N, float(c["drift"]))
        for f in z:
            if f in c:
                x = x + c[f] * (z[f] - (pm if f == "MSCI" else 0.0))
        x = x + residual_sd(c, "idio") * shaped(rng.standard_normal(N), c.get("error", {}))
        out[cid] = (x < 0) if c["rule"] == "<0" else (x > 0)
    linked, loading = expert_link if expert_link else ((), 0.0)
    for cid, p in inp["expert_calls"].items():
        if cid in linked:
            g = loading * col["AI"] + np.sqrt(1 - loading ** 2) * rng.standard_normal(N)
            out[cid] = g > stats.norm.ppf(1 - p)
        else:
            out[cid] = rng.random(N) < p

    # estimates with no call attached (the rupiah), drawn last so the calls' draws are unaffected
    for mid, c in inp.get("macro_estimates", {}).items():
        x = mean_path(c)
        for f in loadings(c):
            x = x + c[f] * z[f]
        metrics[mid] = x + residual_sd(c, "sd") * shaped(rng.standard_normal(N), c.get("error", {}))

    ids = sorted(out, key=lambda k: (k[0], int("".join(ch for ch in k[1:] if ch.isdigit()))))
    M = np.column_stack([out[k] for k in ids]).astype(np.float32)
    return ids, M, z, info


def effective_bets(M):
    """Participation ratio of the eigenvalues of the outcome correlation matrix (as in the model)."""
    ev = np.clip(np.linalg.eigvalsh(np.nan_to_num(np.corrcoef(M, rowvar=False))), 0, None)
    return float(ev.sum() ** 2 / (ev ** 2).sum())
