// Enara — the Ending's words, verbatim from handoffs/paths23-content.md §3.2 (which is ending.gd's own text), under
// the keys the spec gives them. Nothing here is new: not one line, not one key, not one speaker.
//
// Pure on purpose — no `raea` import, no JSX — so `tools/verify/ending-walk.mjs` can run this file in node and hold
// each save shape against the denial and the remembered beats the screen draws. The route (components/ending-route.tsx)
// folds this table over frames; it never decides a line itself.
//
// The one rule the order encodes: **Path 3 is tested before Path 2** (ending.gd:146–158), and `endRemPsalm` outranks
// `endRemBlessing`. The remembered beats are read from the flags only — never from a path's phase detail (§3.1).

export type Choice = "idol" | "babel" | "monastery";

export const LINES = {
  endDoctor1: { who: "Doctor", text: "Ah — you're awake. You gave everyone a scare." },
  endDoctor2: {
    who: "Doctor",
    text: "A trucker found you on the shoulder, almost a mile from your car. Hypothermia, a sprained ankle. Lucky, honestly.",
  },
  endDenialP3: {
    who: "Doctor",
    text: "There's no monastery out there, you know. No gate, no bell tower. We drove the ridge road twice — nothing but trees for forty miles.",
  },
  endDenialP2: {
    who: "Doctor",
    text: "There's no tower out there, you know. No plain, no king. We drove the ridge road twice — nothing but trees for forty miles.",
  },
  endDenialP1: {
    who: "Doctor",
    text: "There's no church out there, you know. No statue, no icon. We drove the ridge road twice — nothing but trees for forty miles.",
  },
  endRemBeggarGive: {
    who: "",
    text: "You think of the beggar's hand closing around what little you had. It felt like the only honest exchange in that whole valley.",
  },
  endRemBeggarIgnore: { who: "", text: "You think of the beggar's hand, still raised, and wish you'd stopped." },
  endRemFlintDemand: {
    who: "",
    text: "You think of the thief's wrists, and the flint you demanded. You still don't know if it was justice.",
  },
  endRemFlintForgive: { who: "", text: "You think of the thief's face when you let him go. It was the lightest your chest felt all night." },
  endRemFlintIgnore: { who: "", text: "You think of the thief, and how you just kept walking. You still don't know why." },
  endRemKingCheer: { who: "", text: "You remember your own voice joining the crowd for the king. You're still deciding what that cost you." },
  endRemKingSilent: { who: "", text: "You remember standing silent while the crowd roared for the king. Nobody noticed. You did." },
  endRemKingPray: { who: "", text: "You remember praying instead of cheering, right there in the crowd. It felt like the only solid ground in the valley." },
  endRemPsalm: { who: "", text: "You remember the candles going out, and relighting themselves. You don't mention it." },
  endRemBlessing: { who: "", text: "You remember a monk's hand over your head, and a peace that didn't belong to the forest." },
  endRemPilgrimComfort: { who: "", text: "You remember the pilgrim's shoulders easing under your hand. Small thing. It didn't feel small." },
  endRemPilgrimPray: { who: "", text: "You remember praying over the pilgrim instead of speaking. The words felt like enough." },
  endRemPilgrimIgnore: { who: "", text: "You remember the pilgrim, and how you left them there. You still think about that." },
  endAsk: { who: "", text: "..." },
  endOptReal: { who: "", text: "It was real. All of it." },
  endOptDream: { who: "", text: "Then I must have dreamed it." },
  endOptUnknown: { who: "", text: "I don't know what it was." },
  endRes1: { who: "", text: "The falling was never the ending." },
  endRes2: { who: "", text: "Every tribulation was a hand under your arm, lifting." },
  endRes3: { who: "", text: "You fell. You rose. You will fall again — and rise again." },
  endRes4: { who: "", text: "Even the words you set down can be picked back up." },
  endRes5: { who: "", text: "Enara. Light. It was never far away. Only forgotten." },
} as const;

export type LineKey = keyof typeof LINES;

