"""How full the last page of each chapter of the printed book is, the measurement behind TAIL in
scripts/outlook-2027-book-print.mjs.

  python -I scripts/outlook-2027-book-tails.py [book.pdf]

Reads the chapter starts from the book's bookmarks (level 2), takes the page before the next part or chapter as a
chapter's last page, and prints, from emptiest to fullest, how far down the text area (A4 less the 20 mm top and
22 mm bottom margins) anything is printed on that page, with a count of its text lines. The paper painted behind
the sheet or the text area and the running foot are left out. Default: outlook-2027/longhand-outlook-2027-book.pdf.
"""
import sys
from pathlib import Path

import pymupdf

sys.stdout.reconfigure(encoding='utf-8')
pdf = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'outlook-2027' / 'longhand-outlook-2027-book.pdf'
MM = 72 / 25.4


def fill(page):
    w, h = page.rect.width, page.rect.height
    top, bottom = 20 * MM, h - 22 * MM
    y = top
    for kind, (x0, y0, x1, y1) in page.get_bboxlog():
        if y0 >= bottom - 1 or (x1 - x0 > 0.9 * (w - 42 * MM) and y1 - y0 > 0.9 * (bottom - top)):
            continue
        y = max(y, min(y1, bottom))
    return (y - top) / (bottom - top)


doc = pymupdf.open(pdf)
heads = [(lvl, title, page) for lvl, title, page in doc.get_toc() if lvl in (1, 2) and title not in ('Cover', 'Contents')]
rows = []
for k, (lvl, title, page) in enumerate(heads):
    if lvl != 2:
        continue
    first = page - 1
    last = heads[k + 1][2] - 2 if k + 1 < len(heads) else len(doc) - 1
    if last <= first:
        continue
    bottom = doc[last].rect.height - 22 * MM
    lines = sum(1 for b in doc[last].get_text('dict')['blocks'] for ln in b.get('lines', []) if ln['bbox'][1] < bottom - 1)
    rows.append((fill(doc[last]), last + 1, lines, title))
print(f'{pdf.name}: {len(doc)} pages, {len(rows)} chapters longer than one page')
for f, page, lines, title in sorted(rows):
    print(f'{f:6.1%}  page {page:3d}  {lines:3d} lines  {title}')
