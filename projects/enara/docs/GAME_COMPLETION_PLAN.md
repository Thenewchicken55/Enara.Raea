# Enara Raea — Game Completion Plan

Last updated: 2026-12-17

## Goal

Build a complete, playable Enara in Raea, keeping the night forest, first-person walk, prayer, and spiritual choices at
the centre. This is larger than the polished Path 1 checkpoint. The shipped goal is a continuous opening, a fork with
three complete routes, distinct endings, and a final help/credits sequence, with each route rendered, visually
reviewed, and documented before it is called complete.

The detailed Godot game in `/Users/eliaa/Code/Enara.Godot` is the current story reference. The original design in
`/Users/eliaa/Code/Enara/README.md` and `docs/IDEATION.md` remain the story authority if implementations disagree.
Keep the Raea version self-contained; do not add a dependency on the Godot or Unity project at runtime.

## Milestones

### 0. Forest prayer checkpoint — done

- First-person forest walk, prayer prompts, misses/stumbles, healing, and the transition to the fork exist in
  `compositions/forest-limp.tsx`.
- Keep this working while extending the story; its scripted pass/fail behavior is a regression check.

### 1. Path 1 — complete route (active)

- [x] Angel and warning.
- [x] Devil/old man, seven snares, blessing, disappearance.
- [x] Continue the same walk to Baal's gold idol; its head tracks the player.
- [x] Give Baal questions, refusal, prayer, leaving, and explicit worship choices.
- [x] Worship records the covenant/sigil and reaches a distinct Covenant Ending.
- [x] The other choices continue into the companion walk as the forest darkens.
- [x] Woman of Light confronts the companion; the optional noose/attic vision wakes the player.
- [x] Bells lead to the empty Orthodox church; icon prayer, abbot aid, and a call for help complete the route.

Use small checkpoints within this long route. Each one gets a dated entry in the plan, a render and inspected stills,
updated input fixtures, a check result, and its own commit. Preserve the seven snares implementation as a segment
inside the continuous route rather than stopping the game at its replay card.

### 2. Start and route selection

- [ ] Join the existing Forest_Limp ending to a three-way fork and make Path 1, 2, and 3 launchable in Raea.
- [ ] Add the late-night drive and unpreventable crash opening, or document a deliberate smaller opening if the drive
  proves outside the first shipping scope.
- [ ] Maintain the prayer-healing and temptation theme across transitions.

### 3. Path 2 — Tower of Babel

- [ ] Establish a town and tower ascent with readable, interactive objectives.
- [ ] Show the laborers, poverty, thieves, and the king's ambition through play rather than a lore dump.
- [ ] Stage the many-language confrontation and the wind/end beat. Voice acting is optional; authored text and sound
  cues must carry the scene without it.

### 4. Path 3 — Monastery

- [ ] Build the monastery approach, empty church, icon interaction, and Psalm 50 sequence.
- [ ] Give the harder tribulation a complete playable arc and a route back into the shared conclusion.

### 5. Endings and complete-game integration

- [ ] Finish both the covenant ending and the non-covenant rescue/help ending.
- [ ] Make choices and any carried state visible in the ending; support replaying the other outcome.
- [ ] Add credits and a reliable restart.
- [ ] Connect the opening, forest, fork, paths, and endings into one playable flow without requiring the player to run
  separate compositions manually.

### 6. Final presentation and release readiness

- [ ] Review the complete routes at 1280×720; keep characters and interactive focal points legible in the dark.
- [ ] Check text fit, exposure, safe areas, audio mix, motion, and frame consistency on the final exports.
- [ ] Run each route with recorded input and run windowed keyboard/focus/audio/performance checks on the desktop.
- [ ] Document any external step that requires the player, such as live-window access, voice performances, or a final
  creative decision.

## Working rules for each checkpoint

1. Update this plan before the code change with the active milestone and next acceptance check.
2. Render on the GPU, inspect the image at the game size, and fix visible issues before moving on.
3. Save reproducible inputs and small review images with the code; keep huge master videos in `/tmp` unless asked to
   add them to the repository.
4. Record what was and was not verified. Render timing is not live frame rate; audio in an export is not proof of
   speaker output.
