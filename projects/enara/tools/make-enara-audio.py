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


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "assets/audio"
    import os

    os.makedirs(out, exist_ok=True)
    write(os.path.join(out, "wind.wav"), wind())
    write(os.path.join(out, "step.wav"), step())
    write(os.path.join(out, "stumble.wav"), stumble())
    write(os.path.join(out, "prayer.wav"), prayer())
    write(os.path.join(out, "light.wav"), light())
