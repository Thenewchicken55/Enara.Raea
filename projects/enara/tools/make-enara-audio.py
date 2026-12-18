"""Placeholder sound for Enara's Forest_Limp slice: wind, a footfall, a stumble, and the prayer's tone.

Written with the standard library only, so anyone can regenerate them: python3 make-enara-audio.py OUT_DIR
"""
import math
import random
import struct
import sys
import wave

RATE = 44100


def write(path, samples):
    peak = max(1e-9, max(abs(s) for s in samples))
    gain = 0.85 / peak
    data = b"".join(struct.pack("<h", int(max(-1.0, min(1.0, s * gain)) * 32767)) for s in samples)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(data)
    print(path, round(len(samples) / RATE, 2), "s")


def wind(seconds=20.0, seed=7):
    """Low passed noise over slow gusts: the bed of the whole slice."""
    rnd = random.Random(seed)
    out = []
    lp = 0.0
    lp2 = 0.0
    n = int(seconds * RATE)
    for i in range(n):
        t = i / RATE
        white = rnd.uniform(-1.0, 1.0)
        lp += (white - lp) * 0.02          # ~140 Hz corner
        lp2 += (lp - lp2) * 0.06           # soften further
        gust = 0.55 + 0.45 * math.sin(2 * math.pi * t / 7.3) * math.sin(2 * math.pi * t / 3.1 + 1.0)
        whistle = 0.12 * math.sin(2 * math.pi * (420 + 60 * math.sin(t * 0.7)) * t) * (0.5 + 0.5 * math.sin(t * 0.9))
        out.append(lp2 * 6.0 * gust + whistle * gust)
    # fade in and out so a loop join is not a click
    edge = int(0.35 * RATE)
    for i in range(edge):
        g = i / edge
        out[i] *= g
        out[-1 - i] *= g
    return out


def step(seed=3):
    """A boot on wet needles and gravel: a dull body thump with a short scuff."""
    rnd = random.Random(seed)
    n = int(0.42 * RATE)
    out = []
    for i in range(n):
        t = i / RATE
        thump = math.sin(2 * math.pi * 62 * t) * math.exp(-t * 16) * 0.9
        body = math.sin(2 * math.pi * 118 * t) * math.exp(-t * 26) * 0.4
        scuff = rnd.uniform(-1, 1) * math.exp(-t * 34) * 0.33
        grit = rnd.uniform(-1, 1) * math.exp(-((t - 0.11) ** 2) / 0.00035) * 0.22
        out.append(thump + body + scuff + grit)
    return out


def stumble():
    """A knee hitting the ground and a breath through the teeth."""
    rnd = random.Random(11)
    n = int(0.75 * RATE)
    out = []
    for i in range(n):
        t = i / RATE
        hit = math.sin(2 * math.pi * 44 * t) * math.exp(-t * 9) * 1.0
        crumple = rnd.uniform(-1, 1) * math.exp(-((t - 0.05) ** 2) / 0.002) * 0.5
        breath = rnd.uniform(-1, 1) * math.exp(-((t - 0.33) ** 2) / 0.02) * 0.10
        out.append(hit + crumple + breath)
    return out


def prayer(seed=5):
    """One soft struck tone for a word said: a wooden bell, no melody."""
    out = []
    n = int(2.4 * RATE)
    for i in range(n):
        t = i / RATE
        env = math.exp(-t * 1.9) * (1 - math.exp(-t * 90))
        tone = (
            math.sin(2 * math.pi * 261.63 * t) * 0.55
            + math.sin(2 * math.pi * 392.00 * t) * 0.28
            + math.sin(2 * math.pi * 523.25 * t) * 0.16
            + math.sin(2 * math.pi * 1046.5 * t) * 0.05 * math.exp(-t * 5)
        )
        out.append(tone * env)
    return out


def light(seed=9):
    """The far light arriving: a low held fifth that swells and leaves."""
    out = []
    n = int(5.0 * RATE)
    for i in range(n):
        t = i / RATE
        env = min(1.0, t / 2.2) * (1 - min(1.0, max(0.0, (t - 3.2) / 1.8)))
        tone = (
            math.sin(2 * math.pi * 130.81 * t) * 0.5
            + math.sin(2 * math.pi * 196.00 * t) * 0.35
            + math.sin(2 * math.pi * 329.63 * t) * 0.14
        )
        trem = 0.85 + 0.15 * math.sin(2 * math.pi * 0.7 * t)
        out.append(tone * env * trem * 0.5)
    return out


# ————— Path 1's cues that no CC0 pack covers (§7.2–§7.8). Made here, so they are reproducible: no download. —————

