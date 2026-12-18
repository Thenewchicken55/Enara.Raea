// Verification harness for Path 1: walks the shipped route(s) with the composition's own step function and writes
// (a) a raea input fixture, (b) a per-frame trace, (c) the beat list a render turns into stills, and (d) the state the
// Ending seam reads.
//
// The fold is not re-implemented here. walk.mjs cuts the pure part out of compositions/path1.tsx (between its two
// `===== pure fold =====` markers: constants, LINES, the decks, `step`) and imports it, so the frames this prints are
// the frames the renderer will fold. If the composition changes shape, extract() throws rather than lying.
//
//   node tools/verify/walk.mjs --route church-refuse --out docs/verify
//
// Endings: PASS/FAIL on the keys handoffs/path1-content.md §1.2 and §5.5 say the Ending chapter reads. Exits non-zero
// when one is missing, so this is usable as a gate.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");
const SRC = join(project, "components/path1-route.tsx");

const START = "// ===== the pure fold";
const END = "// ===== end of the pure fold =====";

const PHASE_NAMES = {
  1: "angel", 2: "devil", 3: "idol", 4: "covenant", 5: "montage", 6: "walk", 7: "woman",
  8: "noose", 9: "church", 10: "nave", 11: "abbot", 12: "phone", 13: "card",
};

/** What the Ending chapter reads (§1.2, §5.5) — the gate this harness enforces. */
const ENDING_KEYS = ["route", "ending", "prayerLocked", "flags.took_easy_path", "flags.prayed_before_idol", "flags.shook_head_at_baal", "flags.survived_noose_vision", "flags.prayed_before_icon", "flags.abbot_helped", "flags.called_for_help"];

function extract() {
  const text = readFileSync(SRC, "utf8");
  const a = text.indexOf(START);
  const b = text.indexOf(END);
  if (a < 0 || b < 0 || b < a) throw new Error("extract(): path1.tsx no longer has the two `===== pure fold =====` markers");
  const body = text.slice(a, b);
  const names = ["step", "INITIAL", "LINES", "HOLD", "MENUS", "DECKS", "fresh", "resume", "ANGEL_Z", "DEVIL_Z", "BAAL_Z", "COMPANION_Z", "WOMAN_Z", "CHURCH_ARRIVAL_Z", "CHURCH_DOOR_Z", "CHURCH_ICON_Z", "BOW_FRAMES", "PRAYER_FRAMES", "STUMBLE_FRAMES", "REOFFER_FRAMES", "WALK", "CORRIDOR_END"];
  const mod = `${body}\nexport { ${names.join(", ")} };\n`;
  const out = join(here, ".fold-path1.ts");
  writeFileSync(out, mod);
  return import(`${pathToFileURL(out).href}?v=${Date.now()}`);
}

/**
 * The routes. Each is the same walk; only the picks, the prayer press and the bow differ.
 *   devil/idol: the digit to tap at each menu, in order (a queue)
 *   prayer:     "hit" presses E inside the window, "miss" lets it run out (→ stumble, re-offer)
 *   bow:        "hold" holds S for the full 144 frames, "back" lets go at 60 and takes the menu back
 *   attic:      "1"/"2" — kept for compatibility with the old routes; the note card is gone (it was not the spec's)
 */
const ROUTES = {
  "church-refuse": { devil: ["1", "2", "3"], idol: ["1", "2", "3"], prayer: "hit", attic: "1", note: "ask both of Baal, refuse, continue the vision" },
  "church-prayer": { devil: ["5"], idol: ["4"], prayer: "hit", attic: "1", note: "cross yourself at the Devil, say the prayer at Baal, through the vision" },
  "church-leave": { devil: ["6"], idol: ["5"], prayer: "hit", attic: "1", note: "leave Baal without a word" },
  "church-miss": { devil: ["4"], idol: ["4"], prayer: "miss", attic: "1", note: "miss the prayer press, stumble, and take the offer when it comes back" },
  covenant: { devil: ["1", "3"], idol: ["6"], prayer: "hit", attic: null, bow: "hold", note: "worship Baal, hold the bow to 144 frames, take the covenant" },
  "covenant-back": { devil: ["3"], idol: ["6", "5"], prayer: "hit", attic: null, bow: "back", note: "start the bow, let go at 60 frames, take the menu back, leave" },
};

