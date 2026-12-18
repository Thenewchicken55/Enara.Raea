// The same audit lines-audit.mjs runs for Path 1, extended to Paths 2 and 3 and the Ending: every key and every word of
// the spec against the build, mechanically.
//
//   node tools/verify/lines-audit-23.mjs [--json out.json]
//
// Sources: handoffs/paths23-content.md §1.2 (p2*), §2.2 (p3*), §3.2 (end*); components/path2-lines.ts,
// components/path3-route.tsx's LINES, components/ending-lines.ts. It reports, per table: keys in the spec, keys in the
// build, missing, invented (said but not in the spec), reworded (same key, different words), wrong speaker, and — because
// a line the game never reaches is not "said" — every key the route's own code does not name.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");
const args = process.argv.slice(2);
const handoffPath = args.includes("--handoff")
  ? resolve(args[args.indexOf("--handoff") + 1])
  : join(homedir(), ".capy/artifacts/captain-pirate-king/handoffs/paths23-content.md");

const norm = (s) =>
  s
    .replace(/\\"/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\*+/g, "")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** "— (narration)", "—", "You (**C3**; Godot: `Psalm 50`)" → "" , "" , "You". A parenthetical is never a speaker. */
const speaker = (cell) => {
  const bare = norm(cell)
    .replace(/\([^)]*\)/g, "")
    .replace(/[`\[\]]/g, "")
    .replace(/Godot:.*$/, "")
    .trim();
  if (bare === "" || /^[—–-]+$/.test(bare)) return "";
  return bare.replace(/[;:,.]+$/, "").trim();
};
// --- the build's tables -----------------------------------------------------------------------------------------
/** `key: { who: "…", text: "…" },` on one line or wrapped over several; strings may carry escaped quotes. */
function parseLines(source, file) {
  const text = readFileSync(join(project, file), "utf8");
  const start = text.indexOf("const LINES = {");
  if (start < 0) throw new Error(`${file}: no \`const LINES = {\``);
  let depth = 0;
  let end = -1;
  for (let i = text.indexOf("{", start); i < text.length; i++) {
    if (text[i] === "{") depth += 1;
    else if (text[i] === "}") {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const block = text.slice(start, end + 1);
  const out = new Map();
  for (const m of block.matchAll(/([A-Za-z_][A-Za-z0-9_]*):\s*\{([^{}]*)\}/g)) {
    const body = m[2];
    const who = body.match(/who:\s*"((?:[^"\\]|\\.)*)"/);
    const line = body.match(/text:\s*"((?:[^"\\]|\\.)*)"/);
    if (!who || !line) continue;
    out.set(m[1], { who: who[1], text: norm(line[1]) });
  }
  return out;
}

// --- the spec's tables ------------------------------------------------------------------------------------------
const handoff = readFileSync(handoffPath, "utf8");
const sectionOf = (headingPrefix) => {
  const start = handoff.indexOf(headingPrefix);
  if (start < 0) throw new Error(`no ${headingPrefix} in ${handoffPath}`);
  const after = handoff.slice(start + 4);
  const stops = ["\n## ", "\n### "].map((m) => after.indexOf(m)).filter((i) => i >= 0);
  const next = stops.length ? Math.min(...stops) : after.length;
  return after.slice(after.indexOf("\n"), next);
};
const SPEC_SPEAKERS = new Set(["Doctor", "You", "King of Babel", "Beggar", "Thief", "Watchman", "Pilgrim", "Narrator"]);

function parseSpecSection(text) {
  const spec = new Map();
  for (const line of text.split("\n")) {
    const row = line.match(/^\|\s*`([A-Za-z0-9_]+)`\s*\|(.*)\|\s*$/);
    if (!row) continue;
    const cells = row[2].split("|").map((c) => c.trim());
    let who = "";
    let body = "";
    if (cells.length >= 2 && (SPEC_SPEAKERS.has(speaker(cells[0])) || speaker(cells[0]) === "")) {
      // (key | speaker | line | …) — a speaker column, an em dash for narration, or an empty one
      who = speaker(cells[0]);
      body = cells[1];
    } else {
      who = "";
      body = cells[0];
    }
    if (!body) continue;
    // a fenced `[S]` note or a *(only if …)* condition is not part of the line
    body = body.replace(/\*\([^)]*\)\*/g, "").trim();
    spec.set(row[1], { who, text: norm(body) });
  }
  return spec;
}

