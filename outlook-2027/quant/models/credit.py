"""Stage 2: credit conditions, past credit episodes, AI infrastructure financing and the dollar (fix F6).

Run from the repository root:
    python outlook-2027/quant/models/credit.py
"""
import numpy as np
import pandas as pd
from scipy import stats

import lib
from build_processed import fred, monthly

OUT = lib.OUTPUTS / "stage2"
INPUTS = lib.RAW / "report_inputs"


def indicators():
    rows = []

    def add(name, s, unit, since=None, note=""):
        s = s.dropna()
        if since:
            s = s[s.index >= since]
        last = s.iloc[-1]
        rows.append({"indicator": name, "value": float(last), "unit": unit, "as_of": s.index[-1].date().isoformat(),
                     "history_from": s.index[0].date().isoformat(), "percentile": 100 * float(np.mean(s <= last)),
                     "low": float(s.min()), "high": float(s.max()), "note": note})

    add("US high-yield spread (ICE BofA OAS)", fred("BAMLH0A0HYM2"), "%", note="FRED keeps about three years")
    add("US investment-grade spread (ICE BofA OAS)", fred("BAMLC0A0CM"), "%", note="FRED keeps about three years")
    add("US BBB spread", fred("BAMLC0A4CBBB"), "%", note="FRED keeps about three years")
    add("US CCC and lower spread", fred("BAMLH0A3HYC"), "%", note="FRED keeps about three years")
    add("Moody's Baa less 10-year Treasury", fred("BAA10Y"), "%")
    baa_m = monthly(fred("BAA10Y"))
    baa_m = baa_m[baa_m.index <= pd.Period("2026-11", "M")]
    rows.append({"indicator": "Baa spread, low of the last 12 complete months (monthly average)", "value": float(baa_m.iloc[-12:].min()),
                 "unit": "%", "as_of": str(baa_m.iloc[-12:].idxmin()), "history_from": "", "percentile": np.nan, "low": np.nan,
                 "high": np.nan, "note": "the episode trigger is 0.75 above this"})
    ebp = pd.read_csv(lib.RAW / "fed_excess_bond_premium.csv", parse_dates=["date"]).set_index("date")
    add("Gilchrist-Zakrajsek corporate spread", ebp.gz_spread, "%")
    add("Excess bond premium", ebp.ebp, "%")
    add("Banks tightening C&I standards, large firms (net)", fred("DRTSCILM"), "%")
    add("Banks tightening C&I standards, small firms (net)", fred("DRTSCIS"), "%")
    add("Business loan delinquency rate", fred("DRBLACBS"), "%")
    add("Business loan charge-off rate", fred("CORBLACBS"), "%")
    add("Commercial real estate loan delinquency rate", fred("DRCRELEXFACBS"), "%")
    ndfi, totl = fred("LNFACBW027NBOG"), fred("TOTLL")
    add("Bank loans to non-depository financial institutions", ndfi, "USD bn")
    share = 100 * ndfi / totl.reindex(ndfi.index)
    add("Share of bank loans that go to non-depository financial institutions", share, "%")
    year_ago = ndfi[ndfi.index <= ndfi.index[-1] - pd.Timedelta(days=364)].iloc[-1]
    rows.append({"indicator": "Growth of bank loans to non-depository financial institutions, 12 months",
                 "value": 100 * (ndfi.iloc[-1] / year_ago - 1), "unit": "%", "as_of": ndfi.index[-1].date().isoformat(),
                 "history_from": "", "percentile": np.nan, "low": np.nan, "high": np.nan, "note": "weekly H.8 data"})
    step = ndfi.diff()
    step = step[step.index >= pd.Timestamp("2026-01-01")]
    rows.append({"indicator": "Largest one-week rise in bank loans to non-depository financial institutions, 2026",
                 "value": float(step.max()), "unit": "USD bn", "as_of": step.idxmax().date().isoformat(), "history_from": "",
                 "percentile": np.nan, "low": np.nan, "high": np.nan,
                 "note": "a step this size may be a reclassification, which would overstate the 12-month growth"})
    add("US federal debt to GDP", fred("GFDEGDQ188S"), "%")
    add("US federal balance to GDP", fred("FYFSGDA188S"), "%", note="fiscal years")
    add("US federal interest outlays to GDP", fred("FYOIGDA188S"), "%", note="fiscal years; gross of interest received")
    add("Chicago Fed NFCI", fred("NFCI"), "index")
    return pd.DataFrame(rows)


