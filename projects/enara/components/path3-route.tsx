// Enara — Path 3, the monastery, the chant and Psalm 50. Entered when the forest recorded choice === "monastery".
// One fold: the walk, the two people at the gate, the empty nave, and the psalm — read, whispered, heard, never
// sung. The psalm's three prompts are scripture, not the Jesus Prayer: they exist only at the Icon, a miss is a
// line and a withheld light and the psalm goes on, and the tribulation is scripted after the third verse, never
// caused by a miss. Every line below is the Godot scene's own, verbatim, except the prompt labels, the citation
// and the three italic fragments the prompt shows (marked [S] where they appear).
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { padKeys } from "./gamepad";
import { Mix } from "raea/audio";
import { Monastery, ICON_ACT_Z, ICON_Z, type Tier, type Wall } from "../components/monastery";
import { bootLine as sharedBootLine, loadSave, savingEnabled, writeSave } from "./game-save";
import { eased } from "./night-light";

export const FPS = 60;
export const WIDTH = 1280;
export const HEIGHT = 720;

/** Every line the player reads. Keys are stable voice ids: audio/voice/<id>.wav later, beside the subtitle. */
const LINES = {
  p3Trail1: { who: "", text: "Singing. Far away. Voices braided into one rope of sound." },
  p3Trail2: { who: "", text: "The chant pulls you forward like a hand on your collar." },
  p3Gate: { who: "", text: "The gate stands open. The courtyard is empty." },
  p3WatchOpen1: { who: "", text: "An old monk sits by the gate, hands folded, as if he has been waiting for exactly you." },
  p3WatchOpen2: { who: "Watchman", text: "Peace, traveler. Few find this gate who are not already looking for it." },
  p3WatchAsk: { who: "", text: "The monk waits, unhurried." },
  p3WatchOpt1: { who: "", text: "Ask: Is anyone else here?" },
  p3WatchOpt2: { who: "", text: "Ask: What is beyond that door?" },
  p3WatchOpt3: { who: "", text: "Ask for a blessing before you enter." },
  p3WatchOpt4: { who: "", text: "Say nothing. Walk toward the church." },
  p3WatchQ1: { who: "You", text: "Is anyone else here?" },
  p3WatchA1: { who: "Watchman", text: "No one you can count. And yet the candles are always lit before I arrive." },
  p3WatchQ2: { who: "You", text: "What is beyond that door?" },
  p3WatchA2: { who: "Watchman", text: "An Icon that has been waiting longer than this monastery has stood. Go in when your knees are ready, not before." },
  p3WatchQ3: { who: "You", text: "Will you bless me before I go in?" },
  p3WatchA3: { who: "Watchman", text: "In the name of the Father, and of the Son, and of the Holy Spirit. Go — and go steady." },
  p3WatchSilent: { who: "", text: "You say nothing. The monk nods anyway, as though you had." },
  p3PilgrimOpen1: { who: "", text: "A pilgrim kneels apart from the path, shoulders bent, forehead near the frozen ground." },
  p3PilgrimOpen2: { who: "Pilgrim", text: "I walked three winters to reach this gate. I am not sure, now, what I meant to ask for." },
  p3PilgrimAsk: { who: "", text: "The pilgrim does not look up." },
  p3PilgrimOpt1: { who: "", text: "Sit with them and offer comfort." },
  p3PilgrimOpt2: { who: "", text: "Pray over them." },
  p3PilgrimOpt3: { who: "", text: "Walk past. This grief is not yours to carry." },
  p3PilgrimComfort1: { who: "", text: "You kneel beside them and say nothing at all — only stay." },
  p3PilgrimComfort2: { who: "Pilgrim", text: "...Thank you. I had forgotten what a shoulder felt like." },
  p3PilgrimPray1: { who: "You", text: "Lord, have mercy on your servant, and carry what they cannot." },
  p3PilgrimPray2: { who: "Pilgrim", text: "(A breath, held too long, finally let go.) Amen. Amen." },
  p3PilgrimIgnore: { who: "", text: "You walk past. The kneeling shape grows smaller behind you, and does not move." },
  p3PromptEnter: { who: "", text: "Enter the church" },
  p3Church1: { who: "", text: "Every candle lit. Every pew bare. The liturgy pours through the walls — from nowhere." },
  p3Church2: { who: "", text: "At the altar: one Icon. Gold, and light, and a face that has been expecting you." },
  p3PromptIcon: { who: "", text: "Behold the Icon" },
  p3PsalmCite: { who: "", text: "PSALM 50" },
  /** [S] the psalm is the player's (the room answers with light, not with words) */
  p3Verse1: { who: "You", text: "Have mercy upon me, O God, according to thy lovingkindness: blot out my transgressions." },
  p3Verse2: { who: "You", text: "Wash me thoroughly from mine iniquity, and cleanse me from my sin." },
  p3Verse3: { who: "You", text: "Create in me a clean heart, O God; and renew a right spirit within me." },
  p3Verse4: { who: "You", text: "Cast me not away from thy presence; and take not thy holy spirit from me." },
  p3Verse5: { who: "You", text: "Restore unto me the joy of thy salvation; and uphold me with thy free spirit." },
  /** [S] the italic line in the prompt's slot: a fragment of the verse he is about to say */
  p3WhisperCue1: { who: "", text: "Have mercy upon me —" },
  p3WhisperCue2: { who: "", text: "Wash me thoroughly —" },
  p3WhisperCue3: { who: "", text: "Create in me a clean heart —" },
  p3WhisperOk: { who: "", text: "You whisper it back, word for word. The light holds steady." },
  p3WhisperMiss: { who: "", text: "The words catch in your throat. A beat of doubt — then you find them again." },
  p3Storm1: { who: "", text: "The candles die at once. The chant stops mid-word." },
  p3Storm2: { who: "", text: "Even here, the storm comes. Even the kneeling are shaken." },
  p3Dawn1: { who: "", text: "The candles relight themselves. Of course they do." },
  p3Dawn2: { who: "", text: "You were never promised the storm would pass you by. Only that you would not face it unaccompanied." },
  p3WalkOut: { who: "", text: "(Walk back out when you are ready.)" },
  p3PromptLeave: { who: "", text: "Leave the church" },
  /** the card this path ends on; the next scene is the hospital, a separate composition */
  p3Card: { who: "", text: "PATH 3 — THE MONASTERY" },
} as const;

