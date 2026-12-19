// Enara — Path 2, the Tower of Babel. Entered when the forest recorded choice === "babel".
//
// One fold, six phases (handoffs/paths23-content.md section 1.1): the town walk and the beggar, the theft, the tower
// in the sky, the thief at the ramp's foot, the climb with its three marks, the summit with five tongues and the
// third decision, the punishment and the wind, the glide, the landing and the card.
//
// Path 2 has no timed input and no interactable — Godot built none, and §1.4 says keep it that way. There is nothing
// to miss, nothing that kills, and the prayer prompt never appears: the man is healed and has stopped saying it. The
// one descent is the scripted glide. Every word is in components/path2-lines.ts, verbatim.
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { padKeys } from "./gamepad";
import { Mix } from "raea/audio";
import { BabelTown, PLATFORM_HALF, PLATFORM_Y, RAMP_FOOT_Z, SWEEP, TOWER_Z, angleAfter, groundAt, radiusAt, rampHeading, rampHeight } from "./babel-town";
import { BABBLE, BABBLE_FRAMES, FLAGS, KING, LINES, OPTIONS, RESULTS, type LineKey } from "./path2-lines";
import { bootLine, loadSave, writeSave, type SaveV2 } from "./game-save";

export const FPS = 60;
export const WIDTH = 1280;
export const HEIGHT = 720;

const WALK = 3.3;
const STRIDE = 1.75;
const TURN_RATE = 0.035;
const TURN_RATE_POINTER = 0.016;
const PITCH_POINTER = 0.009;
/** Godot's dialogue rate: 26 ms a character, and a key finishes the line early. */
const MS_PER_CHAR = 1.56;

/** The town's walk: where each thing in it happens. Godot's trigger boxes, read at their near face. */
const BEGGAR_Z = -14;
const THEFT_Z = -32;
const TOWER_Z_TRIGGER = -55;
const THIEF_Z = -82;
const TOWN_START_Z = 8;
/** The first step of the ramp, and the last. */
const RAMP_FOOT = { x: 0, z: RAMP_FOOT_Z + 0.9 };
/** Where he stands on the platform once the coil lets him off: two steps in from the gap, facing the town. */
const SUMMIT_STANCE = { x: 0, z: TOWER_Z - 1.6 };
/** The gap in the parapet: the ramp's own opening, on the far side of the platform. */
const GAP_HALF = 1.5;

type Phase = 1 | 2 | 3 | 4 | 5 | 6;
type Beat =
  | "town"
  | "beggar"
  | "beggarAfter"
  | "theft"
  | "tower"
  | "thief"
  | "thiefAfter"
  | "free"
  | "climb"
  | "arrive"
  | "summit"
  | "punish"
  | "edge"
  | "glide"
  | "landing"
  | "card";

type Then =
  | "beggarAsk"
  | "townFree"
  | "thiefAsk"
  | "climbStart"
  | "kingAsk"
  | "punishStart"
  | "edge"
  | "landing"
  | "card";

interface Cue {
  key: LineKey;
  start: number;
  until: number;
}

interface Ask {
  ask: LineKey;
  options: readonly LineKey[];
  picked: number | null;
  /** the row the choice keys step (pad X/Y, the D-pad, the arrows); Enter takes it */
  hover: number | null;
  start: number;
}

interface P2 {
  beggar: number | null;
  flint: number | null;
  king: number | null;
  climb: number;
  punished: boolean;
  glided: boolean;
}

interface Sound {
  f: number;
  kind: "step" | "whip" | "crash" | "rumble";
}

interface Game {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  gait: number;
  footfalls: number;
  prevKeys: string[];
  fade: number;
  phase: Phase;
  beat: Beat;
  line: Cue | null;
  queue: LineKey[];
  then: Then | null;
  ask: Ask | null;
  frozen: boolean;
  flags: Record<string, true>;
  p2: P2;
  /** the one-shot triggers of the walk: each fires once, and a resume knows which already did */
  fired: { townEntry?: true; beggar?: true; theft?: true; tower?: true; thief?: true };
  /** where on the coil he is, in radians from the ramp's foot, unwrapped */
  ang: number;
  /** frames of the scripted walk from the ramp's head onto the platform */
  settle: number;
  settleFrom: { x: number; z: number; yaw: number };
  /** 0..1: the punishment's sky; 0..1: the king's fall */
  sky: number;
  fall: number;
  shake: number;
  /** the parapet's gap is open and the stone beyond it is air */
  gap: boolean;
  /** the slaves stop and the town goes still */
  still: number;
  /** the babble's index, or -1, and the frame the punishment began */
  babble: number;
  punishT: number;
  /** the frame the rail went, and the view turned to the gap */
  edgeT: number;
  /** the wind's level, in dB, and the glide's own clock in seconds */
  windDb: number;
  glideT: number;
  sounds: Sound[];
  saved: boolean;
  endT: number;
  card: number;
}

