// The seam: the forest is played as it ships, its three lights take him, the junction's card holds long enough to read,
// and the chapter that light opened then runs in this same program.
//
// Two roots mount this component and nothing else — compositions/enara.tsx (the playable entry, the only caller of
// game-save.ts enableSave()) and compositions/start.tsx (a capture of the same walk, saving off). `registerRoot` is
// allowed once per program, so a chapter that is only a root of its own cannot be played from the fork at all; each
// chapter lives in components/<path>-route.tsx and is mounted here:
//   idol      components/path1-route.tsx · Path1Route
//   babel     components/path2-route.tsx · Path2Route
//   monastery components/path3-route.tsx · Path3Route
//
// What the slot holds is read through components/game-save.ts (loadSave), never through `globalThis.localStorage`: the
// page a composition runs on has no localStorage at all, and the same read carried the choice nowhere before.
//
// The choice this hands off on is the one the forest's own fold reports at the frame it reports it — not a disk poll and
// not the boot read — so a relaunch that comes back to the junction still walks into a light, and a recorded choice is
// never dropped: this reads the slot, the forest keeps writing it.
//
// Paths 2 and 3 end on their cards and write `scene: "ending"` from under them (handoffs/paths23-content.md §3.1), so
// the same program then hands the run on to the Ending: the chapter keeps the frame while its card is read and is
// retired under that card's fade, and components/ending-route.tsx's EndingRoute takes the frame at the same beat — never
// both trees at once, because a composition has one `Mix` and the chapter's is still in the tree. A relaunch onto a slot
// whose scene is already `ending` mounts the hospital from frame 0 and never draws the forest at all.
import { AbsoluteFill, Sequence, useCurrentFrame, useGameState, useInput, useVideoConfig } from "raea";
import { FPS, ForestLimp, playtest } from "./limp-game";
import { bootLine, loadSave } from "./game-save";
import { EndingRoute } from "./ending-route";
import { Path1Route } from "./path1-route";
import { Path2Route } from "./path2-route";
import { Path3Route } from "./path3-route";

export type Choice = "idol" | "babel" | "monastery";
export const CHOICES: readonly Choice[] = ["idol", "babel", "monastery"];

/** How long the junction holds after a light has taken him: the forest's own card (components/limp-game.tsx:477) reads
 *  before a chapter replaces it. */
export const HOLD = FPS * 7;

/** How long a chapter's own card holds before the hospital takes the run. Both paths write `scene: "ending"` as the card
 *  begins (§3.1), and the card is the last thing the chapter is allowed to show: two seconds of its own fade-in, then
 *  four and a half seconds of it fully up, then the fade below. */
export const CARD_HOLD = FPS * 8;

/** The fade the card goes out under. The Ending comes up out of its own black (ending-route.tsx's 1.8 s fade), so this
 *  only has to cover the cut. */
export const CARD_FADE = Math.round(FPS * 1.5);

export const CHAPTERS: Record<Choice, { name: string; module: string }> = {
  idol: { name: "PATH 1 — THE IDOL", module: "components/path1-route.tsx · Path1Route" },
  babel: { name: "PATH 2 — BABEL", module: "components/path2-route.tsx · Path2Route" },
  monastery: { name: "PATH 3 — THE MONASTERY", module: "components/path3-route.tsx · Path3Route" },
};

/** What the slot says, through the one store. Null before a light has taken him, when there is no store, and when
 *  saving is off for this run (a composition that is only a render). */
export function savedChoice(): Choice | null {
  const found = loadSave()?.choice as Choice | null | undefined;
  return found && CHOICES.includes(found) ? found : null;
}

// Read on the first frame, never at module load: the entry turns saving on after these imports have run, so a value
// taken at load would freeze `fresh()` into every readout for the whole program (components/limp-game.tsx:172).
let readChoice: Choice | null | undefined;
export const bootChoice = (): Choice | null => (readChoice === undefined ? (readChoice = savedChoice()) : readChoice);

/** The chapter the slot says he was inside when he quit (§0.3's `scene`): the entry boots there and not at the junction,
 *  so a quit inside a chapter comes back to the chapter. Null for a walk, an ending, or no slot at all. */
export function chapterInProgress(): Choice | null {
  const save = loadSave();
  if (!save || !save.choice || !CHOICES.includes(save.choice)) return null;
  const inChapter = save.scene === "p1" || save.scene === "p2" || save.scene === "p3";
  return inChapter ? save.choice : null;
}
let readChapter: Choice | null | undefined;
export const bootChapter = (): Choice | null => (readChapter === undefined ? (readChapter = chapterInProgress()) : readChapter);
let readText: string | null = null;
export const boot = (): string => (readText ??= bootLine());

/** A relaunch onto a slot whose scene is the Ending (§3.1): the hospital is the whole run, and there is no chapter to
 *  draw behind it. Read on the first draw, like the choice, because the entry turns saving on after its imports. */
export function endingPending(): boolean {
  return loadSave()?.scene === "ending";
}
let readEnding: boolean | undefined;
export const bootEnding = (): boolean => (readEnding === undefined ? (readEnding = endingPending()) : readEnding);

/** The slot's `scene`, polled at most twice a second: a chapter writes `scene: "ending"` from under its own card and
 *  the entry has no other way to see inside it. A read every frame would be a file read every frame. */
