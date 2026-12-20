"""Stage 6, item 2: the three-case probability distributions the first edition gives for the dollar and for rates.

The house view table gives every cross-asset target a low, a base and a high case with a probability. Rates use 20, 55
and 25 (Fed funds, US 10-year, Bund, JGB). The dollar index uses 20, 50 and 30, the same weights as Brent, gold and the
rupiah. The first edition does not say why. This script does not change a probability. It measures:

1. How much spread each three-case distribution carries, against how far the series has actually moved in 12 months.
2. How often history lands in the low, base and high bins, where the bins are cut halfway between neighbouring cases
   (in logs for prices, in points for yields). Two readings, as in Stage 1: centred (the base is the median outcome,
   the most favourable reading) and from spot (history must carry the series from today's level to the bin).
3. How the Fed's own projections for end-2027 compare with the rates weights.

History is the last 120 twelve-month changes to November 2026 from the monthly panel, the window Stage 1 used for the
band odds. Series that end earlier use their last 120 observations.

    python outlook-2027/quant/models/stage6_distributions.py
"""
import numpy as np
import pandas as pd

import lib

OUT = lib.OUTPUTS / "stage6"
CASES = lib.RAW / "report_inputs" / "framework_three_cases.csv"
FACTS = lib.RAW / "report_inputs" / "stage6_facts.csv"
TARGETS = lib.ROOT.parent / "data" / "global" / "cross-asset-targets.csv"
WINDOW = 120
LAST = pd.Period("2026-11", "M")


def changes(panel, series, kind):
    x = panel[series]
    x = np.log(x) if kind == "level" else x
    d = x.diff(12)
    d = d[d.index <= LAST].dropna()
    return d.iloc[-WINDOW:]


def move(a, b, kind):
    return float(np.log(b / a)) if kind == "level" else float(b - a)


def three_case_sd(r):
    """Standard deviation of the three-point distribution, in the units of a 12-month change."""
    xs = np.array([move(r.base, r.low, r.kind), 0.0, move(r.base, r.high, r.kind)])
    ps = np.array([r.low_pct, r.base_pct, r.high_pct]) / 100
    m = (ps * xs).sum()
    return float(np.sqrt((ps * (xs - m) ** 2).sum())), float(m)


