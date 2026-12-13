"""Read unlabelled positions from the first-edition Outlook 2027 chart images.

Some first-edition charts plot points whose values are not printed anywhere
(dated KOSPI closes, the Fed balance sheet line, the valuation scatter, two
2025 survey shares, the milestone timeline, the official range bars). The
crayon redraw keeps those points where the first edition put them. This script
measures them from the PNGs in outlook-2027/book/figs, using each chart's own
gridlines or labelled values to calibrate, and writes the readings to
outlook-2027/book/charts-measured.json. It also re-reads line charts whose data
sits in outlook-2027/data so the redraw can be checked against both.

Run with the system Python that has numpy, scipy and Pillow:
    python -I scripts/outlook-2027-book-measure.py
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIGS = os.path.join(ROOT, 'outlook-2027', 'book', 'figs')
OUT = os.path.join(ROOT, 'outlook-2027', 'book', 'charts-measured.json')

BLUE = (42, 120, 214)
WGREY = (195, 194, 183)
ORANGE = (235, 104, 52)


def load(fig):
    return np.asarray(Image.open(os.path.join(FIGS, fig + '.png')).convert('RGB')).astype(int)


def mask(a, c, tol=22):
    return (np.abs(a[:, :, 0] - c[0]) <= tol) & (np.abs(a[:, :, 1] - c[1]) <= tol) & (np.abs(a[:, :, 2] - c[2]) <= tol)


def blobs(m, erode=5, min_size=6):
    """Centres of solid markers: erosion removes thin lines, keeps dots and bars."""
    er = ndimage.binary_erosion(m, structure=np.ones((erode, erode))) if erode else m
    lab, n = ndimage.label(er)
    out = []
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if len(xs) >= min_size:
            out.append({'x': float(xs.mean()), 'y': float(ys.mean()), 'n': int(len(xs)),
                        'x0': int(xs.min()), 'x1': int(xs.max()), 'y0': int(ys.min()), 'y1': int(ys.max())})
    return sorted(out, key=lambda b: b['x'])


def col_centre(m, x, y0=0, y1=None, half=0):
    """Vertical centre of the colour run nearest the middle of a column band."""
    sub = m[y0:y1, x - half:x + half + 1].any(axis=1)
    ys = np.nonzero(sub)[0]
    if len(ys) == 0:
        return None
    runs = np.split(ys, np.nonzero(np.diff(ys) > 1)[0] + 1)
    best = max(runs, key=len)
    return float(best.mean()) + y0


def seg_fit(m, xs, y0, y1, pad=9):
    """Vertex y for a polyline: fit each straight segment between vertices away
    from the markers, then average the two segment ends that meet at a vertex."""
    ends = [[] for _ in xs]
    for i in range(len(xs) - 1):
        a_, b_ = int(xs[i] + pad), int(xs[i + 1] - pad)
        pts = [(x, col_centre(m, x, y0, y1)) for x in range(a_, b_ + 1)]
        pts = [(x, y) for x, y in pts if y is not None]
        if len(pts) < 4:
            continue
        px_, py_ = np.array(pts, float).T
        k, c = np.polyfit(px_, py_, 1)
        ends[i].append(k * xs[i] + c)
        ends[i + 1].append(k * xs[i + 1] + c)
    return [float(np.mean(e)) if e else None for e in ends]


def lin(p0, v0, p1, v1):
    k = (v1 - v0) / (p1 - p0)
    return lambda p: v0 + (p - p0) * k


def r(v, nd=2):
    return None if v is None else round(float(v), nd)


out = {'about': __doc__.strip().splitlines()[0], 'figs': {}}
F = out['figs']

# Japan CPI: does the core-core line skip August? Sample the warm grey between Jul and Sep.
a = load('f-009-003')
yv = lin(529.5, 0.0, 162.0, 3.0)
m = mask(a, WGREY, 14)
aug_x = 764
runs = np.nonzero(m[150:540, aug_x])[0] + 150
groups = np.split(runs, np.nonzero(np.diff(runs) > 1)[0] + 1) if len(runs) else []
def runs_at(x):
    ys = np.nonzero(m[150:528, x])[0] + 150
    gs = np.split(ys, np.nonzero(np.diff(ys) > 1)[0] + 1) if len(ys) else []
    return [r(yv(g.mean())) for g in gs if len(g)]


xs_jp = [98.7 + i * (954.4 - 98.7) / 9 for i in range(10)]


def lower_grey_ends(i):
    """Headline segment from month i to i + 1: the lower of the two warm grey lines (the headline sits below
    the ex fresh food and energy line from April to July), fitted away from the month columns."""
    pts = []
    for x in range(int(xs_jp[i] + 10), int(xs_jp[i + 1] - 10) + 1):
        ys = np.nonzero(m[300:420, x])[0] + 300
        if len(ys):
            runs = np.split(ys, np.nonzero(np.diff(ys) > 1)[0] + 1)
            pts.append((x, max(runs, key=lambda q: q.mean()).mean()))
    px_, py_ = np.array(pts, float).T
    k, c = np.polyfit(px_, py_, 1)
    return [r(yv(k * xs_jp[i] + c)), r(yv(k * xs_jp[i + 1] + c))]


F['f-009-003'] = {
    'method': 'warm grey runs in the July to September columns; two runs between August and September mean both grey lines pass through August',
    'aug_grey_runs_pct': [r(yv(g.mean())) for g in groups if len(g)],
    'jul_aug_mid_runs_pct': runs_at(716),
    'aug_sep_mid_runs_pct': runs_at(811),
    'core_blue_vertices_pct': [r(yv(v)) if v else None for v in seg_fit(mask(a, BLUE, 22), xs_jp, 150, 528)],
    # Added 13 Dec 2026: the published chart draws headline June at 1.7, the Statistics Bureau's CSV value is 1.6.
    'headline_segments_apr_to_jul_pct': [lower_grey_ends(i) for i in (3, 4, 5)],
}

# Euro-area HICP: headline in August (blue dot looked high).
a = load('f-027-012')
yv = lin(469.0, 0.0, 162.0, 25.0)
m = mask(a, BLUE, 22)
xs_eu = [98.7 + i * (989.8 - 98.7) / 10 for i in range(11)]
F['f-027-012'] = {'method': 'segment fit of the blue headline line between markers',
                  'headline_pct': [r(yv(v)) if v else None for v in seg_fit(m, xs_eu, 380, 470)]}

# Credit spreads: line centre at each of the 37 points.
a = load('f-107-062')
yv = lin(530.0, 0.0, 141.0, 5.0)
xs = [106.0 + i * (1095.8 - 106.0) / 36 for i in range(37)]
mb, mo = mask(a, BLUE, 30), mask(a, ORANGE, 30)
F['f-107-062'] = {
    'method': 'centre of the blue (high yield) and orange (investment grade) strokes at 37 equally spaced points, Dec 2023 to Nov 2026 then 10 Dec 2026',
    'hy': [r(yv(col_centre(mb, int(round(x)), 150, 520, 0))) for x in xs],
    'ig': [r(yv(col_centre(mo, int(round(x)), 400, 528, 0))) for x in xs],
    'hy_segfit': [r(yv(v)) if v else None for v in seg_fit(mb, xs, 150, 520, 3)],
    'ig_segfit': [r(yv(v)) if v else None for v in seg_fit(mo, xs, 400, 528, 3)],
}

# KOSPI dated points: dots calibrated on the gridlines, dates on the two labelled points.
a = load('f-017-007')
yv = lin(530.0, 3000.0, 134.0, 10000.0)
pk = blobs(mask(a, BLUE, 22), 5, 20)
# 19 Jun 2026 is day 170 and 11 Dec 2026 is day 345 of 2026.
px19jun = [b for b in pk if b['y'] < 200][0]['x']
px11dec = [b for b in pk if 405 < b['y'] < 420][0]['x']
dayx = lin(px19jun, 170.0, px11dec, 345.0)
F['f-017-007'] = {
    'method': 'blue dot centres; value from gridlines (3,000 to 10,000), day of 2026 from the labelled 19 Jun and 11 Dec dots',
    'points': [{'day2026': r(dayx(b['x']), 1), 'value': r(yv(b['y']), 0)} for b in pk],
}

# Fed balance sheet: 21 dots, $6tn to $9tn.
a = load('f-110-063')
yv = lin(494.5, 6.0, 141.0, 9.0)
F['f-110-063'] = {'method': 'blue dot centres against the $6tn to $9tn gridlines',
                  'tn': [r(yv(b['y'])) for b in blobs(mask(a, BLUE, 22), 5, 10)]}

# Fed target range blocks: x extents of each block.
a = load('f-096-057')
bl = blobs(mask(a, WGREY, 14), 0, 500) + blobs(mask(a, BLUE, 22), 0, 300)
F['f-096-057'] = {'method': 'x extent of each target-range block (pixels); dates from the axis', 'blocks': [
    {'x0': b['x0'], 'x1': b['x1'], 'y': r(b['y'], 1)} for b in sorted(bl, key=lambda b: b['x0'])]}

# Coal and data-centre range bars: bar top, calibrated on two labelled bars.
for fig, labelled in [('f-072-046', None), ('f-073-048', None)]:
    a = load(fig)
    tops = []
    for c in [WGREY, BLUE, (220, 220, 218), (190, 189, 186), (150, 190, 235)]:
        for b in blobs(mask(a, c, 10), 3, 400):
            tops.append({'x': r(b['x'], 1), 'top': b['y0'] - 1, 'base': b['y1'] + 1})
    F[fig] = {'method': 'top pixel row of each bar; value = height scaled on the labelled bars', 'bars': sorted(tops, key=lambda t: t['x'])}

# Valuation scatter: P/B on the y gridlines, ROE on the x ticks (0% at x=123.5, 30% at x=1065.5).
a = load('f-077-052')
yv = lin(558.0, 0.0, 193.5, 3.0)
xv = lin(123.5, 0.0, 1065.5, 30.0)
pts = []
for c, grp in [(BLUE, 'favour'), (WGREY, 'lag')]:
    m = mask(a, c, 16)
    m[:150, :] = False  # drop the legend row
    for b in blobs(m, 5, 60):
        if b['n'] > 230:  # two touching dots: split them with two-means
            lab, _ = ndimage.label(ndimage.binary_erosion(m, structure=np.ones((5, 5))))
            ys, xs_ = np.nonzero(lab == lab[int(b['y']), int(b['x'])])
            coords = np.stack([xs_, ys], 1).astype(float)
            cen = np.array([coords.min(0), coords.max(0)])
            for _ in range(20):
                d = ((coords[:, None, :] - cen[None]) ** 2).sum(-1)
                k = d.argmin(1)
                cen = np.array([coords[k == j].mean(0) for j in range(2)])
            for cx, cy in cen:
                pts.append({'group': grp, 'roe': r(xv(cx), 1), 'pb': r(yv(cy))})
        else:
            pts.append({'group': grp, 'roe': r(xv(b['x']), 1), 'pb': r(yv(b['y']))})
F['f-077-052'] = {'method': 'dot centres; P/B from the 0x to 3x gridlines, ROE from the 0% and 30% ticks', 'points': pts}

# Survey dumbbell: hollow 2025 rings. Scale from the labelled 2026 and 2027 dots.
a = load('f-056-032')
xv = lin(1118.6, 53.0, 1189.3, 60.0)
wg = mask(a, WGREY, 16)
white = (a[:, :, 0] > 245) & (a[:, :, 1] > 245) & (a[:, :, 2] > 245)
rings = []
for row_y in [158.6, 250.5, 342.5, 434.5]:
    y = int(round(row_y))
    # a hollow ring: warm grey edge, white at its centre, about 22 px across
    found = []
    for x in range(560, 1250):
        if white[y, x] and wg[y, x - 9:x - 6].any() and wg[y, x + 6:x + 9].any() and \
                wg[y - 9:y - 6, x].any() and wg[y + 6:y + 9, x].any():
            found.append(x)
    groups = np.split(np.array(found), np.nonzero(np.diff(found) > 2)[0] + 1) if found else []
    rings.append([r(xv(float(np.mean(g))), 1) for g in groups if len(g)])
# The ring is the leftmost mark on each row: its centre sits one ring radius in
# from the leftmost warm grey pixel. The radius comes from the Gallup row, whose
# 2025 value (45%) is printed in the chapter text.
left = []
for row_y in [158.6, 250.5, 342.5, 434.5]:
    y = int(round(row_y))
    xs_ = np.nonzero(wg[y - 1:y + 2, 560:1250].any(axis=0))[0] + 560
    left.append(int(xs_.min()))
rad = (1118.6 + (45 - 53) * (1189.3 - 1118.6) / 7) - left[0]
F['f-056-032'] = {'method': 'hollow 2025 ring centre = leftmost warm grey pixel on the row plus the ring radius; value from the labelled 2026 and 2027 dots',
                  'ring_values_by_row': rings, 'ring_radius_px': r(rad, 1),
                  'values_2025': [r(xv(x + rad), 1) for x in left]}

# Calibration histogram: the first draft's grey bars carry no labels. Their heights are read against the
# labelled blue bars (calls per pixel from all ten blue bars), on the shared baseline. Added 13 Dec 2026.
a = load('f-046-023')
blue_counts = [1, 2, 3, 6, 7, 11, 25, 10, 2, 4]
bb = blobs(mask(a, BLUE, 22), 0, 60)
gb = blobs(mask(a, WGREY, 14), 0, 60)
base = max(b['y1'] for b in bb + gb) + 1
px_per_call = float(np.mean([(base - b['y0']) / n for b, n in zip(bb, blue_counts)]))
F['f-046-023'] = {'method': 'bar height above the shared baseline; calls = height / pixels per call, from the ten labelled blue bars',
                  'px_per_call': r(px_per_call, 2), 'blue_bars': len(bb),
                  'grey_bars_x': [r(b['x'], 0) for b in gb],
                  'grey_counts': [r((base - b['y0']) / px_per_call, 2) for b in gb]}

# Milestone timeline: dot centres, quarter grid at x=264, 492, 720, 948.
a = load('f-057-033')
bluish = (a[:, :, 2] - a[:, :, 0] > 40) & (a[:, :, 2] > 150)
F['f-057-033'] = {'method': 'centres of blue dots; year fraction = (x - 264) / 912', 'dots': [
    {'yearfrac': r((b['x'] - 264.0) / 912.0, 3), 'y': r(b['y'], 0)} for b in blobs(bluish, 7, 40)]}

with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False)[:6000])
