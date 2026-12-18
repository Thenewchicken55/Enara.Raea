#!/usr/bin/env python3
"""Tileable surfaces for the Babel valley, generated — never downloaded.

Three sets, each three maps, in the naming the project's `tex()` helper reads:

    assets/tex/mudbrick/mudbrick_{diff,nor,rough}.jpg  mud-brick walls: courses, blotches, straw in the clay
    assets/tex/masonry/masonry_{diff,nor,rough}.jpg   cut stone for the tower and the platform: block joints
    assets/tex/plank/plank_{diff,nor,rough}.jpg       doors, rails, scaffolding: boards with grain and seams

Every map is periodic (the noise is generated on a wrapped grid and the block layout wraps at the edge), so a uv scale
of anything reads as one surface. Values are the ones the project's other sets carry: albedo is the full colour (the
material's near-white base_color is the multiplier), the normal map is OpenGL-green with a mean around (126, 126, 236),
and the roughness map is greyscale.

Run from projects/enara:  python3 tools/tex/gen-path2-tex.py
"""

import math
import os
import random

from PIL import Image, ImageFilter

SIZE = 1024
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "tex")


def wrapped_noise(size, cells, seed):
    """Value noise on a `cells`x`cells` lattice that wraps: bilinear over the lattice, so the tile is seamless."""
    rnd = random.Random(seed)
    lat = [[rnd.random() for _ in range(cells)] for _ in range(cells)]
    out = [0.0] * (size * size)
    step = size / cells
    for y in range(size):
        gy = y / step
        y0 = int(gy) % cells
        y1 = (y0 + 1) % cells
        fy = gy - int(gy)
        fy = fy * fy * (3 - 2 * fy)
        row0, row1 = lat[y0], lat[y1]
        base = y * size
        for x in range(size):
            gx = x / step
            x0 = int(gx) % cells
            x1 = (x0 + 1) % cells
            fx = gx - int(gx)
            fx = fx * fx * (3 - 2 * fx)
            a = row0[x0] + (row0[x1] - row0[x0]) * fx
            b = row1[x0] + (row1[x1] - row1[x0]) * fx
            out[base + x] = a + (b - a) * fy
    return out


def fbm(size, octaves, seed, base_cells=4):
    """Sum of wrapped value noise: the low octaves carry the form, the high ones the grain."""
    acc = [0.0] * (size * size)
    amp = 1.0
    total = 0.0
    for o in range(octaves):
        cells = base_cells * (2**o)
        if cells > size:
            break
        layer = wrapped_noise(size, cells, seed + o * 97)
        for i, v in enumerate(layer):
            acc[i] += v * amp
        total += amp
        amp *= 0.58
    return [v / total for v in acc]


def speckle(size, seed, density=0.14):
    """Per-pixel grit: a deterministic hash, so a rerun is the same tile."""
    out = [0.0] * (size * size)
    for i in range(size * size):
        h = (i * 2654435761 + seed * 40503) & 0xFFFFFFFF
        h ^= h >> 13
        h = (h * 1274126177) & 0xFFFFFFFF
        if (h & 0xFFFF) / 65535.0 < density:
            out[i] = 1.0
    return out


def clamp01(v):
    return 0.0 if v < 0 else 1.0 if v > 1 else v


def smoothstep(a, b, v):
    t = clamp01((v - a) / (b - a) if b != a else 0.0)
    return t * t * (3 - 2 * t)


def stretch(vals, lo=0.0, hi=1.0):
    """The field over its own range, so a set always uses the whole depth its maps can carry."""
    vmin, vmax = min(vals), max(vals)
    if vmax - vmin < 1e-6:
        return [lo] * len(vals)
    return [lo + (hi - lo) * (v - vmin) / (vmax - vmin) for v in vals]


def to_image(channel, size=SIZE):
    return Image.frombytes("L", (size, size), bytes(max(0, min(255, int(v))) for v in channel))


def save(path, image, quality=82):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    image.convert("RGB").save(path, quality=quality, optimize=True)
    print(f"  {os.path.relpath(path)}  {os.path.getsize(path) // 1024} KB")