ASSETS = {  # name -> (panel column, how): pct = % change, diff = change in points
    "S&P 500": ("spx_avg", "pct"), "Nasdaq Composite": ("nasdaq_eom", "pct"), "Semiconductor sales (WSTS)": ("wsts_world", "pct"),
    "Korea shares": ("shares_kr", "pct"), "TAIEX": ("taiex_eom", "pct"), "Japan shares": ("shares_jp", "pct"),
    "Indonesia shares": ("shares_id", "pct"), "China shares": ("shares_cn", "pct"), "India shares": ("shares_in", "pct"),
    "Euro area shares": ("shares_ez", "pct"), "Brent": ("brent_avg", "pct"), "Copper": ("copper", "pct"),
    "Gold": ("gold", "pct"), "Dollar (advanced economies)": ("dxy_proxy", "pct"), "USD/IDR": ("usdidr", "pct"),
    "USD/KRW": ("usdkrw", "pct"), "US 10-year yield": ("gs10", "diff"), "Fed funds rate": ("fedfunds", "diff"),
}


def episodes(panel, series, deterioration=0.75, systemic=2.0):
    """Episodes in which the monthly Baa spread stood at least 0.75 points above its low of the previous 12 months.
    Signal months within three months of each other are one episode. It starts at that 12-month low and ends at the
    highest spread reached. Episodes whose windows overlap are merged."""
    s = series[series.index >= pd.Period("1989-01", "M")]
    signal = s[(s - s.rolling(12, min_periods=12).min()) >= deterioration].index
    groups = []
    for m in signal:
        if m < pd.Period("1990-01", "M"):
            continue
        if groups and (m - groups[-1][-1]).n <= 4:
            groups[-1].append(m)
        else:
            groups.append([m])
    spans = []
    for g in groups:
        start, peak = s[g[0] - 12:g[0]].idxmin(), s[g[0]:g[-1]].idxmax()
        if spans and start <= spans[-1][1]:                   # overlapping episodes are one episode
            first, old_peak = spans[-1]
            spans[-1] = (first, old_peak if s[old_peak] >= s[peak] else peak)
        else:
            spans.append((start, peak))
    rows = []
    for start, peak in spans:
        rise = float(s[peak] - s[start])
        row = {"start": str(start), "peak": str(peak), "months": (peak - start).n, "spread_rise_pts": rise,
               "type": "systemic stress" if rise >= systemic else "credit deterioration"}
        for name, (col, how) in ASSETS.items():
            x0, x1 = panel[col].get(start), panel[col].get(peak)
            if pd.isna(x0) or pd.isna(x1):
                row[name] = np.nan
            else:
                row[name] = float(100 * (x1 / x0 - 1)) if how == "pct" else float(x1 - x0)
        rows.append(row)
    return pd.DataFrame(rows)


def financing():
    fin = pd.read_csv(OUT / "ai_capex_financing.csv", dtype={"year": str})
    c = pd.read_csv(INPUTS / "ai_commitments.csv")
    leases = c[c.item.str.startswith("Lease")].set_index("company").usd_bn
    offerings = pd.read_csv(INPUTS / "equity_offerings.csv").set_index("company").usd_bn
    name = {"MSFT": "Microsoft", "GOOGL": "Alphabet", "AMZN": "Amazon", "META": "Meta", "ORCL": "Oracle", "CRWV": "CoreWeave"}
    rows = []
    for tic, company in name.items():
        f = fin[fin.ticker == tic].set_index("year")
        t, base = f.loc["TTM"], f.loc["2023"] if "2023" in f.index else f.loc["2024"]
        num = lambda v: float(v) if pd.notna(v) else 0.0  # noqa: E731
        rows.append({
            "company": company, "quarters_to": t.quarters_to,
            "capex_bn": t.capex_usd_m / 1000, "operating_cash_flow_bn": t.ocf_usd_m / 1000,
            "free_cash_flow_bn": (t.ocf_usd_m - t.capex_usd_m) / 1000,
            "capex_to_cash_flow_pct": 100 * t.capex_usd_m / t.ocf_usd_m,
            "capex_to_cash_flow_2023_pct": 100 * base.capex_usd_m / base.ocf_usd_m,
            "debt_issued_bn": num(t.debt_issued_usd_m) / 1000,
            "net_new_debt_bn": (num(t.debt_issued_usd_m) - num(t.debt_repaid_usd_m)) / 1000,
            "stock_issued_cash_flow_bn": (num(t.equity_issued_usd_m) + num(t.pref_issued_usd_m)) / 1000,
            "equity_offerings_bn": float(offerings.get(company, np.nan)),
            "debt_bn": (t.debt_face_usd_m if pd.notna(t.debt_face_usd_m) and t.debt_face_usd_m > num(t.lt_debt_usd_m)
                        else t.lt_debt_usd_m) / 1000,
            "operating_income_to_interest": t.op_income_usd_m / t.interest_usd_m if t.interest_usd_m else np.nan,
            "leases_not_started_bn": float(leases.get(company, np.nan)),
        })
    out = pd.DataFrame(rows)
    five = out[out.company != "CoreWeave"]
    total = {"company": "Five hyperscalers", "quarters_to": ""}
    for col in ["capex_bn", "operating_cash_flow_bn", "free_cash_flow_bn", "debt_issued_bn", "net_new_debt_bn", "debt_bn",
                "leases_not_started_bn", "stock_issued_cash_flow_bn", "equity_offerings_bn"]:
        total[col] = five[col].sum()
    total["capex_to_cash_flow_pct"] = 100 * total["capex_bn"] / total["operating_cash_flow_bn"]
    total["capex_to_cash_flow_2023_pct"] = 100 * sum(
        fin[(fin.ticker == t) & (fin.year == "2023")].capex_usd_m.sum() for t in name if t != "CRWV") / sum(
        fin[(fin.ticker == t) & (fin.year == "2023")].ocf_usd_m.sum() for t in name if t != "CRWV")
    four = out[out.company.isin(["Microsoft", "Alphabet", "Amazon", "Meta"])]
    row = {"company": "The four in call A1", "quarters_to": ""}
    for col in ["capex_bn", "operating_cash_flow_bn", "free_cash_flow_bn", "debt_issued_bn", "net_new_debt_bn", "debt_bn",
                "leases_not_started_bn", "stock_issued_cash_flow_bn", "equity_offerings_bn"]:
        row[col] = four[col].sum()
    row["capex_to_cash_flow_pct"] = 100 * row["capex_bn"] / row["operating_cash_flow_bn"]
    a1 = 1000.0       # base-case 2027 capex of the four in model call A1, US$ bn
    row["cash_flow_growth_to_fund_2027_base_pct"] = 100 * (a1 / row["operating_cash_flow_bn"] - 1)
    return pd.concat([out, pd.DataFrame([total, row])], ignore_index=True)


