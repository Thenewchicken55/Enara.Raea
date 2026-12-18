// Enara — Path 2's words, and nothing else. Every line here is handoffs/paths23-content.md section 1.2, character for
// character from the Godot scene (path2_babel.gd), under its own key. The keys are the voice ids: a take drops in later
// as assets/audio/voice/<id>.wav, and the king's five as <id>.<lang>.wav with the language from KING below.
//
// Provenance, as the handoff marks it: every string in LINES is [G] verbatim except the card's title and the prompts'
// keys, which are mechanical [S]. No word of Path 2 was written here. The five language tags are [S] and live in KING,
// never in a line: the king says one clean sentence per tongue, so the same string can be voiced.

export type Speaker = "" | "Beggar" | "Thief" | "You" | "King of Babel";

export interface Line {
  /** the speaker row above the body; "" is narration (60% of this path, and a label there would be a lie) */
  who: Speaker;
  /** the line itself, verbatim */
  text: string;
  /** does the beat presume the player *hears* it (a voice asset that does not exist yet)? */
  vo: boolean;
}

export const LINES = {
  // --- 1a arrival ---------------------------------------------------------------------------------------------
  p2TownEntry: { who: "", text: "A town. Real walls, real smoke, real people.", vo: false },

  // --- 1b the beggar ------------------------------------------------------------------------------------------
  p2BeggarOpen: { who: "Beggar", text: "Alms? Bread? Anything... God stopped looking at this valley years ago.", vo: true },
  p2BeggarAsk: { who: "", text: "The beggar's hand stays open.", vo: false },
  p2BeggarOpt1: { who: "", text: "Give him what little you have.", vo: false },
  p2BeggarOpt2: { who: "", text: "Ask why the tower matters so much.", vo: false },
  p2BeggarOpt3: { who: "", text: "Say nothing and walk on.", vo: false },
  p2BeggarGive1: { who: "", text: "You empty your pockets into his hand — not much, but everything.", vo: false },
  p2BeggarGive2: { who: "Beggar", text: "...Thank you. You're the first face that's looked at mine all season.", vo: true },
  p2BeggarAsk1: { who: "You", text: "Why does everyone care so much about that tower?", vo: true },
  p2BeggarAsk2: {
    who: "Beggar",
    text: "The king promised it would reach past the sky. Reach God, or replace Him — nobody's sure which anymore. Nobody down here got asked.",
    vo: true,
  },
  p2BeggarIgnore: { who: "", text: "You walk past. His hand stays raised a moment longer than it should.", vo: false },
  p2TownAverted: { who: "", text: "Nobody looks up here. Nobody looks at each other. Every eye is on the mountain.", vo: false },

  // --- 1c the theft -------------------------------------------------------------------------------------------
  p2FlintTaken: { who: "", text: "Something brushes your pocket. Your flint is gone.", vo: false },

  // --- 1d the tower -------------------------------------------------------------------------------------------
  p2TowerSight1: { who: "", text: "The tower eats the sky.", vo: false },
  p2TowerSight2: { who: "", text: "And still they haul stones up its spine, hour after hour.", vo: false },

  // --- 1e the ramp foot ---------------------------------------------------------------------------------------
  p2ThiefOpen1: { who: "", text: "A familiar shape, pressed against the stone, cornered by the ramp's edge.", vo: false },
  p2ThiefOpen2: { who: "Thief", text: "...You. I still have it. I was going to sell it, but— nobody's buying anything anymore.", vo: true },
  p2ThiefAsk: { who: "", text: "He holds your flint out, half-offering, half-flinching.", vo: false },
  p2ThiefOpt1: { who: "", text: "Demand your flint back.", vo: false },
  p2ThiefOpt2: { who: "", text: "Forgive him. Let him keep it.", vo: false },
  p2ThiefOpt3: { who: "", text: "Ignore him and walk past.", vo: false },
  p2ThiefDemand1: { who: "You", text: "Give it back. It's mine.", vo: true },
  p2ThiefDemand2: { who: "", text: "He drops it into your hand without meeting your eyes.", vo: false },
  p2ThiefForgive1: { who: "You", text: "Keep it. You need the light more than I do.", vo: true },
  p2ThiefForgive2: { who: "Thief", text: "...Why?", vo: true },
  p2ThiefForgive3: { who: "", text: "You don't have an answer. You walk on anyway.", vo: false },
  p2ThiefIgnore: { who: "", text: "You walk past without a word. He watches you go, still holding it out.", vo: false },

  // --- 2a the climb: three marks, at 25, 50 and 75 per cent of the rise ----------------------------------------
  p2Climb1: { who: "", text: "The ramp coils upward like a snake around a stick.", vo: false },
  p2Climb2: { who: "", text: "Slaves pass you, coming down for more stones. Their eyes are closed. They still walk.", vo: false },
  p2Climb3: { who: "", text: "The air thins. The chatter below sounds... wrong now.", vo: false },

  // --- 3a the summit: five tongues, then the one sentence underneath them --------------------------------------
  p2King1: {
    who: "King of Babel",
    text: "Ten thousand hands, one dream! We will storm the gates of Heaven and take our place by force!",
    vo: true,
  },
  p2King2: { who: "King of Babel", text: "Ascendemus in caelum et erimus similes Altissimo!", vo: true },
  p2King3: { who: "King of Babel", text: "Tha anevoume ston ourano tha to agorasoume me liga lefta!", vo: true },
  p2King4: { who: "King of Babel", text: "My voshyom na nebo, i nikto nam ne ukazchik!", vo: true },
  p2King5: { who: "King of Babel", text: "Hal nastatee' an nas'ada ila as-sama'? Jami'an, sa-namtalik hadhihi al-ard!", vo: true },
  p2KingGloss: { who: "", text: "Every language you have ever heard. One sentence underneath them all: we do not need Him.", vo: false },
  p2KingAsk: { who: "", text: "The crowd below roars. What do you do?", vo: false },
  p2KingOpt1: { who: "", text: "Raise your voice and cheer with them.", vo: false },
  p2KingOpt2: { who: "", text: "Stay silent and watch.", vo: false },
  p2KingOpt3: { who: "", text: "Bow your head and pray.", vo: false },
  p2KingCheer: { who: "", text: "You add your voice to the roar. For a moment it feels like belonging.", vo: false },
  p2KingSilent: { who: "", text: "You say nothing. The silence feels like the only honest thing left in you.", vo: false },
  p2KingPray: { who: "", text: "You bow your head, and pray for whoever survives what comes next.", vo: false },

  // --- 4a the punishment: eight tongues at once, 0.45 s each ---------------------------------------------------
  p2Babble1: { who: "", text: "Was ist geschehen?", vo: false },
  p2Babble2: { who: "", text: "Gde ya?", vo: false },
  p2Babble3: { who: "", text: "Non capisco!", vo: false },
  p2Babble4: { who: "", text: "Pou eimai?", vo: false },
  p2Babble5: { who: "", text: "Where is everyone—", vo: false },
  p2Babble6: { who: "", text: "Que pasa?!", vo: false },
  p2Babble7: { who: "", text: "Co sie dzieje?", vo: false },
  p2Babble8: { who: "", text: "Hvaer er timinn?", vo: false },

  // --- 4b the tower holds --------------------------------------------------------------------------------------
  p2Punish1: { who: "", text: "The words scatter like startled birds. No two mouths agree anymore.", vo: false },
  p2Punish2: {
    who: "",
    text: "The wind tears at the tower's crown like a leaf. It holds. You do not — you step into the air.",
    vo: false,
  },

  // --- 6 landing: one line, then the card ----------------------------------------------------------------------
  p2Land: { who: "", text: "Soft earth. Wet grass. The tower is a scar on the horizon.", vo: false },

  /** the card §1.1 ends on, in the fork's existing card slot (title only; no subtitle by the spec) */
  p2Card: { who: "", text: "PATH 2 — BABEL", vo: false },
} as const satisfies Record<string, Line>;

