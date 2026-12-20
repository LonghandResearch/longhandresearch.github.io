"""Read the 15-year range, average and latest value of forward P/E and trailing P/B for each market from the
vector drawing on page 34 of J.P. Morgan AM's Guide to the Markets, Asia.

The PDF is not stored in the repository (the publisher's terms restrict redistribution). Its URL and SHA-256 are
written beside each figure. Every extracted latest value is checked against the number printed on the chart.

    python outlook-2027/quant/models/extract_jpm_ranges.py path/to/daily-guide-updated.pdf
"""
import hashlib
import pathlib
import sys

import pandas as pd
import pymupdf

import lib

URL = ("https://am.jpmorgan.com/content/dam/jpm-am-aem/asiapacific/regional/en/insights/market-insights/"
       "daily-guide-updated.pdf")
MARKETS = ["AC World", "S&P 500", "Europe", "Asia Pac ex-Japan", "Emerging markets", "ASEAN", "China A", "China",
           "Hong Kong", "India", "Indonesia", "Japan", "Korea", "Malaysia", "Philippines", "Singapore", "Taiwan",
           "Thailand"]
BLUE, GREY = (0.0, 0.57, 0.98), (0.35, 0.35, 0.35)


def near(colour, ref):
    return colour is not None and all(abs(a - b) < 0.02 for a, b in zip(colour, ref))


def label_centre(words, text, left_of, y_between):
    hits = [(w[1] + w[3]) / 2 for w in words if w[4] == text and w[0] < left_of and y_between[0] < w[1] < y_between[1]]
    assert len(hits) == 1, (text, hits)
    return hits[0]


def main(path):
    raw = pathlib.Path(path).read_bytes()
    page = pymupdf.open(stream=raw, filetype="pdf")[33]
    words = page.get_text("words")
    drawings = page.get_drawings()
    as_of = "2026-12-11"
    assert "11/12/26" in page.get_text()
    rows = []
    # panel: name, y span, axis top label and value
    for metric, span, top, top_value in [("forward_pe", (100, 290), "30x", 30), ("trailing_pb", (320, 500), "6x", 6)]:
        y0 = label_centre(words, "0x", 100, span)
        y1 = label_centre(words, top, 100, span)
        value = lambda y: (y0 - y) / (y0 - y1) * top_value  # noqa: E731
        inside = lambda r: span[0] < (r.y0 + r.y1) / 2 < span[1] and r.x0 > 95  # noqa: E731
        averages = sorted([g["rect"] for g in drawings if near(g.get("fill"), BLUE) and g["items"][0][0] == "re"
                           and inside(g["rect"])], key=lambda r: r.x0)
        ranges = sorted([g["rect"] for g in drawings if near(g.get("color"), GREY) and inside(g["rect"])
                         and g["rect"].height > 10 and g["rect"].width < 5], key=lambda r: r.x0)  # one bar per market
        assert len(ranges) == len(MARKETS), (metric, "ranges", len(ranges))
        printed = [(w[0], (w[1] + w[3]) / 2, float(w[4])) for w in words
                   if w[0] > 100 and span[0] < w[1] < span[1] - 25 and w[4].count(".") == 1
                   and w[4].replace(".", "").isdigit()]
        for name, rng in zip(MARKETS, ranges):
            x = (rng.x0 + rng.x1) / 2
            avg = [r for r in averages if abs((r.x0 + r.x1) / 2 - x) < 10]
            assert len(avg) == 1, (metric, name, len(avg))
            latest = min((p for p in printed if -2 < p[0] - x < 14), key=lambda p: abs(p[0] - x - 6))
            rows.append({"metric": metric, "market": name, "latest_printed": latest[2],
                         "low_15y": round(value(rng.y1), 1), "average_15y": round(value((avg[0].y0 + avg[0].y1) / 2), 1),
                         "high_15y": round(value(rng.y0), 1), "latest_from_label_height": round(value(latest[1]), 1),
                         "as_of": as_of, "source": "J.P. Morgan AM, Guide to the Markets - Asia, page 34",
                         "url": URL, "pdf_sha256": hashlib.sha256(raw).hexdigest()})
    out = pd.DataFrame(rows)
    out["position_in_range_pct"] = (100 * (out.latest_printed - out.low_15y) / (out.high_15y - out.low_15y)).round()
    gap = (out.latest_printed - out.latest_from_label_height).abs()
    # a label is centred on its marker, so this confirms that the axis scale was read correctly
    assert (gap <= out.metric.map({"forward_pe": 0.6, "trailing_pb": 0.15})).all(), out[gap > 0.15]
    lib.write_csv(out, lib.RAW / "report_inputs" / "jpm_valuation_ranges.csv", float_format="%.6g")
    print(out[["metric", "market", "latest_printed", "low_15y", "average_15y", "high_15y", "position_in_range_pct",
               "latest_from_label_height"]].to_string(index=False))


if __name__ == "__main__":
    main(sys.argv[1])
