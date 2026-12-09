"""Measures empty space on every page of the Outlook 2027 print edition.

For each body page it reports the blank share of the text area at the foot of the page and the tallest
blank band inside the text area, in millimetres. Run after building the print edition:
  python scripts/outlook-2027-print-gaps.py [pdf]
A band counts as blank when no pixel in the row is darker than near white. Charts on squared paper are
light grey, so the threshold sits below that tint.
"""
import sys
import pymupdf

pdf = sys.argv[1] if len(sys.argv) > 1 else 'outlook-2027/longhand-outlook-2027.pdf'
doc = pymupdf.open(pdf)
DPI = 50
MM = DPI / 25.4
top, bottom = int(16 * MM), int((297 - 19) * MM)   # the @page text area
rows = []
for n, page in enumerate(doc, 1):
    if n == 1:
        continue  # cover
    pix = page.get_pixmap(dpi=DPI, colorspace=pymupdf.csGRAY)
    w, h, s = pix.width, pix.height, pix.samples
    inked = [min(s[y * w:(y + 1) * w]) < 200 for y in range(top, bottom)]
    last = max((i for i, v in enumerate(inked) if v), default=0)
    first = min((i for i, v in enumerate(inked) if v), default=0)
    run = best = 0
    for v in inked[first:last + 1]:
        run = 0 if v else run + 1
        best = max(best, run)
    foot = (len(inked) - 1 - last) / len(inked)
    rows.append((n, foot, best / MM))
for n, foot, band in rows:
    flag = ' <' if foot > 0.25 or band > 20 else ''
    print(f'page {n:2d}  empty foot {foot:5.0%}  tallest inner gap {band:5.1f} mm{flag}')
print(f'pages {len(rows) + 1}, flagged {sum(1 for _, f, b in rows if f > 0.25 or b > 20)}, '
      f'total empty foot {sum(f for _, f, _ in rows):.1f} pages')
