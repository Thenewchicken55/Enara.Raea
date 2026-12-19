// Path 1's route — the angel, the Devil, Baal, the walk, the noose, the two endings — as a component the thing that
// mounts it can use. registerRoot is once per program, so the route lives here and compositions/path1.tsx is the
// thin root that registers it: the fork mounts `Path1Route` the same way.
// Entered when the forest records choice === "idol"; it is playable alone and seeds that state itself (§1.1).
//
// Every player-facing line here is handoffs/path1-content.md §4, character for character and under the key the spec
// gives it — not one line rewritten, invented or moved to another key. Holds, pages, menu rows and option labels are
// that spec's too. The state block is its §2.2 plus paths23-content.md §0.3 (flags, route, ending, freeze,
// prayerLocked, choicePrompt, beat, armBurn, bellAt, hanging); the save is its own module (components/save.ts) so a
// storage change is a one-file edit.
//
// NOT to be re-art-directed: the look is locked (README), and the corridor's metres are the build's recorded deviation
// from §3.2 — this file keeps their z values and the props' positions (the angel's light especially: it was reworked
// and accepted, so only its going out is added).
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { padKeys } from "./gamepad";
import { Bloom, Cone, Cuboid, Cylinder, Fog, Instances, Sphere, type Instance, type InstancesProps } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Grade, gradeLook } from "raea/post_process";
import { FILL, KEY, litGrade, ramp } from "./night-light";
import { Srgba, LinearRgba } from "raea/color";
import { Devil } from "./devil";
import { Baal } from "./baal";
import { Companion } from "./companion";
import { WomanOfLight } from "./woman_of_light";
import { AtticVision } from "./attic_vision";
import { AidRoom, ChurchExterior, ChurchInterior } from "./church";
import { savingEnabled, bootLine as sharedBootLine } from "./game-save";
import { clearPath1, readPath1, writePath1 } from "./path1-save";

// ===== the pure fold: state in, state out; no JSX, no imports, no storage below this line =====
const FPS = 60;
const WIDTH = 1280;
const HEIGHT = 720;

/** Every line this chapter shows. §4.2–§4.14, verbatim; `who` is the spec's own speaker column. */
const LINES = {
  p1Angel1: { who: "The Light", text: "Keep walking, traveler. The way is longer than the dark." },
  p1Angel2: { who: "The Light", text: "Whatever you meet on this road — speak with no one. Touch nothing. Not everything here wants you home." },
  p1Angel3: { who: "", text: "The light folds into the mist and is gone." },
  p1DevilIntro1: { who: "", text: "An old man stands in the road, burdened with vessels. Feathers tremble from every one. He wears them instead of clothing." },
  p1DevilIntro2: { who: "Old Man", text: "What are you doing, wandering in this desert?" },
  p1DevilIntro3: { who: "You", text: "I desire to find God and am fleeing from error. But who are you? What are these things?" },
  p1DevilIntro4: { who: "Old Man", text: "I am the one you call Satan and the Devil. These are the means by which I lead people astray — a bait for every part of the body." },
  p1DevilIntro5: { who: "Old Man", text: "I speak because the One who permits you to see me constrains me to answer. Learn the craft, then: desire, drowsiness, disobedience, pride, gluttony, envy, violence, and the traps laid behind your own confidence." },
  p1DevilHead: { who: "Old Man", text: "For the student of Scripture: a headache. For the one who would keep vigil in hymns and prayers: drowsiness. I make the good work feel impossible before it begins." },
  p1DevilMouth: { who: "Old Man", text: "At the mouth I hang pleasant food, slander, and foul speech. At the chest I pour in impious thoughts, then erase the memory of the life to come through forgetfulness." },
  p1DevilHands: { who: "Old Man", text: "In my hands: envy and murder. On my back: traps for those confident in their own strength. Around my feet: snares sprinkled across the road of piety." },
  p1DevilWhy: { who: "Old Man", text: "Because I have been defeated by those who hope in God. You burn me whenever you remember that you are not your own weapon." },
  p1DevilCross: { who: "", text: "You cross yourself. The feathers flare as though a wind has passed through them." },
  p1DevilTraps1: { who: "You", text: "Why are you covered in traps?" },
  p1DevilTraps2: { who: "Old Man", text: "Because a trap is easier to step into when it looks like part of the road. Pride makes the snare invisible." },
  p1DevilClose1: { who: "You", text: "Blessed is God, who has handed you over to those who hope in Him, to your shame." },
  p1DevilClose2: { who: "Old Man", text: "No. Do not—" },
  p1IdolIntro1: { who: "", text: "Gold, in the middle of nowhere. Its eyes find you before your feet stop." },
  p1IdolIntro2: { who: "Baal", text: "Well, well. A pilgrim, all bones and mud. Come closer, little one. Gold does not bite." },
  p1IdolIntro3: { who: "Baal", text: "You seek a way through this forest. I know a shortcut. I ask such a little thing in return." },
  p1IdolWhat1: { who: "You", text: "What are you?" },
  p1IdolWhat2: { who: "Baal", text: "A name older than your prayers. A mouth for every hunger you have dressed up as a need." },
  p1IdolWant1: { who: "You", text: "What do you want from me?" },
  p1IdolWant2: { who: "Baal", text: "Nothing grand. A bow. A mark. Your agreement that I can give you what Heaven withholds." },
  p1IdolRefuse1: { who: "", text: "You shake your head. The gold face follows the movement." },
  p1IdolRefuse2: { who: "Baal", text: "You will nod eventually. Everyone nods when the night gets long enough." },
  p1IdolPray1: { who: "You", text: "Lord Jesus Christ, Son of God, have mercy on me, a sinner." },
  p1IdolPray2: { who: "Baal", text: "Do not bring that name into my forest." },
  p1IdolPray3: { who: "", text: "You keep walking. The bells ahead answer faintly." },
  p1IdolLeave: { who: "", text: "You turn your back and walk toward the bells." },
  p1IdolShook: { who: "Baal", text: "That little gesture will not save you." },
  p1IdolWhisper: { who: "", text: "You whisper the prayer. The bells grow clearer." },
  p1IdolLeave2: { who: "", text: "You leave the statue staring after you, its neck turned too far." },
  p1Cov1: { who: "Baal", text: "Yes. That is all. Kneel, and I will make the world open its doors." },
  p1Cov2: { who: "", text: "Your knees touch the earth. The statue leans close enough to breathe gold into your ear." },
  p1Cov3: { who: "Baal", text: "I give you rescue. You give me agreement. Wear my covenant where you can never forget it." },
  p1Cov4: { who: "", text: "A hot line burns around your forearm. A six-pointed star — almost familiar, arranged wrong — closes into a sigil." },
  p1Cov5: { who: "Baal", text: "Stand. Go to your warm house. Live the life you begged for. I will be there whenever it hurts." },
  p1Old1: { who: "", text: "He stands in the middle of the trail like he grew there. Frost on his beard. No breath-fog." },
  p1Old2: { who: "Old Man", text: "Please... please, just a moment of your time." },
  p1Old3: { who: "Old Man", text: "I cannot walk this road alone anymore. You are going my way — walk with me. That is all I ask." },
  p1Old4: { who: "Old Man", text: "Just until it gets light. I am so tired of hearing only my own footsteps." },
  p1OldChat1: { who: "Old Man", text: "Cold, isn't it?" },
  p1OldChat2: { who: "Old Man", text: "When I was young, these woods sang at night. I had someone to listen with." },
  p1OldChat3: { who: "Old Man", text: "Are you tired? You look tired. Rest is easier when someone else keeps watch." },
  p1OldChat4: { who: "Old Man", text: "Just a little farther now. Together, yes?" },
  p1Woman1: { who: "The Woman", text: "Leave him alone. Go. Now." },
  p1Woman2: { who: "", text: "The old man shrieks — a sound like tearing paper — and is swallowed by the dark." },
  p1Woman3: { who: "The Woman", text: "Do you know where you are?" },
  p1Woman4: { who: "The Woman", text: "Look around you. Wake up." },
  p1Woman5: { who: "The Woman", text: "Lord have mercy — WAKE UP!" },
  p1Noose1: { who: "", text: "Your feet dangle. The rope bites." },
  p1Noose2: { who: "", text: "The stool lies on its side, kicked away." },
  p1Noose3: { who: "", text: "But you were walking. You were JUST walking." },
  p1Noose4: { who: "", text: "Air. Sweet, stupid air." },
  p1Noose5: { who: "", text: "The light is gone. You are alone in an empty room that smells of dust and rope." },
  p1Church1: { who: "", text: "The church rises through the trees. The hymns are no longer distant; they fill the road." },
  p1Church2: { who: "", text: "Behind you, the gold statue has turned its head toward the road. Ahead, the church waits." },
  p1Nave1: { who: "", text: "The doors open. The singing stops so completely that your ears ring." },
  p1Nave2: { who: "", text: "An Orthodox church stands inside: icons, candles, carved wood, and not one human soul." },
  p1Nave3: { who: "", text: "The candles burn without drafts. The dust lies undisturbed. This is not abandonment. It is divine work." },
  p1Nave4: { who: "", text: "In the middle of the nave, the Icon of Christ waits beneath a single shaft of light." },
  p1Icon1: { who: "", text: "You kneel before the Icon. The church remains empty, but you are not alone." },
  p1Icon3: { who: "", text: "The flame before Christ leans toward you though the air is still." },
  p1IconPrayer1: { who: "You", text: "Lord Jesus Christ, Son of God, have mercy on me, a sinner." },
  p1IconPrayer2: { who: "You", text: "Most holy Theotokos, save us." },
  p1IconPrayer3: { who: "You", text: "O God, cleanse me, a sinner, and have mercy upon me." },
  p1IconPrayer4: { who: "You", text: "Into Thy hands, O Lord, I commend my spirit." },
  p1IconPrayer5: { who: "You", text: "Glory to Thee, our God; glory to Thee." },
  p1Leave1: { who: "", text: "You step back through the doors. The bells are quiet now." },
  p1Abbot1: { who: "Abbot", text: "Peace be with you, child. I saw you come out, though I heard no door." },
  p1Abbot2: { who: "Abbot", text: "Come. Food first. Then bandages. There is a room where you may rest." },
  p1Abbot3: { who: "", text: "The abbot gives you bread, water, clean bandages, and a narrow bed beneath a painted icon." },
  p1Abbot4: { who: "Abbot", text: "When you wake, use the telephone in the hall. Someone will come for you." },
  p1Phone1: { who: "", text: "Later, wrapped in a borrowed blanket, you lift the black telephone receiver." },
  p1Phone2: { who: "You", text: "Hello? I need help. I'm at a church in the forest. Please send someone." },
  p1Phone3: { who: "Dispatcher", text: "Can you tell me the road name?" },
  p1Phone4: { who: "You", text: "I... I don't know. There was a statue. The bells. An empty church." },
  p1Phone5: { who: "Dispatcher", text: "Stay on the line. We have your location. Someone is coming." },
  p1Phone6: { who: "", text: "You look toward the nave. The Icon is gone. In its place: a small patch of morning light." },
  p1Phone7: { who: "", text: "You put the receiver down. For the first time tonight, you wait without fear." },
  p1End1: { who: "", text: "You bowed. The gold closed its covenant around your arm." },
  p1End2: { who: "", text: "The mark looked like a six-pointed star — familiar at first glance, wrong when you stared." },
  p1End3: { who: "", text: "At dawn, rescuers found you beside the road. They called it a miracle." },
  p1End4: { who: "", text: "The first years were everything Baal promised: a home, a wedding, children laughing in the yard." },
  p1End5: { who: "", text: "Then the arguments began. Not one great betrayal — a thousand small absences." },
  p1End6: { who: "", text: "The divorce papers fit in one envelope. The mark did not fade." },
  p1End7: { who: "", text: "Your children learned to visit on schedules. Then they learned to stop asking you to come." },
  p1End8: { who: "", text: "Your health failed in slow, expensive chapters: pain, pills, fluorescent waiting rooms." },
  p1End9: { who: "", text: "A doctor said the exhaustion was physical. Another said it was in your mind." },
  p1End10: { who: "", text: "The mental hospital had a clean bed and no windows. You told them about the gold statue." },
  p1End11: { who: "", text: "They wrote a word in your chart. Nobody wrote Baal." },
  p1End12: { who: "", text: "Years passed. Friends became names you were afraid to call. The house became very quiet." },
  p1End13: { who: "", text: "You had been rescued from the forest. Everything you were promised was delivered." },
  p1End14: { who: "", text: "None of it was what you needed. The covenant gave you a life, but not a home inside it." },
  p1End15: { who: "montage", text: "ENARA means light. You chose the dark that glitters." },
  p1End16: { who: "montage", text: "And yet the door you bowed at was never the only door. Even from here, you could fall again — and rise again." },
  p1UiDoors: { who: "church, interact chip", text: "Open the church doors" },
  p1UiIcon: { who: "nave, interact chip", text: "Pray before the Icon of Christ" },
  p1UiLeave: { who: "nave, interact chip", text: "Leave the church" },
  p1UiPull: { who: "noose, interact chip", text: "Pull yourself free" },
  p1UiAttic: { who: "noose, interact chip", text: "Leave the attic" },
  p1UiBow: { who: "idol, hold chip", text: "Hold to bow" },
  p1CardCovTitle: { who: "card", text: "The Covenant" },
  p1CardCovSub: { who: "card", text: "rescue, marriage, divorce — the mark did not fade." },
  p1CardChurchTitle: { who: "card", text: "The Church" },
  p1CardChurchSub: { who: "card", text: "bread, bandages, a bed, and a telephone." },
  p1EndSigilLabel: { who: "montage", text: "THE COVENANT / BAAL / MARKED ON THE ARM" },
} as const;

