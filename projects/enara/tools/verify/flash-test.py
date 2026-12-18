#!/usr/bin/env python3
"""The flash test: the largest frame-to-frame mean-luma jump across a beat's sampled stills.

    python3 tools/verify/flash-test.py out/light/flash-after/*.png

The stills are named `<beat>-f<frame>.png` (every 2nd frame across the beat, so a one-frame cut cannot hide between
two samples). For each beat this prints the sampled frames, the largest |Δ mean luma| between neighbours and where it
falls, and how many times the direction of change turns — a single cut is one big jump; a light that arrives over 1.5 s
is a run of small steps in one direction.
"""
import glob, pathlib, re, sys
from PIL import Image

def mean_luma(path):
    im = Image.open(path).convert("RGB")
    small = im.resize((320, 180), Image.BILINEAR) if im.size[0] * im.size[1] > 200000 else im
    px = list(small.getdata())
    return sum(0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in px) / len(px) / 255.0

beats = {}
for p in sys.argv[1:]:
    m = re.match(r"(.+)-f(\d+)\.png$", pathlib.Path(p).name)
    if not m:
        continue
    beats.setdefault(m.group(1), []).append((int(m.group(2)), p))

for beat in sorted(beats):
    rows = sorted(beats[beat])
    vals = [(f, mean_luma(p)) for f, p in rows]
    d = [(vals[i + 1][0], vals[i + 1][1] - vals[i][1]) for i in range(len(vals) - 1)]
    if not d:
        continue
    jump = max(d, key=lambda t: abs(t[1]))
    turns = sum(1 for i in range(len(d) - 1) if d[i][1] * d[i + 1][1] < 0)
    print(f"{beat}: {len(vals)} frames f{vals[0][0]}..f{vals[-1][0]} · mean {vals[0][1]:.3f} → {vals[-1][1]:.3f} · "
          f"max |Δ| {abs(jump[1]):.3f} at f{jump[0]} · sign turns {turns}")
    print("   " + " ".join(f"f{f}:{v:.3f}" for f, v in vals))
