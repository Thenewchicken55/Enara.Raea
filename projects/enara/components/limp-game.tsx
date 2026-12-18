// Enara — Forest_Limp, the whole game logic and its picture: kept apart from the file that registers it so the
// same walk can be booted on more than one quality tier (compositions/forest-limp-{low,high}.tsx). A first-person limp through a night forest after the
// crash, with the prayer as a quick-time event. The state at a frame is a pure fold over the keys, so a render is
// the same walk a person plays.
import { AbsoluteFill, Audio, Composition, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput, type Playtest } from "raea";
import { Mix } from "raea/audio";
import { Forest, type Tier } from "../components/forest";
import { bootLine, canSave, loadSave, writeSave } from "./game-save";
import { TRAIL_END, TRAIL_HALF, TRAIL_START, pathHeading, pathX } from "../components/trail";

export const FPS = 60;
export const WIDTH = 1280;
export const HEIGHT = 720;

/** The whole prayer, and the phrases the prompts ask for in turn. */
const PRAYER = "Lord Jesus Christ, Son of God, have mercy on me, a sinner.";
const PHRASES = ["Lord Jesus Christ,", "Son of God,", "have mercy on me,", "a sinner."];
const PHRASE_OF = [0, 1, 2, 3, 0, 1, 2, 3];
/** Prayers said before the limp lets go of him. */
const HEAL_AT = 8;
/** The keys a prompt can ask for: the home row, away from walk and turn. */
const KEYS = ["J", "K", "L", "F", "G", "H"];
const PROMPT_FRAMES = 150;
const LIMP_SPEED = 1.4;
const HEALED_SPEED = 3.3;
/** Metres of ground between footfalls. */
const STRIDE = 1.75;
const TURN_RATE = 0.035;
const TURN_RATE_POINTER = 0.016;
const PITCH_POINTER = 0.009;
// the save is one slot of files, not a browser key: components/save-store.ts (enara.v2.json under ~/.raea/enara)

/** Every line the player reads, in one place. Voice-over later is a file per id in assets/audio/voice/ and an
 *  <Audio src={staticFile(`audio/voice/${id}.wav`)}> beside the subtitle that shows it. */
const LINES = {
  wake: "The engine is still ticking.",
  getUp: "Get up.",
  firstStep: "Right leg first. Then the other.",
  cardTitle: "Forest_Limp",
  cardSub: "the trees open ahead. three ways on.",
  cardAgain: "ENTER — WALK AGAIN",
  forkLine: "Three lights past the trees. One way on.",
  idol: "Gold, hanging on a felled oak. It turns its head to watch you pass.",
  babel: "Fire, and voices in every tongue, hauling stone up a tower.",
  monastery: "A cold white lantern, and a bell rung once.",
  forkAgain: "ENTER — WALK AGAIN",
} as const;

/** The tribulations past the trees: three lights, each the first thing a path shows you. */
type Choice = "idol" | "babel" | "monastery";
const FORK_Z = TRAIL_END + 1;
const FORK_X = pathX(FORK_Z);
const FORK_LIGHTS: { id: Choice; x: number; color: string; line: string }[] = [
  { id: "idol", x: FORK_X - 3.6, color: "#ffc46b", line: LINES.idol },
  { id: "babel", x: FORK_X + 0.1, color: "#ff8a3c", line: LINES.babel },
  { id: "monastery", x: FORK_X + 3.7, color: "#dbe8ff", line: LINES.monastery },
];
/** How near a light his feet have to come for the path to have taken him. */
const FORK_REACH = 1.5;

interface Prompt {
  /** the key to press, as shown */
  key: string;
  age: number;
}

/** A sound that started at a frame: kept in the state so drawing one needs no fold of its own. */
interface Sound {
  f: number;
  kind: "step" | "prayer" | "trip";
}

interface Subtitle {
  text: string;
  until: number;
}

interface Game {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  /** where in the step we are, 0..1: the metronome the prayers land on */
  gait: number;
  /** frames since he was given back his feet (0: still on his knees) */
  wake: number;
  prayer: number;
  healed: boolean;
  healT: number;
  prompt: Prompt | null;
  wait: number;
  misses: number;
  stumble: number;
  subtitle: Subtitle | null;
  fade: number;
  /** 1: the limp, 2: healed, 3: the clearing, 4: the junction, 5: the path taken */
  phase: 1 | 2 | 3 | 4 | 5;
  choice: Choice | null;
  endT: number;
  prevKeys: string[];
  footfalls: number;
  said: number;
  trips: number;
  saved: boolean;
  sounds: Sound[];
}

