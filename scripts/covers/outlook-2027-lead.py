"""Cuts the Library's lead picture from the Outlook 2027 cover art.

The paper is lifted to white so the page can multiply the drawing onto its own
sheet without a visible edge. Run from the site root: python scripts/covers/outlook-2027-lead.py
"""
import numpy as np
from PIL import Image

D = 'assets/img/research/covers/'
a = np.asarray(Image.open(D + 'outlook-2027-art.webp').convert('RGB').crop((0, 335, 1024, 1415))).astype(float)
top = a[:80].reshape(-1, 3)
paper = np.percentile(top[top.min(axis=1) > 205], 2, axis=0)  # the darker end of the bare paper, without the crane and the plane
im = Image.fromarray(np.clip(a * 255 / paper, 0, 255).astype('uint8'))
im.save(D + 'outlook-2027-lead.webp', quality=84, method=6)
im.resize((640, 675), Image.LANCZOS).save(D + 'outlook-2027-lead-640.webp', quality=82, method=6)
print(paper.round(1))
