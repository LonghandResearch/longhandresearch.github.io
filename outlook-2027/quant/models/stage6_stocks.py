"""Stage 6, items 3 and 4: stock-level forward valuation for the Taiwan and Korea key stocks, and Tokyo Electron.

Item 4 (page 15 of the first edition said forward P/E and targets per stock "were not found"): for each of the five
Taiwan stocks of its key stocks table, and the five Korea stocks of the Korea table, the price-to-earnings multiple on
consensus 2026 and 2027 earnings at the close of 11 December (the first edition's price date) and of 18 December, the
growth in 2027 earnings, the mean analyst target and the multiple it implies. Consensus EPS and targets are the S&P
Global Market Intelligence figures that StockAnalysis shows on 18 to 20 December 2026. They are consensus, not
Longhand's own estimates.

Item 3 (page 11, Tokyo Electron): the first edition printed a price of 8,220 yen, a forward P/E of 14.5, a target of
14,800 and the note "looks inconsistent; check for a split". Tokyo Electron split each share into five on 1 October
2026. The script tests whether the printed price, book multiple and target are all on the post-split basis, and what
the target implies.

    python outlook-2027/quant/models/stage6_stocks.py
"""
import pandas as pd

import lib

OUT = lib.OUTPUTS / "stage6"
INPUTS = lib.RAW / "report_inputs"
STOCKS = INPUTS / "stock_consensus_2026-12-20.csv"
FACTS = INPUTS / "stage6_facts.csv"


def stocks():
    s = pd.read_csv(STOCKS, dtype={"ticker": str})
    for day in ("11dec", "18dec"):
        px = s[f"close_{day}"]
        s[f"pe_2026e_{day}"] = px / s.eps_2026e
        s[f"pe_2027e_{day}"] = px / s.eps_2027e
    s["eps_growth_2027e_check_pct"] = 100 * (s.eps_2027e / s.eps_2026e - 1)
    s["target_upside_11dec_pct"] = 100 * (s.target_mean / s.close_11dec - 1)
    s["target_upside_18dec_pct"] = 100 * (s.target_mean / s.close_18dec - 1)
    s["pe_2027e_at_target"] = s.target_mean / s.eps_2027e
    s["move_11dec_to_18dec_pct"] = 100 * (s.close_18dec / s.close_11dec - 1)
    s["target_low_vs_11dec_pct"] = 100 * (s.target_low / s.close_11dec - 1)
    s["target_high_vs_11dec_pct"] = 100 * (s.target_high / s.close_11dec - 1)
    keep = ["ticker", "name", "market", "currency", "close_11dec", "close_18dec", "eps_2025a", "eps_2026e", "eps_2027e",
            "eps_growth_2027e_pct", "pe_2026e_11dec", "pe_2027e_11dec", "pe_2026e_18dec", "pe_2027e_18dec",
            "target_mean", "target_low", "target_high", "analysts", "target_upside_11dec_pct", "target_upside_18dec_pct",
            "target_low_vs_11dec_pct", "target_high_vs_11dec_pct", "pe_2027e_at_target", "trailing_pe_18dec", "roe_pct",
            "dividend_yield_pct", "move_11dec_to_18dec_pct", "eps_note", "as_of", "source"]
    return s[keep]


