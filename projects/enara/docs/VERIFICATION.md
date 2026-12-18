# Enara — verification

The single record of what has been **checked** in the game, one line per requirement, with the command that produced it
and the line it printed. Written and owned by the verification thread (branch `final-verify`); it makes no art decisions
and edits no route. Where a requirement fails, the line names the file, the frame, the beat and the number.

Legend: **PASS** (evidence below proves it) · **FAIL** (the defect, and who owns the fix) · **PARTIAL** (some of it is
there) · **UNTESTED** (not proven yet, with what is missing) · **DEVIATION** (a known, deliberate difference, recorded
and not "fixed").

Repo state measured: `origin/main` at `3684c01` ("The entry mounts the Ending: Paths 2 and 3 hand off to the hospital in
one program"), worktree `~/.capy/worktrees/jam_01MA4WWH57WZK07KKSJJQ69F9Y/final-verify`, branch `final-verify`. Nothing
in this file was measured from `/Users/eliaa/Code/Enara.Raea` (dirty with a third writer's files).

**Every still in this file predates the light pass.** Elia's verdict ("too dark all around… get rid of the flashes") put
OPEN-19 on re-lighting every scene to mean luma 0.16–0.22 with no flashing lights, so no exposure number here is a
standard any more, and the old 0.11–0.13 band is retired with the look that had it. The beats, the z values, the text,
the saves and the frame cost are unaffected by that pass and are what this document is for.

What ships: `compositions/enara.tsx` → `components/entry.tsx` · forest (`components/limp-game.tsx`) → the junction →
`Path1Route` · `Path2Route` · `Path3Route` → (Paths 2 and 3) `EndingRoute`. `compositions/{start,path1,path2,path3,ending}.tsx`
are thin roots over the same components.

---

## 0. The instruments, and what each can prove

| instrument | what it is | what it can prove |
|---|---|---|
| **live play** `raea play compositions/enara.tsx --offscreen --input-script … --snapshot T FILE` | the game itself, one process, a scripted hand | that a route is playable end to end on this build; every beat's frame, HUD and subtitle, read off the pixels the engine drew |
| **route folds** `tools/verify/playfold.mjs` | each chapter's own pure `step()` (and the forest's) cut out of the shipped component and folded in Node | which frame every beat lands on, and the key script the live play replays — not a re-implementation |
| **snapshot plan** `tools/verify/play-shots.mjs` | the beats file → one `--snapshot` per beat, 35 frames in | that the still taken is the beat, not a guess |
| **HUD sheets** `tools/verify/hud-sheet.py` | the stills' bottom-left HUD, top-right entry HUD and subtitle band, stacked with file names | that the quote under each still is the engine's own text |
| **line audits** `tools/verify/lines-audit.mjs`, `lines-audit-23.mjs` | the handoff's tables vs the build's `LINES`, by key, words and speaker | every line, mechanically, with no judgement call |
| **save harness** `tools/verify/save.mjs` | the real `components/game-save.ts` over a fake `__raea_call` | the slot's shape, the v1 migration, the temp-file rename, saving-off |
| **kill and relaunch** `tools/verify/relaunch.sh` | the live player killed mid-scene, then a fresh process | what a resume actually does, printed by the boot line |
| **windowed cost** `raea play … --seconds 60 --no-vsync --json` | the engine's own 60 s accounting | frame cost — but only when a display is in the loop (§4) |

Instrument notes that matter for reading the numbers:

- **`window` is `null` on every run from this shell**, offscreen or not (quoted per run in §4). This session has no
  display: the engine reports `"window": null, "offscreen": true`. Every frame-cost number in this file is therefore an
  **offscreen** number and is labelled as one. A true windowed measurement cannot be made here; it needs Elia at the
  keyboard.
- **The engine draws frame N from the fold of frames 0…N−1.** A still taken 35 frames into a beat shows the state 35
  frames in; the HUD is that frame's own state, so a beat whose first line starts one frame later is caught on the line
  before it (recorded where it happens, §D5).
- **`--snapshot` takes SECONDS** (floats accepted) and needs `--offscreen`; the frame is `60 × T`. `--props` is refused
  by `raea play`: the HUD comes from `ENARA_HUD=1` in `host.env`, which every route and the entry read.
- **One raea at a time.** Every run below started with `pgrep -f 'bin/raea (render|play) compositions'` printing nothing
  and the load average recorded next to it.
- **Judge a render by its file, never its exit.** A render writes its frames then may hang; the play runs below exited
  on their own at `--seconds`.

---

## 1. One live play per route, on this head

Four live plays, each one `raea play` process at 1280×720, offscreen (this session has no display — `"window": null`
on every run, §4), HUD on via `ENARA_HUD=1`, keys from `tools/verify/playfold.mjs`. A fifth and sixth run are the
in-chapter starts Paths 2 and 3 need to be seen at all (§1.2, and the defect in §F1): both were seeded with a slot whose
`scene` is `p2`/`p3` at the chapter's own spawn, so the entry mounts the chapter at frame 0.

| run | command (abridged) | what it covers | stills |
|---|---|---|---|
| **idol** | `raea play compositions/enara.tsx --offscreen --input-script logs/verify/play-idol-script.json … --seconds 537 --json logs/verify/play-idol-run.json` | the forest, the junction, the gold light, Path 1 to its "The Church" card | 33 |
| **babel (entry)** | same with `play-babel-script.json --seconds 239` (`play-babel-run.json`) | the forest, the middle light, Path 2 **as the entry starts it**, the card, the hospital | 38 |
| **babel (chapter)** | seeded `{"choice":"babel","scene":"p2",…,"z":8}`, `chapter-babel-script.json --seconds 200` (`play-entry-p2.json`) | §1.1 from the spawn: town, beggar, theft, tower, thief, climb, summit, punishment, glide, landing, card | 49 |
| **monastery (chapter)** | seeded `{"choice":"monastery","scene":"p3",…,"z":4}`, `chapter-monastery-script.json --seconds 180` (`play-entry-p3.json`) | §2.1 from the spawn: trail, gate, court, nave, psalm, storm, dawn, walk out | 44 |
| **monastery (hand-off)** | seeded `p3 {gate,pilgrim,verse:5,dawn}`, 40 s (`play-p3-handoff.json`) | the card and the hospital for Path 3 | 5 |
| **ending** | seeded `{"scene":"ending","choice":"babel",…}`, 90 s (`play-entry-ending.json`) | a relaunch whose slot already says the run is over: the ward from frame 0 | 13 |

Every still's HUD was read back with `tools/verify/hud-sheet.py` (the strips are the pixels the engine drew). The times
below are seconds into that run; the chapter's own frame is printed by Path 1's and Paths 2/3's HUDs.

### 1.1 Path 1 — the idol light → "The Church" (33 stills, `logs/verify/shots/idol/`)

```
shots/idol/01-angel-turn.png      entry: chapteridol from 3130 · forest phase5 z-93.4 choiceidol · taken 2710 hold 420 · running 942
                                  path1 phase1 turn line0 z-28.0 route- flags- burn0.00 bow0 misses0 eye1.62
shots/idol/12-idol-idolRefuse.png path1 phase3 idolRefuse line0 z-118.0 route- flagsshook_head_at_baal|refused_idol …
shots/idol/33-card-card.png       path1 phase13 card line6 z-305.0 routechurch flagsshook_head_at_baal|refused_idol|…|called_for_help
```

| beat | §3.2 says | live HUD (chapter) | subtitle drawn |
|---|---|---|---|
| the fork's gold light taken | — | entry `taken 2710 hold 420` · 45.2 s | the forest's own card |
| the angel's camera turn | zone −14; angel −20, x −3.4 | `phase1 turn line0 z-28.0` · 67.6 s | — |
| the angel speaks | | `phase1 angel line0 z-28.0` · 68.7 s | THE LIGHT · "Keep walking, traveler. The way is longer than the dark." |
| the Devil's road | freeze −38, stands −44 | `phase2 line0 z-29.3` (walking) · 86.2 s | — |
| the Devil stands | | `phase2 devilIntro line0 z-76.0` · 107.4 s | "An old man stands in the road, burdened with vessels…" |
| the six snares asked | §5.3, six rows | `phase2 ask line4 z-76.0` · 121.0 s | rows 1–6, "…5 Cross yourself and say nothing. 6 Ask why he is covered in traps." |
| an answer | | `phase2 devilHands line0 z-76.0` · 122.6 s | OLD MAN · "In my hands: envy and murder…" |
| the blessing, the vanish | | `phase2 devilClose line0 z-76.0` · 141.8 s | YOU · "Blessed is God, who has handed you over…" |
| Baal | freeze −76; stands −82, x −2.4 | `phase3 idolIntro line0 z-118.0` · 171.6 s | "Gold, in the middle of nowhere…" |
| the idol's six rows | §5.1 | `phase3 ask line2 z-118.0` · 194.6 s | "3 Shake your head and refuse. 4 Say the quick prayer. 5 Leave. 6 Worship Baal…" |
| refuse → the walk | — | `phase3 idolRefuse line0 z-118.0` · 196.1 s | "You shake your head. The gold face follows the movement." |
| the old man | freeze −116; stands −120, x +0.4 | `phase6 old line0 z-158.0` · 224.8 s | OLD MAN · "Cold, isn't it?" |
| the four chatter beats | −128…−164 | `phase6 walk line1 z-159.3` · 253.9 s | OLD MAN · "Are you tired? You look tired…" |
| the Woman of Light | freeze −176; stands −182 | `phase7 woman line0 z-186.0` · 266.6 s | *(the old man's line is still up — §F5)* |
| the noose | −182 | `phase8 noose line0 z-186.0` · 286.8 s | "Your feet dangle. The rope bites." |
| the fall | — | `phase8 air line0 z-186.0` · 297.6 s | "Air. Sweet, stupid air." |
| the church through the trees | −200 | `phase9 church line0 z-240.0` · 330.2 s | "The church rises through the trees. The hymns are no longer distant…" |
| the door | −214 | `phase9 door line1 z-241.3` · 345.2 s | — (he walks on to −268) |
| the nave | −214…−232 | `phase10 nave line0 z-300.0` · 358.0 s | "The doors open. The singing stops so completely that your ears ring." |
| the Icon | −228 | `phase10 icon line0 z-307.0` · 389.5 s | "You kneel before the Icon. The church remains empty, but you are not alone." |
| the prayer | — | `phase10 prayer line1 z-307.0` · 401.8 s | YOU · "Most holy Theotokos, save us." |
| leaving | −232 | `phase10 leave line0 z-300.0` · 404.3 s | "You step back through the doors. The bells are quiet now." |
| the abbot | −236, x +2.0 | `phase11 abbot line0 z-305.0` · 409.6 s | ABBOT · "Peace be with you, child. I saw you come out, though I heard no door." |
| the telephone | −240 | `phase12 phone line0 z-305.0` · 438.1 s | "Later, wrapped in a borrowed blanket, you lift the black telephone receiver." |
| the card | — | `phase13 card line6 z-305.0 routechurch` · 533.1 s | **ENARA · PATH ONE / The Church / bread, bandages, a bed, and a telephone.** |

**PASS — Path 1 plays from the forest to its card in one process, in §2.1's order**, with every beat's z quoted above.
The stills are in `logs/verify/shots/idol/` and the raw run in `logs/verify/play-idol-run.json` (31 988 frames stepped,
50.9 presented fps offscreen, p50 19.0 ms).

**DEVIATION, recorded since OPEN-9 and unchanged — the corridor is 313 m, not §3.2's 214.** `path1-route.tsx:350–360`
puts the angel at −34, the Devil at −80, Baal at −126, the old man at −158, the Woman at −194, the church at −268 and
the icon at −307; §3.2 asks for −20/−44/−82/−120/−182/−214/−228. Order preserved, spacing stretched ×1.3–1.8, and the
angel still stands on the centre line at x 0.4 where §3.2 puts her at −3.4 off it. Not a regression of this pass; it is
the build's recorded choice and it is why the chapter runs 481 s from the light to the card instead of the spec's 7–9 minute estimate met at 214 m.

### 1.2 Path 2 — the babel light → the card → the hospital

**The entry's own start is broken (§F.1), so the beat table comes from an in-chapter start.** From the forest, the HUD
at chapter frame 435 reads

```
f435 p2 thief phase1 x0.0 y0.0 z-88.0 climb0 beg- fli- kin- gap0 sky0.00 …
```

— the thief's encounter, the beggar unanswered (`beg-`), the flint never taken (`fli-`), at z −88 on the first frame
the chapter owns. Seeded `{"choice":"babel","scene":"p2","z":8}` (a real slot, read by the real `resumed()`), the same
entry plays §1.1 whole (`logs/verify/shots/entry-p2/`, 49 stills, one every 4 s):

| beat | §1.1 says | live HUD | drawn |
|---|---|---|---|
| spawn | (0, 0.15, 8) facing −z | `f240 p2 free phase1 z-5.2` · 4 s | — |
| the beggar | trigger z −14 | `f480 p2 beggar z-14.1` · 8 s | BEGGAR · "Alms? Bread? Anything… God stopped looking at this valley years ago." |
| the beggar answered | `p2.beggar` | `f720 p2 beggar z-14.1 beg1` · 12 s | "You empty your pockets into his hand…" |
| the town averted | — | `f1200 p2 free z-24.9` · 20 s | "Nobody looks up here." |
| the theft | trigger z −32 | `f1440 p2 theft z-38.1` · 24 s | "Something brushes your pocket. Your flint is gone." |
| the tower seen | trigger z −55 | `f1920 p2 tower z-64.5` · 32 s | "The tower eats the sky." |
| the thief | ramp foot, z −72 | `f2400 p2 thief z-82.0` · 40 s | "A familiar shape, pressed against the stone…" |
| the coil | y 0.5 → 112.5 | `f3120 p2 climb y3.3 z-86.0` · 52 s … `f6720 climb y103.0` · 112 s | the three climb lines at 25/50/75 % |
| the summit | (0, 114, −105) | `f7200 p2 summit y112.5 z-106.6` · 120 s | the king's five tongues, then the gloss |
| the answer | §1.3 | `f9120 p2 summit … kin1` · 152 s | "You add your voice to the roar…" |
| the punishment | — | `f9360 p2 punish phase4 y112.5 z-106.6` · 156 s | the eight babbles under "The words scatter like startled birds." |
| the gap | parapet's gap | `f9840 p2 edge z-107.0 gap1` · 164 s | "It holds. You do not — you step into the air." |
| the glide | — | `f10800 p2 glide y101.4 z-142.0` · 168 s → `f11400 y30.0 z-235.0` · 176 s | — |
| the landing | `y ≤ groundAt` | `f11400 p2 landing y0.0 z-262.5` · 180 s | "Soft earth. Wet grass. The tower is a scar on the horizon." |
| the card | §1.1 phase 6 | `f11040 p2 card phase6 z-262.5` · 184 s | **PATH 2 — BABEL** |
| the hospital | §3.1 | entry `ending from 14564`; `end opening s4 choicebabel srcsave denendDenialP2 (p2) mem2 res4` | DOCTOR · "There's no tower out there, you know. No plain, no king. We drove the ridge road twice — nothing but trees for forty miles." |
| the remembered beats | §3.2 | `s7 remember … lineendRemFlintDemand`, `s8 … lineendRemKingCheer` | "You think of the thief's wrists, and the flint you demanded…" / "You remember your own voice joining the crowd for the king…" |

**PASS — the chapter plays its six phases in §1.1's order and hands the run to the hospital in the same program**
(`ending from 14564` is the entry's own frame arithmetic: the card's write + `CARD_HOLD`). **The three town triggers are
6–10 m late against §1.1** (theft −38.1 vs −32, tower −64.5 vs −55, thief −82.0 vs −72/−74): DEVIATION, the valley is
stretched like Path 1's corridor. **The glide carries him 156 m from the tower** (platform −106.6 → landing −262.5).

### 1.3 Path 3 — the monastery light → the card → the hospital

Seeded `{"choice":"monastery","scene":"p3","z":4}` (`logs/verify/shots/entry-p3/`, 44 stills):

| beat | §2.1 says | live HUD | drawn |
|---|---|---|---|
| the trail mouth | (0, 0.15, 4) | `f240 p3 trail phase1 z-9.2` · 4 s | "Singing. Far away. Voices braided into one rope of sound." |
| the chant line | z ≤ −90 | `f1920 p3 trail z-101.6` · 32 s | "The chant pulls you forward like a hand on your collar." |
| the gate | trigger (0,1,−166) | `f3120 p3 gate phase2 z-166.0` · 52 s | "The gate stands open. The courtyard is empty." |
| the watchman | §5.3's four rows | `f3600 p3 watch z-166.0` · 60 s | "Peace, traveler. Few find this gate who are not already looking for it." |
| he steps aside | — | `f3840 p3 monkStep z-166.0` · 64 s | the answer to the first question |
| the pilgrim | — | `p3 pilgrim` between 76 s and 80 s | "I walked three winters to reach this gate…" |
| the courtyard free | `p3.gate`, `p3.pilgrim` | `f4800 p3 free phase2 z-166.0` · 80 s | "You kneel beside them and say nothing at all — only stay." |
| the door | (0,1.4,−180.8), 3 m | `f5520 p3 nave phase2 z-179.8` · 92 s | "Every candle lit. Every pew bare…" |
| the nave | −182…−202 | `f6000 p3 nave phase3 z-182.8` · 100 s | "At the altar: one Icon. Gold, and light, and a face that has been expecting you." |
| the psalm starts | Icon, −194.8 | `f6240 p3 psalm phase4 z-193.5 whisper1 icon2.6` · 104 s | **PSALM 50** + "Have mercy upon me, O God…" |
| the three whispers | §2.2 | whisper2 `f6720` · 112 s, whisper3 `f7200` · 120 s, `miss0` throughout | the verse as his own after each |
| the storm | after verse 3 | `f7680 p3 psalm z-193.5 verse3 whisper3 icon0.4 chant-60` · 128 s | "The candles die at once. The chant stops mid-word." |
| verses 4–5 in the dark | — | `f8160 … verse4` · 136 s, `f8400 … verse5` · 140 s | "Cast me not away from thy presence…" |
| the dawn | — | `f8640 … verse5 icon5.0 chant-6` · 144 s | "The candles relight themselves. Of course they do." |
| the walk out | phase 6 | `f9120 p3 psalm phase6 z-194.4` · 152 s | "(Walk back out when you are ready.)" |
| the leave prompt | −180.8 | `f10080 p3 exit phase6 z-181.9` · 168 s | "Leave the church" |
| the card | §1.1 phase 6 | `f720 p3 exit phase6 z-181.9 verse5 whisper3 icon5.0` (hand-off run, 12 s) | **PSALM 50 / PATH 3 — THE MONASTERY** |
| the hospital | §3.1 | `f60 end opening s3 choicemonastery srcsave denendDenialP3 (p3) mem2` (hand-off run, 16 s) | DOCTOR · "A trucker found you on the shoulder…" |

**PASS — Path 3 plays §2.1 whole and hands to the hospital in the same program**; the psalm is read, whispered and
heard, never sung (3 whispers, 0 misses), and the tribulation is scripted after the third verse, not caused by a miss.
**DEVIATION:** the door interactable sits at z −180.8 as §2.1's build column asks, and the psalm begins at z −193.5,
1.3 m inside the Icon's 1.4 m box.

### 1.4 A relaunch onto a slot whose scene is already `ending`

```
$ cp /tmp/enara-seeds/ending.json ~/.raea/enara/enara.v2.json     # {"v":2,"scene":"ending","choice":"babel",…}
$ raea play compositions/enara.tsx --offscreen --input-script logs/verify/ending-relaunch-script.json … --seconds 90
shots/entry-ending/005.png   boot: save v2 sceneending prayer8 heal1 z-46.0 choicebabel · /Users/eliaa/.raea/enara/enara.v2.json
                             saveon fade0.00 gaze 0.2,1.4,-1.7 · entry: chapter-  (no chapter, no forest)
```

**PASS — a slot that says `scene: "ending"` boots straight into the ward, with no forest and no chapter behind it.** The
entry's HUD reads `chapter-` and the ending's own HUD walks `opening → denial → remember → ask` (gaze `0.2,1.4,-1.7` →
`-1.3,1.9,-3.2` → `0.6,1.4,-0.9`), the denial `endDenialP2` for `choicebabel`, and the ask with its three rows. 13
stills, `logs/verify/shots/entry-ending/`.



---

## 2. The spec's text, audited against the build

Three mechanical diffs: Path 1 (`lines-audit.mjs`), Paths 2, 3 and the Ending (`lines-audit-23.mjs`, written for this
pass). Sources: `handoffs/path1-content.md` §4.2–§4.14 and `handoffs/paths23-content.md` §1.2, §2.2, §3.2.

```
$ node tools/verify/lines-audit.mjs --json logs/verify/lines-audit-p1-3684c01.json
{"spec":108,"build":108,"missing":0,"extra":0,"textDiffs":0,"speakerDiffs":0,"specUnsaid":0,"invented":0,"renamed":0}
```

**PASS — Path 1 says the handoff's 108 lines, word for word, under the handoff's keys.** 108 spec keys, 108 in the build,
0 missing, 0 invented, 0 reworded, 0 wrong speakers, 0 said under another key. This is the fix for the 78-unsaid /
37-invented finding that stood against `1dbf8f7`; it is now the cleanest of the four tables.

```
$ node tools/verify/lines-audit-23.mjs --json logs/verify/lines-audit-23-3684c01.json
{"path2":{"spec":54,"build":55,"missing":0,"invented":0,"reworded":5,"speaker":0,"unreached":0},
 "path3":{"spec":49,"build":50,"missing":0,"invented":0,"reworded":0,"speaker":0,"unreached":0},
 "ending":{"spec":27,"build":27,"missing":0,"invented":0,"reworded":0,"speaker":0,"unreached":0}}
```

| route | keys in the spec | keys in the build | missing | invented | reworded | wrong speaker | never reached |
|---|---|---|---|---|---|---|---|
| Path 1 (`components/path1-route.tsx`) | 108 | 108 | 0 | 0 | 0 | 0 | 0 |
| Path 2 (`components/path2-lines.ts`) | 54 | 55 | 0 | 0 | **5** | 0 | 0 |
| Path 3 (`components/path3-route.tsx`) | 49 | 50 | 0 | 0 | 0 | 0 | 0 |
| Ending (`components/ending-lines.ts`) | 27 | 27 | 0 | 0 | 0 | 0 | 0 |

**PASS — no line the spec gives is missing or invented anywhere.** Zero missing and zero invented in all four tables.

**The five Path 2 "rewords" are the spec's own [S] change, and they are the only difference.** `p2King1–5` carry their
language as a literal prefix in the handoff's table (`EN — Ten thousand hands…`); §1.2's note says to move it to the
small-caps tag slot "so the same string can be voiced", and `components/path2-lines.ts` keeps the five tags in `KING`
(`EN`, `LA`, `GR`, `RU`, `AR`) and the line clean. The audit prints them as diffs because it compares the line cell:

```
  REWORDED p2King1
    spec : EN — Ten thousand hands, one dream! We will storm the gates of Heaven and take our place by force!
    build: Ten thousand hands, one dream! We will storm the gates of Heaven and take our place by force!
```

**The one extra key per path is the card's title, which the spec puts in the card slot and not in a line table**
(`p2Card` "PATH 2 — BABEL", `p3Card` "PATH 3 — THE MONASTERY"). §1.1 names Path 2's card verbatim; Path 3's title is
mechanical, like Path 1's `p1CardChurchTitle`.

**PASS — every key is reachable.** The audit counts each key's appearances outside its own definition; no key in any of
the three modules is written and never named.

**PASS — the Ending walks §3.2's branch order.** `node tools/verify/ending-walk.mjs` on eleven save shapes: Path 3 tested
before Path 2, `endRemPsalm` over `endRemBlessing`, `endRes4` only on `forsaken`.

```
spec: 27 keys · missing none · extra none · unreached none · empty none
PASS: every branch matches §3.2
```

**Recorded, not a defect: the menu labels are the build's own.** The audits cover the 108/54/49/27 spoken keys; the
decision rows and interact chips are `p1Ui*` strings, checked against §5.1–§5.4 and §4.14 by eye in §1's stills (the
Devil's six rows and the idol's six rows are the spec's, read off frames 05 and 11).

---

## 3. Save

**PASS — `tools/verify/save.mjs` is 16/16 on this head.**

```
$ node tools/verify/save.mjs | tail -3
PASS  a broken file at the path reads as nothing: null
PASS  the boot line says the file did not parse: true
{"checks":16,"failed":0}
```

It covers: saving off until the entry enables it (and a boot line that says so), the v2 slot and its choice, a patch
merging, Path 1's §1.2 block round-tripping on disk, the Ending's keys surviving a write, Path 3's §0.3 block as
written, no temp file left behind, the card clearing the slot, v1 read as v2, and a broken file reading as nothing.

### C.1 Kill and relaunch, once per scene type

Each row is a live play killed with `SIGKILL` mid-scene (`tools/verify/relaunch.sh`), then a **fresh process** on
`compositions/enara.tsx` with no input: the boot line it prints is the read off disk.

| scene | slot at the kill | the relaunch's own HUD and boot line | verdict |
|---|---|---|---|
| **forest** | `{"choice":null,"scene":null,"z":-91.0,…}` | `pray8 miss0 heal1 phase3 z-91.0 choice-` · `boot: save v2 scene- prayer8 heal1 z-91.0 choice- …` | **PASS** — comes back to the junction, not the wreck; the slot is unchanged by the relaunch |
| **Path 1** (churchyard) | `scene:"p1", p1.phase 11, line "p1Abbot1", z -305` | `path1 phase11 line0 z-305.0` · `boot: save p1 phase11 flags5` | **FAIL — §F.3**: the phase resumes, the abbot's beat does not |
| **Path 1** (nave) | `p1.phase 10, z -300` | at 4 s `path1 phase10 line0 z-300.0`; at 18 s `path1 phase10 line0 z-328.0` with `w` held · `boot: save p1 phase10 flags2` | **FAIL — §F.3**: the Icon prompt never appears; he walks the nave to its end (−328) and nothing fires |
| **Path 2** (the coil) | `scene:"p2", p2.climb 1, y 28.1, z -118.5` | `f240 p2 climb phase2 x-8.9 y28.1 z-118.5 climb1` · `boot: save v2 scenep2 prayer8 heal1 z-118.5 choicebabel` | **PASS** — back on the ramp at the height he left, the mark kept |
| **Path 3** (the gate) | `scene:"p3", p3.gate true, z -166.0` | `f240 p3 free phase2 z-166.0 verse0 whisper0` · `boot: choice monastery gate1 pilgrim0 verse0 dawn0 z-166.0 — wall open` | **PASS** — the courtyard, past the monk's questions, with the pilgrim still ahead |
| **ending** | `scene:"ending"` (written by the card) | `saveon fade0.00 …` · `boot: save v2 sceneending prayer8 heal1 z-46.0 choicebabel` | **PASS** — the ward from frame 0, no forest and no chapter behind it (§1.4) |

The Path-1 rows are the finding, not a test error: `components/path1-route.tsx:538–555` restores `phase`, flags, route and
`prayerLocked` and never the `beat`, and every phase from 4 on opens its next action on a named beat (`cov1`, `montage`,
`woman`, `nave`/`toIcon`, `abbot`, `dark`). Phases 1–3 and 6–9 re-derive their beats from position and so resume; phases
4, 5, 7, 10, 11 and 12 do not. The Path-1 row at the churchyard is a real kill at phase 11; the nave row is a real save
(the block the game writes at nave entry) reloaded by a fresh process, because reaching phase 10 live takes six minutes.



---

## 4. Frame cost — three 60 s runs, offscreen, one at a time

**This session has no display.** Every run this shell starts reports `"window": null` — the engine is presenting
offscreen. So no number below is a windowed measurement, and none is presented as one. What they are is the engine's own
60 s accounting of its work per frame, which is the part that a window would not change:

| route (what the 60 s covers) | run | stepped | presented fps | p50 work | p99 | p999 | load at start | window |
|---|---|---|---|---|---|---|---|---|
| **Path 1** — the corridor from z 6, the angel's zone, the walk toward the Devil | 60 s · 1280×720 · `--no-vsync` · `compositions/path1.tsx` | 3 560 | 151.4 | **6.15 ms** | 11.04 | 13.94 | 2.66 | null |
| **Path 2** — the town from z 8 through the beggar's beat | 60 s · 1280×720 · `--no-vsync` · `compositions/path2.tsx` | 3 571 | 98.4 | **11.41 ms** | 18.90 | 35.57 | 3.72 | null |
| **Path 3** — the trail from z 4 toward the gate | 60 s · 1280×720 · `--no-vsync` · `compositions/path3.tsx` | 3 576 | **37.1** | **30.20 ms** | 50.95 | 74.15 | 3.39 | null |

Raw JSON: `logs/verify/fps-path1.json`, `fps-path2.json`, `fps-path3.json`; the load average taken immediately before
each run is in `logs/verify/fps-path<n>-load.txt`. Each run started with `pgrep -f 'bin/raea (render|play)'` printing
nothing.

Read them for the work, not the rate: `presented_fps` with no vsync and no display is "nothing capped it". The honest
comparison is p50 work against the 16.7 ms a 60 Hz frame allows at 720p:

- **Path 1 (6.2 ms) and Path 2 (11.4 ms) leave 5–10 ms of headroom** — the corridor and the valley are not the
  frame-cost problem.
- **Path 3 (30.2 ms) is over the 16.7 ms budget by 1.8×**, with p99 51 ms. Whatever else is true of the monastery, its
  trail cannot hold 60 fps at 720p on this Air today; a windowed run should be expected to sit in the 30–45 fps band, and
  the light pass (OPEN-19) — more lights per space — will make it heavier, not lighter.
- For the whole entry (forest + chapter in one program), the same engine accounting on the live plays is p50 **19.0 ms**
  (idol, 50.9 presented fps), **27.0 ms** (babel, 34.2) and **42.8 ms** (monastery, 22.8) — the forest and the chapter
  together, which is what a player actually runs.

**UNTESTED — a windowed number.** It needs Elia's display; nothing in this shell can produce one (§0).

---

## 5. Every other composition still says saving is off, and the slot is untouched

`sh tools/verify/saving-off.sh` seeds the slot with a known block, plays each composition for 8 s offscreen with the HUD
on, and hashes the slot before and after every run:

```
slot before 2bc3241b4e9ee3857488f6be702e7d0c75fbfd946a63309555495d207839abd5
start               slot unchanged  size 1236885
forest-limp         slot unchanged  size 1204256
path1               slot unchanged  size 1080161
path2               slot unchanged  size 1202682
path3               slot unchanged  size 1125626
ending              slot unchanged  size 1231161
verify-save-probe   slot unchanged  size  167345
zz-min              slot unchanged  size   52498
verify-forest-debug slot unchanged  size 1166494
slot after  2bc3241b4e9ee3857488f6be702e7d0c75fbfd946a63309555495d207839abd5
```

**PASS — nine compositions, nine unchanged slots.** Where the composition draws its own HUD, it says so on the frame:

```
start.png    pray0 miss0 heal0 phase1 z4.6 choice- prompt- qmedium
             boot: save off — this composition is not the playable entry (compositions/enara.tsx is)
path3.png    f300 p3 trail phase1 z4.0 x0.0 verse0 miss0 whisper0 icon2.0 chant-26 flag- qmedium
             boot: save off — this composition is not the playable entry (compositions/enara.tsx is)
ending.png   saveoff fade0.00 gaze 0.2,1.4,-1.7
             boot: save off — this composition is not the playable entry (compositions/enara.tsx is)
```

`path1.tsx`, `path2.tsx` and `forest-limp.tsx` ship with `debug: false`, so they have no line to read — their evidence is
the hash. **`verify-forest-debug.tsx` is the exception and it is a real one (§F.3)**: it calls `enableSave()` and its HUD
reads the player's slot —

```
verify-forest-debug.png   pray8 miss0 heal1 phase4 z-79.0 choiceidol
                          boot: save v2 scene- prayer8 heal1 z-40.0 choiceidol · /Users/eliaa/.raea/enara/enara.v2.json
```

— the `z-40.0 choiceidol` is the block the sweep had just seeded, read off disk by an instrument composition. Its own
8 s run wrote nothing (its first checkpoint had not fired), but the store is on.



---



---

## 6. Defects, worst first

Nothing here was fixed: this pass reports. Each names whether it blocks the release.

**Verdict: the game is playable end to end on `3684c01` — and two defects block calling it finished.** F1 costs Path 2
a fifth of its text (the whole town) when it is entered the way a player enters it; F2 makes a save inside Path 1's
second half a dead end. The other five are real but not ship-stopping.

### F1 — **BLOCKING.** Paths 2 and 3 open on the forest's own save, so Path 2 loses its whole town

`components/path2-route.tsx:190–193` (`savedP2`) takes any slot whose `choice` is `babel` as Path 2's checkpoint, and the
forest writes exactly that slot at the junction (`{"choice":"babel","scene":null,"z":-93.4,…}`). `components/path3-route.tsx:241–247`
(`readSave`) does the same for `monastery`. Path 1 is immune because `components/path1-save.ts:22–25` also demands
`block.scene === "p1"`.

Consequence, measured on the shipping entry: the first frame Path 2 owns is already at **z −88**, the beggar has never
spoken, the theft has not happened, the tower has not been seen:

```
shots/babel/01-town-beggar.png   f435 p2 thief phase1 x0.0 y0.0 z-88.0 climb0 beg- fli- kin- gap0 sky0.00 …
```

So **15 of Path 2's 55 keys never play from the forest** (`p2TownEntry`, the eleven beggar lines, `p2FlintTaken`,
`p2TowerSight1/2`), the beggar's decision cannot be made (`p2.beggar` stays null, so `endDenialP2`'s
`endRemBeggarGive` can never fire), and §1.1's phases 1 `town` is a spawn point rather than a walk. Seeded at `z 8` the
same entry plays all of it (§1.2), which is how the table above was got. Path 3 has the same shape: the trail starts at
z −93.4, skips `p3Trail1` and 97 m of §2.1's 170 m walk.