5. Run `git diff --check`, bundle/check the composition, and commit each complete checkpoint. Push after each commit.
6. Leave unrelated experiments and generated Raea records out of the game commits.

## Progress log

### 2026-12-17 — Baal encounter checkpoint reviewed

- Commit `a79cf8c` (`Continue Path 1 through Baal`) is pushed to `origin/main`.
- The Path 1 route now includes Baal’s tracking idol, questions, refusal, prayer, leave, and explicit worship branch. Worship shows the sigil and reaches its Covenant card. Refusal returns to the forest route.
- Choice, question answer, prayer, refusal walk-away, covenant sigil, and Covenant card were rendered and inspected at 1280×720. Review stills and repeatable input fixtures live in `docs/review/path1/baal/` and `docs/path1-*-baal*-input.json`.
- `raea check compositions/path1.tsx --json` exited 0; it waited for a video render before checking text/background coverage. Targeted stills had zero render errors, with documented primitive-air/overlap and low-exposure warnings.
- A 10-second play attempt reported 53.3 presented fps, p50 16.49 ms, p99 25.27 ms, 5 missed refreshes; `window: null` means this is not a valid live-window performance measurement. Keyboard focus and speaker output were not verified.

### 2026-12-17 — Companion and attic wake-up (verification active)

- Story source: `/Users/eliaa/Code/Enara.Godot/scenes/path1/path1_old_man.gd` plus the existing content note in `scenes/content_warning/content_warning.gd`.
- Implemented the companion’s plea and walking chatter, darkening forest, Woman of Light intervention, a noose content note with continue/skip, a separate primitive attic vision, a pull-free prompt, and return to the same forest coordinates.
- Current route fixture: `docs/path1-render-companion-input.json` with sparse companion version `docs/path1-showcase-companion-input.json`. Skip branch: matching `*-companion-skip-*` fixtures. Key presses include explicit release frames.
- Targeted 1280×720 stills inspected at frames 11075 (companion), 14040 (Woman), 15000 (content note), 15100 (attic), 15750 (pull-free), 15050 (skip return), and 16400 (forest return). Review images are in `docs/review/path1/companion/`.
- Visual adjustments so far: first-sight companion moved from ten to six metres and given a beard/face silhouette; Woman remains present throughout her dialogue; warning and pull-free prompts no longer duplicate; attic ambient/material values make its room, rope, loop, and tipped stool readable while keeping the forest grade untouched.
- The third 300-second GPU master render completed with 18,000 frames at 14.6 ms/frame and zero render errors, warnings, or notes. It includes the raised Baal menu, step-timed player camera movement, and subtle head tracking; the unneeded dust motes were removed.
- `raea check /tmp/path1-companion-master-v3.mp4 --json` completed. It reports one 22.0-second frozen-motion error at frame 8340 and three 4–5-second warnings at frames 7633, 7753, and 7888. The stills at frames 7600 and 9000 show the camera advancing from the empty road to a close, readable Baal; the flag occurs in the deliberate dark approach, but the approach remains a pacing item to revisit after the church route is playable. Audio passed at -14.1 LUFS / -1.2 dBTP, with no clipping, dropout, stray flash frames, or sampled dark blotching. The scene check also reports the same quiet-walk freeze and an unreadable-text note because its coverage pass needs a layered render. Targeted frames render with zero errors; the low exposure on this dream/night route and primitive Baal overlap/air findings remain visible authoring warnings.
- Full master render: `/tmp/path1-companion-master-v3.mp4` (local temporary export, not committed). The 1280×720 review stills are committed under `docs/review/path1/companion/`.
- Checkpoint completed and pushed. Continue into the planned church/rescue milestone below; revisit the quiet walk during final pacing review instead of accepting the analyzer finding as resolved.
- Next acceptance check after this checkpoint: extend the continuous non-covenant route to the church, render/inspect approach, empty interior, icon prayer, abbot care, and help-call ending. Keep the existing covenant ending distinct and replayable.

### Next checkpoint plan — church and rescue ending (active, planned before implementation)

