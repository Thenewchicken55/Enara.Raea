#!/usr/bin/env python3
"""The HUD line and the engine's own luma reading, per rendered frame, out of a render manifest.

    python3 tools/verify/manifest-hud.py out/light/before/path1.json

One line per frame: the frame number, the composition's debug HUD string (the state readout the still is judged by),
and the manifest's `exposure.meanLuma` / `p99` / `clippedHigh` for that frame — the engine's linear-light reading,
quoted beside the PNG's own sRGB number.
"""
import json, sys

for path in sys.argv[1:]:
    m = json.load(open(path))
    frames = m.get("exposure", {}).get("frames", [])
    for i, f in enumerate(m.get("frames", [])):
        texts = [t.get("text", "") for t in f.get("text", [])]
        hud = next((t for t in texts if any(k in t for k in ("p1 ", "p2 ", "p3 ", "end ", "pray", "entry:", "read:", "boot:"))), "-")
        e = (frames[i].get("exposure") if i < len(frames) else None) or {}
        print(f"f{f.get('frame')}\tmeanLuma {e.get('meanLuma')}\tp99 {e.get('p99')}\tclipHigh {e.get('clippedHigh')}\t{hud[:200]}")
