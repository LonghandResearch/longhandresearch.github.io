"""Read the figures Stage 4 takes from published documents and write them to data/raw/report_inputs/.

The documents are not stored in the repository (their publishers' terms restrict redistribution). Each row carries the
URL and SHA-256 of the file it was read from. Every figure comes from the document's own text layer; nothing is typed.

    python outlook-2027/quant/models/extract_stage4_docs.py FOLDER

FOLDER holds the downloads under these names:
    EarningsInsight_121826.pdf          FactSet Earnings Insight, 18 December 2026
    EarningsInsight_110626.pdf          FactSet Earnings Insight, 6 November 2026 (averages of the surprise ratio)
    jpm_20261013.pdf, jpm_20261217.pdf  J.P. Morgan AM Guide to the Markets Asia, data as of those dates
    msci-*.pdf                          MSCI index factsheets, data as of 30 November 2026
"""
import hashlib
import pathlib
import re
import sys

import pandas as pd
import pymupdf

import lib

OUT = lib.RAW / "report_inputs"
FACTSET_NOW, FACTSET_ASOF, FACTSET_LABEL = "EarningsInsight_121826.pdf", "2026-12-18", "18 Dec 2026"
FACTSET_URL = ("https://advantage.factset.com/hubfs/Website/Resources%20Section/Research%20Desk/Earnings%20Insight/"
               "{}")
JPM_URL = ("https://am.jpmorgan.com/content/dam/jpm-am-aem/asiapacific/regional/en/insights/market-insights/"
           "daily-guide-updated.pdf")
