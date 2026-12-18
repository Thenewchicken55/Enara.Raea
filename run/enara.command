#!/bin/bash
# Enara — macOS launcher. Double-click this in Finder, or run ./run/enara.command in Terminal.
# It finds raea, works out where raea keeps its own files from the copy it found, and plays the game.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
GAME="$HERE/../projects/enara"
ENTRY="compositions/enara.tsx"

find_raea() {
  local p
  for p in /Applications/raea.app/Contents/Resources/raea/bin/raea \
           "$HOME/Applications/raea.app/Contents/Resources/raea/bin/raea"; do
    [ -x "$p" ] && { printf '%s\n' "$p"; return 0; }
  done
  p=$(command -v raea 2>/dev/null) && [ -x "$p" ] && { printf '%s\n' "$p"; return 0; }
  if [ -n "${RAEA_BIN:-}" ] && [ -x "$RAEA_BIN" ]; then printf '%s\n' "$RAEA_BIN"; return 0; fi
  return 1
}

RAEA=$(find_raea) || {
  echo "Enara needs raea, and none is installed here: get the raea app from https://raea.io (or run 'curl -fsSL https://raea.io/install | sh'), then double-click this again."
  exit 1
}

# A link (the installer links ~/.local/bin/raea into ~/.raea/bin) points at the real binary; the SDK and the bundler
# sit beside that, not beside the link.
while [ -L "$RAEA" ]; do
  link=$(readlink "$RAEA")
  case $link in /*) RAEA=$link ;; *) RAEA=$(dirname "$RAEA")/$link ;; esac
done
PREFIX=$(cd "$(dirname "$RAEA")/.." && pwd) || exit 1
[ -d "$PREFIX/share/raea" ] && export RAEA_HOME="$PREFIX/share/raea"
[ -f "$PREFIX/bin/libraea_bundle.dylib" ] && export RAEA_BUNDLE_LIB="$PREFIX/bin/libraea_bundle.dylib"

cd "$GAME" || { echo "Enara: no game at $GAME — keep this launcher in the run/ folder of the repository."; exit 1; }
exec "$RAEA" play "$ENTRY" --size 1280x720 "$@"
