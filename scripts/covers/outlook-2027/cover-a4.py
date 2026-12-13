"""Fit the approved Outlook 2027 cover to an A4 sheet for the book's print edition, without changing the cover.

  python -I scripts/covers/outlook-2027/cover-a4.py [--src NAME] [--out NAME] [--sheet <contact.png>]

The book's cover (assets/img/research/covers/outlook-2027-book-cover-print.jpg by default, the approved cover with
the book's deck from cover-book.mjs, 2048 x 3072) is 2:3 and A4 is 210:297, so set
at the full height of the sheet it left a strip of plain page on each side, in a slightly different paper tone, and
the shapes that run off the cover's edge (the river and the coal barge on the left, the tanker and the road of dates
on the right) stopped short of the sheet's edge.

This widens the cover by 62 px on each side to the A4 shape. Nothing inside the original 2048 columns moves or
changes (the script asserts it). Each row of each new strip is filled one of three ways, measured from the cover:
  - plain paper at the edge and in the 62 columns next to it: the paper mirrored at the edge, so its grain carries on;
  - a shape that runs off the edge: the shape carried on by copying its own last 62 columns outward, shifted along
    the shape's slope (measured by matching the shape at the edge with the shape 62 columns in), so the crayon
    strokes keep their direction instead of folding into a chevron as a mirror would;
  - a shape that ends just short of the edge (the coal heap, the plane's last trail dash): plain paper, taken from
    a blank patch at the top of the same cover, so nothing is invented beyond the drawing.
A pixel counts as ink when it sits more than INK luma levels below the cover's paper after a 3 px blur. The paper's
own grain (standard deviation about 6 levels) stays within 3 standard deviations of it. Writes
outlook-2027-book-cover-a4.jpg next to the source by default. The source stays as it is. --sheet writes full-size
crops of every seam with ink near it.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

sys.stdout.reconfigure(encoding='utf-8')
COV = Path(__file__).resolve().parents[3] / 'assets' / 'img' / 'research' / 'covers'
INK = 18
EDGE = 4          # columns that decide whether a shape touches the edge
FEATHER = 3       # rows over which one fill hands over to the next
MAXDY = 60        # largest slope shift tried, in rows per 62 columns
NEAR = 6          # ink pixels in a row of the 62 columns next to the edge that count as a shape there

arg = lambda flag, default: sys.argv[sys.argv.index(flag) + 1] if flag in sys.argv else default
src = Image.open(COV / arg('--src', 'outlook-2027-book-cover-print.jpg')).convert('RGB')
w, h = src.size
target = round(h * 210 / 297)
left = (target - w) // 2
right = target - w - left
if left < 0 or left > 120 or left != right:
    raise SystemExit(f'Unexpected cover size {w} x {h}: would pad {left} and {right} px')
P = left
a = np.asarray(src).astype(np.float32)
Y = np.array([0.299, 0.587, 0.114], np.float32)
blur = np.asarray(src.filter(ImageFilter.BoxBlur(1))).astype(np.float32) @ Y

# The paper: the band above the first lettering is plain paper across the whole width.
top = int(np.argmax(((a @ Y) < np.median((a @ Y)[:40]) - 45).sum(1) > 3))
patch = a[4:top - 8]
paper = patch.reshape(-1, 3).mean(0)
ink = blur < float(paper @ Y) - INK

mirror = np.pad(a, ((0, 0), (P, P), (0, 0)), mode='reflect')
tile = patch[np.resize(np.arange(patch.shape[0]), h)][:, np.resize(np.arange(patch.shape[1]), P)]


def runs(mask):
    out, r0 = [], None
    for y, v in enumerate(list(mask) + [False]):
        if v and r0 is None:
            r0 = y
        if not v and r0 is not None:
            out.append((r0, y - 1)); r0 = None
    return out


def feather(mask):
    k = np.ones(2 * FEATHER + 1, np.float32) / (2 * FEATHER + 1)
    return np.clip(np.convolve(mask.astype(np.float32), k, 'same'), 0, 1)


out = mirror.copy()
report = []
for name in ('left', 'right'):
    if name == 'left':
        edge, inner, win = slice(0, EDGE), slice(P - EDGE, P), slice(0, P)
        dst = slice(0, P)
    else:
        edge, inner, win = slice(w - EDGE, w), slice(w - P, w - P + EDGE), slice(w - P, w)
        dst = slice(P + w, P + w + P)
    at_edge = ink[:, edge].mean(1) > 0.5
    # a row has a shape near the edge when at least NEAR ink pixels sit in the 62 columns, for at least 3 rows running
    near = np.zeros(h, bool)
    for r0, r1 in runs(ink[:, win].sum(1) >= NEAR):
        if r1 - r0 >= 2:
            near[r0:r1 + 1] = True
    shape_rows = np.zeros(h, bool)
    copy = np.zeros((h, P, 3), np.float32)
    done = []
    for r0, r1 in runs(at_edge):
        if r1 - r0 < 3:
            continue
        lo, hi = max(0, r0 - 40), min(h, r1 + 41)
        e = ink[lo:hi, edge].mean(1)
        best, dy = None, 0
        for d in range(-MAXDY, MAXDY + 1):
            ys = np.clip(np.arange(lo, hi) + d, 0, h - 1)
            m = np.abs(e - ink[ys][:, inner].mean(1)).mean()
            if best is None or m < best - 1e-6 or (abs(m - best) < 1e-6 and abs(d) < abs(dy)):
                best, dy = m, d
        # the copy reaches one feather further than the rows it is weighted on, so the hand-over never blends in blank rows
        c0, c1 = max(0, r0 - 3 * FEATHER), min(h, r1 + 3 * FEATHER + 1)
        ys = np.clip(np.arange(c0, c1) + dy, 0, h - 1)
        copy[c0:c1] = a[ys][:, win]
        shape_rows[max(0, r0 - 2 * FEATHER):min(h, r1 + 2 * FEATHER + 1)] = True
        done.append((r0, r1, dy))
    # Paper covers every row whose mirror would show ink, plus a feather either side, so no mirrored stroke shows faintly
    # in the hand-over rows.
    paper_rows = (np.convolve(near.astype(np.float32), np.ones(4 * FEATHER + 1), 'same') > 0) & ~shape_rows
    wc = feather(shape_rows)[:, None, None]
    wp = feather(paper_rows)[:, None, None] * (1 - wc)
    out[:, dst] = mirror[:, dst] * (1 - wc - wp) + copy * wc + tile * wp
    report.append((name, done, runs(paper_rows)))

out = np.clip(np.rint(out), 0, 255).astype(np.uint8)
assert np.array_equal(out[:, P:P + w], np.asarray(src)), 'the original columns must be unchanged'
dest = COV / arg('--out', 'outlook-2027-book-cover-a4.jpg')
Image.fromarray(out).save(dest, quality=92, subsampling=0, optimize=True, dpi=(round(target / (210 / 25.4)), round(h / (297 / 25.4))))
print(f'Wrote {dest.name}: {target} x {h}, the {w} x {h} cover widened by {P} px on each side.')
for name, done, paper_runs in report:
    print(f'  {name}: shapes carried on in rows ' + (', '.join(f'{r0} to {r1} (shift {dy})' for r0, r1, dy in done) or 'none'))
    print(f'  {name}: plain paper beside shapes that end short of the edge in rows ' + (', '.join(f'{r0} to {r1}' for r0, r1 in paper_runs) or 'none'))

if '--sheet' in sys.argv:
    sheet = Path(sys.argv[sys.argv.index('--sheet') + 1])
    crops = []
    for name, done, paper_runs in report:
        for r0, r1 in [(r0, r1) for r0, r1, _ in done] + [r for r in paper_runs if r[1] - r[0] >= 8]:
            y0, y1 = max(0, r0 - 80), min(h, r1 + 80)
            x0 = 0 if name == 'left' else target - 260
            c = out[y0:y1, x0:x0 + 260].copy()
            c[:6, P if name == 'left' else 260 - P - 1] = (255, 0, 255)   # a tick at the seam, outside the art
            crops.append(c)
    hmax = max(c.shape[0] for c in crops)
    board = np.full((hmax, sum(c.shape[1] + 12 for c in crops), 3), 255, np.uint8)
    x = 0
    for c in crops:
        board[:c.shape[0], x:x + c.shape[1]] = c
        x += c.shape[1] + 12
    Image.fromarray(board).save(sheet)
    print(f'Wrote {sheet}')