export type LineKey = keyof typeof LINES;

export const line = (key: LineKey): Line => LINES[key];

/** The five tongues in the order the king speaks them, their tags kept out of the text: the small-caps slot at
 *  bottom 158 shows the tag, and the line stays clean enough to voice. Key -> tag. */
export const KING: readonly { key: LineKey; tag: "EN" | "LA" | "GR" | "RU" | "AR" }[] = [
  { key: "p2King1", tag: "EN" },
  { key: "p2King2", tag: "LA" },
  { key: "p2King3", tag: "GR" },
  { key: "p2King4", tag: "RU" },
  { key: "p2King5", tag: "AR" },
];

/** The babble, in the order it flashes. Eight tongues, none addressed to anyone, 0.45 s each — unreadability is the
 *  beat, so none may be lengthened. ENG is the player's own language going under, fifth: it gets no priority. */
export const BABBLE: readonly LineKey[] = [
  "p2Babble1",
  "p2Babble2",
  "p2Babble3",
  "p2Babble4",
  "p2Babble5",
  "p2Babble6",
  "p2Babble7",
  "p2Babble8",
];
export const BABBLE_ENGLISH: LineKey = "p2Babble5";
/** 0.45 s at 60 fps, the spec's flash, cut by the closing lines. */
export const BABBLE_FRAMES = 27;

/** Each decision's three rows, in the order the number keys pick them. */
export const OPTIONS = {
  beggar: ["p2BeggarOpt1", "p2BeggarOpt2", "p2BeggarOpt3"],
  thief: ["p2ThiefOpt1", "p2ThiefOpt2", "p2ThiefOpt3"],
  king: ["p2KingOpt1", "p2KingOpt2", "p2KingOpt3"],
} as const satisfies Record<string, readonly LineKey[]>;

/** What each row writes, by the Godot flag names unchanged (paths23-content.md section 1.3), so the ending's mapping
 *  survives verbatim. Option 2 of the beggar sets a flag Godot never set, so its reflection set stays complete. */
export const FLAGS = {
  beggar: ["gave_alms_babel", "asked_beggar_babel", "ignored_beggar_babel"],
  thief: ["demanded_flint_babel", "forgave_thief_babel", "ignored_thief_babel"],
  king: ["cheered_babel_king", "silent_at_babel_king", "prayed_at_babel_king"],
} as const;

/** The lines each row plays, in order, after it is picked. */
export const RESULTS = {
  beggar: [["p2BeggarGive1", "p2BeggarGive2"], ["p2BeggarAsk1", "p2BeggarAsk2"], ["p2BeggarIgnore"]],
  thief: [["p2ThiefDemand1", "p2ThiefDemand2"], ["p2ThiefForgive1", "p2ThiefForgive2", "p2ThiefForgive3"], ["p2ThiefIgnore"]],
  king: [["p2KingCheer"], ["p2KingSilent"], ["p2KingPray"]],
} as const satisfies Record<string, readonly (readonly LineKey[])[]>;
