#!/usr/bin/env bash
# The light pass's stills and flash series: one framed render per spec line, under the crew's one-raea-at-a-time rule
# (pgrep is the truth, the lock dir is only the queue token; a frame file is the completion signal, never the exit code).
#
#   tools/verify/light-stills.sh out/light/before tools/verify/light-frames.txt
#   tools/verify/light-stills.sh out/light/flash-after tools/verify/light-flash.txt
#
# A spec line is  key|composition|frame,frame,frame|props-json|-or-input-json
# One pass draws every frame it is asked for; it writes DIR/frame-<index>.png and, when it finishes its pass,
# DIR/render.json with the real frame number and the HUD line per frame. The frames are renamed to <key>-f<frame>.png
# off that manifest, so a still's name is the frame it was drawn at.
set -uo pipefail
cd "$(dirname "$0")/../.."
OUT="${1:?usage: light-stills.sh OUTDIR SPEC}"
SPEC="${2:?spec file}"
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
RAEA=/Applications/raea.app/Contents/Resources/raea/bin/raea
LOCK="$HOME/.capy/work/render.lock"
mkdir -p "$OUT"

gate() {
  local waited=0
  while pgrep -f 'bin/raea (render|play)' >/dev/null 2>&1; do
    sleep 5; waited=$((waited + 5))
    [ "$waited" -ge 3000 ] && { echo "light-stills: gate busy 50 min"; exit 3; }
  done
  [ -d "$LOCK" ] && rmdir "$LOCK" 2>/dev/null
  # the lock is a queue token: if another thread takes it first, wait for that one and try again
  while ! mkdir "$LOCK" 2>/dev/null; do
    sleep 3; waited=$((waited + 3))
    [ "$waited" -ge 2400 ] && { echo "light-stills: lock busy 40 min"; exit 3; }
    pgrep -f 'bin/raea (render|play)' >/dev/null 2>&1 || rmdir "$LOCK" 2>/dev/null
  done
}

while IFS='|' read -r key comp frames props input; do
  [ -z "${key:-}" ] && continue
  case "$key" in \#*) continue ;; esac
  n=$(awk -F, '{print NF}' <<<"$frames")
  have=$(ls "$OUT/$key"-f*.png 2>/dev/null | wc -l | tr -d ' ')
  if [ "$have" = "$n" ]; then echo "have $key ($have)"; continue; fi
  gate
  tmp="$OUT/.tmp-$key"; rm -rf "$tmp"; mkdir -p "$tmp"
  args=("$RAEA" render "compositions/$comp" --at "$frames" -o "$tmp" --manifest "$tmp/render.json")
  [ -n "${props:-}" ] && args+=(--props "$props")
  [ -n "${input:-}" ] && args+=(--input "$input")
  "${args[@]}" >"$tmp/log.txt" 2>&1 &
  pid=$!
  last=-1; settled=0
  for _ in $(seq 1 180); do
    sleep 2
    now=$(ls "$tmp"/*.png 2>/dev/null | wc -l | tr -d ' ')
    if [ "$now" -ne "$last" ]; then last=$now; settled=0; else settled=$((settled + 1)); fi
    [ -s "$tmp/render.json" ] && break
    # every frame is drawn and the process has written nothing since: the pass is done with its pixels (CREW.md)
    if [ "$now" -ge "$n" ] && [ "$settled" -ge 30 ]; then break; fi
    if grep -q 'REFUSED\|no available GPU\|rror:' "$tmp/log.txt" 2>/dev/null; then break; fi
  done
  kill "$pid" 2>/dev/null
  rmdir "$LOCK" 2>/dev/null
  if [ "$last" -ge "$n" ] || [ "$last" -ge 1 ]; then
    python3 - "$tmp" "$OUT" "$key" <<'PY'
import json, os, sys, glob
tmp, out, key = sys.argv[1:4]
pngs = sorted(glob.glob(os.path.join(tmp, "*.png")))
frames = None
try:
    frames = json.load(open(os.path.join(tmp, "render.json"))).get("frames", [])
except Exception:
    frames = None
for i, p in enumerate(pngs):
    f = frames[i].get("frame") if frames and i < len(frames) else i
    os.replace(p, os.path.join(out, f"{key}-f{f}.png"))
if frames is not None:
    os.replace(os.path.join(tmp, "render.json"), os.path.join(out, f"{key}.json"))
print(f"wrote {key} ({len(pngs)} pngs, manifest {'yes' if frames is not None else 'no'})")
PY
    rm -rf "$tmp"
  else
    echo "STUCK/REFUSED $key — see $tmp/log.txt"; tail -4 "$tmp/log.txt" 2>/dev/null
  fi
done <"$SPEC"
