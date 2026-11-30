"""Collage cover for the November 2026 monthly: squared paper, flat colour blocks, the inked globe
(ihsg-globe-2026-11-27.py rendered with LONGHAND_GLOBE_ONLY=1), a heavy ink grid with one dot on Jakarta,
and a halftone block. Longhand palette. No lettering.
Run from the repository root:
python -I scripts/covers/collage-2026-11-27.py <globe-alpha.png> <out.png>
"""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

random.seed(1130)
np.random.seed(1130)
globe_path, out = sys.argv[1], sys.argv[2]
W, H, CELL = 2048, 3072, 1024

def hexc(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

PAPER, GRID, INK = hexc('#efe9dc'), hexc('#c9d2c5'), hexc('#1c1a16')
TEAL, BLUE, RUST = hexc('#2f9a86'), hexc('#2266a4'), hexc('#c96736')

# Squared paper
img = Image.new('RGB', (W, H), PAPER)
d = ImageDraw.Draw(img)
for x in range(0, W, 48):
    d.line([(x, 0), (x, H)], fill=GRID, width=2)
for y in range(0, H, 48):
    d.line([(0, y), (W, y)], fill=GRID, width=2)

# Flat colour blocks: teal in the middle left, deep blue in the bottom right
blocks = {'teal': (0, CELL, CELL, 2 * CELL), 'blue': (CELL, 2 * CELL, W, H)}
d.rectangle(blocks['teal'], fill=TEAL)
d.rectangle(blocks['blue'], fill=BLUE)

# Halftone block in the top right: ink dots that grow toward the bottom, on the paper
hx0, hy0, hx1, hy1 = CELL + 96, 96, W - 96, CELL - 96
step = 26
for yy in range(hy0, hy1, step):
    t = (yy - hy0) / (hy1 - hy0)
    for xx in range(hx0, hx1, step):
        off = step / 2 if ((yy - hy0) // step) % 2 else 0
        r = 2.0 + 9.0 * t
        d.ellipse([xx + off - r, yy - r, xx + off + r, yy + r], fill=hexc('#2a3640'))

# The globe, scaled into a circle centred where the four lower cells meet
g = Image.open(globe_path).convert('RGBA')
g = g.crop(g.split()[-1].getbbox())
D = 1640
g = g.resize((D, D), Image.LANCZOS)
cx, cy = CELL, 2 * CELL
gx, gy = cx - D // 2, cy - D // 2

def duotone(im, dark, light):
    """Map the globe's brightness onto two colours, like a one-colour print on a coloured block."""
    lum = np.asarray(im.convert('L'), dtype=np.float32) / 255.0
    lum = np.clip((lum - 0.15) / 0.75, 0, 1)
    dk, lt = np.array(dark, np.float32), np.array(light, np.float32)
    rgb = dk[None, None, :] * (1 - lum[..., None]) + lt[None, None, :] * lum[..., None]
    out_im = Image.fromarray(rgb.astype(np.uint8), 'RGB').convert('RGBA')
    out_im.putalpha(im.split()[-1])
    return out_im

full = g
teal_v = duotone(g, hexc('#123d36'), hexc('#bfe6dc'))
blue_v = duotone(g, hexc('#0f2c4d'), hexc('#c4daf0'))
layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
layer.alpha_composite(full, (gx, gy))
for name, ver in (('teal', teal_v), ('blue', blue_v)):
    x0, y0, x1, y1 = blocks[name]
    tmp = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    tmp.alpha_composite(ver, (gx, gy))
    mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).rectangle((x0, y0, x1, y1), fill=255)
    layer.paste(tmp, (0, 0), Image.composite(tmp.split()[-1], Image.new('L', (W, H), 0), mask))
img.paste(layer, (0, 0), layer)

# Jakarta in the collage: its pixel in the globe render, scaled the same way
jk_render = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else None
src_bbox = Image.open(globe_path).split()[-1].getbbox()
s = D / (src_bbox[2] - src_bbox[0])
jx = gx + (jk_render[0] - src_bbox[0]) * s
jy = gy + (jk_render[1] - src_bbox[1]) * s

# A heavy ink grid over the globe, with one intersection on Jakarta, and the dot there
d = ImageDraw.Draw(img)
sp = D / 8
x_lines = [jx + k * sp for k in range(-8, 9) if gx - 4 <= jx + k * sp <= gx + D + 4]
y_lines = [jy + k * sp for k in range(-8, 9) if gy - 4 <= jy + k * sp <= gy + D + 4]
for x in x_lines:
    d.line([(x, y_lines[0]), (x, y_lines[-1])], fill=INK, width=7)
for y in y_lines:
    d.line([(x_lines[0], y), (x_lines[-1], y)], fill=INK, width=7)
R_DOT = 74
d.ellipse([jx - R_DOT, jy - R_DOT, jx + R_DOT, jy + R_DOT], fill=RUST, outline=INK, width=6)

# Print grain over everything
noise = np.random.normal(0, 7, (H, W, 1)).astype(np.float32)
arr = np.asarray(img, dtype=np.float32) + noise
img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
img.save(out)
print('written', out, 'jakarta at', round(jx), round(jy))
