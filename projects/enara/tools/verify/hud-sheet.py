#!/usr/bin/env python3
"""One contact sheet of HUD strips: the evidence a beat happened, without opening 33 full frames.

    python3 tools/verify/hud-sheet.py <shots-dir> <out.png> [--per-sheet N]

Each row is one still: its file name, the frame's bottom-left strip (the chapter's own HUD and boot line), the top-right
strip (the entry's HUD: chapter, forest phase/z, the frame the light was taken) and the subtitle band. The strips are
copied, never rescaled, so the text is the pixels the engine drew.
"""
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont

src = sys.argv[1]
out = sys.argv[2]
per = 6
if "--per-sheet" in sys.argv:
    per = int(sys.argv[sys.argv.index("--per-sheet") + 1])

files = sorted(glob.glob(os.path.join(src, "*.png")))
font = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 14)
hud_only = "--hud-only" in sys.argv
scale = 2 if hud_only else 1
rows = []
for f in files:
    im = Image.open(f).convert("RGB")
    w, h = im.size
    bottom = im.crop((0, h - 70, w, h))
    top = im.crop((max(0, w - 900), 0, w, 80))
    sub = im.crop((0, int(h * 0.68), w, int(h * 0.94)))
    mid = im.crop((0, int(h * 0.30), w, int(h * 0.58)))
    label = Image.new("RGB", (w, 20), (24, 20, 16))
    ImageDraw.Draw(label).text((6, 2), os.path.basename(f), fill=(230, 210, 160), font=font)
    if hud_only:
        # the route HUDs sit in different corners (path1/3 bottom-left, path2 top-left), so both strips are kept
        strip = Image.new("RGB", (w, 90), (0, 0, 0))
        strip.paste(im.crop((0, 0, w, 44)), (0, 0))
        strip.paste(im.crop((0, h - 46, w, h)), (0, 46))
        rows.append((label, strip.resize((w * 2, 180), Image.LANCZOS)))
        continue
    rows.append((label, top, mid, bottom, sub))

sheets = []
chunk = []
for r in rows:
    chunk.append(r)
    if len(chunk) == per:
        sheets.append(chunk)
        chunk = []
if chunk:
    sheets.append(chunk)

for i, sheet in enumerate(sheets):
    if hud_only:
        height = sum(r[0].height + r[1].height + 6 for r in sheet)
        canvas = Image.new("RGB", (1280, height), (10, 10, 12))
        y = 0
        for label, hud in sheet:
            canvas.paste(label, (0, y)); y += label.height + 2
            canvas.paste(hud, (0, y)); y += hud.height + 4
    else:
        height = sum(r[0].height + r[1].height + r[2].height + r[3].height + r[4].height + 8 for r in sheet)
        canvas = Image.new("RGB", (1280, height), (10, 10, 12))
        y = 0
        for label, top, mid, bottom, sub in sheet:
            for part in (label, top, mid, bottom, sub):
                canvas.paste(part, (0, y))
                y += part.height + 2
            y += 4
    name = out if len(sheets) == 1 else out.replace(".png", f"-{i + 1}.png")
    canvas.save(name)
    print(name, canvas.size)
