"""Stage 3: one valuation and expected-return frame for eight markets (fixes F1, F5, F7, F9).

Expected total return = earnings growth, compounded with the change in the multiple, plus the dividend yield.
US-dollar return = (1 + local return) x (1 + currency return) - 1.

Two currency bases are shown for every market:
  longhand   consistent with the rebuilt dollar (DXY 105), moving each currency by its measured sensitivity;
             the yen keeps the 150 that the Japan chapter states
  banks      the median of the MUFG, OCBC and Scotiabank end-2027 forecasts used on 12 December

Run from the repository root:
    python outlook-2027/quant/models/valuation.py
"""
import csv

import numpy as np
import pandas as pd
from scipy import stats

import lib
from build_processed import shiller

OUT = lib.OUTPUTS / "stage3"
IN = lib.RAW / "report_inputs"
ACWI_US_WEIGHT = 0.6466      # MSCI ACWI factsheet, 30 Nov 2026
MARKETS = ["United States", "Japan", "Taiwan", "Korea", "China", "India", "Europe", "Indonesia"]
JPM_NAME = {"United States": "S&P 500", "Europe": "Europe"}
SERIES = {"United States": "spx_avg", "Japan": "shares_jp", "Taiwan": "taiex_eom", "Korea": "shares_kr", "China": "shares_cn",
          "India": "shares_in", "Europe": "shares_ez", "Indonesia": "shares_id"}
STANCE_ORIGINAL = {"Japan": "OW", "Taiwan": "OW", "Korea": "N", "China": "N", "India": "N", "Europe": "UW"}
STANCE_AUDIT = {**STANCE_ORIGINAL, "India": "UW", "Europe": "N"}          # updated record of 12 December (P2)


BOARD = lib.ROOT.parent / "data" / "models" / "garch-ranges.json"
BOARD_KEY = {"United States": "fred.SP500", "Indonesia": "ihsg"}


def board_results():
    import json
    return json.loads(BOARD.read_text(encoding="utf-8"))["results"]


def inputs():
    """The US and Indonesia have no scenario table. Their bear, base and bull are the range board's 10th, 50th and
    90th percentiles, with the board's own 12-month return distribution restarted at the latest close (11 Dec),
    so that every market is measured from the same week."""
    m = pd.read_csv(IN / "market_inputs.csv").set_index("market")
    res = board_results()
    for name, key in BOARD_KEY.items():
        n = res[key]["next12mHistVariance"]
        for col, q in (("bull", "p90"), ("base", "p50"), ("bear", "p10")):
            m.loc[name, col] = m.loc[name, "level_now"] * n["level"][q] / n["lastLevel"]
        m.loc[name, "published_base"] = n["level"]["p50"]
        m.loc[name, "board_start"] = n["lastLevel"]
    return m


def valuation_table(m):
    msci = pd.read_csv(lib.AUDIT / "regional_valuation_2026-11-30.csv")
    msci["market"] = msci.market.replace({"South Korea": "Korea"})
    msci = msci.set_index("market")
    jpm = pd.read_csv(IN / "jpm_valuation_ranges.csv")
    pe = jpm[jpm.metric == "forward_pe"].set_index("market")
    pb = jpm[jpm.metric == "trailing_pb"].set_index("market")
    rows = []
    for name in MARKETS:
        k, j = msci.loc[name], JPM_NAME.get(name, name)
        rows.append({
            "market": name, "pe_forward_msci_30nov": k.pe_forward, "pe_trailing_msci_30nov": k.pe_trailing,
            "earnings_yield_fwd_pct": 100 / k.pe_forward, "pb": k.pb, "roe_pct": 100 * k.pb / k.pe_trailing,
            "div_yield_pct": k.div_yield_pct,
            "pe_forward_jpm_11dec": pe.loc[j, "latest_printed"], "pe_forward_avg_15y": pe.loc[j, "average_15y"],
            "pe_forward_low_15y": pe.loc[j, "low_15y"], "pe_forward_high_15y": pe.loc[j, "high_15y"],
            "pe_position_in_range_pct": pe.loc[j, "position_in_range_pct"],
            "pb_position_in_range_pct": pb.loc[j, "position_in_range_pct"],
        })
    out = pd.DataFrame(rows)
    sh = shiller()          # the full file, from 1871
    cape = sh.spx_cape.dropna()
    tpe = (sh.spx_avg / sh.spx_eps).dropna()
    us_close = float(m.loc["United States", "level_now"])
    rebased = float(cape.iloc[-1]) * us_close / float(sh.spx_avg.dropna().iloc[-1])      # same earnings, price of the 11 Dec close
    pctl = {"cape_latest": float(cape.iloc[-1]), "cape_from": str(cape.index[0]),
            "cape_percentile": 100 * float(np.mean(cape <= cape.iloc[-1])),
            "spx_in_shiller_file": float(sh.spx_avg.dropna().iloc[-1]), "cape_at_11dec_close": rebased,
            "cape_at_11dec_close_percentile": 100 * float(np.mean(cape <= rebased)),
            "trailing_pe_latest": float(tpe.iloc[-1]), "trailing_pe_month": str(tpe.index[-1]),
            "trailing_pe_percentile": 100 * float(np.mean(tpe <= tpe.iloc[-1]))}
    return out, pctl


