"""Stage 6: map every page of the first edition to its chapter in the revised edition.

The first edition PDF is not in the repository. Pass its path and the script records its SHA-256 next to the result.
The revised edition is read from `outlook-2027/longhand-outlook-2027-book.pdf` and its markdown sources in
`outlook-2027/book/md/`. The match is made on the heading text, so a heading that is renamed breaks the match and the
row says so.

    python outlook-2027/quant/models/page_map.py "C:/Users/user/Downloads/Outlook 2027.pdf"

Writes docs/second-revision/page-map-by-page.csv (one row per first-edition page) and
outputs/stage6/page_map_checks.csv (what was found, what was not).
"""
import csv
import pathlib
import re
import sys

import pymupdf

import lib

REPO = lib.ROOT.parent.parent
BOOK_PDF = lib.ROOT.parent / "longhand-outlook-2027-book.pdf"
BOOK_MD = lib.ROOT.parent / "book" / "md"
OUT_CSV = REPO / "docs" / "second-revision" / "page-map-by-page.csv"
OUT = lib.OUTPUTS / "stage6"

# first-edition contents title (as printed on its pages 2 and 3) -> (revised heading, markdown file)
MAP = {
    "Part A. Global section framework": ("The shape of 2027", "n01.md"),
    "House view: every call, as the Dec 2027 scorecard will grade it": ("House view: every call, as the Dec 2027 scorecard will grade it", "n01.md"),
    "US and Indonesia: the anchors": ("United States: fair price, scarce power", "n02.md"),
    "Global backdrop: valuation and policy": ("Earnings, not rate cuts", "n01.md"),
    "Japan: overweight": ("Japan: the rate rise that pays", "n02.md"),
    "Taiwan: overweight": ("Taiwan: growth at a markdown", "n02.md"),
    "Korea: neutral": ("Korea: cheap on peak profits", "n02.md"),
    "China: neutral": ("China: cheap is not enough", "n02.md"),
    "India: neutral": ("India: fair value, with the brakes on", "n02.md"),
    "Euro area: underweight": ("Euro area: the slow lane", "n02.md"),
    "Cross-asset": ("The slow unwind", "n01.md"),
    "Transmission to IHSG and US equities": ("How the global calls reach IHSG", "n02.md"),
    "Data gaps and checks before publishing": ("Appendix D. What we could not verify", "n07.md"),
    "Sources": ("Where every number comes from", "n08.md"),
    "Part B. 2027 predictions: model, calls and reasoning": ("Seventy-one calls, one model", "n04.md"),
    "Summary: eleven headline calls": ("The eleven headline calls of the predictions", "n01.md"),
    "Method: how the calls are built": ("Appendix B. How a probability is made", "n07.md"),
    "Step 5: the model in equations": ("Step 5: the model in equations", "n07.md"),
    "Input register: where each number comes from": ("Input register: where each number comes from", "n07.md"),
    "High-probability calls": ("High-probability calls", "n07.md"),
    "Sensitivity: how much the scenario weights matter": ("Sensitivity: how much the scenario weights matter", "n07.md"),
    "1. Energy: the oil shock speeds up the electric shift": ("Energy: the year of the electron", "n04.md"),
    "2. AI: spending peaks in growth, not in size": ("AI: higher, but no longer faster", "n04.md"),
    "3. Science and breakthroughs: what people build and discover": ("Science: a year of first light", "n04.md"),
    "4. Other sectors: memory, defence, metals and medicine": ("Sectors: selling what is scarce", "n04.md"),
    "Palm oil and B50: El Niño cuts supply as biodiesel takes more": ("Palm oil and B50: El Niño cuts supply as biodiesel takes more", "n04.md"),
    "5. Work and people: AI changes who gets hired before it changes how many": ("Work: the graduate squeeze", "n04.md"),
    "6. What the big houses say, and where we differ": ("Where we part from the crowd", "n04.md"),
    "7. What it means for Indonesia and the US": ("Indonesia: coal and nickel shrink by policy, data centres and power grow", "n02.md"),
    "Macro links: rupiah, BI and MSCI": ("Macro links: rupiah, BI and MSCI", "n02.md"),
    "Market calls: what the 2027 themes mean for stocks": ("Indonesian market calls", "n02.md"),
    "What to watch: the 2027 dates that settle the calls": ("When the verdicts come in", "n06.md"),
    "8. Sources and method": ("Method notes", "n07.md"),
    "Appendix: scorecard of every 2027 call": ("Appendix A. Every call, on the record", "n07.md"),
    "Our estimates and reasoning, call by call": ("Our estimates and reasoning, call by call", "n07.md"),
    "Part C. Fact checks, 11 Dec 2026": ("Appendix C. Five facts, checked", "n07.md"),
    "Check 1: the Fed decision on 9 Dec 2026": ("Check 1: the Fed decision on 9 Dec 2026", "n07.md"),
    "Check 2: EIA Short-Term Energy Outlook, December vs November": ("Check 2: EIA Short-Term Energy Outlook, December vs November", "n07.md"),
    "Check 3: dividends in 2026": ("Check 3: dividends in 2026", "n07.md"),
    "Check 4: ADRO nine-month 2026 results and the smelter": ("Check 4: ADRO nine-month 2026 results and the smelter", "n07.md"),
    "Check 5: IHSG for the week ending 11 Dec 2026": ("Check 5: IHSG for the week ending 11 Dec 2026", "n07.md"),
    "What could not be verified": ("What could not be verified", "n07.md"),
    "Sources list": ("Where every number comes from", "n08.md"),
}


