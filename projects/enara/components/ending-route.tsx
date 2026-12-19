// Enara — the Ending: the hospital, the denial, the remembered beats. Mountable (`EndingRoute`), so the entry can hand
// Paths 2 and 3 on to it in-process; compositions/ending.tsx only boots it.
//
// One fold, six beats (handoffs/paths23-content.md §3): the room coming into focus, the doctor's two lines, the denial,
// the remembered beats, the question with its three answers, and the resolution. Every word, in the spec's order, under
// the spec's keys: components/ending-lines.ts owns the table and the branch order, this file only walks it.
//
// What it reads: `choice` and `flags`, off the one slot through components/game-save.ts's loadSave() — never phase
// detail (§3.1). What it writes: nothing. The run is over; the slot is cleared at the close, which is the one deletion
// §0.3 keeps ("the game already deletes it at the end"). Saving stays off here unless the entry turned it on.
//
// There is no morality gate and no bad ending: the flags only colour what the doctor denies and what the man
// remembers. The resolution is the same for everyone except the one line `forsaken` adds.
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { padKeys } from "./gamepad";
import { Mix } from "raea/audio";
import { Hospital } from "./hospital";
import { LINES, OPTIONS, ANSWER_FLAGS, denialKey, denialPath, rememberedKeys, resolutionKeys, scene, type Choice, type LineKey, type Stage } from "./ending-lines";
import { bootLine, clearSave, loadSave, savingEnabled, type SaveV2 } from "./game-save";

export const FPS = 60;
export const WIDTH = 1280;
export const HEIGHT = 720;
/** Godot's dialogue rate: 26 ms a character, which at 60 fps is 1.56 frames a character. A key finishes the line early;
 *  holding it does not (the fold reads key edges). */
const FRAMES_PER_CHAR = 1.56;
const ADVANCE = ["e", "Enter", " ", "ArrowRight"];

type Where = "fadein" | "opening" | "denial" | "remember" | "ask" | "resolve" | "close";

/** Where the eyes are, beat by beat: the window on the left, the doctor on the right, the ceiling at the end. */
const GAZE: Record<Where, [number, number, number]> = {
  fadein: [0.22, 1.5, -1.2],
  opening: [0.16, 1.4, -1.7],
  denial: [0.24, 1.38, -1.5],
  remember: [-1.34, 1.92, -3.24],
  ask: [0.62, 1.4, -0.9],
  resolve: [-1.12, 1.98, -3.05],
  close: [-1.1, 1.52, -2.7],
};

interface Cue {
  key: LineKey;
  start: number;
  until: number;
}

interface Game {
  /** the stage being played, and the frame it began */
  i: number;
  at: number;
  line: Cue | null;
  ask: { start: number; picked: number | null; hover: number | null } | null;
  /** which of the three answers was given, or null */
  answer: number | null;
  /** the eyes, easing to the beat's own look */
  gaze: [number, number, number];
  /** black over the frame: 1 at boot, and 1 again at the close */
  fade: number;
  closing: boolean;
  closeT: number;
  flags: Record<string, true>;
  choice: Choice | null;
  src: "forced" | "save" | "none";
  cleared: boolean;
  /** the keys held last frame, so a held key advances one line and not every line */
  prevKeys: string[];
}

/** What the ending reads off the slot: `choice` and every flag, nothing else (§3.1). */
function fromSave(save: SaveV2 | null): { choice: Choice | null; flags: Record<string, true>; src: Game["src"] } {
  if (!save) return { choice: null, flags: {}, src: "none" };
  return { choice: save.choice, flags: save.flags ?? {}, src: "save" };
}

/** The read once, at boot. A forced choice (a capture, a test) never touches the slot. */
function boot(forced: { choice?: Choice | null; flags?: string[] } | null): { choice: Choice | null; flags: Record<string, true>; src: Game["src"] } {
  if (forced && (forced.choice !== undefined || forced.flags)) {
    const flags: Record<string, true> = {};
    for (const f of forced.flags ?? []) if (f) flags[f] = true;
    return { choice: forced.choice ?? null, flags, src: "forced" };
  }
  return fromSave(loadSave());
}

/**
 * The read once, on the first draw and not at module load. components/entry.tsx mounts this component inside the one
 * program that turns saving on (compositions/enara.tsx calls enableSave() after its imports have run), so a read taken
 * at load sees no slot at all and would paint the generic Path-1 denial over Path 3's flags.
 */
let booted: ReturnType<typeof boot> | null = null;
const readOnce = (): ReturnType<typeof boot> => (booted ??= boot(null));

