# Enara — verification checklist

The single record of what has been **checked** in the game, one line per requirement. Written and owned by the
verification thread (branch `verify`); it makes no art decisions and edits no route. Where a requirement fails, the
line names the file, the frame, the beat and the number so someone else can fix it.

Legend: **PASS** (evidence below proves it) · **FAIL** (the defect, and who owns the fix) · **PARTIAL** (some of it is
there) · **UNTESTED** (not proven yet, with what is missing) · **DEVIATION** (a known, deliberate difference, recorded
and not "fixed").

Repo state this was measured against: `origin/main` at `1dbf8f7` ("Path 2 splits into an importable route; the fork
mounts it in-process"), worktree `~/.capy/work/verify-verify`, branches `verify` (this document and the harness) and
`save-file` (`components/game-save.ts` and the playable entry).

---

## 0. Instruments — what each kind of evidence can prove

| instrument | what it is | what it can prove |
|---|---|---|
| **fold harness** `tools/verify/walk.mjs` | cuts the pure `step()` and every constant out of `compositions/path1.tsx` and folds the shipped route frame by frame with a scripted player (walk on walking stages, answer menus, say every line); writes the key script and a trace | what the route *does*: stage order, the line key up at a frame, x/z per frame, where the menu branches go |
| **forest harness** `tools/verify/walk-forest.mjs` | the same for `components/limp-game.tsx`: says the eight prayers, walks the trail, steers into one of the three fork lights, stops there; prints the save block the fold would persist | that the forest can reach the fork and take a light, and what the save must contain |
| **still + manifest** `tools/verify/render-stills.sh`, `check-stills.mjs` | `raea render` one 1280×720 still per beat with `--props '{"debug":true}'`; the render manifest records every string the engine drew and its box per frame | what the frame *shows*: the HUD's stage/line/z and the dialogue, machine-read and held against the fold |
| **live player** `raea play … --offscreen --snapshot T FILE --json FILE` | the game itself, not a render: same game, same page | the boot line read off the page (the only proof of a save there is), frame cost — and, as it turned out, whether the page has storage at all |
| **line audit** `tools/verify/lines-audit.mjs` | parses the handoff's §4 tables and the `LINES` map out of `path1.tsx` and diffs them, by key and by sentence | every line, mechanically, with no judgement call |
| **the save file itself** `~/.raea/enara/enara.v2.json` | what `components/game-save.ts` wrote through `__raea_call` `fs.*`, read back with `cat` in a different process | that a resume is real, not a fold: the bytes are on disk and a fresh process reads them (§C.1) |
| **the render's own checks** | `raea render`'s `findings` array — `clips`, `air`, `sunk`, `seated`, `type-over-part`, `exposure` | geometry faults and text-over-geometry that no still-reading can see, reported by the engine per frame (§E, §H) |

Three instrument notes learned from the runs, all worth keeping:

- **`raea render --input` in 0.1.16 only reads the full per-frame form** (`{"N": {"keys": […]}}`, one entry per frame,
  as in `docs/path1-render-input.json`). A sparse file (`{"N": {"keys": []}}` only where keys change) is accepted and
  produces a still with the player still standing at spawn — my first two smoke stills were that. `raea play
  --input-script` wants the *other* shape (`{"N": ["w","e"]}`) and refuses the render shape by name.
- **The engine draws frame N from the fold of frames 0…N−1.** The HUD in a still can therefore show the state one
  frame behind the trace. The checker accepts either and reports which; on a walking beat that is 0.037 m of z.
- **`window` is `null` on every `raea play` run from this shell**, windowed or `--offscreen`. The windowed frame-cost
  numbers in §G are the engine's own 60 s `--no-vsync` output and are labelled as such; they are not a human-watched
  window, and keyboard focus and speaker output stay unverified.
- **`--frame N` draws one frame; `--at N` writes *every* frame from 0 to N.** A fork capture asked for with `--at 420`
  wrote frame 0 and then ground through 420 frames before the first output; the same shot with `--frame 420` takes
  seconds. Use `--at` only for a list of frames you actually want, and `--frame` for a single still.
- **`raea render` writes its frames and then hangs without exiting** (the crew's lock rule already says so). The file on
  disk is the completion signal; a manifest may still be missing when the PNG is done and correct.

---

## A. The corridor and every beat's z

Sources: `handoffs/path1-content.md` §3.1–3.2 (positions), §2.1 (scene order).

**DEVIATION — the corridor is 307 m, not 214.** `path1.tsx:26 CORRIDOR_END = -330`; the player spawns at `z 6`, the
church door stands at `z −268` (**274 m walked**) and the icon at `z −307` (**313 m**). The spec's compression
(`P1_DOOR = -214`) is not what shipped, and every beat past the angel is stretched with it. Recorded, not fixed.

| beat | spec §3.2 z | shipped z | verdict |
|---|---|---|---|
| the mouth / spawn | 0 | 6 | DEVIATION (the wreck and the gold light are behind him) |
| angel's zone opens | −14 | −28 (`ANGEL_Z + 6`) | DEVIATION |
| the angel stands | −20, x −3.4 off the trail | −34, x **0.4** (in the lane) | **FAIL** — she stands on the centre line, not off it among the trunks (§3.2, §7.1); `path1.tsx:681–696` place all four strata at x 0.4 |
| Devil freeze / the Devil stands | −38 / −44 | −76 / −80 (`DEVIL_Z + 4`) | DEVIATION (order kept, spacing stretched ×1.8) |
| idle freeze / Baal stands | −76 / −82, x −2.4 | −118 / −126, x −1.9 (`BAAL_X`) | DEVIATION |
| the bow spot | −80, x −1.6 | none — the bow is a menu line, taken from stage 13 at z −118 | **FAIL** (see D1) |
| old man's freeze / he stands | −116 / −120, x +0.4 | −152 / −158, x +0.45 | DEVIATION |
| the four chatter marks | −128, −140, −152, −164 | −157, −166, −175, −183 | DEVIATION |
| Woman's trigger / she stands | −176 / −182 | −186 / −194 | DEVIATION |
| church visible / the church | −200 / −214 | −240 / −268 | DEVIATION |
| the nave | −214…−232 | teleport to z −300, icon at −307 | DEVIATION |
| the Icon | −228 | −307 | DEVIATION |
| the abbot | −236, x +2.0 | −314, camera target x 2.2 | DEVIATION |
| the telephone | −240 | the aid room at z ≈ −308 | DEVIATION |

**PASS — the beats fire in the spec's order.** The fold's stage order is angel → Devil → idol → (covenant → sigil →
card | walk → Woman → noose → church → nave → abbot → phone → card), which is §2.1's table. Evidence: the beat lists in
`docs/verify/church-refuse-trace.json` (39 stage entries, 14285 frames), `church-prayer-trace.json`,
`covenant-trace.json`; and the stills, whose HUDs read every stage in turn (below).

**PASS — every scene the spec names exists and is drawn.** One 1280×720 still per beat, 71 + 55 + 22 = **148 stills**
(plus 2 for the *Leave* branch, §D),
HUD-stamped, every one machine-checked against the fold: **0 stage/line/z mismatches, 0 lines missing**.

```
church-refuse 71 stills 0 HUD mismatches 0 lines not drawn
church-prayer 55 stills 0 HUD mismatches 0 lines not drawn
covenant      22 stills 0 HUD mismatches 0 lines not drawn
church-leave   2 stills (the branch's two new beats), HUD read by hand: "path1 stage18 line0 z-119.6" with
               "You turn toward the distant bells. The statue's neck turns too far.", then stage18 at z-132.8 walking away
```

Four scripted routes cover all six rows of the idol menu (§5.1): refuse (3), prayer (4), leave (5), worship (6), and both
questions (1, 2) — `tools/verify/walk.mjs --route …` for `church-refuse`, `church-prayer`, `church-leave`, `covenant`.
Evidence: `docs/verify/church-refuse-check.json` (+ `church-prayer`, `covenant`), against the manifest each render wrote
next to its stills (raw manifests kept with the stills in the crew artifacts).

**PASS — the freeze holds where the composition freezes.** Probe: from the idol menu (stage 13, z −118.0) the key script
holds `W` for 300 frames; the HUD at the end still reads `path1 stage13 line0 z-118.0` — the menu does not let the
player walk away from the statue. Evidence: `/tmp/vr/probe/render.json` frames 6380, and the fold's own `allowed` gate
(`path1.tsx:182` zeroes movement on stages 2,4–10,12–17,19–22,24–28,30,32,33,35–39).

---

## B. Every line of text

Source: `handoffs/path1-content.md` §4.2–§4.14 (97 keyed lines + 11 UI strings). Method: `tools/verify/lines-audit.mjs`,
which reads the handoff tables and the `LINES` map in `compositions/path1.tsx` and diffs them by key and by sentence.

| check | result |
|---|---|
| line keys in the spec | 108 |
| line keys in the build | 68 |
| spec keys absent from the build | **91** |
| build keys the spec does not have | **51** |
| spec sentences never said anywhere in the build | **78 of 108** |
| build sentences that are not in the spec | **37** |
| sentences present under a different key (voice-slot id broken) | **21** |
| same key, different words | **7** |
| same key, different speaker | **3** |

**FAIL — 78 of the handoff's 108 lines are never said, and 37 lines the handoff does not contain are said instead.**
Per section of the (§ said / § total): 4.3 Devil **14**, 4.4 Baal **10**, 4.5 covenant **5**, 4.6 old man 0,
4.7 Woman 3, 4.8 noose 1, 4.9 church 2, 4.10 nave/icon 10, 4.11 abbot 3, 4.12 phone 3, **4.13 montage 16/16**,
4.14 UI/cards 11. Owner: Codex (`compositions/path1.tsx`).

The four that matter most, with the frame that shows them:

1. **The Devil's whole scene is the invented dialogue, not §4.3.** `path1.tsx:34–47` carries `p1Devil1`,
   `p1Devil2`, `p1DevilCraft` and a seven-snare list (`p1DevilHead/Ears/Mouth/Chest/Hands/Back/Feet`) that the
   handoff does not contain, and the scene never says `p1DevilIntro1–5`, `p1DevilWhy`, `p1DevilTraps1/2`,
   `p1DevilClose1/2` (14 lines). Its menu is three invented rows — "1 — Ask about his craft / 2 — Ask about the
   snares / 3 — Cross yourself" — where §5.3 has six (framed 15:57, `05-devil-menu-f3571.png`). The Captain's ruling
   of 2026-12-17 stands: §4.3 is the scene. **FAIL**, owner: Codex (the ruling was handed to the Path 1 writer).
2. **The seven-snare answers are the invented ones.** `p1DevilHead` says "The head: pride. Make a man certain he
   needs no one." (§4.3: "For the student of Scripture: a headache. For the one who would keep vigil in hymns and
   prayers: drowsiness. I make the good work feel impossible before it begins."); `p1DevilMouth` and `p1DevilHands`
   differ the same way. Three of the seven sentences (§5.3's head/mouth/hands answers) are missing entirely.
3. **The covenant's five lines are replaced by three.** §4.5's `p1Cov1–5` are absent; `p1BaalCovenant1/2/3` say the
   same story in other words, and §4.5's `p1Cov4` (the star "closes into a sigil") is not said. Frames 19:01–19:03.
4. **The montage is one line.** §4.13 is a sixteen-line deck (`p1End1–16`) over near-black; the build shows one line,
   `p1CovenantEnding` "A warm house waits. The ache remains.", then the card. 16/16 unsaid. Frame `21-covenant-card`.

Also FAIL, smaller: the church card says "THE ROAD HOME / Someone is coming. Dawn has found the church." where §4.14
has `p1CardChurchTitle` "The Church" and `p1CardChurchSub` "bread, bandages, a bed, and a telephone."; the covenant
card says "A warm house waits. The ache remains." where §4.14 has "rescue, marriage, divorce — the mark did not
fade."; and 21 lines are present but under other keys (`p1Blessing` for `p1IconPrayer1`, `p1Old1–4` for
`p1Companion1–4`, `p1Noose1/2/4/5` for `p1Attic1/2/Free1/Free2`, …), which breaks the voice-slot ids and the
Ending seam's line lookup.

---

## C. State, flags, save

Source: `handoffs/path1-content.md` §1.2, §2.2, §5.5; `handoffs/paths23-content.md` §0.3.

**FAIL — the state contract is not implemented.** §2.2 requires eighteen fields; `grep -c` over
`compositions/path1.tsx`:

```
flags 0   route 0   ending 0   prayerLocked 0   choicePrompt 0   freeze 0
armBurn 0   armOut 0   bellAt 0   oldManZ 0   womanGone 0   hanging 0   scene 0   beat 0
```

The chapter keeps a private `stage` number (1–39) instead. Consequence: nothing the Ending seam reads
(`route`, `took_easy_path`, `prayed_before_idol`, `shook_head_at_baal`, `survived_noose_vision`,
`prayed_before_icon`, `abbot_helped`, `called_for_help`) exists to be read, and `paths23-content.md` §0.3's shared
block cannot be written. Owner: Codex / whoever wires the Ending.

**FAIL — Path 1 writes no checkpoint, so it has no save and no resume.** `grep -c localStorage compositions/path1.tsx`
= 0 and it does not import `components/game-save.ts` either (§C.1). §1.2 requires a checkpoint on entry to every scene
and at the bow; a player who quits in the nave restarts at the angel. This is the one requirement a still can never
satisfy, and the store that would satisfy it is landed, proved on disk and one import away. Owner: Codex / OPEN-10.

### C.1 The save: a file, because the player page has no `localStorage`

The forest's boot readout, read off a live-player snapshot, said `boot: no localStorage`. Why, from the engine's source:
the composition bundle's entry is `sdk/raea/src/index.tsx` ("This entry runs inside the engine's V8, so it imports
nothing beyond React") and the only thing that installs the `Storage` global is `sdk/ui/src/react.ts:5` → `./platform`
→ `sdk/ui/src/platform/storage.ts:76`, which a `raea play` composition never loads. Setting `BEVY_TSX_STORAGE` does not
change it (tested: still `boot: no localStorage`).

What a composition *can* reach: `globalThis.__raea_call`, the same bridge `sdk/app/src/native.ts` is sugar over, with
`fs.open{root}` / `fs.write{base64}` / `fs.read` / `fs.mv` / `fs.rm` answered by the live player
(`engine/io/host/src/shell/fs/calls.rs`; write at `:114`, paths rooted at the folder `fs.open` was given, bytes base64).
`compositions/verify-save-probe.tsx` prints the whole exchange on screen in one `raea play --snapshot`:
`fs.open {"id":1,…}` → `write null` → `read after` → `exists true`.

**PASS — the shared save block is implemented on that store, and a real resume is proved on disk.** §0.3's block,
field for field, is `components/game-save.ts`: `{ v: 2, choice, flags, prayer, healed, said, trips, p2, p3, x, y, z,
yaw }` in one slot at `~/.raea/enara/enara.v2.json`, written to `.tmp` then renamed so a quit mid-write cannot leave
half a save, a `v1` file migrated on read, cleared where the game already cleared it (the card's `ENTER`).
`components/limp-game.tsx` reads it once in `resumed()`, prints what it read in its debug line, and comes back to the
junction when the save holds a choice.

It is off unless the entry turns it on: `enableSave()` is called by `compositions/enara.tsx` (the playable entry) and
by nothing else, so any other composition plays with no store and says so — the forest HUD on `compositions/start.tsx`
reads `boot: save off — this composition is not the playable entry (compositions/enara.tsx is)`.

The proof, runs of the live player, each a separate process:

1. **write** — the harness script walks the forest, says the eight prayers, takes the idol light. The file on disk then
   reads `{"v":2,"choice":"idol","flags":{},"prayer":8,"healed":true,"said":[],"trips":0,"p2":null,"p3":null,
   "x":-1.2404,"y":null,"z":-93.4486,"yaw":3.1830,"savedAt":…}`, and the engine's own action log shows the `.tmp`
   write and the rename.
2. **read** — a fresh process, no input, `--snapshot 3`, prints

   ```
   pray8 miss0 heal1 phase4 z-79.0 choiceidol prompt- qmedium
   boot: save v2 prayer8 heal1 z-93.4 choiceidol · /Users/eliaa/.raea/enara/enara.v2.json
   ```

   and the frame is the junction with all three lights ahead: `prayer 8`, `healed`, `phase 4`, `choice idol`, all read
   off disk. A second relaunch printed the same line off the same file.
3. **write again, by the game itself, on the shipping entry** — `raea play compositions/enara.tsx` with the harness
   script takes the **middle** light this time. The block on disk becomes `{"v":2,"choice":"babel",…,"x":1.1909,
   "z":-93.4111,"yaw":3.0190}` — the game wrote it, not a test fixture.
4. **read again** — a fresh process on `compositions/enara.tsx` prints the junction with the three lights and no HUD,
   and the instrument composition (same component, same store, HUD on) prints

   ```
   pray8 miss0 heal1 phase4 z-79.0 choicebabel prompt- qmedium
   boot: save v2 prayer8 heal1 z-93.4 choicebabel · /Users/eliaa/.raea/enara/enara.v2.json
   ```

   `renders/OPEN-9/enara-resumed-babel.png` is that frame. A save seeded by hand with a shell heredoc is read the same
   way (`boot: save v2 prayer8 heal1 z-90.0 choice-`), so the store reads what is on disk, whoever wrote it.
5. **clear** — `clearSave()` is exported (a `.tmp` write and rename of an empty slot) and **nothing in the game calls
   it**: the fork's `ENTER` now keeps the choice so a player can walk the other two lights, which is the Captain's
   ruling. So the clear path is untested by play, and it is one line if a reset is ever wanted.

**The one defect found on the way, and fixed:** the module computed its boot line and its starting state at **import**
time, before the entry called `enableSave()`. `BOOT` was a value, so it froze `save off`; `playtest.initial` was a
value that ran `start()` at import, so the state was `fresh()` for the whole program. A correct boot line then sat over
a state that ignored it — the HUD said `prayer 8` while the game stood at the angel. `BOOT` is now `boot()` on the
first frame and `playtest.initial` is a getter (`111dd69`).

**The smallest engine-side fix, for the record:** one import. If `sdk/raea/src/index.tsx` pulled in
`sdk/ui/src/platform/storage.ts` (the Storage global, persisted through `net.storage.*` to
`$BEVY_TSX_STORAGE/local.json` — `engine/io/host/src/calls/mod.rs:114-130`), every composition would have a browser's
`localStorage` and `raea play` would need a `BEVY_TSX_STORAGE` default (`apps/app/src-tauri/src/main.rs:286` already
sets one for the app). The game does not wait on it: the file store above works today.

---

## D. Interaction and QTE (§6.1–6.3)

| requirement | verdict | evidence |
|---|---|---|
| D1 the idol's prayer is a **key press** with a ~2.4 s window (miss → stumble, `Esc` cancels) | **FAIL** | option "4 — Say the prayer" runs `p1BaalPrayer` as a plain line and walks on with `E` (`path1.tsx:490–493`, `515–518`); no prompt box, no countdown, no miss, no stumble, no way to miss. `17-idol-prayer-p1BaalPrayer-f5691.png` shows the line over the statue and nothing else — one `E` later the walk has begun. |
| D2 "Worship Baal" is a **144-frame held** input with take-back (§5.4) | **FAIL** | option 6 advances three lines with `E` (`path1.tsx:497–501`, `520–530`); there is no hold, no `p1UiBow` "Hold to bow" chip, no pitch fall, no release-and-rise, no return to the menu. The covenant is one button press. |
| D3 the Slave asks six questions (§5.3) | **FAIL** | three invented rows (see B1). |
| D4 every row of the ask menu resolves (§5.1) | **PASS** | all six walked in four routed runs: 1 and 2 open their answer lines and return to the menu, 3 → `p1BaalRefuse` → the walk, 4 → `p1BaalPrayer` → the walk, 5 → `p1BaalLeave` → the walk (`18-walk-away-p1BaalLeave`, stage 18 at z −119.6, then walking at z −132.8), 6 → the covenant. Stills and traces per route in `docs/verify/`. |
| D4b the follow-up menu (§5.2) | **FAIL** | **absent** — asking either question returns to the same six-row menu (`path1.tsx:504–513` back to stage 13), so §5.2's four options and its lines (`p1IdolShook`, `p1IdolWhisper`, `p1IdolLeave2`) do not exist. The ask menu carries the same six actions in the same order, in shorter words: §5.1's "Ask: What are you?" is "1 — Ask what he is", "Shake your head and refuse." is "3 — Shake your head", "Worship Baal. Bow down and accept the covenant." is "6 — Bow to Baal" (`13-idol-menu-f6351.png`). |
| D5 the five interact verbs of §4.14 | **FAIL** | the build prints "E / SPACE — CONTINUE", "E / SPACE — ENTER", "E / SPACE — PRAY" on every beat (top right, 40 px), never `Open the church doors`, `Pray before the Icon of Christ`, `Leave the church`, `Pull yourself free`, `Leave the attic`. Also against the slice's own rule that no control hint is drawn over the diegesis (README, "No on-screen control hint") — this one is on screen in **42 of the 71** church-route stills (30 of 55 on the prayer route, 10 of 22 on the covenant). |
| D6 the content note before the noose, with continue/skip | **PASS** | stage 25, `25-vision-note-p1VisionWarning-f9286.png`: "A NOTE BEFORE THE NEXT VISION … 1 — Continue 2 — Skip the vision", and both branches reach the church (route `church-prayer` skips and still ends at the card, 12275 frames). |
| D7 a miss costs time but never death (§6.2) | **UNTESTED** | no path in Path 1 can be missed: there is no timed input anywhere. |

---

## E. What the stills show, beat by beat (look)

Every still is 1280×720, `--props {"debug":true}`, taken 45 frames into the beat. Framing judged at full size; the
whole set is on contact sheets in the crew artifacts.

| beat | still | what it shows |
|---|---|---|
| the angel | `02-angel-p1Angel1-f972.png` | one white vertical lozenge, four concentric ellipsoids at a single centre, standing **on** the lane. §7.1 asks for a capsule body (r 0.26, h 1.5) + head sphere (r 0.15) + chest sphere (r 0.55) **off** the lane at x −3.4, a 0.35 rad camera turn over 30 frames on the trigger, and a full-frame flash decaying over 2.2 s. None of the three behaviours exists (`grep` for a flash or a turn in `path1.tsx`: none), so the angel arrives as a light with no figure and no flash. DEVIATION for the light's shape (the captain's `e3b2314` rework is deliberate); **FAIL** for the missing turn and flash (owner: Codex) |
| the Devil | `04-devil-intro-p1Devil1-f3421.png` | a hooded dark figure with two red eyes, twelve cream plates fanned around him and brown vessels on his surfaces; the plates hang **free of the vessels** — no cords read — and the body is one dark capsule. Engine flags two clips on this beat (below) |
| Baal | `13-idol-menu-f6351.png` | gold figure on a plinth, crown spire, red eyes, square mouth, bell-shaped robe; **one flat gold material** — no albedo/normal/roughness map, no molding steps, so it is the "smooth primitive" the crew's art rule forbids. Head tracks the player |
| the old man | `22-companion-plea-p1Companion1-f7834.png` | pale figure ~6 m down the lane, beard and shoulders read |
| the Woman of Light | `24-woman-p1Woman1-f9061.png` | white robed shape, reads as a figure with a skirt of light |
| the noose | `26-attic-p1Attic2-f9586.png` | readable at full size: beam, rope with its loop, tipped stool, one blue-lit panel. Mean luma 0.120 on the frame — inside the band, and legible |
| the church | `30-church-arrival-p1ChurchArrival2-f11764.png` | silhouette with two lit windows and a cross, 28 m ahead through the mist |
| the nave | `33-nave-inside-p1ChurchInside2-f12752.png` | warm interior, red runner, gold-framed icons, icon panel under its shaft |
| the abbot / aid room | `37-abbot-p1Abbot1-f13393.png`, `38-phone` | figure at 2 m; warm room |
| the church card | `39-card-f14068.png` | "ENARA · PATH ONE / THE ROAD HOME", sub-line, then "ENTER — WALK AGAIN" |
| the covenant card | `21-covenant-card-p1CovenantEnding-f6231.png` | "THE COVENANT", one line, the sigil star at bottom right |

**PARTIAL — the Devil's two clips are fixed; the figure still carries five faults, two of them new.** Recounted on
`origin/main` `1dbf8f7` with the same instrument that found them (the covenant input, frames 3421/3600/3767,
`logs/verify/devil-recount-1dbf8f7.json`):

| fault | before | after |
|---|---|---|
| `devil-shoulders` → `devil-body` | **error**, 0.145 m (66 % inside) | **gone** |
| `devil-hood` → `devil-head` | **error**, 0.113 m (59 % inside) | **gone** |
| `devil-neck` → `devil-shoulders`, → `devil-head` | note | **gone** |
| cord `box(0.024,0.32,0.024)` → vessel `torus(0.09,0.02)` | note, 0.01 m | **note, unchanged** |
| `devil-arm-a`, `devil-arm-b` | — | **warn: in the air**, 1114.4 mm above the corridor floor, touching nothing |
| `devil-shoulder-a/b` → `devil-arm-a/b` | — | **warn: sunk** 49.2 mm |
| `devil-body` → `devil-hem` | — | **warn: seated** 49.5 mm |

`renders/OPEN-9/devil-recount/devil-3421.png` shows it: head, red eyes, vessels, the fan of plates, and the two arms
reading as pale cylinders hanging free of the body with a rod through the torso — which is what "in the air, touching
nothing" looks like. The clip **errors** are gone (that was the point of the fix); the arms now float instead of
clipping, so the figure is not yet clean. Owner: the Devil's art (`components/devil.tsx`).

**FAIL — two props interpenetrate unseen in the forest opening.** On `start.tsx` at frame 420 the engine reports
`wheel-0` 0.15 m into `wreck-body` (56 % inside) and `wreck-cabin` 0.18 m into `wreck-body` (13 % inside), both "where
no frame shows it". Not visible to the player today; filed so it is not lost.

**PASS — the night exposure gate holds on the route, with one card under it.** Engine-reported mean luma per route:
`church-refuse 0.124`, `church-prayer 0.125`, `covenant 0.116`; p99 0.60/0.63/0.64, nothing clipped high, nothing
crushed. Per-beat, measured on the stills themselves (relative luminance averaged over the frame): angel 0.123, Devil
0.129, idol menu 0.118, attic 0.120, church arrival 0.111, nave 0.157, **church card 0.091**, covenant card 0.106.
The two cards sit outside 0.11–0.13 — the church card is the darkest frame in the chapter. (The render warns
"-3.1 stops under mid grey" on every frame; that is the locked night, not a regression.)

---

## F. Sound (§7.3)

**FAIL — the bells and the hymn do not exist.** `compositions/path1.tsx` loads four sounds in total
(`wind.wav`, `step.wav`, `light.wav`, `prayer.wav`; lines 607–622). §7.3's bell every 18 s with a distance gain, the
hymn ramp into the church, the Devil's rattle, the Woman's shriek and the noose's creak bed are absent — yet the text
says "the hymn that carried you here fills the road" (`p1ChurchArrival2`) with nothing playing. Owner: Codex.

---

## G. Frame cost — three 60 s windowed runs

**UNTESTED (blocked by the instrument on this host).** `raea play` from this shell reports `"window": null` on every
run, windowed or `--offscreen` (see §0), so no run available to this thread is a true windowed measurement. The runs
are the standard 60 s `--no-vsync` ones and their raw JSON is kept, but they must not be quoted as the shipped frame
rate. Owner: Elia, at the keyboard, on her own display.

Numbers as measured (engine-reported, `presented_fps`), for the record only:

| route (what the 60 s covers) | run | presented fps | p50 work | p99 work | p999 | load at start | window |
|---|---|---|---|---|---|---|---|
| church-refuse — the corridor, the angel's zone, the walk to the Devil | 60 s · 1280×720 · `--no-vsync` | **70.1** | 13.93 ms | 22.11 ms | 46.4 ms | 3.46 | null |
| church-prayer — same corridor, into the Devil's intro | 60 s · 1280×720 · `--no-vsync` | **62.5** | 15.61 ms | 27.86 ms | 54.1 ms | 3.15 | null |
| covenant — corridor into the Devil's menu and the craft answer | 60 s · 1280×720 · `--no-vsync` | **63.5** | 15.87 ms | 24.52 ms | 50.3 ms | 3.04 | null |

Raw JSON: `logs/verify/fps-<route>.json` in the crew artifacts (plus the first covenant attempt, `fps-covenant-attempt1.json`,
which started at load 4.11 and is kept but not quoted). One run at a time; no other render alive during any of them.

Read them as the engine's own offscreen numbers: with `window: null` and `--no-vsync` there is no display in the loop, so
70 fps does not mean the shipped game runs past 60 — it means nothing capped it. The honest comparison is p50 work:
**13.9–15.9 ms a frame at 720p** in the corridor, which is the same order as the forest slice's 15.7 ms and is why the
corridor is not the frame-cost problem. Nothing here is a windowed measurement (§0).

---

## H. The fork, Paths 2 and 3, end to end

**FAIL — the fork cannot launch Path 1 or Path 3; only Path 2 mounts.** `compositions/start.tsx` (on `origin/main`
`1dbf8f7`) is the right shape — it plays the forest, and when a light is taken it mounts the chapter in-process rather
than restarting. But `CHAPTERS` gives only `babel` a `mount: () => <Path2Route />` (`:29`). `idol` and `monastery`
carry a name, a line and a module string and **nothing to mount** (`:28`, `:31`), and line 71 falls back to
`<ForestLimp />` when there is no mount — so an idol or monastery hand-off keeps the forest running *under* a title
card, forever.

Worse, on this engine the hand-off never even starts. `readChoice()` (`:38–48`) reads `localStorage` and returns `null`
when there is none — and there is none in a composition (§C). The choice the player makes is written through the same
absent store, so nothing is handed on, and `live` stays `null` for the whole program.

Evidence, three instruments:

- **real play**, 47 s through `start.tsx` taking a light: ends on a **black frame** — `#05070a`, no card, no chapter,
  no label (`renders/OPEN-9/fork-taken-black.png`; trace `logs/verify/fork-play.json`: 2821 frames, 19 fps, p50
  48.2 ms, p99 136.5 ms).
- **the code**, above: only `babel` has a `mount`.
- **a forced hand-off** (`--props '{"debug":true,"choice":"idol"}' --frame 420`), the only way to reach the card on this
  engine: `renders/OPEN-9/fork-idol-card-frame420.png` shows `ENARA` / `PATH 1 — THE IDOL` / "Gold, hanging on a felled
  oak. It turns its head to watch you pass." — drawn **over the still-running forest**, whose own opening line "Get up."
  is legible beneath it and whose HUD reads `phase1 z4.6`. The engine files two `type-over-part` errors for it: the card
  text covers `sphere(0.5)` (30 %) and two cones (24 %, 17 %). The HUD line reads
  `start: boot choice- · now choiceidol · taken 0 · hold 420 · chapteridol` — `boot choice-` is the store the fork
  cannot see.

So: taking the idol light does not start Path 1; taking the monastery light does not start Path 3; babel mounts Path 2's
valley slice. Owner: the fork's writer (OPEN-3) and the two route splits (OPEN-10 for Path 1, OPEN-8 for Path 3).

**PASS, by contrast, on the shipping entry** — `compositions/enara.tsx` resumes from the file store and stands at the
junction with the three lights and the chosen light in hand (§C.1), because it calls `enableSave()` and the forest reads
`game-save.ts` rather than `localStorage`.

**PARTIAL — Path 2.** `compositions/path2.tsx`, 107 lines, is the Babel **valley slice** (approach, stolen flint,
beggar's choice); no tower, no king, no languages, no ending. It now exports `Path2Route`
(`components/path2-route.tsx`, `1dbf8f7`) so the fork can mount it. Its inputs and stills are the Path 2 writer's
(`docs/path2-valley-input.json`, `docs/review/path2/valley/`).

**UNTESTED — Path 3.** `compositions/path3.tsx` does not exist on `origin/main`. Nothing to walk.

**UNTESTED — an ending on each route, played end to end from the forest.** Blocked by the fork (above) and by Path 3.

---

## What this checklist still needs, in order

1. Codex (or the Captain's call): §4.3's Devil, §4.4's Baal lines, §4.5's covenant, §4.13's montage, §4.14's cards —
   the text is the game (§B). Until then Path 1 says a different story than the handoff. `lines-audit` re-run against
   `1dbf8f7`: 108 spec lines, 68 in the build, 91 missing, 51 invented, 7 text diffs, 3 speaker diffs — **unchanged**,
   because OPEN-10 has not landed yet.
2. The state contract of §2.2 (`flags`, `route`, `ending`, `beat`, `freeze`, `prayerLocked`) and Path 1's checkpoint
   (§1.2) — the Ending cannot read a chapter that has no fields, and cannot resume one (§C).
3. The two QTE verbs: the prayer press and the 144-frame bow (§D1, D2).
4. The Devil's floating arms, sunk shoulders and seated hem (§E).
5. Path 1's and Path 3's route splits and the fork's hand-off: `idol` and `monastery` need a `mount`, and `readChoice()`
   needs the file store instead of `localStorage` (§H). Path 3 does not exist. Path 2's climb stops at the valley.
6. One real windowed 60 s run per route, by Elia (§G) — every number in this file is from `window: null`.