def tokyo_electron():
    f = pd.read_csv(FACTS).set_index("id")["value"]
    v = lambda k: float(f[k])
    split = v("tel_split_ratio")
    rows = []

    def add(item, value, unit, note):
        rows.append({"item": item, "value": value, "unit": unit, "note": note})

    add("Price on 27 Nov, post-split", v("tel_close_27nov"), "JPY", "Printed in the first edition as 8,220")
    add("Price on 27 Nov, pre-split equivalent", v("tel_close_27nov") * split, "JPY", "Price times the split ratio")
    add("Book value per share, post-split", v("tel_bvps"), "JPY", "StockAnalysis, 19 Dec")
    add("Price to book at the 27 Nov close", v("tel_close_27nov") / v("tel_bvps"), "x",
        "The first edition printed 8.48. A pre-split price over a post-split book value would give %.1f" %
        (v("tel_close_27nov") * split / v("tel_bvps")))
    add("Price to book as printed", v("tel_fe_pb"), "x", "First edition")
    add("Trailing P/E at the 27 Nov close", v("tel_close_27nov") / v("tel_eps_ttm"), "x", "Price over last-twelve-month EPS")
    add("Printed target, pre-split equivalent", v("tel_fe_target") * split, "JPY", "14,800 times five")
    add("Printed target against the 27 Nov price", 100 * (v("tel_fe_target") / v("tel_close_27nov") - 1), "%",
        "Upside the printed target implied")
    add("Mean target on 18 Dec", v("tel_target_mean"), "JPY", "21 analysts")
    add("Printed target against the 18 Dec mean", 100 * (v("tel_fe_target") / v("tel_target_mean") - 1), "%",
        "The printed 14,800 sits just above the mean of 18 December")
    add("Mean target against the 18 Dec close", 100 * (v("tel_target_mean") / v("tel_close_18dec") - 1), "%", "")
    add("Mean target against the 11 Dec close", 100 * (v("tel_target_mean") / v("tel_close_11dec") - 1), "%", "")
    add("Lowest target against the 11 Dec close", 100 * (v("tel_target_low") / v("tel_close_11dec") - 1), "%", "")
    add("Highest target against the 11 Dec close", 100 * (v("tel_target_high") / v("tel_close_11dec") - 1), "%", "")
    for k in ("fy2027e", "fy2028e"):
        eps = v(f"tel_eps_{k}")
        yr = "year to March 2027" if k == "fy2027e" else "year to March 2028"
        add(f"P/E on {yr} EPS at the 27 Nov close", v("tel_close_27nov") / eps, "x", f"EPS {eps}")
        add(f"P/E on {yr} EPS at the 11 Dec close", v("tel_close_11dec") / eps, "x", "")
        add(f"P/E on {yr} EPS at the 18 Dec close", v("tel_close_18dec") / eps, "x", "")
        add(f"P/E on {yr} EPS at the printed target", v("tel_fe_target") / eps, "x", "What 14,800 asks the market to pay")
    add("Printed forward P/E", v("tel_fe_pe"), "x", "First edition")
    add("The vendor's own forward P/E field on 18 Dec", v("tel_vendor_forward_pe"), "x",
        "At 8,606 yen. The same field at 8,220 yen would be %.1f, so 14.5 cannot be reproduced from it today" % (v("tel_vendor_forward_pe") * v("tel_close_27nov") / v("tel_close_18dec")))
    add("Implied EPS behind the printed forward P/E", v("tel_close_27nov") / v("tel_fe_pe"), "JPY",
        "Price over 14.5. Compare year to March 2028 consensus %.2f" % v("tel_eps_fy2028e"))
    add("Printed forward P/E against year to March 2028 multiple", 100 * (v("tel_fe_pe") /
        (v("tel_close_27nov") / v("tel_eps_fy2028e")) - 1), "%", "The printed multiple is close to the two-year-ahead multiple, within 4%")
    add("Bernstein target before its revision, post-split equivalent", v("tel_cut_bernstein_from") / split, "JPY",
        "79,300 looks like a pre-split figure, so the entry mixes share bases")
    add("Bernstein target after its revision, against its pre-split equivalent before", 100 * (v("tel_cut_bernstein_to") / (v("tel_cut_bernstein_from") / split) - 1), "%",
        "The entry reads 79,300 to 16,300, which mixes share bases. On the post-split basis it is a small rise, not a cut")
    add("Targets cut in December", 2, "analysts", "SMBC Nikko (15,800 to 13,000) and Morgan Stanley (13,600 to 11,400, with a downgrade to Hold)")
    add("Return on equity", v("tel_roe"), "%", "Printed 33.8")
    return pd.DataFrame(rows)


def other_checks(s):
    f = pd.read_csv(FACTS).set_index("id")["value"]
    sch = s[s.name == "Schneider Electric"].iloc[0]
    hd = s[s.name == "HDFC Bank"].iloc[0]
    rows = [
        {"item": "Schneider: first edition's printed target", "value": float(f["schneider_fe_target"]), "unit": "EUR"},
        {"item": "Schneider: mean target on 18 Dec", "value": float(sch.target_mean), "unit": "EUR"},
        {"item": "Schneider: mean target against the printed one", "value": 100 * (float(sch.target_mean) / float(f["schneider_fe_target"]) - 1), "unit": "%"},
        {"item": "Schneider: price on 27 Nov in the first edition and in the vendor history", "value": 220.20, "unit": "EUR"},
        {"item": "HDFC Bank: P/E on the year to March 2027 at the 11 Dec close", "value": float(hd.pe_2026e_11dec), "unit": "x"},
        {"item": "HDFC Bank: P/E on the year to March 2028 at the 11 Dec close", "value": float(hd.pe_2027e_11dec), "unit": "x"},
        {"item": "HDFC Bank: price rise from 23 Oct to 4 Dec", "value": 100 * (862.10 / 692.80 - 1), "unit": "%"},
    ]
    return pd.DataFrame(rows)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    s = stocks()
    t = tokyo_electron()
    lib.write_csv(s, OUT / "stock_forward_pe.csv", float_format="%.7g")
    lib.write_csv(t, OUT / "tokyo_electron_check.csv", float_format="%.7g")
    lib.write_csv(other_checks(s.assign(name=s.name)), OUT / "other_stock_checks.csv", float_format="%.7g")
    lib.manifest(OUT, __file__, [STOCKS, FACTS])
    pd.set_option("display.width", 250)
    print(s[["name", "close_11dec", "pe_2026e_11dec", "pe_2027e_11dec", "eps_growth_2027e_pct", "target_upside_11dec_pct", "pe_2027e_at_target"]].round(1).to_string(index=False))
    print(t.round(2).to_string(index=False))


if __name__ == "__main__":
    main()
