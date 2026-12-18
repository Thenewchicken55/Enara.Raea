// The whole game, folded in Node, one route at a time: the forest walk into a light (components/limp-game.tsx), the
// junction's hold (components/entry.tsx), then the chapter that light opened (components/path1-route.tsx,
// path2-route.tsx, path3-route.tsx) frame by frame with an autopilot, and the frame every beat lands on.
//
// It writes the two things a live play needs: the `raea play --input-script` file (absolute frames, one entry a frame)
// and the beat list a snapshot is taken against. Nothing is re-implemented: each fold is cut out of the component the
// game ships and imported, so the beats printed here are the frames the player folds.
//
//   node tools/verify/playfold.mjs --route idol   --out ../../logs/verify
//   node tools/verify/playfold.mjs --route babel
//   node tools/verify/playfold.mjs --route monastery
//
// The route's input is what a person does: walk on, answer every prompt, say every line, and at the idol refuse so the
// walk goes on to the church (so Path 1 ends on "The Church", never the covenant).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadForestFold } from "./fold.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");
const FPS = 60;

// ---------------------------------------------------------------------------------------------------------------
// Cutting the pure fold out of a component (no JSX, no `raea` import below the markers), plus the pure constants
// the fold reads from a drawing module.
// ---------------------------------------------------------------------------------------------------------------
function cut(file, from, to) {
  const text = readFileSync(join(project, file), "utf8");
  const start = text.indexOf(from);
  const end = text.indexOf(to);
  if (start < 0 || end < 0 || end <= start) throw new Error(`cut(${file}): no ${JSON.stringify(from)}…${JSON.stringify(to)}`);
  return text.slice(start, end);
}

function writeModule(name, body) {
  const out = join(here, `.fold-${name}.ts`);
  writeFileSync(out, body);
  return out;
}

async function importFresh(path) {
  return import(`${pathToFileURL(path).href}?v=${Date.now()}-${Math.random()}`);
}