- Source: continue reading `/Users/eliaa/Code/Enara.Godot/scenes/path1/path1_old_man.gd` after the Woman of Light and return from the attic. Keep the route self-contained in Raea.
- Implement the continuing night walk, distant bells/hymn, legible church exterior and an interactable entrance; inside, build a quiet empty Orthodox church with an icon focal point and candles from existing Raea primitives/materials.
- Let the player pray at the icon, then meet an abbot who offers bread, water, bandages, and a place to sleep. Close the route with the phone call for help, a clear ending card, credits/replay entry point, and reliable restart.
- Preserve the covenant ending as a separate branch. Keep both attic continue/skip routes converging on the same church approach.
- Acceptance: repeatable route inputs for both vision branches; GPU-rendered 1280×720 stills of exterior, interior, icon prayer, aid, and ending; inspect the image assets; `raea check` with findings recorded; `git diff --check`; commit and push before proceeding to the next milestone.

### 2026-12-18 — Church and rescue ending (checkpoint complete)

- Path 1 now continues from the forest return to a church exterior, doorway, empty nave, icon prayer, abbot, a separate warm rest room with bread/water/bandages and an old telephone, then `THE ROAD HOME` ending. The end card accepts Enter to replay the composition.
- New visual component: `components/church.tsx`. The corridor/floor/tree scatter now reaches the church; the route lasts 330 seconds. Church scenes use the existing Raea primitives and materials only.
- Repro input fixtures were extended through frame 19,799 for both attic choices: `docs/path1-render-companion-input.json`, `docs/path1-showcase-companion-input.json`, and their `*-companion-skip-*` counterparts. Same-frame dialogue transition guards prevent an interaction from skipping the first line of a newly opened conversation. The corrected fixtures reach stage 39 (the shared help ending) at frame 19,201 on the attic-continue route and frame 18,141 on the skip route; both ending frames were rendered and inspected.
- Inspected 1280×720 stills: church arrival at frame 17,560, door at 18,365, nave at 18,454, icon prompt at 18,646, phone dialogue at 18,991, and ending card at 19,171. A direct render caught and fixed a forest-only render group that hid the nave. The icon prompt now uses a wider aisle view so the halo, figure, cross, and runner fit; the first solid light beam was removed after it occluded the icon. The exterior flashlight is dimmer near the doorway to keep its doorway hotspot contained.
- The corrected skip-vision route reaches the same ending. `raea check compositions/path1.tsx --quick` passed clipping, safe-area, and reading checks, with expected dark-forest exposure warnings. Targeted renders have zero render errors; primitive overlap/air findings remain authoring warnings on the icon, abbot, lamps, and telephone.
- The complete 330-second high-quality export rendered all 19,800 frames with zero render errors/warnings. The video check passed loudness (-14.1 LUFS / -1.2 dBTP), clipping, dropout, sound continuity, flashing, and stray-frame checks; it flagged dark-scene blotching and a 7.5-second still Baal dialogue hold as errors plus three 4–5-second low-motion warnings in the Baal approach. In response, the speaker names, prompts, vision note, and ending labels were enlarged; the notice still was inspected at 1280×720. Baal now makes a deliberate head/gaze sweep, his eyes and speaking mouth animate during dialogue, and the first-person view has gentle breathing drift during still dialogue. The two-frame gameplay-size comparison is legible. The latest release master export rendered all 19,800 frames with zero render errors/warnings. The video analyzer confirms clean dark areas, -14.1 LUFS / -1.2 dBTP, no clipping/dropouts/flash frames, and continuous sound. It still reports one 7.5-second frozen-motion error during a Baal dialogue/choice hold and three 4–5-second warnings during the dim Baal approach. Inspection shows a visible speaking mouth, pulsing eyes, gentle first-person breathing, and an explicit continue prompt; the hold waits for player input, while low-contrast motion is below the analyzer’s threshold. Scene check text fit/safe areas/reading checks pass; the expected three low-exposure warnings are on the first forest frames. Windowed interaction/audio/performance and the cloud-only scene reader remain unverified. The checker cannot read scenes through its cloud service on this desktop; live-window input/audio/performance remain unverified. The initial non-GPU render attempt could not access a graphics adapter; rerunning with the desktop GPU succeeded. This checkpoint is ready to commit; next begin Path 2 and the continuous route integration.

### 2026-12-17 — Path 1 seven-snares checkpoint polished and committed

