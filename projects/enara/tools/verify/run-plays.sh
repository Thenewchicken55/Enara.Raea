#!/bin/sh
# One live play per route on the head being verified, one at a time (the crew's rule: two on this Air corrupt every
# number and every frame). Each run starts from no slot at all — a fresh forest — replays the route's key script and
# writes one still per beat.
#
#   sh tools/verify/run-plays.sh idol babel monastery
#
# The key scripts and the snapshot lists come from tools/verify/playfold.mjs and tools/verify/play-shots.mjs; nothing is
# typed by hand here except the run itself.
set -u
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
export ENARA_HUD=1
RAEA=/Applications/raea.app/Contents/Resources/raea/bin/raea
LOGS=../../logs/verify
SLOT=$HOME/.raea/enara/enara.v2.json

for route in "$@"; do
  rm -f "$SLOT"
  if pgrep -f 'bin/raea (render|play) compositions' >/dev/null; then
    echo "$route: another raea is alive; waiting"
    while pgrep -f 'bin/raea (render|play) compositions' >/dev/null; do sleep 5; done
  fi
  uptime | tee "$LOGS/shots/$route/load-start.txt"
  secs=$(python3 -c "import json;print(int(json.load(open('$LOGS/play-$route-beats.json'))['seconds'])+4)")
  echo "$route: play, ${secs}s of game, $(wc -l < "$LOGS/shots/$route/args.txt") stills"
  "$RAEA" play compositions/enara.tsx --size 1280x720 --offscreen \
    --input-script "$LOGS/play-$route-script.json" \
    $(cat "$LOGS/shots/$route/args.txt" | tr '\n' ' ') \
    --seconds "$secs" --json "$LOGS/play-$route-run.json" 2>&1 | tail -4
  echo "$route: $(ls "$LOGS/shots/$route"/*.png 2>/dev/null | wc -l | tr -d ' ') stills; slot: $(cat "$SLOT" 2>/dev/null || echo none)"
done
