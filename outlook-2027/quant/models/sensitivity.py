"""Stage 1.3: which assumptions move each conclusion, and what it would take to reverse it.

Part 1 moves one assumption of model v1.1 at a time for copper, nickel, Brent, the rupiah and AI infrastructure.
Part 2 finds, for each conclusion, the value of one assumption at which the conclusion flips.
Part 3 does the same for the equity markets, from the published scenario tables and range board.

Run from the repository root:
    python outlook-2027/quant/models/sensitivity.py
"""
import copy
import json

import numpy as np
import pandas as pd

import joint
import lib

OUT = lib.OUTPUTS / "stage1"
PAIRS = {("AI", "CHINA"): 0.30, ("RATES", "USD"): 0.30, ("ENERGY", "USD"): 0.10}   # published v1.1 structure

# variable -> (call id or estimate id, unit, level today, date of that level)
VARS = {
    "Copper, end-2027": ("X5", "US$/t", 12270, "2026-12-10"),
    "Nickel, highest month-end 2027": ("X6", "US$/t", 15240, "2026-12-10"),
    "Brent, end-2027": ("E8", "US$/bbl", 84.90, "2026-12-11"),
    "USD/IDR, 2027 average": ("IDR", "Rp per US$", 18423, "2026-12-11"),
    "Big-four capex 2027": ("A1", "US$ bn", None, None),
    "Top-nine cloud capex 2027": ("A11", "US$ tn", None, None),
    "Indonesia data centres, end-2027": ("I3", "MW", None, None),
}


def run(inp):
    ids, M, z, info = joint.simulate(inp, PAIRS)
    probs = dict(zip(ids, M.mean(axis=0)))
    return probs, info["metrics"]


def shift_weights(inp, driver, state, delta):
    """Move probability into one state, taking it from the others in proportion."""
    d = inp["drivers"][driver]
    names = joint.STATES[driver]
    k = names.index(state)

    def moved(p):
        p = np.array(p, float)
        new = min(max(p[k] + delta, 0.0), 1.0)
        rest = 1 - p[k]
        p = p * (1 - new) / rest
        p[k] = new
        return [float(x) for x in p]

    if driver == "RATES":
        d["cond_energy"] = {e: moved(v) for e, v in d["cond_energy"].items()}
    else:
        d["probs"] = moved(d["probs"])


def entry(inp, vid):
    return inp["continuous_calls"].get(vid) or inp["macro_estimates"][vid]


def add_constant(c, value):
    if "by_state" in c:
        drv, table = next(iter(c["by_state"].items()))
        c["by_state"] = {drv: {s: v + value for s, v in table.items()}}
    else:
        c["base"] = c.get("base", 0.0) + value


def scale_states(c, factor):
    if "by_state" in c:
        drv, table = next(iter(c["by_state"].items()))
        c["by_state"] = {drv: {s: v * factor for s, v in table.items()}}
    else:
        c["base"] = c.get("base", 0.0) * factor


def scale_error(c, factor):
    if c.get("error", {}).get("space") == "log":
        c["error"]["sd"] *= factor
    else:
        c["sd"] *= factor


def perturbations(vid):
    def weights(d, s, x):
        return lambda i: shift_weights(i, d, s, x)

    out = [("AI bust more likely (+15 points)", weights("AI", "bear", 0.15)),
           ("AI boom more likely (+15 points)", weights("AI", "bull", 0.15)),
           ("Oil shock more likely (+15 points)", weights("ENERGY", "high", 0.15)),
           ("Cheap oil more likely (+15 points)", weights("ENERGY", "low", 0.15)),
           ("High rates more likely (+15 points)", weights("RATES", "high", 0.15)),
           ("Low rates more likely (+15 points)", weights("RATES", "low", 0.15))]
    for label, f, x in [("China demand one s.d. weaker", "CHINA", -1.0), ("China demand one s.d. stronger", "CHINA", 1.0),
                        ("Dollar one s.d. stronger", "USD", 1.0), ("Dollar one s.d. weaker", "USD", -1.0)]:
        def apply(i, f=f, x=x):
            c = entry(i, vid)
            load = c.get(f, 0.0) + (c.get("USD_RESID", 0.0) if f == "USD" else 0.0)
            add_constant(c, load * x)
        out.append((label, apply))
    out += [("Scenario values 10% lower", lambda i: scale_states(entry(i, vid), 0.9)),
            ("Scenario values 10% higher", lambda i: scale_states(entry(i, vid), 1.1)),
            ("Forecast error 25% narrower", lambda i: scale_error(entry(i, vid), 0.75)),
            ("Forecast error 25% wider", lambda i: scale_error(entry(i, vid), 1.25))]
    return out