def fx_bases(m):
    em = pd.read_csv(lib.OUTPUTS / "stage2" / "em_dollar_test.csv").set_index("market")
    dxy = pd.read_csv(lib.OUTPUTS / "stage2" / "dollar_path.csv").iloc[0]
    move = np.log(round(dxy.rate_and_liquidity_central) / 105.5)
    beta_name = {"Europe": "Euro area", "Indonesia": "Indonesia (rupiah)"}
    rows = []
    for name in MARKETS[1:]:
        r = m.loc[name]
        beta = em.loc[beta_name.get(name, name), "beta_to_dollar"]
        per_usd = r.fx_quote != "usd_per_local"
        spot = r.fx_spot
        if name == "Japan":
            longhand = 150.0
        elif name == "Indonesia":
            longhand = 18500.0          # the framework's rupiah base (G-IDR)
        else:
            longhand = spot * np.exp(beta * move) if per_usd else spot * np.exp(-beta * move)
        ret = lambda end: 100 * ((spot / end - 1) if per_usd else (end / spot - 1))  # noqa: E731
        by_beta = spot * np.exp(beta * move) if per_usd else spot * np.exp(-beta * move)
        rows.append({"market": name, "pair": r.fx_pair, "spot_11dec": spot, "longhand_end2027": longhand,
                     "end2027_by_dollar_sensitivity": by_beta,
                     "banks_end2027": r.fx_banks, "fx_return_longhand_pct": ret(longhand),
                     "fx_return_banks_pct": ret(r.fx_banks) if np.isfinite(r.fx_banks) else np.nan,
                     "beta_to_dollar": beta})
    return pd.DataFrame(rows).set_index("market")


def returns(m, val, fx):
    rows = []
    dy = val.set_index("market").div_yield_pct
    for name in MARKETS:
        r = m.loc[name]
        price = lambda level: 100 * (level / r.level_now - 1)  # noqa: E731
        weighted = (r.p_bull * r.bull + r.p_base * r.base + r.p_bear * r.bear) / 100 if np.isfinite(r.p_base) else \
            r.base * np.exp(r.sigma ** 2 / 2)       # range board: mean of the lognormal around its median
        g_lh, g_cons = r.eps_growth_longhand, r.eps_growth_consensus
        g_used = g_lh if np.isfinite(g_lh) else g_cons
        row = {
            "market": name, "index": r["index"], "level_now": r.level_now, "base": r.base, "bull": r.bull, "bear": r.bear,
            "eps_growth_longhand_pct": g_lh, "eps_growth_consensus_pct": g_cons, "div_yield_pct": dy[name],
            "price_base_pct": price(r.base),
            "multiple_change_needed_by_base_pct": 100 * ((r.base / r.level_now) / (1 + g_used / 100) - 1),
            "eps_basis_for_base": "Longhand" if np.isfinite(g_lh) else "consensus",
            "local_return_base_pct": price(r.base) + dy[name],
            "local_return_weighted_pct": price(weighted) + dy[name],
            "local_return_bull_pct": price(r.bull) + dy[name], "local_return_bear_pct": price(r.bear) + dy[name],
            "local_return_consensus_eps_flat_multiple_pct": g_cons + dy[name],
        }
        for basis in ("longhand", "banks"):
            f = 0.0 if name == "United States" else fx.loc[name, f"fx_return_{basis}_pct"]
            if not np.isfinite(f):
                f = fx.loc[name, "fx_return_longhand_pct"]
            for case in ("base", "weighted", "bull", "bear", "consensus_eps_flat_multiple"):
                row[f"usd_{case}_{basis}_pct"] = ((1 + row[f"local_return_{case}_pct"] / 100) * (1 + f / 100) - 1) * 100
        rows.append(row)
    return pd.DataFrame(rows)