function drive(fold, route) {
  const { step, INITIAL } = fold;
  let s = structuredClone(INITIAL);
  const frames = [];
  const beats = [];
  const devilQueue = [...route.devil];
  const idolQueue = [...route.idol];
  let tap = null;
  let tapFrames = 0;
  let sinceKey = -999;
  let lineStart = 0;
  let lastPhaseBeat = "";
  let frozenWalk = { phase: null, dz: 0 };
  let prayerMissed = false;
  let offers = 0;
  let released = false;
  let misses = 0;
  let atCard = null;
  let restarted = false;
  const MAX = 60000;

  for (let frame = 0; frame < MAX; frame++) {
    const keys = [];
    const sinceLine = frame - lineStart;
    const canWalk = !s.freeze && !s.prompt && !s.choicePrompt && s.phase !== 5 && s.phase !== 13;
    if (canWalk) keys.push("w");
    // a player holds the road: after the angel's soft turn the lane is off-heading, and nobody walks into the trees
    if (canWalk && s.x > 0.35) keys.push("a");
    else if (canWalk && s.x < -0.35) keys.push("d");

    // a tap is one or two frames of a key, never repeated faster than 20 frames
    const tapNow = (key) => {
      if (frame - sinceKey < 18) return;
      tap = key;
      tapFrames = 2;
      sinceKey = frame;
    };
    if (s.choicePrompt && tapFrames === 0 && sinceLine >= 45) {
      const queue = s.choicePrompt.id === "devil_ask" ? devilQueue : idolQueue;
      const digit = queue.shift();
      if (digit) tapNow(digit);
    } else if (s.prompt) {
      // the press: "hit" takes it 12 frames in; "miss" lets the first offer run out (→ stumble) and takes the second
      const offer = s.prompt.age;
      if (offer === 1) offers += 1;
      if ((route.prayer === "hit" || offers > 1) && offer >= 12 && tapFrames === 0) tapNow("e");
    } else if (s.beat === "bow" && route.bow === "hold") {
      keys.push("s");
    } else if (s.beat === "bow" && route.bow === "back") {
      if (released) tapFrames = 0;
      else if (s.bow >= 60) released = true;
      else keys.push("s");
    } else if (s.subtitle && sinceLine >= 40 && tapFrames === 0) {
      tapNow("e");
    } else if (interactable(s) && tapFrames === 0) {
      tapNow("e");
    }
    // the card holds, then its press starts a fresh Path 1 (§2.4) — recorded, then the walk ends
    if (!atCard && s.phase === 13) atCard = structuredClone(s);
    if (atCard && s.phase === 13 && frame - s.endT > 200 && tapFrames === 0) tapNow("Enter");
    if (atCard && s.phase === 1) {
      restarted = true;
      break;
    }
    if (tapFrames > 0) {
      keys.push(tap);
      tapFrames -= 1;
    }

    const input = { keys, pointer: null };
    const prev = s;
    s = step(s, input, frame);
    if (s.phase !== prev.phase || s.beat !== prev.beat || (s.subtitle?.id ?? null) !== (prev.subtitle?.id ?? null)) lineStart = frame;
    if (s.misses > misses) {
      misses = s.misses;
      prayerMissed = true;
    }
    frames.push({ frame, keys, phase: s.phase, beat: s.beat, line: s.p1.line, z: Number(s.z.toFixed(2)), x: Number(s.x.toFixed(2)), key: s.subtitle?.id ?? null, until: s.subtitle?.until ?? null, prompt: s.prompt ? s.prompt.age : null, menu: s.choicePrompt?.id ?? null, bow: s.bow, flags: Object.keys(s.flags).length });

    const mark = `${s.phase}:${s.beat}:${s.subtitle?.id ?? "-"}`;
    if (mark !== lastPhaseBeat) {
      beats.push({ mark, frame, phase: s.phase, phaseName: PHASE_NAMES[s.phase] ?? s.phase, beat: s.beat, z: Number(s.z.toFixed(2)), x: Number(s.x.toFixed(2)), key: s.subtitle?.id ?? null, menu: s.choicePrompt?.id ?? null, prompt: s.prompt ? s.prompt.age : null, bow: s.bow, flags: Object.keys(s.flags).sort().join(",") });
      lastPhaseBeat = mark;
    }
    // freeze audit: metres moved while a menu or the prayer press holds the player
    if (s.choicePrompt || s.prompt) {
      const dz = Math.abs(s.z - prev.z);
      if (dz > 0) {
        if (frozenWalk.phase !== s.phase) frozenWalk = { phase: s.phase, dz: 0, frames: 0, from: prev.z, to: s.z };
        frozenWalk.dz += dz;
        frozenWalk.frames += 1;
        frozenWalk.to = s.z;
      }
    }
  }
  return { s: atCard ?? s, frames, beats, frozenWalk, prayerMissed, restarted };
}

