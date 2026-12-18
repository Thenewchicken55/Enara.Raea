# OPEN-16 — final verification

**Branch** `final-verify`, worktree `~/.capy/worktrees/jam_01MA4WWH57WZK07KKSJJQ69F9Y/final-verify`, cut from
`origin/main` at `3684c01` ("The entry mounts the Ending: Paths 2 and 3 hand off to the hospital in one program").
Nothing in this pass was measured in `/Users/eliaa/Code/Enara.Raea`.

**Commits** — see `git log final-verify` on top of `3684c01`: the harnesses (`tools/verify/playfold.mjs`, `play-shots.mjs`,
`lines-audit-23.mjs`, `relaunch.sh`, `saving-off.sh`, `run-plays.sh`, `hud-sheet.py`), the raw run logs under `logs/verify/`,
`docs/VERIFICATION.md` revised in place, and this report.

## Outcome

The game plays end to end on `3684c01`, and the document that says so is `docs/VERIFICATION.md`, one claim per line with
the command and the quoted frame behind it.

- **Four live plays** (1280×720, offscreen, scripted keys, HUD read off the pixels): Path 1 from the forest to its
  "The Church" card (33 stills), Path 2 as the entry starts it *and* from its own spawn (38 + 49 stills), Path 3 whole
  with its psalm and hand-off (44 + 5 stills), and a relaunch onto a `scene:"ending"` slot that boots into the ward (13).
- **Text**: Path 1 **108/108** keys verbatim (0 missing, 0 invented, 0 reworded, 0 wrong speaker); Path 2 54 spec keys +
  its card, 0 missing, 0 invented, the only difference the five §1.2-sanctioned language-tag moves; Path 3 49 + card,
  clean; Ending **27/27** and §3.2's branch order. No key in any table is unreachable. `save.mjs` **16/16**.
- **Save**: forest, Path 2 and Path 3 kill-and-relaunch resume correctly; Path 1 does not (below).
- **Cost** (60 s, `--no-vsync`, one at a time, `window: null`): Path 1 p50 **6.15 ms**, Path 2 **11.41 ms**, Path 3
  **30.20 ms** — the monastery is 1.8× over the 16.7 ms a 60 Hz frame allows.
- **Saving off**: nine compositions, nine byte-identical slots.

## The top five defects

1. **Paths 2 and 3 open on the forest's own save** (`savedP2`/`readSave` accept any slot with the matching `choice`).
   From the forest Path 2's first frame is `z -88.0` with `beg- fli-`: **15 of its 55 keys never play** (the town entry,
   the eleven beggar lines, the theft, the tower) and the beggar's flag can never be set. Path 3 loses `p3Trail1` and
   97 m of its trail. Two one-line guards fix both (`scene === "p2"` / `"p3"`, as `path1-save.ts` already does).
2. **Path 1 resumes into a phase that never moves** — `resume()` restores `phase` but not `beat`, and phases 4, 5, 7,
   10, 11 and 12 all wait on a named beat. Proven: a real kill at the churchyard comes back `path1 phase11 line0` with
   no abbot; the nave's checkpoint comes back `phase10 line0` and the player walks the nave to its end (z −328) with no
   Icon prompt ever appearing.
3. **`compositions/verify-forest-debug.tsx` calls `enableSave()`** — a second composition that reads the player's slot
   (HUD: `boot: save v2 … z-40.0 choiceidol`, the sweep's own seed) against the entry's claim that it is the only caller.
4. **A Path 2 save taken after the landing but before the card can never reach the hospital** (`beat: "card"` returns
   before `checkpoint("ending")`).
5. **The Woman of Light's beat opens over the old man's line** — `phase7 woman z-186.0` with `p1OldChat3` still on
   screen, so her first line is a second late and the still shows the wrong speaker.

## What remains unproven

- **The mix has never been heard.** No audio judgement exists anywhere in this pass.
- **No human has played it.** Every run is a scripted hand with the route's own keys.
- **Windowed frame cost.** This session has no display (`window: null` on every run), so every number is offscreen work.
- **Every still predates the light pass** (OPEN-19, mean luma 0.16–0.22, no flashing lights). No exposure number here is
  a standard, and Path 3's 30.2 ms will grow when its lights do.
- Path 1's phase-4/5/7/12 resumes are the same code path as the proven phase-10/11 ones but are read, not played.

## Verification left in the crew artifacts

`renders/OPEN-16/` — `idol/` (33), `babel-entry/` (38), `ch-babel/` (49), `entry-p2/` (49), `entry-p3/` (44),
`p3-handoff/` (5), `entry-ending/` (13), `saving-off/` (9), and the four relaunch frames. Raw JSON and the load stamps
are in the branch's `logs/verify/`.
