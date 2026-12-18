// Continuous Path 1 route, entered when the forest records choice === "idol".
// This composition covers the angel, seven snares, Baal choice, companion, attic vision, and church rescue ending.
import { AbsoluteFill, Audio, Composition, registerRoot, Sequence, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { Bloom, Cone, Cylinder, Fog, Instances, Sphere, type Instance, type InstancesProps } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Grade, gradeLook } from "raea/post_process";
import { Srgba, LinearRgba } from "raea/color";
import { Devil } from "../components/devil";
import { Baal } from "../components/baal";
import { Companion } from "../components/companion";
import { WomanOfLight } from "../components/woman_of_light";
import { AtticVision } from "../components/attic_vision";
import { AidRoom, ChurchExterior, ChurchInterior } from "../components/church";

const FPS = 60;
const WIDTH = 1280;
const HEIGHT = 720;
/** The door of the church, at the end of the corridor. */
const CORRIDOR_END = -330;
const WALK = 2.2;
const TURN = 0.03;
const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);
const HAZE = "#010306";

/** Every line this slice shows. Keys are stable voice ids for future recordings. */
const LINES = {
  p1Angel1: { who: "The Light", text: "Keep walking, traveler. The way is longer than the dark." },
  p1Angel2: { who: "The Light", text: "Whatever you meet on this road — speak with no one. Touch nothing. Not everything here wants you home." },
  p1Angel3: { who: "", text: "The light folds into the mist and is gone." },
  p1Devil1: { who: "The Old Man", text: "You came a long way to find me. Sit a moment. I know the roads men take." },
  p1Devil2: { who: "The Old Man", text: "Every snare begins where a man is wounded. I have learned them all." },
  p1DevilCraft: { who: "The Old Man", text: "I watch for what a man fears to lose. Then I make the trap look like shelter." },
  p1DevilHead: { who: "The Old Man", text: "The head: pride. Make a man certain he needs no one." },
  p1DevilEars: { who: "The Old Man", text: "The ears: lies, repeated until truth sounds strange." },
  p1DevilMouth: { who: "The Old Man", text: "The mouth: words that wound, and promises made without love." },
  p1DevilChest: { who: "The Old Man", text: "The chest: despair. A heart persuaded that it has been abandoned." },
  p1DevilHands: { who: "The Old Man", text: "The hands: greed. Take what you can, and call it your due." },
  p1DevilBack: { who: "The Old Man", text: "The back: resentment. Carry every injury until it bends you." },
  p1DevilFeet: { who: "The Old Man", text: "The feet: a road walked without asking where it leads." },
  p1Blessing: { who: "", text: "Lord Jesus Christ, Son of God, have mercy on me, a sinner." },
  p1Reveal: { who: "", text: "The snares tighten. Beneath them, something ancient recoils from the Name." },
  p1Aftermath: { who: "", text: "The road is empty. You keep walking." },
  p1Baal1: { who: "", text: "Gold, in the middle of nowhere. Its eyes find you before your feet stop." },
  p1Baal2: { who: "Baal", text: "A pilgrim, all bones and mud. Come closer. Gold does not bite." },
  p1Baal3: { who: "Baal", text: "You seek a way through this forest. I know a shortcut. I ask such a little thing in return." },
  p1BaalWhat: { who: "You", text: "What are you?" },
  p1BaalWhatAnswer: { who: "Baal", text: "A name older than your prayers. A mouth for every hunger dressed up as a need." },
  p1BaalWant: { who: "You", text: "What do you want from me?" },
  p1BaalWantAnswer: { who: "Baal", text: "A bow. A mark. Your agreement that I can give what Heaven withholds." },
  p1BaalRefuse: { who: "", text: "You shake your head. The gold face follows the movement." },
  p1BaalPrayer: { who: "You", text: "Lord Jesus Christ, Son of God, have mercy on me, a sinner." },
  p1BaalLeave: { who: "", text: "You turn toward the distant bells. The statue's neck turns too far." },
  p1BaalCovenant1: { who: "Baal", text: "Kneel, and I will open every door that has been shut to you." },
  p1BaalCovenant2: { who: "Baal", text: "You give me agreement. I give you rescue. Wear the promise where you cannot forget it." },
  p1BaalCovenant3: { who: "", text: "A hot line closes around your forearm. The star is almost familiar, arranged wrong." },
  p1CovenantEnding: { who: "", text: "A warm house waits. The ache remains." },
  p1Companion1: { who: "", text: "He stands in the middle of the trail like he grew there. Frost on his beard. No breath-fog." },
  p1Companion2: { who: "Old Man", text: "Please... please, just a moment of your time." },
  p1Companion3: { who: "Old Man", text: "I cannot walk this road alone anymore. You are going my way — walk with me. That is all I ask." },
  p1Companion4: { who: "Old Man", text: "Just until it gets light. I am so tired of hearing only my own footsteps." },
  p1Chatter1: { who: "Old Man", text: "Cold, isn't it?" },
  p1Chatter2: { who: "Old Man", text: "When I was young, these woods sang at night. I had someone to listen with." },
  p1Chatter3: { who: "Old Man", text: "Are you tired? You look tired. Rest is easier when someone else keeps watch." },
  p1Chatter4: { who: "Old Man", text: "Just a little farther now. Together, yes?" },
  p1Woman1: { who: "The Woman", text: "Leave him alone. Go. Now." },
  p1Woman2: { who: "", text: "The old man shrieks — a sound like tearing paper — and is swallowed by the dark." },
  p1Woman3: { who: "The Woman", text: "Do you know where you are? Look around you. Wake up. Lord have mercy — WAKE UP!" },
  p1VisionWarning: { who: "", text: "The next vision shows a noose in an attic and evokes despair. It is not graphic, but it is direct. Press 1 to continue or 2 to skip the vision." },
  p1Attic1: { who: "", text: "Your feet dangle. The rope bites." },
  p1Attic2: { who: "", text: "The stool lies on its side, kicked away." },
  p1Attic3: { who: "", text: "But you were walking. You were just walking." },
  p1AtticPrompt: { who: "", text: "Press E to pull yourself free." },
  p1AtticFree1: { who: "", text: "Air. Sweet, stupid air." },
  p1AtticFree2: { who: "", text: "The light is gone. You are alone in an empty room that smells of dust and rope." },
  p1VisionSkipped: { who: "", text: "You set the vision aside. The forest holds around you again." },
  p1ChurchArrival1: { who: "", text: "A bell sounds beyond the trees. The forest thins around a low golden light." },
  p1ChurchArrival2: { who: "", text: "An Orthodox church rises through the mist. The hymn that carried you here fills the road." },
  p1ChurchDoor: { who: "", text: "The heavy doors stand open a finger's width. Warmth moves through the crack." },
  p1ChurchInside1: { who: "", text: "The doors close behind you. The singing stops so completely that your ears ring." },
  p1ChurchInside2: { who: "", text: "An empty nave: carved wood, dark icons, candlelight, and not one human soul." },
  p1ChurchInside3: { who: "", text: "At the far end, the Icon of Christ waits beneath a narrow shaft of morning-colored light." },
  p1PrayPrompt: { who: "", text: "The candle flame leans toward the icon." },
  p1Prayer1: { who: "", text: "You kneel before the Icon. The church remains empty, but you are not alone." },
  p1Prayer2: { who: "You", text: "Lord Jesus Christ, Son of God, have mercy on me, a sinner." },
  p1Prayer3: { who: "", text: "The flame bends toward you though the air is still." },
  p1Abbot1: { who: "Abbot", text: "Peace be with you, child. I saw you come out, though I heard no door." },
  p1Abbot2: { who: "Abbot", text: "Come. Food first. Then clean bandages. There is a narrow bed where you can rest." },
  p1Aid: { who: "", text: "Bread, water, clean bandages, and a borrowed blanket. Someone has thought of what you need." },
  p1Phone1: { who: "", text: "Later, you lift the black telephone receiver. Your hands are steady now." },
  p1Phone2: { who: "You", text: "Hello? I need help. I'm at a church in the forest. Please send someone." },
  p1Phone3: { who: "Dispatcher", text: "Can you tell me the road name?" },
  p1Phone4: { who: "You", text: "I... I don't know. There was a statue. The bells. An empty church." },
  p1Phone5: { who: "Dispatcher", text: "Stay on the line. We have your location. Someone is coming." },
  p1Phone6: { who: "", text: "At the end of the nave, the icon is gone. In its place: a small patch of morning light." },
} as const;

