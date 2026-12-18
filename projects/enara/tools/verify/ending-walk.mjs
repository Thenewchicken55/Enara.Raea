// The Ending's branch walk, in node: no engine, no pixels. It runs the same `scene()` the screen runs and holds three
// shaped saves against §3.2 — which denial the doctor speaks, which beats are remembered, and the resolution's length.
//
//   node tools/verify/ending-walk.mjs [--json out/ending-walk.json]
import { scene, denialKey, denialPath, rememberedKeys, resolutionKeys, LINES, OPTIONS, FPS } from "../../components/ending-lines.ts";

const SAVES = {
  // Path 3: the psalm sung and the pilgrim comforted — §3.2's psalm memory, then the pilgrim's
  "p3-psalm-pilgrim": { choice: "monastery", flags: { psalm_sung: true, comforted_pilgrim_monastery: true } },
  // Path 3: blessed at the gate and nothing else — the blessing, because the psalm is not set
  "p3-blessing-only": { choice: "monastery", flags: { blessed_at_gate: true } },
  // Path 3: psalm AND blessing — the psalm outranks the blessing, so one line, not two
  "p3-psalm-and-blessing": { choice: "monastery", flags: { psalm_sung: true, blessed_at_gate: true } },
  // Path 2: all three decisions made — three remembered lines, one per decision
  "p2-three": { choice: "babel", flags: { gave_alms_babel: true, forgave_thief_babel: true, prayed_at_babel_king: true } },
  // Path 2: the other three answers — same three groups, the other side of each
  "p2-three-other": { choice: "babel", flags: { ignored_beggar_babel: true, ignored_thief_babel: true, cheered_babel_king: true } },
  // Path 2: the middle answer of each group — the flint demanded, the crowd's silence
  "p2-three-middle": { choice: "babel", flags: { demanded_flint_babel: true, silent_at_babel_king: true } },
  // Path 3: the pilgrim prayed over, then the pilgrim ignored (the second save is the other branch)
  "p3-pilgrim-pray": { choice: "monastery", flags: { prayed_over_pilgrim_monastery: true } },
  "p3-pilgrim-ignore": { choice: "monastery", flags: { ignored_pilgrim_monastery: true } },
  // Path 1-shaped: no path flags at all — the church, and nothing remembered
  "p1-shaped": { choice: "idol", flags: {} },
  // no save at all: the generic fallback is Path 1's denial
  "no-save": { choice: null, flags: {} },
  // the forsaken man: the fourth resolution line joins
  "p2-forsaken": { choice: "babel", flags: { gave_alms_babel: true, forsaken: true } },
  // both paths' flags on one save: Path 3 is tested first, so the monastery is denied
  mixed: { choice: "babel", flags: { gave_alms_babel: true, psalm_sung: true } },
};

const rows = [];
for (const [name, save] of Object.entries(SAVES)) {
  const stages = scene(save.flags);
  const lines = stages.filter((s) => s.kind === "line").map((s) => s.key);
  const deny = denialKey(save.flags);
  const mem = rememberedKeys(save.flags);
  const res = resolutionKeys(save.flags);
  const frames = stages.reduce((a, s) => a + s.hold, 0);
  rows.push({
    save: name,
    choice: save.choice,
    flags: Object.keys(save.flags),
    denial: { key: deny, path: denialPath(save.flags), who: LINES[deny].who },
    remembered: mem,
    resolution: res,
    ask: OPTIONS,
    lines,
    frames,
    seconds: +(frames / FPS).toFixed(1),
  });
}

