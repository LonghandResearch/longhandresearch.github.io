"""Cover for the IHSG weekly of 30 November to 4 December 2026: "the stack".

A paper-cut illustration in which every object's size is a measured quantity from the week. No
lettering, no people, no photograph, no generative model, and no imagery reused from earlier covers.

- The ink rule is last week's close. Above it stands one column whose front height is the week's net
  gain of 72.232 index points, on one scale of pixels per point.
- The column's foundation is the five stocks that made 61.79% of the gain, each block as tall as its
  points and drawn as what the company deals in: AMMN a gold bar, BBCA a banknote bundle, TLKM a
  block printed with signal arcs, TPIA a block printed with benzene rings, MDKA a hammered copper
  plate.
- Above them, a loose ream of thin slips: the rest of the index, net, 27.601 points.
- Below the rule, in the rock strata, two cracked red blocks fall away: BRPT and BRMS, the two stocks
  MSCI removed, each as tall as the points it took off the index on the same scale.
- At the right, one coin for each of the 522 IHSG members, sorted: risers in gold, unchanged as empty
  rings, fallers in pale red. The two ink coins are the median pair, in the unchanged band: the
  median member did not move.

Every value is read from weekly/idx-week-stocks-2026-12-04.csv.

Run from the repository root:
python -I scripts/covers/collage-2026-12-04.py <out.png>
"""
import sys, csv, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1]
rng = np.random.default_rng(1204)
W, H = 2048, 3072


def hexc(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def shade(c, k):
    """k > 0 lightens toward white, k < 0 darkens toward black."""
    return tuple(int(v + (255 - v) * k) if k > 0 else int(v * (1 + k)) for v in c)


PAPER, INK = hexc('#f2ebdd'), hexc('#1b1a17')
GOLD, COPPER = hexc('#e3a82b'), hexc('#c8643a')
BLUE, SAGE, PLUM = hexc('#4f7397'), hexc('#7f9a6f'), hexc('#8f7a9c')
RED, PALE_RED, CREAM = hexc('#df3b2a'), hexc('#eab2a3'), hexc('#efe6d2')

rows = list(csv.DictReader(open('weekly/idx-week-stocks-2026-12-04.csv', encoding='utf-8')))
pts = {r['ticker']: float(r['pts']) for r in rows}
total = sum(pts.values())
five = sorted(pts, key=pts.get, reverse=True)[:5]
assert five == ['AMMN', 'BBCA', 'TLKM', 'TPIA', 'MDKA'], five
rest = total - sum(pts[t] for t in five)
up = sum(1 for v in pts.values() if v > 0)
down = sum(1 for v in pts.values() if v < 0)
flat = len(pts) - up - down
assert (len(pts), up, down, flat) == (522, 247, 135, 140)

BASE = 2450            # last week's close; the top third stays clear for the site's headline
COL_H = 1250
PX = COL_H / total     # pixels per index point
CX0, CX1 = 260, 880    # column front width
DX, DY = 96, -56       # isometric depth

img = Image.new('RGB', (W, H), PAPER)


def mask_of(poly):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    return m


def paste_texture(tex, poly):
    img.paste(tex, (0, 0), mask_of(poly))


def drop_shadow(polys, off=(16, 22), blur=14, alpha=0.30):
    m = Image.new('L', (W, H), 0)
    dm = ImageDraw.Draw(m)
    for p in polys:
        dm.polygon(p, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * alpha))
    sh = Image.new('L', (W, H), 0)
    sh.paste(m, off)
    img.paste(Image.new('RGB', (W, H), (20, 16, 10)), (0, 0), sh)


def rot(poly, c, deg):
    a = math.radians(deg)
    return [(c[0] + (x - c[0]) * math.cos(a) - (y - c[1]) * math.sin(a),
             c[1] + (x - c[0]) * math.sin(a) + (y - c[1]) * math.cos(a)) for x, y in poly]


def faces(x0, y0, x1, y1):
    front = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    top = [(x0, y0), (x0 + DX, y0 + DY), (x1 + DX, y0 + DY), (x1, y0)]
    side = [(x1, y0), (x1 + DX, y0 + DY), (x1 + DX, y1 + DY), (x1, y1)]
    return front, top, side