const ZERO_P2: P2 = { beggar: null, flint: null, king: null, climb: 0, punished: false, glided: false };

function fresh(): Game {
  return {
    x: 0,
    y: 0,
    z: TOWN_START_Z,
    yaw: Math.PI,
    pitch: -0.04,
    gait: 0,
    footfalls: 0,
    prevKeys: [],
    fade: 1,
    phase: 1,
    beat: "town",
    line: null,
    queue: [],
    then: null,
    ask: null,
    frozen: false,
    flags: {},
    p2: { ...ZERO_P2 },
    fired: {},
    ang: 0,
    settle: 0,
    settleFrom: { x: 0, z: 0, yaw: 0 },
    sky: 0,
    fall: 0,
    shake: 0,
    gap: false,
    still: 0,
    babble: -1,
    punishT: -1,
    edgeT: -1,
    windDb: -16,
    glideT: 0,
    sounds: [],
    saved: false,
    endT: -1,
    card: 0,
  };
}

/** What the save says, if it says Path 2. game-save.ts owns the format: this only reads the block.
 *  The choice is not enough: the forest writes `{choice: "babel", scene: null}` at the junction, so a slot that has
 *  not yet been Path 2's own (`scene: "p2"`) is the chapter's beginning, not a checkpoint inside it. */
function savedP2(save: SaveV2 | null): { p2: Partial<P2>; flags: Record<string, true>; at: { x: number | null; y: number | null; z: number | null; yaw: number | null } } | null {
  if (!save || save.choice !== "babel" || save.scene !== "p2") return null;
  const p2 = (save.p2 ?? null) as Partial<P2> | null;
  return { p2: p2 ?? {}, flags: save.flags ?? {}, at: { x: save.x, y: save.y, z: save.z, yaw: save.yaw } };
}

/** Where on the coil a saved position stands, unwrapped from the ramp's foot. The coil is a circle of `radiusAt`, so
 *  the angle is the position: nothing of it has to be stored that §0.3 does not already keep (x, y, z, yaw). */
function angleOf(x: number, z: number): number {
  const a = Math.atan2(x, z - TOWER_Z);
  return a < 0 ? a + Math.PI * 2 : a;
}

/** A run that was left part-way: the beggar's beat, the coil he was on, the summit, or the card. */
function resumed(): Game {
  const base = fresh();
  const found = savedP2(loadSave());
  if (!found) return base;
  const p2 = { ...ZERO_P2, ...found.p2 };
  const flags = found.flags;
  const { at } = found;
  const common = { p2, flags, saved: true, fade: 1 };
  const inTown = typeof at.z === "number" ? Math.min(TOWN_START_Z, Math.max(RAMP_FOOT_Z + 0.6, at.z)) : null;
  const atTown = (z: number) => (inTown === null ? z : inTown);
  if (p2.glided) {
    // the path was walked to its card: the last frame, and nothing after it
    return { ...base, ...common, phase: 6, beat: "card", card: 1, endT: 0, x: 0, z: -46, y: 0, yaw: 0.4 };
  }
  if (p2.king !== null) {
    // the summit's answer was given: the punishment is the next thing, and nothing before it need be replayed
    return {
      ...base,
      ...common,
      phase: 4,
      beat: "punish",
      x: SUMMIT_STANCE.x,
      z: SUMMIT_STANCE.z,
      y: PLATFORM_Y,
      yaw: 0,
      frozen: true,
      fired: { townEntry: true, beggar: true, theft: true, tower: true, thief: true },
    };
  }
  if (p2.flint !== null) {
    // the coil is the next thing he walks: back onto it at the angle the slot kept, or at its foot
    const fired = { townEntry: true, beggar: true, theft: true, tower: true, thief: true } as const;
    const y = typeof at.y === "number" ? at.y : 0;
    if (y > 0.9) {
      const ang = Math.min(SWEEP - 0.02, Math.max(0.02, angleOf(at.x ?? 0, at.z ?? TOWER_Z + 32)));
      const r = radiusAt(ang);
      return {
        ...base,
        ...common,
        phase: 2,
        beat: "climb",
        ang,
        x: Math.sin(ang) * r,
        z: TOWER_Z + Math.cos(ang) * r,
        y: rampHeight(ang),
        yaw: Math.PI + ang,
        fired: { ...fired },
      };
    }
    return { ...base, ...common, phase: 1, beat: "free", z: atTown(RAMP_FOOT_Z + 3), x: 0, fired: { ...fired } };
  }
  if (p2.beggar !== null) {
    // past the beggar's answer, before the theft
    return { ...base, ...common, phase: 1, beat: "free", z: atTown(-36), x: 0, fired: { townEntry: true, beggar: true } };
  }
  // the beggar's beat is the checkpoint here: he has not answered yet
  return { ...base, ...common, phase: 1, beat: "free", z: atTown(-22), x: 0, fired: { townEntry: true } };
}

