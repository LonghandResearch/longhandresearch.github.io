"""Stage 1.2: what the data says about the dependencies the model assumes or ignores.

All pair tests use 12-month changes sampled at quarter ends (overlapping by three quarters), with a moving
block bootstrap (8 quarters) for the 95% interval. A pair counts as reliable only if the interval excludes
zero and the sign is the same before and after 2013. Stress quarters are those in the top fifth of the
Chicago Fed NFCI since 1990, or inside an NBER recession.

Run from the repository root:
    python outlook-2027/quant/models/correlations.py
"""
import csv
import io
import zipfile

import numpy as np
import pandas as pd

import lib

OUT = lib.OUTPUTS / "stage1"
SPLIT = pd.Period("2013-01", "M")
BLOCK, N_BOOT = 8, 4000


def transforms(panel):
    d = pd.DataFrame(index=panel.index)
    log12 = lambda s: np.log(s).diff(12)  # noqa: E731
    d["china_demand"] = panel["china_cli"].diff(12)
    d["semis_sales"] = log12(panel["wsts_world"].rolling(3).mean())
    d["brent"] = log12(panel["brent_avg"])
    d["fed_funds"] = panel["fedfunds"].diff(12)
    d["us10y"] = panel["gs10"].diff(12)
    d["dollar"] = log12(panel["dxy_proxy"])
    d["copper"] = log12(panel["copper"])
    d["nickel"] = log12(panel["nickel"])
    d["aluminium"] = log12(panel["aluminium"])
    d["palm_oil"] = log12(panel["palm_oil"])
    d["gold"] = log12(panel["gold"])
    em = [log12(panel[c]) for c in ["usdidr", "usdinr", "usdkrw", "usdtwd", "usdcny"]]
    d["em_fx_per_usd"] = pd.concat(em, axis=1).mean(axis=1, skipna=False)
    d["us_inflation_change"] = (panel["cpi_us"].pct_change(12) * 100).diff(12)
    d["euro_inflation_change"] = (panel["hicp_ez"].pct_change(12) * 100).diff(12)
    d["ecb_rate"] = panel["ecb_dfr_eom"].diff(12)
    d["oni"] = panel["oni"]
    return d


def capex_growth():
    """Year-on-year growth of trailing four-quarter capex of the five large AI spenders with long histories."""
    c = pd.read_csv(lib.PROCESSED / "capex_quarterly.csv")
    c = c[c.ticker.isin(["MSFT", "GOOGL", "AMZN", "META", "ORCL"])]
    w = c.pivot_table(index="calendar_quarter", columns="ticker", values="capex_usd_m")
    w.index = pd.PeriodIndex(w.index, freq="Q")
    total = w.dropna().sum(axis=1)
    ttm = total.rolling(4).sum()
    g = np.log(ttm).diff(4).dropna()
    g.index = g.index.asfreq("M", "end")
    return g, total


def block_ci(x, y, rng):
    n = len(x)
    if n < 2 * BLOCK:
        return np.nan, np.nan
    starts = rng.integers(0, n - BLOCK + 1, size=(N_BOOT, int(np.ceil(n / BLOCK))))
    idx = (starts[:, :, None] + np.arange(BLOCK)).reshape(N_BOOT, -1)[:, :n]
    xs, ys = x[idx], y[idx]
    xs = xs - xs.mean(axis=1, keepdims=True)
    ys = ys - ys.mean(axis=1, keepdims=True)
    r = (xs * ys).sum(axis=1) / np.sqrt((xs ** 2).sum(axis=1) * (ys ** 2).sum(axis=1))
    return np.nanpercentile(r, 2.5), np.nanpercentile(r, 97.5)


def corr(a, b):
    return float(np.corrcoef(a, b)[0, 1]) if len(a) >= 8 and np.std(a) > 0 and np.std(b) > 0 else np.nan


def pair(d, a, b, stress, rng, lag=0, label=None):
    j = pd.concat([d[a], d[b].shift(-lag)], axis=1, keys=["a", "b"]).dropna()
    j = j[j.index.month.isin([3, 6, 9, 12]) & (j.index >= pd.Period("1990-01", "M"))]
    x, y = j.a.to_numpy(), j.b.to_numpy()
    lo, hi = block_ci(x, y, rng)
    early, late = j[j.index < SPLIT], j[j.index >= SPLIT]
    s = j[j.index.isin(stress)]
    r, r1, r2 = corr(x, y), corr(early.a, early.b), corr(late.a, late.b)
    reliable = bool(np.isfinite(lo) and (lo > 0 or hi < 0) and np.isfinite(r1) and np.isfinite(r2)
                    and np.sign(r1) == np.sign(r2))
    slope = float(np.polyfit(x, y, 1)[0]) if len(x) >= 8 else np.nan
    return {"pair": label or f"{a} / {b}", "x": a, "y": b, "lead_months": lag, "n_quarters": len(j),
            "first": str(j.index.min()), "last": str(j.index.max()), "corr": r, "ci_lo": lo, "ci_hi": hi,
            "corr_before_2013": r1, "corr_2013_on": r2, "corr_stress": corr(s.a, s.b), "n_stress": len(s),
            "corr_calm": corr(*[j[~j.index.isin(stress)][k] for k in ("a", "b")]), "slope": slope, "reliable": reliable}


