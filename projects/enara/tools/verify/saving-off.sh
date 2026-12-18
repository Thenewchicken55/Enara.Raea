#!/bin/sh
# Every composition except the playable entry must say saving is off, and must leave the player's slot byte for byte
# unchanged. One short offscreen play each, with the boot line on the HUD, and the slot's sha256 taken before and after.
#
#   sh tools/verify/saving-off.sh [outdir]
#
# The slot is seeded with a known block first, so "unchanged" has something to compare against and a composition that
# read it would print it. Judge each run by its PNG, never by the exit code (the player is killed at --seconds).
set -u
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
export ENARA_HUD=1
RAEA=/Applications/raea.app/Contents/Resources/raea/bin/raea
OUT=${1:-logs/verify/saving-off}
SLOT=$HOME/.raea/enara/enara.v2.json
mkdir -p "$OUT"

printf '%s' '{"v":2,"choice":"idol","flags":{},"prayer":8,"healed":true,"said":[],"trips":0,"p2":null,"p3":null,"x":0.4,"y":null,"z":-40,"yaw":3.1,"savedAt":1}' > "$SLOT"
BEFORE=$(shasum -a 256 "$SLOT" | cut -d" " -f1)
echo "slot before $BEFORE"

for c in start forest-limp path1 path2 path3 ending verify-save-probe zz-min verify-forest-debug; do
  f="$OUT/$c.png"
  rm -f "$f"
  "$RAEA" play "compositions/$c.tsx" --size 1280x720 --offscreen --snapshot 5 "$f" --seconds 8 --json "$OUT/$c.json" >/dev/null 2>&1
  sha=$(shasum -a 256 "$SLOT" | cut -d" " -f1)
  same=changed
  [ "$sha" = "$BEFORE" ] && same=unchanged
  size=$(wc -c < "$f" 2>/dev/null | tr -d ' ')
  echo "$c slot $same ${sha%${sha#????????}} size ${size:-none}"
  [ "$same" = changed ] && BEFORE=$sha
done
echo "slot after  $(shasum -a 256 "$SLOT" | cut -d" " -f1)"
