// NOT THE GAME'S TEXT. Kept pending Elia's word; nothing imports it.
// The Devil/snare lines that arrived in the inherited block on 2026-12-16, preserved verbatim: the seven-snare list
// keyed head/ears/mouth/chest/hands/back/feet and "You came a long way to find me…". The ruling stands that the
// spec's rows (devil-lines-spec.ts) are the game's Devil text; this file exists so that if Elia says these are
// theirs, one word restores them.
export const DEVIL_LINES_ALTERNATE = {
  p1Devil1: { who: "The Old Man", text: "You came a long way to find me. Sit a moment. I know the roads men take." },
  p1Devil2: { who: "The Old Man", text: "Every snare begins where a man is wounded. I have learned them all." },
  p1DevilCraft: { who: "The Old Man", text: "I watch for what a man fears to lose. Then I make the trap look like shelter." },
} as const;
