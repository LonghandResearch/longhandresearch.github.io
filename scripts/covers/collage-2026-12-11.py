"""Cover for the IHSG weekly of 7 to 11 December 2026: "the level".

A paper-cut illustration, the sequel to scripts/covers/collage-2026-12-04.py. No lettering, no
people, no photograph and no generative model. Every size is a measured quantity from the week.

- The ink rule is last week's close. The ground under it has opened. The pit is 216.200 index points
  deep, the week's loss, on one scale of pixels per point.
- At the bottom lie the five stocks that cost the most, each block as tall as its points: BBRI, BMRI,
  BBCA and BBNI as banknote bundles, TPIA printed with benzene rings.
- BRPT, already a cracked red block on last week's cover, and ASII are still falling, on the same scale.
- A brass spirit level lies across the pit with its bubble dead centre. It is our neutral call.
- One coin for each of the 520 IHSG stocks: 58 that rose in gold above the rule, then 82 unchanged as
  rings and 380 that fell in pale red below it. The two cream coins are the median pair.

Every value is read from weekly/idx-week-stocks-2026-12-11.csv.
Run from the repository root: python -I scripts/covers/collage-2026-12-11.py <out.png>
"""
import csv, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1]
rng = np.random.default_rng(1211)
W, H = 2048, 3072


def hexc(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def shade(c, k):
    """k > 0 lightens toward white, k < 0 darkens toward black."""
    return tuple(int(v + (255 - v) * k) if k > 0 else int(v * (1 + k)) for v in c)


PAPER, INK, GOLD, COPPER = (hexc(h) for h in ('#f2ebdd', '#1b1a17', '#e3a82b', '#c8643a'))
BLUE, SAGE, PLUM = (hexc(h) for h in ('#4f7397', '#7f9a6f', '#8f7a9c'))
RED, PALE_RED, CREAM = (hexc(h) for h in ('#df3b2a', '#eab2a3', '#efe6d2'))

rows = list(csv.DictReader(open('weekly/idx-week-stocks-2026-12-11.csv', encoding='utf-8')))
pts = {r['ticker']: float(r['pts']) for r in rows}
loss = -sum(pts.values())
order5 = sorted(pts, key=pts.get)[:7]
assert order5 == ['BBRI', 'BMRI', 'BBCA', 'TPIA', 'BBNI', 'BRPT', 'ASII'], order5
move = [float(r['close']) - float(r['prevClose']) for r in rows]
up, down = sum(v > 0 for v in move), sum(v < 0 for v in move)
flat = len(rows) - up - down
assert (len(rows), up, down, flat) == (520, 58, 380, 82) and abs(loss - 216.2) < 0.01, loss

RULE, FLOOR = 1310, 2950
PX = (FLOOR - RULE) / loss
PIT0, PIT1 = 210, 1000
DX, DY = 96, -56
img = Image.new('RGB', (W, H), PAPER)


def mask_of(poly):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    return m


def drop_shadow(polys, off=(16, 22), blur=14, alpha=0.34):
    m = Image.new('L', (W, H), 0)
    for p in polys:
        ImageDraw.Draw(m).polygon(p, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * alpha))
    sh = Image.new('L', (W, H), 0)
    sh.paste(m, off)
    img.paste(Image.new('RGB', (W, H), (20, 16, 10)), (0, 0), sh)


def rot(poly, c, deg):
    a = math.radians(deg)
    return [(c[0] + (x - c[0]) * math.cos(a) - (y - c[1]) * math.sin(a),
             c[1] + (x - c[0]) * math.sin(a) + (y - c[1]) * math.cos(a)) for x, y in poly]


def block(box, tex, base, deg=0, width=6):
    """An isometric block with a drawn front face, turned by deg about its centre."""
    x0, y0, x1, y1 = box
    c = ((x0 + x1) / 2, (y0 + y1) / 2)
    front = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    top = [(x0, y0), (x0 + DX, y0 + DY), (x1 + DX, y0 + DY), (x1, y0)]
    side = [(x1, y0), (x1 + DX, y0 + DY), (x1 + DX, y1 + DY), (x1, y1)]
    front, top, side = (rot(p, c, deg) for p in (front, top, side))
    drop_shadow([front, top, side])
    d = ImageDraw.Draw(img)
    d.polygon(top, fill=shade(base, 0.28))
    d.polygon(side, fill=shade(base, -0.28))
    img.paste(tex.rotate(-deg, resample=Image.BICUBIC, center=c), (0, 0), mask_of(front))
    d = ImageDraw.Draw(img)
    for p in (front, top, side):
        d.line(p + [p[0]], fill=INK, width=width, joint='curve')
    return c


