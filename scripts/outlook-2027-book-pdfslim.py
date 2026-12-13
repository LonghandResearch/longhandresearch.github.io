"""Make the printed Outlook 2027 book small enough to download.

Chrome rasterises every SVG group that carries the crayon filter (feTurbulence and
feDisplacementMap) at 300 dpi when it prints, and stores each one as a Flate RGB image with a
Flate soft mask. The grain makes that data close to noise, so a full print of the book comes out
near 200 MB. This script resamples only those raster layers to a set resolution and stores the
colour and the mask as JPEG. Text, axes, labels and every number stay vector, because the charts keep
them outside the filtered group. The defaults were set by eye on the printed pages: at 150 dpi the
crayon grain and the stroke edges look the same as at 300 dpi at reading size, and the book drops from
about 196 MB to 31 MB (13 December 2026 print). Flate masks kept the file near 66 MB even at 200 dpi.

Usage: python -I scripts/outlook-2027-book-pdfslim.py IN.pdf OUT.pdf [--dpi 150] [--quality 80] [--mask-quality 75]
"""

import argparse
import io
import os
import sys
import zlib

import numpy as np
import pymupdf
from PIL import Image
from scipy.ndimage import gaussian_filter


def placements(doc):
    """Largest effective dpi at which each image xref is drawn anywhere in the document."""
    best = {}
    for page in doc:
        for info in page.get_image_info(xrefs=True):
            xref = info['xref']
            if not xref:
                continue
            x0, y0, x1, y1 = info['bbox']
            wpt, hpt = max(x1 - x0, 1e-6), max(y1 - y0, 1e-6)
            dpi = max(info['width'] / wpt, info['height'] / hpt) * 72
            best[xref] = max(best.get(xref, 0), dpi)
    return best


def samples(doc, xref, n):
    pix = pymupdf.Pixmap(doc, xref)
    if pix.alpha:
        pix = pymupdf.Pixmap(pix, 0)
    if pix.n != n:
        pix = pymupdf.Pixmap(pymupdf.csRGB if n == 3 else pymupdf.csGRAY, pix)
    arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
    return arr.astype(np.float32)


def resize(arr, size):
    """Box-filter resample of a float array with 1 or 3 channels."""
    chans = []
    for c in range(arr.shape[2]):
        im = Image.fromarray(arr[:, :, c], mode='F')
        chans.append(np.asarray(im.resize(size, Image.Resampling.BOX), dtype=np.float32))
    return np.stack(chans, axis=2)


def blur(arr, radius):
    """Gaussian blur over the two image axes of a float array with 1 or 3 channels."""
    return gaussian_filter(arr, sigma=(radius, radius, 0), mode='nearest')


def fill_clear(prem, a):
    """Colour for pixels the mask hides: the nearby ink colour, so JPEG has no hard edge to ring on
    and no dark fringe reaches a stroke. Normalised convolution of the premultiplied colour."""
    num, den = blur(prem, 6), blur(a, 6)
    near = num / np.maximum(den, 1e-6)
    total = a.sum()
    mean = prem.reshape(-1, 3).sum(axis=0) / total if total > 0 else np.zeros(3, np.float32)
    near = np.where(den > 1e-3, near, mean)
    solid = prem / np.maximum(a, 1e-6)
    return np.where(a > 0.02, solid, near)


def slim(src, dst, dpi, quality, mask_quality, sub):
    doc = pymupdf.open(src)
    where = placements(doc)
    done = skipped = 0
    for xref, shown in sorted(where.items()):
        if doc.xref_get_key(xref, 'Subtype')[1] != '/Image':
            continue
        smask = doc.xref_get_key(xref, 'SMask')
        if smask[0] != 'xref':
            skipped += 1  # the cover and any plain picture stay as they are
            continue
        mxref = int(smask[1].split()[0])
        if doc.xref_get_key(xref, 'ColorSpace')[1] != '/DeviceRGB' or shown <= dpi * 1.1:
            skipped += 1
            continue
        rgb = samples(doc, xref, 3)
        alpha = samples(doc, mxref, 1)
        h, w = alpha.shape[:2]
        if rgb.shape[:2] != (h, w):
            skipped += 1
            continue
        scale = dpi / shown
        size = (max(1, round(w * scale)), max(1, round(h * scale)))
        # Resample premultiplied colour so the transparent pixels around a stroke do not bleed
        # their (meaningless) colour into its edge.
        a = alpha / 255.0
        prem = resize(rgb * a, size)
        a2 = resize(alpha, size) / 255.0
        out = np.clip(np.rint(fill_clear(prem, a2)), 0, 255).astype(np.uint8)
        mask = np.clip(np.rint(a2[:, :, 0] * 255.0), 0, 255).astype(np.uint8)

        buf = io.BytesIO()
        Image.fromarray(out, mode='RGB').save(buf, format='JPEG', quality=quality, subsampling=sub, optimize=True)
        doc.update_stream(xref, buf.getvalue(), compress=False)
        doc.xref_set_key(xref, 'Filter', '/DCTDecode')
        doc.xref_set_key(xref, 'DecodeParms', 'null')
        doc.xref_set_key(xref, 'Width', str(size[0]))
        doc.xref_set_key(xref, 'Height', str(size[1]))
        doc.xref_set_key(xref, 'BitsPerComponent', '8')

        if mask_quality:
            mbuf = io.BytesIO()
            Image.fromarray(mask, mode='L').save(mbuf, format='JPEG', quality=mask_quality, optimize=True)
            doc.update_stream(mxref, mbuf.getvalue(), compress=False)
            doc.xref_set_key(mxref, 'Filter', '/DCTDecode')
        else:
            doc.update_stream(mxref, zlib.compress(mask.tobytes(), 9), compress=False)
            doc.xref_set_key(mxref, 'Filter', '/FlateDecode')
        doc.xref_set_key(mxref, 'DecodeParms', 'null')
        doc.xref_set_key(mxref, 'Width', str(size[0]))
        doc.xref_set_key(mxref, 'Height', str(size[1]))
        doc.xref_set_key(mxref, 'BitsPerComponent', '8')
        done += 1
    doc.save(dst, garbage=4, deflate=True)
    doc.close()
    return done, skipped


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('src')
    ap.add_argument('dst')
    ap.add_argument('--dpi', type=float, default=150)
    ap.add_argument('--quality', type=int, default=80)
    ap.add_argument('--mask-quality', type=int, default=75, help='JPEG quality for the masks, 0 keeps them lossless')
    ap.add_argument('--subsampling', type=int, default=0, choices=(0, 1, 2), help='JPEG chroma subsampling, 0 is 4:4:4')
    args = ap.parse_args()
    if os.path.abspath(args.src) == os.path.abspath(args.dst):
        sys.exit('Write to a new file, the input is read while the output is saved.')
    before = os.path.getsize(args.src)
    done, skipped = slim(args.src, args.dst, args.dpi, args.quality, args.mask_quality, args.subsampling)
    after = os.path.getsize(args.dst)
    print(f'Resampled {done} crayon layers to {args.dpi:g} dpi, left {skipped} images as they were. '
          f'{before / 1e6:.1f} MB to {after / 1e6:.1f} MB.')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
