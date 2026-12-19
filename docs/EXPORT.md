# Exporting Enara as a standalone Mac app

`raea export-game` packs the game into a macOS program that needs **no raea, no Node and no repository** on the
player's Mac. This is the build behind `Enara-0.3-macos-arm64.zip` on the playtest release.

Everything below was run on Elia's MacBook Air (M1, 8 GB, macOS arm64) on 2026-12-18, from `main` at `7e9c53f`, with
**raea 0.2.0** unpacked side by side rather than installed, and a `raea-game` player built from the engine repo at
tag `v0.2.0`.

## Why the player has to be built

`raea export-game` packages a player binary, `raea-game`, around the game. raea 0.1.16 and 0.2.0 both ship without
it (`raea/bin/` holds `raea`, `raea-page-host`, `raea-perceive`, `libraea_bundle.dylib`), so an installed raea
refuses with `no game player at …/bin/raea-game: this raea ships without raea-game`.

```sh
git clone https://github.com/shinyobjectz/raea.git && cd raea
git checkout v0.2.0

# The player is a separate binary behind the `player` feature. It needs cmake for the bundled opus
# (its build script runs cmake); everything else is the usual Xcode command line tools.
brew install cmake

CARGO_BUILD_JOBS=3 mise x rust@stable -- \
  cargo build --release -p raea-app-game --bin raea-game --features player
```

Use `--release`, not `--profile game`, on an 8 GB machine. The `game` profile (fat LTO, one codegen unit,
73.9 MB) is the size-optimised build the engine's own docs quote at 8m38s — on this Air it spent 95 minutes in the
final LTO step under 8.5–10 GB of swap without producing a binary. `--release` finished in **33m16s** and its
unstripped 378 MB binary is stripped to 224 MB by the export. The player is content-independent, so it is built once
and every later export of this game costs about ten seconds.

## The export

```sh
# the exporter: raea 0.2.0's release tarball, unpacked somewhere of its own
curl -L -o raea-0.2.0-macos-arm64.tar.gz \
  https://github.com/shinyobjectz/raea/releases/download/v0.2.0/raea-0.2.0-macos-arm64.tar.gz
tar -xzf raea-0.2.0-macos-arm64.tar.gz          # raea/bin/raea

cd Enara.Raea/projects/enara
/Users/eliaa/.capy/work/raea-020/raea/bin/raea export-game compositions/enara.tsx \
  -o out/Enara.app \
  --player /path/to/raea/target/release/raea-game \
  --name Enara \
  --keys "w,w+e,e,ArrowUp,1,Space"
```

`--keys` are the key sets the exported app's `--selftest` cycles through, and its verdict fails if no input change
reaches a presented frame. Enara's own controls are `w`/`↑` walk, `s`/`↓` back, `a`/`d`/`←`/`→` turn, `e` interact
and advance, `Space`/`Enter` advance, `1`–`6` choose (a gamepad is mapped too — left stick/D-pad walk and turn, `A`
interact and advance, `B` step back, `X`/`Y` step a choice, `Start` advance — though the self-test itself feeds
keyboard keys only), so the set is built from those rather than a jump-and-run harness's.

### The texture step the exporter cannot do

**`raea export-game` gathers only paths it can see as string literals in the bundle.** This project builds its
texture paths with a template literal — `staticFile(\`tex/${set}/${set}_${name}.jpg\`)` in `components/babel-town.tsx`,
`devil.tsx` and their neighbours — so nothing resolves at export time and `game.json` comes out with
`"assets": []`. An unmodified export draws nothing outside the repository: copied anywhere else it stops with
`raea-game: the 3D didn't open: mesh mesh0: map: …/game/media/tex/floor/floor_diff.jpg: No such file or directory`,
because in place it is quietly reading the worktree's `assets/` two levels up.

Until the component helpers take literal paths (or `export-game` learns to resolve computed `staticFile` calls),
copy the assets in and re-seal the signature:

```sh
G=out/Enara.app/Contents/Resources/game
ditto assets "$G/media"                                     # 81 files, 21 MB
codesign --force --sign - --timestamp=none out/Enara.app     # adding files breaks the old ad hoc seal
codesign -v out/Enara.app && echo "signature valid"
```

That is the whole difference between an app that works where it was built and one that works on a player's Mac.

## Testing it

The player self-tests offscreen — no window, keys scripted, the mixer run with its output silenced and tapped. Run
it the way a player will: no environment, no raea.

```sh
env -i PATH=/usr/bin:/bin HOME=$(mktemp -d) TMPDIR=$(mktemp -d) \
  out/Enara.app/Contents/MacOS/Enara --selftest 10s --json /tmp/selftest.json
```

Measured on 2026-12-18, on a copy of the app outside the repository: `panics 0`, `env.raea_vars_given 0`,
`input.changes_reached 56`, `frames_with_keys 441`, `sound.mixed true, peak −7.4 dBFS, rms −22.3 dBFS`,
`work.ms p50 19.96`, `open_ms 20181` — and **`FAIL presented 442 of 600 frames`**. The frame-pacing bar is 90%;
Enara presents at about 44 fps on this machine. Everything else passes.

Then launch it for real, because the self-test says nothing about a window:

```sh
env -i PATH=/usr/bin:/bin out/Enara.app/Contents/MacOS/Enara     # or: open out/Enara.app
```

## Packaging

```sh
ditto -c -k --sequesterRsrc --keepParent out/Enara.app Enara-0.3-macos-arm64.zip
shasum -a 256 Enara-0.3-macos-arm64.zip
```

## Distribution

The export signs **ad hoc**. It runs on the Mac that made it; on any other Mac Gatekeeper blocks it until the player
right-click → **Open** the app once. A clean download needs a Developer ID certificate and notarization, which this
project does not have.

**macOS only.** 0.2.0's `export-game` has two targets, `mac-app` and `mac-cli`, and both package the same arm64
macOS player (Metal, AVFoundation, CoreAudio, VideoToolbox, V8 linked in). A Windows or Linux player would need
`export-game --target` to cross-compile a player for that OS, plus WASAPI/DX12 or ALSA/Vulkan backends, none of
which exists in 0.2.0. On Windows and Linux the game runs through raea with the launchers in `run/`.