const SNARE_LINES = ["p1DevilHead", "p1DevilEars", "p1DevilMouth", "p1DevilChest", "p1DevilHands", "p1DevilBack", "p1DevilFeet"] as const;

interface Subtitle {
  key: keyof typeof LINES;
  until: number;
}

interface Game {
  x: number;
  z: number;
  yaw: number;
  /** frames since the light came out of the mist; -1 before */
  angel: number;
  /** line index for the current angel or Devil exchange */
  line: number;
  subtitle: Subtitle | null;
  fade: number;
  /** frame of the latest footfall, or -1 before the player starts walking */
  footfall: number;
  /** frames when the Light and prayer cues begin, or -1 before each event */
  angelAt: number;
  prayerAt: number;
  /** Stages 22–29 cover the companion/vision; 30–38 reach the church and rescue ending. */
  stage: number;
  eventAt: number;
  prevKeys: string[];
}

const INITIAL: Game = {
  x: 0,
  z: 6,
  yaw: Math.PI,
  angel: -1,
  line: 0,
  subtitle: null,
  fade: 1,
  footfall: -1,
  angelAt: -1,
  prayerAt: -1,
  stage: 1,
  eventAt: 0,
  prevKeys: [],
};

/** The angel stands in the road 40 m in: the first thing Path 1 puts in front of you. */
const ANGEL_Z = -34;
/** The old man waits beyond the place where the angel disappeared. */
const DEVIL_Z = -80;
const BAAL_X = -1.9;
const BAAL_Z = -126;
const COMPANION_Z = -158;
const WOMAN_Z = -194;
const CHURCH_ARRIVAL_Z = -240;
const CHURCH_DOOR_Z = -268;
const CHURCH_ICON_Z = -307;
/** Frames each line holds, from the spec's durations (5.3 s, 8.9 s, 4.8 s). */
const LINE_FRAMES = [318, 534, 288];

