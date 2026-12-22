"""Covers for the IHSG weeklies of 7 to 11 and 14 to 18 December 2026.

Flat colour and one ink line, drawn in code. No photograph, no generative model, no lettering, and
no imagery reused from earlier covers. The counted and measured things come from the frozen files.

2026-12-11, "the glass falls"
- The barometer's dial runs from 4,800 to 5,600 index points. The brass marker stands at last week's
  close and the red hand at this week's. The pale arc is the range eight weeks in ten would end in.
- One raindrop for each of the 380 IHSG stocks that fell and one gull for each of the 58 that rose.
- The four banks stand in the water. Each is sunk by the index points it cost.

2026-12-18, "the way back up"
- The cable passes six pylons, one per close from 11 to 18 December, on one scale.
- The four cabins are BBCA, BBRI, BMRI and TLKM. The area of each is the points it added on Friday.
- One walker for each of the 521 IHSG stocks: 334 that fell in the valley, 104 unchanged on the near
  ledge and 83 that rose on the far one.

Run from the repository root:
python -I scripts/covers/cover-2026-12-late.py 2026-12-11|2026-12-18 <out.png>
"""
import csv, json, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

week, out = sys.argv[1], sys.argv[2]
W, H = 2048, 3072
rng = np.random.default_rng(int(week.replace('-', '')))
INK = (27, 26, 23)


def c(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def shade(k, a):
    return tuple(int(v + (255 - v) * a) if a > 0 else int(v * (1 + a)) for v in k)


rows = list(csv.DictReader(open(f'weekly/idx-week-stocks-{week}.csv', encoding='utf-8')))
stock = {r['ticker']: r for r in rows}
up = sum(float(r['pct']) > 0 for r in rows)
down = sum(float(r['pct']) < 0 for r in rows)
flat = len(rows) - up - down
market = json.load(open(f'weekly/market-{week}.json', encoding='utf-8'))
closes = [market['weekly']['ihsg']['lastWeek']] + [d['close'] for d in market['daily']]

img = Image.new('RGB', (W, H), c('#bfe3ea'))
d = ImageDraw.Draw(img)


def gradient(stops):
    ys = np.arange(H)
    a = np.stack([np.interp(ys, [s[0] for s in stops], [c(s[1])[k] for s in stops]) for k in range(3)], 1)
    img.paste(Image.fromarray(np.repeat(a[:, None, :], W, 1).astype(np.uint8)))


def poly(p, fill, w=7):
    d.polygon(p, fill=fill)
    if w:
        d.line(list(p) + [p[0], p[1]], fill=INK, width=w, joint='curve')


def rect(x0, y0, x1, y1, fill, w=7):
    poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], fill, w)


def circ(x, y, r, fill, w=7, ry=None):
    ry = ry or r
    d.ellipse((x - r, y - ry, x + r, y + ry), fill=fill, outline=INK if w else None, width=w or 0)


def cloud(x, y, s, fill, w=7):
    lobes = [(-1.5, 0, .6), (-.85, -.45, .75), (0, -.75, .95), (.9, -.4, .75), (1.55, 0, .58), (.5, .1, .7), (-.5, .1, .7)]
    if w:
        for a, b, r in lobes:
            d.ellipse((x + a * s - r * s - w, y + b * s - r * s - w, x + a * s + r * s + w, y + b * s + r * s + w), fill=INK)
    for a, b, r in lobes:
        d.ellipse((x + a * s - r * s, y + b * s - r * s, x + a * s + r * s, y + b * s + r * s), fill=fill)
    for a, b, r in lobes[1:4]:
        d.arc((x + a * s - r * s * .72, y + b * s - r * s * .72, x + a * s + r * s * .72, y + b * s + r * s * .72), 200, 275, fill=shade(fill, .35), width=9)


def towers(x, base, s, fill):
    """The exchange's twin towers, seen small in the distance."""
    for k in (0, 1):
        x0 = x + k * 150 * s
        poly([(x0, base), (x0, base - 430 * s), (x0 + 60 * s, base - 480 * s), (x0 + 120 * s, base - 430 * s), (x0 + 120 * s, base)], fill, 5)
        for r in range(9):
            yy = base - 410 * s + r * 44 * s
            d.line([(x0 + 14 * s, yy), (x0 + 106 * s, yy)], fill=shade(fill, .45), width=max(3, int(9 * s)))


