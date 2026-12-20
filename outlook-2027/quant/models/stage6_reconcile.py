"""Stage 6, fix F10: reconcile the number mismatches between chapters of the first edition, and say which the revised
book already fixed.

Each row sets a figure as the first edition printed it beside the figure the model, the register or a primary page gives,
and reports whether the printed figure is still in the revised book's markdown sources.

    python outlook-2027/quant/models/stage6_reconcile.py
"""
import json
import re

import numpy as np
import pandas as pd

import lib

OUT = lib.OUTPUTS / "stage6"
BOOK = lib.ROOT.parent / "book"
FACTS = lib.RAW / "report_inputs" / "stage6_facts.csv"
BI = lib.RAW / "report_inputs" / "bi_rate_decisions_2026.csv"
REG = lib.AUDIT / "forecast_register_original.csv"
EST = lib.MODEL / "v1_1" / "outputs" / "estimates_v11.csv"
INPUTS = lib.MODEL / "inputs.json"

# First edition page 35, FX table: pair, 11 Dec, end-2025 (ECB reference rates), printed label and its sign
FX_TABLE = [("EUR/USD", 1.0766, 1.1750, "Euro", -8.4), ("USD/JPY", 161.40, 156.67, "Yen", -3.0), ("USD/CNY", 6.684, 7.001, "Yuan", 4.5),
            ("USD/KRW", 1325, 1444, "Won", 8.2), ("USD/INR", 92.60, 89.87, "Rupee", -3.0), ("USD/IDR", 18423, 16782, "Rupiah", -8.9)]


def book_text():
    return {p.name: p.read_text(encoding="utf-8") for p in sorted((BOOK / "md").glob("n0*.md"))}