JPM_OLD_URL = "https://web.archive.org/web/20261014063627id_/" + JPM_URL
MSCI_URL = "https://www.msci.com/documents/10199/255599/{}"
MSCI = {"msci-acwi.pdf": "World (ACWI)", "msci-usa-index-net.pdf": "United States", "msci-japan-index.pdf": "Japan",
        "msci-taiwan-index.pdf": "Taiwan", "msci-korea-index.pdf": "Korea", "msci-china-index.pdf": "China",
        "msci-india-index-net.pdf": "India", "msci-europe-index.pdf": "Europe", "msci-indonesia-index.pdf": "Indonesia"}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def factset(folder):
    path = folder / FACTSET_NOW
    doc = pymupdf.open(path)
    pages = [re.sub(r"(\w)- (\w)", r"\1-\2", re.sub(r"\s+", " ", p.get_text())) for p in doc]
    text = " ".join(pages)

    def find(pattern):
        m = re.search(pattern, text)
        assert m, pattern
        page = next((i + 1 for i, p in enumerate(pages) if re.search(pattern, p)), "")
        return m.groups(), page

    specs = [  # fact, unit, pattern (the value is the first group)
        ("q4_2026_growth_now", "%", r"estimated \(year-over-year\) earnings growth rate for the S&P 500 is (\d+\.\d)%"),
        ("q4_2026_growth_30sep", "%", r"is above the estimate of (\d+\.\d)% at the start of the quarter \(September 30\)"),
        ("q4_eps_now", "USD per index unit", r"has increased by \d+\.\d% \(to \$(\d+\.\d\d) from \$\d+\.\d\d\) since September 30"),
        ("q4_eps_30sep", "USD per index unit", r"has increased by \d+\.\d% \(to \$\d+\.\d\d from \$(\d+\.\d\d)\) since September 30"),
        ("q4_eps_change", "%", r"estimated earnings for the fourth quarter have increased by (\d+\.\d)% since September 30"),
        ("q_eps_change_avg_5y", "% (a fall)", r"fallen by (\d+\.\d)% on average during the quarter\. Over the past ten years"),
        ("q_eps_change_avg_10y", "% (a fall)", r"Over the past ten years, \(40 quarters\), earnings expectations have fallen by (\d+\.\d)%"),
        ("guidance_q4_positive", "companies", r"Of these companies, (\d+) have issued positive EPS guidance"),
        ("guidance_q4_negative", "companies", r"have issued positive EPS guidance and (\d+) have issued negative"),
        ("guidance_q4_positive_avg_5y", "companies", r"above the 5-year average of (\d+) and above the 10-year average of \d+\."),
        ("guidance_fy_positive", "companies", r"Of these \d+ companies, \d+ have issued negative EPS guidance and (\d+) have issued positive"),
        ("guidance_fy_negative", "companies", r"Of these \d+ companies, (\d+) have issued negative EPS guidance and \d+ have issued positive"),
        ("cy2026_growth", "%", r"For CY 2026, analysts are predicting \(year-over-year\) earnings growth of (\d+\.\d)%"),
        ("cy2027_growth", "%", r"For CY 2027, analysts are predicting \(year-over-year\) earnings growth of (\d+\.\d)%"),
        ("cy2027_growth_ex_top2", "%", r"If these two companies were excluded, the estimated earnings growth rate for the S&P 500 for CY 2027 would fall to (\d+\.\d)% from \d+\.\d%"),
        ("cy2027_mag7_growth", "%", r"Magnificent 7. companies are expected to report earnings growth of (\d+\.\d)% for CY 2027"),
        ("cy2027_other493_growth", "%", r"other 493 S&P 500 companies are expected to report earnings growth of (\d+\.\d)% for CY 2027"),
        ("cy2027_top2_are_nvidia_and_micron", "1 if the text says so", r"(NVIDIA and Micron Technology) are expected to be the top 2 contributors to earnings growth for the year"),
        ("forward_pe", "x", r"forward 12-month P/E ratio for the S&P 500 is (\d+\.\d)"),
        ("forward_pe_avg_5y", "x", r"below the 5-year average \((\d+\.\d)\) and below the 10-year average"),
        ("forward_pe_avg_10y", "x", r"below the 10-year average \((\d+\.\d)\)\."),
        ("forward_pe_30sep", "x", r"forward 12-month P/E ratio of (\d+\.\d) recorded at the end of the third quarter"),
        ("price_change_since_30sep", "% (a fall)", r"price of the index has decreased by (\d+\.\d)% while the forward"),
        ("forward_eps_change_since_30sep", "%", r"forward 12-month EPS estimate has increased by (\d+\.\d)%"),
        ("semis_q4_growth", "%", r"Semiconductors & Semiconductor Equipment \((\d+)%\)"),
        ("it_q4_growth", "%", r"Information Technology sector would fall to \d+\.\d% from (\d+\.\d)%"),
        ("it_q4_growth_ex_semis", "%", r"Information Technology sector would fall to (\d+\.\d)% from \d+\.\d%"),
        ("energy_q4_dollar_earnings_change", "%", r"Energy sector has recorded the largest percentage increase in estimated \(dollar-level\) earnings of all eleven sectors since the start of the quarter at \+(\d+\.\d)%"),
        ("it_q4_dollar_earnings_change", "%", r"Information Technology sector has recorded the second-largest percentage increase in estimated \(dollar-level\) earnings of all eleven sectors since the start of the quarter at \+(\d+\.\d)%"),
        ("utilities_q4_dollar_earnings_change", "% (a fall)", r"Utilities sector has recorded the largest percentage decrease in estimated \(dollar-level\) earnings of all eleven sectors since the start of the quarter at -(\d+\.\d)%"),
        ("materials_q4_dollar_earnings_change", "% (a fall)", r"Materials sector has recorded the second-largest percentage decrease in estimated \(dollar-level\) earnings of all eleven sectors since the start of the quarter at -(\d+\.\d)%"),
        ("consumer_discretionary_q4_dollar_earnings_change", "% (a fall)", r"Consumer Discretionary sector has recorded the third-largest percentage decrease in estimated \(dollar-level\) earnings of all eleven sectors since the start of the quarter at -(\d+\.\d)%"),
        ("health_care_q4_dollar_earnings_change", "% (a fall)", r"Health Care sector has recorded the fourth-largest percentage decrease in estimated \(dollar-level\) earnings of all eleven sectors since the start of the quarter at -(\d+\.\d)%"),
        ("sectors_up_since_30sep", "sectors", r"(Three) sectors have recorded an increase in dollar-level earnings"),
        ("sectors_down_since_30sep", "sectors", r"(eight) sectors have recorded a decrease in their dollar-level")]
    rows = []
    words = {"Three": 3, "eight": 8, "NVIDIA and Micron Technology": 1}
    for fact, unit, pattern in specs:
        groups, page = find(pattern)
        rows.append({"fact": fact, "value": words.get(groups[0], groups[0]), "unit": unit, "page": page})

    # sector revisions since 30 September, company counts: every sector paragraph that gives them
    seen = set()
    for m in re.finditer(r"Overall, (\d+) of the (\d+) companies \(\d+%\) in the ([A-Za-z ]+) sector have seen an? (increase|decrease) "
                         r"in their mean EPS estimate", text):
        n, total, sector, how = m.groups()
        page = next(i + 1 for i, p in enumerate(pages) if m.group(0) in p)
        direction = "raised" if how == "increase" else "cut"
        rows.append({"fact": f"companies_{direction}_{sector}", "value": n, "unit": "companies", "page": page})
        rows.append({"fact": f"companies_total_{sector}", "value": total, "unit": "companies", "page": page})
        seen.add(sector)
    assert seen == {"Energy", "Information Technology", "Utilities", "Materials", "Consumer Discretionary", "Health Care"}, seen

    frame = pd.DataFrame(rows)
    frame["as_of"] = FACTSET_ASOF
    frame["source"] = f"FactSet Earnings Insight, {FACTSET_LABEL}"
    frame["url"] = FACTSET_URL.format(FACTSET_NOW)
    frame["pdf_sha256"] = sha(path)

    # the averages of the surprise ratio are printed in the 6 November edition
    nov = folder / "EarningsInsight_110626.pdf"
    pages = [re.sub(r"(\w)- (\w)", r"\1-\2", re.sub(r"\s+", " ", p.get_text())) for p in pymupdf.open(nov)]
    nov_rows = []
    for fact, unit, pattern in [
            ("q3_eps_beat_share_6nov", "%", r"Of these companies, (\d+)% have reported actual EPS above estimates"),
            ("eps_beat_share_avg_5y", "%", r"EPS above estimates, which is above the 5-year average of (\d+)%"),
            ("eps_beat_share_avg_10y", "%", r"above the 5-year average of \d+% and above the 10-year average of (\d+)%\. In aggregate, companies are reporting earnings"),
            ("revenue_beat_share_avg_5y", "%", r"actual revenues above estimates, which is above the 5-year average of (\d+)%"),
            ("revenue_beat_share_avg_10y", "%", r"revenues above estimates, which is above the 5-year average of \d+% and above the 10-year average of (\d+)%")]:
        for i, page in enumerate(pages):
            m = re.search(pattern, page)
            if m:
                nov_rows.append({"fact": fact, "value": m.group(1), "unit": unit, "page": i + 1})
                break
        else:
            raise AssertionError(pattern)
    nov_frame = pd.DataFrame(nov_rows)
    nov_frame["as_of"] = "2026-11-06"
    nov_frame["source"] = "FactSet Earnings Insight, 6 Nov 2026"
    nov_frame["url"] = FACTSET_URL.format("EarningsInsight_110626.pdf")
    nov_frame["pdf_sha256"] = sha(nov)
    lib.write_csv(pd.concat([frame, nov_frame]), OUT / "factset_insight.csv")

    # chart pages hold the sector tables as images, so only the text pages above are read
    return len(frame) + len(nov_frame)