def tex_notes(box, base):
    x0, y0, x1, y1 = box
    t = Image.new('RGB', (W, H), base)
    d = ImageDraw.Draw(t)
    for k, yy in enumerate(range(int(y0) + 6, int(y1), 9)):
        d.line([(x0, yy), (x1, yy)], fill=shade(base, 0.22 if k % 3 else -0.18), width=2)
    bx, r = (x0 + x1) / 2 - 60, min(30, (y1 - y0) * 0.3)
    d.rectangle((bx, y0, bx + 120, y1), fill=CREAM)
    for x in (bx, bx + 120):
        d.line([(x, y0), (x, y1)], fill=shade(CREAM, -0.3), width=3)
    d.ellipse((bx + 60 - r, (y0 + y1) / 2 - r, bx + 60 + r, (y0 + y1) / 2 + r), outline=shade(base, -0.1), width=6)
    return t


def tex_benzene(box, base):
    x0, y0, x1, y1 = box
    t = Image.new('RGB', (W, H), base)
    d = ImageDraw.Draw(t)
    r = 42
    for j, cy in enumerate(np.arange(y0 + 10, y1 + r, r * 1.5)):
        for cx in np.arange(x0 - r + (j % 2) * r * 0.866, x1 + r, r * 1.732):
            h = [(cx + r * math.cos(math.radians(30 + 60 * k)), cy + r * math.sin(math.radians(30 + 60 * k))) for k in range(6)]
            d.line(h + [h[0]], fill=shade(base, -0.25), width=5)
            d.ellipse((cx - r * .45, cy - r * .45, cx + r * .45, cy + r * .45), outline=shade(base, 0.25), width=4)
    return t


# ----- a pale sun going down behind the rule, then the rock -----
d = ImageDraw.Draw(img)
sx, sr = 655, 290
d.ellipse((sx - sr, RULE - sr, sx + sr, RULE + sr), fill=hexc('#f5dfa8'))
for k in range(1, 7):
    d.ellipse((sx - sr + k * 32, RULE - sr + k * 32, sx + sr - k * 32, RULE + sr - k * 32), outline=hexc('#efd394'), width=3)

strata = ['#24344a', '#1e2c3f', '#2a3b52', '#1a2637', '#233247', '#18222f', '#202d40']
xs = np.linspace(0, W, 40)
edge = lambda i: [(x, RULE if i == 0 else H + 10 if i == len(strata) else RULE + (H - RULE) * i / len(strata) + 22 * math.sin(x / 260 + i * 1.7)) for x in xs]
for i, c in enumerate(strata):
    d.polygon(edge(i) + edge(i + 1)[::-1], fill=hexc(c))
for _ in range(4600):
    x, y, r = rng.uniform(0, W), rng.uniform(RULE + 20, H), rng.uniform(1.5, 4.5)
    d.ellipse((x - r, y - r, x + r, y + r), fill=hexc(rng.choice(['#3a4d66', '#131c27', '#4a5e78'])))
for vy in (1640, 2140, 2600, 2980):
    d.line([(x, vy + 40 * math.sin(x / 190 + vy) + 15 * math.sin(x / 47)) for x in np.linspace(0, W, 60)], fill=hexc('#5d6f86'), width=4)

# ----- the pit: paper shows through the torn rock, darker with depth -----
ys = np.arange(RULE, FLOOR, 74)
left = [(PIT0 + (0 if k == 0 else rng.uniform(-26, 20)), y) for k, y in enumerate(ys)] + [(PIT0, FLOOR)]
right = [(PIT1 + (0 if k == 0 else rng.uniform(-20, 26)), y) for k, y in enumerate(ys)] + [(PIT1, FLOOR)]
pit = left + right[::-1]
g = np.clip((np.arange(H) - RULE) / (FLOOR - RULE), 0, 1)[:, None, None]
wall = np.array(hexc('#eadfc6')) * (1 - g) + np.array(hexc('#b9a37c')) * g
img.paste(Image.fromarray(np.broadcast_to(wall, (H, W, 3)).astype(np.uint8)), (0, 0), mask_of(pit))
d = ImageDraw.Draw(img)
d.polygon(left + [(x + 58, y) for x, y in left[::-1]], fill=hexc('#a28c66'))  # the wall in shade
d.line(left + right[::-1], fill=INK, width=8, joint='curve')

# ----- the five largest losses, on the floor -----
look = {'BBRI': (tex_notes, BLUE, -10, 0), 'BMRI': (tex_notes, GOLD, 26, 0), 'BBCA': (tex_notes, SAGE, -30, 0),
        'TPIA': (tex_benzene, PLUM, 34, 0), 'BBNI': (tex_notes, COPPER, -6, -4)}
X0, X1, y = 296, 836, FLOOR - 4
for t in order5[:5]:
    fn, base, dx, deg = look[t]
    h = -pts[t] * PX
    lift = 20 if deg else 0  # the top block has landed on one corner
    box = (X0 + dx, y - h - lift, X1 + dx, y - lift)
    block(box, fn(box, base), base, deg)
    y -= h