def in_book(text, needle):
    hits = [f"{name}" for name, t in text.items() if needle in t]
    return ", ".join(hits) if hits else "no"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    text = book_text()
    facts = pd.read_csv(FACTS).set_index("id")["value"]
    reg = pd.read_csv(REG).set_index("forecast_id")
    est = pd.read_csv(EST).set_index("id")
    inp = json.loads(INPUTS.read_text(encoding="utf-8"))
    rows = []

    def add(item, location, printed, check, unit, source, still, verdict):
        gap = None if (printed is None or check is None) else check - printed
        rows.append({"item": item, "first_edition_location": location, "printed": printed, "check_value": check, "gap": gap,
                     "unit": unit, "check_source": source, "printed_text_still_in_revised_book": still, "verdict": verdict})

    # A1: big-four capex
    a1 = reg.loc["A1"]
    add("A1 big-four capex, model centre", "pages 54 and 55, key figure", 985, float(a1.expected_value_p50), "USD bn",
        "Register median (frozen), v1.0 run", in_book(text, "$985bn"), "Printed figure is not the median. It is the simulated mean (986.6) rounded to the nearest 5. The scorecard prints the median, 993")
    add("A1 big-four capex, simulated mean", "page 54", 985, float(est.loc["A1", "mean_v10"]), "USD bn", "estimates_v11.csv, mean under v1.0", in_book(text, "$985bn"),
        "The mean is 986.6, so 985 is within rounding of the mean")
    base_state = inp["continuous_calls"]["A1"]["by_state"]["AI"]["base"]
    add("A1 big-four capex, base state input", "page 48, input register", 1000, float(base_state), "USD bn", "inputs.json, AI base state", in_book(text, "$1,000bn"),
        "A third reading: the input for the base AI state. Three figures (985, 993, 1,000) describe three statistics, a mean, a median and a scenario input")
    add("A1 analyst sum, press-reported", "pages 54 and 88", 935, 934, "USD bn", "First edition page 88 prints the sum as 934, page 54 and the chart as 935 (the chart's own bars sum to 936)", in_book(text, "$935bn"),
        "Rounding. The four 2027 bars in the chart sum to 936 (208+285+257+186)")
    add("A1 probability in chart note", "page 55 chart note", 60, float(a1.probability_pct), "%", "Register (frozen) and scorecard", "no (chart corrected to 65%)",
        "Fixed in the revised book (charts.json trace). The chart note said 60%")
    # Charts of pages 52 and 55
    charts = json.loads((BOOK / "charts.json").read_text(encoding="utf-8"))["charts"]
    solar = charts["f-052-026"]["panels"][0]["series"][0]["values"]
    storage = charts["f-052-026"]["panels"][1]["series"][0]["values"]
    add("Solar, Longhand 2027 bar", "page 52 chart", 630, float(solar[3]), "GW DC", "Revised charts.json, matches the register median 642 and the text 640", "no (chart corrected)",
        "Fixed in the revised book. The first edition drew 630 against a text and input of 640")
    add("Storage, Longhand 2027 bar", "page 52 chart", 215, float(storage[3]), "GW", "Revised charts.json, matches the text 222", "no (chart corrected)",
        "Fixed in the revised book. The first edition drew 215 against a text and input of 222")
    add("Solar 2026 bar against BNEF's own figure", "page 52 chart and revised chart f-052-026", float(solar[1]), float(facts["bnef_solar_2026"]), "GW DC",
        "BNEF public article, 8 Jul 2026", "yes: the 2026 bar is 584", "NOT FIXED. The grey 2026 bar (584) and the light grey 2027 bar (618) are client-report figures that only the press carries. BNEF's own page gives 640 for 2026. Do not just overwrite the 2026 bar: 640 followed by 618 would draw a fall in 2027 under a title that says solar recovers. Label the vintage of each bar")
    add("Storage 2026 bar against BNEF", "page 52 chart", float(storage[1]), float(facts["bnef_storage_2026"]), "GW", "BNEF public article, 22 Oct 2026", "yes", "Matches")
    add("Storage 2027 BNEF bar", "page 52 chart", float(storage[2]), float(facts["bnef_storage_2027"]), "GW", "BNEF public article, 22 Oct 2026", "yes", "Matches")
    top9 = charts["f-055-030"]["series"][0]["values"]
    add("Top-9 capex growth in 2027, chart title", "page 55 chart", 55, round(100 * (top9[2] / top9[1] - 1), 1), "%", "The chart's own bars, 957 to 1,460", "no (title corrected to 53%)",
        "Fixed in the revised book. TrendForce states +55% on its own 2026 base, the bars give +52.6%")
    add("A11 input register against TrendForce", "page 48, input register", 1.48, 1.46, "USD tn", "inputs.json source note and TrendForce, 4 Dec 2026", in_book(text, "$1.48tn"),
        "NOT FIXED. The register prints 1.48 and cites TrendForce, whose figure is 1.46. 1.48 is the model's base-state value")
    # X8 palm oil
    x8 = reg.loc["X8"]
    add("X8 CPO central estimate", "page 63", 995, float(x8.expected_value_p50), "USD per tonne", "Register median (frozen)", in_book(text, "US$995/t"),
        "Rounding to the nearest 5, not an error. The register median is 994")
    mid = (facts["kemendag_cpo_nov"] + facts["kemendag_cpo_dec"]) / 2
    add("X8 starting point of 990 'between' the Nov and Dec reference prices", "page 63", 990, float(mid), "USD per tonne", "Kemendag releases: Nov 978.90, Dec 951.18",
        in_book(text, "The model starts from US$990"), "Wording error. 990 is above both reference prices (978.90 and 951.18), the midpoint is 965.04. The premium for a smaller export surplus is 25")
    add("X8 Dec reference price", "page 63", 951.18, float(facts["kemendag_cpo_dec"]), "USD per tonne", "Kemendag, 1 Dec 2026", in_book(text, "951.18"), "Matches")
    # W4 job cuts
    w4 = inp["continuous_calls"]["W4"]["by_state"]["AI"]
    add("W4 input states, bear/base/bull order", "page 48 'AI job cuts 210k, 230k, 310k'", 210, float(w4["bull"]), "thousand",
        "inputs.json: bear 310, base 230, bull 210", in_book(text, "210k, 230k, 310k"),
        "The register lists the three state values in ascending order without saying which state each belongs to. Bear (capex cut) is 310, base 230, bull 210")
    add("W4 model centre", "pages 88 and 66", 245, float(reg.loc["W4"].expected_value_p50), "thousand", "Register median (frozen)", in_book(text, "245,000"),
        "The text's 'about 245,000' is the mean (246), the scorecard prints the median (243)")
    add("AI-attributed job cuts to November 2026", "page 64", 142393, float(facts["challenger_ai_ytd"]), "job cuts", "Press reports of Challenger's 3 Dec release (CFO Dive, TheStreet, IBTimes)", in_book(text, "142,393"),
        "Matches three press reports. Challenger's own page was not opened, so the input register's 'Primary' is overstated")
    # USD/KRW
    seoul_11dec = float(facts["krw_close_14dec"]) - float(facts["krw_change_14dec"])
    add("USD/KRW on 11 Dec", "page 35 FX table against the Korea chapter", 1325, round(seoul_11dec, 1), "KRW per USD",
        "Seoul close of 14 Dec (SBS) less its change from 11 Dec", in_book(text, "| USD/KRW | 1,325"), "The Korea chapter's 1,327.7 is the Seoul close. The table's source line names Trading Economics and the 1,325 may be an intraday or later reading, which we could not check")
    add("USD/KRW at end-2025", "page 35 FX table note", 1444, float(facts["krw_close_30dec2025"]), "KRW per USD", "Seoul close of 30 Dec 2025", in_book(text, "| 1,444 |"),
        "The table's end-2025 rates are derived from ECB reference rates, not market closes. The Seoul close was 1,439.0")
    for pair, now, end25, label, printed in FX_TABLE:
        pair_move = 100 * (now / end25 - 1)
        usd_base = pair.startswith("USD/")
        currency_move = 100 * (end25 / now - 1) if usd_base else pair_move
        pair_size = abs(pair_move) if usd_base else None
        own_is_closer = (not usd_base) or abs(currency_move - printed) < abs((-pair_move if usd_base else pair_move) - printed)
        add(f"FX table move: {label}", "page 35 FX table", printed, round(currency_move, 2), "%",
            f"The currency's own change against the dollar from the printed rates. The pair moves {pair_move:+.2f}%",
            "yes" if re.search(rf"{label} [+\-\u2212]{abs(printed):.1f}%", "".join(text.values())) else "no",
            "Printed figure is the currency's own change" if own_is_closer else "Printed figure is the size of the pair's move, not the currency's own change")
    # Bank Indonesia
    bi = pd.read_csv(BI)
    upto_nov = bi[bi.decision_date <= "2026-11-18"]
    total = float(upto_nov.change_bp.sum())
    by_jun = float(bi[bi.decision_date <= "2026-06-18"].change_bp.sum())
    add("BI rise from 4.75% to 6.00%, total", "page 73, 'BI, 18 Jun 2026'", 125, total, "bp", "Bank Indonesia press releases, 20 May to 18 Nov 2026 (a further 25bp followed on 16 Dec)", "no: the revised book dropped the sentence",
        "The total is right. The citation was not: the release of 18 Jun 2026 takes the rate to 5.75%, 100bp from 4.75%. The step to 6.00% is the release of 18 Nov (No. 28/254/DKom). The revised book no longer states the path, so Stage 8 needs the sourced version")
    add("BI rise reached by the cited 18 Jun release", "page 73", 125, by_jun, "bp", "Bank Indonesia press release 28/126/DKom", "no: the revised book dropped the sentence",
        "The cited release supports 100bp")
    add("BI-Rate after the 18 Nov decision", "pages 7 and 73", 6.00, float(upto_nov.bi_rate_after_pct.iloc[-1]), "%", "Bank Indonesia press release 28/254/DKom", "no: only the source list (source 12) names the 18 Nov decision", "Matches. The revised book does not state the 6.00% level in the Indonesia chapters")
    # DBS and the Economist
    add("DBS equity-bust probability", "pages 45 and 70", 25, float(facts["dbs_scn_bust"]), "%", "The Standard (Hong Kong), 1 Dec 2026, reporting DBS's chief economist. Not in DBS's CIO report",
        in_book(text, "DBS's 25% equity-bust"), "Press only. The scenario is a bust from a US regulatory backlash on AI, not a capex cut, so 'match the houses' overstates")
    add("DBS BI-Rate view", "page 73, 'DBS and Mirae see 6.50% by mid-2027'", 6.5, float(facts["dbs_bi_terminal"]), "%", "DBS CIO Insights 1Q27, 4 Dec 2026 (primary): terminal rate 6.5% with hikes through 1Q27",
        in_book(text, "DBS and Mirae see the BI rate at 6.50% by mid-2027"), "The level matches. DBS's own report puts it at the end of 1Q27, not mid-2027. Mirae stays press only")

    out = pd.DataFrame(rows)
    lib.write_csv(out, OUT / "f10_reconciliation.csv", float_format="%.6g")

    fx = pd.DataFrame([{"pair": p, "rate_11dec_printed": n, "rate_end2025_printed": e, "label": l, "printed_move_pct": pr,
                        "pair_move_pct": 100 * (n / e - 1), "currency_move_pct": 100 * (e / n - 1) if p.startswith("USD/") else 100 * (n / e - 1)}
                       for p, n, e, l, pr in FX_TABLE])
    seoul = pd.DataFrame([{"pair": "USD/KRW, Seoul closes", "rate_11dec_printed": round(seoul_11dec, 1), "rate_end2025_printed": float(facts["krw_close_30dec2025"]),
                           "label": "Won", "printed_move_pct": np.nan, "pair_move_pct": 100 * (seoul_11dec / float(facts["krw_close_30dec2025"]) - 1),
                           "currency_move_pct": 100 * (float(facts["krw_close_30dec2025"]) / seoul_11dec - 1)}])
    lib.write_csv(pd.concat([fx, seoul], ignore_index=True), OUT / "fx_table_check.csv", float_format="%.7g")
    lib.manifest(OUT, __file__, [FACTS, BI, REG, EST, INPUTS, BOOK / "charts.json"] + sorted((BOOK / "md").glob("n0*.md")))
    pd.set_option("display.width", 250)
    pd.set_option("display.max_colwidth", 60)
    print(out[["item", "printed", "check_value", "gap", "printed_text_still_in_revised_book"]].round(2).to_string(index=False))
    print(pd.concat([fx, seoul]).round(2).to_string(index=False))


if __name__ == "__main__":
    main()