def walker(x, y, s, body, lean=0):
    d.line([(x - 5 * s, y), (x - 3 * s + lean, y - 20 * s)], fill=INK, width=max(3, int(4 * s)))
    d.line([(x + 5 * s, y), (x + 3 * s + lean, y - 20 * s)], fill=INK, width=max(3, int(4 * s)))
    d.rounded_rectangle((x - 9 * s + lean, y - 44 * s, x + 9 * s + lean, y - 16 * s), radius=6 * s, fill=body, outline=INK, width=max(2, int(3 * s)))
    d.ellipse((x - 8 * s + lean, y - 60 * s, x + 8 * s + lean, y - 44 * s), fill=c('#c98d62'), outline=INK, width=max(2, int(3 * s)))


def glass():
    assert (len(rows), up, down) == (520, 58, 380), (len(rows), up, down)
    gradient([(0, '#f7ecc9'), (900, '#d9ecdf'), (1700, '#8ec6d3'), (2300, '#6fb0c4')])
    circ(420, 1180, 170, c('#f6c445'), 0)
    sea = 2290
    # far shore and the city
    poly([(-20, sea), (-20, 2150), (240, 2095), (520, 2140), (760, 2100), (1100, 2150), (1500, 2090), (1800, 2140), (2070, 2100), (2070, sea)], c('#8fb98a'), 5)
    for x, h, w in ((60, 230, 90), (170, 330, 80), (1700, 300, 90), (1810, 210, 100), (1930, 380, 80)):
        rect(x, 2130 - h, x + w, 2150, c('#9fc3c9'), 5)
        for r in range(int(h / 46)):
            d.line([(x + 16, 2150 - h + r * 44), (x + w - 16, 2150 - h + r * 44)], fill=c('#d7ebe8'), width=7)
    towers(300, 2135, .82, c('#7fb0c0'))
    # storm bank on the right
    for x, y, s, f in ((1890, 1240, 230, '#33506b'), (1420, 1200, 170, '#4a6b86'), (1640, 1330, 220, '#3d5d78'), (1980, 1450, 190, '#2b465f')):
        cloud(x, y, s, c(f))
    # one drop for each stock that fell
    n = 0
    while n < down:
        x, y = rng.uniform(1010, 2040), rng.uniform(1480, 2250)
        if x < 1010 + (2250 - y) * .1:
            continue
        L = rng.uniform(34, 50)
        d.line([(x, y), (x - L * .28, y + L)], fill=c('#1f5f8b'), width=8)
        n += 1
    # one gull for each stock that rose
    for k in range(up):
        x, y = 90 + (k % 10) * 82 + rng.uniform(-20, 20), 1010 + (k // 10) * 62 + rng.uniform(-14, 14) + (k % 10) * 7
        for sgn in (-1, 1):
            d.arc((x - 15 + sgn * 15, y - 11, x + 15 + sgn * 15, y + 19), 195, 345, fill=INK, width=6)
    # sea
    poly([(-20, sea), (2070, sea), (2070, 3100), (-20, 3100)], c('#2f7f96'), 7)
    # four banks, sunk by the points each cost
    k_px = 9.0
    for t, x, col in (('BBRI', 1135, '#f0b63a'), ('BMRI', 1350, '#e8743b'), ('BBCA', 1565, '#f3e3bd'), ('BBNI', 1780, '#7fb46b')):
        sink, w, h, f = -float(stock[t]['pts']) * k_px, 196, 470, c(col)
        y0 = sea + 60 - h + sink
        poly([(x - 14, y0 + 84), (x + w / 2, y0), (x + w + 14, y0 + 84)], shade(f, .25))
        rect(x - 8, y0 + 84, x + w + 8, y0 + 112, f)
        rect(x, y0 + 112, x + w, sea + 60, shade(f, -.12))
        for q in range(4):
            rect(x + 12 + q * 48, y0 + 112, x + 38 + q * 48, sea + 60, shade(f, .5), 5)
    # water in front of the banks
    def wave(y, amp, col, ph):
        xs = np.linspace(-20, 2070, 90)
        pts = [(x, y + amp * math.sin(x / 74 + ph) + amp * .4 * math.sin(x / 31 + ph)) for x in xs]
        d.polygon(pts + [(2070, 3100), (-20, 3100)], fill=c(col))
        d.line(pts, fill=INK, width=6, joint='curve')
    for y, col, ph in ((sea + 36, '#3a93a8', 0), (sea + 150, '#2f7f96', 1.4), (sea + 270, '#276c85', 2.7)):
        wave(y, 13, col, ph)
    # pier
    poly([(-20, 2830), (2070, 2830), (2070, 3100), (-20, 3100)], c('#c98f55'))
    for y in (2890, 2960, 3030):
        d.line([(-20, y), (2070, y)], fill=shade(c('#c98f55'), -.35), width=6)
    for y0, off in ((2830, 0), (2890, 170), (2960, 60), (3030, 230)):
        for x in range(off, W, 420):
            d.line([(x, y0), (x, y0 + (60 if y0 < 2890 else 70))], fill=shade(c('#c98f55'), -.35), width=6)
    # barometer: a wooden stand, a brass case and the dial
    cx, cy, R = 560, 1900, 455
    poly([(cx - 74, cy + 380), (cx + 74, cy + 380), (cx + 100, 2860), (cx - 100, 2860)], c('#8a4b2d'))
    d.line([(cx, cy + 480), (cx, 2850)], fill=shade(c('#8a4b2d'), .3), width=14)
    poly([(cx - 220, 2930), (cx - 170, 2850), (cx + 170, 2850), (cx + 220, 2930)], c('#6e3a22'))
    circ(cx, cy - R - 44, 52, c('#e8b23a'))
    circ(cx, cy, R, c('#e8b23a'), 10)
    circ(cx, cy, R - 34, c('#c98f22'), 6)
    circ(cx, cy, R - 58, c('#fbf6e6'), 8)
    lo, hi = 4800, 5600
    ang = lambda v: math.radians(150 + (v - lo) / (hi - lo) * 240)
    P = lambda v, r: (cx + r * math.cos(ang(v)), cy + r * math.sin(ang(v)))
    box = (cx - 330, cy - 330, cx + 330, cy + 330)
    band = json.load(open('weekly/ihsg-weekly-moves-2026.json', encoding='utf-8'))['asOf']['2026-12-11']
    d.arc(box, math.degrees(ang(lo)), math.degrees(ang(hi)), fill=c('#e4dcc4'), width=44)
    d.arc(box, math.degrees(ang(band['bandLow'])), math.degrees(ang(band['bandHigh'])), fill=c('#a9d0dc'), width=44)
    for v in range(lo, hi + 1, 20):
        big = v % 100 == 0
        d.line([P(v, 376), P(v, 340 if big else 358)], fill=INK, width=9 if big else 4)
    # weather marks: storm, cloud, sun
    sx, sy = P(4930, 215); cloud(sx, sy, 40, c('#3d5d78'), 5)
    for q in (-1, 0, 1):
        d.line([(sx + q * 26, sy + 42), (sx + q * 26 - 10, sy + 74)], fill=c('#1f5f8b'), width=8)
    sx, sy = P(5200, 225); cloud(sx, sy, 38, c('#dfe7e4'), 5)
    sx, sy = P(5480, 215)
    for q in range(12):
        a = q * math.pi / 6
        d.line([(sx + 44 * math.cos(a), sy + 44 * math.sin(a)), (sx + 66 * math.cos(a), sy + 66 * math.sin(a))], fill=INK, width=7)
    circ(sx, sy, 36, c('#f6c445'), 6)
    d.line([(cx, cy), P(closes[0], 330)], fill=INK, width=20); d.line([(cx, cy), P(closes[0], 326)], fill=c('#e8b23a'), width=9)
    a = ang(closes[-1]); nx, ny = -math.sin(a), math.cos(a)
    tip, tail = P(closes[-1], 338), P(closes[-1], -120)
    poly([(cx + nx * 20, cy + ny * 20), tip, (cx - nx * 20, cy - ny * 20), (tail[0] - nx * 9, tail[1] - ny * 9), (tail[0] + nx * 9, tail[1] + ny * 9)], c('#d8402b'), 6)
    circ(cx, cy, 34, c('#e8b23a'), 8)
    # someone reading the glass under an umbrella
    px, py = 880, 3035
    for o in (-26, 26):
        d.line([(px + o, py), (px + o * .8, py - 150)], fill=INK, width=34); d.line([(px + o, py - 4), (px + o * .8, py - 150)], fill=c('#2b465f'), width=20)
        d.ellipse((px + o - 36, py - 16, px + o + 22, py + 12), fill=INK)
    poly([(px - 74, py - 120), (px - 54, py - 320), (px + 54, py - 320), (px + 74, py - 120)], c('#d8402b'))
    d.line([(px - 40, py - 285), (px - 120, py - 330), (px - 170, py - 420)], fill=INK, width=36, joint='curve')
    d.line([(px - 40, py - 285), (px - 120, py - 330), (px - 168, py - 414)], fill=c('#d8402b'), width=22, joint='curve')
    circ(px - 172, py - 428, 17, c('#b97a50'), 6)
    circ(px, py - 372, 52, c('#b97a50'))
    d.pieslice((px - 56, py - 432, px + 56, py - 320), 170, 370, fill=INK)
    d.line([(px + 40, py - 250), (px + 74, py - 620)], fill=INK, width=12)
    circ(px + 45, py - 262, 17, c('#b97a50'), 6)
    ux, uy, ur = px + 74, py - 545, 212
    d.pieslice((ux - ur, uy - ur * .8, ux + ur, uy + ur * .8), 180, 360, fill=c('#f6c445'), outline=INK, width=8)
    for q in (-.5, 0, .5):
        d.arc((ux + q * ur - abs(q) * 60 - (0 if q else 60), uy - ur * .8, ux + q * ur + abs(q) * 60 + (0 if q else 60), uy + ur * .8), 180 if q <= 0 else 270, 270 if q <= 0 else 360, fill=INK, width=6)
    for q in range(4):
        x0 = ux - ur + q * ur / 2
        d.pieslice((x0, uy - 26, x0 + ur / 2, uy + 26), 180, 360, fill=c('#6d9aa8'), outline=INK, width=6)
    # reflections
    for _ in range(26):
        x, y = rng.uniform(40, 2000), rng.uniform(2470, 2800)
        if abs(x - cx) < 130 or (660 < x < 1260):
            continue
        d.line([(x, y), (x + rng.uniform(50, 130), y)], fill=c('#8fd0da'), width=8)


def cable():
    assert (len(rows), up, down, flat) == (521, 83, 334, 104), (len(rows), up, down, flat)
    gradient([(0, '#fdf3d4'), (900, '#d3ecee'), (1900, '#93cfe0'), (3072, '#93cfe0')])
    circ(1010, 1290, 150, c('#f7c948'), 0)
    for x, y, s in ((330, 1120, 62), (1240, 1030, 50)):
        cloud(x, y, s, c('#ffffff'), 5)
    # far volcanoes and the exchange towers
    poly([(20, 2440), (610, 1500), (700, 1535), (780, 1500), (1410, 2440)], c('#8eb7c9'), 5)
    poly([(610, 1500), (700, 1535), (780, 1500), (850, 1600), (760, 1625), (690, 1590), (610, 1640), (545, 1605)], c('#e6f0ee'), 5)
    poly([(830, 2440), (1270, 1720), (1790, 2440)], c('#a5c9cf'), 5)
    # the cable: one pylon per close, on one scale
    xs = [190 + k * 330 for k in range(6)]
    top, px = 1420, 640 / (max(closes) - min(closes))
    ys = [top + (max(closes) - v) * px for v in closes]
    ground = [y + 330 for y in ys]
    # ground: a near ledge, the valley and a far ledge
    far = [(-20, ground[0] - 20), (xs[0] + 120, ground[0]), (xs[1], ground[1]), (xs[2], ground[2]), (xs[3], ground[3]), (xs[4], ground[4]), (xs[4] + 90, ground[4] - 10), (xs[5] - 130, ground[5] + 40), (xs[5] - 70, ground[5]), (2070, ground[5] - 20)]
    towers(1790, ground[5] + 10, .62, c('#7fb0c0'))
    poly(far + [(2070, 3100), (-20, 3100)], c('#7dbb6a'))
    for k, col in enumerate(('#6cad5c', '#8cc774', '#5f9f55')):  # rice terraces
        o = 150 + k * 120
        line = [(x, min(y + o, 3090)) for x, y in far]
        d.polygon(line + [(2070, 3100), (-20, 3100)], fill=c(col)); d.line(line, fill=INK, width=5, joint='curve')
    poly([(-20, 2580), (500, 2540), (1100, 2570), (1640, 2535), (2070, 2580), (2070, 3100), (-20, 3100)], c('#f0d28c'))
    # pylons and cable
    for x, y, g in zip(xs, ys, ground):
        poly([(x - 34, g + 14), (x - 10, y), (x + 10, y), (x + 34, g + 14)], c('#d8402b'), 6)
        for q in range(1, 5):
            yy = y + (g - y) * q / 5; w = 10 + 24 * q / 5
            d.line([(x - w, yy), (x + w, yy)], fill=INK, width=5)
        rect(x - 46, y - 12, x + 46, y + 10, c('#f7c948'), 6)
    d.line([(-20, ys[0] - 14)] + [(x, y - 14) for x, y in zip(xs, ys)] + [(2070, ys[5] - 14)], fill=INK, width=9, joint='curve')
    # four cabins on the last climb, area by Friday points
    four = sorted((float(stock[t]['d5']), t) for t in ('BBCA', 'BBRI', 'BMRI', 'TLKM'))[::-1]
    k_area = 26000 / four[0][0]
    cols = {'BBCA': '#2f6fa8', 'BBRI': '#f6a531', 'BMRI': '#f3e3bd', 'TLKM': '#d8402b'}
    for (pts, t), f in zip(four, (.86, .62, .39, .17)):
        x, y = xs[4] + (xs[5] - xs[4]) * f, ys[4] + (ys[5] - ys[4]) * f - 14
        w = math.sqrt(pts * k_area * 1.35); h = w / 1.35
        d.line([(x, y), (x, y + 44)], fill=INK, width=10); circ(x, y, 12, c('#f7c948'), 5)
        d.rounded_rectangle((x - w / 2, y + 40, x + w / 2, y + 40 + h), radius=22, fill=c(cols[t]), outline=INK, width=7)
        g = w / 3.4
        for q in (-1, 0, 1):
            d.rounded_rectangle((x + q * g - g * .4, y + 40 + h * .16, x + q * g + g * .4, y + 40 + h * .56), radius=7, fill=c('#dff2f4'), outline=INK, width=4)
            if w > 90:
                d.ellipse((x + q * g - 9, y + 40 + h * .3, x + q * g + 9, y + 40 + h * .3 + 18), fill=c('#c98d62'))
        d.line([(x - w / 2 + 10, y + 40 + h * .72), (x + w / 2 - 10, y + 40 + h * .72)], fill=shade(c(cols[t]), .5), width=7)
    # palms
    for x, y, s in ((60, 2590, 1.0), (1975, 2590, 1.1), (820, 2560, .7)):
        d.line([(x, y), (x + 16 * s, y - 170 * s)], fill=INK, width=int(26 * s)); d.line([(x, y), (x + 16 * s, y - 170 * s)], fill=c('#a8703f'), width=int(14 * s))
        for a in (-160, -125, -90, -55, -20, 10, 170):
            r = math.radians(a); ex, ey = x + 16 * s + 110 * s * math.cos(r), y - 170 * s + 80 * s * math.sin(r) + 22 * s
            mx, my = (x + 16 * s + ex) / 2, (y - 170 * s + ey) / 2 - 24 * s
            poly([(x + 16 * s, y - 170 * s), (mx, my - 12 * s), (ex, ey), (mx, my + 14 * s)], c('#3f8f4f'), 5)
    # one walker per stock
    dress = [c(h) for h in ('#d8402b', '#2f6fa8', '#f6a531', '#fbf6e6', '#7a5ba6', '#2f8f83')]
    def crowd(n, x0, x1, y0, cols_n, dy, s, slope=0):
        for i in range(n):
            q, r = i % cols_n, i // cols_n
            x = x0 + (q + (.5 if r % 2 else 0)) * (x1 - x0) / cols_n + rng.uniform(-9, 9)
            walker(x, y0 + r * dy + slope * (x - x0) + rng.uniform(-4, 4), s, dress[rng.integers(len(dress))])
    crowd(down, 70, 1990, 2660, 42, 54, .98)
    crowd(flat, 0, 330, ground[0] + 66, 13, 40, .74, .03)
    crowd(up, 1770, 2040, ground[5] + 60, 10, 40, .74, -.03)


glass() if week == '2026-12-11' else cable()
arr = np.asarray(img, dtype=np.float32) + rng.normal(0, 5, (H, W, 1)).astype(np.float32)
Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(out)
print('written', out, 'fell', down, 'rose', up, 'unchanged', flat)