def normal_map(height, strength, blur=1.0):
    """Sobel of a slightly blurred height field, wrapped at the tile's edges: smooth enough not to alias, strong
    enough to read as a bevel at 2 m."""
    img = to_image([v * 255 for v in height]).filter(ImageFilter.GaussianBlur(blur))
    h = [v / 255.0 for v in img.getdata()]
    out = bytearray(SIZE * SIZE * 3)
    s = SIZE
    for y in range(s):
        ym = ((y - 1) % s) * s
        yp = ((y + 1) % s) * s
        row = y * s
        for x in range(s):
            xm = (x - 1) % s
            xp = (x + 1) % s
            dx = (h[row + xp] - h[row + xm]) * strength
            dy = (h[yp + x] - h[ym + x]) * strength
            nx, ny, nz = -dx, -dy, 1.0
            n = math.sqrt(nx * nx + ny * ny + nz * nz)
            i = (row + x) * 3
            out[i] = int((nx / n * 0.5 + 0.5) * 255)
            out[i + 1] = int((ny / n * 0.5 + 0.5) * 255)
            out[i + 2] = int((nz / n * 0.5 + 0.5) * 255)
    return Image.frombytes("RGB", (s, s), bytes(out))


def albedo(height, tint, base, contrast=1.0, spread=(0.52, 1.22)):
    """A surface colour from its height and a second field: the low ground of the height darkens (joints, seams), the
    high stone lifts, and a low-frequency warm/cool tint stops a 2 m repeat reading as one colour."""
    lo, hi = spread
    px = []
    for i, h in enumerate(height):
        k = lo + (hi - lo) * clamp01(h) ** contrast
        t = tint[i] - 0.5
        r = base[0] * k * (1 + 0.16 * t)
        g = base[1] * k * (1 + 0.05 * t)
        b = base[2] * k * (1 - 0.14 * t)
        px.append((max(0, min(255, int(r))), max(0, min(255, int(g))), max(0, min(255, int(b)))))
    im = Image.new("RGB", (SIZE, SIZE))
    im.putdata(px)
    return im


def rough_map(height, lo=150, hi=248, invert=True):
    return to_image([(lo + (hi - lo) * (1.0 - clamp01(h))) if invert else (lo + (hi - lo) * clamp01(h)) for h in height])


def emit(name, height, tint, base, strength, rough=(150, 248), contrast=1.0, spread=(0.52, 1.22)):
    h = stretch(height)
    save(os.path.join(OUT, name, f"{name}_diff.jpg"), albedo(h, tint, base, contrast, spread))
    save(os.path.join(OUT, name, f"{name}_nor.jpg"), normal_map(h, strength))
    save(os.path.join(OUT, name, f"{name}_rough.jpg"), rough_map(h, *rough))


