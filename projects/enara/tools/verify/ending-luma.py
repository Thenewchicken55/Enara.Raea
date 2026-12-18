#!/usr/bin/env python3
"""Mean luma of a still, read off the delivered PNG, so every number in the report can be recomputed from the file.

    python3 tools/verify/ending-luma.py out/ending/stills/*.png

Rec. 709 luma on the sRGB values, 0..1, plus each frame's p99 (the blown-out tail). The render manifest's own
`exposure.meanLuma` is the engine's linear-light reading; this is the picture as the eye sees it. Both are quoted when a
manifest survives the render, which on this build it only does when the process is allowed to finish its pass.
"""
import sys, pathlib
from PIL import Image

for path in sys.argv[1:]:
    im = Image.open(path).convert("RGB")
    px = list(im.getdata())
    n = len(px)
    luma = [0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in px] if n < 200000 else None
    if luma is None:
        # a 720p frame is 921 600 pixels: sample every 4th in each direction for the mean, keep p99 on the same sample
        small = im.resize((320, 180), Image.BILINEAR)
        sp = list(small.getdata())
        luma = [0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in sp]
    luma.sort()
    mean = sum(luma) / len(luma) / 255.0
    p99 = luma[min(len(luma) - 1, int(len(luma) * 0.99))] / 255.0
    print(f"{pathlib.Path(path).name}\tmean {mean:.3f}\tp99 {p99:.3f}\t{im.size[0]}x{im.size[1]}")