def bar_values(page, labels, x_max, value_top):
    """Pair the two percentage labels above each category with the category's name under the axis."""
    words = page.get_text("words")
    cats = {}
    for name in labels:
        parts = name.split()
        for w in words:
            if w[4] == parts[0] and w[2] < x_max and w[1] > value_top:
                last = w
                if len(parts) > 1:
                    last = next(v for v in words if v[4] == parts[1] and abs(v[1] - w[1]) < 3 and 0 < v[0] - w[0] < 60)
                cats[name] = ((w[0] + last[2]) / 2, w[1])
                break
        assert name in cats, name
    values = [(w, (w[0] + w[2]) / 2) for w in words if re.fullmatch(r"-?\d+(\.\d)?%", w[4]) and w[2] < x_max]
    out = {}
    for name, (cx, cy) in cats.items():
        near = sorted([(x, float(w[4][:-1])) for w, x in values if abs(x - cx) < 22 and cy - 200 < w[1] < cy
                       and w[0] > 105])
        assert len(near) == 2, (name, near)
        out[name] = (near[0][1], near[1][1])
    return out


def jpm(folder):
    rows = []
    for file, as_of, url in [("jpm_20261013.pdf", "2026-10-13", JPM_OLD_URL), ("jpm_20261217.pdf", "2026-12-17", JPM_URL)]:
        path = folder / file
        doc = pymupdf.open(path)
        head = next(p for p in doc if "Global equities: Earnings expectations" in p.get_text())
        by_market = next(p for p in doc if "Earnings expectations by market" in p.get_text().replace("\n", " "))
        top = bar_values(head, ["U.S.", "Eurozone", "Japan", "China"], 450, 400)
        asia = bar_values(by_market, ["China", "India", "Taiwan", "Korea", "Indonesia"], 842, 250)
        for market, (a, b) in top.items():
            if market != "China":
                rows.append({"market": market, "eps_growth_2026": a, "eps_growth_2027": b,
                             "page": head.number + 1, "as_of": as_of, "url": url, "pdf_sha256": sha(path)})
        for market, (a, b) in asia.items():
            rows.append({"market": market, "eps_growth_2026": a, "eps_growth_2027": b,
                         "page": by_market.number + 1, "as_of": as_of, "url": url, "pdf_sha256": sha(path)})
    frame = pd.DataFrame(rows)
    frame["source"] = "J.P. Morgan AM, Guide to the Markets Asia (FactSet and MSCI consensus)"
    lib.write_csv(frame, OUT / "jpm_regional_eps.csv")
    return len(frame)


