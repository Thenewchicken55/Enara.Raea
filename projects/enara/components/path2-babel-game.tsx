// Enara — Path 2, the Tower of Babel. A town that has forgotten God, a tower that hasn't, a king who speaks every
// tongue, and the wind that ends it. Every line is the Godot scene's own, verbatim; the scene order, the choices and
// their flags, the QTE stance and the hand-off are handoffs/paths23-content.md §1 and §3.
//
// The state at a frame is a pure fold over the keys (the slice's shape), so a render is the same walk a person plays.
// Path 2 has no timed input at all (§1.4): nothing here can kill him, the ramp's rail holds at every height, and the
// one descent in the game is the scripted glide.
import { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput, type Playtest } from "raea";
import { Bloom, Fog } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight } from "raea/light";
import { Camera3d } from "raea/camera";
import { Transform } from "raea/transform";
import { Grade, gradeLook } from "raea/post_process";
import { Mix } from "raea/audio";
import {
  BabelTown,
  PLATFORM_HALF,
  PLATFORM_TOP,
  RAMP,
  SPAWN,
  TOWER,
  groundAt,
  onPlatform,
  rampPoint,
  rampThetaNear,
  rampYaw,
  walkable,
} from "./babel-town";
import { COLUMN_LEFT, COLUMN_RIGHT, Dialogue, Flash, SERIF, SANS, optionAt } from "./dialogue";
import { FLAGS, bootLine, readSave, writeSave, type P2Save } from "../lib/enara-save";

export const FPS = 60;
export const WIDTH = 1280;
export const HEIGHT = 720;

const WALK = 3.3;
const TURN = 0.035;
const TURN_POINTER = 0.016;
const PITCH_POINTER = 0.009;
const STRIDE = 1.75;
const EYE = 1.62;
/** dialogue_system.gd:11 types at 26 ms a character, and so does this */
const FRAMES_PER_CHAR = 1.56;

/** Every line the path says, in one place: keys are stable voice ids, and Babel's five tongues take a language
 *  suffix for their file (audio/voice/p2King2.la.wav) — the tongue itself is the tag, never a prefix in the text. */
const LINES = {
  p2TownEntry: { who: "", text: "A town. Real walls, real smoke, real people." },
  p2BeggarOpen: { who: "Beggar", text: "Alms? Bread? Anything... God stopped looking at this valley years ago." },
  p2BeggarAsk: { who: "", text: "The beggar's hand stays open." },
  p2BeggarOpt1: { who: "", text: "Give him what little you have." },
  p2BeggarOpt2: { who: "", text: "Ask why the tower matters so much." },
  p2BeggarOpt3: { who: "", text: "Say nothing and walk on." },
  p2BeggarGive1: { who: "", text: "You empty your pockets into his hand — not much, but everything." },
  p2BeggarGive2: { who: "Beggar", text: "...Thank you. You're the first face that's looked at mine all season." },
  p2BeggarAsk1: { who: "You", text: "Why does everyone care so much about that tower?" },
  p2BeggarAsk2: { who: "Beggar", text: "The king promised it would reach past the sky. Reach God, or replace Him — nobody's sure which anymore. Nobody down here got asked." },
  p2BeggarIgnore: { who: "", text: "You walk past. His hand stays raised a moment longer than it should." },
  p2TownAverted: { who: "", text: "Nobody looks up here. Nobody looks at each other. Every eye is on the mountain." },
  p2FlintTaken: { who: "", text: "Something brushes your pocket. Your flint is gone." },
  p2TowerSight1: { who: "", text: "The tower eats the sky." },
  p2TowerSight2: { who: "", text: "And still they haul stones up its spine, hour after hour." },
  p2ThiefOpen1: { who: "", text: "A familiar shape, pressed against the stone, cornered by the ramp's edge." },
  p2ThiefOpen2: { who: "Thief", text: "...You. I still have it. I was going to sell it, but— nobody's buying anything anymore." },
  p2ThiefAsk: { who: "", text: "He holds your flint out, half-offering, half-flinching." },
  p2ThiefOpt1: { who: "", text: "Demand your flint back." },
  p2ThiefOpt2: { who: "", text: "Forgive him. Let him keep it." },
  p2ThiefOpt3: { who: "", text: "Ignore him and walk past." },
  p2ThiefDemand1: { who: "You", text: "Give it back. It's mine." },
  p2ThiefDemand2: { who: "", text: "He drops it into your hand without meeting your eyes." },
  p2ThiefForgive1: { who: "You", text: "Keep it. You need the light more than I do." },
  p2ThiefForgive2: { who: "Thief", text: "...Why?" },
  p2ThiefForgive3: { who: "", text: "You don't have an answer. You walk on anyway." },
  p2ThiefIgnore: { who: "", text: "You walk past without a word. He watches you go, still holding it out." },
  p2Climb1: { who: "", text: "The ramp coils upward like a snake around a stick." },
  p2Climb2: { who: "", text: "Slaves pass you, coming down for more stones. Their eyes are closed. They still walk." },
  p2Climb3: { who: "", text: "The air thins. The chatter below sounds... wrong now." },
  p2King1: { who: "King of Babel", text: "Ten thousand hands, one dream! We will storm the gates of Heaven and take our place by force!", tag: "EN" },
  p2King2: { who: "King of Babel", text: "Ascendemus in caelum et erimus similes Altissimo!", tag: "LA" },
  p2King3: { who: "King of Babel", text: "Tha anevoume ston ourano tha to agorasoume me liga lefta!", tag: "GR" },
  p2King4: { who: "King of Babel", text: "My voshyom na nebo, i nikto nam ne ukazchik!", tag: "RU" },
  p2King5: { who: "King of Babel", text: "Hal nastatee' an nas'ada ila as-sama'? Jami'an, sa-namtalik hadhihi al-ard!", tag: "AR" },
  p2KingGloss: { who: "", text: "Every language you have ever heard. One sentence underneath them all: we do not need Him." },
  p2KingAsk: { who: "", text: "The crowd below roars. What do you do?" },
  p2KingOpt1: { who: "", text: "Raise your voice and cheer with them." },
  p2KingOpt2: { who: "", text: "Stay silent and watch." },
  p2KingOpt3: { who: "", text: "Bow your head and pray." },
  p2KingCheer: { who: "", text: "You add your voice to the roar. For a moment it feels like belonging." },
  p2KingSilent: { who: "", text: "You say nothing. The silence feels like the only honest thing left in you." },
  p2KingPray: { who: "", text: "You bow your head, and pray for whoever survives what comes next." },
  p2Babble1: { who: "", text: "Was ist geschehen?" },
  p2Babble2: { who: "", text: "Gde ya?" },
  p2Babble3: { who: "", text: "Non capisco!" },
  p2Babble4: { who: "", text: "Pou eimai?" },
  p2Babble5: { who: "", text: "Where is everyone—" },
  p2Babble6: { who: "", text: "Que pasa?!" },
  p2Babble7: { who: "", text: "Co sie dzieje?" },
  p2Babble8: { who: "", text: "Hvaer er timinn?" },
  p2Punish1: { who: "", text: "The words scatter like startled birds. No two mouths agree anymore." },
  p2Punish2: { who: "", text: "The wind tears at the tower's crown like a leaf. It holds. You do not — you step into the air." },
  p2Land: { who: "", text: "Soft earth. Wet grass. The tower is a scar on the horizon." },
} as const;

