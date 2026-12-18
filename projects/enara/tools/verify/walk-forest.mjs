// The forest → fork half of the harness: walks the shipped forest with its own step function, says every prayer the
// prompt asks for, walks into one of the three lights and stops there. Writes the key script `raea play` replays and
// prints what the fold says the game did.
//
//   node tools/verify/walk-forest.mjs --light idol --out /tmp/vr/fork-idol.json
//
// The fold is cut out of components/limp-game.tsx (tools/verify/fold.mjs), not re-written, so the script drives the
// real game.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadForestFold } from "./fold.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");

const args = process.argv.slice(2);
const light = args.includes("--light") ? args[args.indexOf("--light") + 1] : "idol";
const outFile = args.includes("--out") ? resolve(args[args.indexOf("--out") + 1]) : join(project, `docs/verify/fork-${light}-input.json`);
const fold = await loadForestFold();
const { start, step, FORK_LIGHTS, FORK_Z, FORK_X, FORK_REACH, TRAIL_END, TURN_RATE } = fold;
const target = FORK_LIGHTS.find((l) => l.id === light);
if (!target) throw new Error(`no light ${light}`);

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let s = start();
const script = {};
const marks = [];
const MAX = 40000;
let phaseSeen = s.phase;
let takenAt = null;

for (let frame = 0; frame < MAX; frame++) {
  const keys = ["w"];
  if (s.prompt) keys.push(s.prompt.key.toLowerCase());
  if (s.phase === 3) keys.push("Enter");
  if (s.phase === 4) {
    // steer at the light he is walking into, then let the trail take him
    const desired = Math.atan2(target.x - s.x, FORK_Z - s.z);
    const err = wrap(desired - s.yaw);
    if (err > 0.02) keys.push("a");
    else if (err < -0.02) keys.push("d");
  }
  const input = { keys, pointer: null };
  const prev = s;
  s = step(s, input, frame);
  script[frame] = keys;
  if (s.phase !== prev.phase) {
    marks.push({ frame, from: prev.phase, to: s.phase, z: Number(s.z.toFixed(2)), x: Number(s.x.toFixed(2)), prayer: s.prayer, healed: s.healed, choice: s.choice ?? null });
    phaseSeen = s.phase;
  }
  if (s.phase === 5 && takenAt === null) {
    takenAt = frame;
    marks.push({ frame, light: s.choice, x: Number(s.x.toFixed(2)), z: Number(s.z.toFixed(2)), line: s.subtitle?.text ?? null });
    // hold the card for a readable stretch, then stop: taking a light is what writes the save
    for (let k = 1; k <= 260; k++) script[frame + k] = [];
    break;
  }
}
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(script) + "\n");
console.log(
  JSON.stringify(
    {
      light,
      frames: Object.keys(script).length,
      seconds: Number((Object.keys(script).length / 60).toFixed(1)),
      trailEnd: TRAIL_END,
      forkZ: FORK_Z,
      forkX: Number(FORK_X.toFixed(2)),
      picked: s.choice,
      prayer: s.prayer,
      healed: s.healed,
      phase: s.phase,
      x: Number(s.x.toFixed(2)),
      z: Number(s.z.toFixed(2)),
      save: { v: 1, prayer: s.prayer, healed: s.healed, x: Number(s.x.toFixed(2)), z: Number(s.z.toFixed(2)), yaw: Number(s.yaw.toFixed(3)), choice: s.choice },
      marks,
    },
    null,
    1,
  ),
);
