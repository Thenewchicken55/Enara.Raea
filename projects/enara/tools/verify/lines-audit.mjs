// Checks every Path 1 line key and every word of its text against the story handoff, mechanically.
//
//   node tools/verify/lines-audit.mjs [--handoff <path1-content.md>] [--json out.json]
//
// It reads the LINES table out of compositions/path1.tsx and the line tables out of handoffs/path1-content.md
// (§4.2-§4.14) and reports: spec keys the build never shows, build keys the spec does not have, and per-key text or
// speaker mismatches. Nothing here is a judgement call - it is a diff.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");
const args = process.argv.slice(2);
const handoffPath = args.includes("--handoff")
  ? resolve(args[args.indexOf("--handoff") + 1])
  : join(homedir(), ".capy/artifacts/captain-pirate-king/handoffs/path1-content.md");

const norm = (s) =>
  s
    .replace(/\\"/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\*+/g, "")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// --- the build's table ----------------------------------------------------------------------------------------
const src = readFileSync(join(project, process.env.PATH1_SOURCE ?? "components/path1-route.tsx"), "utf8");
const build = new Map();
for (const m of src.matchAll(/^\s+(p1[A-Za-z0-9]+):\s*\{\s*who:\s*"([^"]*)",\s*text:\s*"((?:[^"\\]|\\.)*)"\s*\},/gm)) {
  build.set(m[1], { who: m[2], text: norm(m[3]) });
}

// --- the handoff's tables -------------------------------------------------------------------------------------
const handoff = readFileSync(handoffPath, "utf8");
const spec = new Map();
const sections = [...handoff.matchAll(/^#{3,4} (4\.\d+[^\n]*)\n/gm)];
for (let i = 0; i < sections.length; i++) {
  const from = sections[i].index;
  const to = i + 1 < sections.length ? sections[i + 1].index : handoff.length;
  const block = handoff.slice(from, to);
  const section = sections[i][1].split(" ")[0];
  for (const line of block.split("\n")) {
    const row = line.match(/^\|\s*`(p1[A-Za-z0-9]+)`\s*\|([^|]*)\|([^|]*)\|/);
    if (!row) continue;
    // §4.14's third column is the text; §4.2-4.13's third column is the line. Both land here.
    spec.set(row[1], { speaker: norm(row[2]), text: norm(row[3]), section });
  }
}

// paged lines: the row text is page a, the second paragraph is page b. The build must carry both, joined.
const missing = [...spec.keys()].filter((k) => !build.has(k));
const extra = [...build.keys()].filter((k) => !spec.has(k));
const textDiffs = [];
const speakerDiffs = [];
const speakerAlias = { narration: "", "Old Man": "Old Man", Baal: "Baal", You: "You", "The Woman": "The Woman", Abbot: "Abbot", Dispatcher: "Dispatcher", "The Light": "The Light" };
for (const [key, b] of build) {
  const s = spec.get(key);
  if (!s) continue;
  if (norm(b.text) !== norm(s.text)) textDiffs.push({ key, spec: s.text, build: b.text });
  const want = speakerAlias[s.speaker] ?? s.speaker;
  if (b.who !== want) speakerDiffs.push({ key, spec: s.speaker, build: b.who });
}

// content-level: does the build say the handoff's sentence anywhere, under any key?
// One sentence can be the spec's own at two keys (§4.4's p1IdolPray1 and §4.10's p1IconPrayer1 are the same prayer), so
// a text maps to every key the spec gives it, and a key is only "renamed" when its own key is not among them.
const specTexts = new Map([...spec].map(([k, v]) => [v.text, k]));
const specKeysByText = new Map();
for (const [k, v] of spec) specKeysByText.set(v.text, [...(specKeysByText.get(v.text) ?? []), k]);
const buildTexts = new Map([...build].map(([k, v]) => [v.text, k]));
const specUnsaid = [...spec].filter(([, v]) => !buildTexts.has(v.text)).map(([k, v]) => ({ key: k, section: v.section, text: v.text }));
const invented = [...build].filter(([, v]) => !specTexts.has(v.text)).map(([k, v]) => ({ key: k, who: v.who, near: specTexts.get(v.text) ?? null, text: v.text }));
const renamed = [...build]
  .filter(([k, v]) => specKeysByText.has(v.text) && !specKeysByText.get(v.text).includes(k))
  .map(([k, v]) => ({ buildKey: k, specKey: specKeysByText.get(v.text).join(" | ") }));

const report = {
  handoff: handoffPath,
  source: join(project, "compositions/path1.tsx"),
  counts: { spec: spec.size, build: build.size, missing: missing.length, extra: extra.length, textDiffs: textDiffs.length, speakerDiffs: speakerDiffs.length },
  missing: missing.map((k) => ({ key: k, section: spec.get(k).section, text: spec.get(k).text.slice(0, 90) })),
  extra: extra.map((k) => ({ key: k, who: build.get(k).who, text: build.get(k).text.slice(0, 90) })),
  textDiffs,
  speakerDiffs,
  specUnsaid,
  invented,
  renamed,
};
if (args.includes("--json")) writeFileSync(args[args.indexOf("--json") + 1], JSON.stringify(report, null, 1) + "\n");
report.counts = { ...report.counts, specUnsaid: specUnsaid.length, invented: invented.length, renamed: renamed.length };
console.log(JSON.stringify(report.counts));
for (const u of specUnsaid) console.log(`UNSAID  ${u.key} (§${u.section}) "${u.text}"`);
for (const u of invented) console.log(`INVENTED ${u.key} (${u.who}) "${u.text}"${u.near ? ` ~= ${u.near}` : ""}`);
for (const r of renamed) console.log(`RENAMED ${r.buildKey} <- spec ${r.specKey}`);
for (const m of report.missing) console.log(`MISSING ${m.key} (§${m.section}) "${m.text}"`);
for (const e of report.extra) console.log(`EXTRA   ${e.key} (${e.who}) "${e.text}"`);
for (const d of report.textDiffs) console.log(`TEXT    ${d.key}\n  spec : ${d.spec}\n  build: ${d.build}`);
for (const d of report.speakerDiffs) console.log(`SPEAKER ${d.key} spec "${d.spec}" build "${d.build}"`);