# --- the dollar (F6) ----------------------------------------------------------
# DXY weights of the currencies whose 10-year yields the framework forecasts
DIFF_WEIGHTS = {"bund10y": 0.576 / (0.576 + 0.136), "jgb10y": 0.136 / (0.576 + 0.136)}
FRAMEWORK = {"spot": 105.5, "base": 101.0, "high": 109.0, "low": 96.0, "us10y": (4.92, 4.75), "bund10y": (3.12, 3.00),
             "jgb10y": (2.54, 2.80)}


def liquidity_fit(panel):
    """Second reading with the Fed balance sheet beside the rate gap (from 2003)."""
    walcl = monthly(fred("WALCL"))
    diff = sum(w * (panel["gs10"] - panel[c]) for c, w in DIFF_WEIGHTS.items())
    d = pd.DataFrame({"dollar": np.log(panel["dxy_proxy"]).diff(12), "diff": diff.diff(12),
                      "fed": np.log(walcl).diff(12).reindex(panel.index)}).dropna()
    d = d[d.index.month.isin([3, 6, 9, 12])]
    X = np.column_stack([np.ones(len(d)), d["diff"], d["fed"]])
    beta = np.linalg.lstsq(X, d["dollar"], rcond=None)[0]
    resid = d["dollar"] - X @ beta
    growth = 100 * (float(walcl.iloc[-1]) / float(walcl[walcl.index <= walcl.index[-1] - 12].iloc[-1]) - 1)
    return {"liq_slope_rate_gap": float(beta[1]), "liq_slope_balance_sheet": float(beta[2]),
            "liq_r_squared": float(1 - resid.var() / d["dollar"].var()), "liq_n_quarters": int(len(d)),
            "balance_sheet_growth_12m_pct": growth,
            "rate_and_liquidity_central": float(FRAMEWORK["spot"] * np.exp(
                beta[1] * _gap_change() + beta[2] * np.log1p(growth / 100)))}


def _gap_change():
    now = sum(w * (FRAMEWORK["us10y"][0] - FRAMEWORK[c][0]) for c, w in DIFF_WEIGHTS.items())
    end = sum(w * (FRAMEWORK["us10y"][1] - FRAMEWORK[c][1]) for c, w in DIFF_WEIGHTS.items())
    return end - now


