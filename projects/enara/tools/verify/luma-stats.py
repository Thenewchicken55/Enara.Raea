#!/usr/bin/env python3
"""Mean, p99 and the darkest decile of a delivered PNG, so a luma number can be recomputed from the file.

    python3 tools/verify/luma-stats.py out/light/after/*.png

Rec. 709 luma on the sRGB values, 0..1 (the picture as the eye sees it, not the engine's linear reading — the
manifest's own `exposure.meanLuma` is quoted beside it when a manifest survives the render).

`p10` is the darkest 10% of pixels: the value below which a tenth of the frame sits. A crushed black frame puts it
at 0.000; a legible night wants it off the floor. `black` is the share of pixels under 0.02, and `clip` the share at
or above 0.98 — the two failure modes this pass is bound by.
"""
import sys, pathlib
from PIL import Image

for path in sys.argv[1:]:
    im = Image.open(path).convert("RGB")
    small = im.resize((320, 180), Image.BILINEAR) if im.size[0] * im.size[1] > 200000 else im
    px = list(small.getdata())
    luma = sorted(0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in px)
    n = len(luma)
    mean = sum(luma) / n / 255.0
    p10 = luma[max(0, int(n * 0.10) - 1)] / 255.0
    p99 = luma[min(n - 1, int(n * 0.99))] / 255.0
    black = sum(1 for v in luma if v < 0.02 * 255) / n
    clip = sum(1 for v in luma if v >= 0.98 * 255) / n
    print(f"{pathlib.Path(path).name}\tmean {mean:.3f}\tp99 {p99:.3f}\tp10 {p10:.3f}\tblack {black:.3f}\tclip {clip:.4f}")
