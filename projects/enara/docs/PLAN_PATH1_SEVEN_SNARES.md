# Plan: Path 1 — The Seven Snares

## Summary

Extend the playable Path 1 composition from the angel's departure through the Devil/old man encounter. The player walks to him, hears about seven snares, and can ask about his craft, ask about the snares, or cross themselves. Crossing themselves exposes the Devil, who vanishes; the slice ends on an aftermath card.

This is a focused playable checkpoint for judging whether Enara feels compelling to play. It is not full chapter routing or a commitment to ship the whole game in Raea.

## Implementation

- Extend `compositions/path1.tsx`, preserving the current approach and angel sequence. Keep this segment independently playable with Raea's existing composition workflow; do not add composition-to-composition routing.
- Add the Devil encounter after the angel: an uncanny figure covered with snares and dialogue about seven targets—head, ears, mouth, chest, hands, back, and feet.
- Use keyboard-driven dialogue choices: ask about his craft, ask about the snares, or cross themselves. Dialogue advances with the existing keyboard conventions; add no separate tutorial overlay or UI system.
- The two questions reveal dialogue and return the player to the choice. Crossing themselves speaks the Jesus Prayer, reveals the Devil, and makes him vanish before an aftermath card.
- Preserve the documented night palette, silhouette style, and performance budget. Do not add voice acting or large new assets for this checkpoint.
- Update the project README with the new segment, controls, launch instructions, and honest verification notes.

## Acceptance and verification

- Play the full composition from its opening. Confirm the angel sequence completes, the player can walk to the Devil, all three choices work, and crossing themselves reliably triggers the reveal, disappearance, and ending card.
- Render and inspect frames for the angel, first sight of the Devil, dialogue, blessing/reveal, and ending. Run Raea's checks and resolve new errors.
- Measure windowed performance at 1280×720 and compare it with the current Path 1 baseline. Record the result and any visual, input, or audio behavior that could not be verified.
- Acceptance: the segment can be finished without getting stuck; the blessing choice reads clearly and feels consequential; frames remain legible in the locked look; measured performance does not regress without a documented reason.

## Assumptions

- The seven snares and blessing choice from the Godot story outline are the intended encounter.
- This checkpoint is a standalone Raea composition, not full chapter routing or a production-ready build.
- Performance, visuals, and playability observations must be recorded honestly; Raea is not assumed to meet 60 fps.

## Initial implementation handoff (2026-12-16; superseded by the GPU playthrough below)

- Implemented the angel-to-Devil walk, two dialogue branches, seven snare lines, the blessing choice, the reveal/disappearance, and the aftermath card in `compositions/path1.tsx`.
- Added the live launch command, controls, standalone-composition limitation, and verification status to the project README.
- The installed Raea 0.1.16 CLI bundled the composition successfully to `/tmp/enara-path1.comp.js`.
- `raea check` and `raea render --frame 0` stopped before checking/drawing the scene because this execution environment exposed no GPU adapter. No frames were rendered or inspected, no live input/audio was played, and windowed performance was not measured.
- `raea show --playable` refuses this full composition: the lightweight exporter does not draw the composition's `Bloom`, `Grade`, or `BufferMesh` 3D kinds, and also requires a playable install/end card. The normal `raea show` invocation waited without adding an item to the app feed; it was stopped.
- The Raea desktop app opened, but its project feed showed only the pre-existing Forest_Limp items. It did not provide a view of the modified Path 1 composition.
- Complete the quality gate in `AGENTS.md` on a GPU-enabled session before treating this slice as done.

## Initial environment handoff (2026-12-16; superseded by the GPU run below)

- The first session found no GPU adapter, so bundle-only verification was all that was possible at that point.
- This was resolved in a later GPU-enabled session; continue from the final verification below rather than treating the render as blocked.

## GPU playthrough observations and corrections (2026-12-17)

### First full render