const DEVIL_INTRO = ["p1Devil1", "p1Devil2"] as const;
const DEVIL_CRAFT = ["p1DevilCraft"] as const;

function step(s: Game, input: FrameInput, frame: number): Game {
  const keys = input.keys.map((k) => (k.length === 1 ? k.toLowerCase() : k));
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  const advance = pressed.includes("e") || pressed.includes(" ") || pressed.includes("Enter");
  let { x, z, yaw, angel, line, subtitle, fade, stage, eventAt, footfall, angelAt, prayerAt } = s;

  if (fade > 0) fade = Math.max(0, fade - 1 / 85);
  if (subtitle && frame >= subtitle.until) subtitle = null;

  const turn = (keys.includes("a") || keys.includes("ArrowLeft") ? 1 : 0) - (keys.includes("d") || keys.includes("ArrowRight") ? 1 : 0);
  yaw += turn * TURN;
  if (input.pointer) {
    const ox = (input.pointer.x - WIDTH / 2) / (WIDTH / 2);
    if (Math.abs(ox) > 0.12) yaw -= (ox - Math.sign(ox) * 0.12) * 0.016;
  }

  const forward = keys.includes("w") || keys.includes("ArrowUp") ? 1 : 0;
  const back = keys.includes("s") || keys.includes("ArrowDown") ? 1 : 0;
  // while the light speaks he stands still, the way he would in life
  const allowed = stage === 2 || stage === 4 || stage === 5 || stage === 6 || stage === 7 || stage === 8 || stage === 9 || stage === 10 || stage === 12 || stage === 13 || stage === 14 || stage === 15 || stage === 16 || stage === 17 || stage === 19 || stage === 20 || stage === 21 || stage === 22 || stage === 24 || stage === 25 || stage === 26 || stage === 27 || stage === 28 || stage === 30 || stage === 32 || stage === 33 || stage === 35 || stage === 36 || stage === 37 || stage === 38 || stage === 39 ? 0 : 1;
  const dist = ((forward - back * 0.55) * WALK * allowed) / FPS;
  if (dist !== 0) {
    z = Math.max(CORRIDOR_END + 2, Math.min(8, z + Math.cos(yaw) * dist));
    x = Math.max(-2.2, Math.min(2.2, x + Math.sin(yaw) * dist));
    if (frame - footfall >= 30) footfall = frame;
  }
  // The refusal route passes the roadside idol on its open side instead of walking through it.
  if (stage === 18) x += (1.35 - x) * 0.045;

  if (stage === 18 && z <= COMPANION_Z + 6) {
    stage = 22;
    line = 0;
    subtitle = { key: "p1Companion1", until: frame + 300 };
  }

  if (stage === 22 && advance) {
    if (line < 3) {
      line += 1;
      subtitle = { key: (["p1Companion1", "p1Companion2", "p1Companion3", "p1Companion4"] as const)[line], until: frame + 300 };
    } else {
      stage = 23;
      line = 0;
      subtitle = null;
    }
  }

  if (stage === 23) {
    const chatterAt = [COMPANION_Z + 1, COMPANION_Z - 8, COMPANION_Z - 17, WOMAN_Z + 11];
    const chatterKeys = ["p1Chatter1", "p1Chatter2", "p1Chatter3", "p1Chatter4"] as const;
    if (line < chatterAt.length && z <= chatterAt[line]) {
      subtitle = { key: chatterKeys[line], until: frame + 220 };
      line += 1;
    }
    if (z <= WOMAN_Z + 8) {
      stage = 24;
      line = 0;
      subtitle = { key: "p1Woman1", until: frame + 1800 };
    }
  }

  if (stage === 24 && advance) {
    if (line < 2) {
      line += 1;
      subtitle = { key: (["p1Woman1", "p1Woman2", "p1Woman3"] as const)[line], until: frame + 1800 };
    } else {
      stage = 25;
      line = 0;
      subtitle = { key: "p1VisionWarning", until: frame + 600 };
    }
  }

  if (stage === 25) {
    if (pressed.includes("1")) {
      stage = 26;
      line = 0;
      eventAt = frame;
      fade = 1;
      subtitle = { key: "p1Attic1", until: frame + 240 };
    } else if (pressed.includes("2")) {
      stage = 29;
      line = 0;
      fade = 1;
      subtitle = { key: "p1VisionSkipped", until: frame + 240 };
    }
  }

  if (stage === 26 && !subtitle) {
    if (line < 2) {
      line += 1;
      subtitle = { key: (["p1Attic1", "p1Attic2", "p1Attic3"] as const)[line], until: frame + 240 };
    } else {
      stage = 27;
      subtitle = { key: "p1AtticPrompt", until: frame + 1200 };
    }
  }

  if (stage === 27 && advance) {
    stage = 28;
    line = 0;
    subtitle = { key: "p1AtticFree1", until: frame + 300 };
  }

  if (stage === 28 && advance) {
    if (line === 0) {
      line = 1;
      subtitle = { key: "p1AtticFree2", until: frame + 300 };
    } else {
      stage = 29;
      line = 0;
      fade = 1;
      subtitle = null;
    }
  }

  if (stage === 29 && z <= CHURCH_ARRIVAL_Z) {
    stage = 30;
    line = 0;
    subtitle = { key: "p1ChurchArrival1", until: frame + 420 };
  }

  if (stage === 30 && advance) {
    if (line === 0) {
      line = 1;
      subtitle = { key: "p1ChurchArrival2", until: frame + 420 };
    } else {
      stage = 31;
      line = 0;
      subtitle = null;
    }
  }

  if (stage === 31 && z <= CHURCH_DOOR_Z) {
    stage = 32;
    line = 0;
    subtitle = { key: "p1ChurchDoor", until: frame + 900 };
  }

  if (stage === 32 && advance) {
    stage = 33;
    line = 0;
    x = 0;
    z = -300;
    yaw = Math.PI;
    fade = 1;
    subtitle = { key: "p1ChurchInside1", until: frame + 360 };
  }

  if (stage === 33 && s.stage === 33 && advance) {
    if (line < 2) {
      line += 1;
      subtitle = { key: (["p1ChurchInside1", "p1ChurchInside2", "p1ChurchInside3"] as const)[line], until: frame + 360 };
    } else {
      stage = 34;
      line = 0;
      subtitle = null;
    }
  }

  if (stage === 34 && z <= CHURCH_ICON_Z) {
    stage = 35;
    line = 0;
    subtitle = { key: "p1PrayPrompt", until: frame + 1800 };
  }

  if (stage === 35 && advance) {
    stage = 36;
    line = 0;
    subtitle = { key: "p1Prayer1", until: frame + 360 };
  }

  if (stage === 36 && s.stage === 36 && advance) {
    if (line < 2) {
      line += 1;
      subtitle = { key: (["p1Prayer1", "p1Prayer2", "p1Prayer3"] as const)[line], until: frame + 360 };
    } else {
      stage = 37;
      line = 0;
      subtitle = { key: "p1Abbot1", until: frame + 360 };
    }
  }

  if (stage === 37 && s.stage === 37 && advance) {
    if (line < 2) {
      line += 1;
      subtitle = { key: (["p1Abbot1", "p1Abbot2", "p1Aid"] as const)[line], until: frame + 360 };
    } else {
      stage = 38;
      line = 0;
      x = 0;
      z = -300;
      yaw = Math.PI - 0.33;
      subtitle = { key: "p1Phone1", until: frame + 360 };
    }
  }

  if (stage === 38 && s.stage === 38 && advance) {
    if (line < 5) {
      line += 1;
      const phoneLines = ["p1Phone1", "p1Phone2", "p1Phone3", "p1Phone4", "p1Phone5", "p1Phone6"] as const;
      subtitle = { key: phoneLines[line], until: frame + 360 };
    } else {
      stage = 39;
      line = 0;
      subtitle = null;
      eventAt = frame;
    }
  }

  if (stage === 39 && s.stage === 39 && pressed.includes("Enter") && frame - eventAt >= 240) {
    return { ...INITIAL, prevKeys: keys };
  }

  if (stage === 1 && z <= ANGEL_Z + 6) {
    stage = 2;
    angel = 0;
    angelAt = frame;
    line = 1;
    subtitle = { key: "p1Angel1", until: frame + LINE_FRAMES[0] };
  }

  if (stage === 2) {
    angel += 1;
    if (!subtitle && line === 1) {
      line = 2;
      subtitle = { key: "p1Angel2", until: frame + LINE_FRAMES[1] };
    } else if (!subtitle && line === 2) {
      line = 3;
      subtitle = { key: "p1Angel3", until: frame + LINE_FRAMES[2] };
      eventAt = frame;
    } else if (!subtitle && line === 3) {
      stage = 3;
      eventAt = frame;
    }
  }

  if (stage === 3 && z <= DEVIL_Z + 4) {
    stage = 4;
    line = 0;
    subtitle = { key: DEVIL_INTRO[0], until: frame + 360 };
  }

  if (stage === 4 && advance) {
    if (line + 1 < DEVIL_INTRO.length) {
      line += 1;
      subtitle = { key: DEVIL_INTRO[line], until: frame + 330 };
    } else {
      stage = 5;
      subtitle = null;
    }
  }

  if (stage === 5) {
    if (pressed.includes("1")) {
      stage = 6;
      line = 0;
      subtitle = { key: DEVIL_CRAFT[0], until: frame + 360 };
    } else if (pressed.includes("2")) {
      stage = 7;
      line = 0;
      subtitle = { key: SNARE_LINES[0], until: frame + 330 };
    } else if (pressed.includes("3")) {
      stage = 8;
      prayerAt = frame;
      subtitle = { key: "p1Blessing", until: frame + 330 };
    }
  }

  if (stage === 6 && advance) {
    stage = 5;
    subtitle = null;
  }

  if (stage === 7 && advance) {
    if (line + 1 < SNARE_LINES.length) {
      line += 1;
      subtitle = { key: SNARE_LINES[line], until: frame + 300 };
    } else {
      stage = 5;
      subtitle = null;
    }
  }

  if (stage === 8 && advance) {
    stage = 9;
    eventAt = frame;
    subtitle = { key: "p1Reveal", until: frame + 300 };
  }

  if (stage === 9 && frame - eventAt >= 255) {
    stage = 10;
    subtitle = { key: "p1Aftermath", until: frame + 300 };
  }

  if (stage === 10 && frame - eventAt >= 555) {
    stage = 11;
    subtitle = null;
  }

  if (stage === 11 && z <= BAAL_Z + 8) {
    stage = 12;
    line = 0;
    subtitle = { key: "p1Baal1", until: frame + 360 };
  }

  if (stage === 12 && advance) {
    if (line < 2) {
      line += 1;
      subtitle = { key: (["p1Baal1", "p1Baal2", "p1Baal3"] as const)[line], until: frame + 360 };
    } else {
      stage = 13;
      line = 0;
      subtitle = null;
    }
  }

  if (stage === 13) {
    if (pressed.includes("1")) {
      stage = 14;
      line = 0;
      subtitle = { key: "p1BaalWhat", until: frame + 300 };
    } else if (pressed.includes("2")) {
      stage = 15;
      line = 0;
      subtitle = { key: "p1BaalWant", until: frame + 300 };
    } else if (pressed.includes("3")) {
      stage = 16;
      subtitle = { key: "p1BaalRefuse", until: frame + 300 };
    } else if (pressed.includes("4")) {
      stage = 17;
      prayerAt = frame;
      subtitle = { key: "p1BaalPrayer", until: frame + 330 };
    } else if (pressed.includes("5")) {
      stage = 18;
      subtitle = { key: "p1BaalLeave", until: frame + 360 };
    } else if (pressed.includes("6")) {
      stage = 19;
      line = 0;
      subtitle = { key: "p1BaalCovenant1", until: frame + 330 };
    }
  }

  if ((stage === 14 || stage === 15) && advance) {
    if (line === 0) {
      line = 1;
      subtitle = { key: stage === 14 ? "p1BaalWhatAnswer" : "p1BaalWantAnswer", until: frame + 360 };
    } else {
      stage = 13;
      line = 0;
      subtitle = null;
    }
  }

  if ((stage === 16 || stage === 17) && advance) {
    stage = 18;
    subtitle = null;
  }

  if (stage === 19 && advance) {
    if (line < 2) {
      line += 1;
      const covenantLines = ["p1BaalCovenant1", "p1BaalCovenant2", "p1BaalCovenant3"] as const;
      subtitle = { key: covenantLines[line], until: frame + 330 };
    } else {
      stage = 20;
      subtitle = null;
      eventAt = frame;
    }
  }

  if (stage === 20 && frame - eventAt >= 180) {
    stage = 21;
    subtitle = { key: "p1CovenantEnding", until: frame + 480 };
    eventAt = frame;
  }

  if (stage === 21 && pressed.includes("Enter") && frame - eventAt >= 480) {
    return { ...INITIAL, prevKeys: keys };
  }

  return { ...s, x, z, yaw, angel, line, subtitle, fade, stage, eventAt, footfall, angelAt, prayerAt, prevKeys: keys };
}