type LineId = keyof typeof LINES;
type LineText = { who: string; text: string; tag?: string };

/** The table is `as const` (the slice's convention), so its variants are read through one shape. */
export function lineText(id: LineId): LineText {
  return LINES[id] as LineText;
}

/** The holds the spec gives, in seconds. Every other line gets its typing time and a reading beat after it, and the
 *  player may advance any of them early with E or Enter. Only the gloss waits for him. */
const SPEC_HOLD: Partial<Record<LineId, number>> = {
  p2TownEntry: 3.6,
  p2BeggarOpen: 3.2,
  p2FlintTaken: 3.4,
  p2TowerSight1: 3.4,
  p2TowerSight2: 4.0,
  p2Climb1: 4.2,
  p2Climb2: 4.2,
  p2Climb3: 4.2,
  p2King1: 4.5,
  p2King2: 4.5,
  p2King3: 4.5,
  p2King4: 4.5,
  p2King5: 4.5,
  p2Punish1: 3.5,
  p2Punish2: 4.6,
  p2Land: 4.2,
};

const INDEFINITE: LineId[] = ["p2KingGloss"];

/** How long a line plays: its stated hold, or enough to type it and look up. */
function holdFrames(id: LineId): number {
  if (INDEFINITE.includes(id)) return Infinity;
  const typing = Math.ceil(lineText(id).text.length * FRAMES_PER_CHAR);
  const stated = SPEC_HOLD[id] ? SPEC_HOLD[id] * FPS : 0;
  return Math.max(stated, typing + 96);
}

type Phase = 1 | 2 | 3 | 4 | 5 | 6;
type Beat = "" | "beggar" | "thief" | "summit" | "punish";
type SoundKind = "step" | "whip" | "crash";

interface Queued {
  id: LineId;
  hold: number;
}

interface Subtitle {
  id: LineId;
  text: string;
  until: number;
}

interface Prompt {
  id: LineId;
  options: LineId[];
  picked: number | null;
}

interface Game {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** where in the step we are, 0..1: the metronome the boots land on */
  gait: number;
  phase: Phase;
  fade: number;
  scene: "p2" | "ending";
  subtitle: Subtitle | null;
  /** the frame the line started typing */
  lineAt: number;
  queue: Queued[];
  prompt: Prompt | null;
  hover: number;
  freeze: boolean;
  beat: Beat;
  beatStep: number;
  /** the frame the opening line fired, -1 before */
  entryAt: number;
  flags: Record<string, true>;
  p2: P2Save;
  seenTower: boolean;
  theftAt: number;
  babbleAt: number;
  punishAt: number;
  /** the frame the view was given the edge to look at */
  cueAt: number;
  kingFall: number;
  shake: number;
  vy: number;
  glideT: number;
  landAt: number;
  cardAt: number;
  gapOpen: boolean;
  prevKeys: string[];
  down: boolean;
  sounds: { f: number; kind: SoundKind }[];
}