def msci(folder):
    rows = []
    for file, market in MSCI.items():
        path = folder / file
        doc = pymupdf.open(path)
        text = "\n".join(p.get_text() for p in list(doc)[:2])
        m = re.search(r"TOP (\d+) CONSTITUENTS", text)
        assert m, file
        n = int(m.group(1))
        block = text[m.end():text.find("FACTORS", m.end())]
        total = re.search(r"Total\s*\n\s*([\d,]+\.\d\d)\s*\n\s*(\d+\.\d\d)", block)
        assert total, (file, "total")
        holdings = []
        lines = [ln.strip() for ln in block.split("\n") if ln.strip()]
        for i, ln in enumerate(lines):
            # a constituent row is: name, [country], market cap, weight, sector
            if re.fullmatch(r"\d+\.\d\d", ln) and i >= 2 and re.fullmatch(r"[\d,]+\.\d\d", lines[i - 1]):
                name = lines[i - 2]
                if re.fullmatch(r"[A-Z]{2}", name):
                    name = lines[i - 3]
                if name != "Total":
                    holdings.append((name, float(ln)))
        assert len(holdings) == n, (file, len(holdings), n)
        rows.append({"market": market, "top_count": n, "top_weight_pct": float(total.group(2)),
                     "largest": holdings[0][0], "largest_weight_pct": holdings[0][1],
                     "second": holdings[1][0], "second_weight_pct": holdings[1][1],
                     "top2_weight_pct": round(holdings[0][1] + holdings[1][1], 2),
                     "top5_weight_pct": round(sum(w for _, w in holdings[:5]), 2),
                     "as_of": "2026-11-30", "source": "MSCI index factsheet", "url": MSCI_URL.format(file),
                     "pdf_sha256": sha(path)})
    lib.write_csv(pd.DataFrame(rows), OUT / "msci_concentration.csv")
    return len(rows)


def main(folder):
    folder = pathlib.Path(folder)
    print("factset", factset(folder), "| jpm", jpm(folder), "| msci", msci(folder))


if __name__ == "__main__":
    main(sys.argv[1])