type LineKey = keyof typeof LINES;

/** How long each line holds, in frames, from the spec's durations (Godot's `say_wait` seconds at 60). */
const HOLD: Partial<Record<LineKey, number>> = {
  p3Trail1: 252,
  p3Trail2: 240,
  p3Gate: 216,
  p3WatchOpen1: 240,
  p3WatchOpen2: 270,
  p3WatchQ1: 170,
  p3WatchA1: 290,
  p3WatchQ2: 170,
  p3WatchA2: 330,
  p3WatchQ3: 180,
  p3WatchA3: 290,
  p3WatchSilent: 240,
  p3PilgrimOpen1: 250,
  p3PilgrimOpen2: 300,
  p3PilgrimComfort1: 270,
  p3PilgrimComfort2: 240,
  p3PilgrimPray1: 240,
  p3PilgrimPray2: 250,
  p3PilgrimIgnore: 250,
  p3Church1: 280,
  p3Church2: 260,
  p3Verse1: 264,
  p3Verse2: 264,
  p3Verse3: 264,
  p3Verse4: 264,
  p3Verse5: 264,
  p3WhisperOk: 190,
  p3WhisperMiss: 210,
  p3Storm1: 228,
  p3Storm2: 252,
  p3Dawn1: 240,
  p3Dawn2: 264,
  p3WalkOut: 240,
};
const hold = (key: LineKey) => HOLD[key] ?? 240;

/** The keys a whisper can ask for: the slice's pool, away from walk and turn. */
const KEYS = ["J", "K", "L", "F", "G", "H"];
/** The whisper window: 2.5 s, the slice's 150 frames (Godot allowed 1.9). */
const PROMPT_FRAMES = 150;
const WALK = 3.3;
const STRIDE = 1.75;
const TURN_RATE = 0.035;
const TURN_RATE_POINTER = 0.016;
const PITCH_POINTER = 0.009;
/** The Icon's light at each verse (a hit steps it), in the storm, and at dawn. */
const ENERGY = [2.6, 3.2, 3.8];
const GATE_TRIGGER_Z = -166;

type Beat = "trail" | "gate" | "watch" | "monkStep" | "pilgrim" | "free" | "nave" | "psalm" | "exit";
type PsalmMode = "prompt" | "ok" | "miss" | "verse" | "storm1" | "storm2" | "dark1" | "dark2" | "dawn1" | "dawn2";

interface Line {
  key: LineKey;
  until: number;
}

interface Ask {
  ask: LineKey;
  options: LineKey[];
  picked: number | null;
  /** the row the choice keys step (pad X/Y, the D-pad, the arrows); Enter takes it */
  hover: number | null;
}

interface Psalm {
  i: number;
  mode: PsalmMode;
}

interface Game {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  gait: number;
  footfalls: number;
  prevKeys: string[];
  fade: number;
  /** 1: the trail, 2: the courtyard, 3: the nave, 4: the psalm, 5: dawn, 6: the door out */
  phase: 1 | 2 | 3 | 4 | 5 | 6;
  /** the gate's line and bell have rung, 28 m out where the fog still eats the figures */
  gated: boolean;
  beat: Beat;
  /** the line playing, and the scripted queue behind it; `then` is where the beat goes when it empties */
  line: Line | null;
  queue: LineKey[];
  then: Beat | null;
  ask: Ask | null;
  frozen: boolean;
  psalm: Psalm | null;
  prompt: { key: string; age: number; cue: LineKey } | null;
  ui: { id: "door" | "icon" | "leave"; label: LineKey } | null;
  icon: number;
  candles: boolean;
  storm: boolean;
  dawn: boolean;
  shake: number;
  monkShift: number;
  /** a beat's next action happens at this frame (the monk's step, then the pilgrim noticed) */
  pauseUntil: number;
  misses: number;
  whispers: number;
  verses: number;
  flags: Record<string, true>;
  chantDb: number;
  bells: { f: number; db: number }[];
  rumbleAt: number;
  steps: number[];
  saved: boolean;
  endT: number;
  card: number;
  wall: Wall;
}