def flat_tex(c):
    return Image.new('RGB', (W, H), c)


def outline(polys, width=6):
    d = ImageDraw.Draw(img)
    for p in polys:
        d.line(p + [p[0]], fill=INK, width=width, joint='curve')


# ----- textures for the front faces -----

def tex_gold(box):
    x0, y0, x1, y1 = box
    t = Image.new('RGB', (W, H), GOLD)
    d = ImageDraw.Draw(t)
    inset = 34  # chamfered bar: an inner raised face
    d.rectangle((x0 + inset, y0 + inset * 0.7, x1 - inset, y1 - inset * 0.7), fill=shade(GOLD, 0.18))
    d.polygon([(x0, y0), (x0 + inset, y0 + inset * 0.7), (x0 + inset, y1 - inset * 0.7), (x0, y1)], fill=shade(GOLD, -0.12))
    d.polygon([(x1, y1), (x1 - inset, y1 - inset * 0.7), (x0 + inset, y1 - inset * 0.7), (x0, y1)], fill=shade(GOLD, -0.22))
    for gx, gw in ((x0 + 150, 46), (x0 + 230, 16), (x0 + 420, 30)):  # glints
        d.polygon([(gx, y0 + inset), (gx + gw, y0 + inset), (gx + gw - 90, y1 - inset), (gx - 90, y1 - inset)], fill=shade(GOLD, 0.45))
    hx, hy = x0 + (x1 - x0) * 0.62, y0 + (y1 - y0) * 0.38  # stamped hallmark, no lettering
    d.rectangle((hx, hy, hx + 150, hy + 74), outline=shade(GOLD, -0.35), width=5)
    for k in range(4):
        d.line([(hx + 20, hy + 18 + k * 13), (hx + 130, hy + 18 + k * 13)], fill=shade(GOLD, -0.25), width=3)
    return t


