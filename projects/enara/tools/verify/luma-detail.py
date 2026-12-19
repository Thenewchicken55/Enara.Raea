#!/usr/bin/env python3
"""The full shape of a delivered PNG's luma: mean, p10, p50, p90, p99, standard deviation (0..1, Rec. 709).

    python3 tools/verify/luma-detail.py out/contrast/after/*.png

`tools/verify/luma-stats.py` prints the three numbers the light band is written in (mean, p99 and the darkest
decile); this adds the median, the bright decile and the spread, which is what tells a graded night from a flat one:
a smoky frame keeps its mean but loses its std dev, its p10 climbs and its p99 falls.
"""
import sys, pathlib, statistics
from PIL import Image

for path in sys.argv[1:]:
    im = Image.open(path).convert("RGB")
    small = im.resize((320, 180), Image.BILINEAR) if im.size[0] * im.size[1] > 200000 else im
    luma = sorted(0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in small.getdata())
    n = len(luma)
    q = lambda p: luma[max(0, min(n - 1, int(n * p) - (1 if p > 0 else 0)))] / 255.0
    mean = sum(luma) / n / 255.0
    std = statistics.pstdev([v / 255.0 for v in luma])
    black = sum(1 for v in luma if v < 0.02 * 255) / n
    clip = sum(1 for v in luma if v >= 0.98 * 255) / n
    print(f"{pathlib.Path(path).name}\tmean {mean:.3f}\tp10 {q(0.10):.3f}\tp50 {q(0.50):.3f}\t"
          f"p90 {q(0.90):.3f}\tp99 {q(0.99):.3f}\tstd {std:.3f}\tblack {black:.3f}\tclip {clip:.4f}")