function fresh(wall: Wall): Game {
  return {
    x: 0,
    z: 4,
    yaw: Math.PI,
    pitch: -0.05,
    gait: 0,
    footfalls: 0,
    prevKeys: [],
    fade: 1,
    phase: 1,
    gated: false,
    beat: "trail",
    line: { key: "p3Trail1", until: 240 },
    queue: [],
    then: null,
    ask: null,
    frozen: false,
    psalm: null,
    prompt: null,
    ui: null,
    icon: 2.0,
    candles: true,
    storm: false,
    dawn: false,
    shake: 0,
    monkShift: 0,
    pauseUntil: -1,
    misses: 0,
    whispers: 0,
    verses: 0,
    flags: {},
    chantDb: -26,
    bells: [],
    rumbleAt: -1,
    steps: [],
    saved: false,
    endT: -1,
    card: 0,
    wall,
  };
}

/**
 * §0.3's `p3` block, field for field: `{ gate, pilgrim, verse, whispers, misses, storm, dawn }`. `gate` and `pilgrim`
 * are the two courtyard encounters answered, `verse` is the verses delivered (0–5), and `dawn` is the psalm finished.
 * Where he stood is the slot's own x/z/yaw, so nothing here is a key §0.3 does not name.
 */
type P3Block = { gate?: boolean; pilgrim?: boolean; verse?: number; whispers?: number; misses?: number; storm?: boolean; dawn?: boolean };

/** Path 3's block in the one slot: the shared store, read and written whole.
 *  `scene` has to be Path 3's own: the forest's junction slot carries `choice: "monastery"` with `scene: null`, and
 *  reading that as a checkpoint would open the chapter 97 m up the trail with `p3Trail1` never said. */
function readSave(): { p3: P3Block; flags: Record<string, true>; x?: number | null; z?: number | null; yaw?: number | null } | null {
  const save = loadSave();
  if (!save || save.choice !== "monastery" || save.scene !== "p3") return null;
  return { p3: (save.p3 ?? {}) as P3Block, flags: save.flags ?? {}, x: save.x, z: save.z, yaw: save.yaw };
}

/** The save is one slot, shared with the forest and the other paths: write our own fields, leave theirs. */
function persist(s: Game, p3: P3Block, scene: "p3" | "ending") {
  // the shared flags keep the forest's and Path 1's, and Path 3's own are added to them
  writeSave({
    choice: "monastery",
    scene,
    flags: { ...(loadSave()?.flags ?? {}), ...s.flags },
    p3: { ...p3 } as Record<string, unknown>,
    x: s.x,
    z: s.z,
    yaw: s.yaw,
    healed: true,
  });
}

/** A run that was left part-way: the gate, the courtyard, the nave, mid-psalm, or the dawn. */
function resumed(wall: Wall): Game {
  const base = fresh(wall);
  const save = readSave();
  if (!save) return base;
  const p3 = save.p3;
  const at = { x: typeof save.x === "number" ? save.x : 0, z: typeof save.z === "number" ? save.z : -176, yaw: typeof save.yaw === "number" ? save.yaw : Math.PI };
  const court: Game = {
    ...base,
    x: at.x,
    z: Math.max(-201.3, Math.min(4, at.z)),
    yaw: at.yaw,
    phase: 2,
    beat: "free",
    gated: true,
    monkShift: p3.gate ? 1 : 0,
    line: null,
    fade: 1,
    saved: true,
    flags: save.flags ?? {},
    verses: p3.verse ?? 0,
    misses: p3.misses ?? 0,
    whispers: p3.whispers ?? 0,
    // the encounters already answered do not run again
    ask: null,
  };
  if (!p3.gate) return { ...court, phase: 1, beat: "trail", gated: false, z: Math.max(-140, court.z) };
  if (!p3.pilgrim) return court;
  if (!p3.dawn && (p3.verse ?? 0) === 0) {
    // past the two encounters, at the nave door
    return { ...court, z: Math.max(-190, Math.min(-168, court.z)), phase: 2, beat: "free" };
  }
  const nave: Game = { ...court, z: -188, phase: 3, beat: "nave", icon: 2.0 };
  if (!p3.dawn && (p3.verse ?? 0) === 0) return nave;
  if (p3.dawn) {
    return {
      ...nave,
      z: -194,
      x: 0,
      yaw: Math.PI,
      phase: 6,
      beat: "exit",
      dawn: true,
      candles: true,
      icon: 5.0,
      chantDb: -6,
      verses: 5,
      flags: { ...nave.flags, psalm_sung: true },
    };
  }
  // mid-psalm: he stands at the Icon with the verses he delivered behind him, and the next one ahead. The mode is the
  // verse count's own next step, so the psalm resumes where the whispering left off and no verse is said twice.
  const verses = Math.min(5, p3.verse ?? 0);
  const storm = verses >= 4;
  const psalm: Psalm = verses <= 2 ? { i: verses, mode: "prompt" } : verses === 3 ? { i: 2, mode: "verse" } : verses === 4 ? { i: 3, mode: "dark1" } : { i: 4, mode: "dark2" };
  return {
    ...nave,
    z: ICON_ACT_Z,
    x: 0,
    yaw: Math.PI,
    phase: 4,
    beat: "psalm",
    psalm,
    prompt: psalm.mode === "prompt" ? { key: KEYS[psalm.i * 2], age: 0, cue: ["p3WhisperCue1", "p3WhisperCue2", "p3WhisperCue3"][psalm.i] as LineKey } : null,
    icon: storm ? 0.4 : ENERGY[Math.min(2, psalm.i)],
    candles: !storm,
    storm,
    dawn: false,
    chantDb: storm ? -60 : -2,
  };
}