const POLL = 30;
let pollAt = Number.NEGATIVE_INFINITY;
let pollScene: string | null = null;
function sceneNow(frame: number): string | null {
  if (frame - pollAt < POLL) return pollScene;
  pollAt = frame;
  pollScene = loadSave()?.scene ?? null;
  return pollScene;
}

/** The frame the run turns into the Ending. Latched, because a frame can be drawn more than once (a scrub, a re-read)
 *  and the card's hold must not restart on the second draw. */
let cardAt: number | null = null;

/** The readout on a host that cannot pass a prop: `raea render` takes `--props`, `raea play` takes none, so a play gets
 *  its HUD from the environment (`ENARA_HUD=1`). Unset, every composition ships without a debug line on it. */
export function hudOn(): boolean {
  try {
    const b = (globalThis as { __raea_call?: (name: string, json: string) => string | undefined }).__raea_call;
    const out = b?.("host.env", JSON.stringify({ name: "ENARA_HUD" }));
    return out ? JSON.parse(out) === "1" : false;
  } catch {
    return false;
  }
}

/** One chapter, mounted where the fork hands over. Each route reads the composition's own `debug` for its HUD. */
function chapter(c: Choice) {
  if (c === "idol") return <Path1Route />;
  if (c === "babel") return <Path2Route />;
  return <Path3Route />;
}

export function EntryRun() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  // the pad beside the keys, for the readout only: what a gamepad is connected and holding this frame
  const input = useInput();
  const pad = input.gamepads?.[0];
  const padHeld = pad ? `${pad.buttons.join("+") || "-"}${pad.axes.LeftStickX ? ` L${(pad.axes.LeftStickX as number).toFixed(2)}` : ""}${pad.axes.LeftStickY ? ` V${(pad.axes.LeftStickY as number).toFixed(2)}` : ""}` : null;
  const props = defaultProps as { debug?: boolean; choice?: Choice | "" };
  const debug = Boolean(props.debug);
  /** A capture may name the chapter instead of walking to it: frames from 0, no forest. */
  const forced = props.choice && CHOICES.includes(props.choice) ? (props.choice as Choice) : null;
  // the forest's own fold, drawn by ForestLimp below out of the same step — one kept fold, two readers
  const s = useGameState(playtest.initial, playtest.step);
  const taken = s.phase === 5 && s.choice ? (s.choice as Choice) : null;
  /** A slot written from inside a chapter: the forest is behind him, so the chapter starts at frame 0. */
  const inside = bootChapter();
  /** A slot that already says the run is over: the hospital from frame 0, no forest walk at all. */
  const ended = bootEnding();
  const live = forced ?? inside ?? taken;
  /** The forest sets `endT` to the frame a light took him (components/limp-game.tsx:346), so the hold is measured from
   *  the beat itself and not from a wall clock or a guess. */
  const from = forced || inside ? 0 : s.endT + HOLD;
  const running = live !== null && frame >= from;
  const left = taken && !forced && !inside ? Math.max(0, from - frame) : 0;
  /** The chapter's card has written `scene: "ending"`: hold it, then hand the frame to the hospital in this program. */
  const scene = running ? sceneNow(frame) : null;
  if (running && cardAt === null && scene === "ending") cardAt = frame + CARD_HOLD;
  const endingFrom = ended ? 0 : cardAt;
  const inEnding = endingFrom !== null && frame >= endingFrom;
  const cardFade = endingFrom !== null && !inEnding ? Math.max(0, Math.min(1, (frame - (endingFrom - CARD_FADE)) / CARD_FADE)) : 0;

  return (
    <AbsoluteFill style={{ background: "#05070a" }}>
      {!running && !ended && <ForestLimp />}
      {/* the chapter runs to its card, and is retired at the frame the ending takes over: one `Mix` per tree
          (`Mix: a composition has one Mix … remove the extra <Mix>`), and the crossing is under the card's fade */}
      {running && live && !inEnding && <Sequence from={from}>{chapter(live)}</Sequence>}
      {endingFrom !== null && (
        <Sequence from={endingFrom}>
          <EndingRoute />
        </Sequence>
      )}
      {cardFade > 0 && <div style={{ position: "absolute", inset: 0, background: "#05060a", opacity: cardFade, pointerEvents: "none" }} />}
      {debug && (
        <div style={{ position: "absolute", right: 16, top: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.75)", textAlign: "right", lineHeight: 1.5 }}>
          <div>
            {`entry: chapter${live ?? "-"}${live ? ` from ${from}` : ""}${inside ? " (resumed)" : ""}${ended ? " (ended)" : ""} · forest phase${s.phase} z${s.z.toFixed(1)} choice${taken ?? "-"} · taken ${taken ? s.endT : "-"} hold ${HOLD}${left ? ` left ${left}` : ""}${running ? ` · running ${frame - from}` : ""}${endingFrom !== null ? ` · ending from ${endingFrom}${inEnding ? ` now ${frame - endingFrom}` : ""}` : ""}`}
          </div>
          <div>{`read: choice${bootChoice() ?? "-"}${forced ? " (forced)" : ""}${inside ? ` inside ${inside}` : ""} · scene${scene ?? (ended ? "ending" : "-")}${padHeld ? ` · pad0 ${padHeld}` : " · pad0 none"}`}</div>
          <div>{boot()}</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
