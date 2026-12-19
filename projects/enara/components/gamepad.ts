// The gamepad beside the keyboard: the pad is folded into the same keys list the routes already read, so nothing
// here forks a second input path and every step keeps its one fold. What a pad reaches the game as:
//   live play  engine/runtime/live/src/lib.rs reads bevy_gilrs's Gamepad entities each frame and marks the live
//              wire's keys "Pad0:South", "Pad0:LeftStickX=0.42" (engine/runtime/render/src/engine.rs gamepad_keys)
//   the SDK    sdk/app/src/games.ts wireKeys() turns those marked keys into FrameInput.gamepads
//   scripted   a render --input can give the "Pad0:*" keys itself, so a pad run renders like a real one
// Bevy's names, from docs (raea sdk input.md): buttons "South", "East", "North", "West", "Start", "DPadUp",
// "DPadDown", "DPadLeft", "DPadRight"; axes "LeftStickX", "LeftStickY", where up and left are negative.
import type { FrameInput } from "raea";

/** The sticks answer 0 at rest and drift a little: below this they are hands off the pad, not an input. */
const DEADZONE = 0.4;

/** KeyboardEvent.key names as lowercase letters ("W" is "w"), so shift doesn't change the verb (limp-game.tsx's norm). */
function norm(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}

/**
 * This frame's keys, with pad 0's state folded into the same list. Holding a button holds its keys, so a step's
 * pressed edges (keys that were not held last frame) land once per press, exactly as a keyboard's do.
 *
 * The mapping (the keyboard mapping is untouched — the pad only adds to it):
 *   left stick / D-pad   walk and turn, and the same arrows a choice menu steps with
 *   A (South)            interact and advance, the prayer's key on Path 1, and Enter to confirm a highlighted row
 *   B (East)             step back while walking, and back out of the prayer prompt
 *   X (West) / Y (North) the choice keys: step the highlighted row up and down
 *   Start                advance
 * What stays keyboard-only, said plainly: the forest's prayer asks for one of J K L F G H, which no face button is.
 */
export function padKeys(input: FrameInput): string[] {
  const keys = input.keys.map(norm);
  const pad = input.gamepads?.[0];
  if (!pad) return keys;
  const held = (k: string) => {
    if (!keys.includes(k)) keys.push(k);
  };
  const btn = (b: string) => pad.buttons.includes(b);
  const axis = (a: string) => pad.axes[a] ?? 0;
  const sx = axis("LeftStickX");
  const sy = axis("LeftStickY");
  const up = sy < -DEADZONE || btn("DPadUp");
  const down = sy > DEADZONE || btn("DPadDown");
  const left = sx < -DEADZONE || btn("DPadLeft");
  const right = sx > DEADZONE || btn("DPadRight");
  if (up) {
    held("w");
    held("ArrowUp");
  }
  if (down) {
    held("s");
    held("ArrowDown");
  }
  if (left) {
    held("a");
    held("ArrowLeft");
  }
  if (right) {
    held("d");
    held("ArrowRight");
  }
  if (btn("South")) {
    held("e");
    held("Enter");
    held(" ");
  }
  if (btn("East")) {
    held("s");
    held("Escape");
  }
  if (btn("West")) held("ArrowUp");
  if (btn("North")) held("ArrowDown");
  if (btn("Start")) held("Enter");
  return keys;
}