let start: Game | null = null;
/** The first state, read on the first draw — never at import: the entry turns saving on after this module has loaded
 *  (components/game-save.ts enableSave), so a state built at load would always be a fresh chapter. */
export const initialState = (): Game => (start ??= resumed());

let bootText: string | null = null;
/** What the composition found when it booted: the save it read, or why it had none. Read at draw time, never at load,
 *  so the line reports the slot the chapter actually resumed from. */
export const boot = (): string => (bootText ??= bootLine());

/** How long a line holds: the spec's seconds where it gives them, and the typing time plus a beat where it does not. */
function hold(key: LineKey): number {
  const fixed: Partial<Record<LineKey, number>> = {
    p2TownEntry: 216,
    p2BeggarOpen: 200,
    p2FlintTaken: 204,
    p2TowerSight1: 204,
    p2TowerSight2: 240,
    p2Climb1: 252,
    p2King1: 270,
    p2King2: 270,
    p2King3: 270,
    p2King4: 270,
    p2King5: 270,
    p2KingGloss: 700,
    p2Punish1: 210,
    p2Punish2: 270,
    p2Land: 252,
  };
  return fixed[key] ?? Math.max(150, Math.round(LINES[key].text.length * MS_PER_CHAR) + 96);
}

/** The short way from a to b, in radians, whichever way round the circle the two sit. */
function turnTo(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** The town: the walk that takes him past the beggar, the theft, the tower and the thief at the ramp's foot. */
function stepTown(s: Game, x: number, z: number, yaw: number, frame: number): Partial<Game> {
  const out: Partial<Game> = { x, z, yaw };
  const fired = { ...s.fired };
  if (!fired.beggar) {
    if (z <= BEGGAR_Z) {
      fired.beggar = true;
      out.frozen = true;
      out.beat = "beggar";
      out.line = { key: "p2BeggarOpen", start: frame, until: frame + hold("p2BeggarOpen") };
      out.queue = [];
      out.then = "beggarAsk";
    }
  }
  if (!fired.theft && z <= THEFT_Z && s.p2.beggar !== null) {
    fired.theft = true;
    out.beat = "theft";
    out.shake = 0.8;
    out.line = { key: "p2FlintTaken", start: frame, until: frame + hold("p2FlintTaken") };
    out.sounds = [...s.sounds.filter((e) => frame - e.f < 240), { f: frame, kind: "whip" }];
  }
  if (!fired.tower && z <= TOWER_Z_TRIGGER) {
    fired.tower = true;
    out.beat = "tower";
    out.line = { key: "p2TowerSight1", start: frame, until: frame + hold("p2TowerSight1") };
    out.queue = ["p2TowerSight2"];
    out.then = null;
  }
  if (!fired.thief && z <= THIEF_Z) {
    fired.thief = true;
    out.frozen = true;
    out.beat = "thief";
    out.line = { key: "p2ThiefOpen1", start: frame, until: frame + hold("p2ThiefOpen1") };
    out.queue = ["p2ThiefOpen2"];
    out.then = "thiefAsk";
  }
  out.fired = fired;
  return out;
}

/** The coil. He walks the ledge and the ledge is the angle: forward adds arc (the arc is the angle times the
 *  radius, so it tightens as the coil tightens), and the ground is the angle's height. Nothing can come off it —
 *  there is a parapet on the inside and a rail on the outside, and the only way off this tower is the gap above. */
function stepClimb(s: Game, metres: number, forward: boolean, yaw: number): Partial<Game> {
  const ang = angleAfter(s.ang, metres);
  const r = radiusAt(ang);
  let heading = yaw;
  if (forward) {
    // the walk's own line: turned toward the tangent, so the coil does not become a fight with the ledge
    const diff = turnTo(heading, rampHeading(ang));
    if (Math.abs(diff) < 2.2) heading += Math.max(-0.02, Math.min(0.02, diff * 0.06));
  }
  return { ang, x: Math.sin(ang) * r, z: TOWER_Z + Math.cos(ang) * r, y: rampHeight(ang), yaw: heading };
}

export function step(s: Game, input: FrameInput, frame: number): Game {
  // the gamepad folded beside the keyboard: one keys list, one fold (components/gamepad.ts)
  const keys = padKeys(input);
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  const advance = pressed.includes("e") || pressed.includes("Enter") || pressed.includes(" ");
  let {
    x,
    y,
    z,
    yaw,
    pitch,
    gait,
    footfalls,
    fade,
    phase,
    beat,
    line,
    queue,
    then,
    ask,
    frozen,
    flags,
    p2,
    fired,
    ang,
    settle,
    settleFrom,
    sky,
    fall,
    shake,
    gap,
    still,
    babble,
    punishT,
    edgeT,
    windDb,
    glideT,
    sounds,
    saved,
    endT,
    card,
  } = s;
  let prevKeys = keys;
  const say = (keys2: readonly LineKey[], next: Then | null) => {
    if (keys2.length === 0) return;
    line = { key: keys2[0], start: frame, until: frame + hold(keys2[0]) };
    queue = [...keys2.slice(1)];
    then = next;
  };
  const cue = (kind: Sound["kind"]) => {
    sounds = [...sounds.filter((e) => frame - e.f < 260), { f: frame, kind }];
  };
  const checkpoint = (scene: "p2" | "ending") => {
    writeSave({
      choice: "babel",
      scene,
      flags,
      p2: { ...p2 } as unknown as Record<string, unknown>,
      x,
      y,
      z,
      yaw,
      healed: true,
    });
    saved = true;
  };

  if (fade > 0) fade = Math.max(0, fade - 1 / 132);
  if (shake > 0) shake = Math.max(0, shake - 0.014);

  // ---- the card: the last frame of the path, and nothing walks after it
  if (beat === "card") {
    return { ...s, fade: Math.min(1, fade + 1 / 90), card: Math.min(1, (frame - endT) / 120), prevKeys, line: null, ask: null, queue: [] };
  }

  // ---- the arrival: eight steps of stone that the coil hands him onto, then the platform
  if (settle > 0) {
    const t = 1 - settle / 44;
    const e = t * t * (3 - 2 * t);
    x = settleFrom.x + (SUMMIT_STANCE.x - settleFrom.x) * e;
    z = settleFrom.z + (SUMMIT_STANCE.z - settleFrom.z) * e;
    yaw = settleFrom.yaw + turnTo(settleFrom.yaw, 0) * e;
    if (settle === 1) yaw = 0;
    y = PLATFORM_Y;
    settle -= 1;
    if (settle === 0) {
      // the five tongues, then the one sentence under them
      beat = "summit";
      say([...KING.map((k) => k.key), "p2KingGloss"] as LineKey[], "kingAsk");
    }
    return { ...s, x, y, z, yaw, settle, beat, line, queue, then, prevKeys, phase, fade, shake };
  }

  // ---- a decision: three rows, the number keys or the pointer, and no timeout. The choice keys step a highlight
  // and Enter takes it, the way Path 1's menus read the same keys (pad: X up, Y down, A/Start confirm).
  if (ask) {
    let pick = [1, 2, 3].findIndex((n) => pressed.includes(String(n))) + 1;
    if (pressed.includes("ArrowUp")) ask = { ...ask, hover: Math.max(0, (ask.hover ?? 0) - 1) };
    if (pressed.includes("ArrowDown")) ask = { ...ask, hover: Math.min(2, (ask.hover ?? -1) + 1) };
    if (pick <= 0 && pressed.includes("Enter") && ask.hover !== null) pick = (ask.hover ?? 0) + 1;
    if (pick > 0) {
      const group: "beggar" | "thief" | "king" = ask.options === OPTIONS.beggar ? "beggar" : ask.options === OPTIONS.thief ? "thief" : "king";
      const flag = FLAGS[group][pick - 1];
      flags = { ...flags, [flag]: true };
      // the block's own field name: the thief's answer is `flint` (§0.3's p2), not a key of the ask's name
      p2 = { ...p2, [group === "thief" ? "flint" : group]: pick } as P2;
      const next: Then = group === "beggar" ? "townFree" : group === "thief" ? "climbStart" : "punishStart";
      const results = RESULTS[group][pick - 1] as readonly LineKey[];
      ask = null;
      if (group === "king") {
        // the answer is remembered before the sky drops, and the sky drops on the line's last words
        beat = "summit";
      }
      say(results, next);
    }
    return { ...s, prevKeys, x, y, z, yaw, pitch, flags, p2, ask, line, queue, then, beat, fade, shake, sounds };
  }

  // ---- the scripted lines: each holds for its own time, and a key may finish it early
  if (line && (frame >= line.until || advance)) {
    line = null;
    if (queue.length > 0) {
      const next = queue[0];
      queue = queue.slice(1);
      line = { key: next, start: frame, until: frame + hold(next) };
    } else if (then) {
      const want = then;
      then = null;
      if (want === "beggarAsk") {
        frozen = true;
        beat = "beggar";
        ask = { ask: "p2BeggarAsk", options: OPTIONS.beggar, picked: null, hover: null, start: frame };
      } else if (want === "townFree") {
        frozen = false;
        beat = "free";
        still = 0;
        say(["p2TownAverted"], null);
        checkpoint("p2");
      } else if (want === "thiefAsk") {
        frozen = true;
        beat = "thief";
        ask = { ask: "p2ThiefAsk", options: OPTIONS.thief, picked: null, hover: null, start: frame };
      } else if (want === "climbStart") {
        frozen = false;
        phase = 2;
        beat = "climb";
        ang = 0.02;
        x = Math.sin(ang) * radiusAt(ang);
        z = TOWER_Z + Math.cos(ang) * radiusAt(ang);
        y = rampHeight(ang);
        checkpoint("p2");
      } else if (want === "kingAsk") {
        frozen = true;
        ask = { ask: "p2KingAsk", options: OPTIONS.king, picked: null, hover: null, start: frame };
        // the king's answer is the summit's last beat, and a save here is a save at the summit
        checkpoint("p2");
      } else if (want === "punishStart") {
        phase = 4;
        beat = "punish";
        frozen = true;
        punishT = frame;
        babble = 0;
        shake = 2;
        still = 1;
        windDb = -4;
        cue("crash");
        cue("rumble");
        // the first closing line lands at 3.5 s, under the babble; the second follows it, and its last words
        // are where the rail goes
        line = { key: "p2Punish1", start: frame + 210, until: frame + 210 + hold("p2Punish1") };
        queue = ["p2Punish2"];
        then = "edge";
        flags = { ...flags, babel_climbed: true };
        p2 = { ...p2, climb: 3, punished: true };
      } else if (want === "edge") {
        gap = true;
        frozen = false;
        beat = "edge";
        still = 1;
        windDb = -2;
        edgeT = frame;
        checkpoint("p2");
      } else if (want === "landing") {
        phase = 6;
        beat = "landing";
        p2 = { ...p2, glided: true, punished: true };
        flags = { ...flags, babel_descended: true };
        y = 0;
        windDb = -22;
        say(["p2Land"], "card");
      } else if (want === "card") {
        beat = "card";
        endT = frame;
        checkpoint("ending");
      }
    }
  }

  // ---- the babble: eight fragments, 0.45 s each, under the closing lines, then it stops
  if (beat === "punish" && punishT >= 0) {
    const t = frame - punishT;
    sky = Math.min(1, t / 150);
    fall = Math.min(1, Math.max(0, (t - 40) / 96));
    const i = Math.floor((t - 24) / BABBLE_FRAMES);
    babble = t >= 24 && i >= 0 && i < BABBLE.length && t < 24 + BABBLE.length * BABBLE_FRAMES ? i : -1;
  }

  // the first thing he reads in this valley: once, on the fade-in
  if (!fired.townEntry && phase === 1) {
    fired = { ...fired, townEntry: true };
    if (!line) say(["p2TownEntry"], null);
  }

  // ---- look and walk
  const steering = keys.includes("a") || keys.includes("d") || keys.includes("ArrowLeft") || keys.includes("ArrowRight");

  if ((beat === "edge" || phase >= 5) && sky > 0.42) sky = Math.max(0.42, sky - 0.006);

  // the rail has gone: the view turns itself to the gap, and his feet stay still while it does
  const turningToGap = beat === "edge" && edgeT >= 0 && !steering && Math.abs(turnTo(yaw, Math.PI)) > 0.02;
  if (turningToGap) {
    yaw += Math.max(-0.07, Math.min(0.07, turnTo(yaw, Math.PI) * 0.16));
    pitch += (-0.34 - pitch) * 0.04;
  }

  const canWalk = !frozen && !ask && beat !== "card" && settle <= 0;
  if (canWalk) {
    const turn = (keys.includes("a") || keys.includes("ArrowLeft") ? 1 : 0) - (keys.includes("d") || keys.includes("ArrowRight") ? 1 : 0);
    if (phase !== 5) yaw += turn * TURN_RATE;
    if (input.pointer) {
      const ox = (input.pointer.x - WIDTH / 2) / (WIDTH / 2);
      const oy = (input.pointer.y - HEIGHT / 2) / (HEIGHT / 2);
      if (Math.abs(ox) > 0.12) yaw -= (ox - Math.sign(ox) * 0.12) * TURN_RATE_POINTER;
      if (Math.abs(oy) > 0.16) pitch -= (oy - Math.sign(oy) * 0.16) * PITCH_POINTER;
    }
    const forward = keys.includes("w") || keys.includes("ArrowUp");
    const back = keys.includes("s") || keys.includes("ArrowDown");
    pitch = Math.max(-0.85, Math.min(0.75, pitch));

    if (phase === 5) {
      // the glide is a mode, not a physics engine: the air carries him, and the only control is where he faces
      glideT += 1 / FPS;
      const vy = Math.min(12, 2.4 + glideT * 0.9);
      y -= vy / FPS;
      const drift = (9.0 + (forward ? 2.4 : 0) + (back ? -2.4 : 0)) / FPS;
      x += Math.sin(yaw) * drift;
      z += Math.cos(yaw) * drift;
      pitch = Math.max(-0.3, pitch - 0.0015);
      // the only ground under this descent is the valley: the coil is a hundred metres above it, and he is not
      // landing on it
      const floor = Math.min(0, groundAt(x, z));
      if (y <= floor) {
        y = floor;
        phase = 6;
        beat = "landing";
        p2 = { ...p2, glided: true, punished: true };
        flags = { ...flags, babel_descended: true };
        windDb = -22;
        say(["p2Land"], "card");
        // the landing is still the chapter: `p2Land` has not played yet and the card is after it, so the slot keeps
        // scene "p2" here — the card's own beat (below) is what writes "ending" (§3.1's last frames: land, p2Land,
        // the card, then scene "ending")
        checkpoint("p2");
      }
      return {
        ...s, x, y, z, yaw, pitch, phase, beat, line, queue, then, flags, p2, prevKeys, fade, shake, windDb, glideT, sounds, babble, punishT, sky, fall, still, gap, card, endT,
      };
    }

    const dist = turningToGap ? 0 : ((forward ? 1 : 0) - (back ? 1 : 0) * 0.55) * (WALK / FPS);
    if (dist !== 0) {
      gait += Math.abs(dist) / STRIDE;
      while (gait >= 1) {
        gait -= 1;
        footfalls += 1;
        cue("step");
      }
    }
    const nx = x + Math.sin(yaw) * dist;
    const nz = z + Math.cos(yaw) * dist;

    if (phase === 2) {
      const on = stepClimb(s, dist, forward, yaw);
      x = on.x ?? x;
      z = on.z ?? z;
      y = on.y ?? y;
      yaw = on.yaw ?? yaw;
      ang = on.ang ?? ang;
    } else if (phase === 3 || phase === 4) {
      // the platform, its parapet, and the one gap in it
      let cz = Math.min(TOWER_Z + PLATFORM_HALF - 0.45, Math.max(TOWER_Z - PLATFORM_HALF + 0.45, nz));
      let cx = Math.max(-PLATFORM_HALF + 0.45, Math.min(PLATFORM_HALF - 0.45, nx));
      if (gap && Math.abs(cx) < GAP_HALF) cz = nz;
      x = cx;
      z = cz;
      y = PLATFORM_Y;
      if (gap && Math.abs(x) < GAP_HALF && z < TOWER_Z - PLATFORM_HALF - 0.2) {
        // he is out over the drop: the coil's rail is gone, and the air takes him
        phase = 5;
        beat = "glide";
        glideT = 0.6;
        windDb = -4;
        checkpoint("p2");
      }
    } else if (phase === 1) {
      x = Math.max(-6.1, Math.min(6.1, nx));
      z = Math.min(TOWN_START_Z, Math.max(RAMP_FOOT_Z + 0.6, nz));
      y = 0;
      const town = stepTown({ ...s, x, z, yaw, flags, p2, fired, line, queue, then, frozen, beat, sounds }, x, z, yaw, frame);
      if (town.frozen !== undefined) frozen = town.frozen;
      if (town.beat) beat = town.beat;
      if (town.line !== undefined) line = town.line;
      if (town.queue) queue = town.queue;
      if (town.then !== undefined) then = town.then;
      if (town.shake !== undefined) shake = town.shake;
      if (town.sounds) sounds = town.sounds;
      if (town.fired) fired = town.fired;
    }
    if (phase === 2) {
      if (ang >= SWEEP - 0.004) {
        // the coil's head: the platform, and the town opening in front of him
        phase = 3;
        beat = "arrive";
        frozen = true;
        settle = 44;
        settleFrom = { x, z, yaw };
      }
      // the three marks of the climb, at 25, 50 and 75 per cent of the rise
      const frac = y / PLATFORM_Y;
      const mark = frac >= 0.75 ? 3 : frac >= 0.5 ? 2 : frac >= 0.25 ? 1 : 0;
      if (mark > p2.climb && !line) {
        p2 = { ...p2, climb: mark };
        say([(["p2Climb1", "p2Climb2", "p2Climb3"] as LineKey[])[mark - 1]], null);
        // a mark on the coil is a checkpoint: the slot keeps the height, and the angle comes back from x/z
        checkpoint("p2");
      }
    }
  }

  if ((beat === "edge" || phase >= 5) && sky > 0.42) sky = Math.max(0.42, sky - 0.006);

  // the rail has gone: the view turns itself to the gap and stops the moment his own hand steers
  // once he is down, he turns back to the tower: the last thing the path shows him is that it still stands
  if (beat === "landing" && !steering) {
    const d = turnTo(yaw, 0);
    if (Math.abs(d) > 0.02) yaw += Math.max(-0.025, Math.min(0.025, d * 0.05));
    pitch += (0.22 - pitch) * 0.03;
  }

  // the wind: low in the town, rising with the coil, loudest at the crown, and gone quiet once he lands
  if (phase === 1) windDb = -16;
  else if (phase === 2) windDb = -16 + (y / PLATFORM_Y) * 12;
  else if (phase === 3 && beat !== "punish") windDb = -6;
  else if (phase === 3 && beat === "punish") windDb = -4;

  if (!saved && phase === 1 && z < -34) checkpoint("p2");

  return {
    ...s,
    x,
    y,
    z,
    yaw,
    pitch,
    gait,
    footfalls,
    prevKeys,
    fade,
    phase,
    beat,
    line,
    queue,
    then,
    ask,
    frozen,
    flags,
    p2,
    fired,
    ang,
    settle,
    settleFrom,
    sky,
    fall,
    shake,
    gap,
    still,
    babble,
    punishT,
    edgeT,
    windDb,
    glideT,
    sounds,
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

/** One text surface: the speaker row, the body typing at the Godot rate, and the decision's rows under it. */
function Words({ s, frame }: { s: Game; frame: number }) {
  const ask = s.ask;
  const shown = ask ? LINES[ask.ask] : s.line ? LINES[s.line.key] : null;
  const start = ask ? ask.start : s.line ? s.line.start : frame;
  const typed = shown ? Math.min(shown.text.length, Math.max(0, Math.floor((frame - start) / MS_PER_CHAR))) : 0;
  const rows = ask?.options.length ?? 0;
  return (
    <>
      {shown && (
        <div
          data-allow-overlap
          style={{ position: "absolute", left: 0, right: 0, bottom: 96 + (ask ? rows * 46 + 22 : 0), display: "flex", justifyContent: "center", padding: "0 120px" }}
        >
          <div
            style={{
              width: 860,
              textAlign: "center",
              fontFamily: SERIF,
              fontSize: 33,
              lineHeight: 1.38,
              letterSpacing: 0.4,
              color: BODY,
              textShadow: "0 2px 24px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)",
            }}
          >
            {shown.who && (
              <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, textTransform: "uppercase", color: LIT, marginBottom: 10 }}>{shown.who}</div>
            )}
            {shown.text.slice(0, typed)}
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
              bottom: 96 + (ask.options.length - 1 - i) * 46,
              display: "flex",
              gap: 12,
              alignItems: "baseline",
              opacity: ask.hover === i ? 1 : 0.82,
            }}
          >
            <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 20, color: LIT, width: 26 }}>{i + 1}.</div>
            <div style={{ fontFamily: SERIF, fontSize: 27, color: ask.hover === i ? "#e7dfcd" : BODY, letterSpacing: 0.3 }}>{LINES[o].text}</div>
          </div>
        ))}
    </>
  );
}