def downside(ret, fx):
    panel = lib.panel()
    ep = pd.read_csv(lib.OUTPUTS / "stage2" / "stress_episode_medians.csv").set_index("asset")
    ep_name = {"United States": "S&P 500", "Japan": "Japan shares", "Taiwan": "TAIEX", "Korea": "Korea shares",
               "China": "China shares", "India": "India shares", "Europe": "Euro area shares", "Indonesia": "Indonesia shares"}
    rows = []
    for name in MARKETS:
        s = panel[SERIES[name]].dropna()
        r12 = (s.pct_change(12) * 100).dropna()
        r12 = r12[(r12.index >= pd.Period("1990-01", "M")) & (r12.index <= pd.Period("2026-11", "M"))]
        r = ret.set_index("market").loc[name]
        rows.append({"market": name, "published_bear_price_pct": 100 * (r.bear / r.level_now - 1),
                     "one_in_20_year_fall_pct": float(np.percentile(r12, 5)),
                     "worst_12_months_pct": float(r12.min()), "history_from": str(r12.index[0]), "history_to": str(r12.index[-1]),
                     "series": SERIES[name],
                     "systemic_episode_2007_08_pct": float(ep.loc[ep_name[name], "systemic stress"]),
                     "credit_deterioration_median_pct": float(ep.loc[ep_name[name], "credit deterioration"])})
    return pd.DataFrame(rows)


def grade(stance, gap):
    return {"OW": gap > 0, "UW": gap < 0, "N": abs(gap) <= 5}[stance]


def us_case_returns(ret, m):
    """Three views of the US return in dollars, for the ACWI stand-in: our range restarted at the 11 Dec close, the
    published 3 Dec level of 7,865 held (the first edition's number), and consensus earnings at an unchanged multiple."""
    r = ret.set_index("market")
    us = m.loc["United States"]
    held = (us.published_base * np.exp(us.sigma ** 2 / 2) / us.level_now - 1) * 100 + r.loc["United States", "div_yield_pct"]
    return {"Longhand US range": r.loc["United States", "usd_weighted_longhand_pct"],
            "Published 3 Dec level held": held,
            "Consensus US earnings": r.loc["United States", "usd_consensus_eps_flat_multiple_longhand_pct"]}


def implied_multiples(m, val):
    """What each base asks of the market on 2027 earnings. J.P. Morgan's forward P/E is taken as price over 2027
    consensus earnings, so the earnings implied by it are level / P/E, and ours scale with our growth against consensus."""
    v = val.set_index("market")
    rows = []
    for name in MARKETS:
        r = m.loc[name]
        eps = r.level_now / v.loc[name, "pe_forward_jpm_11dec"]
        g_cons, g_lh = r.eps_growth_consensus / 100, r.eps_growth_longhand / 100
        rows.append({"market": name, "forward_pe_now": v.loc[name, "pe_forward_jpm_11dec"], "implied_eps_2027_consensus": eps,
                     "base": r.base, "base_pe_on_consensus_eps": r.base / eps,
                     "base_pe_on_longhand_eps": r.base / (eps * (1 + g_lh) / (1 + g_cons)) if pd.notna(g_lh) else np.nan})
    return pd.DataFrame(rows)


def stances(ret, fx, m):
    """Grade each stance against an MSCI ACWI proxy: the US weight times a US case, plus the rest at the simple
    average of the six other developed and Asian markets (the method of 12 December)."""
    r = ret.set_index("market")
    six = list(STANCE_ORIGINAL)
    us_cases = us_case_returns(ret, m)
    rows = []
    for basis in ("longhand", "banks"):
        rest = float(r.loc[six, f"usd_weighted_{basis}_pct"].mean())
        for case, us in us_cases.items():
            acwi = ACWI_US_WEIGHT * us + (1 - ACWI_US_WEIGHT) * rest
            for name in six:
                usd = r.loc[name, f"usd_weighted_{basis}_pct"]
                gap = usd - acwi
                local = r.loc[name, "local_return_weighted_pct"]
                need = 100 * ((1 + acwi / 100) / (1 + local / 100) - 1)     # currency return that matches ACWI
                rows.append({"fx_basis": basis, "us_case": case, "market": name, "usd_return_pct": usd, "acwi_pct": acwi,
                             "gap_pts": gap, "original_stance": STANCE_ORIGINAL[name],
                             "original_right": grade(STANCE_ORIGINAL[name], gap),
                             "updated_stance_12dec": STANCE_AUDIT[name], "updated_right": grade(STANCE_AUDIT[name], gap),
                             "fx_return_that_matches_acwi_pct": need})
    return pd.DataFrame(rows)


