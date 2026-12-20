"""Walk-forward backtest of the forecasting method (Stage 1.1).

At every origin month the methods see only data dated before that month (market and official series, one
month of publication lag) and only past forecast errors whose target month has already passed. Nothing is
fitted on the future.

Methods
  base_rate   the historical distribution of h-month changes up to the origin, applied to the last value
  rw          no change, spread from the last 120 months of h-month changes, normal
  rw_ewma     no change, spread from exponentially weighted monthly changes (lambda 0.94), normal
  ar1         x(t+h) = a + b x(t), refitted at each origin (rates, unemployment and inflation only)
  consensus   the institution's forecast as published, spread from its own past errors, normal
  longhand    the Outlook's method: that forecast corrected by its mean past error, spread from the past
              errors, Student-t (df 5) for market prices and normal for official rates, as in model v1.1

What cannot be backtested: Longhand's judgment inputs (scenario weights, framework index bases, expert
probabilities). Longhand published no earlier forecast of those inputs. Its weekly stances and stock ratings are a
separate, small record and are not comparable to them.

Run from the repository root:
    python outlook-2027/quant/models/backtest.py
"""
import numpy as np
import pandas as pd
from scipy import stats

import lib

OUT = lib.OUTPUTS / "stage1"
VAL, TEST = range(2008, 2018), range(2018, 2027)
MIN_ERRORS = 6
LAST_COMPLETE = pd.Period("2026-11", "M")     # nothing is scored against a month that has not finished
RNG_T = np.random.default_rng(lib.SEED).standard_t(5, 4000) * np.sqrt(3 / 5)  # unit-variance Student-t draws
RNG_T.sort()

# name -> (panel column, kind, grading band, horizons)   kind "level": log changes; "rate": differences
MARKET = {
    "sp500": ("spx_avg", "level", 0.05), "nasdaq": ("nasdaq_eom", "level", 0.05), "nikkei": ("nikkei_eom", "level", 0.05),
    "japan_shares": ("shares_jp", "level", 0.05), "korea_shares": ("shares_kr", "level", 0.05),
    "china_shares": ("shares_cn", "level", 0.05), "india_shares": ("shares_in", "level", 0.05),
    "indonesia_shares": ("shares_id", "level", 0.05), "euro_shares": ("shares_ez", "level", 0.05),
    "brent": ("brent_avg", "level", 0.10), "copper": ("copper", "level", 0.10), "nickel": ("nickel", "level", 0.10),
    "aluminium": ("aluminium", "level", 0.10), "coal": ("coal_au", "level", 0.10), "gold": ("gold", "level", 0.10),
    "palm_oil": ("palm_oil", "level", 0.10),
    "dxy_proxy": ("dxy_proxy", "level", 0.03), "usdidr": ("usdidr", "level", 0.03), "usdjpy": ("usdjpy", "level", 0.03),
    "usdkrw": ("usdkrw", "level", 0.03), "usdtwd": ("usdtwd", "level", 0.03), "usdcny": ("usdcny", "level", 0.03),
    "usdinr": ("usdinr", "level", 0.03), "eurusd": ("eurusd", "level", 0.03),
    "us10y": ("gs10", "rate", 0.25),
}
# consensus variable -> (label, source, kind, band, lag of the last known observation in months)
CONSENSUS = {
    ("Livingston", "spx"): ("sp500", "level", 0.05, 1),
    ("SPF", "us10y_qavg"): ("us10y_qavg", "rate", 0.25, 1),
    ("SEP", "ffr_mid"): ("fed_funds", "rate", 0.25, 0),
    ("SEP", "unrate_q4"): ("unemployment_q4", "rate", 0.25, 1),
    ("SEP", "pce_q4q4"): ("pce_inflation_q4q4", "rate", 0.50, 2),
    ("EIA STEO", "brent"): ("brent", "level", 0.10, 1),
}


def actual_series(panel):
    q = panel[["gs10", "unrate", "pcepi"]].copy()
    q["gs10_q"] = q["gs10"].rolling(3).mean()
    q["unrate_q"] = q["unrate"].rolling(3).mean()
    pce_q = q["pcepi"].rolling(3).mean()
    return {
        "sp500": panel["spx_avg"], "us10y_qavg": q["gs10_q"], "fed_funds": panel["ffr_target_mid_eom"],
        "unemployment_q4": q["unrate_q"], "pce_inflation_q4q4": (pce_q / pce_q.shift(12) - 1) * 100,
        "brent": panel["brent_avg"],
    }


def transform(x, kind):
    return np.log(x) if kind == "level" else x


