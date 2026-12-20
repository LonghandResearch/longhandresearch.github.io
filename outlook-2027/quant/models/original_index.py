"""Stage 6: where each of the 71 calls stands in the first edition (pages 80 to 94), read from its PDF.

The first edition PDF is not in the repository, so this script is not part of `run_all.py`. Pass its path. The result
goes to data/raw/report_inputs/original_edition_index.csv with the SHA-256 and page count of the file that was read.

    python outlook-2027/quant/models/original_index.py "C:/Users/user/Downloads/Outlook 2027.pdf"

A call is placed on the page where its ID opens a table row: pages 80 to 86 hold the scorecard (ID, call, probability,
driver, graded on) and pages 87 to 94 hold the estimate and reasoning table. The first edition file on disk has 104
pages and holds Parts A to C. The revised edition says the first edition ran to 133 pages, so Part D (the audit) is on
pages that this file does not contain. Every page number the second-revision assignment cites is 101 or lower.
"""
import csv
import pathlib
import re
import sys

import pymupdf

import lib

OUT = lib.RAW / "report_inputs" / "original_edition_index.csv"
ID = re.compile(r"^(?:[A-Z]\d{1,2})$")
SCORECARD = range(80, 88)
ESTIMATES = range(87, 95)
SPLIT = "Our estimates and reasoning, call by call"      # page 87 holds the end of the scorecard, then this heading
IMAGE_PAGE = {94: ["M4", "M5", "M6", "M7", "M8", "M9", "M10"]}   # no text layer: read by eye from the page image


def main():
    src = pathlib.Path(sys.argv[1])
    doc = pymupdf.open(str(src))
    sc, es, how, drv = {}, {}, {}, {}
    for p in sorted(set(SCORECARD) | set(ESTIMATES)):
        lines = [ln.strip() for ln in doc[p - 1].get_text().split("\n") if ln.strip()]
        cut = lines.index(SPLIT) if SPLIT in lines else (len(lines) if p in SCORECARD and p != 87 else 0)
        for i, ln in enumerate(lines):
            if ID.match(ln) and i + 1 < len(lines):
                if p in SCORECARD and i < cut:
                    sc.setdefault(ln, p)
                    for j in range(i + 1, min(i + 12, cut)):
                        if re.fullmatch(r"\d+%", lines[j]) and ln not in drv:
                            d = lines[j + 1]
                            drv[ln] = d + " " + lines[j + 2] if d.endswith(",") else d
                            break
                if p in ESTIMATES and i >= cut and not (p == 87 and i < cut):
                    es.setdefault(ln, p)
    for p, ids in IMAGE_PAGE.items():
        assert not doc[p - 1].get_text().strip(), f"page {p} now has a text layer: read it as text"
        for k in ids:
            es.setdefault(k, p)
            how[k] = f"estimate row read by eye from the image of page {p}"
    ids = sorted(set(sc) | set(es), key=lambda x: (x[0], int(x[1:])))
    rows = [{"call_id": k, "scorecard_page": sc.get(k, ""), "estimate_page": es.get(k, ""), "scorecard_driver_label": drv.get(k, ""), "how_read": how.get(k, "text layer"),
             "first_edition_file": src.name, "first_edition_sha256": lib.sha256(src), "first_edition_pages": len(doc)} for k in ids]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    missing_sc = [k for k in ids if k not in sc]
    missing_es = [k for k in ids if k not in es]
    print(f"{len(ids)} call IDs found. Scorecard pages: {len(sc)}. Estimate pages: {len(es)}.")
    print("Not on a scorecard page:", missing_sc)
    print("Not on an estimate page:", missing_es)


if __name__ == "__main__":
    main()
