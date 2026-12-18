#!/usr/bin/env bash
# Renders the beat stills for one verification route: one raea render pass, one 1280x720 still per beat, renamed to
# <beat>-f<frame>.png. Frames come from the route's trace, so the HUD in each still must read the stage, line and z
# the trace predicts; tools/verify/check-stills.mjs then holds the two against each other.
#
#   tools/verify/render-stills.sh church-refuse [outdir]
set -euo pipefail
cd "$(dirname "$0")/../.."
ROUTE="${1:?route name}"
OUT="${2:-out/verify-stills/$ROUTE}"
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
RAEA=/Applications/raea.app/Contents/Resources/raea/bin/raea
rm -rf "$OUT" && mkdir -p "$OUT"
FRAMES=$(ROUTE="$ROUTE" OUT="$OUT" node -e '
const t = require("./docs/verify/" + process.env.ROUTE + "-trace.json");
const fs = require("fs");
const dir = process.env.OUT;
const files = fs.readdirSync(dir).filter((f) => /^frame-\d+\.png$/.test(f)).sort();
if (files.length !== t.stills.length) throw new Error(files.length + " stills rendered, " + t.stills.length + " planned");
t.stills.forEach((s, i) => fs.renameSync(dir + "/" + files[i], dir + "/" + s.beat + "-f" + s.frame + ".png"));
console.log("renamed", files.length, "stills");
'
