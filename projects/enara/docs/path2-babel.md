# Path 2 — the Tower of Babel

The town, the haul road, the helix, the summit and the wind. Written from `Enara.Godot/scenes/path2/path2_babel.gd`
(read-only) through the build-ready content spec `handoffs/paths23-content.md` §1 and §3: scene order, every line
verbatim, every flag, the QTE stance and the hand-off to the Ending.

Run it:

```sh
export RAEA_HOME=/Applications/raea.app/Contents/Resources/raea/share/raea
export RAEA_BUNDLE_LIB=/Applications/raea.app/Contents/Resources/raea/bin/libraea_bundle.dylib
cd /Users/eliaa/Code/Enara.Raea/projects/enara
raea play compositions/path2.tsx --size 1280x720
```

`path2` is the chapter. `path2-build` is the same chapter with the build's readout (phase, `z`, `y`, the three
decisions, the beat) drawn bottom-left — that is the composition a still is judged on, and the second line of that
readout is the save it booted from.

| File | What |
| --- | --- |
| `compositions/path2.tsx` | registers `path2` and `path2-build` at 1280x720, 60 fps, 300 s |
| `components/path2-babel-game.tsx` | the `Game`, the pure `step`, `LINES`, the beats, the camera, the picture |
| `components/babel-town.tsx` | the town, the road, the huts and their windows, the tower, the helix, the platform and its one gap, the embers, the king — and `groundAt`/`walkable`, which are the world's shape |
| `components/dialogue.tsx` | the one text surface: speaker row, body, numbered decisions (§0.6.2) |
| `components/people.tsx` | the silhouette cast: a cylinder and a sphere, per `npc.gd` |
| `lib/enara-save.ts` | the one save, `enara.v2`, migrating the forest's `enara.forest-limp.v1` |
| `assets/audio/{rumble,crowd,whip,crash}.wav` | all CC0, from the Godot repo — see "Sound" below |

## The beats

One composition, six phases, exactly as §1.1 lays them out: `town` → `climb` → `summit` → `punishment` → `glide` →
`landing`. The three decisions are the beggar (z −14), the thief at the ramp's foot (z −70) and the king (the summit);
each sets exactly its own Godot flag (`gave_alms_babel`, `ignored_beggar_babel`, … `prayed_at_babel_king`), plus
`asked_beggar_babel` for the beggar's second option, which the ending would otherwise have nothing to remember.
`babel_climbed` and `babel_descended` record the two traversals.

**No timed input.** §1.4 is explicit: Godot built no QTE and no interactable in this path, and the design's own spine
calls the prayer here "a decision". So the slice's precedent holds by construction — there is nothing to miss, nothing
can kill him, and the prayer prompt never appears because the man is healed and has stopped saying it. The one place
Path 2 could break that rule is a fall, so the geometry removes the question: the helix clamps to its own width at every
height (a rail he cannot pass) and the platform's parapet has a single gap that only opens with `p2Punish2`. The only
descent in the game is the scripted glide.

## Where this build departs from the Godot scene, and why

| | Godot / spec | Here | Why |
| --- | --- | --- | --- |
| the helix | 11 segments of 32°, +10 m, radius 32 (400 m of walk) | 24 slabs, 2 turns, radius 26 → 6.5, 112 m rise (≈ 214 m of walk) | §0.6.3's pacing: the same 32 m order of magnitude, a climb of about a minute instead of two, and the joints meet because the surface is one function |
| the ramp's collision | per-slab boxes, endpoint-exact | one height function, `groundAt(x, z, y)` | §0.6.3: a box-per-slab leaves seams at the joints |
| the glide | `vy` settles at −2.4 m/s | `vy` from −2.4 to about −9 m/s, drift 0.8 → 6.4 m/s | Godot's constant −2.4 is 47 s of hover from 112 m; this is ~16 s with the town passing under him |
| the king | a body on the platform | a silhouette above the far edge, gold-lit from below, no face | §0.5 C1: not seen, only heard |
| the languages | `EN — …` inside the line | the tag in the small-caps slot above the line | §1.2: the same string can be voiced |
| the crowd | three slave patrols and nothing | recommendation 1 of §1.5: heard, under the king, with the town's windows as its only image | there is no crowd geometry or crowd audio in either source |
| the fog at the top | far 55 m | far 55 → 220 m with height | §1.5's "the town's warm windows below as the only image of the crowd" is invisible in 55 m of fog; the fog closes again as he falls |
| the sky at the punishment | `(0.35, 0.35, 0.45)` → `(0.012, 0.015, 0.03)` in 2.5 s | the same, as the frame's own light | §1.6 4a |

Not ported, per §4.5: `checkpoint("ending")` mid-path (§0.3), the 7 m/s hop before the glide, and `refused_babel`
(which cannot happen — the ramp has no exit).

## Sound

All CC0, copied out of `Enara.Godot/assets/audio` (provenance in its `SOURCES.md`) and converted to 22.05 kHz mono WAV
with `afconvert`: `rumble` (gmason, the town's work and the king's voice bed), `crash` (Kenney, the punishment),
`whip` (Kenney, the theft, played at 1.3× as Godot did). `crowd.wav` is the first 12 s of OwlishMedia's "Creepy
Incoherent Chanting" (CC0) — the only many-voiced take either repo has — mixed low: the crowd the summit hears and
never sees. Every line is read, not heard: there is no voice in either repo, and the `LINES` keys are the voice ids a
recording would drop in as.

## What is not proven

- No timed window has measured this chapter's cost: the stills and the scripted walk show the image and the order of
  the beats, not the frame time.
- The languages are transliterations and the spec calls them draft-grade until native review.
- The mix has not been heard on speakers; the levels are the spec's dB figures converted to linear and guessed.
- Nothing here has been played by hand: the walk, the climb and the glide are checked by a scripted run's frames.
