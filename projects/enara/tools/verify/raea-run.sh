#!/usr/bin/env bash
# Runs one raea process under the crew's one-at-a-time rule (CREW.md): pgrep is the truth, the lock dir is the queue.
# Waits until no `raea render`/`raea play` is alive, removes a stale lock (a lock with no process behind it), takes the
# lock, runs the command, and releases it the moment the command's output is written (or the command exits).
#
#   tools/verify/raea-run.sh -- /path/to/raea play compositions/enara.tsx --seconds 150 --offscreen
set -uo pipefail
LOCK="$HOME/.capy/work/render.lock"
# the executable's name, not its path: a pattern on the command line matches this script's own shell and the gate
# would wait on itself forever (CREW.md, 2026-12-18)
busy() { pgrep -x raea >/dev/null 2>&1; }

waited=0
while :; do
  if busy; then
    sleep 10
    waited=$((waited + 10))
    if [ "$waited" -ge 1800 ]; then echo "raea-run: still busy after 30 min" >&2; exit 3; fi
    continue
  fi
  if [ -d "$LOCK" ]; then
    rmdir "$LOCK" 2>/dev/null && echo "raea-run: removed a stale lock (no raea process behind it)"
    continue
  fi
  mkdir "$LOCK" 2>/dev/null && break
  sleep 2
done

cleanup() { rmdir "$LOCK" 2>/dev/null; }
trap cleanup EXIT INT TERM

[ "${1:-}" = "--" ] && shift
"$@"
exit $?
