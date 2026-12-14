# Enara — Forest_Limp (raea)

The opening of **Enara**, built in raea 0.1.16. You wake beside a crashed car in a forest at night, walk away
limping, and every few steps a key appears: press it and the man says the next part of the Jesus Prayer. Miss it and
he stumbles, loses a second, and the words wait. Say it eight times and the limp lets go, the prompts stop, and the
walk turns quiet and easy — the temptation the rest of the game is about. The trail ends at a light through the
trees and a card: *Forest_Limp*.

This is not a demo reel of the engine: it is one scene of the game, with its own pacing, its own sound, and its own
idea. It is also the first slice, so it stops where the next chapter (the three paths) begins.

## Play it

You need the raea app (`/Applications/raea.app`, 0.1.16) on this Mac. The `raea` command that comes inside it is at

```
/Applications/raea.app/Contents/Resources/raea/bin/raea
```

### From the terminal (a window on your Mac)

```sh
cd /Users/eliaa/Code/Enara.Raea/projects/enara
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
/Applications/raea.app/Contents/Resources/raea/bin/raea play compositions/forest-limp.tsx --size 1280x720
```

A window opens at 1280×720 and the game runs at 60 frames a second. **Click the window once** so it has the keyboard.
Close the window to stop.

If `raea` is on your `PATH` (the installer puts it there), the whole thing is:

```sh
cd /Users/eliaa/Code/Enara.Raea/projects/enara && raea play compositions/forest-limp.tsx --size 1280x720
```

### In the raea app

The app plays a composition live when it is posted to the project's feed. It was already posted once, so it is in
the app's feed as **Enara — Forest_Limp**: click it, then press play on the stage.

To post it again (after a change):

```sh
cd /Users/eliaa/Code/Enara.Raea/projects/enara
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
/Applications/raea.app/Contents/Resources/raea/bin/raea show compositions/forest-limp.tsx \
  --title "Enara — Forest_Limp" --project Enara/enara --open
```

The app must be open. For the app to see this folder at all, its workspace root has to point at where it lives:

```sh
git config --global raea.root /Users/eliaa/Code     # already set by the build
```

That is raea's own setting for where workspaces live (`~/Documents/raea` if unset); with it, the app lists
`/Users/eliaa/Code/Enara.Raea` as the workspace **Enara**, and its one project **enara**. Undo with
`git config --global --unset raea.root`.

### Render it instead

```sh
# a still, or a few
/Applications/raea.app/Contents/Resources/raea/bin/raea render compositions/forest-limp.tsx --at 300,2600 -o stills/

# a played run as video (the same frames a person plays)
/Applications/raea.app/Contents/Resources/raea/bin/raea render compositions/forest-limp.tsx \
  --input /Users/eliaa/.capy/work/keys-win.json -o forest-limp.mp4
```

## Controls

| Key | Does |
| --- | --- |
| `W` / `↑` | limp forward |
| `S` / `↓` | step back |
| `A` `D` / `←` `→` | turn |
| mouse | look — moving the pointer away from the middle of the window turns the view that way |
| the key shown in the box | say the next part of the prayer (you have about 2.5 s) |
| `Enter` | walk again, once the slice has ended |

## What is in the slice

- **The walk.** First person at eye height, a limp with a real gait: the body drops on the bad leg, sways, and the
  flashlight in the hand follows it. The trail is a curve; the trees stop you from leaving it.
- **The prayer.** A prompt lands on a footfall, never between steps. It shows one key (from `J K L F G H`, in a
  fixed but varied order) and the phrase you are about to say, in italic. Press it in time and the whole prayer
  gathers on screen, a soft struck tone under it. Miss it and he stumbles: the camera drops, the walk slows, the
  same phrase comes back later. Nothing is lost but time.
- **The healing.** At eight prayers the limp fades out over a second and a half, the prompts stop, the walk gets
  twice as fast, the wind drops, and a cold light shows between the trees at the end of the trail. That quiet is
  the point; it is the comfort the character will later trade everything for.
- **Fades and save.** The slice fades up from black and fades out at the clearing. Healing and reaching the clearing
  are written to `localStorage` (`enara.forest-limp.v1`), so reopening it resumes after the healing rather than
  replaying the QTE loop; `Enter` at the end card starts a fresh walk.
- **Sound.** Wind under everything, a boot on wet needles per footfall, the stumble, one struck tone per prayer, a
  low held fifth when the light arrives. All generated, all placeholder, all committed under `assets/audio/`
  (`tools/make-enara-audio.py` makes them again).

## Files

| Path | What |
| --- | --- |
| `compositions/forest-limp.tsx` | the game: state, the pure step, the camera pose, the QTE, subtitles, sound, the end card |
| `components/forest.tsx` | ground, trail, 150 pines and broadleaves, scrub, stones, the wreck, the moon, the flashlight |
| `components/trail.ts` | the path's centre line and width, shared by the walk and the geometry |
| `assets/audio/*.wav` | wind (20 s loop), boot, stumble, prayer tone, the light |
| `assets/fonts/*.woff2` | EB Garamond (the prayer, the card) and Inter (prompts, hint), from raea's own bundle |
| `tools/make-enara-audio.py` | regenerates the audio with the standard library only |

## How it is built (for the next slice)

The whole game is a **pure step function**: `step(state, input, frame) → state`, folded by `useGameState` from frame
0. Nothing is stored between frames except what that fold computes, so a render and a live play of the same keys
are the same frames — which is also how the game is checked: a scripted input file plays a whole run and the stills
show it.

- Timings are in frames at 60 fps. The prayer is 8 prompts; a prompt lives 150 frames (132 after the fourth).
- Movement is world units in `(x, z)` with a yaw; the corridor is `|x − pathX(z)| ≤ 2.4` m so the trees are the
  level design.
- `sounds` in the state is the frame-indexed list of sounds already played, so drawing a frame needs no second fold.
- The only state kept outside the fold is the save file, read once when the module loads.

Reuse for `Forest_Paths`: `components/trail.ts` (one curve, everything placed against it), the prompt/`note` sound
pattern, and the `Fade`/card at the end — the three-path junction is the same walk with three lights instead of one.

## Limits and what is not done

- Lighting is a first pass: the forest is intentionally near-black and the flashlight carries the picture. It reads
  well on a good screen in a dark room; a brighter fill and a proper moon are the next look pass.
- No art: trees are instanced cones and one grown mesh, the car is boxes, the ground is a slab.
- No voice acting, no music (the design says the score should not survive the crash; the wind does that job here).
- Save state is one slot and lives in the page's `localStorage`; there is no save UI.
- The three paths, the idol, the old man, the monastery and the ending are out of scope for this slice.