/**
 * One initial state per boot read, kept on the module: `useGameState` folds from the state's identity, so handing it a
 * fresh object each render would refold the whole scene every frame.
 */
const STARTS = new Map<string, Game>();
function initialFor(key: string, make: () => Game): Game {
  const found = STARTS.get(key);
  if (found) return found;
  const made = make();
  STARTS.set(key, made);
  return made;
}
/** The line the HUD prints under the state: what the store is, in game-save.ts's own words. Also on the first draw,
 *  for the same reason as the read above — at module load the entry has not turned saving on yet. */
let bootedText: string | null = null;
const bootWord = (): string => (bootedText ??= bootLine());

/** The first state. The script is built from the flags once — the beats cannot change mid-scene. */
export function initialGame(choice: Choice | null, flags: Record<string, true>, src: Game["src"]): Game {
  return { i: 0, at: 0, line: null, ask: null, answer: null, gaze: [...GAZE.fadein], fade: 1, closing: false, closeT: -1, flags, choice, src, cleared: false, prevKeys: [] };
}

/**
 * The scene's stages, from the flags, built once per flag set. The fold calls this every frame, so the table is
 * memoised by the flags' own key: the same save always walks the same script.
 */
const SCRIPTS = new Map<string, Stage[]>();
export const stagesFor = (flags: Record<string, true>): Stage[] => {
  const key = Object.keys(flags).sort().join(",");
  const found = SCRIPTS.get(key);
  if (found) return found;
  const made = scene(flags);
  SCRIPTS.set(key, made);
  return made;
};

function advanceKey(keys: string[]): boolean {
  return keys.some((k) => ADVANCE.includes(k));
}

/**
 * The fold: advance the current stage, ease the eyes, breathe, and (at the end) close. `forced` is only ever a
 * capture's auto-answer — a person's own answer comes off the keys or the pointer.
 */
export function step(s: Game, input: FrameInput, frame: number): Game {
  // the gamepad folded beside the keyboard: one keys list, one fold (components/gamepad.ts)
  const keys = padKeys(input);
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  const held = { prevKeys: keys };
  const stages = stagesFor(s.flags);
  let { i, at, line, ask, answer, gaze, fade, closing, closeT, cleared } = s;

  // the room comes up out of black over 1.8 s
  if (!closing && fade > 0) fade = Math.max(0, fade - 1 / (1.8 * FPS));

  // the eyes ease toward the beat's look, never snapping
  const where = (stages[Math.min(i, stages.length - 1)]?.where ?? "close") as Where;
  const want = GAZE[where];
  gaze = [gaze[0] + (want[0] - gaze[0]) * 0.035, gaze[1] + (want[1] - gaze[1]) * 0.035, gaze[2] + (want[2] - gaze[2]) * 0.035];

  // the closing fade, once the last beat is spent
  if (closing) {
    if (closeT < 0) closeT = frame;
    fade = Math.min(1, (frame - closeT) / (2.5 * FPS));
    return { ...s, ...held, i, at, line: null, ask: null, answer, gaze, fade, closing, closeT, cleared };
  }

  if (i >= stages.length) {
    // the slot goes where the game has always cleared it: at the very end, and only if saving is on
    if (!cleared) {
      if (savingEnabled()) clearSave();
      cleared = true;
    }
    return { ...s, ...held, i, at, line: null, ask: null, answer, gaze, fade, closing: true, closeT: frame, cleared };
  }

  const stage = stages[i];
  const done = (nextAt: number): Game => {
    const next = i + 1;
    return { ...s, ...held, i: next, at: nextAt, line: null, ask: null, answer, gaze, fade, closing: false, closeT, cleared };
  };

  if (stage.kind === "ask") {
    if (!ask) ask = { start: frame, picked: null, hover: null };
    if (ask.picked === null) {
      // the choice keys step a highlight and Enter takes it — the way Path 1's menus read the same keys
      if (pressed.includes("ArrowUp")) ask = { ...ask, hover: Math.max(0, (ask.hover ?? 0) - 1) };
      if (pressed.includes("ArrowDown")) ask = { ...ask, hover: Math.min(OPTIONS.length - 1, (ask.hover ?? -1) + 1) };
      const hit = ["1", "2", "3"].findIndex((k) => pressed.includes(k));
      let picked: number | null = hit >= 0 ? hit : null;
      if (picked === null && pressed.includes("Enter") && ask.hover !== null) picked = ask.hover;
      if (picked === null && input.pointer?.down) {
        // the rows stand at bottom 96 + (n − 1 − i) × 52; the pointer counts up from the bottom of the frame
        const n = OPTIONS.length;
        const up = HEIGHT - input.pointer.y;
        for (let r = 0; r < n; r++) {
          const base = 96 + (n - 1 - r) * 52;
          if (up >= base - 10 && up < base + 42 && input.pointer.x > 200 && input.pointer.x < 1080) picked = r;
        }
      }
      if (picked === null) {
        const forcedAnswer = (globalThis as { __endingAnswer?: { at: number; pick: number } }).__endingAnswer;
        if (forcedAnswer && frame - ask.start >= forcedAnswer.at) picked = forcedAnswer.pick;
      }
      if (picked === null) {
        // the question waits: there is no timer on it, and nothing closes it but an answer
        return { ...s, ...held, i, at, line: null, ask, answer, gaze, fade, closing, closeT, cleared };
      }
      const chosen = picked;
      const flag = ANSWER_FLAGS[chosen];
      const flags = { ...s.flags, [flag]: true };
      return { ...s, ...held, i, at, line: null, ask: { ...ask, picked: chosen }, answer: chosen, flags, gaze, fade, closing, closeT, cleared };
    }
    const until = ask.start + stage.hold;
    if (frame >= until || advanceKey(pressed)) return done(frame);
    return { ...s, ...held, i, at, line: null, ask, answer, gaze, fade, closing, closeT, cleared };
  }

  if (stage.kind === "line") {
    if (!line) line = { key: stage.key, start: frame, until: frame + stage.hold };
    if (frame >= line.until || advanceKey(pressed)) return done(frame);
    return { ...s, ...held, i, at, line, ask: null, answer, gaze, fade, closing, closeT, cleared };
  }

  // a pause: the room, with no words on it
  if (frame >= at + stage.hold || advanceKey(pressed)) return done(frame);
  return { ...s, ...held, i, at, line: null, ask: null, answer, gaze, fade, closing, closeT, cleared };
}

