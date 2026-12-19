// Builds a TypeScript copy of Path 2's pure fold — the route's constants and `step`, the scene's mathematics, the lines
// and the save's API — and walks it frame by frame in Node. No GPU, no render: this is the instrument for "where does
// every beat land, and does the key script that a render needs actually reach the end", answered in a second instead of
// fifteen minutes of contended render.
//
//   node tools/path2/sim.mjs            the default run, printed as a beat table + a key script for `raea render`
//   node tools/path2/sim.mjs 1 2 3      the beggar/thief/king rows to take
//
// The extracted copy is written to ~/.capy/work/p2sim/ so the sources themselves are never touched.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const HERE = new URL(".", import.meta.url).pathname;
const ROOT = join(HERE, "..", "..");
const OUT = join(process.env.HOME ?? "/tmp", ".capy", "work", "p2sim");

const route = readFileSync(join(ROOT, "components", "path2-route.tsx"), "utf8");
const town = readFileSync(join(ROOT, "components", "babel-town.tsx"), "utf8");

/** the route from its constants to the end of `step`, with the JSX and the renderer left behind */
function sliceRoute(src) {
  const start = src.indexOf("export const FPS = 60;");
  const end = src.indexOf('const SERIF = "Enara Serif";');
  if (start < 0 || end < 0) throw new Error("route: no slice markers");
  const body = src.slice(start, end);
  const head = [
    'import { angleAfter, clampAngle, groundAt, radiusAt, rampHeading, rampHeight, towerHalf, PLATFORM_Y, PLATFORM_HALF, RAMP_W, SWEEP, TOWER_Z, RAMP_FOOT_Z } from "./town.ts";',
    'import { BABBLE, BABBLE_FRAMES, FLAGS, KING, LINES, OPTIONS, RESULTS } from "./lines.ts";',
    'import { bootLine, loadSave, writeSave } from "./save.ts";',
    'import { padKeys } from "./gamepad.ts";',    'import type { LineKey } from "./lines.ts";',
    'import type { SaveV2 } from "./save.ts";',
  ].join("\n");
  return head + "\n" + body;
}

/** the scene's mathematics, without a single mesh */
function sliceTown(src) {
  const start = src.indexOf("/** The tower's centre, and its platform's top surface. */");
  const end = src.indexOf("// Materials. One surface, one place.");
  if (start < 0 || end < 0) throw new Error("town: no slice markers");
  const body = src.slice(start, end);
  // the layout block is a comment banner above the start marker; keep the exported constants only
  return body.replace(/\/\/ Tools[\s\S]*?\n\/\/ -+/, "");
}

const save = readFileSync(join(ROOT, "components", "game-save.ts"), "utf8");

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "route.ts"), sliceRoute(route));
writeFileSync(join(OUT, "town.ts"), sliceTown(town));
writeFileSync(join(OUT, "lines.ts"), readFileSync(join(ROOT, "components", "path2-lines.ts"), "utf8"));
writeFileSync(join(OUT, "save.ts"), save);
writeFileSync(join(OUT, "gamepad.ts"), readFileSync(join(ROOT, "components", "gamepad.ts"), "utf8"));

const picks = process.argv.slice(2).map(Number);
const BEGGAR = picks[0] ?? 1;
const THIEF = picks[1] ?? 2;
const KING = picks[2] ?? 3;

const walker = `
import { writeFileSync } from "node:fs";
import { step, initialState } from "./route.ts";
import { LINES } from "./lines.ts";
import type { LineKey } from "./lines.ts";

const FRAMES = 22000;
const BEGGAR = ${BEGGAR};
const THIEF = ${THIEF};
const KING = ${KING};

type Row = { f: number; beat: string; phase: number; x: number; y: number; z: number; yaw: number; line: string; ask: string; flags: string; climbs: number };
let s: any = initialState();
const keys: Record<string, string[]> = {};
const rows: Row[] = [];
const said: { f: number; key: string; text: string }[] = [];
let last = "";
let lastLine = "";
let queued: Record<string, number> = {};

for (let f = 0; f < FRAMES; f++) {
  const want: string[] = [];
  const atAsk = s.ask;
  if (atAsk) {
    const n = atAsk.ask === "p2BeggarAsk" ? BEGGAR : atAsk.ask === "p2ThiefAsk" ? THIEF : KING;
    want.push(String(n));
  } else if (s.beat !== "card" && !s.frozen) {
    // the walk: forward everywhere, and on the platform the same key takes him through the gap
    want.push("w");
  }
  keys[String(f)] = { keys: want };
  const before = s;
  s = step(s, { keys: want }, f);
  if (s.line && (!before.line || before.line.key !== s.line.key)) {
    said.push({ f, key: s.line.key, text: LINES[s.line.key as LineKey].text.slice(0, 54) });
  }
  const tag = s.beat + "|" + s.line?.key + "|" + s.ask?.ask;
  if (tag !== last || f % 600 === 0) {
    rows.push({ f, beat: s.beat, phase: s.phase, x: +s.x.toFixed(1), y: +s.y.toFixed(1), z: +s.z.toFixed(1), yaw: +s.yaw.toFixed(2), line: s.line?.key ?? "-", ask: s.ask?.ask ?? "-", flags: Object.keys(s.flags).join(",") || "-", climbs: s.p2.climb });
    last = tag;
  }
  if (s.beat === "card" && s.card >= 1) break;
}

const lastF = Math.max(0, ...rows.map((r) => r.f));
console.log("frames walked:", lastF, " final:", rows[rows.length - 1]?.beat);
for (const r of rows) console.log(String(r.f).padStart(6), r.beat.padEnd(12), "p" + r.phase, "y" + String(r.y).padStart(6), "z" + String(r.z).padStart(7), "yaw" + String(r.yaw).padStart(6), "x" + String(r.x).padStart(6), r.line.padEnd(14), r.ask.padEnd(14), r.flags);
console.log("--- lines said:", said.length);
for (const l of said) console.log(String(l.f).padStart(6), l.key.padEnd(16), l.text);
writeFileSync(process.env.HOME + "/.capy/work/p2-keys-" + BEGGAR + THIEF + KING + ".json", JSON.stringify(keys));
`;
writeFileSync(join(OUT, "walk.ts"), walker);
console.log("sim written to", OUT);
execFileSync(process.execPath, [join(OUT, "walk.ts")], { stdio: "inherit" });
