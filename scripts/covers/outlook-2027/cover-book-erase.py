"""Clear the six deck lines from the approved Outlook 2027 cover, so the book edition can set its own.

  python -I scripts/covers/outlook-2027/cover-book-erase.py <out.png>

Called by cover-book.mjs. Reads assets/img/research/covers/outlook-2027-cover-print.jpg (2048 x 3072) and writes
the same image with the band under the title (rows 500 to 697, from column 150 to the right edge) cleared of
lettering. That band holds only paper and the deck text: the title ends above row 490 and the crane's apex, the
first drawn shape, starts at row 704 (both measured on the image). Only the ink and a few pixels round it are
replaced, by the band's own paper tone (medians of 22 px blocks of paper pixels, smoothed) with the grain of
the blank strip at the top of the cover laid over it. The rest of the cover is untouched, which the script
asserts.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.stdout.reconfigure(encoding='utf-8')
COV = Path(__file__).resolve().parents[3] / 'assets' / 'img' / 'research' / 'covers'
Y = np.array([0.299, 0.587, 0.114], np.float32)
Y0, Y1, X0 = 500, 698, 150
INK = 200   # luma below this is lettering: the paper sits near 238 with a grain of about 6 levels (measured), so
            # 200 is over six grain widths below it; a 3 px dilation then takes in the faint edges of the letters
BLOCK = 22

src = Image.open(COV / 'outlook-2027-cover-print.jpg').convert('RGB')
a = np.asarray(src).astype(np.float32)
assert a.shape[:2] == (3072, 2048), a.shape
band = a[Y0:Y1, X0:]
ink = ndimage.binary_dilation((band @ Y) < INK, iterations=3)
H, W = band.shape[:2]
gh, gw = (H + BLOCK - 1) // BLOCK, (W + BLOCK - 1) // BLOCK
grid = np.full((gh, gw, 3), np.nan, np.float32)
for i in range(gh):
    for j in range(gw):
        blk = band[i * BLOCK:(i + 1) * BLOCK, j * BLOCK:(j + 1) * BLOCK]
        m = ~ink[i * BLOCK:(i + 1) * BLOCK, j * BLOCK:(j + 1) * BLOCK]
        if m.sum() > 20:
            grid[i, j] = np.median(blk[m], axis=0)
for c in range(3):
    g = grid[:, :, c]
    miss = np.isnan(g)
    if miss.any():
        idx = ndimage.distance_transform_edt(miss, return_distances=False, return_indices=True)
        g[miss] = g[tuple(idx[:, miss])]
grid = ndimage.gaussian_filter(grid, sigma=(1, 1, 0))
bg = np.stack([np.asarray(Image.fromarray(grid[:, :, c]).resize((W, H), Image.BILINEAR)) for c in range(3)], axis=2)
patch = a[4:88]
grain = patch - ndimage.uniform_filter(patch, size=(9, 9, 1))
g = grain[np.resize(np.arange(grain.shape[0]), H)][:, np.resize(np.arange(grain.shape[1]), W)]
w = ndimage.gaussian_filter(ndimage.binary_dilation(ink, iterations=6).astype(np.float32), 3)[:, :, None]
out = a.copy()
out[Y0:Y1, X0:] = band * (1 - w) + (bg + g) * w
out = np.clip(np.rint(out), 0, 255).astype(np.uint8)
orig = np.asarray(src)
assert np.array_equal(out[:Y0 - 1], orig[:Y0 - 1]) and np.array_equal(out[Y1 + 1:], orig[Y1 + 1:]), 'only the deck band may change'
left = (out[Y0:Y1, X0:].astype(np.float32) @ Y).min()
assert left > INK, f'lettering left in the band (luma {left:.0f})'
Image.fromarray(out).save(sys.argv[1])
print(f'Cleared the deck band, rows {Y0} to {Y1 - 1}; darkest pixel left in it: luma {left:.0f}.')