const SERIF = "Enara Serif";
const SANS = "Enara Sans";
const BODY = "#e7dfcd";
const LIT = "#d9b978";

function Faces() {
  return (
    <style>{`
      @font-face { font-family: "Enara Serif"; src: url(${staticFile("fonts/eb-garamond-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-700-normal.woff2")}) format("woff2"); font-weight: 700; }
    `}</style>
  );
}

/** The words: the speaker row, the body typing at the Godot rate, and the question's three rows under it. */
function Words({ s, frame }: { s: Game; frame: number }) {
  const ask = s.ask;
  const shown = s.line ? LINES[s.line.key] : null;
  const start = s.line ? s.line.start : frame;
  const typed = shown ? Math.min(shown.text.length, Math.max(0, Math.floor((frame - start) / FRAMES_PER_CHAR))) : 0;
  const rows = ask ? OPTIONS.length : 0;
  const askText = ask ? LINES.endAsk : null;
  const askTyped = askText ? Math.min(askText.text.length, Math.max(0, Math.floor((frame - (ask?.start ?? frame)) / FRAMES_PER_CHAR))) : 0;

  return (
    <>
      {(shown || ask) && (
        <div data-allow-overlap style={{ position: "absolute", left: 0, right: 0, bottom: 96 + (ask ? rows * 52 + 26 : 0), display: "flex", justifyContent: "center", padding: "0 120px" }}>
          <div
            style={{
              width: 860,
              textAlign: "center",
              fontFamily: SERIF,
              fontSize: 33,
              lineHeight: 1.38,
              letterSpacing: 0.4,
              color: BODY,
              textShadow: "0 2px 26px rgba(0,0,0,0.92), 0 0 2px rgba(0,0,0,0.85)",
            }}
          >
            {shown?.who && <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, textTransform: "uppercase", color: LIT, marginBottom: 10 }}>{shown.who}</div>}
            {shown ? shown.text.slice(0, typed) : askText?.text.slice(0, askTyped)}
          </div>
        </div>
      )}
      {ask &&
        OPTIONS.map((o, i) => {
          const picked = ask.picked === i;
          const hover = ask.picked === null && ask.hover === i;
          const dim = ask.picked !== null && !picked;
          return (
            <div
              key={o}
              style={{
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                width: 860,
                bottom: 96 + (OPTIONS.length - 1 - i) * 52,
                display: "flex",
                gap: 12,
                alignItems: "baseline",
                opacity: dim ? 0.32 : picked || hover ? 1 : 0.84,
              }}
            >
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 20, color: LIT, width: 26 }}>{i + 1}.</div>
              <div style={{ fontFamily: SERIF, fontSize: 27, color: picked || hover ? "#f3ecdc" : BODY, letterSpacing: 0.3 }}>{LINES[o].text}</div>
            </div>
          );
        })}
    </>
  );
}