- Commit `8d1a666` (`Polish Path 1 encounter`), pushed to `origin/main`.
- Path 1's Devil segment, visual review images, replay fixtures, and verification are documented in
  `PLAN_PATH1_SEVEN_SNARES.md`.
- This segment is now one beat inside the continuous route, not its ending.

### Next checkpoint plan — Path 2, Babel valley (active, planned before implementation)

- Story reference: `/Users/eliaa/Code/Enara.Godot/scenes/path2/path2_babel.gd`; use its beggar, thief/flint, tower labor, summit king, language confusion, wind punishment, and glide descent beats. Keep the Raea route independent of Godot.
- Build a continuous playable Raea composition from valley approach through tower summit and descent. Use a clear town silhouette, a monumental stepped tower with a walkable spiral ramp, visible laborers, and focused low-key lighting that keeps the path and interactions readable.
- Make the beggar, thief/flint, and king decisions playable and make each outcome visible in dialogue. Preserve the three summit responses and carry choice state into the shared end transition.
- Acceptance: render and inspect the valley, each choice, ramp ascent, king/language sequence, and glide landing at 1280×720; record reproducible input; run scene/text/video checks and document findings; then commit and push.

### 2026-12-18 — Path 2 source review (implementation not started)

- `raea context .` reviewed project taste, brief, look, floor rules, and play-mode guide. Existing Raea compositions are Forest_Limp and Path 1; Path 2 has not been started.
- Read the Godot Path 2 source. The route has three early scenes/choices (beggar alms/question/leave, a pocket theft, return of the flint with demand/forgive/ignore), a climb up a helical tower past three altitude beats, multilingual king speech with cheer/silence/prayer choice, babble and collapse beat, then a glide landing.
- Next: create a self-contained Raea composition and deterministic input checkpoints for the opening valley before implementing the summit.

### 2026-12-18 — Path 2 valley opening (first playable slice)

- Added `compositions/path2.tsx`: first-person walk into the Babel town, stepped tower silhouette, dim town lights, a visible laborer silhouette, and an interactive beggar with give/ask/leave responses. Enter restarts the 60-second slice.
- Input recording: `docs/path2-valley-input.json`. The frame-700 render reaches the beggar prompt at z=-14; choice 1, its response, the pocket-theft beat, and the tower approach are recorded later in the same fixture. The ending card is a temporary checkpoint, not Path 2's story ending.
- Captured and inspected the 1280×720 frame at `docs/review/path2/valley/01-beggar.jpg`. The stepped tower, road, town silhouettes, beggar, and continue cue read. The scene intentionally stays low-key; the render warns about 7.1% crushed-black pixels and -3.6 stops at the beggar frame. The beggar uses deliberately primitive geometry; the head/cloak and hand/arm have minor overlap/air warnings.
- `raea check compositions/path2.tsx --quick` passes text fit, safe areas, and reading time with zero errors; it reports three dark-opening exposure warnings. No live-window input/audio/performance check or full video analysis has been run yet.
- Next: improve the town/character read, add the thief/flint return choice, then build and test the walkable spiral ascent and summit sequence. Do not treat this slice's checkpoint card as a finished route.

### 2026-12-18 — Path 2 thief and tower-base beat (in progress)

- Extended the valley route with the thief's flint theft, return encounter, and three outcomes: demand it, forgive him, or ignore him. The forgive outcome is visible in the recorded frame and differs from the other two.
- Expanded `docs/path2-valley-input.json` to 120 seconds of held forward movement and edge-triggered choices. Frame 2,500 shows the forgiveness response at the tower base. Added reviewed stills `02-stolen-flint.jpg` and `03-forgive-choice.jpg`.
- Added a visible primitive thief and flint. The base render has zero errors; `raea check --quick` passed text/layout before this extension, and must be rerun after the next geometry update. The dark look and simple NPCs retain exposure/overlap warnings.
- Ramp experiment: the first rotated slab attempt rendered as disconnected floating pieces and triggered air warnings, so it was removed before acceptance. The stepped tower remains a distant destination; construct and inspect a coherent walkable spiral before claiming the ascent exists.
- Next: finish an attractive, legible ramp base and helical ascent, then summit dialogue, choices, punishment, and glide descent. Path 2 is not complete.
