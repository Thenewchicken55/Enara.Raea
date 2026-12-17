// The Devil's lines, verbatim from handoffs/path1-content.md §4.3 (Enara's own material, via the Godot repo).
// Keys are stable and the key is the voice id: assets/audio/voice/p1DevilIntro1.wav. Holds are the spec's seconds.
export interface DevilLine {
  who: "narration" | "Old Man" | "You";
  text: string;
  /** how long the line holds, in seconds, from the spec */
  hold: number;
  /** paged at 55%: the next beat may open on this line's last frame */
  paged?: boolean;
}

export const DEVIL_LINES: Record<string, DevilLine> = {
  p1DevilIntro1: {
    who: "narration",
    text: "An old man stands in the road, burdened with vessels. Feathers tremble from every one. He wears them instead of clothing.",
    hold: 10.3,
  },
  p1DevilIntro2: { who: "Old Man", text: "What are you doing, wandering in this desert?", hold: 4.4 },
  p1DevilIntro3: {
    who: "You",
    text: "I desire to find God and am fleeing from error. But who are you? What are these things?",
    hold: 8.9,
  },
  p1DevilIntro4: {
    who: "Old Man",
    text: "I am the one you call Satan and the Devil. These are the means by which I lead people astray — a bait for every part of the body.",
    hold: 13.4,
    paged: true,
  },
  p1DevilIntro5: {
    who: "Old Man",
    text: "I speak because the One who permits you to see me constrains me to answer. Learn the craft, then: desire, drowsiness, disobedience, pride, gluttony, envy, violence, and the traps laid behind your own confidence.",
    hold: 16.1,
    paged: true,
  },
  p1DevilHead: {
    who: "Old Man",
    text: "For the student of Scripture: a headache. For the one who would keep vigil in hymns and prayers: drowsiness. I make the good work feel impossible before it begins.",
    hold: 13.9,
    paged: true,
  },
  p1DevilMouth: {
    who: "Old Man",
    text: "At the mouth I hang pleasant food, slander, and foul speech. At the chest I pour in impious thoughts, then erase the memory of the life to come through forgetfulness.",
    hold: 14.3,
    paged: true,
  },
  p1DevilHands: {
    who: "Old Man",
    text: "In my hands: envy and murder. On my back: traps for those confident in their own strength. Around my feet: snares sprinkled across the road of piety.",
    hold: 13.0,
    paged: true,
  },
  p1DevilWhy: {
    who: "Old Man",
    text: "Because I have been defeated by those who hope in God. You burn me whenever you remember that you are not your own weapon.",
    hold: 11.6,
  },
  p1DevilCross: {
    who: "narration",
    text: "You cross yourself. The feathers flare as though a wind has passed through them.",
    hold: 7.1,
  },
  p1DevilTraps1: { who: "You", text: "Why are you covered in traps?", hold: 3.5 },
  p1DevilTraps2: {
    who: "Old Man",
    text: "Because a trap is easier to step into when it looks like part of the road. Pride makes the snare invisible.",
    hold: 10.3,
  },
  p1DevilClose1: {
    who: "You",
    text: "Blessed is God, who has handed you over to those who hope in Him, to your shame.",
    hold: 8.5,
  },
  p1DevilClose2: { who: "Old Man", text: "No. Do not—", hold: 2.2 },
};

/** The three option answers, in the spec's order. */
export const DEVIL_ANSWERS = ["p1DevilHead", "p1DevilMouth", "p1DevilHands"] as const;