# ----- BRPT and ASII, still falling -----
for t, cx, cy, deg, seed in (('ASII', 640, 1960, -13, 5), ('BRPT', 560, 1650, 17, 9)):
    h, w = -pts[t] * PX, 460
    box = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
    r = np.random.default_rng(seed)
    d = ImageDraw.Draw(img)
    for k in range(4):
        sx_, sy_ = rot([(box[0] + 70 + k * 120, box[1] + DY)], (cx, cy), deg)[0]
        d.line([(sx_, sy_ - 36), (sx_, sy_ - 36 - r.uniform(50, 90))], fill=INK, width=6)
    block(box, Image.new('RGB', (W, H), RED), RED, deg)
    d = ImageDraw.Draw(img)
    crack = [(cx + 40 + (-14 if k % 2 else 14) + r.uniform(-5, 5), box[1] + h * k / 5) for k in range(6)]
    d.line(rot(crack, (cx, cy), deg), fill=INK, width=6, joint='curve')
    for k in range(5):
        p = rot([(box[2] + r.uniform(20, 90), box[1] + r.uniform(-60, 60))], (cx, cy), deg)[0]
        s = r.uniform(14, 28)
        d.polygon(rot([p, (p[0] + s, p[1] + s * .3), (p[0] + s * .4, p[1] + s)], p, r.uniform(0, 90)), fill=RED, outline=INK)

# ----- last week's close, broken over the pit -----
d = ImageDraw.Draw(img)
d.rectangle((0, RULE - 10, PIT0 + 14, RULE + 10), fill=INK)
d.rectangle((PIT1 - 14, RULE - 10, W, RULE + 10), fill=INK)

# ----- the spirit level, bubble dead centre -----
bx0, bx1, by0, by1 = 96, 1060, RULE - 148, RULE - 10
t = Image.new('RGB', (W, H), GOLD)
dt = ImageDraw.Draw(t)
dt.rectangle((bx0, by0, bx1, by0 + 22), fill=shade(GOLD, 0.4))
dt.rectangle((bx0, by1 - 26, bx1, by1), fill=shade(GOLD, -0.2))
for x in (bx0, bx1 - 62):
    dt.rectangle((x, by0, x + 62, by1), fill=shade(COPPER, -0.1))
for x in (bx0 + 150, bx1 - 150):
    dt.ellipse((x - 34, by0 + 36, x + 34, by1 - 34), fill=shade(GOLD, -0.35), outline=INK, width=5)
for gx in (bx0 + 250, bx1 - 300):
    dt.polygon([(gx, by0 + 22), (gx + 34, by0 + 22), (gx - 16, by1 - 26), (gx - 50, by1 - 26)], fill=shade(GOLD, 0.45))
block((bx0, by0, bx1, by1), t, GOLD, 0)
d = ImageDraw.Draw(img)
mx, my = (bx0 + bx1) / 2, (by0 + by1) / 2
d.rounded_rectangle((mx - 170, my - 42, mx + 170, my + 42), 42, fill=hexc('#b9d36a'), outline=INK, width=7)
d.rounded_rectangle((mx - 140, my + 12, mx + 140, my + 28), 8, fill=hexc('#a3bf52'))
d.ellipse((mx - 48, my - 32, mx + 48, my + 18), fill=hexc('#f6fbe6'), outline=INK, width=5)
for x in (mx - 62, mx + 62):
    d.line([(x, my - 40), (x, my + 40)], fill=INK, width=7)

# ----- 520 stocks as coins, sorted, with the rule where the risers end -----
cols, pitch, R = 17, 46, 18
gx0 = 1204
d = ImageDraw.Draw(img)


def coin(cx, cy, base):
    d.ellipse((cx - R + 3, cy - R + 5, cx + R + 3, cy + R + 5), fill=shade(base, -0.45))
    d.ellipse((cx - R, cy - R, cx + R, cy + R), fill=base)
    d.ellipse((cx - R + 6, cy - R + 6, cx + R - 6, cy + R - 6), outline=shade(base, 0.35), width=3)


for i in range(up):  # stacked up from the rule
    coin(gx0 + (i % cols) * pitch + pitch / 2, RULE - 38 - (i // cols) * pitch, GOLD)
median = {len(rows) // 2 - 1 - up, len(rows) // 2 - up}  # sorted: risers, unchanged, fallers by size of loss
for i in range(flat + down):
    cx, cy = gx0 + (i % cols) * pitch + pitch / 2, RULE + 56 + (i // cols) * pitch
    if i < flat:
        d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=hexc('#8fa0b5'), width=4)
    else:
        coin(cx, cy, hexc('#fffaf0') if i in median else PALE_RED)

# ----- print grain and a slight paper vignette -----
arr = np.asarray(img, dtype=np.float32) + rng.normal(0, 6, (H, W, 1)).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W]
arr *= (1 - 0.07 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2))[..., None]
Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(out)
print('written', out, 'loss', round(loss, 3), 'px per point', round(PX, 3))