const EMPTY_P2_SAVE: P2Save = { beggar: null, flint: null, king: null, climb: 0, punished: false, glided: false };

function fresh(): Game {
  return {
    x: SPAWN.x,
    y: 0,
    z: SPAWN.z,
    yaw: Math.PI,
    pitch: -0.02,
    gait: 0,
    phase: 1,
    fade: 1,
    scene: "p2",
    subtitle: null,
    lineAt: 0,
    queue: [],
    prompt: null,
    hover: -1,
    freeze: false,
    beat: "",
    beatStep: 0,
    entryAt: -1,
    flags: {},
    p2: { ...EMPTY_P2_SAVE },
    seenTower: false,
    theftAt: -1,
    babbleAt: -1,
    punishAt: -1,
    cueAt: -1,
    kingFall: 0,
    shake: 0,
    vy: 0,
    glideT: 0,
    landAt: -1,
    cardAt: -1,
    gapOpen: false,
    prevKeys: [],
    down: false,
    sounds: [],
  };
}

/** A walk that was left part-way. `choice` is restored from the slot (the slice wrote it and never read it back, §0.3);
 *  the path only resumes a save that is its own, at the beat that save names. */
function resumed(): Game {
  const base = fresh();
  const save = readSave();
  if (!save || save.choice !== "babel" || save.scene !== "p2") return base;
  return {
    ...base,
    x: save.x,
    y: Math.max(0, save.y),
    z: save.z,
    yaw: save.yaw,
    phase: Math.min(4, Math.max(1, save.phase)) as Phase,
    flags: save.flags,
    p2: save.p2,
    seenTower: save.flags[FLAGS.ignoredThief] !== undefined || (save.p2.beggar ?? null) !== null,
    gapOpen: Boolean(save.p2.punished),
  };
}

/** A beat, placed for a still: a capture aid, the same shape as `quality` — never a way to skip the walk in play. */
export type Jump = "" | "foot" | "climb" | "summit" | "punish" | "edge" | "glide" | "land";

function startAt(jump: Jump): Game {
  const base = fresh();
  if (!jump) return resumed();
  base.entryAt = 0;
  base.subtitle = null;
  base.fade = 0;
  base.flags = {};
  if (jump === "foot") return { ...base, z: -73, x: 0, p2: { ...base.p2, beggar: "ignore" }, seenTower: true, theftAt: 0 };
  if (jump === "climb") {
    const th = RAMP.thetaMax / 2;
    const p = rampPoint(th);
    return { ...base, x: p[0], y: p[1], z: p[2], yaw: rampYaw(th), phase: 2, p2: { ...base.p2, beggar: "ignore", flint: "forgive", climb: 1 } };
  }
  if (jump === "summit") {
    return {
      ...base,
      x: 0,
      y: PLATFORM_TOP,
      z: TOWER.z + PLATFORM_HALF - 1.2,
      yaw: Math.PI,
      phase: 3,
      freeze: true,
      beat: "summit",
      beatStep: 0,
      p2: { ...base.p2, beggar: "give", flint: "forgive" },
      flags: { [FLAGS.gaveAlms]: true, [FLAGS.forgaveThief]: true, [FLAGS.climbed]: true },
      queue: KING_LINES.map((id) => ({ id, hold: holdFrames(id) })),
    };
  }
  if (jump === "punish" || jump === "edge") {
    const at = {
      ...base,
      x: 0,
      y: PLATFORM_TOP,
      z: TOWER.z + PLATFORM_HALF - 1.2,
      yaw: Math.PI,
      phase: 4 as Phase,
      freeze: jump === "punish",
      beat: (jump === "punish" ? "punish" : "") as Beat,
      beatStep: jump === "punish" ? 0 : 3,
      p2: { ...base.p2, beggar: "give", flint: "forgive", king: "silent" as const, punished: true },
      flags: { [FLAGS.gaveAlms]: true, [FLAGS.forgaveThief]: true, [FLAGS.silentAtKing]: true, [FLAGS.climbed]: true },
      gapOpen: jump === "edge",
      punishAt: jump === "punish" ? 0 : -1,
      babbleAt: jump === "punish" ? 0 : -1,
      kingFall: jump === "punish" ? 0 : 1,
    };
    return at;
  }
  if (jump === "glide") {
    return {
      ...base,
      x: 0,
      y: 58,
      z: TOWER.z - 22,
      yaw: Math.PI,
      phase: 5,
      glideT: 6,
      vy: -8,
      p2: { ...base.p2, beggar: "give", flint: "forgive", king: "silent", punished: true },
      flags: { [FLAGS.gaveAlms]: true, [FLAGS.forgaveThief]: true, [FLAGS.silentAtKing]: true, [FLAGS.climbed]: true },
      gapOpen: true,
      kingFall: 1,
    };
  }
  return {
    ...base,
    x: 0,
    y: 0,
    z: -182,
    yaw: Math.PI,
    phase: 6,
    scene: "ending",
    landAt: 0,
    cardAt: 300,
    p2: { ...base.p2, beggar: "give", flint: "forgive", king: "silent", punished: true, glided: true },
    flags: { [FLAGS.gaveAlms]: true, [FLAGS.forgaveThief]: true, [FLAGS.silentAtKing]: true, [FLAGS.climbed]: true, [FLAGS.descended]: true },
    gapOpen: true,
    kingFall: 1,
    queue: [{ id: "p2Land", hold: holdFrames("p2Land") }],
  };
}