def overweight_breaks(ret, fx, m, st):
    """Fix for the invalidation levels: the bear weight at which an overweight stops beating the ACWI stand-in, taking
    probability from the bull and base cases in proportion. The stand-in is held at its value under today's odds."""
    r = ret.set_index("market")
    rows = []
    for name in ("Japan", "Taiwan"):
        sc = m.loc[name]
        f = {"longhand": fx.loc[name, "fx_return_longhand_pct"], "banks": fx.loc[name, "fx_return_banks_pct"]}
        for (basis, case), g in st[st.market == name].groupby(["fx_basis", "us_case"]):
            acwi = float(g.acwi_pct.iloc[0])
            found = None
            for wb in np.arange(sc.p_bear, 100.01, 0.5):
                rest = (100 - wb) / (100 - sc.p_bear)
                level = (sc.p_bull * rest * sc.bull + sc.p_base * rest * sc.base + wb * sc.bear) / 100
                local = (level / sc.level_now - 1) * 100 + r.loc[name, "div_yield_pct"]
                usd = ((1 + local / 100) * (1 + f[basis] / 100) - 1) * 100
                if usd <= acwi:
                    found = float(wb)
                    break
            rows.append({"market": name, "fx_basis": basis, "us_case": case, "stated_bear_pct": sc.p_bear,
                         "bear_weight_that_breaks_overweight_pct": found})
    return pd.DataFrame(rows)


def break_levels(ret, m, st):
    """The currency level at which a stance stops being right, on our currency base: Japan's overweight stops beating
    the ACWI stand-in, and the euro area's neutral falls more than 5 points behind it. Local return held at its weighted value."""
    r = ret.set_index("market")
    rows = []
    for name, th, what in (("Japan", 0.0, "overweight stops beating the stand-in"),
                           ("Europe", -5.0, "neutral falls 5 points behind the stand-in")):
        sc = m.loc[name]
        for case, g in st[(st.market == name) & (st.fx_basis == "longhand")].groupby("us_case"):
            acwi = float(g.acwi_pct.iloc[0])
            f = (1 + (acwi + th) / 100) / (1 + r.loc[name, "local_return_weighted_pct"] / 100) - 1
            level = sc.fx_spot / (1 + f) if sc.fx_quote == "local_per_usd" else sc.fx_spot * (1 + f)
            rows.append({"market": name, "pair": sc.fx_pair, "us_case": case, "spot_11dec": sc.fx_spot, "stance_breaks": what,
                         "level_at_end_2027": level})
    return pd.DataFrame(rows)


def brent_basis():
    """F5: compare like with like. Longhand's level is the ICE front-month close; the average is a straight path
    from the 11 December close to it (an assumption); EIA figures are spot."""
    spot_now, end = 84.90, 76.0
    path_avg = float(np.mean(spot_now + (end - spot_now) * np.arange(1, 13) / 12))
    spot = pd.read_csv(lib.RAW / "fred_DCOILBRENTEU.csv").dropna().iloc[-1]
    return pd.DataFrame([
        {"basis": f"latest print ({spot.iloc[0]})", "longhand_usd": spot_now, "eia_usd": float(spot.iloc[1]),
         "eia_measure": "EIA daily spot via FRED against the ICE front-month of 11 Dec, so the dates differ"},
        {"basis": "end of 2027", "longhand_usd": end, "eia_usd": 76.94, "eia_measure": "Q4 2027 average, spot"},
        {"basis": "2027 average", "longhand_usd": path_avg, "eia_usd": 85.00, "eia_measure": "2027 average, spot"},
    ])