const INITIALS: Partial<Record<Wall, Game>> = {};
export function initialFor(wall: Wall): Game {
  return (INITIALS[wall] ??= resumed(wall));
}

/** What the composition found when it booted: the slot, and the p3 block it resumed from. Read on the first draw, never
 *  at import (the entry turns saving on after this module loads), and only once: the line is a boot fact. */
const BOOTS: Partial<Record<Wall, string>> = {};
function bootLine(wall: Wall): string {
  const cached = BOOTS[wall];
  if (cached !== undefined) return cached;
  if (!savingEnabled()) return (BOOTS[wall] = sharedBootLine());
  const save = readSave();
  const where = `wall ${wall}`;
  const line = !save
    ? `boot: no save — ${where}`
    : `boot: choice monastery gate${save.p3.gate ? 1 : 0} pilgrim${save.p3.pilgrim ? 1 : 0} verse${save.p3.verse ?? 0} dawn${save.p3.dawn ? 1 : 0} z${(save.z ?? 0).toFixed(1)} — ${where}`;
  return (BOOTS[wall] = line);
}

export function step(s: Game, input: FrameInput, frame: number): Game {
  // the gamepad folded beside the keyboard: one keys list, one fold (components/gamepad.ts)
  const keys = padKeys(input);
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  /** a psalm cannot be rushed: while it recites, `E` does not cut its lines (it is the whisper's job) */
  const advance = !s.psalm && (pressed.includes("e") || pressed.includes("Enter") || pressed.includes(" "));
  let { x, z, yaw, pitch, gait, footfalls, fade, phase, beat, line, queue, then, ask, frozen, psalm, prompt, ui, icon, candles, storm, dawn, shake, monkShift, pauseUntil, gated, misses, whispers, verses, flags, chantDb, bells, rumbleAt, steps, saved, endT, card } = s;

  if (fade > 0) fade = Math.max(0, fade - 1 / 132);
  if (shake > 0) shake = Math.max(0, shake - 0.012);
  const press = (kind: "bell" | "rumble" | "step", db = 0) => {
    if (kind === "bell") bells = [...bells.filter((b) => frame - b.f < 240), { f: frame, db }];
    if (kind === "rumble") rumbleAt = frame;
    if (kind === "step") steps = [...steps.filter((f) => frame - f < 60), frame];
  };

  // the card: the path's last frame, and nothing walks after it
  if (beat === "exit" && endT >= 0) {
    return { ...s, fade: Math.min(1, fade + 1 / 90), card: Math.min(1, (frame - endT) / 120), prevKeys: keys, line: null, ui: null, prompt: null };
  }

  // look and walk — frozen while anyone speaks to him, or while a choice is open
  if (!frozen && !ask) {
    const turn = (keys.includes("a") || keys.includes("ArrowLeft") ? 1 : 0) - (keys.includes("d") || keys.includes("ArrowRight") ? 1 : 0);
    yaw += turn * TURN_RATE;
    if (input.pointer) {
      const ox = (input.pointer.x - WIDTH / 2) / (WIDTH / 2);
      const oy = (input.pointer.y - HEIGHT / 2) / (HEIGHT / 2);
      if (Math.abs(ox) > 0.12) yaw -= (ox - Math.sign(ox) * 0.12) * TURN_RATE_POINTER;
      if (Math.abs(oy) > 0.16) pitch -= (oy - Math.sign(oy) * 0.16) * PITCH_POINTER;
    }
    pitch = Math.max(-0.85, Math.min(0.7, pitch));
    const forward = keys.includes("w") || keys.includes("ArrowUp") ? 1 : 0;
    const back = keys.includes("s") || keys.includes("ArrowDown") ? 1 : 0;
    const dist = ((forward - back * 0.55) * WALK) / FPS;
    if (dist !== 0) {
      const nx = x + Math.sin(yaw) * dist;
      let nz = z + Math.cos(yaw) * dist;
      // the two front walls, and the gap each one leaves: the gate at the pillars, the door at 3 m
      const walls: { z: number; gap: number }[] = [
        { z: -168, gap: s.wall === "godot" ? 0 : 1.85 },
        { z: -182, gap: phase >= 3 ? 1.5 : 0 },
      ];
      for (const w of walls) {
        if (Math.abs(nx) < w.gap) continue;
        const near = w.z + 0.7;
        const far = w.z - 0.7;
        if (z >= near && nz < near) nz = near;
        if (z <= far && nz > far) nz = far;
      }
      const half = nz > -168 ? 2.35 : nz > -182 ? 8.2 : 5.3;
      if (nz < -182) nz = Math.max(nz, -201.3);
      x = Math.abs(nx) > half ? Math.sign(nx) * half : nx;
      z = nz;
      gait += Math.abs(dist) / STRIDE;
      while (gait >= 1) {
        gait -= 1;
        footfalls += 1;
        press("step");
      }
    }
    // the chant grows with the approach: d = |z + 172| / 180, −26 dB far to −4 dB at the gate
    if (phase <= 2) chantDb = -4 + (-22) * Math.min(1, Math.abs(z + 172) / 172);
  }

  // the scripted lines: each holds for its own time, and `E` may finish it early
  if (line && (frame >= line.until || advance)) {
    line = null;
    if (queue.length > 0) {
      const next = queue[0];
      queue = queue.slice(1);
      line = { key: next, until: frame + hold(next) };
    } else if (then) {
      beat = then;
      then = null;
      if (beat === "watch") {
        frozen = true;
        ask = { ask: "p3WatchAsk", options: ["p3WatchOpt1", "p3WatchOpt2", "p3WatchOpt3", "p3WatchOpt4"], picked: null, hover: null };
      } else if (beat === "pilgrim") {
        frozen = true;
        ask = { ask: "p3PilgrimAsk", options: ["p3PilgrimOpt1", "p3PilgrimOpt2", "p3PilgrimOpt3"], picked: null, hover: null };
      } else if (beat === "monkStep") {
        // he steps aside, and a moment later the next person is noticed
        pauseUntil = frame + 150;
      } else if (beat === "free") {
        frozen = false;
        // the courtyard is done: both encounters answered, and where he stands when he walks on
        persist({ ...s, x, z, yaw, flags, verses, misses, whispers }, { gate: true, pilgrim: true, verse: 0 }, "p3");
        saved = true;
      } else if (beat === "nave") {
        frozen = false;
        phase = 3;
        persist({ ...s, x, z, yaw, flags, verses, misses, whispers }, { gate: true, pilgrim: true, verse: 0 }, "p3");
        saved = true;
      } else if (beat === "psalm") {
        frozen = false;
        phase = 6;
      } else if (beat === "exit") {
        frozen = false;
        phase = 6;
      }
    }
  } else if (line) {
    line = { ...line };
  }

  // the choice: a digit, the pointer on a row, or the choice keys stepping a highlight (pad: X up, Y down, A/Start
  // confirm) — the same menu Path 1's prompt reads
  if (ask && ask.picked === null) {
    if (pressed.includes("ArrowUp")) ask = { ...ask, hover: Math.max(0, (ask.hover ?? 0) - 1) };
    if (pressed.includes("ArrowDown")) ask = { ...ask, hover: Math.min(ask.options.length - 1, (ask.hover ?? -1) + 1) };
    const digits = ["1", "2", "3", "4", "5"];
    const hit = pressed.find((k) => digits.includes(k));
    let picked: number | null = hit ? Number(hit) - 1 : null;
    if (picked === null && pressed.includes("Enter") && ask.hover !== null) picked = ask.hover;
    if (picked === null && input.pointer) {
      // the rows are drawn at bottom 96 + (n − 1 − i) × 44; the pointer clicks the one it is on
      const n = ask.options.length;
      const up = HEIGHT - input.pointer.y;
      for (let i = 0; i < n; i++) {
        const base = 96 + (n - 1 - i) * 44;
        if (up >= base && up < base + 40 && input.pointer.x > 200 && input.pointer.x < 1080) picked = i;
      }
    }
    if (picked !== null && picked < ask.options.length) {
      ask = { ...ask, picked };
      const setFlag = (f: string) => {
        flags = { ...flags, [f]: true };
      };
      let result: LineKey[] = [];
      if (ask.ask === "p3WatchAsk") {
        if (picked === 0) {
          setFlag("asked_watchman_monastery");
          result = ["p3WatchQ1", "p3WatchA1"];
        } else if (picked === 1) {
          setFlag("asked_door_monastery");
          result = ["p3WatchQ2", "p3WatchA2"];
        } else if (picked === 2) {
          setFlag("blessed_at_gate");
          result = ["p3WatchQ3", "p3WatchA3"];
        } else {
          setFlag("passed_watchman_monastery");
          result = ["p3WatchSilent"];
        }
        queue = result;
        then = "monkStep";
        beat = "monkStep";
      } else {
        if (picked === 0) {
          setFlag("comforted_pilgrim_monastery");
          result = ["p3PilgrimComfort1", "p3PilgrimComfort2"];
        } else if (picked === 1) {
          setFlag("prayed_over_pilgrim_monastery");
          result = ["p3PilgrimPray1", "p3PilgrimPray2"];
        } else {
          setFlag("ignored_pilgrim_monastery");
          result = ["p3PilgrimIgnore"];
        }
        queue = result;
        then = "free";
        beat = "free";
      }
      line = { key: result[0], until: frame + hold(result[0]) };
      queue = result.slice(1);
      ask = null;
      frozen = true;
      // the gate's answer is the first beat that cannot be replayed cheaply (§0.3's checkpoints)
      if (beat === "monkStep") persist({ ...s, x, z, yaw, flags, verses, misses, whispers }, { gate: true, verse: 0 }, "p3");
    }
  }

  // the monk steps aside while the next person is noticed
  if (beat === "monkStep" && monkShift < 1) monkShift = Math.min(1, monkShift + 1 / 90);
  if (pauseUntil > 0 && frame >= pauseUntil) {
    pauseUntil = -1;
    line = { key: "p3PilgrimOpen1", until: frame + hold("p3PilgrimOpen1") };
    queue = ["p3PilgrimOpen2"];
    then = "pilgrim";
  }

  // the trail: the second line at z ≤ −90, the gate's line and bell 28 m out (C6: the fog still eats the figures),
  // and the monk's encounter at the threshold
  if (phase === 1 && beat === "trail") {
    if (!line && z <= -90) line = { key: "p3Trail2", until: frame + hold("p3Trail2") };
    if (!gated && z <= -140) {
      gated = true;
      press("bell", -10);
      line = { key: "p3Gate", until: frame + hold("p3Gate") };
    }
    if (z <= GATE_TRIGGER_Z) {
      beat = "gate";
      phase = 2;
      chantDb = -4;
      line = { key: "p3WatchOpen1", until: frame + hold("p3WatchOpen1") };
      queue = ["p3WatchOpen2"];
      then = "watch";
      frozen = true;
    }
  }

  // the door, the Icon, the way out: what `E` would touch from where he stands
  const nearDoor = Math.abs(z - -180.8) < 1.15 && Math.abs(x) < 1.6;
  const nearIcon = Math.abs(z - ICON_ACT_Z) < 1.4 && Math.abs(x) < 1.3;
  ui =
    phase === 2 && beat === "free" && nearDoor && !frozen
      ? { id: "door", label: "p3PromptEnter" }
      : phase === 3 && nearIcon && !frozen && !psalm
        ? { id: "icon", label: "p3PromptIcon" }
        : phase === 6 && beat === "exit" && nearDoor && !frozen && endT < 0
          ? { id: "leave", label: "p3PromptLeave" }
          : null;

  if (ui && pressed.includes("e")) {
    if (ui.id === "door") {
      frozen = true;
      queue = ["p3Church2"];
      line = { key: "p3Church1", until: frame + hold("p3Church1") };
      then = "nave";
      beat = "nave";
      chantDb = -2;
      ui = null;
    } else if (ui.id === "icon") {
      frozen = true;
      phase = 4;
      beat = "psalm";
      psalm = { i: 0, mode: "prompt" };
      prompt = { key: KEYS[0], age: 0, cue: "p3WhisperCue1" };
      chantDb = -2;
      ui = null;
    } else {
      frozen = true;
      beat = "exit";
      endT = frame;
      ui = null;
      persist({ ...s, x, z, yaw, flags, verses, misses, whispers, dawn }, { gate: true, pilgrim: true, verse: 5, dawn: true }, "ending");
    }
  }

  // the psalm: prompt, then the verse as his own, then the light — three times, then the storm
  if (psalm) {
    const i = psalm.i;
    const verseKey: LineKey = ["p3Verse1", "p3Verse2", "p3Verse3", "p3Verse4", "p3Verse5"][i] as LineKey;
    if (psalm.mode === "prompt") {
      if (!prompt) {
        prompt = { key: KEYS[i * 2], age: 0, cue: ["p3WhisperCue1", "p3WhisperCue2", "p3WhisperCue3"][i] as LineKey };
      }
    }
    if (psalm.mode === "prompt" && prompt) {
      const age = prompt.age + 1;
      if (pressed.includes(prompt.key.toLowerCase())) {
        whispers += 1;
        icon = ENERGY[i];
        prompt = null;
        line = { key: "p3WhisperOk", until: frame + hold("p3WhisperOk") };
        psalm = { i, mode: "ok" };
      } else if (age > PROMPT_FRAMES) {
        misses += 1;
        prompt = null;
        line = { key: "p3WhisperMiss", until: frame + hold("p3WhisperMiss") };
        psalm = { i, mode: "miss" };
      } else {
        prompt = { ...prompt, age };
      }
    } else if (psalm.mode === "ok" || psalm.mode === "miss") {
      if (!line) {
        verses += 1;
        line = { key: verseKey, until: frame + hold(verseKey) };
        psalm = { i, mode: "verse" };
      }
    } else if (psalm.mode === "verse") {
      if (!line) {
        if (i < 2) {
          const next = i + 1;
          const cue: LineKey = ["p3WhisperCue2", "p3WhisperCue3"][next - 1] as LineKey;
          psalm = { i: next, mode: "prompt" };
          prompt = { key: KEYS[next * 2], age: 0, cue };
        } else {
          // the tribulation: scripted, and never a consequence of the psalm's misses
          storm = true;
          candles = false;
          icon = 0.4;
          shake = 1.8;
          chantDb = -60;
          press("rumble");
          line = { key: "p3Storm1", until: frame + hold("p3Storm1") };
          psalm = { i: 2, mode: "storm1" };
        }
      }
    } else if (psalm.mode === "storm1") {
      if (!line) {
        line = { key: "p3Storm2", until: frame + hold("p3Storm2") };
        psalm = { i, mode: "storm2" };
      }
    } else if (psalm.mode === "storm2") {
      if (!line) {
        line = { key: "p3Verse4", until: frame + hold("p3Verse4") };
        psalm = { i: 3, mode: "dark1" };
        verses += 1;
      }
    } else if (psalm.mode === "dark1") {
      if (!line) {
        line = { key: "p3Verse5", until: frame + hold("p3Verse5") };
        psalm = { i: 4, mode: "dark2" };
        verses += 1;
      }
    } else if (psalm.mode === "dark2") {
      if (!line) {
        // dawn: the candles relight themselves, and the chant is warmer than the psalm's bed was
        dawn = true;
        storm = false;
        candles = true;
        icon = 5.0;
        chantDb = -6;
        press("bell", -6);
        flags = { ...flags, psalm_sung: true };
        line = { key: "p3Dawn1", until: frame + hold("p3Dawn1") };
        psalm = { i: 4, mode: "dawn1" };
      }
    } else if (psalm.mode === "dawn1") {
      if (!line) {
        line = { key: "p3Dawn2", until: frame + hold("p3Dawn2") };
        psalm = { i: 4, mode: "dawn2" };
      }
    } else if (psalm.mode === "dawn2") {
      if (!line) {
        psalm = null;
        phase = 6;
        frozen = false;
        verses = 5;
        line = { key: "p3WalkOut", until: frame + hold("p3WalkOut") };
        queue = [];
        then = "exit";
        persist({ ...s, x, z, yaw, flags, verses, misses, whispers, icon, chantDb, candles, dawn }, { gate: true, pilgrim: true, verse: 5, dawn: true }, "p3");
        saved = true;
      }
    }
  }

  // every verse delivered is a checkpoint: the psalm is the one beat a re-walk costs three minutes of
  if (verses !== s.verses) persist({ ...s, x, z, yaw, flags, verses, misses, whispers, storm }, { gate: true, pilgrim: true, verse: verses, storm, whispers, misses }, "p3");

  if (storm) chantDb = -60;

  return {
    ...s,
    x,
    z,
    yaw,
    pitch,
    gait,
    footfalls,
    prevKeys: keys,
    fade,
    phase,
    beat,
    line,
    queue,
    then,
    ask,
    frozen,
    psalm,
    prompt,
    ui,
    icon,
    candles,
    storm,
    dawn,
    shake,
    monkShift,
    pauseUntil,
    gated,
    misses,
    whispers,
    verses,
    flags,
    chantDb,
    bells,
    rumbleAt,
    steps,
    saved,
    endT,
    card,
  };
}

