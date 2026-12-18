#!/usr/bin/env python3
"""Enara's missing surface sets, synthesised so every new prop can carry albedo, normal and roughness.
Tileable by construction (periodic functions on a torus), licence-clean: no asset pack, no downloads.
Writes assets/tex/<set>/<set>_{diff,nor,rough}.jpg at 512."""
import math, os, random
from PIL import Image

S = 512
TAU = 2 * math.pi
OUT = os.path.join(os.path.dirname(__file__))


def periodic(seed, terms):
    """A sum of axis-aligned sinusoids: exactly tileable on [0, S)."""
    rnd = random.Random(seed)
    return [(rnd.uniform(1, 6), rnd.uniform(1, 6), rnd.uniform(0, TAU), rnd.uniform(0, TAU), rnd.random()) for _ in range(terms)]


def field(x, y, terms):
    v = 0.0
    for fx, fy, px, py, a in terms:
        v += a * math.sin(TAU * (fx * x + fy * y) / S + px) * math.sin(TAU * (fy * x + fx * y) / S + py)
    return v


def normals(h):
    """Tangent-space normals from a height field, wrapping at the edges."""
    img = Image.new("RGB", (S, S))
    px = img.load()
    k = 2.6
    for y in range(S):
        for x in range(S):
            dx = h[y][(x + 1) % S] - h[y][(x - 1) % S]
            dy = h[(y + 1) % S][x] - h[(y - 1) % S][x]
            nx, ny, nz = -dx * k, -dy * k, 1.0
            n = math.sqrt(nx * nx + ny * ny + nz * nz)
            px[x, y] = (int(127 + 127 * nx / n), int(127 + 127 * ny / n), int(127 + 127 * nz / n))
    return img


def save(name, diff, nor, rough):
    d = os.path.join(OUT, name)
    os.makedirs(d, exist_ok=True)
    diff.save(os.path.join(d, f"{name}_diff.jpg"), quality=92)
    nor.save(os.path.join(d, f"{name}_nor.jpg"), quality=92)
    rough.save(os.path.join(d, f"{name}_rough.jpg"), quality=90)
    print(name, "written")


def make(name, shade, roughness, height, rough_extra=None):
    diff = Image.new("RGB", (S, S))
    rgh = Image.new("L", (S, S))
    dp, rp = diff.load(), rgh.load()
    for y in range(S):
        for x in range(S):
            h = height(x, y)
            r, g, b = shade(x, y, h)
            dp[x, y] = (max(0, min(255, int(r))), max(0, min(255, int(g))), max(0, min(255, int(b))))
            rv = roughness(x, y) if callable(roughness) else roughness
            if rough_extra:
                rv = min(1.0, max(0.0, rv + rough_extra(x, y)))
            rp[x, y] = int(255 * min(1.0, max(0.0, rv)))
    save(name, diff, normals([[height(x, y) for x in range(S)] for y in range(S)]), rgh)


# ---------------------------------------------------------------- hammered gold leaf (the Icon's frame and field)
def gold_h(x, y):
    dents = periodic(11, 5)
    h = 0.5 + 0.22 * field(x, y, dents)
    # a leaf-beater's dimples: small dents on a jittered grid
    for gy in range(0, S, 64):
        for gx in range(0, S, 64):
            cx = gx + 32 + (hash((gx, gy)) % 19) - 9
            cy = gy + 32 + (hash((gy, gx)) % 19) - 9
            dx, dy = (x - cx + S / 2) % S - S / 2, (y - cy + S / 2) % S - S / 2
            h -= 0.16 * math.exp(-(dx * dx + dy * dy) / 220.0)
    return h


def gold_shade(x, y, h):
    tile = 0.92 + 0.08 * math.sin(TAU * x * 46 / S) * math.sin(TAU * y * 46 / S)
    k = h * tile
    return (188 * k, 148 * k, 74 * k)


# ---------------------------------------------------------------- oiled oak (pews, the door, the cross)
def wood_h(x, y):
    grain = 0.5 + 0.16 * math.sin(TAU * y * 9 / S + 1.3 * field(x, y, periodic(3, 3)))
    plank = (x % 128) / 128.0
    return grain - 0.25 * math.exp(-((min(plank, 1 - plank) * 128) ** 2) / 30.0)


def wood_shade(x, y, h):
    k = 0.62 + 0.7 * h
    streak = 1.0 + 0.1 * math.sin(TAU * y * 37 / S + field(x, y, periodic(7, 2)))
    return (86 * k * streak, 60 * k * streak, 38 * k * streak)


# ---------------------------------------------------------------- lime plaster (the nave's inner walls)
def plaster_h(x, y):
    return 0.5 + 0.5 * field(x, y, periodic(21, 6)) + 0.18 * field(x, y, periodic(23, 12))


def plaster_shade(x, y, h):
    k = 0.86 + 0.22 * h
    spot = 1.0 - 0.10 * max(0.0, field(x, y, periodic(29, 9)))
    return (150 * k * spot, 146 * k * spot, 132 * k * spot)


# ---------------------------------------------------------------- madder cloth (the altar's, the aisle runner)
def cloth_h(x, y):
    return 0.5 + 0.5 * (math.sin(TAU * x * 96 / S) * math.sin(TAU * y * 96 / S) > 0)


def cloth_shade(x, y, h):
    weave = 0.9 + 0.1 * math.sin(TAU * x * 96 / S) * math.sin(TAU * y * 96 / S)
    wear = 1.0 - 0.10 * max(0.0, field(x, y, periodic(31, 7)))
    return (86 * weave * wear, 40 * weave * wear, 34 * weave * wear)


# ---------------------------------------------------------------- flagstones (the nave floor, the courtyard)
def tile_h(x, y):
    g = tile_groove(x, y)
    speck = 0.04 * field(x, y, periodic(41, 8))
    return 0.55 + speck - 0.5 * g


def tile_groove(x, y):
    edge = min((x % 128) / 128.0, 1 - (x % 128) / 128.0, (y % 128) / 128.0, 1 - (y % 128) / 128.0)
    return max(0.0, 1.0 - edge * 18.0)


def tile_shade(x, y, h):
    stone = 0.62 + 0.5 * h
    tone = 42 + (hash(((x // 128), (y // 128))) % 14)
    return (tone * stone, (tone - 2) * stone, (tone - 7) * stone)


def tile_rough_extra(x, y):
    return 0.16 * tile_groove(x, y)


make("gold", gold_shade, 0.26, gold_h, lambda x, y: 0.10 * abs(field(x, y, periodic(11, 4))))
make("wood", wood_shade, 0.62, wood_h, lambda x, y: 0.06 * field(x, y, periodic(7, 5)))
make("plaster", plaster_shade, 0.9, plaster_h)
make("cloth", cloth_shade, 0.86, cloth_h, lambda x, y: 0.05 * field(x, y, periodic(31, 7)))
make("tile", tile_shade, 0.8, tile_h, tile_rough_extra)
