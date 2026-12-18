#!/bin/sh
# Kill the live player mid-scene and relaunch it: the only proof of a resume is a fresh process that prints what it read
# off disk (docs/running-and-rendering-enara.md §5).
#
#   sh tools/verify/relaunch.sh p1          # waits until the slot says scene "p1", kills the player, relaunches it
#   sh tools/verify/relaunch.sh forest      # a walk in progress: the slot's scene is null, the choice is set
#   sh tools/verify/relaunch.sh p2 | p3 | ending
#
# It prints, for the record: the slot at the kill, the relaunch's own PNG (whose HUD carries the boot line), and the slot
# the relaunch wrote. The play and the relaunch are the game's own compositions/enara.tsx; the key scripts are
# playfold.mjs's.
set -u
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
export ENARA_HUD=1
RAEA=/Applications/raea.app/Contents/Resources/raea/bin/raea
SCENE=${1:-p1}
OUT=${2:-logs/verify/relaunch}
SLOT=$HOME/.raea/enara/enara.v2.json
mkdir -p "$OUT"

case "$SCENE" in
  forest) MATCH='d.get("scene") is None and (d.get("z") or 0) < -40' ; SCRIPT=../../logs/verify/play-idol-script.json ; CAP=240 ;;
  p1) MATCH='(d.get("p1") or {}).get("phase",0) >= 6' ; SCRIPT=../../logs/verify/play-idol-script.json ; CAP=420 ;;
  p1n) MATCH='(d.get("p1") or {}).get("phase",0) == 10' ; SCRIPT=../../logs/verify/play-idol-script.json ; CAP=600 ;;
  p2) MATCH='d.get("scene") == "p2" and (d.get("y") or 0) > 20' ; SCRIPT=../../logs/verify/play-babel-script.json ; CAP=300 ;;
  p3) MATCH='d.get("scene") == "p3" and ((d.get("p3") or {}).get("verse") or 0) >= 1' ; SCRIPT=../../logs/verify/play-monastery-script.json ; CAP=300 ;;
  ending) MATCH='d.get("scene") == "ending"' ; SCRIPT=../../logs/verify/play-babel-script.json ; CAP=240 ;;
esac

rm -f "$SLOT"
"$RAEA" play compositions/enara.tsx --size 1280x720 --offscreen --input-script "$SCRIPT" --seconds 900 >"$OUT/$SCENE-play.log" 2>&1 &
PID=$!
echo "$SCENE: player $PID; waiting for $MATCH (cap ${CAP}s)"
python3 - "$SLOT" "$PID" "$CAP" "$MATCH" <<'EOF'
import json, os, sys, time, signal
slot, pid, cap, match = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
end = time.time() + cap
hit = None
while time.time() < end:
    try:
        d = json.load(open(slot))
        if eval(match):
            hit = d
            break
    except Exception:
        pass
    time.sleep(1)
if hit is None:
    print("no match inside the cap; killing anyway")
else:
    print("matched:", json.dumps(hit)[:300])
os.kill(pid, signal.SIGKILL)
EOF
echo "$SCENE: slot at the kill"
cat "$SLOT"; echo

rm -f "$OUT/$SCENE-relaunch.png"
"$RAEA" play compositions/enara.tsx --size 1280x720 --offscreen --snapshot 4 "$OUT/$SCENE-relaunch.png" --seconds 7 --json "$OUT/$SCENE-relaunch.json" >"$OUT/$SCENE-relaunch.log" 2>&1
echo "$SCENE: relaunch wrote $(wc -c < "$OUT/$SCENE-relaunch.png" 2>/dev/null | tr -d ' ') bytes"
echo "$SCENE: slot after the relaunch"
cat "$SLOT" 2>/dev/null; echo
