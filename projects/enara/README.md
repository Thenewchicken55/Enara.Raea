# Enara — Forest_Limp (raea)

> **Playing the game?** This file is the build's own notes on the opening slice. The game is
> `compositions/enara.tsx` — the forest, the junction, and whichever of the three paths you choose through to the
> hospital ward — and the way to play it is the launcher for your system. See [../../docs/PLAY.md](../../docs/PLAY.md).
> Path 1 now launches from the junction inside that entry; it is no longer only a standalone composition.

The opening of **Enara**, built in raea 0.1.16. You wake beside a crashed car in a forest at night, walk away
limping, and every few steps a key appears: press it and the man says the next part of the Jesus Prayer. Miss it and
he stumbles, loses a second, and the words wait. Say it eight times and the limp lets go, the prompts stop, and the
walk turns quiet and easy — the temptation the rest of the game is about. The trail ends at a light through the
trees and a card: *Forest_Limp*.

This is not a demo reel of the engine: it is one scene of the game, with its own pacing, its own sound, and its own
idea. It is the first slice; Path 1 is being developed as a separate playable composition.

## Path 1 — The Forest Road

`compositions/path1.tsx` continues after the angel through the old man’s seven snares and into a roadside Baal encounter. Baal can be questioned, refused, prayed against, left behind, or worshipped. Worship records a visible sigil and reaches a distinct Covenant ending; the other choices lead through the companion, Woman of Light, optional attic vision, church, icon prayer, abbot, and a call for help. Path 1 now has both its Covenant and help endings. It remains a standalone composition; choosing it in `Forest_Limp` does not yet launch it automatically.

Run it live from this project folder:

```sh
/Applications/raea.app/Contents/Resources/raea/bin/raea play compositions/path1.tsx --size 1280x720
```

Controls in this segment: `W`/`↑` to walk, mouse or `A`/`D` to look, `E`/`Space` to advance or interact, `1`–`3` for the old man, and `1`–`6` for Baal. At the attic content note, `1` continues and `2` skips the vision. `Enter` restarts after either ending. The completion roadmap and acceptance notes are in [`docs/GAME_COMPLETION_PLAN.md`](docs/GAME_COMPLETION_PLAN.md); the seven-snares checkpoint remains in [`docs/PLAN_PATH1_SEVEN_SNARES.md`](docs/PLAN_PATH1_SEVEN_SNARES.md).

Baal review stills and repeatable input recordings are in [`docs/review/path1/baal/`](docs/review/path1/baal/) and `docs/path1-*-baal*-input.json`. The choice, question answer, prayer, refusal walk-away, covenant sigil, and ending were rendered at 1280×720 and visually inspected. The Baal frames retain the intentionally dim forest grade; Raea flags several assembled statue parts as overlaps/air and flags low exposure. These are documented findings for the primitive statue and low-key forest look, not proof of live-window performance.

The recorded branch renders verify the refusal walk-away and the distinct covenant sigil/ending. Companion/attic branch stills in [`docs/review/path1/companion/`](docs/review/path1/companion/) verify the Woman intervention, content note, non-graphic attic, break-free prompt, and forest return; the skip path is also recorded. The 10-second `raea play` check stepped 548 frames and reported 53.3 presented fps (p50 work 16.49 ms; p99 25.27 ms; five frames missed the 60 Hz display), but `window: null` means it is not a valid windowed measurement. Keyboard focus, speaker output, and true windowed performance remain unverified; the earlier seven-snares notes document the same limitation.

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
  --input keys-win.json -o forest-limp.mp4

# a 20-second capture of the opening (the composition cut short for captures: a minute, not ten)
/Applications/raea.app/Contents/Resources/raea/bin/raea render compositions/forest-limp.tsx \
  --composition forest-limp-opening --input keys-win.json -o out/opening.mp4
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


## The look (locked)

Written down so every later slice inherits it, not rediscovered.

**The image.** A night with no moon in frame. The world is nearly black; the flashlight is the only light that
explains anything, and it lays a warm oval of dirt ahead of the player. What the moon reaches wears a cold blue rim;
what it does not is silhouette. Fog eats the trail at about 30 m, so the far light is a pinprick before it is a
place. Contrast is the whole design: warm pool, cold rim, black between them.