def crps_normal(mu, sd, y):
    z = (y - mu) / sd
    return sd * (z * (2 * stats.norm.cdf(z) - 1) + 2 * stats.norm.pdf(z) - 1 / np.sqrt(np.pi))


def crps_sample(x_sorted, y):
    n = len(x_sorted)
    gini = 2 * np.sum((2 * np.arange(1, n + 1) - n - 1) * x_sorted) / (n * n)
    return np.mean(np.abs(x_sorted - y)) - 0.5 * gini


def score(dist, y, lo, hi):
    """dist = ('normal', mu, sd) | ('t5', mu, sd) | ('sample', sorted draws). Everything in transformed units."""
    if dist[0] == "normal":
        _, mu, sd = dist
        return (mu, sd, crps_normal(mu, sd, y), stats.norm.cdf(hi, mu, sd) - stats.norm.cdf(lo, mu, sd),
                stats.norm.cdf(y, mu, sd))
    if dist[0] == "t5":
        _, mu, sd = dist
        scale = sd * np.sqrt(3 / 5)
        return (mu, sd, crps_sample(mu + sd * RNG_T, y),
                stats.t.cdf((hi - mu) / scale, 5) - stats.t.cdf((lo - mu) / scale, 5), stats.t.cdf((y - mu) / scale, 5))
    x = dist[1]
    return (float(x.mean()), float(x.std()), crps_sample(x, y),
            float(np.mean((x >= lo) & (x <= hi))), float(np.mean(x <= y)))


def statistical(history, last, h, kind):
    """Statistical methods from the transformed history that ends at the last known observation."""
    out = {}
    changes = history.diff(h).dropna()
    if len(changes) >= 60:
        out["base_rate"] = ("sample", np.sort(last + changes.to_numpy()))
        out["rw"] = ("normal", last, float(np.sqrt(np.mean(changes.to_numpy()[-120:] ** 2))))
    one = history.diff().dropna()
    if len(one) >= 36:
        var = (one ** 2).ewm(alpha=0.06).mean().iloc[-1]
        out["rw_ewma"] = ("normal", last, float(np.sqrt(var * h)))
    if kind == "rate" and len(history) >= 72:
        x, y = history.to_numpy()[:-h], history.to_numpy()[h:]
        if len(x) >= 36 and np.std(x) > 0:
            b, a = np.polyfit(x, y, 1)
            resid = y - (a + b * x)
            out["ar1"] = ("normal", float(a + b * last), float(resid.std(ddof=2)))
    return out


def rows_for(out, meta, dists, y, lo, hi, centre):
    for method, dist in dists.items():
        mu, sd, crps, p, pit = score(dist, y, lo, hi)
        if not np.isfinite(sd) or sd <= 0:
            continue
        out.append({**meta, "method": method, "mean": mu, "sd": sd, "actual": y, "error": y - mu, "crps": crps,
                    "p_band": float(min(max(p, 0.0), 1.0)), "hit_band": int(lo <= y <= hi), "pit": float(pit),
                    "band_centre": centre})


def split_of(year):
    return "test" if year in TEST else "validation" if year in VAL else "train"


def consensus_backtest(panel, cons, variants):
    """Consensus and Longhand method against statistical benchmarks on the same origin, target and event."""
    actuals = actual_series(panel)
    out = []
    for (source, variable), (label, kind, band, lag) in CONSENSUS.items():
        act = transform(actuals[label].dropna(), kind)
        sub = cons[(cons.source == source) & (cons.variable == variable)]
        # the professional forecasters' four-quarter forecast is 13 months ahead of its release month
        sub = sub[(sub.horizon_months > 0) & (sub.horizon_months <= (13 if source == "SPF" else 12))].copy()
        sub["f"] = transform(sub.forecast.astype(float), kind)
        sub["y"] = sub.target.map(act.to_dict())
        if source == "SPF":
            sub["h_key"] = (sub.horizon_months / 3).round().astype(int) * 3
        elif source == "SEP":
            sub["h_key"] = sub.horizon_months.map(lambda h: 12 if h >= 11 else 9 if h >= 8 else 6 if h >= 5 else 3)
        else:
            sub["h_key"] = sub.horizon_months
        for h, grp in sub.groupby("h_key"):
            grp = grp.sort_values("origin")
            for r in grp.itertuples():
                if not np.isfinite(r.y) or r.target > LAST_COMPLETE:
                    continue
                known = grp[(grp.target < r.origin) & grp.y.notna()]
                errors = (known.y - known.f).to_numpy()
                if len(errors) < MIN_ERRORS:
                    continue
                history = act[act.index <= r.origin - lag]
                if len(history) == 0:
                    continue
                last = history.iloc[-1]
                half = np.log1p(band) if kind == "level" else band
                lo, hi = r.f - half, r.f + half
                dists = statistical(history, last, int(r.horizon_months) + lag, kind)   # from the last observation, not the release
                dists["consensus"] = ("normal", r.f, float(np.sqrt(np.mean(errors ** 2))))
                for name, (window, tail) in variants.items():
                    e = errors if window != "last10" else errors[-10:]
                    bias = 0.0 if window == "none" else float(e.mean())
                    sd = float(np.sqrt(np.mean((e - bias) ** 2)) if len(e) > 1 else np.sqrt(np.mean(errors ** 2)))
                    dist = tail if tail != "v11" else ("t5" if kind == "level" else "normal")
                    dists[name] = (dist, r.f + bias, max(sd, 1e-3))
                meta = {"variable": label, "source": source, "kind": kind, "horizon": int(h), "origin": str(r.origin),
                        "target": str(r.target), "split": split_of(r.target.year), "n_past_errors": len(errors)}
                rows_for(out, meta, dists, r.y, lo, hi, "consensus")
    return pd.DataFrame(out)