- Enabled GPU rendering by running Raea's installed CLI with Mac GPU access. `raea play --offscreen --3d --no-vsync`
  produced and saved real 1280×720 PNGs at 5, 16, 34, 55, 58, and 60 seconds. The render can be several minutes
  even with vsync off; the 61-second simulation took 313.4 seconds wall time.
- The forest mood and trail texture read; the light's subtitle is legible. The forest is very dark, so keep checking
  whether approaching figures separate from the tree silhouettes.
- The 34-second frame showed a direct continuity bug: the Light's "folds into the mist and is gone" line appeared
  while its bright shaft was still visible. The playable scene also spoke the old man's line over an empty road.
- Performance for that unoptimized, headless run was 11.5 presented fps (p50 work 50.6 ms, p99 642.9 ms, worst
  frame 9.72 s). This is not a windowed measurement and should not be compared directly to the Forest_Limp windowed
  baseline.

### Fixes in the working tree

- Mounted the existing `components/devil.tsx` figure when the encounter begins; it was previously only used by its
  preview composition.
- Started the angel's 90-frame fade when the departure line begins; it is fully gone while that line remains on
  screen.
- Removed the textured `Line3d` strip over the textured floor to avoid coplanar z-fighting; the floor texture already
  makes a readable trail in the captured frames.
- Reduced the tree count from 140 to 100, disabled tree-trunk shadows and the volumetric torch beam, and raised the
  first crown to improve frame cost and silhouette clarity.
- Marked the instanced crown layer `allowOverlap` because its planned branch joints intentionally meet the trunks;
  after this, Raea's quick scene check reported no clip errors.
- Saved two repeatable inputs: `docs/path1-showcase-input.json` for `raea play --input-script`, and
  `docs/path1-render-input.json` for `raea render --input`. The paced route gives the dialogue and choices time to be
  read, tries the craft question, returns to ask about the snares, advances through all seven, chooses the blessing,
  and reaches the replay prompt.

### Earlier playthrough snapshot and remaining live checks

- The corrected frames were inspected and saved as small JPEGs in `docs/review/path1/`: angel gone, the three-choice
  prompt, craft response, snare dialogue, Jesus Prayer, blessing reveal, aftermath card, and replay prompt. They show
  the expected moments.
- The earlier 92-second scripted offscreen play presented 5341 frames at 56.0 fps with `--offscreen --3d --no-vsync`,
  p50 frame work 16.82 ms, p99 34.09 ms, p99.9 87.67 ms, and 362.55 ms maximum. This was measured before the final
  visual polish below; it is a headless measure, not the live window.

## Final GPU render and review handoff (2026-12-17)

- The final composition duration is 126 seconds. The route gives each dialogue line and choice screen realistic reading
  time, then leaves five seconds for the replay prompt.
- `docs/path1-showcase-input.json` is the sparse `play --input-script` form. `docs/path1-render-input.json` is its
  expanded `raea render --input` counterpart, with each held key repeated in every frame. This distinction matters:
  the renderer does not carry keys forward from sparse events.
- **Final visual pass:** the old man now waits four metres ahead, off-centre to the left so his three vessels and
  feather clusters have a clear silhouette while the choices sit in open space at right. Three visibly tethered
  vessels, the hooded head, and the cloak give the encounter a stronger focal shape. The camera pitches down enough
  to hold the subject in frame; the continuation hint sits in the upper right, separate from the dialogue. The Light
  is a finite cool column with a softer core and no longer clips against the top edge. These changes stay with the
  near-black forest and the flashlight's warm path pool; no new media assets or extra local lights were added.
- The final master-quality video contains 7560 frames at 1280×720 and is at
  `/tmp/path1-final-visual-v7.mp4` on the authoring Mac. Raea's GPU renderer reported 9.7 ms per frame, 0 render
  errors, and 0 render warnings. This is render cost, not a live game's frame-rate measurement. The video probe
  confirms H.264, 60 fps, 48 kHz stereo audio, and a 126.0 second duration.