/** How long each line holds, in frames at 60 fps: the spec's own hold column (§4.1). */
const HOLD: Record<string, number> = {
  p1Angel1: 318,
  p1Angel2: 534,
  p1Angel3: 288,
  p1DevilIntro1: 618,
  p1DevilIntro2: 264,
  p1DevilIntro3: 534,
  p1DevilIntro4: 804,
  p1DevilIntro5: 966,
  p1DevilHead: 834,
  p1DevilMouth: 858,
  p1DevilHands: 780,
  p1DevilWhy: 696,
  p1DevilCross: 426,
  p1DevilTraps1: 210,
  p1DevilTraps2: 618,
  p1DevilClose1: 510,
  p1DevilClose2: 132,
  p1IdolIntro1: 426,
  p1IdolIntro2: 480,
  p1IdolIntro3: 564,
  p1IdolWhat1: 132,
  p1IdolWhat2: 534,
  p1IdolWant1: 210,
  p1IdolWant2: 480,
  p1IdolRefuse1: 318,
  p1IdolRefuse2: 372,
  p1IdolPray1: 372,
  p1IdolPray2: 264,
  p1IdolPray3: 264,
  p1IdolLeave: 288,
  p1IdolShook: 240,
  p1IdolWhisper: 264,
  p1IdolLeave2: 372,
  p1Cov1: 426,
  p1Cov2: 480,
  p1Cov3: 510,
  p1Cov4: 564,
  p1Cov5: 564,
  p1Old1: 564,
  p1Old2: 264,
  p1Old3: 588,
  p1Old4: 450,
  p1OldChat1: 132,
  p1OldChat2: 450,
  p1OldChat3: 426,
  p1OldChat4: 240,
  p1Woman1: 180,
  p1Woman2: 450,
  p1Woman3: 210,
  p1Woman4: 180,
  p1Woman5: 180,
  p1Noose1: 210,
  p1Noose2: 264,
  p1Noose3: 264,
  p1Noose4: 156,
  p1Noose5: 510,
  p1Church1: 480,
  p1Church2: 480,
  p1Nave1: 372,
  p1Nave2: 426,
  p1Nave3: 510,
  p1Nave4: 510,
  p1Icon1: 426,
  p1Icon3: 372,
  p1IconPrayer1: 372,
  p1IconPrayer2: 180,
  p1IconPrayer3: 348,
  p1IconPrayer4: 288,
  p1IconPrayer5: 264,
  p1Leave1: 348,
  p1Abbot1: 450,
  p1Abbot2: 402,
  p1Abbot3: 480,
  p1Abbot4: 426,
  p1Phone1: 372,
  p1Phone2: 426,
  p1Phone3: 240,
  p1Phone4: 402,
  p1Phone5: 348,
  p1Phone6: 534,
  p1Phone7: 426,
  p1End1: 228,
  p1End2: 276,
  p1End3: 240,
  p1End4: 300,
  p1End5: 276,
  p1End6: 252,
  p1End7: 288,
  p1End8: 276,
  p1End9: 270,
  p1End10: 270,
  p1End11: 228,
  p1End12: 288,
  p1End13: 276,
  p1End14: 288,
  p1End15: 300,
  p1End16: 324,
};
const hold = (id: string) => HOLD[id] ?? 180;

/**
 * §4.14's second column is where a string is shown ("church, interact chip"), not a speaker, and the montage is not a
 * speaker either: a chip is drawn for the seven spoken speakers only (§4.14's last row).
 */
const CHIPS: Record<string, string> = { "The Light": "The Light", "Old Man": "Old Man", You: "You", Baal: "Baal", "The Woman": "The Woman", Abbot: "Abbot", Dispatcher: "Dispatcher" };
const chip = (id: string) => CHIPS[(LINES as Record<string, { who: string }>)[id]?.who ?? ""] ?? "";

/** The five Devil lines §4.3 pages: the break is taken from the line itself, so there is only one copy of it. */
const PAGE_AT: Record<string, string> = {
  p1DevilIntro4: "These are the means",
  p1DevilIntro5: "Learn the craft",
  p1DevilHead: "I make the good work",
  p1DevilMouth: "At the chest",
  p1DevilHands: "Around my feet",
};

function pageText(id: string, page: number): string {
  const text = (LINES as Record<string, { text: string }>)[id]?.text ?? "";
  const at = PAGE_AT[id];
  if (!at || page === 0) return text;
  const i = text.indexOf(at);
  return i > 0 ? text.slice(i).trim() : text;
}

/** §5.1–§5.3's three menus: the prompt above them, and each row's id and label. */
const MENUS: Record<string, { prompt: string; rows: [string, string][] }> = {
  idol_ask: {
    prompt: "The golden face waits. What do you do?",
    rows: [
      ["p1IdolOpt1", "Ask: What are you?"],
      ["p1IdolOpt2", "Ask: What do you want from me?"],
      ["p1IdolOpt3", "Shake your head and refuse."],
      ["p1IdolOpt4", "Say the quick prayer."],
      ["p1IdolOpt5", "Leave."],
      ["p1IdolOpt6", "Worship Baal. Bow down and accept the covenant."],
    ],
  },
  idol_followup: {
    prompt: "Baal tilts his head. The gold catches the moon.",
    rows: [
      ["p1IdolFollowOpt1", "Shake your head."],
      ["p1IdolFollowOpt2", "Say the quick prayer."],
      ["p1IdolFollowOpt3", "Leave."],
      ["p1IdolFollowOpt4", "Worship Baal and accept the covenant."],
    ],
  },
  devil_ask: {
    prompt: "The vessels clatter. Which temptation do you ask him to explain?",
    rows: [
      ["p1DevilOpt1", "The vessel around your head."],
      ["p1DevilOpt2", "The vessels around your mouth and chest."],
      ["p1DevilOpt3", "The snares around your hands and feet."],
      ["p1DevilOpt4", "Why tell me any of this?"],
      ["p1DevilOpt5", "Cross yourself and say nothing."],
      ["p1DevilOpt6", "Ask why he is covered in traps."],
    ],
  },
};

