"""Stage 6, item 8 and the press-only part of F10: how reliable is each source, and what rests on the press alone.

Scheme (one class per source, from what was actually read):
  P  the publisher's own page or file: a statistics office, central bank, regulator, exchange, ministry, company filing
     or release, or an industry body's own release
  V  a primary figure read through a database or data vendor (FRED, Trading Economics, StockAnalysis, Yahoo, Pluang)
  S  a press report or broker summary of a document or view that was not read in full
  N  news only: a figure found only in the press, with no page or database behind it
  M  Longhand's own model or judgment (not a source)

1. The numbered source list of the revised book (n08.md) is classified by rule. Every class and rule is written to the
   output so a person can overrule it.
2. The input register of Appendix B carries the first edition's own status. Rows where the book's text shows another
   reading route are reclassified (source_overrides.csv).
3. Every line of the book that flags a press-only or secondary source is listed, by chapter.
4. Part C of the first edition (fact checks) is checked where the repository holds a primary file or a second source.

    python outlook-2027/quant/models/stage6_sources.py
"""
import csv
import datetime
import json
import re

import pandas as pd

import lib

OUT = lib.OUTPUTS / "stage6"
BOOK = lib.ROOT.parent / "book" / "md"
INPUTS = lib.RAW / "report_inputs"

# ordered rules: the first match decides
PRESS = r"Kontan|Bisnis|Katadata|CNBC|Euronews|Al Jazeera|Korea Times|Focus Taiwan|investingLive|WealthBriefing|Kitco|ROIC|BOE Report|" \
        r"Jakarta Post|The Star|Antara|YieldTheory|I/O Fund|MarketScreener|Alcircle|Databoks|IDX Channel|Ajaib|Kiwoom|Sucor|Daishin|" \
        r"Central Banking|OGJ|CFO Dive|TechCrunch|TaiyangNews|SolarQuarter|Fortune|SCMP|BigGo|Longbridge|Tiger Brokers|WHBL|" \
        r"Orient Ink|Business Today|Bloomberg Markets Pulse|StockTitan|Euronext|FXStreet|Taiwan News|TheStreet|Bloomberg Línea|The Economist"
VENDOR = r"FRED|Trading Economics|StockAnalysis|Yahoo|Pluang|Westmetall|Bloomberg"
PUBLISHER = r"Federal Reserve|FOMC|BLS|Treasury|EIA|IEA|IMF|OECD|World Bank|BIS|ECB|Eurostat|Bank of Japan|BOJ|Cabinet Office|MOF|MoSPI|" \
            r"NBS|DGBAS|CBC|Bank Indonesia|BPS|ESDM|Kemendag|Kemenkeu|Komdigi|GAPKI|Setkab|IDX|SEC|FDA|NASA|METR|Epoch|MSCI|WSTS|" \
            r"TrendForce|BNEF|Gartner|World Gold Council|INSG|USGS|NSE|FactSet|Moody|J\.P\. Morgan Asset|Reserve Bank|Bank of Korea|PBOC|" \
            r"Longhand|Stanford|Gallup|Census|NY Fed|Salesforce|Takeda|Lilly|Waymo|BMVg|PJM|LBNL|Anthropic|OpenAI|Nvidia|TSMC|IBM|Vast|" \
            r"Congress|EU|Official Journal|SIPRI|EDA|Counterpoint|SEMI|Ember|Eastspring|Goldman|UBS|DBS|Morgan Stanley|HSBC|BlackRock|" \
            r"S&P Global Ratings|S&P Dow Jones|MUFG|Scotiabank|LBMA|Moore et al"


def classify(text, heading=""):
    t = re.sub(r"\s+", " ", text)
    if re.search(r"news", heading, re.I) and not re.search(PUBLISHER, t):
        return "S", "listed by the book under its heading of strategist views and news"
    if "[S]" in t:
        return "S", "tagged [S] in the book"
    if re.search(r"\bvia (FRED|Trading Economics|Yahoo|Pluang)", t):
        return "V", "primary figure read through a named database or vendor"
    if re.search(r"Challenger", t) and re.search(PUBLISHER, t.replace("Challenger", "")):
        return "P and S", "a bundle of publishers that includes Challenger, whose figure the book read through the press"
    if re.search(r"\bvia\b|\bciting\b|\(press\)|\bsummary\b|summaries", t):
        return "S", "read through another publisher (via, citing, summary or press)"
    if re.search(PRESS, t):
        return "S", "press outlet named"
    if re.search(VENDOR, t):
        return "V", "database or data vendor named"
    if re.search(PUBLISHER, t):
        return "P", "publisher named as the source"
    return "unclassified", "no rule matched, for a person to read"


def source_list():
    rows, heading = [], ""
    for ln, line in enumerate((BOOK / "n08.md").read_text(encoding="utf-8").split("\n"), 1):
        if line.startswith("#"):
            heading = line
        m = re.search(r'<span class="srcno" id="src-(\d+)">\d+</span>\s*(.*)', line)
        if m:
            c, rule = classify(m.group(2), heading)
            rows.append({"source_no": int(m.group(1)), "line": ln, "text": m.group(2).strip(), "class": c, "rule": rule})
    return pd.DataFrame(rows)