def market_backtest(panel):
    """Statistical methods only, monthly origins, for series with no institutional forecast vintages."""
    out = []
    for label, (col, kind, band) in MARKET.items():
        series = transform(panel[col].dropna(), kind)
        start = max(series.index[0] + 120, pd.Period("1990-01", "M"))
        for origin in pd.period_range(start, series.index[-1], freq="M"):
            history = series[series.index <= origin - 1]
            if len(history) < 72:
                continue
            last = history.iloc[-1]
            half = np.log1p(band) if kind == "level" else band
            for h in (3, 6, 12):
                target = origin - 1 + h
                if target not in series.index or target.year < VAL.start or target > LAST_COMPLETE:
                    continue
                meta = {"variable": label, "source": "market", "kind": kind, "horizon": h, "origin": str(origin),
                        "target": str(target), "split": split_of(target.year), "n_past_errors": 0}
                rows_for(out, meta, statistical(history, last, h, kind), series[target], last - half, last + half, "last")
    return pd.DataFrame(out)


def summarise(df):
    g = df.groupby(["source", "variable", "horizon", "split", "method"])
    s = g.agg(n=("crps", "size"), crps=("crps", "mean"), bias=("error", "mean"), mae=("error", lambda e: e.abs().mean()),
              rmse=("error", lambda e: np.sqrt(np.mean(e ** 2))), mean_p_band=("p_band", "mean"),
              hit_band=("hit_band", "mean"), cover80=("pit", lambda p: np.mean((p >= 0.1) & (p <= 0.9))),
              pit_mean=("pit", "mean")).reset_index()
    brier = df.assign(b=(df.p_band - df.hit_band) ** 2).groupby(["source", "variable", "horizon", "split", "method"]).b.mean()
    s["brier_band"] = s.set_index(["source", "variable", "horizon", "split", "method"]).index.map(brier)
    base = s[s.method == "base_rate"].set_index(["source", "variable", "horizon", "split"])
    key = s.set_index(["source", "variable", "horizon", "split"]).index
    s["crps_skill_vs_base_rate"] = 1 - s.crps.to_numpy() / key.map(base.crps).to_numpy(dtype=float)
    s["brier_skill_vs_base_rate"] = 1 - s.brier_band.to_numpy() / key.map(base.brier_band).to_numpy(dtype=float)
    return s


def pooled_difference(df, a, b, split, sources=None, n_boot=4000, variable=None):
    """Mean CRPS ratio difference (method b minus method a, both relative to base rate), with a bootstrap that
    resamples whole target years, because forecasts for one year share the same shocks."""
    d = df[(df.split == split) & df.method.isin([a, b, "base_rate"])]
    if sources:
        d = d[d.source.isin(sources)]
    if variable:
        d = d[d.variable == variable]
    scale = d[d.method == "base_rate"].groupby(["source", "variable", "horizon"]).crps.mean()
    w = d.pivot_table(index=["source", "variable", "horizon", "origin", "target"], columns="method", values="crps").dropna()
    if a not in w or b not in w or len(w) == 0:
        return None
    keys = w.index.droplevel(["origin", "target"])
    diff = (w[a] - w[b]).to_numpy() / keys.map(scale).to_numpy(dtype=float)
    years = np.array([int(t[:4]) for t in w.index.get_level_values("target")])
    cells = pd.DataFrame({"year": years, "var": w.index.get_level_values("variable"), "d": diff})
    by_year = {y: g for y, g in cells.groupby("year")}
    rng = np.random.default_rng(lib.SEED)
    names = sorted(by_year)
    boots = []
    for _ in range(n_boot):
        pick = rng.choice(names, size=len(names), replace=True)
        boots.append(pd.concat([by_year[y] for y in pick]).groupby("var").d.mean().mean())
    point = cells.groupby("var").d.mean().mean()
    lo, hi = np.percentile(boots, [2.5, 97.5])
    return {"split": split, "method": b, "against": a, "variable": variable or "", "skill_gain": point, "ci_lo": lo, "ci_hi": hi,
            "years": len(names), "forecasts": len(w), "variables": cells["var"].nunique(),
            "sources": "+".join(sorted(d.source.unique()))}