function interactable(s) {
  if (s.phase === 8 && (s.beat === "pull" || s.beat === "door")) return true;
  if (s.phase === 9 && s.beat === "door" && s.freeze) return true;
  if (s.phase === 10 && s.beat === "toIcon" && s.freeze) return true;
  if (s.phase === 10 && s.beat === "toLeave") return true;
  return false;
}

/** One still per beat run: the frame the renderer should draw for it. */
function planStills(frames) {
  const runs = [];
  let cur = null;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const id = `${f.phase}:${f.beat}:${f.key ?? "-"}:${f.menu ?? "-"}:${f.prompt === null ? "-" : "press"}`;
    if (!cur || cur.id !== id) {
      cur = { id, from: i, to: i, phase: f.phase, beat: f.beat, key: f.key };
      runs.push(cur);
    } else cur.to = i;
  }
  const seen = new Set();
  return runs
    .filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    })
    .map((r) => {
      const at = Math.min(r.to, Math.max(r.from + 40, 100));
      const g = frames[at];
      return { beat: `${String(g.phase).padStart(2, "0")}-${PHASE_NAMES[g.phase]}${g.beat ? `-${g.beat}` : ""}${g.key ? `-${g.key}` : ""}`, frame: at, phase: g.phase, beat: g.beat, key: g.key, z: g.z, menu: g.menu, prompt: g.prompt };
    });
}

function endingKeys(s) {
  const got = {
    route: s.route,
    ending: s.ending,
    prayerLocked: s.prayerLocked,
    "flags.took_easy_path": Boolean(s.flags.took_easy_path),
    "flags.prayed_before_idol": Boolean(s.flags.prayed_before_idol),
    "flags.shook_head_at_baal": Boolean(s.flags.shook_head_at_baal),
    "flags.survived_noose_vision": Boolean(s.flags.survived_noose_vision),
    "flags.prayed_before_icon": Boolean(s.flags.prayed_before_icon),
    "flags.abbot_helped": Boolean(s.flags.abbot_helped),
    "flags.called_for_help": Boolean(s.flags.called_for_help),
  };
  const present = ENDING_KEYS.filter((k) => (k === "route" ? got.route !== null : k === "ending" ? got.ending !== null : got[k] !== undefined));
  const missing = ENDING_KEYS.filter((k) => !(k in got));
  return { got, present, missing };
}

const args = process.argv.slice(2);
const routeName = args[args.indexOf("--route") + 1];
const outDir = resolve(project, args.includes("--out") ? args[args.indexOf("--out") + 1] : "docs/verify");
const route = ROUTES[routeName];
if (!route) throw new Error(`unknown route ${routeName}; have ${Object.keys(ROUTES).join(", ")}`);
const fold = await extract();
const { s, frames, beats, frozenWalk, prayerMissed, restarted } = drive(fold, route);

mkdirSync(outDir, { recursive: true });
const fixture = {};
for (const f of frames) fixture[f.frame] = { keys: f.keys };
writeFileSync(join(outDir, `${routeName}-input.json`), JSON.stringify(fixture) + "\n");
const stills = planStills(frames);
writeFileSync(join(outDir, `${routeName}-trace.json`), JSON.stringify({ route: routeName, note: route.note, frames: frames.length, beats, stills, frozenWalk, ending: endingKeys(s), state: { phase: s.phase, route: s.route, ending: s.ending, flags: s.flags, prayerLocked: s.prayerLocked } }, null, 1) + "\n");

const end = endingKeys(s);
const summary = {
  route: routeName,
  note: route.note,
  frames: frames.length,
  seconds: Number((frames.length / 60).toFixed(1)),
  stills: stills.length,
  lastPhase: `${s.phase} ${PHASE_NAMES[s.phase]}`,
  lastKey: s.subtitle?.id ?? null,
  prayerMissed,
  restarted,
  frozenWalk,
  ending: end.got,
  missing: end.missing,
  beats: beats.map((b) => `${b.frame} p${b.phase}/${b.beat}${b.key ? ` ${b.key}` : ""}${b.menu ? ` menu:${b.menu}` : ""}${b.prompt !== null ? ` press${b.prompt}` : ""} z${b.z}`),
  stillFrames: stills.map((x) => `${x.frame}:${x.beat}`),
};
console.log(JSON.stringify(summary, null, 1));
if (end.missing.length) {
  console.error(`FAIL: the Ending needs ${end.missing.join(", ")} and the state has no such key`);
  process.exit(1);
}
if (routeName === "covenant" && s.route !== "covenant") {
  console.error(`FAIL: the covenant route ended on route=${s.route}`);
  process.exit(1);
}
if (routeName.startsWith("church") && s.route !== "church") {
  console.error(`FAIL: the church route ended on route=${s.route}`);
  process.exit(1);
}