def toc(doc):
    """Entries printed on pages 2 and 3 of the first edition: title, then the page number on its own line."""
    lines = []
    for p in (1, 2):
        lines += [ln.strip() for ln in doc[p].get_text().split("\n") if ln.strip()]
    entries, title = [], []
    for ln in lines:
        if ln == "Contents" or ln.startswith("Outlook 2027 ·") or re.fullmatch(r"\d+ / \d+", ln):
            continue
        if re.fullmatch(r"\d{1,3}", ln):
            entries.append((" ".join(title), int(ln)))
            title = []
        else:
            title.append(ln)
    return entries


def heading_text(line):
    line = re.sub(r"\{[^}]*\}", "", line).lstrip("#").strip()
    return re.sub(r"\s+", " ", line)


def revised_headings():
    found = {}
    for md in sorted(BOOK_MD.glob("n0*.md")):
        for n, line in enumerate(md.read_text(encoding="utf-8").split("\n"), 1):
            if line.startswith("#"):
                found.setdefault((md.name, heading_text(line)), n)
    return found


def printed_contents(doc):
    """Title and printed page number from the revised book's own contents (PDF page 2). A printed page number is the
    PDF page number minus one, because the cover page is unnumbered."""
    lines = [re.sub(r"\s+", " ", ln).strip() for ln in doc[1].get_text().split("\n") if ln.strip()]
    out, prev = {}, None
    for ln in lines:
        if re.fullmatch(r"\d{1,3}", ln) and prev:
            out.setdefault(prev, int(ln))
        prev = ln
    return out


def revised_pages(doc):
    pages = []
    for p in doc:
        pages.append([re.sub(r"\s+", " ", ln).strip() for ln in p.get_text().split("\n")])
    return pages


def contents_pages(pages, headings):
    """Pages that list many headings at once (the book's own contents pages) are not where a chapter starts."""
    names = {h for (_, h) in headings}
    return {i for i, lines in enumerate(pages) if sum(1 for ln in lines if ln in names) >= 5}


FILE_START = {"n01.md": 3, "n02.md": 20, "n04.md": 81, "n05.md": 107, "n06.md": 131, "n07.md": 152, "n08.md": 177}


def first_page(pages, text, skip, start=3):
    """First page after the contents pages where `text` stands as a line, or as the start of a wrapped heading."""
    for i in range(start, len(pages)):
        if i in skip:
            continue
        for ln in pages[i]:
            if ln == text or (len(text) > 28 and ln and text.startswith(ln) and len(ln) > 24):
                return i + 1
    return None


def main():
    src = pathlib.Path(sys.argv[1])
    old = pymupdf.open(str(src))
    new = pymupdf.open(str(BOOK_PDF))
    entries = toc(old)
    md = revised_headings()
    pages = revised_pages(new)
    skip = contents_pages(pages, md)
    contents = printed_contents(new)
    rows, checks = [], []
    resolved = {}
    for title, page in entries:
        key = title
        target = MAP.get(key)
        if target is None:
            checks.append({"item": key, "first_edition_page": page, "status": "no mapping", "detail": ""})
            continue
        heading, mdfile = target
        line = md.get((mdfile, heading))
        printed = contents.get(heading)
        pdf = printed + 1 if printed else first_page(pages, heading, skip, FILE_START[mdfile])
        resolved[key] = (page, heading, mdfile, line, pdf)
        checks.append({"item": key, "first_edition_page": page, "status": "ok" if line and pdf else "check",
                       "detail": f"{mdfile}:{line} revised pdf page {pdf}"})
    order = sorted(resolved.items(), key=lambda kv: (kv[1][0], list(MAP).index(kv[0])))
    for p in range(1, len(old) + 1):
        if p == 1:
            section = "Cover and contents"
            hit = None
        else:
            hit = None
            for key, val in order:
                if val[0] <= p:
                    hit = (key, val)
            section = hit[0] if hit else "Cover and contents"
        if p in (1, 2, 3):
            rows.append({"first_edition_page": p, "first_edition_section": "Cover and contents", "section_starts_on": "",
                         "revised_heading": "Front matter and contents", "revised_file": "", "revised_line": "", "revised_pdf_page_of_heading": ""})
            continue
        key, (start, heading, mdfile, line, pdf) = hit
        rows.append({"first_edition_page": p, "first_edition_section": key, "section_starts_on": start,
                     "revised_heading": heading, "revised_file": mdfile, "revised_line": line or "", "revised_pdf_page_of_heading": pdf or ""})
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT_CSV, "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    with open(OUT / "page_map_checks.csv", "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["item", "first_edition_page", "status", "detail"], lineterminator="\n")
        w.writeheader()
        w.writerows(checks)
    bad = [c for c in checks if c["status"] != "ok"]
    print(f"{len(entries)} contents entries, {len(old)} first-edition pages, {len(new)} revised pages, {len(bad)} to check")
    for c in bad:
        print("  ", c)
    lib.manifest(OUT, __file__, [BOOK_PDF], {"first_edition_pdf": src.name, "first_edition_sha256": lib.sha256(src),
                                              "first_edition_pages": len(old), "revised_pages": len(new)})


if __name__ == "__main__":
    main()
