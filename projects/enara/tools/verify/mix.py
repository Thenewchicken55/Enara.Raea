# The mix, measured off the render's own audio: one pass of `raea render --audio`, then a loudness profile per beat.
#
#   python3 tools/verify/mix.py /tmp/path1.wav [docs/verify/church-refuse-trace.json]
#
# The render writes a 32-bit float RIFF, which python's `wave` module refuses, so the header is read here. The windows
# are the composition's frames, converted at 60 fps: the road with only the bells, the walk, the church as the hymn
# rises, the door, the dry nave, the phone. A rise from the road to the door is the hymn; a drop at the nave is §7.3's
# "silent: nave, churchyard, phone".
import json
import math
import struct
import sys

path = sys.argv[1]
trace = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None

raw = open(path, "rb").read()
if raw[:4] != b"RIFF" or raw[8:12] != b"WAVE":
    raise SystemExit(f"{path} is not a RIFF/WAVE file")
fmt = None
data = None
i = 12
while i + 8 <= len(raw):
    cid = raw[i : i + 4]
    size = struct.unpack("<I", raw[i + 4 : i + 8])[0]
    body = raw[i + 8 : i + 8 + size]
    if cid == b"fmt ":
        tag, ch, rate, _brate, _align, bits = struct.unpack("<HHIIHH", body[:16])
        fmt = {"tag": tag, "ch": ch, "rate": rate, "bits": bits}
    elif cid == b"data":
        data = body
    i += 8 + size + (size & 1)

if not fmt or data is None:
    raise SystemExit("no fmt/data chunk")
rate, ch, bits, tag = fmt["rate"], fmt["ch"], fmt["bits"], fmt["tag"]
seconds = len(data) / (rate * ch * bits / 8)
print(f"{path}: {seconds:.1f} s, {rate} Hz, {ch} ch, {bits} bit, format {tag}")

if tag == 3 and bits == 32:
    unpack, scale = "<%df" % (len(data) // 4), 1.0
elif tag == 1 and bits == 16:
    unpack, scale = "<%dh" % (len(data) // 2), 1 / 32768
else:
    raise SystemExit(f"unsupported sample format {tag}/{bits}")

samples = struct.unpack(unpack, data[: struct.calcsize(unpack)])
mono = samples[::ch] if ch > 1 else samples

WINDOWS = [
    ("the road, bells only (f 2300-2600)", 2300, 2600),
    ("the walk with the old man (f 5600-5900)", 5600, 5900),
    ("the church nears, the hymn rising (f 7600-7900)", 7600, 7900),
    ("at the door, the hymn near its top (f 8100-8300)", 8100, 8300),
    ("the nave, dry (f 9100-9400)", 9100, 9400),
    ("the phone, the last lines (f 9700-10000)", 9700, 10000),
]


def db(x):
    return 20 * math.log10(max(x, 1e-9))


def window(a, b):
    from_i = int(a / 60 * rate)
    to_i = min(len(mono), int(b / 60 * rate))
    chunk = mono[from_i:to_i]
    rms = math.sqrt(sum(v * v for v in chunk) / max(1, len(chunk))) * scale
    peak = max((abs(v) for v in chunk), default=0) * scale
    # a one-pole high pass at 1 kHz: the wind is low (a ~140 Hz corner), a choir is not — so this says whether what is
    # in the window is the hymn rather than the bed, after the master has loudness-normalised everything to -14 LUFS
    alpha = 1 / (1 + 2 * math.pi * 1000 / rate)
    prev_x = 0.0
    prev_y = 0.0
    acc = 0.0
    for v in chunk:
        y = alpha * (prev_y + v - prev_x)
        prev_x = v
        prev_y = y
        acc += y * y
    high = math.sqrt(acc / max(1, len(chunk))) * scale
    return rms, peak, high


base = None
high_base = None
rows = []
for name, a, b in WINDOWS:
    rms, peak, high = window(a, b)
    if base is None:
        base = rms
        high_base = high
    rows.append({"window": name, "rmsDb": round(db(rms), 1), "peakDb": round(db(peak), 1), "vsRoad": round(db(rms) - db(base), 1), "highDb": round(db(high), 1), "highVsRoad": round(db(high) - db(high_base), 1) if high_base else None})

for r in rows:
    print(f"{r['window']:<50} rms {r['rmsDb']:>7} dBFS  above 1 kHz {r['highDb']:>7} dB  {r['highVsRoad']:+} dB vs the road")
json.dump({"file": path, "windows": rows}, open(path + ".mix.json", "w"), indent=1)