def set_mudbrick():
    """Hand-made mud brick under a lime wash: nine courses of bricks, each course staggered against the one below, a
    joint between every two bricks, each brick its own tone and slightly its own size. Straw in the clay, and blotches
    where the wash has worn back to the mud."""
    rnd = random.Random(13)
    rows = 9
    row_h = SIZE // rows
    grit = fbm(SIZE, 4, 71, 96)
    patch = fbm(SIZE, 4, 41, 5)
    straw = speckle(SIZE, 9, 0.06)
    straw_img = to_image([v * 255 for v in straw]).filter(ImageFilter.GaussianBlur(0.5))
    straw = [v / 255 for v in straw_img.getdata()]
    height = [0.0] * (SIZE * SIZE)
    tone = [0.5] * (SIZE * SIZE)
    for r in range(rows):
        # the bricks of this course: lengths between a fifth and a third of the tile, laid from a staggered offset
        widths = []
        left = SIZE
        while left > 0:
            w = min(left, rnd.randint(SIZE // 6, SIZE // 3))
            widths.append(w)
            left -= w
        off = (r * 137 + rnd.randint(0, 60)) % SIZE
        for w in widths:
            face = 0.74 + rnd.random() * 0.26
            warm = 0.3 + rnd.random() * 0.6
            lean = (rnd.random() - 0.5) * 0.10
            for y in range(r * row_h, (r + 1) * row_h):
                fy = (y - r * row_h) / row_h
                # a broad, soft joint at each course: mud is pressed by hand, so the edge is not a cut
                edge_y = smoothstep(0.0, 0.09, fy) * (1.0 - smoothstep(0.91, 1.0, fy))
                base = y * SIZE
                for x in range(w):
                    xx = (off + x) % SIZE
                    fx = x / w
                    edge_x = smoothstep(0.0, 0.055, fx) * (1.0 - smoothstep(0.945, 1.0, fx))
                    i = base + xx
                    # the brick's face bulges, and leans a little; straw and grit sit on top of it
                    bulge = 1.0 - 0.16 * (abs(fx - 0.5) + abs(fy - 0.5)) + lean * (fx - 0.5)
                    h = face * edge_x * edge_y * bulge
                    height[i] = clamp01(h * (0.90 + 0.10 * grit[i]) + 0.16 * straw[i] * edge_x * edge_y)
                    tone[i] = warm * (0.86 + 0.28 * patch[i])
            off += w
    emit("mudbrick", height, tone, (150, 126, 98), strength=5.0, rough=(184, 244), contrast=1.05, spread=(0.54, 1.22))


def set_masonry():
    """Cut stone: courses of blocks, staggered per row, joints sunk 25 mm, each face dished and its own tone."""
    rnd = random.Random(7)
    rows = 7
    row_h = SIZE // rows
    grit = fbm(SIZE, 6, 5, 24)
    pits = speckle(SIZE, 23, 0.03)
    height = [0.0] * (SIZE * SIZE)
    tone = [0.5] * (SIZE * SIZE)
    for r in range(rows):
        widths = []
        left = SIZE
        while left > 0:
            w = min(left, rnd.randint(SIZE // 5, SIZE // 3))
            widths.append(w)
            left -= w
        off = 0
        for w in widths:
            face = 0.80 + rnd.random() * 0.20
            warmth = 0.35 + rnd.random() * 0.5
            for y in range(r * row_h, (r + 1) * row_h):
                fy = (y - r * row_h) / row_h
                # a 2.5 % joint at each course, and the block's face rising out of it
                edge_y = smoothstep(0.0, 0.05, fy) * (1.0 - smoothstep(0.95, 1.0, fy))
                base = y * SIZE
                for x in range(w):
                    xx = (off + x) % SIZE
                    fx = x / w
                    edge_x = smoothstep(0.0, 0.03, fx) * (1.0 - smoothstep(0.97, 1.0, fx))
                    i = base + xx
                    dish = 1.0 - 0.10 * (abs(fx - 0.5) + abs(fy - 0.5))
                    h = face * edge_x * edge_y * dish * (0.86 + 0.14 * grit[i])
                    height[i] = clamp01(h)
                    tone[i] = warmth
            off += w
    for i, p in enumerate(pits):
        height[i] = clamp01(height[i] - 0.15 * p)
    emit("masonry", height, tone, (146, 132, 112), strength=7.0, rough=(160, 240), contrast=1.15, spread=(0.46, 1.28))


def set_plank():
    """Sawn boards: six across, each with a seam, its own tone and a grain running the board's length."""
    rnd = random.Random(3)
    boards = 6
    bw = SIZE // boards
    grain = fbm(SIZE, 4, 23, 96)
    fine = fbm(SIZE, 3, 53, 384)
    knots = speckle(SIZE, 31, 0.004)
    knots_img = to_image([v * 255 for v in knots]).filter(ImageFilter.GaussianBlur(2.2))
    knots = [v / 255 for v in knots_img.getdata()]
    height = [0.0] * (SIZE * SIZE)
    tone = [0.5] * (SIZE * SIZE)
    for b in range(boards):
        face = 0.80 + rnd.random() * 0.20
        warm = 0.30 + rnd.random() * 0.55
        for y in range(SIZE):
            base = y * SIZE
            for x in range(bw):
                xx = b * bw + x
                fx = x / bw
                edge = smoothstep(0.0, 0.045, fx) * (1.0 - smoothstep(0.955, 1.0, fx))
                i = base + xx
                # the grain: long streaks down the board, a fine tooth over them, and the odd knot
                g = 0.52 * grain[i] + 0.30 * fine[i] + 0.30 * (1.0 - knots[i])
                h = face * edge * (0.55 + 0.55 * g)
                height[i] = clamp01(h)
                tone[i] = warm
    emit("plank", height, tone, (134, 108, 78), strength=4.0, rough=(178, 242), contrast=0.95, spread=(0.55, 1.20))


if __name__ == "__main__":
    print("generating Path 2's tileable sets")
    set_mudbrick()
    set_masonry()
    set_plank()
    print("done")