function fresh(): Game {
  const z = 4.6;
  return {
    x: pathX(z),
    z,
    yaw: Math.PI + pathHeading(z),
    pitch: -0.06,
    gait: 0,
    wake: 0,
    prayer: 0,
    healed: false,
    healT: 0,
    prompt: null,
    wait: 40,
    misses: 0,
    stumble: 0,
    subtitle: { text: LINES.wake, until: 260 },
    fade: 1,
    phase: 1,
    endT: 0,
    prevKeys: [],
    footfalls: 0,
    said: 0,
    trips: 0,
    saved: false,
    choice: null,
    sounds: [],
  };
}

/**
 * A walk that was left part-way. The save is one slot on the engine's file bridge (components/save-store.ts,
 * paths23-content.md section 0.3), read once, here. A save with a `choice` in it comes back to the junction it was
 * taken at - the junction, the lights ahead - not to the healed walk it started from.
 */
function resumed(): Game {
  const base = fresh();
  const save = loadSave();
  if (!save) return base;
  const z = typeof save.z === "number" ? save.z : base.z;
  const choice = save.choice;
  return {
    ...base,
    x: typeof save.x === "number" ? save.x : pathX(z),
    z,
    yaw: typeof save.yaw === "number" ? save.yaw : Math.PI + pathHeading(z),
    prayer: Math.min(HEAL_AT, Math.max(0, save.prayer ?? 0)),
    healed: save.healed || (save.prayer ?? 0) >= HEAL_AT,
    healT: -1000,
    // a save with a choice in it comes back to the junction, the three lights ahead, the choice still his: the card for
    // it is the fork's own beat and this composition does not draw it (components/limp-game.tsx:484, under its fade)
    phase: choice ? 4 : save.healed ? 2 : 1,
    choice: choice ?? null,
    x: choice ? pathX(FORK_Z + 16) : typeof save.x === "number" ? save.x : pathX(z),
    z: choice ? FORK_Z + 16 : z,
    yaw: choice ? Math.PI + pathHeading(FORK_Z + 16) : typeof save.yaw === "number" ? save.yaw : Math.PI + pathHeading(z),
    endT: 0,
    wake: 120,
    subtitle: null,
    fade: 1,
    saved: true,
  };
}

/** Read once, on the first frame of a composition that turned saving on (components/save-store.ts enableSave):
 *  module load is too early - the entry decides whether this run is a player or a render after these imports run. */
let initial: Game | null = null;
const start = (): Game => (initial ??= resumed());
/** What the game found when it booted: the save it read off disk, or why it had none. Drawn under `debug`, and asked
 *  for on the first frame for the same reason `start()` is: module load runs before the entry turns saving on. */
let bootText: string | null = null;
const boot = (): string => (bootText ??= bootLine());

function persist(s: Game) {
  if (!canSave()) return;
  writeSave({ prayer: s.prayer, healed: s.healed, x: s.x, z: s.z, yaw: s.yaw, choice: s.choice, trips: s.trips });
}

/** KeyboardEvent.key names as lowercase letters ("W" is "w"), so shift doesn't change the verb. */
function norm(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}

