"""Builds the flat, inked Earth map used by the November 2026 monthly cover (ihsg-globe-2026-11-27.py).

Input: the site's own NASA images, assets/img/earth/earth-water-2048.png (water white, land black) and
earth-day-2048.jpg (for a green or dry tint on land). Output: an 8192 by 4096 equirectangular PNG with
three land tones, sea, an ink coastline and a 15 degree graticule, like a printed atlas.
Run from the repository root: python -I scripts/covers/globe-texture-2026-11-27.py <out.png>
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

W, H = 8192, 4096
out = sys.argv[1]

def hexc(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)

# Land mask: upscale smoothly, then threshold, so the coast is a clean curve rather than pixel steps.
water = Image.open('assets/img/earth/earth-water-2048.png').convert('L').resize((W, H), Image.BICUBIC)
water = water.filter(ImageFilter.GaussianBlur(2.2))
land = np.array(water) < 128

# Coastline ink: the land edge, about 4 px wide at this size.
lm = Image.fromarray((land * 255).astype(np.uint8))
dil = np.array(lm.filter(ImageFilter.MaxFilter(5))) > 0
ero = np.array(lm.filter(ImageFilter.MinFilter(5))) > 0
coast = dil & ~ero

# Land tones from the day image: greener ground, dry ground, and ice at high latitudes.
day = np.array(Image.open('assets/img/earth/earth-day-2048.jpg').convert('RGB').resize((W, H), Image.BILINEAR)).astype(np.float32)
r, g, b = day[..., 0], day[..., 1], day[..., 2]
green_raw = ((g > r * 1.02) & (g > b)).astype(np.uint8) * 255
green = np.array(Image.fromarray(green_raw).filter(ImageFilter.GaussianBlur(7))) > 128   # smooth patches, no pixel steps
bright = (r + g + b) / 3 > 150
lat = np.linspace(90, -90, H)[:, None] * np.ones((1, W))
lon = np.linspace(-180, 180, W)[None, :] * np.ones((H, 1))

img = np.zeros((H, W, 3), dtype=np.float32)
img[:] = hexc('#5b97b8')                                   # open sea
shelf = np.array(lm.filter(ImageFilter.GaussianBlur(16))) > 10  # a lighter band of shallow sea along the coasts, rounded
img[shelf & ~land] = hexc('#79b0c9')
img[land] = hexc('#e5d6a8')                                # dry ground, sand
img[land & green] = hexc('#bfd394')                        # greener ground
img[land & bright & ((lat > 72) | (lat < -60) | ((lat > 60) & (lon > -60) & (lon < -15)))] = hexc('#f4f1e8')  # Arctic, Antarctica and Greenland ice only
# No country is tinted: a box would also colour Malaysia and Timor-Leste. Jakarta is marked in the scene.

# Graticule every 15 degrees, thin, lighter on sea and darker on land.
grid = np.zeros((H, W), dtype=bool)
for d in range(-75, 90, 15):
    y = int((90 - d) / 180 * H)
    grid[max(0, y - 2):y + 2, :] = True
for d in range(-180, 180, 15):
    x = int((d + 180) / 360 * W) % W
    grid[:, max(0, x - 2):x + 2] = True
img[grid & ~land] = img[grid & ~land] * 0.55 + hexc('#cfe4ee') * 0.45
img[grid & land] = img[grid & land] * 0.8 + hexc('#8a7b5a') * 0.2
img[coast] = hexc('#1f2d36')

Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(out)
print('written', out, int(land.mean() * 1000) / 10, '% land')