const SERIF = "Enara Serif";
const SANS = "Enara Sans";
const LIT = "#e6bd5c";
const BODY = "#e7dfcd";

function Faces() {
  return (
    <style>{`
      @font-face { font-family: "Enara Serif"; src: url(${staticFile("fonts/eb-garamond-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-700-normal.woff2")}) format("woff2"); font-weight: 700; }
    `}</style>
  );
}

/** The one surface: a speaker row over the body, the verse; and, under it, the question's rows. */
function Words({ s }: { s: Game }) {
  const ask = s.ask;
  const shown = ask ? LINES[ask.ask] : s.line ? LINES[s.line.key] : null;
  const who = shown?.who ?? "";
  const rows = ask?.options.length ?? 0;
  return (
    <>
      {shown && (
        <div data-allow-overlap style={{ position: "absolute", left: 0, right: 0, bottom: 96 + (ask ? rows * 44 + 18 : 0), display: "flex", justifyContent: "center", padding: "0 120px" }}>
          <div style={{ width: 860, textAlign: "center", fontFamily: SERIF, fontSize: 33, lineHeight: 1.38, letterSpacing: 0.4, color: BODY, textShadow: "0 2px 24px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)" }}>
            {who && <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, textTransform: "uppercase", color: LIT, marginBottom: 10 }}>{who}</div>}
            {shown.text}
          </div>
        </div>
      )}
      {ask &&
        ask.options.map((o, i) => (
          <div
            key={o}
            style={{
              position: "absolute",
              left: "50%",
              transform: "translateX(-50%)",
              width: 860,
              bottom: 96 + (ask.options.length - 1 - i) * 44,
              display: "flex",
              gap: 12,
              alignItems: "baseline",
              opacity: ask.hover === i ? 1 : 0.8,
            }}
          >
            <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 20, color: LIT, width: 26 }}>{i + 1}.</div>
            <div style={{ fontFamily: SERIF, fontSize: 27, color: ask.hover === i ? "#e7dfcd" : BODY, letterSpacing: 0.3 }}>{LINES[o].text}</div>
          </div>
        ))}
    </>
  );
}