/** §3.2: the four answers, in the order the rows stand (ending.gd's ask). `endAsk` is the prompt above them. */
export const OPTIONS = ["endOptReal", "endOptDream", "endOptUnknown"] as const satisfies readonly LineKey[];

/** The flag each answer sets, ending.gd:128–137. The ending writes none of these to the slot (the run is over and the
 * slot is cleared); they are the readout's record of what was answered. */
export const ANSWER_FLAGS = ["claimed_real", "called_it_dream", "uncertain_ending"] as const;

/** §3.2: Path 3's five, tested first. */
export const DENIAL_P3_FLAGS = [
  "psalm_sung",
  "blessed_at_gate",
  "comforted_pilgrim_monastery",
  "prayed_over_pilgrim_monastery",
  "ignored_pilgrim_monastery",
] as const;

/** §3.2: Path 2's eight, tested after Path 3. */
export const DENIAL_P2_FLAGS = [
  "gave_alms_babel",
  "ignored_beggar_babel",
  "demanded_flint_babel",
  "forgave_thief_babel",
  "ignored_thief_babel",
  "cheered_babel_king",
  "silent_at_babel_king",
  "prayed_at_babel_king",
] as const;

/**
 * The remembered beats, group by group, in ending.gd's own order: the psalm (which outranks the blessing), then
 * Babel's three decisions, then the pilgrim. Inside a group the first flag set wins and only its line shows, so one
 * decision makes one line; a group whose flags are all unset makes none.
 */
export const MEMORY_GROUPS: ReadonlyArray<ReadonlyArray<readonly [LineKey, string]>> = [
  [
    ["endRemPsalm", "psalm_sung"],
    ["endRemBlessing", "blessed_at_gate"],
  ],
  [
    ["endRemBeggarGive", "gave_alms_babel"],
    ["endRemBeggarIgnore", "ignored_beggar_babel"],
  ],
  [
    ["endRemFlintDemand", "demanded_flint_babel"],
    ["endRemFlintForgive", "forgave_thief_babel"],
    ["endRemFlintIgnore", "ignored_thief_babel"],
  ],
  [
    ["endRemKingCheer", "cheered_babel_king"],
    ["endRemKingSilent", "silent_at_babel_king"],
    ["endRemKingPray", "prayed_at_babel_king"],
  ],
  [
    ["endRemPilgrimComfort", "comforted_pilgrim_monastery"],
    ["endRemPilgrimPray", "prayed_over_pilgrim_monastery"],
    ["endRemPilgrimIgnore", "ignored_pilgrim_monastery"],
  ],
];

export type Flags = Record<string, true> | Record<string, unknown> | null | undefined;

const has = (flags: Flags, key: string): boolean => Boolean(flags && (flags as Record<string, unknown>)[key]);

/** The denial the doctor speaks: the first matching group, Path 3 before Path 2 (§3.2, ending.gd:146–158). */
export function denialKey(flags: Flags): LineKey {
  if (DENIAL_P3_FLAGS.some((f) => has(flags, f))) return "endDenialP3";
  if (DENIAL_P2_FLAGS.some((f) => has(flags, f))) return "endDenialP2";
  return "endDenialP1";
}

/** Which path the denial names, for the readout: "p3" | "p2" | "p1". */
export function denialPath(flags: Flags): "p3" | "p2" | "p1" {
  const key = denialKey(flags);
  return key === "endDenialP3" ? "p3" : key === "endDenialP2" ? "p2" : "p1";
}

/**
 * The remembered beats, in ending.gd's own order: the psalm (which outranks the blessing), then Babel's three
 * decisions, then the pilgrim. One line per decision that was made, and none for a decision that was not.
 */
export function rememberedKeys(flags: Flags): LineKey[] {
  const keys: LineKey[] = [];
  for (const group of MEMORY_GROUPS) {
    const hit = group.find(([, flag]) => has(flags, flag));
    if (hit) keys.push(hit[0]);
  }
  return keys;
}

/** The five closing lines, with the fourth only for a man who stopped saying the words (§3.2). */
export function resolutionKeys(flags: Flags): LineKey[] {
  const keys: LineKey[] = ["endRes1", "endRes2", "endRes3"];
  if (has(flags, "forsaken")) keys.push("endRes4");
  keys.push("endRes5");
  return keys;
}