def tornado(inp):
    probs0, m0 = run(inp)
    rows = []
    for name, (vid, unit, now, asof) in VARS.items():
        for label, apply in perturbations(vid):
            i = copy.deepcopy(inp)
            apply(i)
            probs, m = run(i)
            rows.append({"variable": name, "id": vid, "unit": unit, "assumption": label,
                         "median_before": float(np.median(m0[vid])), "median_after": float(np.median(m[vid])),
                         "median_change_pct": 100 * (float(np.median(m[vid])) / float(np.median(m0[vid])) - 1),
                         "call_pct_before": 100 * probs0.get(vid, np.nan), "call_pct_after": 100 * probs.get(vid, np.nan)})
    return pd.DataFrame(rows)


def first_flip(inp, values, apply, test):
    """First value on the grid at which the conclusion no longer holds (test returns True)."""
    for v in values:
        i = copy.deepcopy(inp)
        apply(i, v)
        probs, m = run(i)
        if test(probs, m):
            return float(v)
    return None


def reversals(inp):
    grid = lambda a, b, s: np.round(np.arange(a, b + s / 2, s), 4)  # noqa: E731
    w = lambda d, s: (lambda i, v: shift_weights(i, d, s, v - i["drivers"][d]["probs"][joint.STATES[d].index(s)]))  # noqa: E731

    def state_values(vid):
        return lambda i, v: scale_states(entry(i, vid), 1 + v / 100)

    def dollar(vid):
        return lambda i, v: add_constant(entry(i, vid), (entry(i, vid).get("USD", 0.0) + entry(i, vid).get("USD_RESID", 0.0)) * v)

    cases = [
        ("Copper ends 2027 above today (US$12,270)", "AI bust weight", grid(.25, 1.0, .05), w("AI", "bear"),
         lambda p, m: np.median(m["X5"]) < 12270, "0.25"),
        ("Copper ends 2027 above today (US$12,270)", "All copper scenario values, % change", -grid(0, 30, 1),
         state_values("X5"), lambda p, m: np.median(m["X5"]) < 12270, "0"),
        ("Brent ends 2027 below today (US$84.90)", "Oil shock weight", grid(.30, 1.0, .05), w("ENERGY", "high"),
         lambda p, m: np.median(m["E8"]) >= 84.9, "0.30"),
        ("Nickel is unlikely to touch US$17,000", "All nickel base value, % change", grid(0, 30, 1),
         state_values("X6"), lambda p, m: p["X6"] >= 0.5, "0"),
        ("Big-four capex of US$950bn or more is likelier than not", "AI bust weight", grid(.25, 1.0, .05), w("AI", "bear"),
         lambda p, m: p["A1"] < 0.5, "0.25"),
        ("Big-four capex of US$950bn or more is likelier than not", "All scenario values, % change", -grid(0, 30, 1),
         state_values("A1"), lambda p, m: p["A1"] < 0.5, "0"),
        ("Rupiah averages below Rp19,000 in 2027", "Dollar shock, standard deviations", grid(0, 10, 0.25),
         dollar("IDR"), lambda p, m: np.median(m["IDR"]) >= 19000, "0"),
        ("Rupiah averages below Rp20,000 in 2027", "Dollar shock, standard deviations", grid(0, 20, 0.5),
         dollar("IDR"), lambda p, m: np.median(m["IDR"]) >= 20000, "0"),
    ]
    rows = []
    for conclusion, assumption, values, apply, test, start in cases:
        v = first_flip(inp, values, apply, test)
        rows.append({"conclusion": conclusion, "assumption": assumption, "published_setting": start,
                     "flips_at": v if v is not None else "not within the tested range"})
    return pd.DataFrame(rows)