| Role | Value |
|---|---|
| sky / background | `#05080d` |
| fog | `#010306`, linear near 6 m, far 30 m (a hex is read as linear light here: this lands as a near-black blue) |
| moon (key, from the front-left, raking) | `#8ea4d4`, 8 200 lux, no shadow maps |
| rim fill (from behind-right, cheap) | `#44608f`, 700 lux |
| ambient | `#5f7399`, 96 cd/m² |
| flashlight (hero, the only shadowless spot) | `#f6e8c9`, 7 500 000 lm, 0.38 rad half-angle, range 26 m, sways with the limp |
| ground | `#12140c`, roughness 1, reflectance 0 (a grazing flat plane with any reflectance goes white) |
| trail | `#241d12`, roughness 0.86, reflectance 0.1 — just enough sheen to hold the beam |
| pine trunks / canopy | `#171310` / `#0d1611`, reflectance 0 |
| scrub, stones | `#0c130d`, `#2a251c` |
| type | EB Garamond (the prayer, the card), Inter (prompt key, hints) — both from `assets/fonts`, never a system font |

**Silhouette language.** Pines only: a trunk and three stacked cones, heights 6.5–16 m, leaning a few degrees, placed
3.5–26 m off the centre line. Two *grown* trees (`grow.tree`, branches and leaves) stand within 6 m of the trail as
hero silhouettes near the camera. Everything the player can read up close is a hero; everything else is a repeating
cheap shape. Fog and the beam do the rest.

**What the frame can afford** (measured on this M1 Air, windowed `raea play --size 1280x720 --json`, 10 s runs):

| | fps |
|---|---|
| the engine's floor: camera + one cube | 52.5 |
| this scene as it stands (96 cone pines, 2 grown heroes, fog, bloom, rim light) | **41.7** |
| the same with grown trees at 20% of the forest instead of 2 | 22.5 |
| distance fog off | +5 |
| bloom off | +4 |
| SSAO (`AmbientOcclusion quality="low"`) | 5.9 (unusable here) |
| SMAA alone | 10.1 (unusable here) |
| volumetric fog (froxel or quarter-res march) | 21–24 |

So: **the ceiling on this machine is ~52 fps at 1280×720**, not 60, and the budget is spent on the grown tree meshes
first and fog/bloom second. Do not add AO or SMAA; do not add volumetrics until a cheaper path exists. If an effect
is wanted, it has to replace one of these, not stack on it.

**Materials that matter.** Four CC0 Poly Haven sets are in `assets/tex/` (7.1 MB, 1 K JPGs) and are on the geometry
the slice already draws:

| surface | set | tiling (`Affine2`) | `base_color` multiplier |
|---|---|---|---|
| ground slab | `floor` (forest_leaves_04) | 38 × 70 (≈2.5 m litter) | `#464238` |
| the trail | `floor` | 3 × 40 along the path | `#554a3a` |
| every trunk, both grown heroes | `bark` (pine_bark) | 2 × 3 | `#7d7368` |
| stones, boulders | `rock`, `stone` | 2 × 2 | `#7a7466`, `#6a6458` |

**The rule that makes it work: the map supplies detail, the palette supplies value.** Every `base_color` here is a
near-white multiplier (the map is multiplied by it); a near-black tint turns a scanned albedo back to black, and a
bright one turns the night into daylight. The gate is the render's own exposure line at frame 2100, and the maps pass
it: **mean luma 0.04 before / 0.05 after, p99 0.28 / 0.29, crush 2.6% / 2.4%.** Retune the multipliers, not the lights.

**Quality tiers.** `low`, `medium` (the default) and `high`, over tree count, near-trail trunks, dust motes, bloom and
fog far:

```sh
raea play compositions/forest-limp-low.tsx  --size 1280x720    # low
raea play compositions/forest-limp.tsx      --size 1280x720    # medium
raea play compositions/forest-limp-high.tsx --size 1280x720    # high
```