def indonesia_budget():
    """F9: the 2027 budget's own sensitivities, applied to three price cases. Rp trillion."""
    k = pd.read_csv(IN / "indonesia_budget.csv").set_index("item").value
    deficit, pct = k["deficit_rp_tn"], k["deficit_pct_gdp"]
    gdp = deficit / (pct / 100)
    path_avg = float(brent_basis().set_index("basis").loc["2027 average", "longhand_usd"])
    cases = [("Budget assumptions", k["icp_usd"], k["rupiah_per_usd"], k["sbn10y_pct"]),
             ("Longhand path: oil on the straight line, rupiah 18,500", path_avg, 18500, k["sbn10y_market_pct"]),
             ("EIA 2027 average: oil $85, rupiah 18,500", 85.0, 18500, k["sbn10y_market_pct"]),
             ("Stress: oil $100, rupiah 20,000, yield 1 point above market", 100.0, 20000, k["sbn10y_market_pct"] + 1)]
    rows = []
    for label, oil, idr, y in cases:
        parts = ((oil - k["icp_usd"]) * k["deficit_per_usd_icp_rp_tn"],
                 (idr - k["rupiah_per_usd"]) / 100 * k["deficit_per_100_rupiah_rp_tn"],
                 (y - k["sbn10y_pct"]) / 0.1 * k["deficit_per_0p1_yield_rp_tn"])
        extra = sum(parts)
        rows.append({"case": label, "oil_usd": oil, "rupiah": idr, "sbn10y_pct": y, "extra_deficit_rp_tn": extra,
                     "from_oil_rp_tn": parts[0], "from_rupiah_rp_tn": parts[1], "from_yield_rp_tn": parts[2],
                     "deficit_rp_tn": deficit + extra, "deficit_pct_gdp": 100 * (deficit + extra) / gdp,
                     "above_3pct_cap": bool(100 * (deficit + extra) / gdp > 3.0)})
    return pd.DataFrame(rows)


def rupiah_stress(ret):
    """F9: what a rupiah of 20,000 does to a US-dollar investor in the IHSG."""
    r = ret.set_index("market").loc["Indonesia"]
    ep = pd.read_csv(lib.OUTPUTS / "stage2" / "stress_episode_medians.csv").set_index("asset")
    fx = 18423 / 20000 - 1
    em = pd.read_csv(lib.OUTPUTS / "stage2" / "em_dollar_test.csv").set_index("market")
    dxy = round(pd.read_csv(lib.OUTPUTS / "stage2" / "dollar_path.csv").iloc[0].rate_and_liquidity_central)
    at105 = 18500 * np.exp(em.loc["Indonesia (rupiah)", "beta_to_dollar"] * np.log(dxy / 101))     # framework base 18,500 was set with DXY 101
    rows = [{"equity_case": f"Range board weighted case, rupiah at {at105:,.0f} (framework base of 18,500 moved to DXY {dxy})",
             "local_return_pct": r.local_return_weighted_pct, "rupiah": at105,
             "usd_return_pct": ((1 + r.local_return_weighted_pct / 100) * (18423 / at105) - 1) * 100}]
    for label, local in [("Range board bear case (1 in 10)", r.local_return_bear_pct),
                         ("Credit deterioration, median past episode, with dividend",
                          float(ep.loc["Indonesia shares", "credit deterioration"]) + r.div_yield_pct),
                         ("2007 to 2008 repeat, with dividend",
                          float(ep.loc["Indonesia shares", "systemic stress"]) + r.div_yield_pct)]:
        rows.append({"equity_case": label, "local_return_pct": local, "rupiah": 20000,
                     "usd_return_pct": ((1 + local / 100) * (1 + fx) - 1) * 100})
    return pd.DataFrame(rows)