/** The decks, in the spec's order. A beat named here is a deck: the cursor in `p1.line` walks it. */
const DECKS: Record<string, readonly string[]> = {
  angel: ["p1Angel1", "p1Angel2", "p1Angel3"],
  devilIntro: ["p1DevilIntro1", "p1DevilIntro2", "p1DevilIntro3", "p1DevilIntro4", "p1DevilIntro5"],
  devilHead: ["p1DevilHead"],
  devilMouth: ["p1DevilMouth"],
  devilHands: ["p1DevilHands"],
  devilWhy: ["p1DevilWhy"],
  devilCross: ["p1DevilCross"],
  devilTraps: ["p1DevilTraps1", "p1DevilTraps2"],
  devilClose: ["p1DevilClose1", "p1DevilClose2"],
  idolIntro: ["p1IdolIntro1", "p1IdolIntro2", "p1IdolIntro3"],
  idolWhat: ["p1IdolWhat1", "p1IdolWhat2"],
  idolWant: ["p1IdolWant1", "p1IdolWant2"],
  idolRefuse: ["p1IdolRefuse1", "p1IdolRefuse2"],
  idolPray: ["p1IdolPray1", "p1IdolPray2", "p1IdolPray3"],
  idolShook: ["p1IdolShook"],
  idolWhisper: ["p1IdolWhisper"],
  idolLeave: ["p1IdolLeave"],
  idolLeave2: ["p1IdolLeave2"],
  cov: ["p1Cov2", "p1Cov3"],
  covEnd: ["p1Cov4", "p1Cov5"],
  montage: ["p1End1", "p1End2", "p1End3", "p1End4", "p1End5", "p1End6", "p1End7", "p1End8", "p1End9", "p1End10", "p1End11", "p1End12", "p1End13", "p1End14", "p1End15", "p1End16"],
  old: ["p1Old1", "p1Old2", "p1Old3", "p1Old4"],
  woman: ["p1Woman1", "p1Woman2", "p1Woman3", "p1Woman4", "p1Woman5"],
  noose: ["p1Noose1", "p1Noose2", "p1Noose3"],
  air: ["p1Noose4", "p1Noose5"],
  church: ["p1Church1", "p1Church2"],
  nave: ["p1Nave1", "p1Nave2", "p1Nave3", "p1Nave4"],
  icon: ["p1Icon1", "p1Icon3"],
  leave: ["p1Leave1"],
  abbot: ["p1Abbot1", "p1Abbot2", "p1Abbot3", "p1Abbot4"],
  phone: ["p1Phone1", "p1Phone2", "p1Phone3", "p1Phone4", "p1Phone5", "p1Phone6", "p1Phone7"],
};
/** The Devil's six answers: every one is followed by the same two closing lines (§5.3). */
const DEVIL_ANSWERS = ["devilHead", "devilMouth", "devilHands", "devilWhy", "devilCross", "devilTraps"];

/** The corridor's metres: the build's, not §3.2's (a recorded deviation — Elia's call; this file does not move it). */
const CORRIDOR_END = -330;
const ANGEL_X = 0.4;
const ANGEL_Z = -34;
const DEVIL_Z = -80;
const BAAL_X = -1.9;
const BAAL_Z = -126;
const COMPANION_Z = -158;
const WOMAN_Z = -194;
const CHURCH_ARRIVAL_Z = -240;
const CHURCH_DOOR_Z = -268;
const CHURCH_ICON_Z = -307;
const WALK = 2.2;
const TURN = 0.03;
const BOW_FRAMES = 144;
const PRAYER_FRAMES = 144;
const STUMBLE_FRAMES = 26;
const REOFFER_FRAMES = 96;

type Phase = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

type SoundKind = "step" | "prayer" | "stumble" | "bell" | "creak" | "rattle" | "shatter" | "whip" | "shriek" | "rumble" | "sizzle" | "ring" | "tone" | "click" | "dial";

/** A sound that started at a frame, with its own level and rate: §7 gives both for every cue. */
interface Sound {
  f: number;
  kind: SoundKind;
  db?: number;
  rate?: number;
}

/** §2.2's block, plus the fields paths23-content.md §0.3 names for every path. Plain data, so the fold stays pure. */
interface Game {
  scene: "p1";
  phase: Phase;
  /** the step inside the scene ("ask", "bow"); a key of DECKS while a deck runs */
  beat: string;
  p1: { line: number; from: string };
  /** 0: the line's first page; 1: the page after §4.3's break */
  page: number;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  freeze: boolean;
  flags: Record<string, true>;
  choice: "idol";
  prayer: number;
  healed: boolean;
  prayerLocked: boolean;
  subtitle: { text: string; id: string; until: number } | null;
  /** §6.2's press: its key, its age, and the window it has */
  prompt: { key: string; age: number; window: number } | null;
  wait: number;
  stumble: number;
  choicePrompt: { id: string; options: string[]; picked: number | null } | null;
  dark: number;
  oldManZ: number;
  womanGone: boolean;
  hanging: boolean;
  armOut: boolean;
  armBurn: number;
  bellAt: number;
  hymn: number;
  ending: "covenant" | "church" | null;
  route: "covenant" | "church" | null;
  fade: number;
  fadeStep: number;
  endT: number;
  prevKeys: string[];
  gait: number;
  sounds: Sound[];
  misses: number;
  trips: number;
  saved: boolean;
  /** the frame the last checkpoint was taken, -1 before one */
  saveAt: number;
  /** frames of the held bow (§5.4), 0–144 */
  bow: number;
  /** frames of the rise after a released bow, and where it started */
  rise: number;
  riseFrom: number;
  angelAt: number;
  goneAt: number;
  /** the camera's yaw offset from the body's heading, and where it is turning to (§7.1's 0.35 rad) */
  look: number;
  lookTo: number;
  covAt: number;
  cut: number;
  kneelAt: number;
  prayerPick: string;
}

const START_Z = 6;

function fresh(): Game {
  return {
    scene: "p1",
    phase: 1,
    beat: "",
    p1: { line: 0, from: "" },
    page: 0,
    x: 0,
    z: START_Z,
    yaw: Math.PI,
    pitch: 0,
    freeze: false,
    flags: {},
    choice: "idol",
    prayer: 8,
    healed: true,
    prayerLocked: false,
    subtitle: null,
    prompt: null,
    wait: 0,
    stumble: 0,
    choicePrompt: null,
    dark: 0,
    oldManZ: COMPANION_Z,
    womanGone: false,
    hanging: false,
    armOut: false,
    armBurn: 0,
    bellAt: 0,
    hymn: 0,
    ending: null,
    route: null,
    fade: 1,
    fadeStep: 1 / 120,
    endT: 0,
    prevKeys: [],
    gait: 0,
    sounds: [],
    misses: 0,
    trips: 0,
    saved: false,
    saveAt: -1,
    bow: 0,
    rise: 0,
    riseFrom: 0,
    angelAt: -1,
    goneAt: -1,
    look: 0,
    lookTo: 0,
    covAt: -1,
    cut: -1,
    kneelAt: -1,
    prayerPick: "p1IconPrayer1",
  };
}

const INITIAL: Game = fresh();

/** The save block Path 1 owns (§1.2): the one place its checkpoint's shape is written down. */
interface P1Block {
  scene: "p1";
  phase: number;
  line: string | null;
  /** the named beat the phase was waiting on: every phase from 4 on acts on it and not on position (§F2) */
  beat: string;
  z: number;
  x: number;
  yaw: number;
  flags: Record<string, true>;
  prayerLocked: boolean;
  ending: "covenant" | "church" | null;
  route: "covenant" | "church" | null;
}

function blockOf(g: Game): P1Block {
  return {
    scene: "p1",
    phase: g.phase,
    line: g.subtitle?.id ?? null,
    beat: g.beat,
    z: g.z,
    x: g.x,
    yaw: g.yaw,
    flags: { ...g.flags },
    prayerLocked: g.prayerLocked,
    ending: g.ending,
    route: g.route,
  };
}

/** Where each scene picks the player up: the checkpoint carries the phase, and this is where that phase stands. */
const ENTRY_Z: Record<number, number> = {
  2: ANGEL_Z + 4, 3: DEVIL_Z + 2, 4: BAAL_Z + 4, 5: BAAL_Z + 4, 6: BAAL_Z + 2,
  7: COMPANION_Z + 1, 8: WOMAN_Z + 1, 9: WOMAN_Z, 10: -300, 11: -305, 12: -308, 13: -308,
};

/** The beat each phase from 4 on opens at, and whether it opens frozen. Those phases act on a named beat and never on
 *  position, so restoring the phase alone leaves the run standing in a scene that never moves (§F2). */
const OPEN_BEAT: Partial<Record<number, { beat: string; freeze: boolean }>> = {
  4: { beat: "cov1", freeze: true },
  5: { beat: "montage", freeze: false },
  7: { beat: "woman", freeze: true },
  10: { beat: "nave", freeze: false },
  11: { beat: "abbot", freeze: true },
  12: { beat: "dark", freeze: true },
};

/** The beats a resumed phase can carry on from: its own opening beat, and the two later beats that still lead on.
 *  A beat saved mid-deck (the covenant's burn, the abbot's line half-played) is not one of these: the run opens the
 *  phase at its own beat instead, so nothing is said twice and nothing is left half-said. */
const CONTINUES: Partial<Record<number, string[]>> = {
  4: ["cov1"],
  5: ["montage"],
  7: ["woman"],
  10: ["nave", "toIcon"],
  11: ["abbot"],
  12: ["dark", "phone"],
};

/** The beats whose deck has to be started again on a resume: their phase handler acts on an empty subtitle. */
const REOPEN: Record<string, readonly string[]> = { montage: DECKS.montage, woman: DECKS.woman, abbot: DECKS.abbot };

/** A walk that was left part-way: the last scene's checkpoint, read back (§1.2). Never a mid-deck frame. */
function resume(block: P1Block | null): Game {
  const base = fresh();
  if (!block || block.scene !== "p1") return base;
  const phase = (Math.min(12, Math.max(2, block.phase)) as Phase);
  const open = OPEN_BEAT[phase];
  const saved = typeof block.beat === "string" ? block.beat : "";
  const beat = open ? (CONTINUES[phase]?.includes(saved) ? saved : open.beat) : "";
  const line = REOPEN[beat];
  return {
    ...base,
    phase,
    beat,
    z: ENTRY_Z[phase] ?? base.z,
    x: 0,
    yaw: Math.PI,
    flags: { ...block.flags },
    prayerLocked: Boolean(block.prayerLocked),
    ending: block.ending ?? null,
    route: block.route ?? null,
    freeze: open ? open.freeze : base.freeze,
    // the first frame is frame 0, which is where a resumed deck's hold is measured from
    subtitle: line ? { text: pageText(line[0], 0), id: line[0], until: hold(line[0]) } : null,
    saved: true,
    fade: 1,
  };
}

