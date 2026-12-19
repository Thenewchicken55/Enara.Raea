// The forest's own fold, cut out of components/limp-game.tsx and loaded in Node: the constants, LINES, `resumed`, and
// `step` — not re-written, so anything that walks this walks the real game. No GPU, no render.
//
// The generated module is written into tools/verify/.fold-forest.ts (gitignored) and imported fresh on every run. Its
// save calls go to the real components/game-save.ts, which finds no engine bridge in Node: `canSave()` is false, so a
// fold here reads nothing off disk and writes nothing, exactly as a render does.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");

export async function loadForestFold() {
  const text = readFileSync(join(project, "components/limp-game.tsx"), "utf8");
  const start = text.indexOf("export const FPS = 60;");
  const end = text.indexOf("export const playtest");
  if (start < 0 || end < 0) throw new Error("loadForestFold(): limp-game.tsx no longer has the shape the harness expects");
  const body = text.slice(start, end);
  const mod = [
    'import { TRAIL_END, TRAIL_HALF, TRAIL_START, pathHeading, pathX } from "../../components/trail.ts";',
    'import { bootLine, canSave, loadSave, writeSave } from "../../components/game-save.ts";',
    'import { padKeys } from "../../components/gamepad.ts";',
    body,
    "export { start, step, LINES, FORK_LIGHTS, FORK_Z, FORK_X, FORK_REACH, TRAIL_END, HEAL_AT, resumed, LIMP_SPEED, HEALED_SPEED };",
    "",
  ].join("\n");
  const out = join(here, ".fold-forest.ts");
  writeFileSync(out, mod);
  return import(`${pathToFileURL(out).href}?v=${Date.now()}`);
}
