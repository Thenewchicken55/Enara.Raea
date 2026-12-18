# The mix, measured off the render's own audio: one pass of `raea render --audio`, then a loudness profile.
# python3 tools/verify/mix.py /tmp/path1.wav docs/verify/church-refuse-trace.json
import json
import math
import struct
import sys
import wave

path = sys.argv[1]
trace = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
w = wave.open(path, "rb")
rate = w.getframerate()
ch = w.getnchannels()
width = w.getsampwidth()
total = w.getnframes()
print(f"{path}: {total / rate:.1f} s, {rate} Hz, {ch} ch, {width * 8} bit")

# the composition's frames at which each bed or cue should be at its loudest
windows = [
    ("the road, bells only (f 2300-2600)", 2300, 2600),
    ("the walk, before the church is near (f 5600-5900)", 5600, 5900),
    ("the church nears, hymn at 0.35 (f 7600-7900)", 7600, 7900),
    ("at the door, hymn near its top (f 8100-8300)", 8100, 8300),
    ("the nave, dry (f 9100-9400)", 9100, 9400),
    ("the phone, the last lines (f 9700-10000)", 9700, 10000),
]

def db(x):
    return 20 * math.log10(max(x, 1e-9))

def window_rms(from_frame, to_frame):
    a = int(from_frame / 60 * rate)
    b = min(total, int(to_frame / 60 * rate))
    w.setpos(a)
    n = b - a
    raw = w.readframes(n)
    if width != 2:
        raise SystemExit("expects 16-bit audio")
    count = n * ch
    vals = struct.unpack("<%dh" % count, raw)
    mono = [v / 32768 for v in vals[::ch]]
    rms = math.sqrt(sum(v * v for v in mono) / max(1, len(mono)))
    peak = max((abs(v) for v in mono), default=0)
    return rms, peak

base = None
rows = []
for name, a, b in windows:
    rms, peak = window_rms(a, b)
    if base is None and "the road, bells" in name:
        base = rms
    rows.append({"window": name, "rmsDb": round(db(rms), 1), "peakDb": round(db(peak), 1), "vsRoad": round(db(rms) - db(base), 1) if base else None})

for r in rows:
    print(f"{r['window']:<54} rms {r['rmsDb']:>6} dBFS   peak {r['peakDb']:>6} dBFS   {r['vsRoad']:+} dB vs the road")
json.dump({"file": path, "windows": rows}, open(path + ".mix.json", "w"), indent=1)