function step(s: Game, input: FrameInput, frame: number): Game {
  const keys = input.keys.map(norm);
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  let { x, z, yaw, pitch, gait, wake, prayer, healed, healT, prompt, wait, misses, stumble, subtitle, fade, phase, endT, footfalls, said, trips, saved, choice, sounds } = s;
  const note = (kind: Sound["kind"]) => {
    sounds = [...sounds.filter((e) => frame - e.f < 200), { f: frame, kind }];
  };

  // the paint comes up from black over the first second and a half
  if (fade > 0) fade = Math.max(0, fade - 1 / 85);
  if (subtitle && frame >= subtitle.until) subtitle = null;

  if (phase === 5) {
    // the choice is the player's: the save keeps it, and the hand-off is the fork's to make — this never clears it
    // and never restarts the forest under him once a light has taken him.
    return { ...s, fade: Math.min(0.86, (frame - endT) / 110), prevKeys: keys, subtitle, prompt: null, sounds };
  }

  if (phase === 3) {
    if (keys.includes("Enter") || pressed.includes("Enter")) {
      // the clearing is behind him: he stands at the junction, and the walk on is the choice
      return {
        ...s,
        x: pathX(FORK_Z + 16),
        z: FORK_Z + 16,
        yaw: Math.PI + pathHeading(FORK_Z + 16),
        pitch: 0,
        phase: 4,
        choice: null,
        fade: 0,
        endT: frame,
        prompt: null,
        wake: 120,
        subtitle: { text: LINES.forkLine, until: frame + 280 },
        prevKeys: keys,
        sounds,
      };
    }
    return {
      ...s,
      fade: Math.min(1, (frame - endT) / 110),
      phase,
      prevKeys: keys,
      subtitle,
      prompt: null,
      sounds,
    };
  }

  // look: keys turn him, and the mouse leans the view the way it is pushed
  const turn = (keys.includes("a") || keys.includes("ArrowLeft") ? 1 : 0) - (keys.includes("d") || keys.includes("ArrowRight") ? 1 : 0);
  yaw += turn * TURN_RATE;
  if (input.pointer) {
    const ox = (input.pointer.x - WIDTH / 2) / (WIDTH / 2);
    const oy = (input.pointer.y - HEIGHT / 2) / (HEIGHT / 2);
    if (Math.abs(ox) > 0.12) yaw -= (ox - Math.sign(ox) * 0.12) * TURN_RATE_POINTER;
    if (Math.abs(oy) > 0.16) pitch -= (oy - Math.sign(oy) * 0.16) * PITCH_POINTER;
  }
  pitch = Math.max(-0.85, Math.min(0.7, pitch));

  // walk: forward is the way the head faces
  const forward = keys.includes("w") || keys.includes("ArrowUp") ? 1 : 0;
  const back = keys.includes("s") || keys.includes("ArrowDown") ? 1 : 0;
  let speed = (healed ? HEALED_SPEED : LIMP_SPEED) * (forward - back * 0.55);
  if (stumble > 0) speed *= 0.34;
  if (wake <= 0 && forward > 0) wake = 1;
  if (wake < 60) speed *= Math.max(0.15, wake / 60);
  const dist = speed / FPS;

  let footfall = false;
  if (dist !== 0) {
    const nx = x + Math.sin(yaw) * dist;
    const nz = Math.max(FORK_Z, Math.min(TRAIL_START - 1, z + Math.cos(yaw) * dist));
    const half = phase === 4 ? 6.5 : TRAIL_HALF;
    const off = nx - pathX(nz);
    x = Math.abs(off) > half ? pathX(nz) + Math.sign(off) * half : nx;
    z = nz;
    // the limp's metronome: a footfall each time the step closes
    gait += Math.abs(dist) / STRIDE;
    while (gait >= 1) {
      gait -= 1;
      footfalls += 1;
      footfall = true;
      note("step");
    }
  }

  // walking forward against the trees, the head turns itself back toward the trail: never a wall of bark for the
  // whole way, and the limp keeps its line without the player steering every metre
  if (forward > 0 && Math.abs(x - pathX(z)) > 1.4) {
    const aheadZ = z - 7;
    const along = Math.atan2(pathX(aheadZ) - x, aheadZ - z);
    let diff = along - yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    yaw += Math.max(-0.011, Math.min(0.011, diff * 0.06));
  }

  if (wake > 0 && wake < 61) wake += 1;
  if (stumble > 0) stumble -= 1;
  if (wait > 0) wait -= 1;

  // the prayer: a prompt lands on a footfall, never twice at once
  if (!healed && !prompt && wait <= 0 && wake > 40 && footfall) {
    const ordinal = prayer + misses;
    prompt = { key: KEYS[(ordinal * 5 + 2) % KEYS.length], age: 0 };
  }

  if (prompt) {
    const window = prayer < 4 ? PROMPT_FRAMES : 132;
    const age = prompt.age + 1;
    if (pressed.includes(prompt.key.toLowerCase())) {
      prayer += 1;
      said += 1;
      // the line gathers: the phrases said so far, and the whole prayer once it is whole
      const saidSoFar = Math.min(prayer, PHRASES.length);
      subtitle = {
        text: saidSoFar >= PHRASES.length ? PRAYER : PHRASES.slice(0, saidSoFar).join(" "),
        until: frame + (prayer >= HEAL_AT ? 330 : 155),
      };
      prompt = null;
      wait = prayer >= HEAL_AT ? 0 : 118;
      if (prayer >= HEAL_AT && !healed) {
        healed = true;
        healT = frame;
        phase = 2;
      }
    } else if (age > window) {
      misses += 1;
      trips += 1;
      stumble = 26;
      note("trip");
      prompt = null;
      wait = 96;
    } else {
      prompt = { ...prompt, age };
    }
  }

  if (healed && !saved) {
    saved = true;
    persist({ ...s, x, z, yaw, prayer, healed, saved: true });
  }

  if (healed && z <= TRAIL_END + 5 && phase === 2) {
    phase = 3;
    endT = frame;
    persist({ ...s, x, z, yaw, prayer, healed, saved: true });
  }

  if (phase === 4) {
    const taken = FORK_LIGHTS.find((l) => Math.abs(x - l.x) < FORK_REACH && z < FORK_Z + 1.6);
    if (taken) {
      phase = 5;
      choice = taken.id;
      endT = frame;
      subtitle = { text: taken.line, until: frame + 320 };
      persist({ ...s, x, z, yaw, prayer, healed, saved: true, choice: taken.id });
    }
  }

  if (!subtitle) {
    if (frame === 300 && wake <= 1) subtitle = { text: LINES.getUp, until: 420 };
    if (wake === 41) subtitle = { text: LINES.firstStep, until: 41 + 220 };
  }

  return {
    x,
    z,
    yaw,
    pitch,
    gait,
    wake,
    prayer,
    healed,
    healT,
    prompt,
    wait,
    misses,
    stumble,
    subtitle,
    fade,
    phase,
    choice,
    endT,
    prevKeys: keys,
    footfalls,
    said,
    trips,
    saved,
    sounds,
  };
}

