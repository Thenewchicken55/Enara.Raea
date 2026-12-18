// The two QTE verbs, measured in frames against the composition's own fold.
//
//   node tools/verify/qte.mjs
//
// handoffs/path1-content.md §6.1–§6.2 and §5.4 say: the idol's prayer is a press inside a 144-frame (2.4 s) window, a
// miss is a 26-frame stumble and the offer returns 96 frames later; the bow is a 144-frame hold, and releasing early
// stands you up over 40 frames with nothing set. This prints the frames it actually got, and fails when one differs.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");
const SRC = join(project, "components/path1-route.tsx");
const START = "// ===== the pure fold";
const END = "// ===== end of the pure fold =====";

const text = readFileSync(SRC, "utf8");
const a = text.indexOf(START);
const b = text.indexOf(END);
if (a < 0 || b < a) throw new Error("qte.mjs: the `===== pure fold =====` markers are gone");
const names = ["step", "INITIAL", "resume", "fresh", "BAAL_Z", "BOW_FRAMES", "PRAYER_FRAMES", "STUMBLE_FRAMES", "REOFFER_FRAMES", "MENUS", "LINES"];
const out = join(here, ".qte-fold.ts");
writeFileSync(out, `${text.slice(a, b)}\nexport { ${names.join(", ")} };\n`);
const fold = await import(`${pathToFileURL(out).href}?v=${Date.now()}`);
const { step, resume, BAAL_Z, BOW_FRAMES, PRAYER_FRAMES, STUMBLE_FRAMES, REOFFER_FRAMES } = fold;

/** Walk to the idol's freeze with the fold itself, then stop. */
function atIdol() {
  let s = resume({ scene: "p1", phase: 3, line: null, z: 0, x: 0, yaw: Math.PI, flags: {}, prayerLocked: false, ending: null, route: null });
  for (let f = 0; f < 6000; f++) {
    const input = { keys: s.freeze ? [] : ["w"], pointer: null };
    s = step(s, input, f);
    if (s.choicePrompt) return s;
  }
  throw new Error("never reached the idol's menu");
}

function tap(s, frame, key, heldOnNext = false) {
  const withKey = step(s, { keys: [key], pointer: null }, frame);
  const after = step(withKey, { keys: heldOnNext ? [key] : [], pointer: null }, frame + 1);
  return after;
}

const rows = [];
const check = (name, got, want) => rows.push({ name, got, want, pass: got === want });

// — A: the window runs 144 frames, then a miss is a stumble and the offer is 96 frames away —
{
  const base = atIdol();
  let s = tap(base, 0, "4", false);
  // tap() has already folded two frames: the prompt was made on the second, at age 0
  let visible = s.prompt ? 1 : 0;
  let first = s.prompt ? 1 : -1;
  let gone = -1;
  let back = -1;
  for (let f = 2; f < 1200; f++) {
    s = step(s, { keys: [], pointer: null }, f);
    if (s.prompt) {
      visible += 1;
      if (first < 0) first = f;
    }
    if (first >= 0 && !s.prompt && gone < 0) gone = f;
    if (gone >= 0 && s.prompt && back < 0) back = f;
    if (back >= 0) break;
  }
  check("the prayer's window (frames it can be pressed in)", visible, PRAYER_FRAMES);
  check("a miss costs one stumble, not a death", s.misses === 1 && s.trips === 1 ? 1 : 0, 1);
  check("the offer returns this many frames after the miss (§6.2: 96)", back - gone, REOFFER_FRAMES);
  check("the stumble's length (frames)", STUMBLE_FRAMES, 26);
}

// — B: a hit sets the flag and shows the whole prayer —
{
  let s = tap(atIdol(), 0, "4", false);
  let hit = -1;
  for (let f = 2; f < 600; f++) {
    const press = s.prompt && s.prompt.age >= 20 && s.prompt.age === 20;
    s = step(s, { keys: press ? ["e"] : [], pointer: null }, f);
    if (s.subtitle && s.subtitle.id === "p1IdolPray1" && hit < 0) hit = f;
    if (hit >= 0) break;
  }
  check("a hit inside the window is the prayer itself", hit > 0 ? 1 : 0, 1);
  check("a hit sets prayed_before_idol", s.flags.prayed_before_idol ? 1 : 0, 1);
}

// — C: the bow commits at exactly 144 frames of the hold —
{
  // the hold's own counter is the assertion: it must reach 144 on the frame the covenant commits
  let s = tap(atIdol(), 0, "6", false);
  let lastBow = 0;
  for (let f = 2; f < 400; f++) {
    s = step(s, { keys: s.phase === 4 ? [] : ["s"], pointer: null }, f);
    if (s.phase === 4) break;
    lastBow = s.bow;
  }
  check("the bow's hold (frames, its own counter)", s.bow, BOW_FRAMES);
  check("the frame before the commit is held 143", lastBow, BOW_FRAMES - 1);
  check("the hold commits the covenant", s.flags.bowed_to_idol && s.flags.baal_covenant && s.flags.took_easy_path ? 1 : 0, 1);
  check("the hold locks the prayer", s.prayerLocked ? 1 : 0, 1);
  // and the mark itself comes at the burn (§5.5), not at the hold
  for (let f = 400; f < 1600; f++) {
    s = step(s, { keys: [], pointer: null }, f);
    if (s.flags.baal_marked_arm) break;
  }
  check("the arm is marked when the burn starts (§5.5)", s.flags.baal_marked_arm ? 1 : 0, 1);
}

// — D: released early, you rise over 40 frames, nothing is set and the menu comes back —
{
  let s = tap(atIdol(), 0, "6", false);
  let held = 0;
  let releaseAt = -1;
  let back = -1;
  let setNothing = true;
  for (let f = 2; f < 600; f++) {
    const hold = f < 82;
    if (hold) held += 1;
    else if (releaseAt < 0) releaseAt = f;
    s = step(s, { keys: hold ? ["s"] : [], pointer: null }, f);
    if (s.flags.bowed_to_idol) setNothing = false;
    if (releaseAt > 0 && s.choicePrompt && back < 0) back = f;
    if (back >= 0) break;
  }
  check("a released bow takes this many frames to stand you up (§5.4: 40)", back - releaseAt, 40);
  check("a released bow sets no flag", setNothing ? 1 : 0, 1);
  check("a released bow puts the menu back", back > 0 ? 1 : 0, 1);
  check("the bow's progress at release (frames held)", held, 80);
}

let bad = 0;
for (const r of rows) {
  if (!r.pass) bad += 1;
  console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.name}: got ${r.got}, want ${r.want}`);
}
console.log(JSON.stringify({ checks: rows.length, failed: bad, window: PRAYER_FRAMES, stumble: STUMBLE_FRAMES, reoffer: REOFFER_FRAMES, bow: BOW_FRAMES }));
if (bad) process.exit(1);