/** A number in [0,1) from a frame, so a render folds exactly as a play does. */
function rnd(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const note = (g: Game, frame: number, kind: SoundKind, db?: number, rate?: number) => {
  g.sounds = [...g.sounds.filter((e) => frame - e.f < 600), { f: frame, kind, db, rate }];
};

function startLine(g: Game, id: string, frame: number) {
  g.subtitle = { text: pageText(id, 0), id, until: frame + hold(id) };
  g.page = 0;
}

function playDeck(g: Game, key: string, frame: number, from = "") {
  g.beat = key;
  g.p1 = { line: 0, from };
  if (!g.subtitle) startLine(g, DECKS[key][0], frame);
}

function openMenu(g: Game, id: string) {
  g.choicePrompt = { id, options: MENUS[id].rows.map((r) => r[0]), picked: null };
  g.subtitle = null;
  g.beat = "ask";
  g.freeze = true;
}

function setFlag(g: Game, ...names: string[]) {
  const flags = { ...g.flags };
  for (const n of names) flags[n] = true;
  g.flags = flags;
}

/** The freeze lifts where the spec releases the player, and the next scene's checkpoint is written. */
function release(g: Game, phase: Phase, frame: number) {
  g.phase = phase;
  g.freeze = false;
  g.beat = "";
  g.subtitle = null;
  g.choicePrompt = null;
  g.prompt = null;
  g.p1 = { line: 0, from: "" };
  g.saveAt = frame;
}

function step(s: Game, input: FrameInput, frame: number): Game {
  // the gamepad folded beside the keyboard: one keys list, one fold (components/gamepad.ts)
  const keys = padKeys(input);
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  const g: Game = { ...s };
  g.prevKeys = keys;

  // — clocks —
  if (g.fade > 0) g.fade = Math.max(0, g.fade - g.fadeStep);
  if (g.stumble > 0) g.stumble -= 1;
  if (g.wait > 0) g.wait -= 1;
  if (g.rise > 0 && g.bow > 0) {
    g.rise -= 1;
    g.bow = Math.round(g.riseFrom * (g.rise / 40));
    if (g.rise === 0) {
      g.bow = 0;
      openMenu(g, g.p1.from === "followup" ? "idol_followup" : "idol_ask");
    }
  }
  // §5.4: the bow lowers the camera to −0.55 rad and the eye to 1.05 m on an ease-out, and lifts it back
  if (g.bow > 0) {
    const t = Math.min(1, g.bow / BOW_FRAMES);
    g.pitch = -0.55 * (1 - (1 - t) * (1 - t));
  } else if (g.kneelAt >= 0) {
    g.pitch = -0.30 * Math.min(1, (frame - g.kneelAt) / 54);
  } else {
    g.pitch = 0;
  }

  // — the deck: a line ends on its hold, or on the advance key (§4.1) —
  const advance = pressed.includes("e") || pressed.includes(" ") || pressed.includes("Enter");
  if (s.subtitle && !s.prompt && !s.choicePrompt && (frame >= s.subtitle.until || advance)) {
    const deck = DECKS[g.beat];
    const id = s.subtitle.id;
    if (advance && g.page === 0 && PAGE_AT[id]) {
      g.page = 1;
      g.subtitle = { text: pageText(id, 1), id, until: frame + Math.round(hold(id) * 0.55) };
    } else if (deck && g.p1.line + 1 < deck.length) {
      g.p1 = { line: g.p1.line + 1, from: g.p1.from };
      startLine(g, deck[g.p1.line], frame);
    } else {
      g.subtitle = null;
      g.page = 0;
    }
  }

  // — the walk —
  const turning = (keys.includes("a") || keys.includes("ArrowLeft") ? 1 : 0) - (keys.includes("d") || keys.includes("ArrowRight") ? 1 : 0);
  if (!g.freeze) g.yaw += turning * TURN;
  if (input.pointer && !g.freeze) {
    const ox = (input.pointer.x - WIDTH / 2) / (WIDTH / 2);
    if (Math.abs(ox) > 0.12) g.yaw -= (ox - Math.sign(ox) * 0.12) * 0.016;
  }
  const canWalk = !g.freeze && !g.prompt && !g.choicePrompt && g.phase !== 5 && g.phase !== 13;
  const forward = keys.includes("w") || keys.includes("ArrowUp") ? 1 : 0;
  const back = keys.includes("s") || keys.includes("ArrowDown") ? 1 : 0;
  const pace = g.phase === 6 ? Math.min(WALK, 2.6) : WALK;
  const dist = ((forward - back * 0.55) * pace * (canWalk ? 1 : 0)) / FPS;
  if (dist !== 0) {
    g.z = Math.max(CORRIDOR_END + 2, Math.min(START_Z + 2, g.z + Math.cos(g.yaw) * dist));
    g.x = Math.max(-2.2, Math.min(2.2, g.x + Math.sin(g.yaw) * dist));
    g.gait += Math.abs(dist) / 1.75;
    if (Math.floor(g.gait) !== Math.floor(s.gait)) note(g, frame, "step", -9);
  }

  // the camera's own offset comes home to the road as the player walks on, at the same rate (§7.1)
  if (g.beat !== "turn" && Math.abs(g.look) > 0.0005) g.look += (g.lookTo - g.look) * 0.16;

  // — §7.3: the bells call every 18 s ± 2 s while the church is far, and the hymn fills the road as it nears —
  if (g.z > -150 && frame >= g.bellAt) {
    note(g, frame, "bell", -22 + 12 * Math.min(1, -g.z / 150), 0.52 + rnd(frame) * 0.16);
    g.bellAt = frame + Math.round((18 + (rnd(frame + 7) - 0.5) * 4) * 60);
  }
  g.hymn = Math.max(0, Math.min(1, (-g.z - 150) / 110));
  g.dark = g.phase === 6 || g.phase === 7 || g.phase === 8 ? Math.max(0, Math.min(1, (-g.z - 154) / 39)) : 0;

  // — the menus: digits, or ↑/↓ and Enter (§6.1) —
  if (g.choicePrompt) {
    let pick: number | null = null;
    for (let i = 0; i < 9; i++) if (pressed.includes(String(i + 1)) && i < g.choicePrompt.options.length) pick = i;
    if (pressed.includes("ArrowUp")) g.choicePrompt = { ...g.choicePrompt, picked: Math.max(0, (g.choicePrompt.picked ?? 0) - 1) };
    if (pressed.includes("ArrowDown")) g.choicePrompt = { ...g.choicePrompt, picked: Math.min(g.choicePrompt.options.length - 1, (g.choicePrompt.picked ?? -1) + 1) };
    if (pressed.includes("Enter") && g.choicePrompt.picked !== null) pick = g.choicePrompt.picked;
    if (pick !== null) answer(g, frame, pick);
  }

  // — §6.2: the prayer press. 144 frames; a miss is a stumble, and the offer comes back 96 frames later —
  if (g.prompt) {
    const age = g.prompt.age + 1;
    g.prompt = { ...g.prompt, age };
    if (pressed.includes("Escape")) {
      g.prompt = null;
      openMenu(g, g.p1.from === "followup" ? "idol_followup" : "idol_ask");
    } else if (age >= g.prompt.window) {
      // the window runs out: 144 frames are pressable (0…143), and this is the first one that is not
      g.prompt = null;
      g.misses += 1;
      g.trips += 1;
      g.stumble = STUMBLE_FRAMES;
      g.wait = REOFFER_FRAMES;
      note(g, frame, "stumble", -6);
    } else if (pressed.includes(g.prompt.key.toLowerCase())) {
      g.prompt = null;
      setFlag(g, "prayed_before_idol");
      note(g, frame, "prayer", -12, 1);
      playDeck(g, g.p1.from === "followup" ? "idolWhisper" : "idolPray", frame);
    }
  } else if (g.beat === "pray" && g.wait === 0 && !g.subtitle) {
    g.prompt = { key: "E", age: 0, window: PRAYER_FRAMES };
  }

  // — 1: the angel. The camera turns 0.35 rad toward her over 30 frames, the flash decays, she speaks and goes out —
  if (g.phase === 1) {
    if (!g.beat && g.z <= ANGEL_Z + 6) {
      g.freeze = true;
      g.beat = "turn";
      g.angelAt = frame;
      note(g, frame, "bell", -8, 1);
      g.saveAt = frame;
    }
    if (g.beat === "turn") {
      const want = Math.atan2(ANGEL_X - g.x, ANGEL_Z - g.z);
      let d = want - g.yaw;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      g.lookTo = Math.sign(d) * 0.35;
      // the camera turns, the body keeps the road: 0.35 rad over 30 frames, eased at both ends
      if (frame - g.angelAt < 30) g.look += (g.lookTo - g.look) * 0.16;
      else playDeck(g, "angel", frame);
    }
    if (g.beat === "angel" && !g.subtitle) {
      note(g, frame, "bell", -12, 1.3);
      g.goneAt = frame;
      g.lookTo = 0;
      release(g, 2, frame);
    }
  }

  // — 2: the Devil. Five lines, one of six answers, then the closing blessing and the vanish —
  if (g.phase === 2) {
    if (!g.beat && g.z <= DEVIL_Z + 4) {
      g.freeze = true;
      playDeck(g, "devilIntro", frame);
      note(g, frame, "creak", -10, 0.65);
      g.saveAt = frame;
    }
    if (g.beat === "devilIntro" && !g.subtitle) {
      openMenu(g, "devil_ask");
      note(g, frame, "rattle", -24, 0.8);
      note(g, frame + 2, "rattle", -24, 1.0);
      note(g, frame + 3, "rattle", -24, 1.2);
    }
    if (DEVIL_ANSWERS.includes(g.beat) && !g.subtitle) playDeck(g, "devilClose", frame);
    if (g.beat === "devilClose" && !g.subtitle) {
      g.beat = "vanish";
      g.endT = frame;
      note(g, frame, "shatter", -14, 0.55);
    }
    if (g.beat === "vanish" && frame - g.endT >= 60) release(g, 3, frame);
  }

  // — 3: Baal. Intro, the menu, six ways out of it, and the bow (§5.1–§5.4) —
  if (g.phase === 3) {
    if (!g.beat && g.z <= BAAL_Z + 8) {
      g.freeze = true;
      playDeck(g, "idolIntro", frame);
      note(g, frame, "creak", -8, 0.7);
      g.saveAt = frame;
    }
    if (g.beat === "idolIntro" && !g.subtitle) openMenu(g, "idol_ask");
    if ((g.beat === "idolWhat" || g.beat === "idolWant") && !g.subtitle) {
      g.p1 = { line: 0, from: "followup" };
      openMenu(g, "idol_followup");
    }
    if ((g.beat === "idolRefuse" || g.beat === "idolShook" || g.beat === "idolWhisper" || g.beat === "idolLeave" || g.beat === "idolLeave2" || g.beat === "idolPray") && !g.subtitle) {
      release(g, 6, frame);
    }
    if (g.beat === "bow") {
      const held = keys.includes("s") || keys.includes("ArrowDown");
      if (held) {
        g.rise = 0;
        if (g.bow < BOW_FRAMES) g.bow += 1;
        if (g.bow >= BOW_FRAMES) {
          setFlag(g, "bowed_to_idol", "baal_covenant", "took_easy_path");
          g.prayerLocked = true;
          g.armOut = true;
          g.phase = 4;
          g.beat = "cov1";
          g.covAt = frame;
          g.saveAt = frame;
        }
      } else if (g.bow > 0 && g.rise === 0) {
        g.riseFrom = g.bow;
        g.rise = 40;
      }
    }
  }

  // — 4: the covenant. cov1 over the hold, then cov2/cov3, the burn, cov4 at 70 %, cov5 to the montage —
  if (g.phase === 4) {
    if (g.beat === "cov1" && !g.subtitle) playDeck(g, "cov", frame, "followup");
    if (g.beat === "cov" && !g.subtitle) {
      g.beat = "burn";
      g.armBurn = 1 / 120;
      setFlag(g, "baal_marked_arm");
      note(g, frame, "sizzle", -18, 1);
      note(g, frame, "shatter", -10, 1.8);
    }
    if (g.beat === "burn") {
      g.armBurn = Math.min(1, g.armBurn + 1 / 120);
      if (g.armBurn >= 0.7) playDeck(g, "covEnd", frame);
    }
    if (g.beat === "covEnd" && !g.subtitle) {
      g.phase = 5;
      g.ending = "covenant";
      g.route = "covenant";
      g.fade = 1;
      g.fadeStep = 1 / 84;
      g.endT = frame;
      playDeck(g, "montage", frame);
      g.saveAt = frame;
    }
  }

  // — 5: the montage, then the card —
  if (g.phase === 5) {
    if (g.beat === "montage" && !g.subtitle) {
      g.phase = 13;
      g.beat = "card";
      g.endT = frame;
    }
  }

  // — 6: the old man, the walk, and the darkening by distance (§6.4) —
  if (g.phase === 6) {
    if (!g.beat && g.z <= COMPANION_Z) {
      g.freeze = true;
      playDeck(g, "old", frame);
      g.saveAt = frame;
    }
    if (g.beat === "old" && !g.subtitle) {
      g.beat = "walk";
      g.freeze = false;
      g.p1 = { line: 0, from: "" };
    }
    if (g.beat === "walk") {
      g.oldManZ = g.z - 4.3;
      const chatterAt = [COMPANION_Z + 1, COMPANION_Z - 8, COMPANION_Z - 17, WOMAN_Z + 11];
      const chatter = ["p1OldChat1", "p1OldChat2", "p1OldChat3", "p1OldChat4"];
      if (g.p1.line < chatterAt.length && g.z <= chatterAt[g.p1.line] && !g.subtitle) {
        startLine(g, chatter[g.p1.line], frame);
        g.p1 = { line: g.p1.line + 1, from: "" };
      }
      if (g.z <= WOMAN_Z + 8) {
        g.freeze = true;
        g.phase = 7;
        playDeck(g, "woman", frame);
        note(g, frame, "bell", -14, 0.9);
        g.saveAt = frame;
      }
    }
  }

  // — 7: the Woman of Light —
  if (g.phase === 7) {
    if (g.subtitle?.id === "p1Woman2" && !g.womanGone) {
      g.womanGone = true;
      note(g, frame, "shriek", -8, 1);
    }
    if (g.beat === "woman" && !g.subtitle) {
      g.phase = 8;
      g.beat = "";
      g.hanging = true;
      g.fade = 1;
      g.fadeStep = 1 / 36;
      g.freeze = true;
      g.endT = frame;
      note(g, frame, "creak", -14, 0.8);
      g.saveAt = frame;
    }
  }

  // — 8: the noose. Dangle, pull free, then leave the attic (§7.6) —
  if (g.phase === 8) {
    if (!g.beat && frame >= g.endT + 40) playDeck(g, "noose", frame);
    if (g.beat === "noose" && !g.subtitle) g.beat = "pull";
    if (g.beat === "pull" && pressed.includes("e")) {
      g.beat = "fall";
      g.endT = frame;
      g.hanging = false;
      note(g, frame, "whip", -6, 1);
      note(g, frame, "shatter", -14, 1.6);
    }
    if (g.beat === "fall" && !g.subtitle && frame - g.endT >= STUMBLE_FRAMES) playDeck(g, "air", frame);
    if (g.beat === "air" && !g.subtitle) g.beat = "door";
    if (g.beat === "door" && pressed.includes("e")) {
      setFlag(g, "survived_noose_vision");
      g.fade = 1;
      g.fadeStep = 1 / 72;
      g.phase = 9;
      g.beat = "";
      g.freeze = true;
      g.z = WOMAN_Z;
      g.x = 0;
      g.yaw = Math.PI;
      g.endT = frame;
      g.saveAt = frame;
    }
  }

  // — 9: the church through the trees, its insert, and the door —
  if (g.phase === 9) {
    if (g.beat === "" && frame >= g.endT + 72) {
      g.freeze = false;
      g.beat = "approach";
    }
    if (g.beat === "approach" && g.z <= CHURCH_ARRIVAL_Z) {
      g.freeze = true;
      playDeck(g, "church", frame);
      g.saveAt = frame;
    }
    if (g.subtitle?.id === "p1Church2" && g.cut < 0) g.cut = frame;
    if (g.beat === "church" && !g.subtitle) {
      g.beat = "door";
      g.freeze = false;
      g.cut = -1;
      g.yaw = Math.PI;
    }
    if (g.beat === "door" && g.z <= CHURCH_DOOR_Z) g.freeze = true;
    if (g.beat === "door" && g.z <= CHURCH_DOOR_Z && pressed.includes("e")) {
      setFlag(g, "entered_church");
      note(g, frame, "bell", -5, 0.48);
      note(g, frame + 2, "ring", -34, 1);
      g.phase = 10;
      g.beat = "nave";
      g.x = 0;
      g.z = -300;
      g.yaw = Math.PI;
      g.pitch = 0;
      g.fade = 1;
      g.fadeStep = 1 / 48;
      g.freeze = true;
      playDeck(g, "nave", frame);
      g.saveAt = frame;
    }
  }

  // — 10: the empty nave, the Icon, one of five prayers, and the leave (§7.7) —
  if (g.phase === 10) {
    if (g.beat === "nave" && !g.subtitle) {
      g.beat = "toIcon";
      g.freeze = false;
    }
    if (g.beat === "toIcon" && g.z <= CHURCH_ICON_Z) g.freeze = true;
    if (g.beat === "toIcon" && g.freeze && pressed.includes("e")) {
      g.beat = "icon";
      g.kneelAt = frame;
      setFlag(g, "prayed_before_icon");
      g.prayerPick = ["p1IconPrayer1", "p1IconPrayer2", "p1IconPrayer3", "p1IconPrayer4", "p1IconPrayer5"][Math.floor(rnd(frame) * 5) % 5];
      playDeck(g, "icon", frame);
      note(g, frame, "tone", -18, 0.8);
      g.saveAt = frame;
    }
    if (g.beat === "icon" && !g.subtitle) {
      g.beat = "prayer";
      startLine(g, g.prayerPick, frame);
    }
    if (g.beat === "prayer" && !g.subtitle) {
      // back to the door plane for the leave prompt (§7.7): a cut, which the engine gets free
      g.beat = "toLeave";
      g.freeze = true;
      g.z = -300;
      g.x = 0;
      g.yaw = Math.PI;
      g.pitch = 0;
      g.kneelAt = -1;
      g.fade = 1;
      g.fadeStep = 1 / 48;
    }
    if (g.beat === "toLeave" && pressed.includes("e")) {
      g.beat = "leave";
      playDeck(g, "leave", frame);
    }
    if (g.beat === "leave" && !g.subtitle) {
      g.phase = 11;
      g.beat = "abbot";
      g.freeze = true;
      g.kneelAt = -1;
      g.x = 1.1;
      g.z = -305;
      g.yaw = Math.PI + 0.36;
      playDeck(g, "abbot", frame);
      g.saveAt = frame;
    }
  }

  // — 11: the abbot, and the cut to black —
  if (g.phase === 11) {
    if (g.beat === "abbot" && !g.subtitle) {
      setFlag(g, "abbot_helped");
      g.phase = 12;
      g.beat = "dark";
      g.endT = frame;
      g.fade = 1;
      g.fadeStep = 1 / 72;
      note(g, frame + 72, "bell", -18, 1.5);
      g.saveAt = frame;
    }
  }

  // — 12: the telephone, and the card —
  if (g.phase === 12) {
    if (g.beat === "dark" && frame >= g.endT + 72) {
      g.beat = "phone";
      g.endT = frame;
      g.fade = 0.6;
      g.fadeStep = 1 / 36;
      playDeck(g, "phone", frame);
      note(g, frame, "click", -14, 1);
      note(g, frame + 6, "dial", -22, 1);
    }
    if (g.beat === "phone" && !g.subtitle) {
      setFlag(g, "called_for_help");
      g.ending = "church";
      g.route = "church";
      g.phase = 13;
      g.beat = "card";
      g.endT = frame;
    }
  }

  // — 13: the card. Its last press starts a fresh Path 1 (§2.4) —
  if (g.phase === 13 && pressed.includes("Enter") && frame - g.endT >= 240) {
    const again = fresh();
    again.prevKeys = keys;
    return again;
  }

  return g;
}

/** A menu row chosen: the scene's answer, its flags, and where it goes (§5.1–§5.3). */
function answer(g: Game, frame: number, i: number) {
  const menu = g.choicePrompt!.id;
  g.choicePrompt = null;
  g.freeze = true;
  if (menu === "devil_ask") {
    playDeck(g, DEVIL_ANSWERS[i] ?? "devilHead", frame);
  } else if (menu === "idol_ask") {
    if (i === 0) playDeck(g, "idolWhat", frame, "ask");
    else if (i === 1) playDeck(g, "idolWant", frame, "ask");
    else if (i === 2) {
      setFlag(g, "shook_head_at_baal", "refused_idol");
      playDeck(g, "idolRefuse", frame);
      note(g, frame, "rumble", -18, 1.4);
    } else if (i === 3) {
      g.beat = "pray";
      g.p1 = { line: 0, from: "ask" };
      g.subtitle = null;
      g.wait = 0;
    } else if (i === 4) {
      setFlag(g, "refused_idol");
      playDeck(g, "idolLeave", frame);
    } else {
      g.beat = "bow";
      g.p1 = { line: 0, from: "ask" };
      g.bow = 0;
      startLine(g, "p1Cov1", frame);
      g.saveAt = frame;
    }
  } else if (menu === "idol_followup") {
    if (i === 0) {
      setFlag(g, "shook_head_at_baal", "refused_idol");
      playDeck(g, "idolShook", frame);
    } else if (i === 1) {
      g.beat = "pray";
      g.p1 = { line: 0, from: "followup" };
      g.subtitle = null;
      g.wait = 0;
    } else if (i === 2) {
      setFlag(g, "refused_idol");
      playDeck(g, "idolLeave2", frame);
      note(g, frame, "rumble", -18, 1.4);
    } else {
      g.beat = "bow";
      g.p1 = { line: 0, from: "followup" };
      g.bow = 0;
      startLine(g, "p1Cov1", frame);
      g.saveAt = frame;
    }
  }
}
// ===== end of the pure fold =====

const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);
const HAZE = "#010306";
const SERIF = "Enara Serif";
const SANS = "Enara Sans";

