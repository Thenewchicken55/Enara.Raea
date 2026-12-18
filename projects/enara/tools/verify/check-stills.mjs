// Reads what the engine says it drew on each beat still and holds it against what the route fold predicted.
//
// The render manifest records, per rendered frame, every string with its box: the debug HUD
// (`path1 phaseN BEAT lineM zX …`) and the subtitle. So a beat is checked twice over — the fold's prediction against
// the rendered HUD, and the drawn dialogue against compositions/path1.tsx's own line table.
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
const src = readFileSync(join(project, "components/path1-route.tsx"), "utf8");
const LINES = new Map();
for (const m of src.matchAll(/^\s+(p1[A-Za-z0-9]+):\s*\{\s*who:\s*"([^"]*)",\s*text:\s*"((?:[^"\\]|\\.)*)"\s*\},/gm)) LINES.set(m[1], { who: m[2], text: m[3] });
const files = readdirSync(stillDir).filter((f) => f.endsWith(".png"));
const frameOf = (f) => Number((f.match(/-f(\d+)\.png$/) ?? [])[1]);
const drawn = new Map(manifest.frames.map((f) => [f.frame, f]));
/** the composition's debug line: phase, beat, deck cursor, z (§2.1's scene numbers, not a stage list) */
const HUD = /^path1 phase(\d+) (\S*) line(\d+) z(-?\d+(?:\.\d+)?) route(\S+) flags(\S+) burn(\d+(?:\.\d+)?) eye(\d+(?:\.\d+)?)$/;

const rows = [];
let hudMismatch = 0;
let textMissing = 0;
for (const beat of trace.stills) {
  const file = files.find((f) => frameOf(f) === beat.frame) ?? null;
  const entry = drawn.get(beat.frame);
  const texts = (entry?.text ?? []).map((t) => t.text);
  const hud = texts.map((t) => t.match(HUD)).find(Boolean);
  const spoken = texts.filter((t) => !HUD.test(t));
  const render = hud ? { phase: Number(hud[1]), beat: hud[2], line: Number(hud[3]), z: Number(hud[4]), route: hud[5], flags: hud[6] } : null;
  // one frame of lag is the engine's own: frame N is drawn from the fold of 0…N−1
  const prev = trace.beats.filter((b) => b.frame <= beat.frame - 1).pop() ?? null;
  const cands = [{ phase: beat.phase, beat: beat.beat || "-", z: beat.z }, ...(prev ? [{ phase: prev.phase, beat: prev.beat || "-", z: prev.z }] : [])];
  const agree = Boolean(render) && cands.some((c) => render.phase === c.phase && render.beat === c.beat && Math.abs(render.z - Number(c.z.toFixed(1))) < 0.12);
  const wantKey = beat.key ?? prev?.key ?? null;
  const want = wantKey ? LINES.get(wantKey) : null;
  const lineShown = want ? spoken.some((t) => t.trim() === want.text.trim()) : true;
  if (!agree) hudMismatch += 1;
  if (want && !lineShown) textMissing += 1;
  rows.push({ file, frame: beat.frame, beat: beat.beat, key: beat.key, predicted: { phase: beat.phase, beat: beat.beat, z: beat.z }, HUD: render, agree, lineShown, drawn: texts });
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
  if (!r.agree || !r.lineShown) console.log(`  MISMATCH ${r.file} ${r.beat} f${r.frame} predicted ${JSON.stringify(r.predicted)} HUD ${JSON.stringify(r.HUD)} lineShown ${r.lineShown}`);
}