- Reproduce the final export with:

  ```sh
  raea render compositions/path1.tsx --quality master --input docs/path1-render-input.json -o /tmp/path1-final-visual-v7.mp4
  ```
- Reused existing sounds from `assets/audio/`: looping 20-second wind, footfalls about every half second while moving,
  the Light's five-second arrival cue, and the 2.4-second prayer tone on the blessing choice. The exported MP4 has
  48 kHz stereo audio. `raea media loudness` measured -14.1 LUFS and -1.2 dBTP, within the brief's mix target. Actual
  speaker output in a live game window remains unverified.
- `raea check compositions/path1.tsx --json` reports no frozen-frame, clipping, or safe-area findings. Its only note
  is that caption/background coverage requires a layered render (`--layers`). The standalone final-file check,
  `raea check /tmp/path1-final-visual-v7.mp4 --json`, reports 0 errors, 0 warnings, and 0 notes for loudness,
  clipping, dropouts, frozen frames, flashes, stray black/white frames, and dark-area blotching. The render itself
  reports 0 errors and 0 warnings. The goal wrapper lists 13 warnings and 2 waits (two small speaker-name labels,
  eleven pre-existing unregistered project files, and two cloud scene-reading checks), but did not finish writing its
  separate floor report before its long review was stopped; the direct final-file check passed. Low forest exposure
  is deliberate; the Light frame has no clipped white or crushed black.
- Final review stills extracted from the exported video live in `docs/review/path1/`. `09-replay-reset.jpg` is a
  single-frame GPU render of the replay input; frame 7510 shows the opening forest walk after Enter resets the scene.
  The MP4 and original GPU frames are available in `/tmp` on the authoring Mac.
- The replay branch is also in `docs/path1-showcase-replay-input.json` / `docs/path1-render-replay-input.json`: Enter
  at frame 7300 returns to the opening walk; the rendered frame at 7510 shows the forest moving again.
- **Still outstanding:** the live-window acceptance run. `raea play` produced JSON with `window: null` for Path 1
  (152.1 presented fps, p50 6.01 ms, p99 13.85 ms) and for Forest_Limp (64.9 fps, `window: null`), so these are not
  valid windowed measurements. The Raea desktop exposed its project board, not a playable Path 1 window. Do not use
  those figures to compare against Forest_Limp. Run the documented live command from the user's desktop terminal to
  verify actual keyboard focus, audio through speakers, and presented fps at 1280×720. The GPU render, paced route,
  all dialogue branches, replay reset, stills, and exported audio are verified.

### Live-window handoff

The exact attempted launch was:

```sh
cd /Users/eliaa/Code/Enara.Raea/projects/enara
/Applications/raea.app/Contents/Resources/raea/bin/raea play compositions/path1.tsx --size 1280x720
```

The packaged CLI accepted this and stayed running in an interactive terminal, but emitted macOS input-service
connection errors. The computer-control connection could enumerate Raea as running but attaching to its window
returned `cgWindowNotFound`; there was no game surface to inspect or send keys to. The process was stopped after
confirming the missing window, so it was not left running in the background. Next, run the command directly from a
visible desktop terminal and confirm: the opening appears; `W`/arrow movement, `E`/Space dialogue advance, choices
`1`–`3`, prayer timing, and `Enter` replay all work; wind, footsteps, Light, and prayer audio reach the speakers; and
the live presented fps at 1280×720. Record fps and any interaction or mix issues here before closing this checkpoint.


## Continuation note (2026-12-17)

The seven-snares encounter is now one section of the longer Path 1 composition. The route continues into Baal’s roadside idol, response choices, and a distinct Covenant ending; see [`GAME_COMPLETION_PLAN.md`](GAME_COMPLETION_PLAN.md) and the Baal review stills in [`review/path1/baal/`](review/path1/baal/). The companion and rescue route remains unfinished.