def stress_months(panel):
    nfci = panel["nfci"][panel.index >= pd.Period("1990-01", "M")].dropna()
    high = nfci[nfci >= nfci.quantile(0.8)].index
    rec = panel.index[(panel["usrec"] == 1) & (panel.index >= pd.Period("1990-01", "M"))]
    return high.union(rec)


def palm_supply():
    """Indonesia plus Malaysia palm oil output by USDA market year, as a deviation from its trailing 5-year trend."""
    with zipfile.ZipFile(lib.RAW / "usda_psd_oilseeds.zip") as z:
        rows = csv.DictReader(io.TextIOWrapper(z.open("psd_oilseeds.csv"), encoding="utf-8-sig"))
        prod = {}
        for r in rows:
            if (r["Commodity_Description"] == "Oil, Palm" and r["Attribute_Description"] == "Production"
                    and r["Country_Name"] in ("Indonesia", "Malaysia")):
                y = int(r["Market_Year"])
                prod[y] = prod.get(y, 0.0) + float(r["Value"])
    s = pd.Series(prod).sort_index()
    growth = np.log(s).diff()
    return s, growth - growth.shift(1).rolling(5).mean()


def main():
    panel = lib.panel()
    d = transforms(panel)
    stress = stress_months(panel)
    rng = np.random.default_rng(lib.SEED)
    capex, capex_q = capex_growth()
    d["ai_capex"] = capex.reindex(d.index)

    tests = [
        ("China demand / copper", "china_demand", "copper", 0), ("China demand / aluminium", "china_demand", "aluminium", 0),
        ("China demand / nickel", "china_demand", "nickel", 0),
        ("China demand / copper, 6 months later", "china_demand", "copper", 6),
        ("China demand / semiconductor sales", "china_demand", "semis_sales", 0),
        ("China demand / semiconductor sales, 6 months later", "china_demand", "semis_sales", 6),
        ("Oil / US inflation", "brent", "us_inflation_change", 0), ("Oil / euro-area inflation", "brent", "euro_inflation_change", 0),
        ("Oil / Fed funds", "brent", "fed_funds", 0), ("Oil / Fed funds, 6 months later", "brent", "fed_funds", 6),
        ("Oil / ECB rate, 6 months later", "brent", "ecb_rate", 6),
        ("AI capex / semiconductor sales", "ai_capex", "semis_sales", 0),
        ("AI capex / semiconductor sales, 6 months later", "ai_capex", "semis_sales", 6),
        ("US 10Y / dollar", "us10y", "dollar", 0), ("Fed funds / dollar", "fed_funds", "dollar", 0),
        ("Dollar / EM currencies per USD", "dollar", "em_fx_per_usd", 0), ("US 10Y / EM currencies per USD", "us10y", "em_fx_per_usd", 0),
        ("Dollar / copper", "dollar", "copper", 0), ("Dollar / gold", "dollar", "gold", 0), ("Dollar / oil", "dollar", "brent", 0),
    ]
    rows = [pair(d, a, b, stress, rng, lag, label) for label, a, b, lag in tests]

    # factor pairs: the proxies the simulation's factors stand for
    factors = {"AI": "semis_sales", "AI_capex": "ai_capex", "ENERGY": "brent", "RATES": "fed_funds",
               "CHINA": "china_demand", "USD": "dollar", "ELNINO": "oni"}
    names = ["AI", "AI_capex", "ENERGY", "RATES", "CHINA", "USD", "ELNINO"]
    frows = []
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            if a.startswith("AI") and b.startswith("AI"):
                continue
            r = pair(d, factors[a], factors[b], stress, rng, 0, f"{a} / {b}")
            r.update(factor_a=a, factor_b=b)
            frows.append(r)

    # co-movement of metals and palm oil left after China demand, the dollar and oil
    com = ["copper", "aluminium", "nickel", "palm_oil"]
    j = d[com + ["china_demand", "dollar", "brent"]].dropna()
    j = j[j.index.month.isin([3, 6, 9, 12]) & (j.index >= pd.Period("1990-01", "M"))]
    X = np.column_stack([np.ones(len(j)), j[["china_demand", "dollar", "brent"]]])
    resid = j[com] - X @ np.linalg.lstsq(X, j[com].to_numpy(), rcond=None)[0]
    res_all = resid.corr()
    res_stress = resid[resid.index.isin(stress)].corr()
    rc = []
    for i, a in enumerate(com):
        for b in com[i + 1:]:
            lo, hi = block_ci(resid[a].to_numpy(), resid[b].to_numpy(), rng)
            rc.append({"a": a, "b": b, "residual_corr": res_all.loc[a, b], "ci_lo": lo, "ci_hi": hi,
                       "residual_corr_stress": res_stress.loc[a, b], "n": len(resid), "reliable": bool(lo > 0 or hi < 0)})

    # El Nino and palm oil supply: ONI in the Dec-Feb season against output in the market year starting that October
    supply, dev = palm_supply()
    elnino = []
    oni = panel["oni"].dropna()
    for lead in (0, 1, 2):
        x = pd.Series({y: oni.get(pd.Period(f"{y - lead}-12", "M")) for y in dev.index}, dtype=float)
        k = pd.concat([x, dev], axis=1, keys=["oni", "dev"]).dropna()
        k = k[k.index >= 1980]
        lo, hi = block_ci(k.oni.to_numpy(), k.dev.to_numpy(), rng)
        elnino.append({"oni_december_years_before_market_year_start": lead, "n_years": len(k), "corr": corr(k.oni, k.dev),
                       "ci_lo": lo, "ci_hi": hi, "slope_pct_output_per_degree": 100 * np.polyfit(k.oni, k.dev, 1)[0],
                       "first_year": int(k.index.min()), "last_year": int(k.index.max())})

    # capex and how it is paid for
    c = pd.read_csv(lib.PROCESSED / "capex_quarterly.csv")
    fin = []
    for tic in ["MSFT", "GOOGL", "AMZN", "META", "ORCL", "CRWV"]:
        g = c[c.ticker == tic].copy()
        g.index = pd.PeriodIndex(g.calendar_quarter, freq="Q")
        g = g[~g.index.duplicated(keep="last")].sort_index()
        for col in [c for c in g.columns if c.endswith("_usd_m")]:
            g[col] = pd.to_numeric(g[col], errors="coerce")
        for year in (2022, 2023, 2024, 2025, "TTM"):
            sel = g.iloc[-4:] if year == "TTM" else g[g.index.year == year]
            # a balance-sheet item older than five quarters is stale and left blank
            if len(sel) < 4:
                continue
            tot = sel[["capex_usd_m", "ocf_usd_m", "debt_issued_usd_m", "debt_repaid_usd_m", "interest_usd_m",
                       "op_income_usd_m", "equity_issued_usd_m", "pref_issued_usd_m", "customer_deposits_usd_m"]].sum(min_count=1)
            last = g[g.index <= sel.index.max()]
            def stock(k):
                v = last[k].dropna()
                return v.iloc[-1] if len(v) and v.index[-1] >= sel.index.max() - 2 else np.nan
            stock_date = lambda k: str(last[k].dropna().index[-1]) if last[k].notna().any() else ""  # noqa: E731
            fin.append({"ticker": tic, "year": str(year), "quarters_to": str(sel.index.max()), **tot.to_dict(),
                        "capex_to_ocf": tot.capex_usd_m / tot.ocf_usd_m if tot.ocf_usd_m else np.nan,
                        "debt_issued_to_capex": tot.debt_issued_usd_m / tot.capex_usd_m,
                        "interest_cover": tot.op_income_usd_m / tot.interest_usd_m if tot.interest_usd_m else np.nan,
                        "lt_debt_usd_m": stock("lt_debt_usd_m"), "lt_debt_as_of": stock_date("lt_debt_usd_m"),
                        **{k: stock(k) for k in ["debt_current_usd_m", "debt_face_usd_m", "due_12m_usd_m", "due_y2_usd_m",
                                                 "due_y3_usd_m", "due_y4_usd_m", "due_y5_usd_m", "purchase_oblig_usd_m"]},
                        "lease_liab_usd_m": stock("lease_liab_usd_m"), "cash_usd_m": stock("cash_usd_m"),
                        "st_invest_usd_m": stock("st_invest_usd_m")})

    lib.write_csv(pd.DataFrame(rows), OUT / "correlation_pairs.csv", float_format="%.3f")
    lib.write_csv(pd.DataFrame(frows), OUT / "correlation_factor_pairs.csv", float_format="%.3f")
    lib.write_csv(pd.DataFrame(rc), OUT / "correlation_commodity_residuals.csv", float_format="%.3f")
    lib.write_csv(pd.DataFrame(elnino), OUT / "correlation_elnino_palm.csv", float_format="%.3f")
    lib.write_csv(pd.DataFrame(fin), lib.OUTPUTS / "stage2" / "ai_capex_financing.csv", float_format="%.3f")
    lib.manifest(OUT, __file__, [lib.PROCESSED / "monthly_panel.csv", lib.PROCESSED / "capex_quarterly.csv",
                                 lib.RAW / "usda_psd_oilseeds.zip"], {"block_quarters": BLOCK, "bootstrap": N_BOOT})
    pd.set_option("display.width", 220)
    cols = ["pair", "n_quarters", "corr", "ci_lo", "ci_hi", "corr_before_2013", "corr_2013_on", "corr_stress", "reliable"]
    print(pd.DataFrame(rows)[cols].round(2).to_string(index=False))
    print(pd.DataFrame(frows)[cols].round(2).to_string(index=False))
    print(pd.DataFrame(rc).round(2).to_string(index=False))
    print(pd.DataFrame(elnino).round(2).to_string(index=False))


if __name__ == "__main__":
    main()