def tex_notes(box):
    x0, y0, x1, y1 = box
    t = Image.new('RGB', (W, H), BLUE)
    d = ImageDraw.Draw(t)
    for yy in range(int(y0) + 6, int(y1), 9):  # the edges of stacked notes
        d.line([(x0, yy), (x1, yy)], fill=shade(BLUE, 0.22 if (yy // 9) % 3 else -0.18), width=2)
    bx = (x0 + x1) / 2 - 60
    d.rectangle((bx, y0, bx + 120, y1), fill=CREAM)  # paper band
    d.line([(bx, y0), (bx, y1)], fill=shade(CREAM, -0.3), width=3)
    d.line([(bx + 120, y0), (bx + 120, y1)], fill=shade(CREAM, -0.3), width=3)
    d.ellipse((bx + 34, (y0 + y1) / 2 - 26, bx + 86, (y0 + y1) / 2 + 26), outline=shade(BLUE, -0.1), width=5)
    return t


def tex_signal(box):
    x0, y0, x1, y1 = box
    t = Image.new('RGB', (W, H), SAGE)
    d = ImageDraw.Draw(t)
    cx, cy = x0 + 120, y1 + 10
    for r in range(70, 900, 64):
        d.arc((cx - r, cy - r, cx + r, cy + r), 200, 340, fill=shade(SAGE, -0.28), width=12)
    d.ellipse((cx - 30, cy - 50, cx + 30, cy + 10), fill=shade(SAGE, -0.4))
    return t


def tex_benzene(box):
    x0, y0, x1, y1 = box
    t = Image.new('RGB', (W, H), PLUM)
    d = ImageDraw.Draw(t)
    r = 42
    for j, cy in enumerate(np.arange(y0 + 10, y1 + r, r * 1.5)):
        for cx in np.arange(x0 - r + (j % 2) * r * 0.866, x1 + r, r * 1.732):
            hexp = [(cx + r * math.cos(math.radians(30 + 60 * k)), cy + r * math.sin(math.radians(30 + 60 * k))) for k in range(6)]
            d.line(hexp + [hexp[0]], fill=shade(PLUM, -0.25), width=5)
            d.ellipse((cx - r * 0.45, cy - r * 0.45, cx + r * 0.45, cy + r * 0.45), outline=shade(PLUM, 0.25), width=4)
    return t


def tex_copper(box):
    x0, y0, x1, y1 = box
    t = Image.new('RGB', (W, H), COPPER)
    d = ImageDraw.Draw(t)
    for _ in range(70):  # hammer dimples, lit from the top left
        x, y = rng.uniform(x0 + 10, x1 - 10), rng.uniform(y0 + 8, y1 - 8)
        r = rng.uniform(10, 20)
        d.ellipse((x - r, y - r * 0.8, x + r, y + r * 0.8), fill=shade(COPPER, -0.08))
        d.arc((x - r, y - r * 0.8, x + r, y + r * 0.8), 200, 330, fill=shade(COPPER, -0.32), width=4)
        d.arc((x - r, y - r * 0.8, x + r, y + r * 0.8), 20, 150, fill=shade(COPPER, 0.35), width=4)
    return t


def block(box, front_tex, base):
    front, top, side = faces(*box)
    drop_shadow([front, top, side])
    paste_texture(flat_tex(shade(base, 0.28)), top)
    paste_texture(flat_tex(shade(base, -0.28)), side)
    paste_texture(front_tex, front)
    outline([front, top, side])


# ----- ground: paper above, rock strata below the rule -----
d = ImageDraw.Draw(img)
d.ellipse((60, 1060, 1160, 2160), fill=hexc('#f5dfa8'))  # a pale metal sun behind the column
for k in range(9):
    d.ellipse((60 + k * 30, 1060 + k * 30, 1160 - k * 30, 2160 - k * 30), outline=hexc('#efd394'), width=3)

strata = ['#24344a', '#1e2c3f', '#2a3b52', '#1a2637', '#233247', '#18222f']
xs = np.linspace(0, W, 40)
y = BASE
for i, c in enumerate(strata):
    nxt = BASE + (H - BASE) * (i + 1) / len(strata)
    top_edge = [(x, (BASE if i == 0 else y + 22 * math.sin(x / 260 + i * 1.7))) for x in xs]
    last = i == len(strata) - 1
    bot_edge = [(x, H + 10 if last else nxt + 22 * math.sin(x / 260 + (i + 1) * 1.7)) for x in xs[::-1]]
    d.polygon(top_edge + bot_edge, fill=hexc(c))
    y = nxt
for _ in range(2600):  # grit in the rock
    x, yy = rng.uniform(0, W), rng.uniform(BASE + 20, H)
    r = rng.uniform(1.5, 4.5)
    d.ellipse((x - r, yy - r, x + r, yy + r), fill=hexc(rng.choice(['#3a4d66', '#131c27', '#4a5e78'])))
for vy in (2640, 2900):  # pale veins in the rock
    vx = np.linspace(0, W, 60)
    d.line([(x, vy + 40 * math.sin(x / 190) + 15 * math.sin(x / 47)) for x in vx], fill=hexc('#5d6f86'), width=4)

# ----- the column -----
textures = {'AMMN': (tex_gold, GOLD), 'BBCA': (tex_notes, BLUE), 'TLKM': (tex_signal, SAGE),
            'TPIA': (tex_benzene, PLUM), 'MDKA': (tex_copper, COPPER)}
shifts = {'AMMN': 0, 'BBCA': 30, 'TLKM': -22, 'TPIA': 26, 'MDKA': -12}
y = BASE
for t in five:
    h = pts[t] * PX
    box = (CX0 + shifts[t], y - h, CX1 + shifts[t], y)
    fn, base = textures[t]
    block(box, fn(box), base)
    y -= h

# The rest of the index: a loose ream of slips, total height = 27.601 points
h = rest * PX
n = 22
sh = h / n
for k in range(n):
    off = rng.uniform(-26, 26)
    y1 = y - k * sh
    box = (CX0 + 8 + off, y1 - sh, CX1 + 8 + off, y1)
    c = CREAM if k % 2 else shade(CREAM, -0.06)
    front, top, side = faces(*box)
    if k == 0:
        drop_shadow([front, top, side])
    paste_texture(flat_tex(shade(c, 0.25)), top)
    paste_texture(flat_tex(shade(c, -0.2)), side)
    paste_texture(flat_tex(c), front)
    d = ImageDraw.Draw(img)
    for xx in np.arange(box[0] + 40, box[2] - 30, 46):  # a line of tiny print on each slip
        d.line([(xx, (box[1] + box[3]) / 2), (xx + rng.uniform(14, 34), (box[1] + box[3]) / 2)], fill=shade(c, -0.35), width=4)
    outline([front, top, side], width=4)

# ----- last week's close -----
d = ImageDraw.Draw(img)
d.rectangle((0, BASE - 10, W, BASE + 10), fill=INK)


# ----- BRPT and BRMS: cracked red blocks falling into the rock -----
def falling(box, deg, crack_seed):
    front, top, side = faces(*box)
    c = ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)
    front, top, side = (rot(p, c, deg) for p in (front, top, side))
    drop_shadow([front, top, side], off=(26, 34), blur=18, alpha=0.5)
    paste_texture(flat_tex(shade(RED, 0.3)), top)
    paste_texture(flat_tex(shade(RED, -0.32)), side)
    paste_texture(flat_tex(RED), front)
    d = ImageDraw.Draw(img)
    r = np.random.default_rng(crack_seed)
    cx_ = box[0] + 240
    crack = [(cx_ + (-14 if k % 2 else 14) + r.uniform(-5, 5), box[1] + (box[3] - box[1]) * k / 5) for k in range(6)]
    d.line(rot(crack, c, deg), fill=INK, width=6, joint='curve')
    outline([front, top, side])
    for k in range(4):  # speed marks: vertical, above the falling block
        sx, sy = rot([(box[0] + 110 + k * 140, box[1] + DY)], c, deg)[0]
        d.line([(sx, sy - 40), (sx, sy - 40 - r.uniform(50, 90))], fill=hexc('#e9dccb'), width=6)
    for k in range(5):  # chips breaking off
        px, py = rot([(box[2] + r.uniform(20, 120), box[1] + r.uniform(-40, 80))], c, deg)[0]
        s = r.uniform(12, 26)
        d.polygon(rot([(px, py), (px + s, py + s * 0.3), (px + s * 0.4, py + s)], (px, py), r.uniform(0, 90)), fill=RED, outline=INK)


# BRMS first, so BRPT sits in front of BRMS's speed marks
falling((1170, 2860, 1170 + (CX1 - CX0), 2860 + abs(pts['BRMS']) * PX), -9, 11)
falling((1010, 2600, 1010 + (CX1 - CX0), 2600 + abs(pts['BRPT']) * PX), 14, 7)

# ----- 522 members as coins, sorted: risers, unchanged, fallers -----
cols, pitch = 20, 44
gx0, gy0 = 1110, BASE - COL_H - DY
order = ['up'] * up + ['flat'] * flat + ['down'] * down
median = {len(order) // 2 - 1, len(order) // 2}
assert all(order[i] == 'flat' for i in median)
d = ImageDraw.Draw(img)
R = 18
for i, kind in enumerate(order):
    cx, cy = gx0 + (i % cols) * pitch + pitch / 2, gy0 + (i // cols) * pitch + pitch / 2
    base = INK if i in median else {'up': GOLD, 'down': PALE_RED}.get(kind)
    if base is None:
        d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=hexc('#a39a88'), width=3)
        continue
    d.ellipse((cx - R + 3, cy - R + 5, cx + R + 3, cy + R + 5), fill=shade(base, -0.4) if base != INK else (0, 0, 0))
    d.ellipse((cx - R, cy - R, cx + R, cy + R), fill=base)
    d.ellipse((cx - R + 6, cy - R + 6, cx + R - 6, cy + R - 6), outline=shade(base, 0.3) if base != INK else (80, 78, 72), width=3)

# ----- print grain and a slight paper vignette -----
arr = np.asarray(img, dtype=np.float32)
arr += rng.normal(0, 6, (H, W, 1)).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W]
vig = 1 - 0.07 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
arr *= vig[..., None]
Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(out)
print('written', out, 'total', round(total, 3), 'rest', round(rest, 3), 'px/pt', round(PX, 2))
