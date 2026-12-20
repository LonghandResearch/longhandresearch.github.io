"""Stage 1, fixes F3 and F4: optimism in the scenario tables, and the odds of the original grading bands.

F4  For each framework target, the chance that the 31 Dec 2027 close lands inside the ORIGINAL band, from
    how much the series has moved over 12 months. Two readings:
      p_centred  the base is taken as the median outcome (the most favourable reading for the call)
      p_spot     no view: the move is measured from today's level, so the base must be reached by history
F3  For each regional scenario table, the base and probability-weighted price moves against the history of
    12-month moves in that market, and the record of consensus S&P 500 forecasts.

Run from the repository root:
    python outlook-2027/quant/models/calibration_bands.py
"""
import numpy as np
import pandas as pd

import lib

OUT = lib.OUTPUTS / "stage1"
TARGETS = lib.ROOT / "data" / "raw" / "report_inputs" / "framework_targets.csv"
SCENARIOS = lib.ROOT / "data" / "raw" / "report_inputs" / "regional_scenarios.csv"


def changes(series, kind, start):
    x = np.log(series) if kind == "level" else series
    d = x.diff(12).dropna()
    return d[d.index >= pd.Period(start, "M")]


def inside(d, kind, centre_shift, band):
    """Share of historical 12-month changes d that land within the band around a target that is
    centre_shift away from where d is measured from."""
    half = np.log1p(band) if kind == "level" else band
    if kind == "level":
        return float(np.mean((d >= np.log((1 - band)) + centre_shift) & (d <= half + centre_shift)))
    return float(np.mean(np.abs(d - centre_shift) <= half + 1e-9))


LAST_COMPLETE = pd.Period("2026-11", "M")


def walkforward(panel, targets):
    """Does the rule hold up when it is used as it would have been? At each origin from 2008, the odds of the original
    band come from the previous 120 twelve-month moves only, centred on their median, and are checked against what
    the series did over the next twelve months, measured from the same median-centred forecast."""
    rows = []
    for r in targets.itertuples():
        if not isinstance(r.series, str):
            continue
        col = panel[r.series]
        x = np.log(col) if r.kind == "level" else col
        d = x.diff(12)
        half = np.log1p(r.band) if r.kind == "level" else r.band
        first = max(col.first_valid_index() + 132, pd.Period("2008-01", "M"))
        for o in pd.period_range(first, LAST_COMPLETE - 12, freq="M"):
            win = d.loc[:o].dropna().iloc[-120:]
            if len(win) < 120 or pd.isna(x.get(o + 12)) or pd.isna(x.get(o)):
                continue
            m = float(win.median())
            rows.append({"forecast_id": r.forecast_id, "origin": str(o), "p": float(np.mean(np.abs(win - m) <= half + 1e-12)),
                         "hit": int(abs(x[o + 12] - x[o] - m) <= half + 1e-12)})
    df = pd.DataFrame(rows)
    df["bucket"] = pd.cut(df.p, [0, .2, .35, .5, .65, 1.0], include_lowest=True).astype(str)
    by_bucket = df.groupby("bucket").agg(n=("hit", "size"), mean_p_pct=("p", lambda v: 100 * v.mean()),
                                         hit_pct=("hit", lambda v: 100 * v.mean())).reset_index()
    by_target = df.groupby("forecast_id").agg(n=("hit", "size"), mean_p_pct=("p", lambda v: 100 * v.mean()),
                                              hit_pct=("hit", lambda v: 100 * v.mean())).reset_index()
    total = pd.DataFrame([{"bucket": "all", "n": len(df), "mean_p_pct": 100 * df.p.mean(), "hit_pct": 100 * df.hit.mean()}])
    return pd.concat([by_bucket, total], ignore_index=True), by_target