/** The king's tongue, in the card slot: the tag is the small-caps line, and the line itself stays clean. */
function Tongue({ s, frame }: { s: Game; frame: number }) {
  if (!s.line) return null;
  const found = KING.find((k) => k.key === s.line!.key);
  if (!found) return null;
  const fadeIn = interpolate(frame, [s.line.start, s.line.start + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 172, display: "flex", justifyContent: "center", opacity: 0.72 * fadeIn }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ width: 74, height: 1, background: "linear-gradient(90deg, rgba(230,189,92,0), rgba(230,189,92,0.6))" }} />
        <div style={{ fontFamily: SANS, fontSize: 13, letterSpacing: 4, color: LIT }}>{found.tag}</div>
        <div style={{ width: 74, height: 1, background: "linear-gradient(90deg, rgba(230,189,92,0.6), rgba(230,189,92,0))" }} />
      </div>
    </div>
  );
}

export function Path2Route({ debug = false }: { debug?: boolean }) {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const s = useGameState(initialState(), step);
  const quality = ((defaultProps as { quality?: string }).quality ?? "medium") as string;
  const dbg = debug || Boolean((defaultProps as { debug?: boolean }).debug);
  const lite = Boolean((defaultProps as { lite?: boolean }).lite);

  const sway = Math.sin(Math.PI * s.gait) * 0.045;
  const nod = Math.sin(2 * Math.PI * s.gait) * 0.014;
  const dip = -Math.abs(Math.sin(Math.PI * s.gait)) * 0.05;
  const shakeX = s.shake > 0 ? Math.sin(frame * 1.9) * 0.02 * s.shake : 0;
  const shakeY = s.shake > 0 ? Math.cos(frame * 2.3) * 0.016 * s.shake : 0;
  const climbFrac = Math.min(1, s.y / PLATFORM_Y);
  const fogFar = s.phase === 1 ? 250 : s.phase === 2 ? 210 + climbFrac * 90 : s.phase === 3 || s.phase === 4 ? 430 : s.phase === 5 ? 320 : 330;
  const wind = Math.pow(10, s.windDb / 20);

  if (lite) {
    // a measuring mode: the fold and the camera, and nothing drawn over them
    return (
      <AbsoluteFill style={{ background: "#1a120b", overflow: "hidden" }}>
        <Faces />
        <BabelTown pose={{ x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, sway: 0, rise: 0, nod: 0, frame, phase: s.phase, sky: s.sky, fall: s.fall, gap: s.gap, still: s.still, fogFar, beggar: false, thief: false, lite: true }} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: "#1a120b", overflow: "hidden" }}>
      <Faces />
      <BabelTown
        pose={{
          x: s.x + shakeX,
          y: s.y,
          z: s.z,
          yaw: s.yaw,
          pitch: s.pitch + shakeY,
          sway,
          rise: dip,
          nod,
          frame,
          phase: s.phase,
          sky: s.sky,
          fall: s.fall,
          gap: s.gap,
          still: s.still,
          fogFar,
          lite,
          card: s.card > 0.02,
          beggar: s.frozen && s.beat === "beggar" && s.p2.beggar === null ? true : s.p2.beggar === null && s.z < -12 && s.z > -30,
          thief: s.p2.flint === null && s.z < -60,
        }}
      />

      {/* the ochre night's vignette, and the punishment's dark */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 36%, rgba(0,0,0,0.44) 78%, rgba(0,0,0,0.72) 100%)" }} />
      {s.sky > 0 && <div style={{ position: "absolute", inset: 0, background: "#05070b", opacity: 0.36 * s.sky, pointerEvents: "none" }} />}

      {/* wind under everything, the whip at the theft, the tower's crash, and the boots */}
      <Audio src={staticFile("audio/wind.wav")} loop volume={Math.min(0.9, wind)} gainDb={s.windDb} />
      {s.sounds
        .filter((e) => frame - e.f < 240)
        .map((e) =>
          e.kind === "whip" ? (
            <Sequence key={`whip-${e.f}`} from={e.f} durationInFrames={90}>
              <Audio src={staticFile("audio/whip.wav")} gainDb={-16} volume={0.42} />
            </Sequence>
          ) : e.kind === "crash" ? (
            <Sequence key={`crash-${e.f}`} from={e.f} durationInFrames={200}>
              <Audio src={staticFile("audio/crash.wav")} gainDb={-4} volume={0.63} />
            </Sequence>
          ) : e.kind === "rumble" ? (
            <Sequence key={`rumble-${e.f}`} from={e.f} durationInFrames={420}>
              <Audio src={staticFile("audio/rumble.ogg")} gainDb={-6} volume={0.5} />
            </Sequence>
          ) : (
            <Sequence key={`step-${e.f}`} from={e.f} durationInFrames={24}>
              <Audio src={staticFile("audio/step.wav")} gainDb={-11} volume={0.34} />
            </Sequence>
          ),
        )}

      {/* the king's tongue, in the card slot */}
      <Tongue s={s} frame={frame} />

      {/* the babble: eight fragments, 0.45 s each, no speaker, no advance — unreadability is the beat */}
      {s.babble >= 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 120, display: "flex", justifyContent: "center", padding: "0 120px" }}>
          <div style={{ fontFamily: SERIF, fontSize: 33, letterSpacing: 0.6, color: `rgba(231,223,203,${0.5 + 0.3 * Math.sin(Math.PI * ((frame % BABBLE_FRAMES) / BABBLE_FRAMES))})` }}>
            {LINES[BABBLE[s.babble]].text}
          </div>
        </div>
      )}

      {s.babble < 0 && <Words s={s} frame={frame} />}

      {/* the fade from black at the boot, and the card's own black */}
      <div style={{ position: "absolute", inset: 0, background: "#07060a", opacity: s.card > 0 ? Math.max(s.card, s.fade) : s.fade, pointerEvents: "none" }} />

      {s.card > 0 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", opacity: s.card }}>
          <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.4)", marginBottom: 18 }}>ENARA</div>
          <div style={{ fontFamily: SERIF, fontSize: 44, letterSpacing: 4.4, color: "#e9e1cf" }}>{LINES.p2Card.text}</div>
        </div>
      )}

      <Mix lufs={-14} ceiling={-1.5} />
      {dbg && (
        <div style={{ position: "absolute", left: 16, bottom: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.78)", letterSpacing: 0.5 }}>
          {`f${frame} p2 ${s.beat} phase${s.phase} x${s.x.toFixed(1)} y${s.y.toFixed(1)} z${s.z.toFixed(1)} climb${s.p2.climb} beg${s.p2.beggar ?? "-"} fli${s.p2.flint ?? "-"} kin${s.p2.king ?? "-"} gap${s.gap ? 1 : 0} sky${s.sky.toFixed(2)} flag${Object.keys(s.flags).join(",") || "-"} q${quality}`}
          <br />
          {boot()}
        </div>
      )}
    </AbsoluteFill>
  );
}