/** What the ending needs off the slot: the choice, and every flag. Nothing else (§3.1). */
export interface Read {
  choice: Choice | null;
  flags: Record<string, true>;
}

/** One beat of the scene, in frames at 60 fps. `pause` is the room with no words; `ask` waits for the answer. */
export type Stage =
  | { kind: "pause"; hold: number; where: string }
  | { kind: "line"; key: LineKey; hold: number; where: string }
  | { kind: "ask"; hold: number; where: string };

export const FPS = 60;
const s = (seconds: number) => Math.round(seconds * FPS);

/** The opening's two doctor lines hold a hair longer than the rest: they are the room coming into focus. */
const HOLD: Partial<Record<LineKey, number>> = {
  endDoctor1: s(4.6),
  endDoctor2: s(5.4),
  endDenialP3: s(5.4),
  endDenialP2: s(5.4),
  endDenialP1: s(5.4),
  endRemBeggarGive: s(4.6),
  endRemBeggarIgnore: s(4.0),
  endRemFlintDemand: s(4.4),
  endRemFlintForgive: s(4.4),
  endRemFlintIgnore: s(4.0),
  endRemKingCheer: s(4.4),
  endRemKingSilent: s(4.2),
  endRemKingPray: s(4.6),
  endRemPsalm: s(4.4),
  endRemBlessing: s(4.4),
  endRemPilgrimComfort: s(4.4),
  endRemPilgrimPray: s(4.2),
  endRemPilgrimIgnore: s(4.0),
  endRes1: s(4.0),
  endRes2: s(4.0),
  endRes3: s(4.2),
  endRes4: s(4.0),
  endRes5: s(4.4),
};

export const holdOf = (key: LineKey): number => HOLD[key] ?? s(4.4);

/** The gap the room takes between two different things being said. */
const BEAT = { afterOpen: s(0.8), afterOpenGroup: s(3.0), afterDenial: s(3.2), betweenMemories: s(1.6), beforeAsk: s(3.0), afterAnswer: s(1.8), betweenRes: s(1.2) };

/**
 * The whole scene, as stages. This is the one place the order lives, so the node walk can print exactly what the
 * screen will say for a given save: opening → denial → remembered beats → the question → the resolution.
 */
export function scene(flags: Flags, opts: { askHold?: number } = {}): Stage[] {
  const out: Stage[] = [];
  out.push({ kind: "pause", hold: s(2.0), where: "fadein" });
  out.push({ kind: "line", key: "endDoctor1", hold: holdOf("endDoctor1"), where: "opening" });
  out.push({ kind: "pause", hold: BEAT.afterOpen, where: "opening" });
  out.push({ kind: "line", key: "endDoctor2", hold: holdOf("endDoctor2"), where: "opening" });
  out.push({ kind: "pause", hold: BEAT.afterOpenGroup, where: "opening" });

  const denial = denialKey(flags);
  out.push({ kind: "line", key: denial, hold: holdOf(denial), where: "denial" });
  out.push({ kind: "pause", hold: BEAT.afterDenial, where: "denial" });

  const memories = rememberedKeys(flags);
  memories.forEach((key, i) => {
    out.push({ kind: "line", key, hold: holdOf(key), where: "remember" });
    if (i < memories.length - 1) out.push({ kind: "pause", hold: BEAT.betweenMemories, where: "remember" });
  });
  out.push({ kind: "pause", hold: BEAT.beforeAsk, where: "remember" });

  out.push({ kind: "ask", hold: opts.askHold ?? s(1.4), where: "ask" });
  out.push({ kind: "pause", hold: BEAT.afterAnswer, where: "ask" });

  const res = resolutionKeys(flags);
  res.forEach((key, i) => {
    out.push({ kind: "line", key, hold: holdOf(key), where: "resolve" });
    if (i < res.length - 1) out.push({ kind: "pause", hold: BEAT.betweenRes, where: "resolve" });
  });
  out.push({ kind: "pause", hold: s(8.0), where: "close" });
  return out;
}
