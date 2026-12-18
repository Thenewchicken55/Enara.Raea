// The save: the slot's shape, the v1 migration, and what happens where there is no store.
//
//   node tools/verify/save.mjs
//
// This is the *format* proven, not a resume. raea 0.1.16's player has no localStorage (OPEN-9's
// logs/verify/boot-no-localstorage.json), so in this engine every write is a no-op and no still or run can show a save
// surviving a relaunch. When a store exists, this file says what it will find.
import { pathToFileURL } from "node:url";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");

class StubStore {
  map = new Map();
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.map.set(k, String(v));
  }
  removeItem(k) {
    this.map.delete(k);
  }
}

const rows = [];
const check = (name, got, want) => rows.push({ name, got, want, pass: JSON.stringify(got) === JSON.stringify(want) });

const save = await import(`${pathToFileURL(join(project, "components/path1-save.ts")).href}?v=${Date.now()}`);

// — what the engine's player does: no store, so every write is a no-op and the boot says so —
{
  delete globalThis.localStorage;
  save.__clearSlot();
  save.__writeSlot({ scene: "p1", phase: 4 });
  check("with no store: nothing to read", save.__readSlot(), null);
  check("with no store: the boot line says so", save.bootLine(), "boot: no localStorage");
}

// — the slot itself —
globalThis.localStorage = new StubStore();
save.__clearSlot();
check("an empty slot reads as nothing", save.__readSlot(), null);

save.__writeSlot({ choice: "idol", scene: "p1", phase: 3, prayer: 8, healed: true });
check("the slot is v2 and carries the choice", [save.__readSlot().v, save.__readSlot().choice], [2, "idol"]);
save.__writeSlot({ phase: 4 });
check("a patch merges instead of replacing", [save.__readSlot().choice, save.__readSlot().phase], ["idol", 4]);

const block = { scene: "p1", phase: 6, line: "p1Old2", z: -158, x: 0.2, yaw: Math.PI, flags: { shook_head_at_baal: true }, prayerLocked: false, ending: null, route: null };
save.__writeSlot({ p1: block });
check("Path 1's block round-trips", save.__readSlot().p1, block);

save.__writeSlot({ p1: { ...block, phase: 12, route: "church", ending: "church", flags: { prayed_before_icon: true, abbot_helped: true, called_for_help: true } } });
check("the Ending's keys survive a write", [save.__readSlot().p1.route, save.__readSlot().p1.ending, Object.keys(save.__readSlot().p1.flags).sort()], ["church", "church", ["abbot_helped", "called_for_help", "prayed_before_icon"]]);

save.__clearSlot();
check("the card clears the slot", save.__readSlot(), null);

// — the old slot migrates instead of being lost —
globalThis.localStorage.setItem("enara.forest-limp.v1", JSON.stringify({ v: 1, prayer: 8, healed: true, x: 0.4, z: -40, yaw: 3.1, choice: "idol", trips: 2 }));
const migrated = save.__readSlot();
check("v1 is read as v2", [migrated.v, migrated.choice, migrated.prayer, migrated.healed], [2, "idol", 8, true]);
check("v1 keeps the walk it had", [Math.round(migrated.z), migrated.trips], [-40, 2]);

// — a broken slot never throws, and falls back to the old one only when there is one —
save.__clearSlot();
globalThis.localStorage.setItem("enara.v2", "{not json");
check("a broken slot reads as nothing", save.__readSlot(), null);
globalThis.localStorage.setItem("enara.forest-limp.v1", JSON.stringify({ v: 1, prayer: 3, healed: false, choice: "babel" }));
check("a broken slot falls back to the v1 it can still read", save.__readSlot().choice, "babel");

let bad = 0;
for (const r of rows) {
  if (!r.pass) bad += 1;
  console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.name}: ${JSON.stringify(r.got)}${r.pass ? "" : ` (want ${JSON.stringify(r.want)})`}`);
}
console.log(JSON.stringify({ checks: rows.length, failed: bad }));
if (bad) process.exit(1);