export interface EndingRouteProps {
  debug?: boolean;
}

export function EndingRoute({ debug = false }: EndingRouteProps) {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const props = defaultProps as {
    debug?: boolean;
    choice?: Choice | "";
    flags?: string[];
    answer?: number | null;
    flat?: boolean;
    quality?: "low" | "medium" | "high";
  };
  const dbg = debug || Boolean(props.debug);
  /** A capture names the shape it wants; the playable entry passes `choice: ""`, which is not a shape but an absence.
   *  Read as forced, it would paint the generic Path-1 denial over the slot the run just wrote. */
  const forced = props.choice ? { choice: props.choice as Choice, flags: props.flags } : null;
  // the read happens once per boot shape: a save read every frame would be a file read every frame
  const key = forced ? `forced:${forced.choice}:${(forced.flags ?? []).join(",")}` : `save:${readOnce().src}`;
  const start = initialFor(key, () => {
    const read = forced ? boot(forced) : readOnce();
    return initialGame(read.choice, read.flags, read.src);
  });

  // a capture's auto-answer, planted before the first step so the fold sees it from frame 0
  const auto = typeof props.answer === "number" ? props.answer : null;
  (globalThis as { __endingAnswer?: { at: number; pick: number } }).__endingAnswer = auto === null ? undefined : { at: 2.0 * FPS, pick: Math.max(0, Math.min(2, auto)) };

  const s = useGameState(start, step);

  const breath = 0.5 + 0.5 * Math.sin((2 * Math.PI * frame) / (FPS * 4.2));
  const morning = Math.max(0.25, Math.min(1, 0.58 + 0.42 * (frame / (FPS * 70))));
  const lamp = Math.max(0.12, 0.58 - 0.3 * Math.min(1, frame / (FPS * 80)));
  const stage = stagesFor(s.flags)[Math.min(s.i, stagesFor(s.flags).length - 1)];
  const memories = rememberedKeys(s.flags);
  const res = resolutionKeys(s.flags);
  const denial = denialKey(s.flags);
  const where = stage?.where ?? "close";
  const look = GAZE[where];

  return (
    <AbsoluteFill style={{ background: "#06070a", overflow: "hidden" }}>
      <Faces />
      <Hospital gaze={s.gaze} frame={frame} breath={breath} morning={morning} lamp={lamp} flat={Boolean(props.flat)} quality={props.quality} />

      {/* the room's own vignette: the morning is at the window, and the rest of the ward is shadow */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 52% 46%, rgba(0,0,0,0) 34%, rgba(0,0,0,0.4) 76%, rgba(0,0,0,0.72) 100%)" }} />

      {/* the ward's hum, and the hymn it does not quite become */}
      <Audio src={staticFile("audio/hum.wav")} loop volume={0.5} gainDb={-17} />
      <Audio src={staticFile("audio/hymn.ogg")} loop volume={0.5} gainDb={-27} />

      <Words s={s} frame={frame} />

      {/* the black the room comes up out of, and the black it goes back into */}
      <div style={{ position: "absolute", inset: 0, background: "#05060a", opacity: s.fade, pointerEvents: "none" }} />

      <Mix lufs={-14} ceiling={-1.5} />
      {dbg && (
        <div style={{ position: "absolute", left: 16, bottom: 8, fontFamily: "monospace", fontSize: 13, lineHeight: 1.35, color: "rgba(214,208,192,0.82)", letterSpacing: 0.4 }}>
          <div>
            {`f${frame} end ${s.closing ? "close" : where} s${s.i} choice${s.choice ?? "-"} src${s.src} den${denial} (${denialPath(s.flags)}) mem${memories.length} res${res.length} line${s.line?.key ?? "-"} pick${s.answer ?? "-"} flag${Object.keys(s.flags).join(",") || "-"}`}
          </div>
          <div>{`save${savingEnabled() ? "on" : "off"} fade${s.fade.toFixed(2)} gaze ${look.map((v) => v.toFixed(1)).join(",")}`}</div>
          <div style={{ opacity: 0.75 }}>{bootWord()}</div>
        </div>
      )}
    </AbsoluteFill>
  );
}

/** The whole scene's length in frames, for a composition that must not clip the longest branch. */
export function sceneFrames(flags: Record<string, true>): number {
  return stagesFor(flags).reduce((a, s) => a + s.hold, 0) + Math.round((1.8 + 2.5) * FPS);
}