**Blocks the release: yes** — a player who takes the middle light never sees the beggar, the theft or the tower.

Owner: Paths 2 and 3 (`savedP2`, `readSave`) — one condition each (`save.scene === "p2"` / `"p3"`), the same guard
`path1-save.ts` already has.

### F2 — **BLOCKING for the resume claim.** Path 1 resumes into a phase that never moves

`components/path1-route.tsx:538–555` restores `phase`, `flags`, `prayerLocked`, `ending`, `route` — and not `beat`.
Every phase from 4 onward waits on a named beat before it does anything (`4: cov1`, `5: montage`, `7: woman`,
`10: nave` then `toIcon`, `11: abbot`, `12: dark`), so a resume there stands still for ever.

Measured, two ways: a real kill at the churchyard (`p1.phase 11`) comes back `path1 phase11 line0 z-305.0` — the abbot's
beat never starts; and the nave's own checkpoint (`p1.phase 10, z -300`) reloaded comes back `path1 phase10 line0
z-300.0`, and with `w` held for 18 s the player walks the whole nave to its end (`z-328.0`) with no Icon prompt ever
appearing — the prompt is gated on `beat === "toIcon"` (`:955–964`). Phases 1–3 and 6–9 resume because their beats are
re-derived from position. §C.1's table.

**Blocks the release: yes** — "quit and come back" is a shipped promise, and half of Path 1 does not keep it.

Owner: Path 1's `resume()` — set the beat each phase opens on (`4: "cov1"`, `5: "montage"`, `7: "woman"`,
`10: "nave"`, `11: "abbot"`, `12: "dark"`), exactly as `path2-route.tsx:214–260` already does.

### F3 — A second composition turns the save on, against the entry's own claim

`compositions/enara.tsx:4` says it "is also the one place that turns the save on"; `compositions/verify-forest-debug.tsx:9`
calls `enableSave()` too. That is an instrument, and its comment says so — but it is a composition under `compositions/`,
it mounts the shipped `ForestLimp`, and the forest writes the slot at the junction and at every prayer, so a run of it
reads and writes the player's save. §5 records what the sweep of every other composition shows (the slot's sha256 before
and after); this file is the one that is not "save off".

**Blocks the release: no** — a debug composition, but it is the one thing the crew's save story says cannot exist.

Owner: the instrument (either make it read-only, or move it out of `compositions/`), or the comment in
`compositions/enara.tsx` to name the exception.

### F4 — A Path 2 run that is finished but was quit before the card can never reach the hospital

`components/path2-route.tsx:214–217`: `if (p2.glided) return { …phase 6, beat: "card", card: 1, endT: 0… }`, and `step`'s
card branch (`:431–434`) returns before any `checkpoint("ending")`. The landing's own checkpoint (`:619`) writes
`scene: "p2"` with `glided: true`; a player who quits in the two seconds between the landing and the card comes back to a
card that never writes `scene: "ending"`, so the entry never hands the run on and the hospital is unreachable from that
save. Every other Path 2 resume works (§C.1).

**Blocks the release: no** — a two-second window, and the card is the path's last beat anyway.

Owner: Path 2's card branch — write the ending scene (or re-run `then === "card"`) when it is entered from a save.

### F5 — A beat's own line is late by one line at the Woman of Light

`components/path1-route.tsx:855–861` freezes and starts the Woman's deck when z ≤ −186, but `playDeck` only starts a line
`if (!g.subtitle)` (`:574–576`), and the fourth chatter line was still up (`p1OldChat3`, "Are you tired? You look
tired…"). The still `shots/idol/16-woman-woman.png` therefore reads `path1 phase7 woman line0 z-186.0` over **the old
man's** subtitle, and `p1Woman1` begins about a second later. Small, but it is the beat at which §7.1's figure is meant to
speak, and a reviewer reading the still sees the wrong speaker under it.

**Blocks the release: no** — cosmetic, one line late.

Owner: Path 1's phase 7 entry — cut the chatter subtitle when the Woman's deck opens.

### F6 — Path 2's boot line describes the run's own writes

`components/path2-route.tsx:271` computes `bootLine()` on the first draw of the chapter, which is after the forest has
already written the junction slot; a **fresh** Path 2 therefore prints

```
shots/entry-p2/004.png   boot: save v2 scenep2 prayer8 heal1 z8.0 choicebabel · /Users/eliaa/.raea/enara/enara.v2.json
```

for a run that read no save at all (the seeded run) and, from the forest, `boot: save v2 scene- prayer8 heal1 z-93.4
choicebabel` (the forest's slot) for a run that then started at −88 (F1). The line is the one instrument the save story
rests on; it should say what this process read at boot, not what it has since written.

**Blocks the release: no** — it is the instrument's honesty, not the game's.

Owner: Path 2's `boot()` — capture the read before the first checkpoint, as `path1-route.tsx:1127–1134` does.

### F7 — Path 3's save reader has an unreachable branch

`components/path3-route.tsx:295–302`: `if (!p3.dawn && (p3.verse ?? 0) === 0)` returns the courtyard once, and the second
identical test after `const nave` can never be reached with a different answer, so the `phase: 3, beat: "nave"` state is
dead code: a save made past the two encounters but before the psalm always resumes at the door (`z -188`) instead of in
the nave. Harmless today (the door is two metres away) but it means the "nave entry" checkpoint's own state is never the
one restored.

**Blocks the release: no** — dead code, no player-visible effect today.

Owner: Path 3's `resumed()`.

### F8 — the pass's not-defects, recorded so they are not re-opened

- **Path 1's corridor is 313 m and Path 2's valley is stretched 6–10 m** against §3.2/§1.1 (§1.1, §1.2). Recorded since
  OPEN-9 as the build's deliberate metres; the order and the beats are intact.
- **Path 2's glide carries him 156 m from the tower** (platform −106.6 → landing −262.5). §1.1 only says "landing
  (`y ≤ groundAt`)"; the distance is the glide's own physics.
- **Luma is not re-measured in this pass.** Every still in this file predates the light pass (OPEN-19, target 0.16–0.22),
  so no number here is an exposure standard; the earlier 0.11–0.13 figures are retired with the look.
- **The mix has not been heard** (no audio pass can be made by a still), and **no human has played any of it** — these
  runs are scripted hands (§"What this pass does not prove").



---

## What this pass does not prove

1. **The mix has never been heard.** No still can hear a cue; audio-only passes evaluate once. Path 1's bells, the
   church's hymn and the babble are in the code and on the fold, not in anyone's ears.
2. **No human has played any of it.** Every run here is a scripted hand with the route's own keys. Feel — the limp's
   weight, whether the prayer window is long enough, whether the Devil's menu can be read in time — is untested.
3. **Windowed frame cost.** This shell has no display (`window: null` everywhere), so §4 is offscreen work only.
4. **The look.** Every frame quoted is the pre-light-pass exposure (§ above); the light pass changes every one of them.
5. **Path 1's phase-4/5/7/11/12 resumes at the keyboard.** §F.2 proves the mechanism at phase 10 (nave) and observes the
   same silence at phase 11 after a real kill; phases 4, 5, 7 and 12 are the same code path, read rather than played.
6. **The 60 s numbers under the light pass.** The lighting thread is adding lights to the same scenes; §4's p50 values
   will move, and Path 3's 30.2 ms will move up.