def input_register():
    lines = (BOOK / "n07.md").read_text(encoding="utf-8").split("\n")
    start = next(i for i, ln in enumerate(lines) if ln.startswith("### Input register"))
    rows = []
    for ln in lines[start + 1:]:
        if ln.startswith("###"):
            break
        if ln.startswith("|") and not ln.startswith("|---") and not ln.startswith("| Call"):
            cells = [c.strip() for c in ln.strip().strip("|").split("|")]
            if len(cells) == 4:
                rows.append({"calls": cells[0], "input": cells[1], "source": cells[2], "first_edition_status": cells[3]})
    reg = pd.DataFrame(rows)
    ov = pd.read_csv(INPUTS / "source_overrides.csv")
    ov_ids = dict(zip(ov.call_id, ov.stage6_class))
    ov_why = dict(zip(ov.call_id, ov.reason))

    def stage6(row):
        ids = re.split(r",\s*| to ", row.calls)
        if row.calls == "M1 to M10":
            ids = ["M1"]
        hit = [ov_ids[i] for i in ids if i in ov_ids]
        if hit:
            return hit[0], ov_why[ids[0]] if ids[0] in ov_why else ""
        status = row.first_edition_status.lower()
        return {"primary": "P", "mixed": "P and N", "news only": "N", "model": "M"}.get(status, "unclassified"), "first edition status kept"

    res = reg.apply(stage6, axis=1, result_type="expand")
    reg["stage6_class"], reg["reason"] = res[0], res[1]
    reg["changed"] = reg.apply(lambda r: {"Primary": "P", "Mixed": "P and N", "News only": "N", "Model": "M"}.get(r.first_edition_status) != r.stage6_class, axis=1)
    return reg


def press_flags():
    pat = re.compile(r"news only|press only|press summar|only in the press|through the press|summary only|\[S\]|press figure|"
                     r"press-reported|headline only|via the press|reported only|press release only|press and", re.I)
    rows = []
    for f in sorted(BOOK.glob("n0*.md")):
        for ln, line in enumerate(f.read_text(encoding="utf-8").split("\n"), 1):
            m = pat.search(line)
            if m:
                rows.append({"file": f.name, "line": ln, "flag": m.group(0), "excerpt": re.sub(r"\s+", " ", line)[:170]})
    return pd.DataFrame(rows)