def shriek(seconds=0.85, seed=17):
    """The Woman's word: a sound like tearing paper. Bursts of bright noise, torn at 30 Hz, over a falling tone."""
    rnd = random.Random(seed)
    out = []
    n = int(seconds * RATE)
    hp = 0.0
    for i in range(n):
        t = i / RATE
        white = rnd.uniform(-1.0, 1.0)
        hp += (white - hp) * 0.55
        noise = white - hp * 0.86
        tear = 1.0 if (math.sin(2 * math.pi * 30 * t) + 0.6 * math.sin(2 * math.pi * 17 * t + 1.2)) > -0.2 else 0.12
        env = min(1.0, t / 0.02) * math.exp(-t * 3.4)
        fall = math.sin(2 * math.pi * (1150 - 620 * t) * t) * 0.35 * math.exp(-t * 2.2)
        out.append((noise * 0.9 + fall) * tear * env)
    return out


def sizzle(seconds=1.2, seed=23):
    """Under the burn: 1.2 s of filtered noise, the high half only, with a slow crackle."""
    rnd = random.Random(seed)
    out = []
    lp = 0.0
    n = int(seconds * RATE)
    for i in range(n):
        t = i / RATE
        white = rnd.uniform(-1.0, 1.0)
        lp += (white - lp) * 0.25
        crackle = 0.75 + 0.25 * math.sin(2 * math.pi * 9 * t) * math.sin(2 * math.pi * 3.7 * t + 0.8)
        env = min(1.0, t / 0.08) * (1.0 - max(0.0, (t - 0.85) / 0.35))
        out.append((white - lp) * 0.8 * crackle * env)
    return out


def ring(seconds=2.0, base=392.0):
    """The tone left in the ears after the door: inharmonic partials, long decay, a slow beat between two."""
    partials = [(1.0, 0.5, 2.4), (2.02, 0.3, 3.2), (2.41, 0.22, 4.1), (3.83, 0.14, 5.6), (5.42, 0.08, 7.0), (8.1, 0.04, 9.0)]
    out = []
    n = int(seconds * RATE)
    for i in range(n):
        t = i / RATE
        env = min(1.0, t / 0.004) * math.exp(-t * 1.35)
        v = 0.0
        for ratio, level, decay in partials:
            v += math.sin(2 * math.pi * base * ratio * t) * level * math.exp(-t * (decay - 2.4) * 0.4)
        beat = 0.9 + 0.1 * math.sin(2 * math.pi * 2.6 * t)
        out.append(v * env * beat)
    return out


def hum(seconds=8.0):
    """The fluorescent hum under the montage: 120 Hz and 240 Hz plus a noise band, all on an 8 s period, so it loops."""
    out = []
    n = int(seconds * RATE)
    rnd = random.Random(31)
    band = [(97 + 12.5 * k, rnd.uniform(0.3, 1.0), rnd.uniform(0, 6.28)) for k in range(14)]
    for i in range(n):
        t = i / RATE
        v = math.sin(2 * math.pi * 120 * t) * 0.42 + math.sin(2 * math.pi * 240 * t) * 0.22 + math.sin(2 * math.pi * 360 * t) * 0.07
        for f, a, ph in band:
            v += math.sin(2 * math.pi * f * t + ph) * a * 0.05
        out.append(v * 0.5)
    return out


def click(seconds=0.14, seed=43):
    """The receiver lifted: a small wooden click and the ring of its case."""
    rnd = random.Random(seed)
    out = []
    n = int(seconds * RATE)
    for i in range(n):
        t = i / RATE
        body = math.sin(2 * math.pi * 1730 * t) * 0.4 + math.sin(2 * math.pi * 2610 * t) * 0.2
        noise = rnd.uniform(-1.0, 1.0) * 0.5 * math.exp(-t * 90)
        out.append((body * math.exp(-t * 42) + noise) * min(1.0, t / 0.001))
    return out


def dial(seconds=0.9):
    """The dial tone: 350 Hz and 440 Hz together, flat, cut at both ends."""
    out = []
    n = int(seconds * RATE)
    for i in range(n):
        t = i / RATE
        env = min(1.0, t / 0.03) * (1.0 - max(0.0, (t - (seconds - 0.06)) / 0.06))
        out.append((math.sin(2 * math.pi * 350 * t) + math.sin(2 * math.pi * 440 * t)) * 0.32 * env)
    return out


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "assets/audio"
    import os

    os.makedirs(out, exist_ok=True)
    write(os.path.join(out, "wind.wav"), wind())
    write(os.path.join(out, "step.wav"), step())
    write(os.path.join(out, "stumble.wav"), stumble())
    write(os.path.join(out, "prayer.wav"), prayer())
    write(os.path.join(out, "light.wav"), light())
    if "--path1" in sys.argv:
        # Path 1's own cues: the ones no CC0 pack covers. Existing files are left as they are.
        write(os.path.join(out, "shriek.wav"), shriek())
        write(os.path.join(out, "sizzle.wav"), sizzle())
        write(os.path.join(out, "ring.wav"), ring())
        write(os.path.join(out, "hum.wav"), hum())
        write(os.path.join(out, "click.wav"), click())
        write(os.path.join(out, "dial.wav"), dial())