def main():
    panel, cons = lib.panel(), lib.consensus()
    variants = {f"lh_{w}_{t}": (w, t) for w in ("none", "all", "last10") for t in ("normal", "t5")}
    variants["longhand"] = ("all", "v11")
    c = consensus_backtest(panel, cons, variants)

    # choose the best variant of the source-correction step on the validation years only
    v = c[c.split == "validation"]
    scale = v[v.method == "base_rate"].groupby(["source", "variable", "horizon"]).crps.mean()
    score_by = (v.groupby(["method", "source", "variable", "horizon"]).crps.mean()
                / scale.reorder_levels([0, 1, 2])).groupby("method").mean()
    chosen = score_by[[m for m in score_by.index if m.startswith("lh_")]].idxmin()
    selection = score_by.sort_values().rename("crps_ratio_to_base_rate").reset_index()
    selection["chosen_on_validation"] = selection.method == chosen
    lib.write_csv(selection, OUT / "backtest_variant_selection.csv")

    keep = c[c.method.isin(["base_rate", "rw", "rw_ewma", "ar1", "consensus", "longhand", chosen])].copy()
    m = market_backtest(panel)
    lib.write_csv(keep, OUT / "backtest_forecasts_consensus.csv")
    summary = pd.concat([summarise(keep), summarise(m)], ignore_index=True)
    lib.write_csv(summary, OUT / "backtest_summary.csv")

    pooled = []
    long_record = ["Livingston", "SPF", "EIA STEO"]          # sources with a record from before 2013
    for split in ("validation", "test"):
        for b in ("longhand", chosen):
            for a in ("base_rate", "rw", "consensus"):
                r = pooled_difference(keep, a, b, split)
                if r:
                    pooled.append(r)
        for a, b, src in [("base_rate", "consensus", None), ("rw", "consensus", None),
                          ("base_rate", "consensus", long_record), ("rw", "consensus", long_record),
                          ("base_rate", "longhand", long_record), ("rw", "longhand", long_record),
                          ("consensus", "longhand", long_record)]:
            r = pooled_difference(keep, a, b, split, sources=src)
            if r:
                pooled.append(r)
        r = pooled_difference(m, "base_rate", "rw", split)
        if r:
            pooled.append(r)
        r = pooled_difference(m, "base_rate", "rw_ewma", split)
        if r:
            pooled.append(r)
    pooled = pd.DataFrame(pooled).drop_duplicates(subset=["split", "method", "against", "sources", "forecasts"])
    lib.write_csv(pooled, OUT / "backtest_pooled.csv")
    byvar = []
    for v in ("sp500", "us10y_qavg", "brent"):
        for a, b in [("rw", "consensus"), ("base_rate", "consensus"), ("base_rate", "longhand"), ("consensus", "longhand")]:
            r = pooled_difference(keep, a, b, "test", variable=v)
            if r:
                byvar.append(r)
    lib.write_csv(pd.DataFrame(byvar), OUT / "backtest_by_variable.csv")

    # calibration of the band probabilities (all methods, both splits)
    both = pd.concat([keep, m], ignore_index=True)
    both = both[both.split != "train"]
    both["bucket"] = pd.cut(both.p_band, [0, .2, .35, .5, .65, .8, 1.0], include_lowest=True).astype(str)
    cal = both.groupby(["split", "method", "bucket"]).agg(n=("hit_band", "size"), mean_p=("p_band", "mean"),
                                                          hit_rate=("hit_band", "mean")).reset_index()
    lib.write_csv(cal, OUT / "backtest_calibration.csv")

    lib.manifest(OUT, __file__, [lib.PROCESSED / "monthly_panel.csv", lib.PROCESSED / "consensus.csv"],
                 {"validation_years": [VAL.start, VAL.stop - 1], "test_years": [TEST.start, TEST.stop - 1],
                  "chosen_variant": chosen, "forecasts_consensus": int(len(keep)), "forecasts_market": int(len(m))})
    pd.set_option("display.width", 200)
    print("chosen on validation:", chosen)
    print(selection.to_string(index=False))
    print(pooled.to_string(index=False))


if __name__ == "__main__":
    main()
