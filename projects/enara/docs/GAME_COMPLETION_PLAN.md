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
- [ ] The other choices continue into the companion walk as the forest darkens.
- [ ] Woman of Light confronts the companion; the noose/attic vision wakes the player.
- [ ] Bells lead to the empty Orthodox church; icon prayer, abbot aid, and a call for help complete the route.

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

- Extended the Path 1 state machine from the seven snares to a roadside Baal encounter with six responses, follow-up questions, prayer/refusal routes, and a covenant branch.
- The first 1280×720 GPU still exposes an art issue: the idol reads as a small toy figure rather than a severe roadside idol. The choices are legible. I am revising the silhouette and will render and inspect both choice and covenant moments before acceptance.
- Input fixture: `docs/path1-render-baal-input.json`; latest review still: `/tmp/path1-baal-choice-v3.png` (not committed yet).
- A scripted refusal-branch still exposed a route bug: the player keeps walking straight into the idol after the choice. The player now eases to the clear right side of the road. The first covenant render uncovered a second fixture issue: repeated E events had no release frames, so only the first press registered and the run stayed in the Devil scene. I am adding explicit key-release frames to the reusable fixture and rerendering both routes.
- Verification still pending: corrected refusal/prayer transitions, covenant ending, Raea findings, windowed controls/performance, docs and commit/push.
- Next acceptance check: improve the idol's silhouette and facial read, then inspect a fresh choice still at 1280×720.

### 2026-12-17 — Path 1 seven-snares checkpoint polished and committed

- Commit `8d1a666` (`Polish Path 1 encounter`), pushed to `origin/main`.
- Path 1's Devil segment, visual review images, replay fixtures, and verification are documented in
  `PLAN_PATH1_SEVEN_SNARES.md`.
- The composition now needs to continue past that segment into Baal; the replay card is a checkpoint ending, not the
  intended end of the game.
- Next task: build the Baal idol scene and its first dialogue/choice beat, then record and commit its reviewed render.
