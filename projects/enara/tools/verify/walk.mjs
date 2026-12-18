// Verification harness for Path 1: walks the shipped route(s) with the composition's own step function and writes
// (a) a raea input fixture, (b) a per-frame trace, (c) the beat list a render turns into stills.
//
// The fold is not re-implemented here. walk.mjs cuts the pure part out of compositions/path1.tsx (constants, LINES,
// the step function) and imports it, so the frames this prints are the frames the renderer will fold. If the
// composition changes, extract() either follows it or throws.
//
//   node tools/verify/walk.mjs --route church-refuse --out ../verify
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");
const SRC = join(project, "compositions/path1.tsx");

const STAGE_NAMES = {
  1: "angel-approach", 2: "angel", 3: "devil-approach", 4: "devil-intro", 5: "devil-menu",
  6: "devil-craft", 7: "devil-snares", 8: "devil-blessing", 9: "devil-reveal", 10: "devil-aftermath",
  11: "idol-approach", 12: "idol-intro", 13: "idol-menu", 14: "idol-what", 15: "idol-want",
  16: "idol-refuse", 17: "idol-prayer", 18: "walk-away", 19: "covenant-lines", 20: "sigil",
  21: "covenant-card", 22: "companion-plea", 23: "companion-walk", 24: "woman", 25: "vision-note",
  26: "attic", 27: "attic-prompt", 28: "attic-free", 29: "church-approach", 30: "church-arrival",
  31: "church-walk-to-door", 32: "church-door", 33: "nave-inside", 34: "nave-approach", 35: "icon",
  36: "icon-prayer", 37: "abbot", 38: "phone", 39: "card",
};

/** Stages where the world lets the player walk (the composition's own `allowed` list, inverted). */
const WALK_STAGES = new Set([1, 3, 11, 18, 23, 29, 31, 34]);
/** Stages that only a digit leaves. */
const MENU_STAGES = new Set([5, 13, 25]);
/** Stages where E/SPACE advances a line. */
const ADVANCE_STAGES = new Set([4, 6, 7, 8, 12, 14, 15, 16, 17, 19, 22, 24, 27, 28, 30, 32, 33, 35, 36, 37, 38]);

function extract() {
  const text = readFileSync(SRC, "utf8");
  const start = text.indexOf("const FPS = 60;");
  const endMarker = "  return { ...s, x, z, yaw, angel, line, subtitle, fade, stage, eventAt, footfall, angelAt, prayerAt, prevKeys: keys };\n}";
  const end = text.indexOf(endMarker);
  if (start < 0 || end < 0) throw new Error("extract(): path1.tsx no longer has the shape the harness expects");
  const body = text.slice(start, end + endMarker.length);
  const names = [
    "step", "LINES", "INITIAL", "ANGEL_Z", "DEVIL_Z", "BAAL_X", "BAAL_Z", "COMPANION_Z", "WOMAN_Z",
    "CHURCH_ARRIVAL_Z", "CHURCH_DOOR_Z", "CHURCH_ICON_Z", "CORRIDOR_END", "LINE_FRAMES", "SNARE_LINES",
    "DEVIL_INTRO", "DEVIL_CRAFT", "WALK",
  ];
  const mod = `${body}\nexport { ${names.join(", ")} };\n`;
  const out = join(here, ".fold-path1.ts");
  writeFileSync(out, mod);
  return import(`${pathToFileURL(out).href}?v=${Date.now()}`);
}

/** The routes. Each is the same walk; only the menu picks differ. */
const ROUTES = {
  "church-refuse": { devil: ["1", "2", "3"], idol: ["1", "2", "3"], attic: "1", note: "ask both, refuse at the idol, continue the vision" },
  "church-prayer": { devil: ["3"], idol: ["4"], attic: "2", note: "cross yourself at the Devil, say the prayer at the idol, skip the vision" },
  "church-leave": { devil: ["3"], idol: ["5"], attic: "1", note: "leave Baal without a word" },
  "covenant": { devil: ["1", "3"], idol: ["6"], attic: null, note: "worship Baal and take the covenant" },
};