export function Path3Route() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const quality = ((defaultProps as { quality?: Tier }).quality ?? "medium") as Tier;
  const debug = Boolean((defaultProps as { debug?: boolean }).debug);
  const wall = ((defaultProps as { wall?: Wall }).wall ?? "open") as Wall;
  const boot = bootLine(wall);
  const s = useGameState(initialFor(wall), step);

  const limp = Math.abs(Math.sin(Math.PI * s.gait)) * 0.05;
  const sway = Math.sin(Math.PI * s.gait) * 0.045;
  const nod = Math.sin(2 * Math.PI * s.gait) * 0.014;
  const shakeX = s.shake > 0 ? Math.sin(frame * 1.9) * 0.02 * s.shake : 0;
  const shakeY = s.shake > 0 ? Math.cos(frame * 2.3) * 0.016 * s.shake : 0;
  const promptLeft = s.prompt ? 1 - s.prompt.age / PROMPT_FRAMES : 0;
  const chant = Math.pow(10, s.chantDb / 20);
  const card = s.card;
  // the light pass: the Icon's steps and the candles' going out arrive over 1.5 s, and the storm over 2 s. The state
  // machine still steps them on the beat (and the HUD still prints the stepped value); only the light travels.
  const iconShown = eased("p3-icon", s.icon, frame, 100);
  const candleMix = eased("p3-candles", s.candles ? 1 : 0, frame, 100);
  const stormMix = eased("p3-storm", s.storm ? 1 : 0, frame, 120);

  return (
    <AbsoluteFill style={{ background: "#07080a", overflow: "hidden" }}>
      <Faces />
      <Monastery
        x={s.x + shakeX}
        z={s.z}
        yaw={s.yaw}
        pitch={s.pitch + shakeY}
        sway={sway}
        rise={-limp}
        nod={nod}
        frame={frame}
        quality={quality}
        wall={s.wall}
        icon={iconShown}
        candles={s.candles}
        candleMix={candleMix}
        storm={s.storm}
        stormMix={stormMix}
        dawn={s.dawn}
        monkShift={s.monkShift}
      />

      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.42) 78%, rgba(0,0,0,0.7) 100%)" }} />

      {/* the chant is the room's presence; its gain is the distance, and the silence is the tribulation */}
      {s.chantDb > -50 && <Audio src={staticFile("audio/chant.ogg")} loop volume={chant} />}
      {(s.storm || (s.dawn && s.verses >= 5)) && <Audio src={staticFile("audio/wind.wav")} loop volume={s.storm ? 0.4 : 0.12} gainDb={s.storm ? -8 : -16} />}
      {s.storm && <Audio src={staticFile("audio/heartbeat.ogg")} loop volume={0.25} />}
      {s.bells
        .filter((b) => frame - b.f < 240)
        .map((b) => (
          <Sequence key={`bell-${b.f}`} from={b.f} durationInFrames={180}>
            <Audio src={staticFile("audio/bell.wav")} volume={0.8} gainDb={b.db} />
          </Sequence>
        ))}
      {s.rumbleAt >= 0 && frame - s.rumbleAt < 600 && (
        <Sequence from={s.rumbleAt} durationInFrames={600}>
          <Audio src={staticFile("audio/rumble.ogg")} volume={0.63} gainDb={-4} />
        </Sequence>
      )}
      {s.steps
        .filter((f) => frame - f < 30)
        .map((f) => (
          <Sequence key={`step-${f}`} from={f} durationInFrames={26}>
            <Audio src={staticFile("audio/step.wav")} gainDb={-9} volume={0.5} />
          </Sequence>
        ))}

      {/* the psalm's citation, in the card slot: no verse number, no translation, no quotation marks */}
      {s.verses > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 158, display: "flex", justifyContent: "center" }}>
          <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.52)" }}>{LINES.p3PsalmCite.text}</div>
        </div>
      )}

      <Words s={s} />

      {/* the prompt: the key he has to say, the verse fragment he is about to say */}
      {s.prompt && (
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
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 27, letterSpacing: 0.3, color: "rgba(231,223,203,0.66)", maxWidth: 430 }}>
            {LINES[s.prompt.cue].text}
          </div>
        </div>
      )}

      {/* an interactable: the same slot, the key that opens it */}
      {s.ui && (
        <div data-allow-overlap style={{ position: "absolute", left: 0, right: 0, bottom: 214, display: "flex", justifyContent: "center", alignItems: "center", gap: 26 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 12,
              border: "1.5px solid rgba(236,228,212,0.4)",
              background: "rgba(6,9,14,0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: SANS,
              fontWeight: 600,
              fontSize: 28,
              color: "rgba(240,233,219,0.92)",
            }}
          >
            E
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 28, letterSpacing: 0.4, color: "rgba(231,223,203,0.8)" }}>{LINES[s.ui.label].text}</div>
        </div>
      )}

      <div style={{ position: "absolute", inset: 0, background: "#050607", opacity: card > 0 ? card : Math.max(s.fade, 0), pointerEvents: "none" }} />

      {card > 0 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: card }}>
          <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.42)", marginBottom: 20 }}>{LINES.p3PsalmCite.text}</div>
          <div style={{ fontFamily: SERIF, fontSize: 44, letterSpacing: 4.4, color: "#e9e1cf" }}>{LINES.p3Card.text}</div>
        </div>
      )}

      <Mix lufs={-14} ceiling={-1.5} />
      {debug && (
        <div style={{ position: "absolute", left: 16, bottom: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.75)", letterSpacing: 0.5 }}>
          {`f${frame} p3 ${s.beat} phase${s.phase} z${s.z.toFixed(1)} x${s.x.toFixed(1)} verse${s.verses} miss${s.misses} whisper${s.whispers} icon${s.icon.toFixed(1)} chant${s.chantDb.toFixed(0)} flag${Object.keys(s.flags).join(",") || "-"} q${quality}`}
          <br />{boot}
        </div>
      )}
    </AbsoluteFill>
  );
}
