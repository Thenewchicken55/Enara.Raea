// The snapshot plan for one live play: which second of the run each beat is caught at, so `raea play --snapshot T FILE`
// can be given the whole list on one command line and one run covers every beat the verification quotes.
//
//   node tools/verify/play-shots.mjs --route idol --out ../../logs/verify/shots/idol
//
// It reads the beats playfold.mjs computed (the fold's own frames, shifted to the run's absolute frame) and prints the
// `--snapshot` arguments, one per beat, 35 frames into the beat so the line is up and the HUD has settled. A beat is
// caught before the next one only if the gap is short. For Paths 2 and 3 the hospital is added from the ending's own
// fold, offset by the card's hold (components/entry.tsx CARD_HOLD = 8 s) and the entry's poll (0.5 s).
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const route = arg("route", "idol");
const dir = resolve(arg("out", join(here, "../../../../logs/verify/shots")));
const beatsFile = resolve(arg("beats", join(here, `../../../../logs/verify/play-${route}-beats.json`)));
const FPS = 60;
const CARD_HOLD = 8 * FPS;
const POLL = 30;

const plan = [];
const pad = (n) => String(n).padStart(2, "0");
const beats = JSON.parse(readFileSync(beatsFile, "utf8"));
// --chapter: the stills of the chapter composition alone (compositions/pathN.tsx), from its own frame 0
const chapterOnly = args.includes("--chapter");
const at = (b) => (chapterOnly ? b.frame ?? b.absFrame - beats.chapterFrom.frame : b.absFrame);

beats.beats.forEach((b, i) => {
  const next = beats.beats[i + 1] ? at(beats.beats[i + 1]) : at(b) + 200;
  const into = Math.min(35, Math.max(6, Math.floor((next - at(b)) / 2)));
  plan.push({ frame: at(b) + into, name: `${pad(i + 1)}-${b.phaseName}-${b.beat || "beat"}`, what: b.line ?? "" });
});

if (!chapterOnly && (route === "babel" || route === "monastery")) {
  const card = beats.beats.find((b) => b.beat === "card" || (b.phaseName === "exit" && b.beat === "exit"));
  if (card) {
    const end = JSON.parse(readFileSync(join(dirname(beatsFile), `play-ending-${route}-beats.json`), "utf8"));
    const from = card.absFrame + CARD_HOLD + POLL;
    end.beats.forEach((b, i) => {
      const next = end.beats[i + 1]?.absFrame ?? b.absFrame + 300;
      const into = Math.min(40, Math.max(8, Math.floor((next - b.absFrame) / 2)));
      plan.push({ frame: from + b.absFrame + into, name: `${pad(plan.length + 1)}-end-${b.beat || "beat"}`, what: b.line ?? "" });
    });
    plan.push({ frame: from + end.beats[end.beats.length - 1].absFrame + 200, name: `${pad(plan.length + 1)}-end-close`, what: "" });
  }
}

const shots = plan.map((p) => ({ ...p, t: Number((p.frame / FPS).toFixed(3)), file: join(dir, `${p.name}.png`) }));
for (const s of shots) console.log(`--snapshot ${s.t} ${s.file}`);
console.error(JSON.stringify({ route, shots: shots.length, lastT: shots[shots.length - 1]?.t, seconds: Math.ceil(shots[shots.length - 1]?.t ?? 0) + 3 }));