const KING_LINES: LineId[] = ["p2King1", "p2King2", "p2King3", "p2King4", "p2King5"];

function norm(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}

function say(g: Game, ids: LineId[]) {
  g.queue = [...g.queue, ...ids.map((id) => ({ id, hold: holdFrames(id) }))];
}

function flag(g: Game, name: string) {
  g.flags = { ...g.flags, [name]: true };
}

/** The three decisions. Each sets exactly its own Godot flag (and the beggar's second option the one flag the
 *  ending would otherwise have nothing to remember, §1.3), records the pick, and queues its own lines. */
function choose(g: Game, index: number, frame: number) {
  const prompt = g.prompt;
  if (!prompt || index < 0 || index >= prompt.options.length) return;
  g.prompt = { ...prompt, picked: index };
  if (prompt.id === "p2BeggarAsk") {
    const pick = (["give", "ask", "ignore"] as const)[index];
    g.p2 = { ...g.p2, beggar: pick };
    if (pick === "give") {
      flag(g, FLAGS.gaveAlms);
      say(g, ["p2BeggarGive1", "p2BeggarGive2", "p2TownAverted"]);
    } else if (pick === "ask") {
      flag(g, FLAGS.askedBeggar);
      say(g, ["p2BeggarAsk1", "p2BeggarAsk2", "p2TownAverted"]);
    } else {
      flag(g, FLAGS.ignoredBeggar);
      say(g, ["p2BeggarIgnore", "p2TownAverted"]);
    }
    g.beatStep = 2;
  } else if (prompt.id === "p2ThiefAsk") {
    const pick = (["demand", "forgive", "ignore"] as const)[index];
    g.p2 = { ...g.p2, flint: pick };
    if (pick === "demand") {
      flag(g, FLAGS.demandedFlint);
      say(g, ["p2ThiefDemand1", "p2ThiefDemand2"]);
    } else if (pick === "forgive") {
      flag(g, FLAGS.forgaveThief);
      say(g, ["p2ThiefForgive1", "p2ThiefForgive2", "p2ThiefForgive3"]);
    } else {
      flag(g, FLAGS.ignoredThief);
      say(g, ["p2ThiefIgnore"]);
    }
    g.beatStep = 2;
  } else if (prompt.id === "p2KingAsk") {
    const pick = (["cheer", "silent", "pray"] as const)[index];
    g.p2 = { ...g.p2, king: pick };
    if (pick === "cheer") {
      flag(g, FLAGS.cheeredKing);
      say(g, ["p2KingCheer"]);
    } else if (pick === "silent") {
      flag(g, FLAGS.silentAtKing);
      say(g, ["p2KingSilent"]);
    } else {
      flag(g, FLAGS.prayedAtKing);
      say(g, ["p2KingPray"]);
    }
    g.beatStep = 2;
  }
  g.prompt = null;
  g.hover = -1;
  void frame;
}

function persist(g: Game) {
  writeSave({
    choice: "babel",
    flags: g.flags,
    p2: g.p2,
    x: g.x,
    y: g.y,
    z: g.z,
    yaw: g.yaw,
    scene: g.scene,
    phase: g.phase,
  });
}