// the spec's own table, key by key: nothing missing from LINES, nothing in LINES the spec did not name
const SPEC_KEYS = [
  "endDoctor1", "endDoctor2", "endDenialP1", "endDenialP2", "endDenialP3",
  "endRemBeggarGive", "endRemBeggarIgnore", "endRemFlintDemand", "endRemFlintForgive", "endRemFlintIgnore",
  "endRemKingCheer", "endRemKingSilent", "endRemKingPray", "endRemPsalm", "endRemBlessing",
  "endRemPilgrimComfort", "endRemPilgrimPray", "endRemPilgrimIgnore",
  "endAsk", "endOptReal", "endOptDream", "endOptUnknown", "endRes1", "endRes2", "endRes3", "endRes4", "endRes5",
];
const missing = SPEC_KEYS.filter((k) => !(k in LINES));
const extra = Object.keys(LINES).filter((k) => !SPEC_KEYS.includes(k));
const unreached = SPEC_KEYS.filter((k) => !rows.some((r) => r.lines.includes(k) || OPTIONS.includes(k) || k === "endAsk"));
const empty = Object.entries(LINES).filter(([, v]) => !v.text.trim() || v.text.trim() === "").map(([k]) => k);

const report = { saves: rows, spec: { keys: SPEC_KEYS.length, missing, extra, unreached, empty } };

const jsonAt = process.argv.indexOf("--json");
if (jsonAt > 0) {
  const { writeFileSync, mkdirSync } = await import("node:fs");
  const { dirname } = await import("node:path");
  const path = process.argv[jsonAt + 1];
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(report, null, 1) + "\n");
}

for (const r of rows) {
  console.log(`${r.save.padEnd(20)} choice ${String(r.choice).padEnd(10)} denial ${r.denial.key} (${r.denial.path}) · remembered ${r.remembered.length ? r.remembered.join(", ") : "-"} · resolution ${r.resolution.length} · ${r.seconds}s`);
  console.log(`${"".padEnd(20)} scene: ${r.lines.join(" · ")}`);
}
console.log(`\nspec: ${SPEC_KEYS.length} keys · missing ${missing.length ? missing.join(",") : "none"} · extra ${extra.length ? extra.join(",") : "none"} · unreached ${unreached.length ? unreached.join(",") : "none"} · empty ${empty.length ? empty.join(",") : "none"}`);

let bad = 0;
const expect = (cond, what) => {
  if (!cond) {
    bad += 1;
    console.log(`FAIL ${what}`);
  }
};
const by = (n) => rows.find((r) => r.save === n);
expect(by("p3-psalm-pilgrim").denial.key === "endDenialP3", "a Path 3 save must deny the monastery");
expect(by("p3-psalm-pilgrim").remembered.join(",") === "endRemPsalm,endRemPilgrimComfort", "psalm then pilgrim");
expect(by("p3-blessing-only").remembered.join(",") === "endRemBlessing", "blessing alone when the psalm is not set");
expect(by("p3-psalm-and-blessing").remembered.join(",") === "endRemPsalm", "the psalm outranks the blessing");
expect(by("p2-three").denial.key === "endDenialP2", "a Path 2 save must deny the tower");
expect(by("p2-three").remembered.length === 3, "Path 2 shows one line per decision made");
expect(by("p2-three-other").remembered.length === 3, "Path 2's other answers are three lines too");
expect(by("p1-shaped").denial.key === "endDenialP1", "a Path 1-shaped save must deny the church");
expect(by("p1-shaped").remembered.length === 0, "a Path 1-shaped save remembers nothing here");
expect(by("no-save").denial.key === "endDenialP1", "no save falls back to the church");
expect(by("mixed").denial.key === "endDenialP3", "Path 3 is tested before Path 2");
expect(by("p2-forsaken").resolution.length === 5 && by("p2-forsaken").resolution[3] === "endRes4", "forsaken adds endRes4, in fourth place");
expect(by("p2-three").resolution.length === 4, "everyone else gets four resolution lines");
expect(missing.length === 0 && extra.length === 0 && empty.length === 0, "the table matches the spec key for key");
expect(rows.every((r) => r.ask.length === 3), "three answers, always");
for (const r of rows) expect(r.seconds >= 40, `${r.save} is scene-length, not a card (${r.seconds}s)`);
console.log(bad === 0 ? "\nPASS: every branch matches §3.2" : `\n${bad} FAILURES`);
process.exit(bad === 0 ? 0 : 1);