/** The save, read on the first draw — never at import: the entry turns saving on after this module has loaded
 *  (components/game-save.ts enableSave), so a read taken at load would find nothing and freeze a fresh chapter. */
function savedBlock(): P1Block | null {
  const block = readPath1();
  if (!block || block.scene !== "p1") return null;
  return {
    scene: "p1",
    phase: Number(block.phase ?? 2),
    line: block.line ?? null,
    beat: typeof block.beat === "string" ? block.beat : "",
    z: Number(block.z ?? 0),
    x: Number(block.x ?? 0),
    yaw: Number(block.yaw ?? Math.PI),
    flags: { ...(block.flags ?? {}) },
    prayerLocked: Boolean(block.prayerLocked),
    ending: block.ending ?? null,
    route: block.route ?? null,
  };
}

let start: Game | null = null;
/** §1.1: booted alone, Path 1 seeds exactly what the forest would have handed it. */
export const initialState = (): Game => (start ??= resume(savedBlock()));

let bootText: string | null = null;
/** The line under the HUD: the shared store's when this run is not the entry (saving off, so nothing was read), and
 *  Path 1's own block when it is — the same sentence every chapter prints. */
export const boot = (): string => {
  if (bootText !== null) return bootText;
  if (!savingEnabled()) return (bootText = sharedBootLine());
  const block = savedBlock();
  return (bootText = block
    ? `boot: save p1 phase${block.phase} flags${Object.keys(block.flags).length}${block.route ? ` route${block.route}` : ""}`
    : "boot: no save — a fresh Path 1");
};