export const playtest: Playtest<Game> = {
  // a getter, not a value: this object is built at module load, before the entry has turned saving on, and a value
  // here would freeze the save read to `fresh()` for the whole program
  get initial() {
    return start();
  },
  step,
  actions: [["w"], ["j"], ["w", "j"], []],
  progress: (g) => Math.min(1, g.prayer / HEAL_AT),
  outcome: (g) => (g.healed ? "won" : null),
  events: {
    footfall: (b, a) => a.footfalls > b.footfalls,
    prayer: (b, a) => a.said > b.said,
    trip: (b, a) => a.trips > b.trips,
    choice: (b, a) => a.choice !== b.choice,
  },
};

const SERIF = "Enara Serif";
const SANS = "Enara Sans";

/** The two faces, from the project's own assets, so a render draws them and not a machine's fallback. */
function Faces() {
  return (
    <style>{`
      @font-face { font-family: "Enara Serif"; src: url(${staticFile("fonts/eb-garamond-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-700-normal.woff2")}) format("woff2"); font-weight: 700; }
    `}</style>
  );
}

export function ForestLimp() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const quality = (defaultProps as { quality?: Tier }).quality ?? "medium";
  const debug = Boolean((defaultProps as { debug?: boolean }).debug);
  const lights = FORK_LIGHTS.map((l) => ({ id: l.id, x: l.x, color: l.color }));
  const s = useGameState(start(), step);
  const recent = s.sounds.filter((e) => frame - e.f < 200);

  const limp = s.healed ? Math.max(0, 1 - (frame - s.healT) / 80) : 1;
  const rising = s.wake > 0 ? interpolate(s.wake, [1, 58], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const eyeDrop = -0.74 * (1 - rising);
  const dip = Math.abs(Math.sin(Math.PI * s.gait)) * 0.075 * limp;
  const sway = Math.sin(Math.PI * s.gait) * 0.05 * limp;
  const nod = Math.sin(2 * Math.PI * s.gait) * 0.016 * limp;
  const tripDrop = (s.stumble / 26) ** 1.4 * 0.26;
  const rise = eyeDrop - dip - tripDrop;
  const promptLeft = s.prompt ? 1 - s.prompt.age / (s.prayer < 4 ? PROMPT_FRAMES : 132) : 0;
  const card = s.phase === 3 ? interpolate(frame, [s.endT + 40, s.endT + 150], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const endFade = s.phase === 3 ? Math.min(1, (frame - s.endT) / 110) : 0;

  return (
    <AbsoluteFill style={{ background: "#05080d", overflow: "hidden" }}>
      <Faces />
      <Forest
        pose={{
          x: s.x,
          z: s.z,
          yaw: s.yaw,
          pitch: s.pitch,
          sway,
          rise,
          nod,
          frame,
          healed: s.healed,
          healT: s.healT,
          quality,
          fork: { phase: s.phase, chosen: s.choice, lights, z: FORK_Z },
        }}
      />

      {/* the night's vignette, and a little grain of breath on the edges */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.4) 78%, rgba(0,0,0,0.68) 100%)" }} />

      {/* wind, and the sounds of the walk, each on the frame it happens */}
      <Audio src={staticFile("audio/wind.wav")} loop volume={s.healed ? 0.02 : 0.05} gainDb={-6} />
      {recent
        .filter((e) => e.kind === "step")
        .map((e) => (
          <Sequence key={`step-${e.f}`} from={e.f} durationInFrames={26}>
            <Audio src={staticFile("audio/step.wav")} gainDb={-9} volume={s.healed ? 0.4 : 0.7} />
          </Sequence>
        ))}
      {recent
        .filter((e) => e.kind === "trip")
        .map((e) => (
          <Sequence key={`trip-${e.f}`} from={e.f} durationInFrames={45}>
            <Audio src={staticFile("audio/stumble.wav")} gainDb={-6} volume={0.9} />
          </Sequence>
        ))}
      {s.phase === 5 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 158,
            zIndex: 4,
            display: "flex",
            justifyContent: "center",
            opacity: interpolate(frame, [s.endT + 30, s.endT + 110], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <div style={{ width: 132, height: 1, background: "linear-gradient(90deg, rgba(217,185,120,0), rgba(217,185,120,0.72), rgba(217,185,120,0))" }} />
            <div style={{ fontFamily: SANS, fontSize: 20, letterSpacing: 4.2, color: "rgba(233,225,207,0.94)" }}>
              {s.choice === "idol" ? "PATH 1 — THE IDOL" : s.choice === "babel" ? "PATH 2 — BABEL" : "PATH 3 — THE MONASTERY"}
            </div>
            <div style={{ maxWidth: 720, fontFamily: SERIF, fontSize: 27, lineHeight: 1.45, textAlign: "center", color: "rgba(233,225,207,0.82)" }}>
              {s.choice === "idol" ? LINES.idol : s.choice === "babel" ? LINES.babel : LINES.monastery}
            </div>
          </div>
        </div>
      )}
      {s.subtitle && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", justifyContent: "center", padding: "0 120px" }}>
          <div
            style={{
              fontFamily: SERIF,
              fontSize: 33,
              lineHeight: 1.38,
              letterSpacing: 0.4,
              color: "#e7dfcd",
              textAlign: "center",
              maxWidth: 860,
              textShadow: "0 2px 24px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)",
            }}
          >
            {s.subtitle.text}
          </div>
        </div>
      )}

      {s.prompt && s.phase === 1 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 214, display: "flex", justifyContent: "center", alignItems: "center", gap: 34 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 9 }}>
            <div
              style={{
                width: 74,
                height: 74,
                borderRadius: 15,
                border: `1.5px solid rgba(236,228,212,${0.28 + 0.32 * promptLeft})`,
                background: "rgba(6,9,14,0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: SANS,
                fontWeight: 600,
                fontSize: 38,
                color: `rgba(240,233,219,${0.45 + 0.55 * promptLeft})`,
                boxShadow: `0 0 ${26 * promptLeft}px rgba(200,215,240,${0.1 * promptLeft})`,
              }}
            >
              {s.prompt.key}
            </div>
            <div style={{ width: 74, height: 2, background: "rgba(236,228,212,0.14)", borderRadius: 2 }}>
              <div style={{ width: `${Math.max(0, promptLeft) * 100}%`, height: 2, background: "rgba(236,228,212,0.55)", borderRadius: 2 }} />
            </div>
          </div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 27, letterSpacing: 0.3, color: "rgba(231,223,203,0.62)", maxWidth: 430 }}>
            {PHRASES[PHRASE_OF[s.prayer]]}
          </div>
        </div>
      )}

      <div style={{ position: "absolute", inset: 0, background: "#04060a", opacity: Math.max(s.fade, endFade), pointerEvents: "none" }} />

      {card > 0 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: card }}>
          <div style={{ fontFamily: SERIF, fontSize: 46, letterSpacing: 5, color: "#e9e1cf" }}>{LINES.cardTitle}</div>
          <div style={{ fontFamily: SERIF, fontSize: 22, color: "rgba(231,223,203,0.62)", marginTop: 18, letterSpacing: 0.6 }}>
            {LINES.cardSub}
          </div>
          <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.32)", marginTop: 54 }}>{LINES.cardAgain}</div>
        </div>
      )}
      <Mix lufs={-14} ceiling={-1.5} />
      {debug && (
        <div style={{ position: "absolute", left: 16, bottom: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.75)", letterSpacing: 0.5 }}>
          {`pray${s.prayer} miss${s.misses} heal${s.healed ? 1 : 0} phase${s.phase} z${s.z.toFixed(1)} choice${s.choice ?? "-"} prompt${s.prompt ? s.prompt.key : "-"} q${quality}`}
          <br />{boot()}
        </div>
      )}
    </AbsoluteFill>
  );
}