def main():
    panel = lib.panel()
    targets = pd.read_csv(TARGETS)
    bt = pd.read_csv(OUT / "backtest_summary.csv")
    rows = []
    for r in targets.itertuples():
        if not isinstance(r.series, str):
            continue
        s = panel[r.series].dropna()
        s = s[s.index <= pd.Period("2026-11", "M")]
        d10 = changes(s, r.kind, "2016-12")
        long_ = changes(s, r.kind, "1990-01")
        shift = np.log(r.base / r.level_now) if r.kind == "level" else r.base - r.level_now
        centred = lambda d: inside(d - d.median(), r.kind, 0.0, r.band)  # noqa: E731
        wf = bt[(bt.source == "market") & (bt.method == "rw") & (bt.horizon == 12) & (bt.split != "train")
                & (bt.variable == r.backtest_name)]
        rows.append({
            "forecast_id": r.forecast_id, "series_used": r.series_label, "band": r.band, "stated_pct": r.stated_pct,
            "p_centred_10y": 100 * centred(d10), "p_centred_from_1990": 100 * centred(long_),
            "p_spot_10y": 100 * inside(d10, r.kind, shift, r.band),
            "walkforward_hit_pct": 100 * np.average(wf.hit_band, weights=wf.n) if len(wf) else np.nan,
            "n_10y": len(d10), "history_from_long": str(long_.index[0]) if len(long_) else "",
            "history_to": str(s.index[-1]),
        })
    band = pd.DataFrame(rows)
    band["proposed_pct"] = (np.round(band.p_centred_10y / 5) * 5).clip(lower=5).astype(int)
    lib.write_csv(band, OUT / "band_odds_original_bands.csv", float_format="%.1f")

    wf_bucket, wf_target = walkforward(panel, targets)
    lib.write_csv(wf_bucket, OUT / "band_odds_walkforward.csv", float_format="%.1f")
    lib.write_csv(wf_target, OUT / "band_odds_walkforward_by_target.csv", float_format="%.1f")

    # Where one event appears twice, is the v1.1 spread as wide as the series' own history? (80% range / 2.563 = log sd)
    est = pd.read_csv(lib.MODEL / "v1_1" / "outputs" / "estimates_v11.csv").set_index("id")
    spread = []
    for fid, call, series in (("G-CU", "X5", "copper"), ("G-BRENT", "E8", "brent_eom")):
        h = np.log(panel[series].dropna()[lambda v: v.index <= LAST_COMPLETE]).diff(12).dropna()
        spread.append({"call": call, "framework_target": fid, "p10_v11": est.loc[call, "p10_v11"], "p90_v11": est.loc[call, "p90_v11"],
                       "model_log_sd_80pct_range": np.log(est.loc[call, "p90_v11"] / est.loc[call, "p10_v11"]) / (2 * 1.2816),
                       "history_log_sd_12m_all": float(h.std()), "history_log_sd_12m_last10y": float(h[h.index >= pd.Period("2016-12", "M")].std()),
                       "history_from": str(h.index[0])})
    lib.write_csv(pd.DataFrame(spread), OUT / "model_spread_vs_history.csv", float_format="%.3f")

    scen = pd.read_csv(SCENARIOS)
    out = []
    for r in scen.itertuples():
        s = panel[r.series].dropna()
        r12 = s.pct_change(12).dropna() * 100
        r12 = r12[r12.index <= pd.Period("2026-11", "M")]
        probs = np.array([r.p_bull, r.p_base, r.p_bear]) / 100
        levels = np.array([r.bull, r.base, r.bear], dtype=float)
        pw = float(probs @ levels)
        base_ret, pw_ret = (r.base / r.level_now - 1) * 100, (pw / r.level_now - 1) * 100
        out.append({
            "region": r.region, "series_used": r.series_label, "base_return_pct": base_ret, "weighted_return_pct": pw_ret,
            "base_minus_weighted_pts": base_ret - pw_ret,
            "hist_mean_12m_pct": r12.mean(), "hist_median_12m_pct": r12.median(),
            "hist_share_at_least_base_pct": 100 * np.mean(r12 >= base_ret),
            "hist_share_at_least_weighted_pct": 100 * np.mean(r12 >= pw_ret),
            "hist_share_at_or_below_bear_pct": 100 * np.mean(r12 <= (r.bear / r.level_now - 1) * 100),
            "stated_bear_pct": r.p_bear, "history_from": str(r12.index[0]), "n_months": len(r12),
        })
    bias = pd.DataFrame(out)
    lib.write_csv(bias, OUT / "scenario_bias.csv", float_format="%.1f")

    f = pd.read_csv(OUT / "backtest_forecasts_consensus.csv")
    c = f[(f.variable == "sp500") & (f.method == "consensus") & (f.horizon == 12)].copy()
    c = c[c.target <= str(LAST_COMPLETE)]
    c["period"] = pd.cut(c.target.str[:4].astype(int), [1990, 1999, 2009, 2017, 2025],
                         labels=["1996-1999", "2000-2009", "2010-2017", "2018-2025"])
    cb = c.groupby("period", observed=True).agg(n=("error", "size"), mean_log_error=("error", "mean"),
                                                share_actual_below_forecast=("error", lambda e: np.mean(e < 0))).reset_index()
    total = pd.DataFrame([{"period": "all", "n": len(c), "mean_log_error": c.error.mean(),
                           "share_actual_below_forecast": np.mean(c.error < 0)}])
    lib.write_csv(pd.concat([cb.astype({"period": str}), total]), OUT / "consensus_sp500_bias.csv", float_format="%.4f")

    lib.manifest(OUT, __file__, [lib.PROCESSED / "monthly_panel.csv", TARGETS, SCENARIOS, lib.MODEL / "v1_1" / "outputs" / "estimates_v11.csv",
                                 OUT / "backtest_summary.csv", OUT / "backtest_forecasts_consensus.csv"])
    pd.set_option("display.width", 220)
    print(wf_bucket.round(1).to_string(index=False))
    print(band.round(1).to_string(index=False))
    print(bias.round(1).to_string(index=False))
    print(pd.concat([cb.astype({"period": str}), total]).round(4).to_string(index=False))


if __name__ == "__main__":
    main()