function step(s: Game, input: FrameInput, frame: number): Game {
  const keys = input.keys.map(norm);
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  const advance = pressed.includes("e") || pressed.includes("Enter") || pressed.includes(" ");
  const pointer = input.pointer;
  const down = Boolean(pointer?.down);
  const click = down && !s.down;
  const g: Game = { ...s, p2: { ...s.p2 }, flags: { ...s.flags }, queue: [...s.queue] };

  // the paint comes up from black over 2.2 s
  if (g.fade > 0) g.fade = Math.max(0, g.fade - 1 / 132);
  if (g.shake > 0) g.shake = Math.max(0, g.shake - 1 / 90);

  // ---- text: expires, advances, and starts the next of the queue --------------------------------
  if (g.subtitle && frame >= g.subtitle.until) g.subtitle = null;
  if (g.subtitle && advance && !g.prompt) {
    const need = g.subtitle.text.length * FRAMES_PER_CHAR;
    if (frame - g.lineAt < need) g.lineAt = frame - need;
    else g.subtitle = null;
  }
  if (!g.subtitle && !g.prompt && g.queue.length) {
    const next = g.queue[0];
    g.queue = g.queue.slice(1);
    g.subtitle = { id: next.id, text: LINES[next.id].text, until: next.hold === Infinity ? Infinity : frame + next.hold };
    g.lineAt = frame;
  }
  const idle = !g.subtitle && !g.prompt && g.queue.length === 0;

  // the opening line, once the picture is there
  if (g.entryAt < 0 && g.fade === 0 && g.phase === 1) {
    g.entryAt = frame;
    say(g, ["p2TownEntry"]);
  }

  // ---- a decision, while one is up ---------------------------------------------------------------
  if (g.prompt) {
    const count = g.prompt.options.length;
    if (pointer && pointer.x >= COLUMN_LEFT && pointer.x <= COLUMN_RIGHT) g.hover = optionAt(pointer.y, count, HEIGHT);
    else g.hover = -1;
    const digit = pressed.find((k) => /^[1-9]$/.test(k));
    if (digit) choose(g, Number(digit) - 1, frame);
    else if (click && g.hover >= 0) choose(g, g.hover, frame);
  }

  // ---- the scripted beats ------------------------------------------------------------------------
  if (g.beat === "beggar") {
    if (g.beatStep === 0 && idle) {
      g.beatStep = 1;
      g.prompt = { id: "p2BeggarAsk", options: ["p2BeggarOpt1", "p2BeggarOpt2", "p2BeggarOpt3"], picked: null };
    } else if (g.beatStep === 2 && idle) {
      g.beat = "";
      g.beatStep = 0;
      g.freeze = false;
      persist(g);
    }
  } else if (g.beat === "thief") {
    if (g.beatStep === 0 && idle) {
      g.beatStep = 1;
      g.prompt = { id: "p2ThiefAsk", options: ["p2ThiefOpt1", "p2ThiefOpt2", "p2ThiefOpt3"], picked: null };
    } else if (g.beatStep === 2 && idle) {
      g.beat = "";
      g.beatStep = 0;
      g.freeze = false;
      persist(g);
    }
  } else if (g.beat === "summit") {
    if (g.beatStep === 0 && idle) {
      g.beatStep = 1;
      g.prompt = { id: "p2KingAsk", options: ["p2KingOpt1", "p2KingOpt2", "p2KingOpt3"], picked: null };
    } else if (g.beatStep === 2 && idle) {
      // the answer is dismissed: the tongues scatter
      g.phase = 4;
      g.beat = "punish";
      g.beatStep = 0;
      g.punishAt = frame;
      g.babbleAt = frame;
      g.kingFall = 0;
      g.shake = 2;
      g.sounds = [...g.sounds, { f: frame, kind: "crash" }];
      persist(g);
    }
  } else if (g.beat === "punish") {
    g.kingFall = Math.min(1, (frame - g.punishAt) / 96);
    if (g.beatStep === 0 && frame - g.punishAt >= 210) {
      g.beatStep = 1;
      say(g, ["p2Punish1"]);
    } else if (g.beatStep === 1 && idle) {
      g.beatStep = 2;
      g.gapOpen = true;
      g.cueAt = frame;
      say(g, ["p2Punish2"]);
    } else if (g.beatStep === 2 && idle) {
      g.beatStep = 3;
      g.freeze = false;
      g.p2 = { ...g.p2, punished: true };
      persist(g);
    }
  }

  // ---- movement ----------------------------------------------------------------------------------
  const frozen = g.freeze;
  const turn = frozen ? 0 : (keys.includes("a") || keys.includes("ArrowLeft") ? 1 : 0) - (keys.includes("d") || keys.includes("ArrowRight") ? 1 : 0);
  g.yaw += turn * TURN;
  if (pointer && !frozen) {
    const ox = (pointer.x - WIDTH / 2) / (WIDTH / 2);
    const oy = (pointer.y - HEIGHT / 2) / (HEIGHT / 2);
    if (Math.abs(ox) > 0.12) g.yaw -= (ox - Math.sign(ox) * 0.12) * TURN_POINTER;
    if (Math.abs(oy) > 0.16) g.pitch -= (oy - Math.sign(oy) * 0.16) * PITCH_POINTER;
  }
  g.pitch = Math.max(-0.9, Math.min(0.75, g.pitch));

  const forward = frozen ? 0 : (keys.includes("w") || keys.includes("ArrowUp") ? 1 : 0) - (keys.includes("s") || keys.includes("ArrowDown") ? 1 : 0) * 0.55;

  if (g.phase === 5) {
    // ---- the glide: no ground, the wind takes him, the land is soft by construction ---------------
    g.glideT += 1 / FPS;
    g.vy = -(2.4 + 6.6 * Math.pow(Math.min(1, g.glideT / 5), 1.2));
    g.y += g.vy / FPS;
    const drift = 0.8 + 5.6 * Math.min(1, g.glideT / 5);
    const d = drift / FPS;
    g.x += Math.sin(g.yaw) * d;
    g.z += Math.cos(g.yaw) * d;
    g.pitch += (-0.45 - g.pitch) * 0.02;
    if (g.y <= 0.02) {
      g.y = 0;
      g.phase = 6;
      g.scene = "ending";
      g.p2 = { ...g.p2, glided: true };
      flag(g, FLAGS.descended);
      g.landAt = frame;
      g.cardAt = frame + Math.round(4.2 * FPS) + 26;
      g.pitch = 0.02;
      say(g, ["p2Land"]);
      persist(g);
    }
  } else if (forward !== 0 || turn !== 0) {
    const dist = (WALK * forward) / FPS;
    const nx = g.x + Math.sin(g.yaw) * dist;
    const nz = g.z + Math.cos(g.yaw) * dist;
    const placed = walkable(nx, nz, g.y, g.gapOpen);
    const moved = Math.hypot(placed.x - g.x, placed.z - g.z);
    g.x = placed.x;
    g.z = placed.z;
    g.gait += moved / STRIDE;
    while (g.gait >= 1) {
      g.gait -= 1;
      g.sounds = [...g.sounds, { f: frame, kind: "step" }];
    }
    // the ramp steers itself the way the slice's trail does: walking forward up the helix turns the head with it
    if (g.phase >= 1 && g.phase <= 3 && forward > 0 && !onPlatform(g.x, g.z)) {
      const th = rampThetaNear(g.x, g.z, g.y);
      if (th !== null) {
        const goal = th > RAMP.thetaMax - 0.3 ? Math.atan2(TOWER.x - g.x, TOWER.z - g.z) : rampYaw(th);
        let diff = goal - g.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        g.yaw += Math.max(-0.05, Math.min(0.05, diff * 0.09));
      }
    }
    // the ground under him: the ramp's own surface, the platform, or the plain
    const target = groundAt(g.x, g.z, g.y);
    if (Math.abs(target - g.y) <= 2.5) g.y += Math.max(-0.3, Math.min(0.3, target - g.y));
    else if (g.phase === 4 && g.beatStep === 3) {
      g.phase = 5;
      g.glideT = 0;
    }
  } else {
    const target = groundAt(g.x, g.z, g.y);
    if (Math.abs(target - g.y) <= 2.5) g.y += Math.max(-0.3, Math.min(0.3, target - g.y));
  }

  // ---- the town's triggers, in the order the road gives them -------------------------------------
  if (g.phase === 1 && !g.beat) {
    if (g.z <= -14 && g.p2.beggar === null) {
      g.beat = "beggar";
      g.beatStep = 0;
      g.freeze = true;
      say(g, ["p2BeggarOpen"]);
    } else if (g.z <= -32 && g.theftAt < 0) {
      g.theftAt = frame;
      g.shake = 0.8;
      g.sounds = [...g.sounds, { f: frame, kind: "whip" }];
      say(g, ["p2FlintTaken"]);
    } else if (g.z <= -55 && !g.seenTower) {
      g.seenTower = true;
      say(g, ["p2TowerSight1", "p2TowerSight2"]);
    } else if (g.z <= -70 && g.p2.flint === null) {
      g.beat = "thief";
      g.beatStep = 0;
      g.freeze = true;
      say(g, ["p2ThiefOpen1", "p2ThiefOpen2"]);
    }
  }

  // ---- the climb, its three lines, and the platform ---------------------------------------------
  if (g.phase === 1 && (g.y > 1.5 || g.z < TOWER.z + RAMP.r0 - 0.5)) g.phase = 2;
  if (g.phase === 2) {
    const marks = [0.25, 0.5, 0.75];
    while (g.p2.climb < 3 && g.y >= PLATFORM_TOP * marks[g.p2.climb]) {
      const n = g.p2.climb + 1;
      g.p2 = { ...g.p2, climb: n };
      say(g, [(["p2Climb1", "p2Climb2", "p2Climb3"] as const)[n - 1]]);
    }
    if (g.y >= PLATFORM_TOP - 0.4 && onPlatform(g.x, g.z)) {
      g.phase = 3;
      g.freeze = true;
      g.beat = "summit";
      g.beatStep = 0;
      flag(g, FLAGS.climbed);
      say(g, KING_LINES);
      say(g, ["p2KingGloss"]);
      persist(g);
    }
  }

  g.prevKeys = keys;
  g.down = down;
  g.sounds = g.sounds.filter((e) => frame - e.f < 220);
  return g;
}