def dollar(panel):
    diff = sum(w * (panel["gs10"] - panel[c]) for c, w in DIFF_WEIGHTS.items())
    d = pd.DataFrame({"dollar": np.log(panel["dxy_proxy"]).diff(12), "diff": diff.diff(12)}).dropna()
    d = d[(d.index >= pd.Period("1990-01", "M")) & d.index.month.isin([3, 6, 9, 12])]
    slope, intercept = np.polyfit(d["diff"], d["dollar"], 1)
    resid = d["dollar"] - (intercept + slope * d["diff"])
    sd = float(resid.std(ddof=2))
    now = sum(w * (FRAMEWORK["us10y"][0] - FRAMEWORK[c][0]) for c, w in DIFF_WEIGHTS.items())
    end = sum(w * (FRAMEWORK["us10y"][1] - FRAMEWORK[c][1]) for c, w in DIFF_WEIGHTS.items())
    central = FRAMEWORK["spot"] * np.exp(slope * (end - now))     # no drift term
    prob = lambda level: float(stats.norm.cdf((np.log(level / central)) / sd))  # noqa: E731
    return {
        "rate_gap_change_pts": float(end - now), "slope_log_per_pt": float(slope), "r_squared": float(1 - resid.var() / d["dollar"].var()),
        "residual_sd_12m": sd, "n_quarters": int(len(d)), "rebuilt_central": float(central),
        "range_10pct": float(central * np.exp(-1.2816 * sd)), "range_90pct": float(central * np.exp(1.2816 * sd)),
        "p_at_or_below_101": prob(101.0), "p_within_3pct_of_101": prob(101 * 1.03) - prob(101 * 0.97),
        "p_within_3pct_of_central": prob(central * 1.03) - prob(central * 0.97), "p_at_or_above_109": 1 - prob(109.0),
    }


def em_under_strong_dollar(panel, path):
    """How far each currency moves with the dollar, and what the rebuilt and high dollar cases mean for it
    against the framework's base of 101. US-dollar returns of the stances are in stage 3."""
    dollar12 = np.log(panel["dxy_proxy"]).diff(12)
    pairs = {"Taiwan": "usdtwd", "Korea": "usdkrw", "China": "usdcny", "India": "usdinr", "Japan": "usdjpy",
             "Euro area": "eurusd", "Indonesia (rupiah)": "usdidr"}
    cases = {"rebuilt 105": round(path["rate_and_liquidity_central"]), "high 109": FRAMEWORK["high"]}
    rows = []
    for market, col in pairs.items():
        fx = np.log(panel[col]).diff(12)
        if col == "eurusd":
            fx = -fx                      # express every pair as currency per dollar
        d = pd.concat([dollar12, fx], axis=1, keys=["usd", "fx"]).dropna()
        d = d[(d.index >= pd.Period("2000-01", "M")) & d.index.month.isin([3, 6, 9, 12])]
        beta = float(np.polyfit(d.usd, d.fx, 1)[0])
        row = {"market": market, "beta_to_dollar": beta, "corr": float(np.corrcoef(d.usd, d.fx)[0, 1]), "n_quarters": len(d)}
        for label, level in cases.items():
            row[f"currency_vs_dollar_at_{label.replace(' ', '_')}_pct"] = -100 * (np.exp(beta * np.log(level / FRAMEWORK["base"])) - 1)
        rows.append(row)
    return pd.DataFrame(rows)


def main():
    panel = lib.panel()
    ind = indicators()
    lib.write_csv(ind, OUT / "credit_indicators.csv", float_format="%.3f")
    spread = monthly(fred("BAA10Y"))
    ep = episodes(panel, spread)
    lib.write_csv(ep, OUT / "stress_episodes.csv", float_format="%.2f")
    med = ep.groupby("type")[list(ASSETS)].median().T
    med["episodes_deterioration"] = ep[ep.type == "credit deterioration"][list(ASSETS)].count()
    med["episodes_systemic"] = ep[ep.type == "systemic stress"][list(ASSETS)].count()
    lib.write_csv(med.rename_axis("asset").reset_index(), OUT / "stress_episode_medians.csv", float_format="%.2f")
    fin = financing()
    lib.write_csv(fin, OUT / "ai_financing_summary.csv", float_format="%.2f")
    path = {**dollar(panel), **liquidity_fit(panel)}
    lib.write_csv(pd.DataFrame([path]), OUT / "dollar_path.csv", float_format="%.4f")
    em = em_under_strong_dollar(panel, path)
    lib.write_csv(em, OUT / "em_dollar_test.csv", float_format="%.3f")
    lib.manifest(OUT, __file__, [lib.PROCESSED / "monthly_panel.csv", INPUTS / "ai_commitments.csv",
                                 OUT / "ai_capex_financing.csv", lib.RAW / "fed_excess_bond_premium.csv"],
                 {"framework_levels": FRAMEWORK})
    pd.set_option("display.width", 220)
    print(ind[["indicator", "value", "as_of", "percentile", "history_from"]].round(2).to_string(index=False))
    print(ep[["start", "peak", "spread_rise_pts", "type", "S&P 500", "Nasdaq Composite", "TAIEX", "Brent", "Dollar (advanced economies)",
              "USD/IDR", "US 10-year yield"]].round(1).to_string(index=False))
    print(med.round(1).to_string())
    print(fin.round(1).to_string(index=False))
    print({k: round(v, 3) for k, v in path.items()})
    print(em.round(2).to_string(index=False))


if __name__ == "__main__":
    main()
