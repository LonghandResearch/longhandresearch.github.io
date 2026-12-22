"""Cuts the Library's lead picture from the Outlook 2027 cover art.

The paper around the drawing becomes transparent, so the picture sits on the
Library's glass panel. The night version turns the black lines above the block
(the plane, the crane's hook) to cream, or they would vanish on the dark page.
Run from the site root: python scripts/covers/outlook-2027-lead.py
"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd

D = 'assets/img/research/covers/'
a = np.asarray(Image.open(D + 'outlook-2027-art.webp').convert('RGB').crop((0, 335, 1024, 1415))).astype(float)
top = a[:80].reshape(-1, 3)
paper = np.percentile(top[top.min(axis=1) > 205], 2, axis=0)  # the darker end of the bare paper, without the crane and the plane
a = np.clip(a * 255 / paper, 0, 255)

light = a.min(axis=2)
lab, _ = nd.label(light > 215)
edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])
outside = np.isin(lab, edge[edge > 0])                         # paper that reaches the picture's edge
near = nd.binary_dilation(outside, iterations=2)
alpha = np.where(near, 1 - light / 255, 1.0)
alpha[outside & (light > 240)] = 0
rgb = np.where(alpha[..., None] > 0.02, (a - 255 * (1 - alpha[..., None])) / np.maximum(alpha[..., None], .02), 255)
rgb = rgb * np.array([243, 240, 231]) / 255                   # the whites inside the drawing keep the paper's cream

BLOCK_TOP = 128                                                # the block's rough upper edge starts below this row
night = rgb.copy()
line = (rgb.max(axis=2) - rgb.min(axis=2) < 45) & (rgb.max(axis=2) < 170)
line[BLOCK_TOP:] = False
night[line] = (236, 226, 196)

for name, c in (('day', rgb), ('night', night)):
    im = Image.fromarray(np.dstack([np.clip(c, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
    im.save(f'{D}outlook-2027-lead-{name}.webp', quality=84, method=6)
    im.resize((640, 675), Image.LANCZOS).save(f'{D}outlook-2027-lead-{name}-640.webp', quality=82, method=6)
