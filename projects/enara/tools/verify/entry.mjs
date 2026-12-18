// The entry's whole chain, in Node, before any render: walks the shipped forest with its own step function into one of
// the three lights, then holds the junction for the entry's own HOLD and starts the chapter, and prints the frame every
// beat lands on plus the key script `raea play` replays.
//
//   node tools/verify/entry.mjs --light idol --out /tmp/vr/entry-idol.json
//   node tools/verify/entry.mjs --all
//
// The fold is cut out of components/limp-game.tsx (tools/verify/fold.mjs) and HOLD out of components/entry.tsx, not
// re-written, so the frames it reports are the frames the game plays. No GPU, no render: one render at a time is the
// crew's rule, and this answers "which frame is the light taken on" in a second.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadForestFold } from "./fold.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");

/** The entry's hold, read off components/entry.tsx so the two cannot drift apart. */
function hold() {
  const text = readFileSync(join(project, "components/entry.tsx"), "utf8");
  const m = text.match(/export const HOLD = FPS \* (\d+);/);
  if (!m) throw new Error("entry.mjs: components/entry.tsx no longer declares `export const HOLD = FPS * N;`");
  return 60 * Number(m[1]);
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The autopilot a person plays: walk on, answer every prompt the forest asks for, and at the junction steer at the
 *  light he means to take. Returns the frames every beat landed on and the key script that does it. */
function walk(fold, light, HOLD) {
  const { start, step, FORK_LIGHTS, FORK_Z } = fold;
  const target = FORK_LIGHTS.find((l) => l.id === light);
  if (!target) throw new Error(`no light ${light}`);
  let s = start();
  const script = {};
  const marks = [];
  let taken = null;
  for (let frame = 0; frame < 40000; frame++) {
    const keys = ["w"];
    if (s.prompt) keys.push(s.prompt.key.toLowerCase());
    if (s.phase === 3) keys.push("Enter");
    if (s.phase === 4) {
      const err = wrap(Math.atan2(target.x - s.x, FORK_Z - s.z) - s.yaw);
      if (err > 0.02) keys.push("a");
      else if (err < -0.02) keys.push("d");
    }
    const prev = s;
    s = step(s, { keys, pointer: null }, frame);
    script[frame] = keys;
    if (s.phase !== prev.phase) {
      marks.push({ frame, at: Number((frame / 60).toFixed(2)), from: prev.phase, to: s.phase, z: Number(s.z.toFixed(2)), x: Number(s.x.toFixed(2)), prayer: s.prayer, healed: s.healed, choice: s.choice ?? null });
    }
    if (s.phase === 5 && taken === null) {
      taken = frame;
      marks.push({ frame, at: Number((frame / 60).toFixed(2)), light: s.choice, z: Number(s.z.toFixed(2)), x: Number(s.x.toFixed(2)) });
      break;
    }
  }
  if (taken === null) throw new Error(`the walk never reached a light (phase stuck at ${s.phase}, z ${s.z.toFixed(1)})`);
  const handoff = taken + HOLD;
  // the hold is the forest's card alone; past it the chapter runs, and its own fold wants no keys to start
  for (let f = taken + 1; f <= handoff + 20 * 60; f++) script[f] = [];
  return { light, taken, handoff, marks, script };
}

const args = process.argv.slice(2);
const HOLD = hold();
const fold = await loadForestFold();
const lights = args.includes("--all") ? ["idol", "babel", "monastery"] : [args.includes("--light") ? args[args.indexOf("--light") + 1] : "idol"];
const outDir = args.includes("--out") ? resolve(args[args.indexOf("--out") + 1]) : join(project, "out/entry");

mkdirSync(outDir, { recursive: true });
const runs = [];
for (const light of lights) {
  const run = walk(fold, light, HOLD);
  const file = join(outDir, `entry-${light}.json`);
  writeFileSync(file, JSON.stringify(run.script) + "\n");
  runs.push({
    light,
    keys: file,
    takenFrame: run.taken,
    takenAtSeconds: Number((run.taken / 60).toFixed(1)),
    holdFrames: HOLD,
    chapterFromFrame: run.handoff,
    chapterFromSeconds: Number((run.handoff / 60).toFixed(1)),
    scriptSeconds: Number((Math.max(...Object.keys(run.script).map(Number)) / 60).toFixed(1)),
    marks: run.marks,
  });
}
console.log(JSON.stringify(runs.length === 1 ? runs[0] : runs, null, 1));