/** The corridor's trees: the same cone language as the forest, placed once. */
function trees(): { trunks: Instance[]; crowns: Instance[] } {
  const trunks: Instance[] = [];
  const crowns: Instance[] = [];
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 100; i++) {
    const z = 4 - rnd() * 302;
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (3.2 + rnd() * 16);
    const h = 7 + rnd() * 9;
    trunks.push({ position: [x, h * 0.22, z], scale: [0.8 + rnd() * 0.5, h * 0.22, 0.8 + rnd() * 0.5] });
    for (let t = 0; t < 4; t++) {
      const r = h * (0.19 - t * 0.035) * (0.9 + rnd() * 0.3);
      crowns.push({ position: [x, h * (0.54 + t * 0.13), z], rotation: [0, rnd() * 6.28, 0], scale: [r, h * 0.16, r] });
    }
  }
  return { trunks, crowns };
}

const TREES = trees();
// Instances forwards allowOverlap at runtime, although its public prop type omits it.
const CROWN_INSTANCES = { at: TREES.crowns, shadow: false, allowOverlap: true } as unknown as InstancesProps;

export function Path1() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const debug = Boolean((defaultProps as { debug?: boolean }).debug);
  const s = useGameState(INITIAL, step);

  const line = s.subtitle ? LINES[s.subtitle.key as keyof typeof LINES] : null;
  const attic = s.stage >= 26 && s.stage <= 28;
  const darkening = s.stage === 23
    ? Math.max(0, Math.min(1, (-s.z - 154) / 39))
    : s.stage === 24 || s.stage === 25 ? 0.9 : 0;
  // the light comes out of the mist at 40 m and holds; once it has spoken it is gone
  const lit = s.stage === 2
    ? (s.line === 3 ? Math.max(0, 1 - (frame - s.eventAt) / 90) : Math.min(1, s.angel / 60))
    : 0;
  const lightBreath = 0.96 + 0.04 * Math.sin(frame / 34);
  const promptBreath = 0.88 + 0.12 * (0.5 + 0.5 * Math.sin(frame / 38));
  const walking = s.stage === 1 || s.stage === 3 || s.stage === 11 || s.stage === 18 || s.stage === 23 || s.stage === 29 || s.stage === 31 || s.stage === 34;
  const stepBeat = Math.sin(frame * Math.PI * 2 / 30);
  const eye = 1.62 + (walking ? 0.045 * stepBeat : 0.012 * Math.sin(frame / 52));
  const dx = Math.sin(s.yaw);
  const dz = Math.cos(s.yaw);
  const cx = s.x;
  const cz = s.z;
  const breathingSway = walking ? 0.065 * stepBeat : 0.08 * Math.sin(frame / 52);
  const churchTarget = s.stage === 37
    ? [2.2, 1.48, -314.0] as [number, number, number]
    : s.stage === 35 || s.stage === 36
      ? [0, 2.65, -318.4] as [number, number, number]
      : s.stage === 38
        ? [3.35, 1.7, -308.5] as [number, number, number]
      : [cx + breathingSway + dx * 6, eye - 0.9, cz + dz * 6] as [number, number, number];

  return (
    <AbsoluteFill style={{ background: "#05080d", overflow: "hidden" }}>
      <Audio src={staticFile("audio/wind.wav")} endAt={1200} loop volume={walking ? 0.045 : 0.028} gainDb={-6} />
      {s.footfall >= 0 && frame - s.footfall < 26 && (
        <Sequence from={s.footfall} durationInFrames={26}>
          <Audio src={staticFile("audio/step.wav")} gainDb={-9} volume={0.55} />
        </Sequence>
      )}
      {s.angelAt >= 0 && frame - s.angelAt < 300 && (
        <Sequence from={s.angelAt} durationInFrames={300}>
          <Audio src={staticFile("audio/light.wav")} gainDb={-12} volume={0.2} />
        </Sequence>
      )}
      {s.prayerAt >= 0 && frame - s.prayerAt < 144 && (
        <Sequence from={s.prayerAt} durationInFrames={144}>
          <Audio src={staticFile("audio/prayer.wav")} gainDb={-12} volume={0.45} />
        </Sequence>
      )}
      <style>{`
        @font-face { font-family: "Enara Serif"; src: url(${staticFile("fonts/eb-garamond-400-normal.woff2")}) format("woff2"); font-weight: 400; }
        @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      `}</style>
      <Camera3d transform={attic
        ? Transform.fromXyz(0, 1.62, 4.8).lookingAt([0, 2.0, -0.35])
        : Transform.fromXyz(cx + breathingSway, eye, cz).lookingAt(churchTarget)} projection={{ Perspective: { fov: 1.08 } }} />
      <AmbientLight brightness={attic ? 360 : s.stage >= 33 && s.stage <= 38 ? 420 : 260 * (1 - darkening * 0.42)} color={s.stage >= 33 && s.stage <= 38 ? "#a58b69" : "#6b7ea3"} />
      <DirectionalLight
        transform={attic ? Transform.fromXyz(-3, 6, 3).lookingAt([0, 0, 0]) : Transform.fromXyz(-14, 27, -26).lookingAt([3, 0, 8])}
        illuminance={attic ? 5600 : s.stage >= 33 && s.stage <= 38 ? 6800 : 8200 * (1 - darkening * 0.42)}
        color={attic ? "#8790a2" : s.stage >= 33 && s.stage <= 38 ? "#d5b47f" : "#8ea4d4"}
      />
      <Fog color={attic ? "#090a0e" : s.stage >= 33 && s.stage <= 38 ? "#211c17" : HAZE} near={attic ? 2 : 5} far={attic ? 15 : s.stage >= 33 && s.stage <= 38 ? 65 : s.stage >= 29 && s.stage <= 32 ? 72 : 26 - darkening * 9} />
      <Bloom intensity={0.42} threshold={0.78} />
      <Grade {...gradeLook("cinematic")} temperature={0.02} saturation={1.0} vignette={0.22} aberration={0.0018} />

      {!attic && s.stage < 33 && <>
      <Mesh3d transform={Transform.fromXyz(0, -0.16, -150)} name="corridor-floor">
        <Cuboid half_size={[44, 0.16, 160]} />
        <StandardMaterial
          base_color="#464238"
          base_color_texture={tex("floor", "diff")}
          normal_map_texture={tex("floor", "nor")}
          metallic_roughness_texture={tex("floor", "rough")}
          uv_transform={Affine2.fromScale([35, 128])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Mesh3d>
      <Instances at={TREES.trunks} shadow={false}>
        <Cylinder radius={0.19} half_height={1} />
        <StandardMaterial
          base_color="#7d7368"
          base_color_texture={tex("bark", "diff")}
          normal_map_texture={tex("bark", "nor")}
          metallic_roughness_texture={tex("bark", "rough")}
          uv_transform={Affine2.fromScale([2, 3])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Instances>
      <Instances {...CROWN_INSTANCES}>
        <Cone radius={1} height={1} />
        <StandardMaterial base_color="#16211a" perceptual_roughness={1} reflectance={0} />
      </Instances>

      {s.stage >= 3 && s.stage < 9 && <Devil x={-0.8} z={DEVIL_Z} frame={frame} />}
      {s.stage >= 11 && s.stage <= 20 && <Baal x={BAAL_X} z={BAAL_Z} frame={frame} lookYaw={Math.max(-0.72, Math.min(0.72, (cx - BAAL_X) * 0.14))} />}
      {s.stage === 22 && <Companion x={0.45} z={COMPANION_Z} frame={frame} />}
      {s.stage === 23 && <Companion x={Math.max(-0.2, Math.min(1.25, cx - 0.45))} z={cz - 4.3} frame={frame} />}
      {s.stage === 24 && <WomanOfLight x={0} z={WOMAN_Z} frame={frame} />}
      {s.stage >= 29 && s.stage <= 32 && <ChurchExterior frame={frame} />}

      {/* the light out of the mist: a bloomed core, a translucent column, and the fog it lights */}
      {s.stage >= 2 && lit > 0.01 && (
        <>
          {/* concentric strata, one centre height: the width is a set of dimmer steps and the crown is lost in the trees */}
          <Mesh3d transform={Transform.fromXyz(0.4, 1.55, ANGEL_Z).withScale([0.075, 1.25, 0.075])} name={`angel-stratum-0`}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#ffffff" emissive={LinearRgba.from(Srgba.hex("#ffffff")).mul(5)} perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.55, ANGEL_Z).withScale([0.14, 1.36, 0.14])} name={`angel-stratum-1`}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#eaf3ff" emissive={LinearRgba.from(Srgba.hex("#eaf3ff")).mul(2.5)} perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.55, ANGEL_Z).withScale([0.21, 1.48, 0.21])} name={`angel-stratum-2`}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#dbe9ff" emissive={LinearRgba.from(Srgba.hex("#dbe9ff")).mul(0.9)} perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.55, ANGEL_Z).withScale([0.3, 1.55, 0.3])} name={`angel-stratum-3`}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#cfe2ff" emissive={LinearRgba.from(Srgba.hex("#cfe2ff")).mul(0.25)} perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <PointLight transform={Transform.fromXyz(0.4, 2.0, ANGEL_Z)} intensity={520000 * lit * lightBreath} color="#dbe8ff" range={34} />
        </>
      )}

      <SpotLight
        transform={Transform.fromXyz(cx + 0.26 * Math.cos(s.yaw), eye - 0.2, cz - 0.26 * Math.sin(s.yaw)).lookingAt([cx + dx * 6, eye - 0.4, cz + dz * 6])}
        intensity={s.stage >= 29 && s.stage <= 32 ? 3600000 : 7500000}
        color="#f6e8c9"
        range={s.stage >= 29 && s.stage <= 32 ? 18 : 26}
        outer_angle={0.38}
        inner_angle={0.12}
        radius={0.04}
      />
      </>}
      {s.stage >= 33 && s.stage <= 37 && <ChurchInterior frame={frame} abbot={s.stage === 37} />}
      {s.stage === 38 && <AidRoom frame={frame} />}
      {attic && <AtticVision />}

      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.4) 78%, rgba(0,0,0,0.68) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: s.fade }} />
      {line && s.stage !== 25 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: s.stage >= 4 && s.stage <= 8 ? 92 : 130, display: "flex", flexDirection: "column", alignItems: "center", padding: "0 120px" }}>
          {line.who && (
            <div style={{ fontFamily: "Enara Sans", fontSize: 36, letterSpacing: 2, color: "rgba(207,226,255,0.76)", marginBottom: 8 }}>{line.who.toUpperCase()}</div>
          )}
          <div style={{ fontFamily: "Enara Serif", fontSize: 33, lineHeight: 1.45, color: "#e9e1cf", textAlign: "center" }}>{line.text}</div>
        </div>
      )}
      {(s.stage === 4 || s.stage === 6 || s.stage === 7 || s.stage === 8 || s.stage === 12 || s.stage === 14 || s.stage === 15 || s.stage === 16 || s.stage === 17 || s.stage === 19 || s.stage === 22 || s.stage === 24 || s.stage === 30 || s.stage === 36 || s.stage === 37 || s.stage === 38) && (
        <div style={{ position: "absolute", right: 52, top: 92, opacity: promptBreath, fontFamily: "Enara Sans", fontSize: 40, lineHeight: 1, letterSpacing: 0.5, color: "rgba(233,225,207,0.72)" }}>
          E / SPACE — CONTINUE
        </div>
      )}
      {s.stage === 5 && (
        <div style={{ position: "absolute", right: 76, bottom: 84, opacity: promptBreath, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8, fontFamily: "Enara Sans", fontSize: 39, lineHeight: 1.1, letterSpacing: 0.3, color: "#e9e1cf" }}>
          <span>1 — Ask about his craft</span>
          <span>2 — Ask about the snares</span>
          <span>3 — Cross yourself</span>
        </div>
      )}
      {s.stage === 13 && (
        <div style={{ position: "absolute", right: 62, bottom: 92, opacity: promptBreath, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5, fontFamily: "Enara Sans", fontSize: 38, lineHeight: 1.14, letterSpacing: 0.15, color: "#e9e1cf" }}>
          <span>1 — Ask what he is</span>
          <span>2 — Ask what he wants</span>
          <span>3 — Shake your head</span>
          <span>4 — Say the prayer</span>
          <span>5 — Leave</span>
          <span>6 — Bow to Baal</span>
        </div>
      )}
      {s.stage === 25 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 150px", background: "rgba(4,6,10,0.72)" }}>
          <div style={{ maxWidth: 920, textAlign: "center", fontFamily: "Enara Serif", fontSize: 30, lineHeight: 1.5, color: "#e9e1cf" }}>
            <div style={{ fontFamily: "Enara Sans", fontSize: 38, letterSpacing: 3, color: "#aebbd0", marginBottom: 22 }}>A NOTE BEFORE THE NEXT VISION</div>
            {LINES.p1VisionWarning.text}
            <div style={{ marginTop: 28, fontFamily: "Enara Sans", fontSize: 38, color: "rgba(233,225,207,0.86)" }}>1 — Continue　　2 — Skip the vision</div>
          </div>
        </div>
      )}
      {s.stage === 32 && (
        <div style={{ position: "absolute", right: 52, top: 92, opacity: promptBreath, fontFamily: "Enara Sans", fontSize: 40, lineHeight: 1, color: "rgba(233,225,207,0.88)" }}>E / SPACE — ENTER</div>
      )}
      {s.stage === 35 && (
        <div style={{ position: "absolute", right: 52, top: 92, opacity: promptBreath, fontFamily: "Enara Sans", fontSize: 40, lineHeight: 1, color: "rgba(233,225,207,0.88)" }}>E / SPACE — PRAY</div>
      )}
      {(s.stage === 39) && (
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(18,22,22,0.18), rgba(11,14,13,0.84))", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 22, textAlign: "center", color: "#efe1c2" }}>
          <div style={{ fontFamily: "Enara Sans", fontSize: 28, letterSpacing: 5, color: "#d9b978" }}>ENARA · PATH ONE</div>
          <div style={{ fontFamily: "Enara Serif", fontSize: 76, letterSpacing: 5 }}>THE ROAD HOME</div>
          <div style={{ maxWidth: 740, fontFamily: "Enara Serif", fontSize: 30, lineHeight: 1.5, color: "rgba(239,225,194,0.88)" }}>Someone is coming. Dawn has found the church.<br />The road can begin again.</div>
          {frame - s.eventAt >= 180 && <div style={{ fontFamily: "Enara Sans", fontSize: 36, letterSpacing: 2, marginTop: 24 }}>ENTER — WALK AGAIN</div>}
        </div>
      )}
      {s.stage === 20 && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#bd7350", fontFamily: "Enara Serif", fontSize: 182, textShadow: "0 0 32px rgba(199,92,45,0.62)", opacity: Math.max(0.25, 1 - (frame - s.eventAt) / 260), transform: "rotate(-9deg)" }}>
          ✶
        </div>
      )}
      {s.stage === 10 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: "42%", display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center", fontFamily: "Enara Serif", fontSize: 34, letterSpacing: 3, color: "#e9e1cf" }}>
          <span>THE ROAD AHEAD</span>
        </div>
      )}
      {s.stage === 21 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: "39%", display: "flex", flexDirection: "column", alignItems: "center", gap: 24, textAlign: "center", fontFamily: "Enara Serif", fontSize: 38, letterSpacing: 4, color: "#e9e1cf" }}>
          <span>THE COVENANT</span>
          {frame - s.eventAt >= 300 && <span style={{ opacity: promptBreath, fontFamily: "Enara Sans", fontSize: 36, lineHeight: 1, letterSpacing: 0.4 }}>ENTER — WALK AGAIN</span>}
        </div>
      )}
      {debug && (
        <div style={{ position: "absolute", left: 16, bottom: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.75)" }}>
          {`path1 stage${s.stage} line${s.line} z${s.z.toFixed(1)} angel${s.angel}`}
        </div>
      )}
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition id="path1" component={Path1} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 330} defaultProps={{ debug: false }} />
));