export const playtest: Playtest<Game> = {
  initial: resumed(),
  step,
  actions: [["w"], ["w", "e"], ["e"], []],
  progress: (g) => Math.min(1, (g.phase - 1) / 5),
  outcome: (g) => (g.phase === 6 ? "won" : null),
  events: {
    decision: (b, a) => JSON.stringify(b.p2) !== JSON.stringify(a.p2),
    line: (b, a) => (b.subtitle?.id ?? "") !== (a.subtitle?.id ?? ""),
    step: (b, a) => a.gait < b.gait,
  },
};

const SERIF_FACE = "Enara Serif";
const SANS_FACE = "Enara Sans";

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

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function wrap(a: number): number {
  let d = a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Two colours' mix, for the sky draining out of the punishment. */
function mixHex(a: string, b: string, k: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [ar, ag, ab] = p(a);
  const [br, bg, bb] = p(b);
  const m = (x: number, y: number) => Math.round(x + (y - x) * k);
  return `rgb(${m(ar, br)}, ${m(ag, bg)}, ${m(ab, bb)})`;
}

const CRY = "#5c5c74";
const NIGHT = "#05080d";

export interface Path2Props {
  quality?: "low" | "medium" | "high";
  debug?: boolean;
  jump?: Jump;
}

export function Path2Babel() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const props = defaultProps as Path2Props;
  const quality = props.quality ?? "medium";
  const debug = Boolean(props.debug);
  const jump = props.jump ?? "";
  const initial = useMemo(() => startAt(jump), [jump]);
  const s = useGameState(initial, step);
  const recent = s.sounds.filter((e) => frame - e.f < 220);

  // a decision's question is the body too: the dialogue box shows one line at a time, and the rows sit under it
  const shown = s.subtitle ? s.subtitle.id : s.prompt ? s.prompt.id : null;
  const line: LineText | null = shown ? lineText(shown) : null;
  const typed = s.subtitle ? clamp(Math.floor((frame - s.lineAt) / FRAMES_PER_CHAR), 0, s.subtitle.text.length) : 999;
  const options = s.prompt ? s.prompt.options.map((id) => LINES[id].text) : null;

  // the babble: eight tongues, 0.45 s each, cut when the closing line comes
  let flash: { text: string; opacity: number } | null = null;
  if (s.babbleAt >= 0 && !s.subtitle && frame - s.babbleAt < 213) {
    const k = Math.floor((frame - s.babbleAt) / 27);
    const id = (["p2Babble1", "p2Babble2", "p2Babble3", "p2Babble4", "p2Babble5", "p2Babble6", "p2Babble7", "p2Babble8"] as const)[clamp(k, 0, 7)];
    const local = (frame - s.babbleAt) % 27;
    flash = { text: LINES[id].text, opacity: Math.min(1, local / 4, (27 - local) / 7) };
  }

  // the walk's weight on the eye, the shake the theft and the punishment put there, and the two authored looks
  const bob = Math.abs(Math.sin(Math.PI * s.gait)) * 0.045;
  const shake = s.shake;
  const sx = shake * Math.sin(frame * 7.3) * 0.055;
  const sy = shake * Math.sin(frame * 5.1 + 1.2) * 0.045;
  let yawOffset = 0;
  let pitchOffset = 0;
  if (s.beat === "punish" && s.beatStep >= 2) pitchOffset = -0.2 * clamp((frame - s.cueAt) / 100, 0, 1);
  if (s.phase === 6 && s.landAt >= 0) {
    const k = clamp((frame - s.landAt - 80) / 170, 0, 1) * 0.92;
    yawOffset = wrap(Math.atan2(TOWER.x - s.x, TOWER.z - s.z) - s.yaw) * k;
  }
  const yaw = s.yaw + yawOffset;
  const pitch = clamp(s.pitch + pitchOffset, -1.05, 0.75);
  const eye = s.y + EYE + bob + sy;

  // the town is warm and close; the climb opens the fog; the top sees the valley; the fall closes it again
  const fogFar = 90 + 150 * Math.min(1, Math.max(0, s.y) / 112);
  const sky = s.babbleAt >= 0 ? mixHex(CRY, NIGHT, clamp((frame - s.babbleAt) / 150, 0, 1)) : NIGHT;

  // the wind is the one instrument of the fall: it is louder here than anywhere in the forest
  const wind =
    s.phase === 6
      ? 0.06
      : s.phase === 5
        ? 0.2
        : s.phase === 4
          ? 0.42
          : s.phase === 3
            ? 0.13
            : s.phase === 2
              ? 0.05 + 0.09 * Math.min(1, s.y / 112)
              : 0.045;
  const rumble = s.phase >= 6 ? 0 : s.phase === 4 ? 0.18 : s.phase === 3 ? 0.12 : 0.07;
  const crowd = s.phase === 4 || s.phase >= 5 ? 0 : s.phase === 3 ? 0.2 : s.phase === 2 ? 0.03 + 0.05 * Math.min(1, s.y / 112) : 0.02;

  const kingLit = s.phase === 3 || (s.phase === 4 && s.kingFall < 0.9);
  const kingBreath = 0.9 + 0.1 * Math.sin(frame / 27);
  const card = s.cardAt >= 0 ? clamp((frame - s.cardAt) / 70, 0, 1) : 0;
  const endFade = s.cardAt >= 0 ? clamp((frame - s.cardAt) / 90, 0, 1) * 0.86 : 0;

  return (
    <AbsoluteFill style={{ background: sky, overflow: "hidden" }}>
      <Faces />
      <Camera3d
        transform={Transform.fromXyz(s.x + sx, eye, s.z + sy * 0.5).lookingAt([s.x + sx + Math.sin(yaw) * Math.cos(pitch) * 8, eye + Math.sin(pitch) * 8, s.z + Math.cos(yaw) * Math.cos(pitch) * 8])}
        projection={{ Perspective: { fov: 1.08 } }}
      >
        {/* ochre night: the town's dust hangs to 90 m at the street, and the climb opens the valley below it (§4.3) */}
        <Fog color="#1a120a" near={4} far={fogFar} />
      </Camera3d>
      <AmbientLight brightness={s.phase >= 6 ? 150 : 235} color="#8a7250" />
      <DirectionalLight
        transform={Transform.fromXyz(-34, 30, 22).lookingAt([0, 8, -100])}
        illuminance={s.phase === 4 ? 4200 : 6000}
        color="#b9c6e0"
      />
      {/* the town's own fires, low over the road: the only warm light in the valley that is not a window */}
      {s.phase <= 4 && (
        <PointLight transform={Transform.fromXyz(0, 5, -36)} intensity={260000} color="#c88040" range={46} />
      )}
      {kingLit && (
        <PointLight
          transform={Transform.fromXyz(TOWER.x, PLATFORM_TOP + 1.2, TOWER.z - PLATFORM_HALF + 2.4)}
          intensity={220000 * kingBreath}
          color="#ffb066"
          range={18}
        />
      )}
      <Bloom intensity={0.44} threshold={0.76} />
      <Grade {...gradeLook("cinematic", { temperature: 0.07, saturation: 0.98, vignette: 0.26 })} />

      <BabelTown
        frame={frame}
        gapOpen={s.gapOpen}
        halted={s.punishAt >= 0}
        theft={s.theftAt >= 0 && frame - s.theftAt < 168 && s.theftAt >= 0 ? { x: -6 + ((frame - s.theftAt) / FPS) * 7, z: -36 } : null}
        thiefReturn={s.p2.flint === null && s.phase === 1 && s.z <= -64}
        beggar={s.p2.beggar === null}
        kingFall={s.kingFall}
        quality={quality}
      />

      {/* the night's vignette */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.38) 78%, rgba(0,0,0,0.64) 100%)" }} />

      {/* the beds: wind, the work under the town, the crowd the summit only hears */}
      <Audio src={staticFile("audio/wind.wav")} loop volume={wind} gainDb={s.phase === 4 ? -4 : -6} />
      {rumble > 0 && <Audio src={staticFile("audio/rumble.wav")} loop volume={rumble} gainDb={-8} />}
      {crowd > 0 && <Audio src={staticFile("audio/crowd.wav")} loop volume={crowd} gainDb={-14} />}

      {/* the boots, and the two hits the beats own */}
      {recent
        .filter((e) => e.kind === "step")
        .map((e) => (
          <Sequence key={`step-${e.f}`} from={e.f} durationInFrames={26}>
            <Audio src={staticFile("audio/step.wav")} gainDb={-11} volume={0.4} />
          </Sequence>
        ))}
      {s.theftAt >= 0 && frame >= s.theftAt && frame - s.theftAt < 40 && (
        <Sequence from={s.theftAt} durationInFrames={40}>
          <Audio src={staticFile("audio/whip.wav")} gainDb={-16} playbackRate={1.3} volume={0.6} />
        </Sequence>
      )}
      {s.punishAt >= 0 && frame >= s.punishAt && frame - s.punishAt < 150 && (
        <Sequence from={s.punishAt} durationInFrames={150}>
          <Audio src={staticFile("audio/crash.wav")} gainDb={-4} playbackRate={0.6} volume={0.7} />
        </Sequence>
      )}

      {flash && <Flash text={flash.text} opacity={flash.opacity} />}
      <Dialogue line={line} typed={typed} options={options} hover={s.hover} tag={line?.tag} dim={s.prompt ? 0.9 : 1} />

      {card > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 158, display: "flex", justifyContent: "center", opacity: card }}>
          <div style={{ fontFamily: SANS_FACE, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.62)" }}>PATH 2 — BABEL</div>
        </div>
      )}

      <div style={{ position: "absolute", inset: 0, background: "#04060a", opacity: Math.max(s.fade, endFade), pointerEvents: "none" }} />
      <Mix lufs={-14} ceiling={-1.5} />
      {debug && (
        <div style={{ position: "absolute", left: 16, bottom: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.75)", letterSpacing: 0.5 }}>
          {`ph${s.phase} z${s.z.toFixed(1)} y${s.y.toFixed(1)} x${s.x.toFixed(1)} ${s.p2.beggar ?? "-"}/${s.p2.flint ?? "-"}/${s.p2.king ?? "-"} climb${s.p2.climb} ${s.beat}${s.beatStep} ${s.freeze ? "frozen" : ""} q${quality}${jump ? ` jump ${jump}` : ""}`}
          <br />
          {bootLine()}
        </div>
      )}
    </AbsoluteFill>
  );
}