function drive(fold, route) {
  const { step, INITIAL } = fold;
  let s = INITIAL;
  const frames = [];
  const sparse = [];
  const beats = [];
  const devilQueue = [...route.devil];
  const idolQueue = [...route.idol];
  let tapKey = null;
  let tapFrames = 0;
  let lastTap = -999;
  let lastStage = s.stage;
  let lastKey = null;
  let menuEntry = -999;
  let lineStart = 0;
  let frozenWalk = { stage: null, dz: 0 };
  const MAX = 60000;

  for (let frame = 0; frame < MAX; frame++) {
    const keys = [];
    let walk = false;
    if (WALK_STAGES.has(s.stage)) {
      walk = true;
    }
    // a menu pick: one frame of the digit, then released. Nothing is tapped on the frame a beat opens: a person reads
    // the first line before answering it, and a still of that frame would otherwise catch the next line already up.
    const sinceLine = frame - lineStart;
    if (MENU_STAGES.has(s.stage) && tapFrames === 0 && frame - lastTap >= 24 && sinceLine >= 60) {
      let pick = null;
      if (s.stage === 5 && devilQueue.length) pick = devilQueue.shift();
      else if (s.stage === 13 && idolQueue.length) pick = idolQueue.shift();
      else if (s.stage === 25 && route.attic) pick = route.attic;
      if (pick) {
        tapKey = pick;
        tapFrames = 2;
        lastTap = frame;
      }
    } else if (ADVANCE_STAGES.has(s.stage) && tapFrames === 0 && sinceLine >= 75) {
      tapKey = "e";
      tapFrames = 2;
      lastTap = frame;
    }
    if (walk) keys.push("w");
    if (tapFrames > 0) {
      keys.push(tapKey);
      tapFrames -= 1;
    }
    const input = { keys, pointer: null };
    const prev = s;
    s = step(s, input, frame);
    if (s.stage !== prev.stage || (s.subtitle?.key ?? null) !== (prev.subtitle?.key ?? null)) lineStart = frame;
    frames.push({ frame, keys, stage: s.stage, line: s.line, z: s.z, x: s.x, key: s.subtitle ? s.subtitle.key : null, until: s.subtitle ? s.subtitle.until : null });

    // sparse fixture: a frame is written when the held keys change
    const held = keys.join("+");
    const lastHeld = sparse.length ? sparse[sparse.length - 1].held : null;
    if (held !== lastHeld) sparse.push({ frame, held, keys });

    if (s.stage !== lastStage) {
      beats.push({
        beat: `${STAGE_NAMES[prev.stage] ?? prev.stage}->${STAGE_NAMES[s.stage] ?? s.stage}`,
        kind: "stage",
        stage: s.stage,
        frame,
        z: Number(s.z.toFixed(2)),
        x: Number(s.x.toFixed(2)),
        line: s.line,
        key: s.subtitle ? s.subtitle.key : null,
      });
      if (MENU_STAGES.has(s.stage)) menuEntry = frame;
      lastStage = s.stage;
      lastKey = null;
    }
    const key = s.subtitle ? s.subtitle.key : null;
    if (key && key !== lastKey) {
      lastKey = key;
    }
    // freeze audit: metres moved on a frame where the composition still lets the player walk inside a menu
    if (MENU_STAGES.has(s.stage)) {
      const dz = Math.abs(s.z - prev.z);
      if (dz > 0) {
        if (frozenWalk.stage !== s.stage) frozenWalk = { stage: s.stage, dz: 0, frames: 0, from: prev.z, to: s.z };
        frozenWalk.dz += dz;
        frozenWalk.frames += 1;
        frozenWalk.to = s.z;
      }
    }
    if (s.stage === 39 || s.stage === 21) {
      // the card: hold it long enough to render, then stop
      if (frame - (beats.filter((b) => b.stage === s.stage).pop()?.frame ?? frame) > 260) break;
    }
  }
  return { frames, sparse, beats, frozenWalk };
}

/** Stills: one per line run, one per menu, one at every walk-stage entry. */
function planStills(frames) {
  const runs = [];
  let cur = null;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const id = `${f.stage}:${f.key ?? "-"}`;
    if (!cur || cur.id !== id) {
      cur = { id, from: i, to: i, stage: f.stage, key: f.key };
      runs.push(cur);
    } else cur.to = i;
  }
  const seen = new Set();
  return runs.filter((r) => {
    const id = `${r.stage}:${r.key ?? "-"}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).map((r) => {
    const at = Math.min(r.to, Math.max(r.from + 45, 100));
    const g = frames[at];
    const near = frames.slice(Math.max(0, at - 2), Math.min(frames.length, at + 3)).map((f) => ({ frame: f.frame, stage: f.stage, line: f.line, z: Number(f.z.toFixed(2)), key: f.key }));
    return {
      beat: `${String(g.stage).padStart(2, "0")}-${STAGE_NAMES[g.stage] ?? g.stage}${g.key ? `-${g.key}` : ""}`,
      frame: at,
      stage: g.stage,
      line: g.line,
      z: Number(g.z.toFixed(2)),
      key: g.key,
      near,
    };
  });
}

const args = process.argv.slice(2);
const routeName = args[args.indexOf("--route") + 1];
const outDir = resolve(project, args.includes("--out") ? args[args.indexOf("--out") + 1] : "docs/verify");
const route = ROUTES[routeName];
if (!route) throw new Error(`unknown route ${routeName}; have ${Object.keys(ROUTES).join(", ")}`);
const fold = await extract();
const { frames, sparse, beats, frozenWalk } = drive(fold, route);

mkdirSync(outDir, { recursive: true });
// full per-frame fixture: one entry per composition frame, the shape docs/path1-render-input.json already uses.
// (A sparse file is not read by `raea render --input` in 0.1.16 - see docs/VERIFICATION.md.)
const fixture = {};
for (const f of frames) fixture[f.frame] = { keys: f.keys };
writeFileSync(join(outDir, `${routeName}-input.json`), JSON.stringify(fixture) + "\n");
const stills = planStills(frames);
writeFileSync(join(outDir, `${routeName}-trace.json`), JSON.stringify({ route: routeName, note: route.note, frames: frames.length, beats, stills, frozenWalk }, null, 1) + "\n");

const summary = {
  route: routeName,
  note: route.note,
  frames: frames.length,
  seconds: Number((frames.length / 60).toFixed(1)),
  sparseFrames: sparse.length,
  stills: stills.length,
  lastZ: Number(frames[frames.length - 1].z.toFixed(1)),
  lastStage: frames[frames.length - 1].stage,
  frozenWalk,
  beats: beats.map((b) => `${b.frame} ${b.beat} z${b.z}`),
  stillFrames: stills.map((s) => s.frame),
};
console.log(JSON.stringify(summary, null, 1));