def check_against_targets(cases):
    """The cases typed into framework_three_cases.csv must equal the repository's own cross-asset table."""
    t = pd.read_csv(TARGETS)
    names = {"DXY": "DXY", "USD/IDR JISDOR": "USD/IDR, JISDOR", "Brent": "Brent, $/bbl", "Gold": "Gold, $/oz",
             "LME copper": "LME copper, $/t", "LME aluminium": "LME aluminium, $/t", "LME nickel": "LME nickel, $/t",
             "Newcastle coal": "Newcastle coal, $/t"}
    for r in cases.itertuples():
        if r.asset not in names:
            continue
        sub = t[t.label == names[r.asset]].set_index("series")
        want = {"low": (r.low, r.low_pct), "base": (r.base, r.base_pct), "high": (r.high, r.high_pct)}
        for k, (lvl, pct) in want.items():
            assert abs(float(sub.loc[k, "value"]) - lvl) < 1e-6, (r.asset, k)
            assert f"probability {pct}%" == sub.loc[k, "note"], (r.asset, k, sub.loc[k, "note"])
        assert abs(float(sub.loc["now", "value"]) - r.now) < 1e-6, (r.asset, "now")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cases = pd.read_csv(CASES)
    check_against_targets(cases)
    panel = lib.panel()
    rows = []
    for r in cases.itertuples():
        d = changes(panel, r.panel_series, r.kind)
        cut_lo = 0.5 * move(r.base, r.low, r.kind)
        cut_hi = 0.5 * move(r.base, r.high, r.kind)
        e_centred = d - d.median()
        e_spot = d - move(r.now, r.base, r.kind)
        row = {"asset": r.asset, "kind": r.kind, "series": r.panel_series, "now": r.now, "low": r.low, "base": r.base, "high": r.high,
               "stated_low_pct": r.low_pct, "stated_base_pct": r.base_pct, "stated_high_pct": r.high_pct,
               "stated_skew_pts": r.high_pct - r.low_pct, "history_from": str(d.index[0]), "history_to": str(d.index[-1]), "n": len(d)}
        for name, e in (("centred", e_centred), ("spot", e_spot)):
            row[f"{name}_low_pct"] = 100 * float((e <= cut_lo).mean())
            row[f"{name}_base_pct"] = 100 * float(((e > cut_lo) & (e < cut_hi)).mean())
            row[f"{name}_high_pct"] = 100 * float((e >= cut_hi).mean())
        pct = r.kind == "level"
        row["base_vs_now"] = 100 * (r.base / r.now - 1) if pct else r.base - r.now
        row["low_vs_base"] = 100 * (r.low / r.base - 1) if pct else r.low - r.base
        row["high_vs_base"] = 100 * (r.high / r.base - 1) if pct else r.high - r.base
        row["move_unit"] = "%" if pct else "points"
        row["centred_skew_pts"] = row["centred_high_pct"] - row["centred_low_pct"]
        sd_cases, mean_cases = three_case_sd(r)
        row["three_case_sd"] = sd_cases
        row["history_sd_12m"] = float(d.std())
        row["three_case_sd_over_history"] = sd_cases / float(d.std())
        row["history_skew_12m"] = float(d.skew())
        row["unit"] = "log points" if r.kind == "level" else "percentage points"
        rows.append(row)
    res = pd.DataFrame(rows)
    lib.write_csv(res, OUT / "distribution_check.csv", float_format="%.7g")

    f = pd.read_csv(FACTS).set_index("id")["value"]
    dots = pd.DataFrame([
        {"end2027_upper_bound_pct": 3.75, "participants": f["fed_dots_2027_mid_3625"]},
        {"end2027_upper_bound_pct": 4.75, "participants": f["fed_dots_2027_mid_4625"]},
        {"end2027_upper_bound_pct": 5.00, "participants": f["fed_dots_2027_mid_4875"]},
    ])
    dots["share_pct"] = 100 * dots.participants / dots.participants.sum()
    fed = cases.set_index("asset").loc["Fed funds upper bound"]
    dots["framework_case"] = dots.end2027_upper_bound_pct.map({4.75: f"base {fed.base} ({fed.base_pct}%)"}).fillna("none")
    extra = pd.DataFrame([
        {"end2027_upper_bound_pct": fed.low, "participants": 0, "share_pct": 0.0, "framework_case": f"low {fed.low} ({fed.low_pct}%)"},
        {"end2027_upper_bound_pct": fed.high, "participants": 0, "share_pct": 0.0, "framework_case": f"high {fed.high} ({fed.high_pct}%)"},
    ])
    dots = pd.concat([extra.iloc[:1], dots, extra.iloc[1:]], ignore_index=True).sort_values("end2027_upper_bound_pct")
    dots["note"] = "Dots are the 18 participants' own projections, not probabilities. The midpoint of each is shown as its range's upper bound"
    lib.write_csv(dots, OUT / "fed_dots_vs_framework.csv", float_format="%.7g")

    lib.manifest(OUT, __file__, [CASES, FACTS, TARGETS, lib.PROCESSED / "monthly_panel.csv"], {"window_months": WINDOW})
    pd.set_option("display.width", 250)
    cols = ["asset", "stated_low_pct", "stated_base_pct", "stated_high_pct", "centred_low_pct", "centred_base_pct", "centred_high_pct",
            "spot_base_pct", "three_case_sd_over_history", "history_skew_12m"]
    print(res[cols].round(2).to_string(index=False))
    print(dots.to_string(index=False))


if __name__ == "__main__":
    main()
