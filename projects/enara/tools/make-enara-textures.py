#!/usr/bin/env python3
"""Enara's own surface sets: albedo, normal and roughness PNGs made from a height field, so every prop in the game can
carry a scanned-looking material without borrowing anyone's art.

    python3 tools/make-enara-textures.py [assets/tex]

Standard library only (zlib and struct write the PNGs). Each set is tileable by construction: the noise lattices wrap
at their period, so a wall, a robe or a floor tiled with Affine2 shows no seam. Deterministic: the same sets come out
on every run.
"""

import math
import os
import struct
import sys
import zlib

SIZE = 512


# ---- writing PNGs ------------------------------------------------------------------------------------------------

def write_png(path, width, height, rows):
    raw = b"".join(b"\x00" + bytes(v for px in row for v in px) for row in rows)

    def chunk(tag, data):
        payload = tag + data
        return struct.pack(">I", len(data)) + payload + struct.pack(">I", zlib.crc32(payload) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", ihdr))
        f.write(chunk(b"IDAT", zlib.compress(raw, 9)))
        f.write(chunk(b"IEND", b""))


# ---- noise -------------------------------------------------------------------------------------------------------

def _hash(ix, iy, seed):
    n = (ix * 374761393 + iy * 668265263 + seed * 1013904223) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def _smooth(t):
    return t * t * (3 - 2 * t)


def value_noise(x, y, period, seed):
    """Value noise on a lattice of `period` cells, wrapping, so it tiles."""
    ix, iy = math.floor(x), math.floor(y)
    fx, fy = x - ix, y - iy
    sx, sy = _smooth(fx), _smooth(fy)

    def h(i, j):
        return _hash(i % period, j % period, seed)

    a = h(ix, iy) + (h(ix + 1, iy) - h(ix, iy)) * sx
    b = h(ix, iy + 1) + (h(ix + 1, iy + 1) - h(ix, iy + 1)) * sx
    return a + (b - a) * sy


def fbm(u, v, base, octaves, seed):
    """`u`, `v` in [0, 1): a tileable fractal, each octave's lattice a multiple of the base one."""
    total, amp, norm = 0.0, 1.0, 0.0
    period = base
    for k in range(octaves):
        total += value_noise(u * period, v * period, period, seed + k * 7) * amp
        norm += amp
        amp *= 0.5
        period *= 2
    return total / norm


# ---- the maps ----------------------------------------------------------------------------------------------------

def height_to_normal(height, strength):
    n = len(height)
    rows = []
    for y in range(n):
        row = []
        up = height[(y - 1) % n]
        down = height[(y + 1) % n]
        for x in range(n):
            left = height[y][(x - 1) % n]
            right = height[y][(x + 1) % n]
            dx = (right - left) * strength
            dy = (down[x] - up[x]) * strength
            length = math.sqrt(dx * dx + dy * dy + 1.0)
            row.append(((-dx / length * 0.5 + 0.5), (-dy / length * 0.5 + 0.5), (1.0 / length * 0.5 + 0.5)))
        rows.append(row)
    return rows


def to_bytes(rows):
    return [[[int(max(0, min(1, c)) * 255) for c in px] for px in row] for row in rows]


def packed(rows, metal):
    """glTF's metallic-roughness map: green is the roughness, blue the metalness (the red channel goes unused)."""
    return [
        [[0, int(max(0.0, min(1.0, v)) * 255), int(max(0.0, min(1.0, metal(v) if callable(metal) else metal)) * 255)] for v in row]
        for row in rows
    ]


def half(rows):
    """Every second pixel both ways: the normal and the roughness carry no fine detail, and this keeps them small."""
    return [row[::2] for row in rows[::2]]


def save_set(root, name, albedo, normal, rough, metal=0.0):
    """One set, three maps: <set>_diff.png at full size, <set>_nor.png and <set>_rough.png at half. `metal` is the
    metalness written into the packing map's blue channel, or a function of the pixel's own values."""
    folder = os.path.join(root, name)
    os.makedirs(folder, exist_ok=True)
    n, r = half(normal), half(rough)
    write_png(os.path.join(folder, "%s_diff.png" % name), SIZE, SIZE, to_bytes(albedo))
    write_png(os.path.join(folder, "%s_nor.png" % name), SIZE // 2, SIZE // 2, to_bytes(n))
    write_png(os.path.join(folder, "%s_rough.png" % name), SIZE // 2, SIZE // 2, packed(r, metal))
    print("  %-9s %s" % (name, folder))


def mix(a, b, k):
    return a + (b - a) * k


def rgb(c):
    return ((c >> 16) & 255) / 255.0, ((c >> 8) & 255) / 255.0, (c & 255) / 255.0


# ---- sets --------------------------------------------------------------------------------------------------------

def gold():
    """Cast and then tarnished: hammer dents in the normal, patina in the albedo and the roughness."""
    base = rgb(0x9A7434)
    bright = rgb(0xE0BE72)
    dark = rgb(0x40331B)
    patina = rgb(0x4E5236)
    height, albedo, rough = [], [], []
    for y in range(SIZE):
        v = y / SIZE
        hrow, arow, rrow = [], [], []
        for x in range(SIZE):
            u = x / SIZE
            dents = fbm(u, v, 24, 4, 11)          # hammer blows
            grain = fbm(u, v, 96, 3, 23)          # casting grain
            worn = fbm(u, v, 4, 4, 37)            # where the hand and the weather have been
            h = dents * 0.62 + grain * 0.38
            hrow.append(h)
            tarnish = max(0.0, min(1.0, (worn - 0.46) * 2.4))
            polish = max(0.0, min(1.0, (0.5 - worn) * 1.9))
            c = [0.0, 0.0, 0.0]
            for i in range(3):
                c[i] = mix(base[i], bright[i], polish * 0.75)
                c[i] = mix(c[i], dark[i], tarnish * 0.55)
            for i in range(3):
                c[i] = mix(c[i], patina[i], max(0.0, tarnish - 0.45) * 1.5)
            arow.append(tuple(c))
            rrow.append(0.30 + tarnish * 0.45 + (dents - 0.5) * 0.10)
        height.append(hrow)
        albedo.append(arow)
        rough.append(rrow)
    return albedo, height_to_normal(height, 3.2), rough


def plaster():
    """Lime wash over brick: trowel sweeps, a little grain, the odd crack."""
    base = rgb(0x8E897C)
    dirty = rgb(0x5F5A4E)
    height, albedo, rough = [], [], []
    for y in range(SIZE):
        v = y / SIZE
        hrow, arow, rrow = [], [], []
        for x in range(SIZE):
            u = x / SIZE
            trowel = fbm(u, v, 6, 3, 51)
            grain = fbm(u, v, 128, 2, 61)
            stain = fbm(u, v, 3, 4, 71)
            hrow.append(trowel * 0.55 + grain * 0.45)
            k = max(0.0, min(1.0, (stain - 0.42) * 1.6))
            c = [mix(base[i], dirty[i], k * 0.8) for i in range(3)]
            arow.append(tuple(c))
            rrow.append(0.86 + (trowel - 0.5) * 0.1)
        height.append(hrow)
        albedo.append(arow)
        rough.append(rrow)
    return albedo, height_to_normal(height, 2.0), rough


def wood():
    """Old timber, the grain running up the map: rings, pores, a knot or two."""
    base = rgb(0x4A3A2A)
    dark = rgb(0x241C14)
    light = rgb(0x6B563C)
    height, albedo, rough = [], [], []
    for y in range(SIZE):
        v = y / SIZE
        hrow, arow, rrow = [], [], []
        for x in range(SIZE):
            u = x / SIZE
            rings = math.sin((u * 26 + fbm(u, v, 4, 3, 83) * 2.2) * math.pi * 2) * 0.5 + 0.5
            pores = fbm(u, v, 160, 2, 89)
            hrow.append(rings * 0.5 + pores * 0.5)
            k = rings * 0.55 + (pores - 0.5) * 0.4
            c = [mix(dark[i], light[i], max(0.0, min(1.0, k))) for i in range(3)]
            arow.append(tuple(mix(base[j], c[j], 0.7) for j in range(3)))
            rrow.append(0.72 + (pores - 0.5) * 0.22)
        height.append(hrow)
        albedo.append(arow)
        rough.append(rrow)
    return albedo, height_to_normal(height, 2.4), rough


def cloth():
    """Woven wool: warp and weft in the normal, dye unevenness in the albedo."""
    base = rgb(0x6A6156)
    dark = rgb(0x3A342C)
    light = rgb(0x8C8377)
    height, albedo, rough = [], [], []
    for y in range(SIZE):
        v = y / SIZE
        hrow, arow, rrow = [], [], []
        for x in range(SIZE):
            u = x / SIZE
            warp = math.sin(u * math.pi * 2 * 64) * 0.5 + 0.5
            weft = math.sin(v * math.pi * 2 * 64) * 0.5 + 0.5
            folds = fbm(u, v, 5, 4, 97)
            hrow.append(warp * 0.3 + weft * 0.3 + folds * 0.4)
            k = (warp * weft) * 0.35 + folds * 0.65
            c = [mix(dark[i], light[i], k) for i in range(3)]
            arow.append(tuple(mix(base[j], c[j], 0.8) for j in range(3)))
            rrow.append(0.94)
        height.append(hrow)
        albedo.append(arow)
        rough.append(rrow)
    return albedo, height_to_normal(height, 2.8), rough


def tile():
    """Worn stone flags: 4 x 4 of them a tile, mortar between, each flag its own value."""
    grout = rgb(0x2A2723)
    stone_a = rgb(0x6E675A)
    stone_b = rgb(0x8A8172)
    height, albedo, rough = [], [], []
    flags = 4
    for y in range(SIZE):
        v = y / SIZE
        hrow, arow, rrow = [], [], []
        for x in range(SIZE):
            u = x / SIZE
            fu, fv = u * flags, v * flags
            iu, iv = math.floor(fu), math.floor(fv)
            eu, ev = fu - iu, fv - iv
            edge = min(eu, 1 - eu, ev, 1 - ev)
            gap = max(0.0, 1.0 - edge / 0.045)          # mortar joint
            wear = fbm(u, v, 64, 3, 103)
            tone = _hash(int(iu), int(iv), 131)
            base = [mix(stone_a[i], stone_b[i], tone) for i in range(3)]
            c = [mix(base[i], grout[i], gap) for i in range(3)]
            c = [mix(c[i], c[i] * 0.82, wear * 0.5) for i in range(3)]
            arow.append(tuple(c))
            hrow.append((1 - gap) * (0.6 + wear * 0.4))
            rrow.append(0.78 + gap * 0.12 - wear * 0.08)
        height.append(hrow)
        albedo.append(arow)
        rough.append(rrow)
    return albedo, height_to_normal(height, 4.0), rough


def iconpanel():
    """A painted icon: gold ground, a halo, a dark-haired face, the robe's blue — a picture, not a tiling."""
    gold_ground = rgb(0xB98F45)
    gold_dark = rgb(0x7A5A24)
    flesh = rgb(0xC49A6E)
    flesh_shadow = rgb(0x8E6A46)
    hair = rgb(0x2A211B)
    robe = rgb(0x24405C)
    rough = [[0.55] * SIZE for _ in range(SIZE)]
    albedo = []
    for y in range(SIZE):
        v = y / SIZE
        arow = []
        for x in range(SIZE):
            u = x / SIZE
            ground = fbm(u, v, 8, 3, 149)
            c = [mix(gold_dark[i], gold_ground[i], ground) for i in range(3)]
            # the halo ring
            d = math.hypot(u - 0.5, v - 0.42)
            if 0.20 < d < 0.26:
                c = [mix(c[i], gold_ground[i] * 1.25, 0.85) for i in range(3)]
            # the face
            face = math.hypot((u - 0.5) / 0.135, (v - 0.45) / 0.175)
            if face < 1.0:
                shade = 1.0 - 0.35 * max(0.0, face - 0.4) / 0.6
                c = [mix(c[i], mix(flesh[i], flesh_shadow[i], 0.45 - shade * 0.45), 0.95) for i in range(3)]
            # hair and beard around it
            hair_zone = math.hypot((u - 0.5) / 0.175, (v - 0.44) / 0.245)
            if face >= 1.0 and hair_zone < 1.0:
                c = [mix(c[i], hair[i], 0.92) for i in range(3)]
            if 0.45 < v < 0.72 and math.hypot((u - 0.5) / 0.16, (v - 0.62) / 0.13) < 1.0:
                c = [mix(c[i], hair[i], 0.9) for i in range(3)]
            # the face's planes: a brow line, two eyes with lids, the nose's shadow, a mouth
            if face < 1.0 and 0.465 < v < 0.478 and 0.41 < u < 0.59:
                c = [mix(c[i], hair[i], 0.45) for i in range(3)]
            for ex in (0.462, 0.538):
                if math.hypot((u - ex) / 0.026, (v - 0.505) / 0.016) < 1.0:
                    c = [mix(c[i], flesh_shadow[i] * 0.8, 0.7) for i in range(3)]
                if math.hypot((u - ex) / 0.013, (v - 0.503) / 0.011) < 1.0:
                    c = [mix(c[i], 0.04, 0.95) for i in range(3)]
            if abs(u - 0.5) < 0.014 and 0.49 < v < 0.60:
                c = [mix(c[i], flesh_shadow[i], 0.5) for i in range(3)]
            if abs(u - 0.5) < 0.035 and 0.60 < v < 0.618:
                c = [mix(c[i], flesh_shadow[i] * 0.75, 0.8) for i in range(3)]
            # a gold rim inside the halo, and the halo's own inner glow
            if 0.245 < d < 0.262:
                c = [mix(c[i], gold_ground[i] * 1.5, 0.9) for i in range(3)]
            # the robe below the beard
            if v > 0.70:
                c = [mix(robe[i], c[i], 0.25) for i in range(3)]
            arow.append(tuple(c))
        albedo.append(arow)
    normal = [[(0.5, 0.5, 1.0)] * SIZE for _ in range(SIZE)]
    return albedo, normal, rough


METAL = {"gold": 0.92, "plaster": 0.0, "wood": 0.0, "cloth": 0.0, "tile": 0.02, "icon": 0.35}

SETS = {
    "gold": gold,
    "plaster": plaster,
    "wood": wood,
    "cloth": cloth,
    "tile": tile,
    "icon": iconpanel,
}


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "tex")
    root = os.path.abspath(root)
    print("surfaces into %s" % root)
    for name, build in SETS.items():
        albedo, normal, rough = build()
        save_set(root, name, albedo, normal, rough, METAL.get(name, 0.0))
    print("done: %d sets, %d x %d each" % (len(SETS), SIZE, SIZE))


if __name__ == "__main__":
    main()