def part_c_checks():
    rows = []

    def add(check, claim, printed, found, source, tol=0.0):
        ok = abs(printed - found) <= tol + 1e-9
        rows.append({"check": check, "claim": claim, "printed": printed, "found": found, "match": ok, "second_source": source})

    html = (lib.RAW / "fomc_statement_2026-12-09.html").read_text(encoding="utf-8", errors="ignore")
    text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html))
    add("1", "FOMC vote in favour of the hike", 12, 12 if "a 12-0 vote" in text else 0, "FOMC statement, 9 Dec (stored)")
    add("1", "Upper bound of the new range, %", 4.25, 4.25 if "4 to 4-1/4 percent" in text else 0, "FOMC statement, 9 Dec (stored)")
    sep = {r[0][:4]: float(r[1]) for r in list(csv.reader(open(lib.RAW / "fomc_projections_2026-12-09.csv", encoding="utf-8")))[1:]}
    add("1", "SEP median for end-2027, %", 4.6, sep["2027"], "Federal Reserve SEP (stored)")
    facts = pd.read_csv(INPUTS / "stage6_facts.csv").set_index("id")["value"]
    add("1", "Dots at 4.875 for end-2027", 8, float(facts["fed_dots_2027_mid_4875"]), "Federal Reserve SEP table, opened 20 Dec")
    add("1", "Dots at 4.625 for end-2027", 9, float(facts["fed_dots_2027_mid_4625"]), "Federal Reserve SEP table, opened 20 Dec")
    add("1", "Dots at 3.625 for end-2027", 1, float(facts["fed_dots_2027_mid_3625"]), "Federal Reserve SEP table, opened 20 Dec")
    eia = json.loads((lib.ROOT.parent / "data" / "eia-steo-2026-12-table2.json").read_text(encoding="utf-8"))["rows"]
    add("2", "Brent 2026 average, $/b", 96.44, eia["brent"]["2026"], "EIA STEO December 2026 Table 2 (stored)")
    add("2", "Brent 2027 average, $/b", 85.00, eia["brent"]["2027"], "EIA STEO December 2026 Table 2 (stored)")
    add("2", "WTI 2026 average, $/b", 87.00, eia["wti"]["2026"], "EIA STEO December 2026 Table 2 (stored)")
    add("2", "WTI 2027 average, $/b", 78.85, eia["wti"]["2027"], "EIA STEO December 2026 Table 2 (stored)")
    add("2", "WTI fourth quarter 2026, $/b", 92.23, eia["wti"]["2026Q4"], "EIA STEO December 2026 Table 2 (stored)")
    d = json.loads((lib.RAW / "latest" / "yahoo_JKSE_1y.json").read_text(encoding="utf-8"))["chart"]["result"][0]
    closes = {}
    for t, c in zip(d["timestamp"], d["indicators"]["quote"][0]["close"]):
        day = (datetime.datetime.fromtimestamp(t, datetime.timezone.utc) + datetime.timedelta(hours=7)).strftime("%Y-%m-%d")
        closes[day] = c
    for label, day, printed in [("Fri 4 Dec", "2026-12-04", 5410.69), ("Mon 7 Dec", "2026-12-07", 5357.99), ("Tue 8 Dec", "2026-12-08", 5352.62),
                                ("Wed 9 Dec", "2026-12-09", 5262.60), ("Thu 10 Dec", "2026-12-10", 5312.35), ("Fri 11 Dec", "2026-12-11", 5194.49)]:
        add("5", f"IHSG close {label}", printed, round(closes[day], 2), "Yahoo Finance JKSE daily close (stored), not IDX", tol=0.01)
    add("5", "IHSG change on 11 Dec, points", -117.86, round(closes["2026-12-11"] - closes["2026-12-10"], 2), "Yahoo Finance JKSE", tol=0.01)
    add("5", "IHSG change on the week, %", -4.00, round(100 * (closes["2026-12-11"] / closes["2026-12-04"] - 1), 2), "Yahoo Finance JKSE", tol=0.01)
    return pd.DataFrame(rows)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    src = source_list()
    reg = input_register()
    flags = press_flags()
    pc = part_c_checks()
    lib.write_csv(src, OUT / "source_classification.csv")
    counts = src.groupby("class").size().rename("sources").reset_index()
    counts["share_pct"] = 100 * counts.sources / len(src)
    counts = pd.concat([counts, pd.DataFrame([{"class": "all numbered sources", "sources": len(src), "share_pct": 100.0}])], ignore_index=True)
    lib.write_csv(counts, OUT / "source_class_counts.csv", float_format="%.3g")
    lib.write_csv(reg, OUT / "input_register_reclassified.csv")
    lib.write_csv(flags, OUT / "press_flags.csv")
    by_file = flags.groupby("file").size().rename("flagged_lines").reset_index()
    by_file = pd.concat([by_file, pd.DataFrame([{"file": "all chapters", "flagged_lines": len(flags)}])], ignore_index=True)
    reg_summary = pd.DataFrame([{"measure": "rows in the input register", "value": len(reg)},
                                {"measure": "rows whose source class changed", "value": int(reg.changed.sum())},
                                {"measure": "rows now secondary (S)", "value": int((reg.stage6_class == "S").sum())},
                                {"measure": "rows now vendor data (V)", "value": int((reg.stage6_class == "V").sum())}])
    lib.write_csv(reg_summary, OUT / "input_register_summary.csv")
    pc_summary = pd.DataFrame([{"measure": "figures of Part C checked against a stored primary file or a second source", "value": len(pc)},
                               {"measure": "of which match", "value": int(pc.match.sum())}])
    lib.write_csv(pc_summary, OUT / "part_c_summary.csv")
    pcs = pd.read_csv(INPUTS / "part_c_sources.csv")
    pcs["used_elsewhere"] = pcs.used_elsewhere_in_the_outlook.str.startswith("Yes")
    classes = pcs.groupby("class").agg(claims=("claim", "count"), used_elsewhere=("used_elsewhere", "sum")).reset_index()
    classes = pd.concat([classes, pd.DataFrame([{"class": "all claims", "claims": len(pcs), "used_elsewhere": int(pcs.used_elsewhere.sum())}])], ignore_index=True)
    lib.write_csv(classes, OUT / "part_c_source_classes.csv")
    lib.write_csv(by_file, OUT / "press_flags_by_file.csv")
    lib.write_csv(pc, OUT / "part_c_verification.csv", float_format="%.6g")
    lib.manifest(OUT, __file__, [BOOK / "n07.md", BOOK / "n08.md", INPUTS / "source_overrides.csv", INPUTS / "stage6_facts.csv", INPUTS / "part_c_sources.csv",
                                 lib.RAW / "fomc_statement_2026-12-09.html", lib.RAW / "fomc_projections_2026-12-09.csv",
                                 lib.ROOT.parent / "data" / "eia-steo-2026-12-table2.json", lib.RAW / "latest" / "yahoo_JKSE_1y.json"])
    print(counts.round(1).to_string(index=False))
    print("unclassified:", src[src["class"] == "unclassified"][["source_no", "text"]].to_string(index=False))
    print(reg[["calls", "first_edition_status", "stage6_class", "changed"]].to_string(index=False))
    print(by_file.to_string(index=False))
    print(pc[["check", "claim", "printed", "found", "match"]].to_string(index=False))


if __name__ == "__main__":
    main()
