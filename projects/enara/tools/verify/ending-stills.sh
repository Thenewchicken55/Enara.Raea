#!/usr/bin/env bash
# The Ending's stills: one framed render per beat, each stamped with its own state readout and its luma, under the
# crew's one-render rule (pgrep is the truth; the lock is the queue; a frame file is the completion signal, never the
# exit code).
#
#   tools/verify/ending-stills.sh [outdir]
#
# Each row is: name · frame · props JSON. The props force the save shape the still must prove, because a render has no
# disk to read: `choice` + `flags` are the same two fields loadSave() hands the scene.
set -uo pipefail
cd "$(dirname "$0")/../.."
OUT="${1:-out/ending/stills}"
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
RAEA=/Applications/raea.app/Contents/Resources/raea/bin/raea
LOCK="$HOME/.capy/work/render.lock"
mkdir -p "$OUT"

P2='{"debug":true,"choice":"babel","flags":["gave_alms_babel","forgave_thief_babel","prayed_at_babel_king"],"answer":1}'
P3='{"debug":true,"choice":"monastery","flags":["psalm_sung","blessed_at_gate","comforted_pilgrim_monastery"],"answer":2}'
P1='{"debug":true,"choice":"idol","flags":[],"answer":0}'
P2F='{"debug":true,"choice":"babel","flags":["gave_alms_babel","forsaken"],"answer":0}'

rows=(
  "opening|300|$P2"
  "denial-p1|1100|$P1"
  "denial-p2|1100|$P2"
  "denial-p3|1100|$P3"
  "remember-p2|1900|$P2"
  "remember-p3|1900|$P3"
  "question|2700|$P2"
  "resolution|3200|$P2"
  "resolution-forsaken|3900|$P2F"
  "closing|3950|$P2"
  "before-flat|300|${P2%\}},\"flat\":true}"
)

for row in "${rows[@]}"; do
  IFS='|' read -r name frame props <<<"$row"
  png="$OUT/$name-f$frame.png"
  [ -s "$png" ] && [ -s "$OUT/$name-f$frame.json" ] && { echo "have $name"; continue; }
  # the gate: no raea render/play anywhere, then the lock
  waited=0
  while pgrep -f 'bin/raea (render|play)' >/dev/null 2>&1; do sleep 5; waited=$((waited + 5)); [ "$waited" -ge 900 ] && { echo "gate busy 15 min, giving up"; exit 3; }; done
  [ -d "$LOCK" ] && rmdir "$LOCK" 2>/dev/null
  mkdir "$LOCK" 2>/dev/null || { echo "lock taken by someone else"; exit 4; }
  rm -rf "$OUT/.tmp-$name"; mkdir -p "$OUT/.tmp-$name"
  "$RAEA" render compositions/ending.tsx --frame "$frame" -o "$OUT/.tmp-$name" --props "$props" --manifest "$OUT/.tmp-$name/render.json" >"$OUT/.tmp-$name/log.txt" 2>&1 &
  pid=$!
  wrote=0
  for _ in $(seq 1 60); do
    sleep 4
    # the frame comes first and the manifest a few seconds later; both are the deliverable, so wait for both
    if [ -s "$OUT/.tmp-$name/frame-00000.png" ] && [ -s "$OUT/.tmp-$name/render.json" ]; then wrote=1; break; fi
  done
  rmdir "$LOCK" 2>/dev/null
  kill "$pid" 2>/dev/null
  if [ "$wrote" = 1 ]; then
    mv "$OUT/.tmp-$name/frame-00000.png" "$png"
    mv "$OUT/.tmp-$name/render.json" "$OUT/$name-f$frame.json" 2>/dev/null
    luma=$(python3 -c "import json;m=json.load(open('$OUT/$name-f$frame.json'));print(m['exposure']['exposure']['meanLuma'], m['exposure']['exposure']['p99'], sum(1 for f in m['findings'] if f.get('level')=='error'))" 2>/dev/null)
    echo "wrote $name f$frame · luma $luma"
    rm -rf "$OUT/.tmp-$name"
  else
    echo "STUCK $name f$frame (no frame in 4 min) — see $OUT/.tmp-$name/log.txt"
  fi
done