/** babel-town's and monastery's pure heads: every number and function the folds read, no meshes. */
async function loadBabelTown() {
  const body = cut("components/babel-town.tsx", "const tex = (set: string, name: string)", "export interface BabelPose");
  const names = [...body.matchAll(/export (?:const|function|interface|type) ([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1]);
  const prelude = 'import { seed } from "../../components/trail.ts";\nconst staticFile = (p: string) => p;\n';
  const out = writeModule("babel-town", `${prelude}${body}\nexport const __names = ${JSON.stringify(names)};\n`);
  return { mod: await importFresh(out), names };
}

async function loadMonastery() {
  const body = cut("components/monastery.tsx", "export type Tier", "export const TIERS");
  const names = [...body.matchAll(/export (?:const|function|interface|type) ([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1]);
  const prelude = 'import { seed } from "../../components/trail.ts";\nconst staticFile = (p: string) => p;\n';
  const out = writeModule("monastery", `${prelude}${body}\nexport const __names = ${JSON.stringify(names)};\n`);
  return { mod: await importFresh(out), names };
}

const valueList = (names) => names.filter((n) => !/^[A-Z][A-Za-z]*$/.test(n) || true).join(", ");

/** The three chapters. Each names its file, its pure region, the exports the harness needs, and the modules its fold
 *  reads (imported here, because the cut text has lost its own import lines). */
async function loadChapter(which) {
  if (which === "idol") {
    // path1-save.ts is a thin wrapper over game-save.ts with an extensionless import; Node needs the extension
    const save = readFileSync(join(project, "components/path1-save.ts"), "utf8").replace('from "./game-save"', 'from "../../components/game-save.ts"');
    writeFileSync(join(here, ".fold-p1-save.ts"), save);
    const body = cut("components/path1-route.tsx", "const FPS = 60;", "// ===== end of the pure fold =====");
    const out = writeModule(
      "path1",
      [
        'import { savingEnabled, bootLine as sharedBootLine } from "../../components/game-save.ts";',
        'import { clearPath1, readPath1, writePath1 } from "./.fold-p1-save.ts";',
        body,
        "export { step, LINES, fresh, INITIAL, pageText, DECKS, hold };",
        "",
      ].join("\n"),
    );
    return importFresh(out);
  }
  if (which === "babel") {
    const town = await loadBabelTown();
    const body = cut("components/path2-route.tsx", "const WALK = 3.3;", "function Faces()");
    const out = writeModule(
      "path2",
      [
        "const FPS = 60;",
        `import * as __town from "./.fold-babel-town.ts";`,
        `const { ${valueList(town.names)} } = __town;`,
        'import { LINES, OPTIONS, RESULTS, FLAGS, KING, BABBLE, BABBLE_FRAMES } from "../../components/path2-lines.ts";',
        'import { bootLine, loadSave, writeSave } from "../../components/game-save.ts";',
        body,
        "export { fresh, LINES, hold, OPTIONS, RESULTS, FLAGS };",
        "",
      ].join("\n"),
    );
    return importFresh(out);
  }
  if (which === "monastery") {
    const mon = await loadMonastery();
    const body = cut("components/path3-route.tsx", "const LINES = {", "function Faces()");
    const out = writeModule(
      "path3",
      [
        "const FPS = 60;",
        `import * as __mon from "./.fold-monastery.ts";`,
        `const { ${valueList(mon.names)} } = __mon;`,
        'import { bootLine as sharedBootLine, loadSave, savingEnabled, writeSave } from "../../components/game-save.ts";',
        'export type Tier = "low" | "medium" | "high";',
        'export type Wall = "open" | "godot";',
        body,
        "export { LINES, fresh, hold, KEYS, GATE_TRIGGER_Z };",
        "",
      ].join("\n"),
    );
    return importFresh(out);
  }
  if (which === "ending") {
    const body = cut("components/ending-route.tsx", "export const FPS = 60;", "function Faces()");
    const out = writeModule(
      "ending",
      [
        'import { LINES, OPTIONS, ANSWER_FLAGS, denialKey, denialPath, rememberedKeys, resolutionKeys, scene } from "../../components/ending-lines.ts";',
        'import { bootLine, clearSave, loadSave, savingEnabled } from "../../components/game-save.ts";',
        body,
        "",
      ].join("\n"),
    );
    return importFresh(out);
  }
  throw new Error(`loadChapter(${which})`);
}

// ---------------------------------------------------------------------------------------------------------------
// The autopilot. One policy per chapter, but the same shape: answer a menu, press a key the room asks for, say every
// line, and walk wherever the beat says walking is possible.
// ---------------------------------------------------------------------------------------------------------------
const BEATS_P1 = {
  1: "angel", 2: "devil", 3: "idol", 4: "covenant", 5: "montage", 6: "walk", 7: "woman", 8: "noose",
  9: "church", 10: "nave", 11: "abbot", 12: "phone", 13: "card",
};
const BEATS_P2 = { 1: "town", 2: "climb", 3: "summit", 4: "punishment", 5: "glide", 6: "landing" };
const BEATS_P3 = { 1: "trail", 2: "court", 3: "nave", 4: "psalm", 5: "dawn", 6: "exit" };

function driveChapter(which, fold, max = 60000, boot = null) {
  const s0 = which === "ending" ? fold.initialGame(boot.choice, boot.flags, "save") : which === "monastery" ? fold.initialFor("open") : fold.fresh();
  let s = s0;
  const script = [];
  const beats = [];
  const lines = [];
  let menuOpenedAt = -1;
  let lineStart = 0;
  let lastPhase = s.phase;
  let lastBeat = s.beat ?? "";
  let lastLine = null;
  let pressedRecently = -999;
  let done = false;

  for (let frame = 0; frame < max; frame++) {
    const keys = [];
    const sinceLine = frame - lineStart;
    // a line is finished a beat before its hold ends: a person who has read it, not a mash
    const until = which === "idol" ? s.subtitle?.until : s.line?.until;
    const read = typeof until === "number" && frame >= until - 30;
    const tap = (k) => {
      if (frame - pressedRecently < 6) return;
      keys.push(k);
      pressedRecently = frame;
    };

    if (which === "idol") {
      if (s.choicePrompt) {
        if (menuOpenedAt < 0) menuOpenedAt = frame;
        if (frame - menuOpenedAt > 90) {
          // the idol: 3 — refuse, so the walk goes on to the church; the Devil: 3 — cross yourself
          tap(s.beat === "ask" && s.choicePrompt.id === "idol_ask" ? "3" : s.choicePrompt.id === "idol_followup" ? "1" : "3");
        }
      } else {
        menuOpenedAt = -1;
      }
      if (s.prompt && s.prompt.age > 10) tap(s.prompt.key.toLowerCase());
      const frozenBeat = s.freeze && !s.subtitle && !s.choicePrompt && !s.prompt;
      if (frozenBeat) tap("e");
      if (s.subtitle && read) tap("e");
      const canWalk = !s.freeze && !s.prompt && !s.choicePrompt && s.phase !== 5 && s.phase !== 13;
      if (canWalk) keys.unshift("w");
      if (s.phase === 13) done = true;
    } else if (which === "babel") {
      if (s.ask) {
        if (menuOpenedAt < 0) menuOpenedAt = frame;
        if (frame - menuOpenedAt > 90) tap("1");
      } else menuOpenedAt = -1;
      if (s.line && read) tap("e");
      if (!s.frozen && !s.ask && s.beat !== "card" && s.settle <= 0) keys.unshift("w");
      if (s.beat === "card") done = true;
    } else if (which === "ending") {
      // the question waits for a digit; the three answers are the only thing a key does here
      if (s.ask && s.ask.picked === null) {
        if (menuOpenedAt < 0) menuOpenedAt = frame;
        if (frame - menuOpenedAt > 120) tap("1");
      } else menuOpenedAt = -1;
      if (s.line && read) tap("e");
      if (s.closing) done = true;
    } else if (which === "monastery") {
      if (s.ask) {
        if (menuOpenedAt < 0) menuOpenedAt = frame;
        if (frame - menuOpenedAt > 90) tap("1");
      } else menuOpenedAt = -1;
      if (s.prompt && s.prompt.age > 10) tap(s.prompt.key.toLowerCase());
      if (s.ui) tap("e");
      if (s.line && read) tap("e");
      // after the psalm he walks back out through the nave to the door; nowhere else does he walk backwards
      const back = s.phase === 6 && s.beat === "exit" && Math.abs(s.z + 180.8) > 1.0;
      if (back) keys.unshift("s");
      else if (!s.frozen && !s.ask && !(s.phase === 6 && s.beat === "exit")) keys.unshift("w");
      if (s.beat === "exit" && s.endT >= 0) done = true;
    }
    s = fold.step(s, { keys, pointer: null }, frame);
    script.push({ frame, keys });
    const cur = s.subtitle?.id ?? s.line?.key ?? null;
    if (cur !== lastLine) {
      lineStart = frame;
      lastLine = cur;
      if (cur) lines.push({ frame, key: cur, text: (s.subtitle?.text ?? fold.LINES?.[cur]?.text ?? "").slice(0, 80) });
    }
    const stageMove = which === "ending" ? s.i !== lastPhase : s.phase !== lastPhase;
    const beatMove = which === "ending" ? false : (s.beat ?? "") !== lastBeat;
    if (stageMove || beatMove) {
      beats.push({
        frame,
        at: Number((frame / FPS).toFixed(2)),
        phase: which === "ending" ? s.i : s.phase,
        beat: which === "ending" ? (s.closing ? "close" : String(fold.stagesFor(s.flags)[s.i]?.kind ?? "")) : s.beat ?? "",
        phaseName: which === "ending" ? `ending ${s.i}` : (which === "idol" ? BEATS_P1 : which === "babel" ? BEATS_P2 : BEATS_P3)[s.phase] ?? "?",
        z: Number((s.z ?? 0).toFixed(1)),
        x: Number((s.x ?? 0).toFixed(1)),
        y: Number((s.y ?? 0).toFixed(1)),
        line: s.subtitle?.id ?? s.line?.key ?? null,
        flags: Object.keys(s.flags ?? {}),
      });
      lastPhase = which === "ending" ? s.i : s.phase;
      lastBeat = s.beat ?? "";
    }
    if (done) break;
  }
  return { s, script, beats, lines, frames: script.length, done };
}

// ---------------------------------------------------------------------------------------------------------------
// The forest, into one light, then the junction's hold, then the chapter: one absolute-frame script.
// ---------------------------------------------------------------------------------------------------------------
const FOREST_LIGHT = { idol: "idol", babel: "babel", monastery: "monastery" };

function driveForest(light, HOLD) {
  const { start, step, FORK_LIGHTS, FORK_Z } = forestFold;
  const target = FORK_LIGHTS.find((l) => l.id === light);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let s = start();
  const script = [];
  const marks = [];
  let taken = null;
  let lastPhase = s.phase;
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
    script.push({ frame, keys });
    if (s.phase !== prev.phase) {
      marks.push({ frame, phase: prev.phase, to: s.phase, z: Number(s.z.toFixed(2)), prayer: s.prayer, healed: s.healed });
      lastPhase = s.phase;
    }
    if (s.phase === 5 && taken === null) {
      taken = frame;
      marks.push({ frame, light: s.choice, z: Number(s.z.toFixed(2)) });
      break;
    }
  }
  if (taken === null) throw new Error(`the forest never reached the ${light} light (phase ${lastPhase})`);
  return { taken, marks, script };
}

let forestFold;
const args = process.argv.slice(2);
const which = args.includes("--route") ? args[args.indexOf("--route") + 1] : "idol";
const outDir = resolve(args.includes("--out") ? args[args.indexOf("--out") + 1] : join(project, "out/entry"));
mkdirSync(outDir, { recursive: true });

const arg = (name, dflt) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : dflt);
const HOLD = 60 * 7;
const route = await loadChapter(which);
const endingBoot = which === "ending" ? { choice: arg("choice", "babel"), flags: Object.fromEntries(arg("flags", "gave_alms_babel,demanded_flint_babel,cheered_babel_king").split(",").filter(Boolean).map((f) => [f, true])) } : null;
forestFold = which === "ending" ? null : await loadForestFold();
const forest = which === "ending" ? { taken: 0, marks: [], script: [] } : driveForest(which, HOLD);
const chapter = driveChapter(which, route, 60000, endingBoot);
const from = which === "ending" ? 0 : forest.taken + HOLD;

// the whole script: the forest's own keys, nothing over the hold, then the chapter's keys shifted by `from`
const all = new Map();
for (const { frame, keys } of forest.script) all.set(frame, keys);
for (let f = forest.taken + 1; f < from; f++) all.set(f, []);
if (which === "ending") for (let f = 0; f < from; f++) all.set(f, []);
for (const { frame, keys } of chapter.script) all.set(from + frame, keys);
const tag = which === "ending" ? `ending-${arg("choice", "babel")}` : which;
const scriptFile = join(outDir, `play-${tag}-script.json`);
let maxFrame = 0;
const script = {};
for (const [f, keys] of [...all].sort((a, b) => a[0] - b[0])) {
  script[f] = keys;
  if (keys.length) maxFrame = Math.max(maxFrame, f);
}
writeFileSync(scriptFile, JSON.stringify(script));
// the chapter alone, from its own frame 0: what a 60 s windowed cost run of compositions/pathN.tsx replays
const chapterScript = {};
for (const { frame, keys } of chapter.script) chapterScript[frame] = keys;
const chapterFile = join(outDir, `chapter-${which}-script.json`);
writeFileSync(chapterFile, JSON.stringify(chapterScript));

const beats = chapter.beats.map((b) => ({ ...b, absFrame: from + b.frame, absAt: Number(((from + b.frame) / FPS).toFixed(2)) }));
const lines = chapter.lines.map((l) => ({ ...l, absFrame: from + l.frame }));
const report = {
  route: which,
  forest: { taken: forest.taken, at: Number((forest.taken / FPS).toFixed(2)), marks: forest.marks, hold: HOLD },
  chapterFrom: { frame: from, at: Number((from / FPS).toFixed(2)) },
  chapter: { frames: chapter.frames, done: chapter.done, phase: chapter.s.phase, beat: chapter.s.beat ?? "", z: Number((chapter.s.z ?? 0).toFixed(1)), y: Number((chapter.s.y ?? 0).toFixed(1)) },
  beats,
  lines,
  script: scriptFile,
  lastKeyFrame: maxFrame,
  seconds: Number(((maxFrame + 60) / FPS).toFixed(2)),
};
const jsonFile = join(outDir, `play-${tag}-beats.json`);
writeFileSync(jsonFile, JSON.stringify(report, null, 1) + "\n");
console.log(
  JSON.stringify({
    route: which,
    lightTaken: forest.taken,
    boot: endingBoot,
    chapterFrom: from,
    chapterFrames: chapter.frames,
    done: chapter.done,
    ended: `${chapter.s.phase}/${chapter.s.beat ?? ""}`,
    beats: beats.length,
    lines: lines.length,
    seconds: report.seconds,
    script: scriptFile,
    report: jsonFile,
  }),
);