| tier | trees / near | motes | bloom | fog far |
|---|---|---|---|---|
| low | 56 / 8 | 20 | 0.24 | 20 m |
| medium | 96 / 16 | 44 | 0.42 | 26 m |
| high | 132 / 24 | 72 | 0.5 | 32 m |

Windowed, one run at a time, quiet machine, 8 s each unless said otherwise (raw JSON in `~/.capy/work/fps-clean/`):

| run | size | vsync | presented fps | p50 work | p99 work |
|---|---|---|---|---|---|
| medium | 1280×720 | on | 51.6 | 16.55 ms | 31.2 ms |
| low | 1280×720 | on | 53.2 | 16.55 ms | 42.0 ms |
| high | 1280×720 | on | 54.1 | 16.55 ms | 32.2 ms |
| medium | 1920×1080 | on | 50.8 | 16.57 ms | 30.4 ms |
| low | 1920×1080 | on | 47.8 | 16.65 ms | 40.3 ms |
| medium | 1280×720 | **off** | 52.3 | 15.58 ms | 48.1 ms |
| low | 1280×720 | **off** | 56.4 | 15.54 ms | 35.6 ms |
| high | 1280×720 | **off** | 53.0 | 16.21 ms | 36.6 ms |
| medium | 1920×1080 | **off** | 53.1 | 16.14 ms | 49.4 ms |
| high, **60 s** | 1280×720 | **off** | **62.2** | 15.74 ms | 25.3 ms |

**The uncapped run is the one that matters.** With vsync off the frame still costs 15.5-16.2 ms of real work, so the
display was never the limit: the engine costs about 16 ms a frame at 720p on this Air, and **~60 fps is the ceiling,
not a lock.** Headroom for more art at 720p is about 1 ms. The 60 s high-tier run is the standard comparison length
(3737 frames, no warm-up decay, p99 25.3, one 53 ms hitch); the 8 s numbers lose too much to the boot second to rank
tiers against each other. The p99 of every short run is the boot burst — frame 0 costs 360-600 ms (shader compile,
texture upload and mip generation, the scene's one-time build), frame 1 is 112-182 ms, and it is over by ~0.7 s.

**Tier policy (the point of the tiers):**

- **medium is the baseline: it must hold 60 fps at 1280×720.** Every comparison and every playthrough is judged there.
- **high may spend down to about 50 fps at 720p** for a richer look — that is what the tier is for.
- **low exists for 1080p and weaker machines.**

**Where art can come from, given 1 ms:** not polygons. Textures, lighting, grade, atmosphere and composition. The
cones have to stop reading as cones by being *dressed, lit and framed* — a better-shaped low-poly tree with a good
normal map beats more triangles.

## QA before any change lands

`AGENTS.md` has the gate: render the frames you touched and look at them, measure `presented_fps` in a windowed play,
re-run the scripted loop (8 prayers → healed; misses → stumble, no death), stay inside the locked look, and put the
numbers in the commit. Quality only improves here; a change that can't show an improvement doesn't land.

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
- **No on-screen control hint.** The controls live here and in the feed item, not over the picture: the design says
  no tutorial text over the diegesis, and raea's floor check also objects to text in the app's top UI zone.
- **Sound.** The wind bed sits low (0.2, 0.1 after healing) so the events carry: a boot on wet needles per footfall, the stumble, one struck tone per prayer, a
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

Church, icon prayer, help-call, and ending review stills are in [`docs/review/path1/church/`](docs/review/path1/church/). Repeatable 330-second inputs for both attic choices are in `docs/path1-*-companion*-input.json`; each route reaches the same rescue ending. A live window, keyboard focus, speaker output, and windowed performance still need desktop verification. See [`docs/GAME_COMPLETION_PLAN.md`](docs/GAME_COMPLETION_PLAN.md) for the current milestone and pending checks.

Path 2 has begun as a separate playable Raea composition: [`compositions/path2.tsx`](compositions/path2.tsx). The current valley slice has the town approach and beggar choice; its input recording and reviewed frame are in [`docs/path2-valley-input.json`](docs/path2-valley-input.json) and [`docs/review/path2/valley/`](docs/review/path2/valley/). The tower climb, thief encounter, summit, and glide are still in progress.