/** The corridor's trees: the same cone language as the forest, placed once. */
function trees(): { trunks: Instance[]; crowns: Instance[] } {
  const trunks: Instance[] = [];
  const crowns: Instance[] = [];
  let seed = 12345;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 100; i++) {
    const z = 4 - next() * 302;
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (3.2 + next() * 16);
    const h = 7 + next() * 9;
    trunks.push({ position: [x, h * 0.22, z], scale: [0.8 + next() * 0.5, h * 0.22, 0.8 + next() * 0.5] });
    for (let t = 0; t < 4; t++) {
      const r = h * (0.19 - t * 0.035) * (0.9 + next() * 0.3);
      crowns.push({ position: [x, h * (0.54 + t * 0.13), z], rotation: [0, next() * 6.28, 0], scale: [r, h * 0.16, r] });
    }
  }
  return { trunks, crowns };
}

const TREES = trees();
// Instances forwards allowOverlap at runtime, although its public prop type omits it.
const CROWN_INSTANCES = { at: TREES.crowns, shadow: false, allowOverlap: true } as unknown as InstancesProps;

/** §7.2's vanish: 90 dark spheres pushed out of his chest over 60 frames. */
const PUFF: { dir: [number, number, number]; r: number; spin: number }[] = (() => {
  const out: { dir: [number, number, number]; r: number; spin: number }[] = [];
  for (let i = 0; i < 90; i++) {
    const a = rnd(i * 3.7) * 6.28;
    const up = (rnd(i * 5.1) - 0.35) * 1.6;
    const spread = 0.45 + rnd(i * 7.3) * 0.8;
    out.push({ dir: [Math.cos(a) * spread, up, Math.sin(a) * spread], r: 0.02 + rnd(i * 2.3) * 0.03, spin: rnd(i * 9.1) });
  }
  return out;
})();

/** §7.5's sigil: a hexagram in the camera's own plane, drawn one segment at a time as `armBurn` runs. */
const SIGIL: { x: number; y: number; a: number; len: number }[] = (() => {
  const R = 0.055;
  const segs: { x: number; y: number; a: number; len: number }[] = [];
  for (const phase of [0, Math.PI]) {
    const pts: [number, number][] = [0, 1, 2].map((k) => [Math.cos(phase + (k * 2 * Math.PI) / 3 + Math.PI / 2) * R, Math.sin(phase + (k * 2 * Math.PI) / 3 + Math.PI / 2) * R]);
    for (let k = 0; k < 3; k++) {
      const [ax, ay] = pts[k];
      const [bx, by] = pts[(k + 1) % 3];
      segs.push({ x: (ax + bx) / 2, y: (ay + by) / 2, a: Math.atan2(by - ay, bx - ax), len: Math.hypot(bx - ax, by - ay) / 2 });
    }
  }
  return segs;
})();

