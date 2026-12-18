// Reads what the engine says it drew on each beat still and holds it against what the route fold predicted.
//
// The render manifest records, per rendered frame, every string with its box: the debug HUD (`path1 stageN lineM zX`)
// and the subtitle. So this checks the beat twice over - the fold's prediction against the rendered HUD, and the
// rendered dialogue against compositions/path1.tsx's own line table.
//
//   node tools/verify/check-stills.mjs church-refuse /tmp/vr/stills/church-refuse
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");
const [route, stillDir] = process.argv.slice(2);
if (!route || !stillDir) throw new Error("usage: check-stills.mjs <route> <stillDir>");
const trace = JSON.parse(readFileSync(join(project, `docs/verify/${route}-trace.json`), "utf8"));
const manifest = JSON.parse(readFileSync(join(stillDir, "render.json"), "utf8"));
const src = readFileSync(join(project, "compositions/path1.tsx"), "utf8");
const LINES = new Map();
for (const m of src.matchAll(/^\s+(p1[A-Za-z0-9]+):\s*\{\s*who:\s*"([^"]*)",\s*text:\s*"((?:[^"\\]|\\.)*)"\s*\},/gm)) {
  LINES.set(m[1], { who: m[2], text: m[3] });
}
const files = readdirSync(stillDir).filter((f) => f.endsWith(".png"));
const frameOf = (f) => Number((f.match(/-f(\d+)\.png$/) ?? [])[1]);
const drawn = new Map(manifest.frames.map((f) => [f.frame, f]));
const HUD = /^path1 stage(\d+) line(\d+) z(-?\d+(?:\.\d+)?) angel(-?\d+)$/;
/** On a walking beat the camera moves 0.037 m a frame, so a lagged HUD is a few centimetres out; a freeze is exact. */
const WALKING = new Set([1, 3, 11, 18, 23, 29, 31, 34]);

const rows = [];
let hudMismatch = 0;
let textMissing = 0;
// one frame of lag: raea draws frame N from the fold of frames 0..N-1, so the HUD can show the state one frame back.
// Both are accepted, and the row says which.
const near = (beat, f) => (beat.near ?? []).find((n) => n.frame === f) ?? null;
for (const beat of trace.stills) {
  const file = files.find((f) => frameOf(f) === beat.frame) ?? null;
  const entry = drawn.get(beat.frame);
  const texts = (entry?.text ?? []).map((t) => t.text);
  const hud = texts.map((t) => t.match(HUD)).find(Boolean);
  const spoken = texts.filter((t) => !HUD.test(t));
  const render = hud
    ? { stage: Number(hud[1]), line: Number(hud[2]), z: Number(hud[3]), angel: Number(hud[4]) }
    : null;
  const cands = [near(beat, beat.frame - 1), near(beat, beat.frame), { stage: beat.stage, line: beat.line, z: beat.z, key: beat.key }].filter(Boolean);
  const agree = Boolean(render) && cands.some((c) => render.stage === c.stage && render.line === c.line && Math.abs(render.z - Number(c.z.toFixed(1))) < (WALKING.has(beat.stage) ? 0.12 : 0.051));
  const lag = Boolean(render) && !(render.stage === beat.stage && render.line === beat.line);
  const wantKey = beat.key ?? near(beat, beat.frame - 1)?.key ?? null;
  const want = wantKey ? LINES.get(wantKey) : null;
  // the subtitle is drawn as the speaker chip (uppercased) and the line; compare the line canvas text
  const lineShown = want ? spoken.some((t) => t.trim() === want.text.trim()) : true;
  if (!agree) hudMismatch += 1;
  if (want && !lineShown) textMissing += 1;
  rows.push({
    file,
    frame: beat.frame,
    beat: beat.beat,
    key: beat.key,
    lag,
    predicted: { stage: beat.stage, line: beat.line, z: beat.z },
    HUD: render,
    agree,
    lineShown,
    drawn: texts,
  });
}

const perFrameExposure = new Map((manifest.exposure?.frames ?? []).map((f) => [f.file, f.exposure]));
const result = {
  route,
  stills: rows.length,
  hudMismatch,
  textMissing,
  exposure: manifest.exposure?.exposure ?? null,
  frames: rows.map((r) => ({ ...r, exposure: r.file ? perFrameExposure.get(r.file) ?? null : null })),
};
writeFileSync(join(project, `docs/verify/${route}-check.json`), JSON.stringify(result, null, 1) + "\n");

console.log(`${route}: ${rows.length} stills, ${hudMismatch} HUD mismatches, ${textMissing} lines not drawn`);
console.log(`exposure ${JSON.stringify(result.exposure)}`);
for (const r of rows) {
  if (!r.agree || !r.lineShown) {
    console.log(`  MISMATCH ${r.file} ${r.beat} f${r.frame} predicted ${JSON.stringify(r.predicted)} HUD ${JSON.stringify(r.HUD)} lineShown ${r.lineShown}`);
  }
}