def equities():
    """Breakeven assumptions for the equity views, from the published tables."""
    scen = pd.read_csv(lib.RAW / "report_inputs" / "regional_scenarios.csv").set_index("region")
    garch = json.loads((lib.ROOT.parent / "data" / "models" / "garch-ranges.json").read_text(encoding="utf-8"))["results"]
    rows = []
    for region in ["Japan", "Taiwan", "Korea"]:
        r = scen.loc[region]
        probs = np.array([r.p_bull, r.p_base, r.p_bear]) / 100
        lv = np.array([r.bull, r.base, r.bear], float)
        # bear weight at which the weighted level equals today's, keeping the bull and base odds in proportion
        rest = (probs[0] * lv[0] + probs[1] * lv[1]) / (probs[0] + probs[1])
        flip = (rest - r.level_now) / (rest - lv[2])
        rows.append({"market": region, "published": f"bear {r.p_bear}%, weighted return {100 * (probs @ lv / r.level_now - 1):+.1f}%",
                     "assumption": "bear weight at which the weighted return is zero", "flips_at": f"{100 * flip:.0f}%"})
        g = {"Japan": .10, "Taiwan": .30, "Korea": .30}[region]          # base-case EPS growth, chapter text
        rows.append({"market": region, "published": f"base {r.base:,.0f} ({100 * (r.base / r.level_now - 1):+.1f}%) on EPS +{100 * g:.0f}%",
                     "assumption": "multiple change the base needs, and the change at which the price is flat",
                     "flips_at": f"needs {100 * (r.base / r.level_now / (1 + g) - 1):+.1f}%; price flat at {100 * (1 / (1 + g) - 1):+.1f}%"})
    for key, name in [("fred.SP500", "S&P 500"), ("fred.NASDAQCOM", "Nasdaq Composite"), ("ihsg", "IHSG")]:
        n = garch[key]["next12mHistVariance"]
        rows.append({"market": name, "published": f"board: {100 * n['probRise']:.0f}% chance of a rise, 1-in-10 fall {100 * (n['level']['p10'] / n['lastLevel'] - 1):+.1f}%",
                     "assumption": "drift (yearly log return) at which a rise is no longer likelier than a fall",
                     "flips_at": f"{100 * n['driftLog']:+.1f}% published; flips at 0% or below"})
    g = float(pd.read_csv(lib.RAW / "report_inputs" / "market_inputs.csv").set_index("market").loc["United States", "eps_growth_consensus"]) / 100
    jpm = pd.read_csv(lib.RAW / "report_inputs" / "jpm_valuation_ranges.csv")
    pe = float(jpm[(jpm.metric == "forward_pe") & (jpm.market == "S&P 500")].latest_printed.iloc[0])    # FactSet via J.P. Morgan AM, 11 Dec 2026
    # the forward P/E rests on 2027 earnings, so on latest full-year (2026) earnings the multiple is pe * (1 + g)
    rows.append({"market": "S&P 500", "published": f"consensus EPS growth {100 * g:.0f}%, forward P/E {pe}x on 2027 earnings, {pe * (1 + g):.1f}x on 2026 earnings",
                 "assumption": "multiple on latest full-year earnings at end-2027 that leaves the price flat",
                 "flips_at": f"{pe:.1f}x, a fall of {100 * (1 - 1 / (1 + g)):.1f}%"})
    return pd.DataFrame(rows)


def main():
    inp = joint.load_inputs()
    t = tornado(inp)
    r = reversals(inp)
    e = equities()
    lib.write_csv(t, OUT / "sensitivity_tornado.csv", float_format="%.3f")
    lib.write_csv(r, OUT / "sensitivity_reversals.csv", float_format="%.3f")
    lib.write_csv(e, OUT / "sensitivity_equities.csv")
    lib.manifest(OUT, __file__, [lib.MODEL / "v1_1" / "inputs_v11.json", lib.RAW / "report_inputs" / "regional_scenarios.csv", lib.RAW / "report_inputs" / "jpm_valuation_ranges.csv", lib.RAW / "report_inputs" / "market_inputs.csv",
                                 lib.ROOT.parent / "data" / "models" / "garch-ranges.json"],
                 {"joint_py_sha256": lib.sha256(joint.__file__)})
    pd.set_option("display.width", 220)
    top = t.assign(size=t.median_change_pct.abs()).sort_values(["variable", "size"], ascending=[True, False])
    print(top.groupby("variable").head(4)[["variable", "assumption", "median_before", "median_after", "call_pct_before",
                                           "call_pct_after"]].round(1).to_string(index=False))
    print(r.to_string(index=False))
    print(e.to_string(index=False))


if __name__ == "__main__":
    main()
