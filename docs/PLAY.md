# Playing Enara

Enara is a short first-person game: you wake beside a crashed car in a forest at night, limp away, and at the end of
the trail a light opens one of three paths. Whichever path you take — the man at the roadside idol, the tower, or the
monastery — ends in the same hospital ward. It is one sitting, and you only walk one of the three paths.

The game runs on **raea**, the engine it is written in. raea is free and needs no account. There is no build step and
no download of the game itself beyond this repository: the game is the `.tsx` files in `projects/enara/`.

## What to install

**raea**, from [raea.io](https://raea.io). Nothing else — no Node, no bun, no compilers.

| Your machine | Install raea | Then |
|---|---|---|
| macOS, Apple Silicon | Get the app from [raea.io](https://raea.io); the `raea` command lives inside it. | Double-click **`run/enara.command`** (or `Enara.app` from the release, which needs no raea) |
| Linux x86_64 | `curl -fsSL https://raea.io/install \| sh` | `./run/enara.sh` |
| Windows 10/11 x86_64 | In PowerShell: `irm https://raea.io/install.ps1 \| iex` | Double-click **`run\enara.bat`** |

raea draws on your graphics card: a DirectX 12 or Vulkan driver is required on Windows, a Vulkan loader and driver
on Linux. raea's own README has the details. On Linux without a GPU driver, Mesa's software Vulkan runs the game
slowly rather than not at all.

### On Windows and Linux there is no single-file game

`raea export-game` packs a game into a program of its own, but it has only two targets — `mac-app` and `mac-cli` —
so a **Windows or Linux player has to have raea installed and run the launcher below**. The macOS playtest download
(`Enara.app`, attached to the playtest release) needs no raea at all; on Windows and Linux nothing like it exists
yet.

## Run it

Get the game first — either clone it, or take the source archive attached to the playtest release:

```sh
git clone https://github.com/Thenewchicken55/Enara.Raea.git
cd Enara.Raea
```

Then:

- **macOS:** in Finder, open the `run` folder and double-click `enara.command`. (The first time, macOS may say it is
  from an unidentified developer: right-click the file, choose **Open**, then **Open** again.)
- **Linux:** `./run/enara.sh` from a terminal in the repository.
- **Windows:** open the `run` folder and double-click `enara.bat`.

A 1280×720 window opens on the game. **Click once inside it** so it has the keyboard. Close the window to quit.

The launcher does the rest: it finds raea, works out from raea's own layout where its runtime files and its bundler
live, and starts `compositions/enara.tsx` from the game folder. If your raea lives somewhere the launcher does not
look, point it at the binary: `RAEA_BIN=/path/to/raea ./run/enara.sh` (macOS: `RAEA_BIN=... ./run/enara.command`,
Windows: `set RAEA_BIN=C:\path\to\raea.exe` before running `enara.bat`). That is also how a raea you unpacked
yourself is used — the Linux AppImage from [raea's releases](https://github.com/shinyobjectz/raea/releases), for
example, is installed nowhere, so the launcher finds it only through `RAEA_BIN`.

## Controls

A gamepad is supported alongside the keyboard — plug it in and play; no setup. On the pad, the left stick or D-pad
walks and turns, **A** interacts and advances (and confirms a highlighted choice), **B** steps back (and backs out of
the prayer prompt on Path 1), **X**/**Y** step up and down a choice menu, and **Start** advances. The stick and D-pad
also move a choice menu's highlight.

| Key | Does |
|---|---|
| `W` or `↑` | Walk forward |
| `A` / `D` or `←` / `→` | Turn |
| `E` | Interact, and advance a line of text |
| `Space` | Advance a line of text |
| `Enter` | Advance; and restart the chapter once it has ended |
| `1`–`3`, `1`–`6` | Pick a numbered choice when one is offered (the man at the roadside, the idol) |
| `↑` / `↓` then `Enter` | Move and confirm in a choice menu |

| Pad | Does |
|---|---|
| Left stick / D-pad | Walk and turn; up/down also moves a choice menu's highlight |
| `A` | Interact, advance a line, confirm the highlighted choice; the prayer's key on Path 1 |
| `B` | Step back; back out of the prayer prompt on Path 1 |
| `X` / `Y` | Step a choice menu's highlight up / down |
| `Start` | Advance a line; confirm the highlighted choice |

There is no jump and no run. The limp is the pace: while it lasts, the man is slow, and the game asks you to say the
Jesus Prayer as you walk — press the key that appears and he says the next part of it. Miss it and he stumbles and
the words wait for you. **The forest's prayer is still a keyboard prayer**: it asks for one of `J K L F G H`, and no
pad button says it (Path 1's prayer, which asks for `E`, answers to `A`). Everything else — the walk, the turn, the
choices, the advancing — plays from the pad alone.

## Where the game is saved

One save file, written as you play:

- macOS and Linux: `~/.raea/enara/enara.v2.json`
- Windows: `%USERPROFILE%\.raea\enara\enara.v2.json`

It holds which path you chose and where you stood on it, so quitting and coming back puts you back on the path
rather than at the fork. To start over — a different path, or the forest again — quit the game and delete that file.
The save is written by `compositions/enara.tsx` only; every other composition in the folder is a render and writes
nothing.

## If it will not start

- **"Enara needs raea, and none is installed here"** — raea is not installed where the launcher looks. Install it
  with the command for your OS above, or set `RAEA_BIN` to the `raea` binary.
- **A window opens and the keys do nothing** — click once inside the window; a freshly opened raea window has not
  been given the keyboard.
- **It says raea cannot find its own files (`RAEA_HOME`)** — you have an unpacked raea that does not sit in the
  release layout. Set `RAEA_HOME` to raea's `share/raea` folder and `RAEA_BUNDLE_LIB` to `libraea_bundle.dylib`
  (macOS), `libraea_bundle.so` (Linux) or `raea_bundle.dll` (Windows) in raea's `bin` folder.
- **It fails to draw, or complains about the GPU** — raea needs a DirectX 12 or Vulkan driver. Update your graphics
  driver; on Linux install your distribution's Vulkan package.
- **The window is tiny or the game runs slowly** — this is a 3D scene lit for night on a laptop GPU. Close other
  heavy applications. raea is at `0.1.16` on the Mac that made this game and is still experimental on Windows and
  Linux.
- **You cannot find the way on** — the game is walked, not clicked: walk towards the light, the gap or the figure.
  `Enter` restarts a chapter once it has ended, and deleting the save returns you to the forest.

## Status

This is a **playtest build**, v0.3. The forest, all three paths and the hospital ending are in. The game is known to
run on macOS, where it was built. The Windows and Linux launchers ship **untested** — nobody on this project has
run them on those systems yet — so if one of them refuses to start, that is a bug to report rather than you doing
something wrong.