def new_calls(m):
    """F1: US and IHSG price calls, added beside the frozen original. Levels are the range board's median, 10th
    and 90th percentiles; the odds of a ±5% band follow from its spread."""
    path = lib.AUDIT / "forecast_register_additions.csv"
    with open(lib.AUDIT / "forecast_register_original.csv", encoding="utf-8", newline="") as fh:
        cols = next(csv.reader(fh))
    rows = []
    for fid, name, label in [("R2-US", "United States", "S&P 500"), ("R2-ID", "Indonesia", "IHSG")]:
        r = m.loc[name]
        odds = int(round((2 * stats.norm.cdf(np.log(1.05) / r.sigma) - 1) * 20) * 5)
        row = dict.fromkeys(cols, "")
        row.update(forecast_id=fid, series="R2 (second revision)", register_version="R2",
                   publication_date="2026-12-19 (drafted 14 Dec, restarted at the 11 Dec close; not yet published)",
                   forecast_variable=f"{label} end-2027", event_definition=f"31 Dec 2027 close within ±5% of base {r.base:,.0f}",
                   horizon_end="2027-12-31", probability_pct=odds, expected_value_p50=f"{r.base:.0f}",
                   p10=f"{r.bear:.0f}", p90=f"{r.bull:.0f}", unit_note=f"11 Dec 2026 close: {r.level_now:,.2f}",
                   data_source="IDX" if fid == "R2-ID" else "S&P Dow Jones Indices close",
                   evaluation_date="first official print after 2027-12-31", label="model-derived (historical dispersion)",
                   status="draft, awaiting publication",
                   notes="RPT-030 range board restarted at the 11 Dec close: median base, 10th percentile bear, 90th percentile bull")
        rows.append(row)
    with open(path, "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=cols, lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    return pd.DataFrame(rows)[["forecast_id", "event_definition", "probability_pct", "p10", "p90"]]


def main():
    m = inputs()
    val, pctl = valuation_table(m)
    fx = fx_bases(m)
    ret = returns(m, val, fx)
    down = downside(ret, fx)
    st = stances(ret, fx, m)
    breaks = overweight_breaks(ret, fx, m, st)
    lib.write_csv(breaks, OUT / "overweight_break_bear_weight.csv", float_format="%.1f")
    brent = brent_basis()
    budget = indonesia_budget()
    lib.write_csv(pd.DataFrame([{"us_case": k, "usd_return_pct": v} for k, v in us_case_returns(ret, m).items()]),
                  OUT / "us_cases.csv", float_format="%.1f")
    lib.write_csv(implied_multiples(m, val), OUT / "implied_multiples_at_base.csv", float_format="%.2f")
    lib.write_csv(break_levels(ret, m, st), OUT / "stance_break_levels.csv", float_format="%.3f")
    lib.write_csv(val, OUT / "valuation_table.csv", float_format="%.3f")
    lib.write_csv(pd.DataFrame([pctl]), OUT / "us_valuation_percentiles.csv", float_format="%.2f")
    lib.write_csv(fx.reset_index(), OUT / "fx_bases.csv", float_format="%.4f")
    lib.write_csv(ret, OUT / "expected_returns.csv", float_format="%.2f")
    lib.write_csv(down, OUT / "downside.csv", float_format="%.1f")
    lib.write_csv(st, OUT / "stance_test.csv", float_format="%.2f")
    lib.write_csv(brent, OUT / "brent_basis.csv", float_format="%.2f")
    lib.write_csv(budget, OUT / "indonesia_budget_stress.csv", float_format="%.2f")
    rupiah = rupiah_stress(ret)
    lib.write_csv(rupiah, OUT / "indonesia_rupiah_stress.csv", float_format="%.2f")
    calls = new_calls(m)
    lib.manifest(OUT, __file__, [lib.RAW / "fred_DCOILBRENTEU.csv", IN / "market_inputs.csv", IN / "jpm_valuation_ranges.csv", IN / "indonesia_budget.csv",
                                 lib.AUDIT / "regional_valuation_2026-11-30.csv", lib.PROCESSED / "monthly_panel.csv",
                                 lib.OUTPUTS / "stage2" / "em_dollar_test.csv", lib.OUTPUTS / "stage2" / "dollar_path.csv",
                                 lib.OUTPUTS / "stage2" / "stress_episode_medians.csv"])
    pd.set_option("display.width", 240)
    print(val.round(1).to_string(index=False))
    print(pctl)
    print(fx.round(3).to_string())
    print(ret[["market", "price_base_pct", "multiple_change_needed_by_base_pct", "local_return_weighted_pct",
               "local_return_consensus_eps_flat_multiple_pct", "usd_weighted_longhand_pct", "usd_weighted_banks_pct",
               "usd_bear_longhand_pct"]].round(1).to_string(index=False))
    print(down.round(1).to_string(index=False))
    print(st[["fx_basis", "us_case", "market", "gap_pts", "original_stance", "original_right", "updated_stance_12dec",
              "updated_right", "fx_return_that_matches_acwi_pct"]].round(1).to_string(index=False))
    print(breaks.to_string(index=False))
    print(brent.round(2).to_string(index=False))
    print(budget.round(2).to_string(index=False))
    print(rupiah.round(2).to_string(index=False))
    print(calls.to_string(index=False))


if __name__ == "__main__":
    main()