const ROUTES = [
  { id: "path2", glob: "p2", sections: ["### 1.2 Every line"], files: ["components/path2-lines.ts"], route: "components/path2-route.tsx" },
  { id: "path3", glob: "p3", sections: ["### 2.2 Every line"], files: ["components/path3-route.tsx"], route: "components/path3-route.tsx" },
  { id: "ending", glob: "end", sections: ["### 3.2 What the ending says for each path"], files: ["components/ending-lines.ts"], route: "components/ending-route.tsx" },
];

const report = { handoff: handoffPath, tables: {} };
for (const r of ROUTES) {
  const spec = new Map();
  for (const s of r.sections) for (const [k, v] of parseSpecSection(sectionOf(s))) if (k.startsWith(r.glob)) spec.set(k, { ...v, section: s });
  const build = parseLines(readFileSync, r.files[0]);
  const missing = [...spec.keys()].filter((k) => !build.has(k));
  // the spec's own [S] items: the cards' titles, and the five language tags the spec asks to move out of the line
  const mechanical = [...build.keys()].filter((k) => !spec.has(k) && /Card$/.test(k));
  const invented = [...build.keys()].filter((k) => !spec.has(k) && !mechanical.includes(k));
  const tagDiff = [];
  for (const [k, b] of build) {
    const sp = spec.get(k);
    if (!sp) continue;
    const m = sp.text.match(/^(EN|LA|GR|RU|AR) — (.*)$/);
    if (m && m[2] === b.text) tagDiff.push({ key: k, tag: m[1] });
  }
  const reworded = [];
  const wrongSpeaker = [];
  for (const [k, b] of build) {
    const s = spec.get(k);
    if (!s) continue;
    if (s.text !== b.text) reworded.push({ key: k, spec: s.text, build: b.text });
    if ((s.who ?? "") !== b.who) wrongSpeaker.push({ key: k, spec: s.who, build: b.who });
  }
  // a key nothing in the route names is a line the player can never hear, whatever the table says
  const routeText = r.route === r.files[0] ? "" : readFileSync(join(project, r.route), "utf8");
  const moduleText = readFileSync(join(project, r.files[0]), "utf8");
  const unreached = r.route === r.files[0]
    ? []
    : [...build.keys()].filter((k) => {
        const re = new RegExp(`\\b${k}\\b`, "g");
        const inModule = (moduleText.match(re) ?? []).length;
        const inRoute = (routeText.match(re) ?? []).length;
        return inModule + inRoute < 2; // the definition alone: no one says it
      });
  report.tables[r.id] = {
    spec: spec.size,
    build: build.size,
    missing: missing.map((k) => ({ key: k, text: spec.get(k).text })),
    invented: invented.map((k) => ({ key: k, who: build.get(k).who, text: build.get(k).text })),
    reworded,
    wrongSpeaker,
    mechanical,
    tagDiff,
    unreached,
  };
}

if (args.includes("--json")) writeFileSync(args[args.indexOf("--json") + 1], JSON.stringify(report, null, 1) + "\n");
for (const [id, t] of Object.entries(report.tables)) {
  console.log(`\n== ${id}: spec ${t.spec} · build ${t.build} · missing ${t.missing.length} · invented ${t.invented.length} · reworded ${t.reworded.length} · wrong speaker ${t.wrongSpeaker.length} · mechanical [S] ${t.mechanical.length} · language tag in KING ${t.tagDiff.length} · unreached ${t.unreached.length}`);
  for (const m of t.missing) console.log(`  MISSING ${m.key} "${m.text.slice(0, 80)}"`);
  for (const m of t.invented) console.log(`  INVENTED ${m.key} (${m.who}) "${m.text.slice(0, 80)}"`);
  for (const m of t.reworded) console.log(`  REWORDED ${m.key}\n    spec : ${m.spec}\n    build: ${m.build}`);
  for (const m of t.wrongSpeaker) console.log(`  SPEAKER ${m.key} spec "${m.spec}" build "${m.build}"`);
  for (const m of t.unreached) console.log(`  UNREACHED ${m.key}`);
}
console.log("\n" + JSON.stringify(Object.fromEntries(Object.entries(report.tables).map(([k, v]) => [k, { spec: v.spec, build: v.build, missing: v.missing.length, invented: v.invented.length, reworded: v.reworded.length, speaker: v.wrongSpeaker.length, unreached: v.unreached.length }]))));