function unit(v: [number, number, number]): [number, number, number] {
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
}
function cross(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** The cue table: which file each kind is, how long it shows, and what it sits at (§7). */
const CUE: Record<string, { file: string; span: number }> = {
  step: { file: "audio/step.wav", span: 26 },
  prayer: { file: "audio/prayer.wav", span: 45 },
  stumble: { file: "audio/stumble.wav", span: 45 },
  bell: { file: "audio/bell.ogg", span: 240 },
  creak: { file: "audio/creak.wav", span: 45 },
  rattle: { file: "audio/creak.wav", span: 45 },
  shatter: { file: "audio/shatter.wav", span: 60 },
  whip: { file: "audio/whip.wav", span: 45 },
  shriek: { file: "audio/shriek.wav", span: 60 },
  rumble: { file: "audio/rumble.ogg", span: 120 },
  sizzle: { file: "audio/sizzle.wav", span: 120 },
  ring: { file: "audio/ring.wav", span: 150 },
  tone: { file: "audio/light.wav", span: 60 },
  click: { file: "audio/click.wav", span: 30 },
  dial: { file: "audio/dial.wav", span: 60 },
};

let written = -1;

export function Path1Route() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const debug = Boolean((defaultProps as { debug?: boolean }).debug);
  const reduceMotion = Boolean((defaultProps as { reduceMotion?: boolean }).reduceMotion);
  const s = useGameState(initialState(), step);

  // §1.2: Path 1 writes its checkpoint on entry to every scene, and at the bow; the cards clear it (§2.4)
  if (s.saveAt >= 0 && s.saveAt !== written) {
    written = s.saveAt;
    writePath1(blockOf(s), { choice: "idol", prayer: s.prayer, healed: s.healed });
  }
  if ((s.phase === 13 || s.phase === 5) && s.beat === "card" && written !== -1) {
    written = -1;
    clearPath1();
  }

  const text = s.subtitle ? pageText(s.subtitle.id, s.page) : "";
  const chipName = s.subtitle ? chip(s.subtitle.id) : "";
  const montage = s.phase === 5;
  const card = s.phase === 13;
  const attic = s.phase === 8 && s.hanging;
  const inside = s.phase === 10 || s.phase === 11;
  const phone = s.phase === 12;
  const churchYard = s.phase >= 9 && s.phase <= 12;

  // §7.1's flash is gone (light pass): the light arrives over 1.5 s and stays — a glow round her, never a white frame
  const glowAt = ramp(frame, s.angelAt, 90) * (reduceMotion ? 0.5 : 1);
  // her light rises over 1.5 s and is gone over the spec's 45 frames: no frame of it is a cut (light pass)
  const lit = s.angelAt < 0 ? 0 : s.goneAt < 0 ? Math.min(1, (frame - s.angelAt) / 90) : Math.max(0, 1 - (frame - s.goneAt) / 45);
  const lightBreath = 0.96 + 0.04 * Math.sin(frame / 34);
  const promptBreath = 0.88 + 0.12 * (0.5 + 0.5 * Math.sin(frame / 38));
  const promptLeft = s.prompt ? 1 - s.prompt.age / s.prompt.window : 0;

  const walking = !s.freeze && !s.choicePrompt && !s.prompt && !montage && !card;
  const stepBeat = Math.sin((s.gait % 1) * Math.PI * 2);
  const stumbleDrop = s.stumble > 0 ? ((s.stumble / STUMBLE_FRAMES) ** 1.4) * 0.26 : 0;
  const bowT = Math.min(1, s.bow / BOW_FRAMES);
  const bowEase = 1 - (1 - bowT) * (1 - bowT);
  const baseEye = 1.62 - 0.57 * bowEase + stumbleDrop;
  const eye = (s.bow > 0 ? 1.62 - 0.57 * bowEase : 1.62) - stumbleDrop + (walking ? 0.045 * stepBeat : 0.012 * Math.sin(frame / 52));
  const sway = reduceMotion ? 0.5 : 1;
  const hangX = 0.05 * sway * Math.sin(frame / 102);
  const hangY = 0.015 * sway * Math.sin(frame / 68 + 1);
  const px = attic ? hangX : s.x;
  const py = attic ? 1.86 + hangY : eye;
  const pz = attic ? 4.8 : s.z;
  const yaw = s.yaw + s.look + (s.bow > 0 ? 0.12 * bowEase : 0);

  // the look: the road, the noose, the statue's insert, the kneel, the abbot, the telephone (§7.4, §7.6, §7.7)
  const fwd: [number, number, number] = [Math.sin(yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(yaw) * Math.cos(s.pitch)];
  const insert = s.cut >= 0 && frame - s.cut < 96;
  let target: [number, number, number] = [px + fwd[0] * 6, py + fwd[1] * 6, pz + fwd[2] * 6];
  if (attic) target = [0.02 * sway * Math.sin(frame / 34), 1.9 + 0.02 * Math.sin(frame / 34), -0.35];
  else if (insert) target = [BAAL_X, 2.6, BAAL_Z + 0.2];
  else if (s.phase === 10 && s.kneelAt >= 0) target = [0, 2.65, -318.4];
  else if (s.phase === 11) target = [2.2, 1.48, -314.0];
  else if (s.phase === 12) target = [3.35, 1.66, -308.5];
  const camPos: [number, number, number] = insert ? [BAAL_X + 0.4, 1.9, BAAL_Z + 2.0] : [px, py, pz];

  // the forearm and its star live in the camera's own plane (§7.5)
  const back = unit([camPos[0] - target[0], camPos[1] - target[1], camPos[2] - target[2]]);
  const right = unit(cross([0, 1, 0], back));
  const upc = cross(back, right);
  // §7.5 gives 0.16 right / 0.34 down / 0.42 ahead; at a 1.08 rad fov a point 0.34 m below the eye is outside the
  // frame at 0.42 m — measured, not guessed — so the arm sits where that same forearm actually reads: closer in and
  // a little higher, its hand at the lower right of the frame.
  const armBase: [number, number, number] = [
    camPos[0] + right[0] * 0.15 - upc[0] * 0.2 - back[0] * 0.58,
    camPos[1] + right[1] * 0.15 - upc[1] * 0.2 - back[1] * 0.58,
    camPos[2] + right[2] * 0.15 - upc[2] * 0.2 - back[2] * 0.58,
  ];
  const camQuat = Transform.fromXyz(camPos[0], camPos[1], camPos[2]).lookingAt(target).rotation;
  // the forearm's own axes, so the star lies on its surface instead of facing the camera like a sticker (§7.5)
  const armLocal = Quat.fromEuler("XYZ", 0.45, 0, Math.PI / 2 - 0.35);
  const armAxis = unit(Quat.mulVec3(camQuat, Quat.mulVec3(armLocal, [0, 1, 0])) as [number, number, number]);
  const armAcross = unit(cross(armAxis, back));
  const armOut = unit(cross(armAcross, armAxis));

  return (
    <AbsoluteFill style={{ background: "#05080d", overflow: "hidden" }}>
      <style>{`
        @font-face { font-family: "Enara Serif"; src: url(${staticFile("fonts/eb-garamond-400-normal.woff2")}) format("woff2"); font-weight: 400; }
        @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-400-normal.woff2")}) format("woff2"); font-weight: 400; }
        @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-700-normal.woff2")}) format("woff2"); font-weight: 700; }
      `}</style>

      {/* §7.3's beds: the wind always, the hymn by distance, the heartbeat in the room, the hum under the montage */}
      <Audio src={staticFile("audio/wind.wav")} endAt={1200} loop volume={walking ? 0.05 : 0.028} gainDb={-6} muted={attic || montage || card || inside || phone} />
      <Audio src={staticFile("audio/hymn.ogg")} loop gainDb={-30 + 26 * s.hymn} muted={s.hymn <= 0.001 || s.phase >= 10} fadeOut={1.2} />
      {attic && <Audio src={staticFile("audio/heartbeat.ogg")} loop gainDb={-10} />}
      {montage && <Audio src={staticFile("audio/hum.wav")} loop gainDb={-30} />}

      {/* the cues, each on the frame the fold recorded (§7) */}
      {s.sounds.map((e) => {
        const cue = CUE[e.kind];
        if (!cue || frame < e.f || frame - e.f >= cue.span) return null;
        return (
          <Sequence key={`${e.kind}-${e.f}-${e.rate ?? 1}`} from={e.f} durationInFrames={cue.span}>
            <Audio src={staticFile(cue.file)} gainDb={e.db ?? -12} playbackRate={e.rate ?? 1} />
          </Sequence>
        );
      })}

      {!montage && !card && <Camera3d transform={Transform.fromXyz(camPos[0], camPos[1], camPos[2]).lookingAt(target)} projection={{ Perspective: { fov: 1.08 } }} />}

      {!montage && !card && (
        <>
          <AmbientLight brightness={churchYard ? 420 * 1.55 : 260 * (1 - s.dark * 0.2) * FILL * 1.22} color={churchYard ? "#ab9272" : "#7d8ba6"} />
          <DirectionalLight
            transform={Transform.fromXyz(-14, 27, -26).lookingAt([3, 0, 8])}
            illuminance={churchYard ? 6800 * 1.2 : 8200 * (1 - s.dark * 0.2) * KEY}
            color={churchYard ? "#d5b47f" : "#8ea4d4"}
          />
          <Fog color={churchYard ? "#211c17" : HAZE} near={5} far={churchYard ? 65 : s.phase === 9 ? 72 : 26 - s.dark * 9} />
          <Bloom intensity={0.42} threshold={0.78} />
          <Grade {...litGrade({ temperature: 0.02, saturation: s.armOut ? 0.15 : 1.0, vignette: s.armOut ? 0.4 : 0.22, aberration: 0.0018, exposure: churchYard ? 1.75 : 2.1, shadows: { lift: churchYard ? 0.003 : 0.0032 }, highlights: { gain: 1.06 } })} />
        </>
      )}
      {montage && (
        <>
          <Bloom intensity={0.2} threshold={0.9} />
          <Grade {...gradeLook("cinematic")} temperature={0.02} saturation={1.0} vignette={0.22} aberration={0.0018} />
        </>
      )}

      {!attic && s.phase < 10 && !montage && !card && (
        <>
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

          {/* §7.2: the Devil stands 4 m ahead in the beam, and goes out in a puff of his own dust */}
          {s.phase === 2 && s.beat !== "vanish" && <Devil x={-0.8} z={DEVIL_Z} frame={frame} />}
          {s.phase === 2 && s.beat === "vanish" && frame - s.endT < 60 && (
            <Instances
              at={PUFF.map((p) => {
                const k = 1 + (frame - s.endT) / 22;
                return { position: [p.dir[0] * k - 0.8, 1.05 + p.dir[1] * k, p.dir[2] * k + DEVIL_Z] as [number, number, number], scale: [p.r, p.r, p.r] as [number, number, number] };
              })}
              shadow={false}
            >
              <Sphere radius={1} />
              <StandardMaterial base_color="#1f1714" perceptual_roughness={1} reflectance={0} />
            </Instances>
          )}
          {s.phase >= 3 && s.phase <= 4 && <Baal x={BAAL_X} z={BAAL_Z} frame={frame} lookYaw={Math.max(-0.72, Math.min(0.72, (s.x - BAAL_X) * 0.14))} />}
          {s.phase === 6 && <Companion x={Math.max(-0.2, Math.min(1.25, s.x - 0.45))} z={s.beat === "walk" ? s.oldManZ : COMPANION_Z} frame={frame} />}
          {s.phase === 7 && !s.womanGone && <Companion x={Math.max(-0.2, Math.min(1.25, s.x - 0.45))} z={s.z - 4.3} frame={frame} />}
          {s.phase === 7 && <WomanOfLight x={0} z={WOMAN_Z} frame={frame} />}
          {s.phase === 9 && <ChurchExterior frame={frame} />}

          {/* §7.1: the angel's light — the accepted look, with the spec's 45-frame going out */}
          {lit > 0.01 && (
            <>
              <Mesh3d transform={Transform.fromXyz(ANGEL_X, 1.55, ANGEL_Z).withScale([0.075, 1.25, 0.075])} name="angel-stratum-0">
                <Sphere radius={1} />
                <StandardMaterial base_color="#ffffff" emissive={LinearRgba.from(Srgba.hex("#ffffff")).mul(5 * lit)} perceptual_roughness={1} reflectance={0} />
              </Mesh3d>
              <Mesh3d transform={Transform.fromXyz(ANGEL_X, 1.55, ANGEL_Z).withScale([0.14, 1.36, 0.14])} name="angel-stratum-1">
                <Sphere radius={1} />
                <StandardMaterial base_color="#eaf3ff" emissive={LinearRgba.from(Srgba.hex("#eaf3ff")).mul(2.5 * lit)} perceptual_roughness={1} reflectance={0} />
              </Mesh3d>
              <Mesh3d transform={Transform.fromXyz(ANGEL_X, 1.55, ANGEL_Z).withScale([0.21, 1.48, 0.21])} name="angel-stratum-2">
                <Sphere radius={1} />
                <StandardMaterial base_color="#dbe9ff" emissive={LinearRgba.from(Srgba.hex("#dbe9ff")).mul(0.9 * lit)} perceptual_roughness={1} reflectance={0} />
              </Mesh3d>
              <Mesh3d transform={Transform.fromXyz(ANGEL_X, 1.55, ANGEL_Z).withScale([0.3, 1.55, 0.3])} name="angel-stratum-3">
                <Sphere radius={1} />
                <StandardMaterial base_color="#cfe2ff" emissive={LinearRgba.from(Srgba.hex("#cfe2ff")).mul(0.25 * lit)} perceptual_roughness={1} reflectance={0} />
              </Mesh3d>
              <PointLight transform={Transform.fromXyz(ANGEL_X, 2.0, ANGEL_Z)} intensity={520000 * lit * lightBreath} color="#dbe8ff" range={34} />
            </>
          )}

          <SpotLight
            transform={Transform.fromXyz(camPos[0] + 0.26 * Math.cos(yaw), camPos[1] - 0.2, camPos[2] - 0.26 * Math.sin(yaw)).lookingAt([camPos[0] + fwd[0] * 6, camPos[1] - 0.4 + fwd[1] * 6, camPos[2] + fwd[2] * 6])}
            intensity={s.phase === 9 ? 3600000 : 7500000}
            color="#f6e8c9"
            range={s.phase === 9 ? 18 : 26}
            outer_angle={0.38}
            inner_angle={0.12}
            radius={0.04}
          />
        </>
      )}

      {inside && <ChurchInterior frame={frame} abbot={s.phase === 11} />}
      {phone && <AidRoom frame={frame} />}
      {attic && <AtticVision />}

      {/* §7.5: the forearm, and the star burning onto it */}
      {s.armOut && !montage && !card && (
        <>
          <Mesh3d transform={Transform.fromXyz(armBase[0], armBase[1], armBase[2]).withRotation(Quat.mul(camQuat, Quat.fromEuler("XYZ", 0.45, 0, Math.PI / 2 - 0.35)))} name="arm-forearm" allowOverlap>
            <Cylinder radius={0.044} half_height={0.21} />
            <StandardMaterial base_color="#b08a72" perceptual_roughness={0.6} reflectance={0.1} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(armBase[0] + back[0] * -0.02, armBase[1] + back[1] * -0.02, armBase[2] + back[2] * -0.02).withRotation(Quat.mul(camQuat, Quat.fromEuler("XYZ", 0.45, 0, Math.PI / 2 - 0.35)))} name="arm-hand" allowOverlap>
            <Cuboid half_size={[0.045, 0.02, 0.06]} />
            <StandardMaterial base_color="#a98266" perceptual_roughness={0.6} reflectance={0.1} />
          </Mesh3d>
          <PointLight transform={Transform.fromXyz(armBase[0] + armOut[0] * 0.22, armBase[1] + armOut[1] * 0.22, armBase[2] + armOut[2] * 0.22)} intensity={1500} color="#ffd9b8" range={1.1} />
          {SIGIL.map((seg, i) => {
            const shown = s.armBurn * SIGIL.length - i;
            if (shown <= 0) return null;
            const cx = armBase[0] + armAxis[0] * seg.x + armAcross[0] * seg.y + armOut[0] * 0.052;
            const cy = armBase[1] + armAxis[1] * seg.x + armAcross[1] * seg.y + armOut[1] * 0.052;
            const cz = armBase[2] + armAxis[2] * seg.x + armAcross[2] * seg.y + armOut[2] * 0.052;
            const dir: [number, number, number] = [
              armAxis[0] * Math.cos(seg.a) + armAcross[0] * Math.sin(seg.a),
              armAxis[1] * Math.cos(seg.a) + armAcross[1] * Math.sin(seg.a),
              armAxis[2] * Math.cos(seg.a) + armAcross[2] * Math.sin(seg.a),
            ];
            const flare = 1 + 1.4 * (1 - shown);
            const colour = s.armBurn >= 1 ? "#c7331f" : "#ff5a2a";
            return (
              <Mesh3d key={`sigil-${i}`} transform={Transform.fromXyz(cx, cy, cz).lookingAt([cx + dir[0], cy + dir[1], cz + dir[2]], armOut)} name={`sigil-${i}`}>
                <Cuboid half_size={[0.0022, 0.0022, Math.min(seg.len, shown * seg.len)]} />
                <StandardMaterial base_color={colour} emissive={LinearRgba.from(Srgba.hex(colour)).mul(1.3 * flare)} perceptual_roughness={1} reflectance={0} />
              </Mesh3d>
            );
          })}
        </>
      )}

      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.4) 78%, rgba(0,0,0,0.68) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: s.fade }} />

      {/* §7.1's light, without the flash (light pass): a sustained glow where she stands, arriving over 1.5 s */}
      {glowAt > 0.002 && lit > 0.002 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse 46% 64% at 50% 46%, rgba(255,246,226,${(0.16 * glowAt * lit).toFixed(3)}) 0%, rgba(214,230,255,${(0.06 * glowAt * lit).toFixed(3)}) 52%, rgba(0,0,0,0) 78%)`,
          }}
        />
      )}

      {/* the line, with its chip above it (§4.1) */}
      {s.subtitle && !montage && !card && (
        // during the covenant the camera holds on the forearm (§7.5), so the line sits above the mark it describes
        <div style={{ position: "absolute", left: 0, right: 0, bottom: s.armOut ? 210 : s.prompt ? 130 : 92, display: "flex", flexDirection: "column", alignItems: "center", padding: "0 120px" }}>
          {chipName && <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.42)", marginBottom: 10 }}>{chipName.toUpperCase()}</div>}
          <div style={{ fontFamily: SERIF, fontSize: 33, lineHeight: 1.38, letterSpacing: 0.4, color: "#e7dfcd", textAlign: "center", maxWidth: 860, textShadow: "0 2px 24px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)" }}>{text}</div>
        </div>
      )}

      {/* §6.2: the prayer press — the forest's own box, and the phrase under it. Nothing else moves. */}
      {s.prompt && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 214, display: "flex", justifyContent: "center", alignItems: "center", gap: 34 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 9 }}>
            <div style={{ width: 74, height: 74, borderRadius: 15, border: `1.5px solid rgba(236,228,212,${0.28 + 0.32 * promptLeft})`, background: "rgba(6,9,14,0.55)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 600, fontSize: 38, color: `rgba(240,233,219,${0.45 + 0.55 * promptLeft})`, boxShadow: `0 0 ${26 * promptLeft}px rgba(200,215,240,${0.1 * promptLeft})` }}>
              {s.prompt.key}
            </div>
            <div style={{ width: 74, height: 2, background: "rgba(236,228,212,0.14)", borderRadius: 2 }}>
              <div style={{ width: `${Math.max(0, promptLeft) * 100}%`, height: 2, background: "rgba(236,228,212,0.55)", borderRadius: 2 }} />
            </div>
          </div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 27, letterSpacing: 0.3, color: "rgba(231,223,203,0.62)", maxWidth: 430 }}>Lord Jesus Christ, Son of God, have mercy on me, a sinner.</div>
        </div>
      )}

      {/* §5.1–§5.3: the menus — the prompt line, then the rows; the picked row is the bright one */}
      {s.choicePrompt && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ fontFamily: SERIF, fontSize: 29, color: "rgba(231,223,203,0.8)", textShadow: "0 2px 22px rgba(0,0,0,0.95)" }}>{MENUS[s.choicePrompt.id].prompt}</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
            {MENUS[s.choicePrompt.id].rows.map(([id, label], i) => (
              <div key={id} style={{ display: "flex", gap: 14, fontFamily: SANS, fontSize: 26, letterSpacing: 0.4, color: (s.choicePrompt!.picked ?? -1) === i ? "#e7dfcd" : "rgba(231,223,203,0.55)" }}>
                <span style={{ width: 18, textAlign: "right", color: "rgba(231,223,203,0.4)" }}>{i + 1}</span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* §4.14's interact verbs, and the one new chip (§5.4) */}
      {((s.phase === 3 && s.beat === "bow") || (s.phase === 8 && (s.beat === "pull" || s.beat === "door")) || (s.phase === 9 && s.beat === "door" && s.z <= CHURCH_DOOR_Z) || (s.phase === 10 && s.beat === "toIcon" && s.freeze) || (s.phase === 10 && s.beat === "toLeave")) && (
        <div style={{ position: "absolute", right: 52, top: 92, opacity: promptBreath, display: "flex", alignItems: "center", gap: 12, fontFamily: SANS, fontSize: 30, letterSpacing: 0.6, color: "rgba(233,225,207,0.86)" }}>
          <span style={{ border: "1.2px solid rgba(236,228,212,0.4)", borderRadius: 8, padding: "2px 9px", fontWeight: 600 }}>E</span>
          <span>
            {s.phase === 3 ? LINES.p1UiBow.text
              : s.phase === 8 ? (s.beat === "pull" ? LINES.p1UiPull.text : LINES.p1UiAttic.text)
                : s.phase === 9 ? LINES.p1UiDoors.text
                  : s.beat === "toIcon" ? LINES.p1UiIcon.text
                    : LINES.p1UiLeave.text}
          </span>
        </div>
      )}

      {/* §7.8: the montage — a red pulse, a turning star, three lines of red type, and the sixteen lines */}
      {montage && (
        <div style={{ position: "absolute", inset: 0, background: "#050102" }}>
          <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 30%, rgba(140,16,10,${0.22 + 0.06 * Math.sin((frame / 132) * Math.PI)}) 100%)` }} />
          <svg style={{ position: "absolute", left: "50%", top: "41.5%", transform: `translate(-50%, -50%) rotate(${(frame / 2400) * 360}deg)`, opacity: 0.9 }} width="300" height="300" viewBox="-150 -150 300 300">
            <polygon points={[0, 1, 2].map((k) => `${Math.cos((k * 2 * Math.PI) / 3 + Math.PI / 2) * 60},${Math.sin((k * 2 * Math.PI) / 3 + Math.PI / 2) * 60}`).join(" ")} fill="none" stroke="#bf1a14" strokeWidth={1.5} />
            <polygon points={[0, 1, 2].map((k) => `${Math.cos((k * 2 * Math.PI) / 3 - Math.PI / 2) * 60},${Math.sin((k * 2 * Math.PI) / 3 - Math.PI / 2) * 60}`).join(" ")} fill="none" stroke="#bf1a14" strokeWidth={1.5} />
          </svg>
          <div style={{ position: "absolute", left: 0, right: 0, top: "56%", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, fontFamily: SANS, fontSize: 13, letterSpacing: 2.6, color: "#c7331f", opacity: s.subtitle ? 0.9 : 0.45 }}>
            {LINES.p1EndSigilLabel.text.split(" / ").map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          {s.subtitle && (
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", justifyContent: "center", padding: "0 130px" }}>
              <div style={{ fontFamily: SERIF, fontSize: 33, lineHeight: 1.38, color: "#e7dfcd", textAlign: "center", maxWidth: 900 }}>{text}</div>
            </div>
          )}
        </div>
      )}

      {/* §4.14: the card, with the spec's own titles */}
      {card && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(180deg, rgba(18,22,22,0.18), rgba(11,14,13,0.84))", color: "#efe1c2" }}>
          <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.42)" }}>ENARA · PATH ONE</div>
          <div style={{ fontFamily: SERIF, fontSize: 46, letterSpacing: 5, marginTop: 22 }}>{s.ending === "covenant" ? LINES.p1CardCovTitle.text : LINES.p1CardChurchTitle.text}</div>
          <div style={{ fontFamily: SERIF, fontSize: 22, letterSpacing: 0.6, color: "rgba(231,223,203,0.62)", marginTop: 18, maxWidth: 700, textAlign: "center" }}>{s.ending === "covenant" ? LINES.p1CardCovSub.text : LINES.p1CardChurchSub.text}</div>
          {frame - s.endT >= 180 && <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.32)", marginTop: 54 }}>ENTER — WALK AGAIN</div>}
        </div>
      )}

      {debug && (
        <div style={{ position: "absolute", left: 16, bottom: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.75)" }}>
          {`path1 phase${s.phase} ${s.beat} line${s.p1.line} z${s.z.toFixed(1)} route${s.route ?? "-"} flags${Object.keys(s.flags).join("|") || "-"} burn${s.armBurn.toFixed(2)} bow${s.bow} misses${s.misses} eye${baseEye.toFixed(2)}`}
          <br />
          {boot()}
        </div>
      )}
    </AbsoluteFill>
  );
}
