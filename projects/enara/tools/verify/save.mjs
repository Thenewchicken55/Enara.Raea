// The save: the one slot, its shape, the v1 migration, and what happens where there is no store.
//
//   node tools/verify/save.mjs
//
// The store is components/game-save.ts — the one implementation, on the engine's own `__raea_call` filesystem bridge.
// That bridge is what a render or a bare Node process does not have, and what the live player does: it is faked here
// (host.env, fs.open/read/write/mv/rm/exists, base64 bytes) so the checks are about the real code path the game runs,
// including the file's bytes on disk and the temp-file-and-rename that keeps a quit mid-write from tearing the slot.
import { pathToFileURL } from "node:url";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, "../..");

/** The engine's bridge, in memory: a root folder, files by path, and a call log so a no-store run can be checked. */
class FakeBridge {
  files = new Map();
  roots = new Map();
  calls = [];
  read(name, json) {
    const args = JSON.parse(json);
    this.calls.push(name);
    switch (name) {
      case "host.env":
        return JSON.stringify("/home/eliaa");
      case "fs.open": {
        const id = this.roots.size + 1;
        this.roots.set(id, args.root);
        return JSON.stringify({ id, root: args.root });
      }
      case "fs.read": {
        const v = this.files.get(this.roots.get(args.id) + args.path);
        if (v === undefined) throw new Error(`no such file ${args.path}`);
        return JSON.stringify(v);
      }
      case "fs.write":
        this.files.set(this.roots.get(args.id) + args.path, args.data);
        return undefined;
      case "fs.mv": {
        const root = this.roots.get(args.id);
        const v = this.files.get(root + args.src);
        if (v === undefined) throw new Error(`no such file ${args.src}`);
        this.files.delete(root + args.src);
        this.files.set(root + args.dest, v);
        return undefined;
      }
      case "fs.rm":
        this.files.delete(this.roots.get(args.id) + args.path);
        return undefined;
      case "fs.exists":
        return this.files.has(this.roots.get(args.id) + args.path) ? "true" : "false";
      default:
        throw new Error(`unexpected call ${name}`);
    }
  }
  /** what the game's own bytes say, decoded — the file, not a re-read through the code under test */
  json(path) {
    const b64 = this.files.get(path);
    if (b64 === undefined) return null;
    return JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
  }
  put(path, value) {
    this.files.set(path, Buffer.from(JSON.stringify(value), "utf8").toString("base64"));
  }
}

const rows = [];
const check = (name, got, want) => rows.push({ name, got, want, pass: JSON.stringify(got) === JSON.stringify(want) });
const FILE = "/home/eliaa/.raea/enara/enara.v2.json";
const load = () => import(`${pathToFileURL(join(project, "components/game-save.ts")).href}?v=${Date.now()}-${Math.random()}`);

// — saving is off until the entry says so, and off is what a composition that is only a render sees —
{
  delete globalThis.__raea_call;
  const off = await load();
  check("saving is off until the entry enables it", off.savingEnabled(), false);
  check("with saving off: nothing to read, nothing written", [off.loadSave(), off.writeSave({ prayer: 3 })], [null, false]);
  check("with saving off: the boot line says so", off.bootLine(), "boot: save off - this composition is not the playable entry (compositions/enara.tsx is)");
}

const bridge = new FakeBridge();
globalThis.__raea_call = (name, json) => bridge.read(name, json);
const save = await load();
save.enableSave();

// — the slot itself, through the engine's filesystem —
check("the host has a store, and the entry turned it on", [save.canSave(), save.savingEnabled()], [true, true]);
check("an empty store reads as nothing", save.loadSave(), null);

save.writeSave({ choice: "idol", scene: "p1", prayer: 8, healed: true, x: 0.4, z: -40, yaw: 3.1 });
check("the slot is v2 and carries the choice", [save.loadSave().v, save.loadSave().choice, save.loadSave().scene], [2, "idol", "p1"]);
save.writeSave({ prayer: 9 });
check("a patch merges instead of replacing", [save.loadSave().choice, save.loadSave().prayer, save.loadSave().z], ["idol", 9, -40]);

const block = { scene: "p1", phase: 6, line: "p1Old2", z: -158, x: 0.2, yaw: Math.PI, flags: { shook_head_at_baal: true }, prayerLocked: false, ending: null, route: null };
save.writeSave({ p1: block });
check("Path 1's block round-trips, on disk too", [save.loadSave().p1, bridge.json(FILE).p1], [block, block]);

save.writeSave({ p1: { ...block, phase: 12, route: "church", ending: "church", flags: { prayed_before_icon: true, abbot_helped: true, called_for_help: true } } });
check("the Ending's keys survive a write", [save.loadSave().p1.route, save.loadSave().p1.ending, Object.keys(save.loadSave().p1.flags).sort()], ["church", "church", ["abbot_helped", "called_for_help", "prayed_before_icon"]]);

save.writeSave({ choice: "monastery", scene: "p3", p3: { gate: true, pilgrim: true, verse: 2, whispers: 2, misses: 0, storm: false, dawn: false }, z: -194 });
check("Path 3's §0.3 block round-trips as written", save.loadSave().p3, { gate: true, pilgrim: true, verse: 2, whispers: 2, misses: 0, storm: false, dawn: false });
check("the write leaves no temp file behind", [...bridge.files.keys()], [FILE]);

save.clearSave();
check("the card clears the slot", [save.loadSave(), bridge.json(FILE)], [null, null]);

// — the old slot's shape migrates instead of being lost —
bridge.put(FILE, { v: 1, prayer: 8, healed: true, x: 0.4, z: -40, yaw: 3.1, choice: "idol", trips: 2 });
const migrated = save.loadSave();
check("v1 is read as v2", [migrated.v, migrated.choice, migrated.prayer, migrated.healed], [2, "idol", 8, true]);
check("v1 keeps the walk it had", [Math.round(migrated.z), migrated.trips], [-40, 2]);

// — a broken slot never throws, and the boot line names the failure instead of blurring it —
bridge.put(FILE, "{not json");
check("a broken file at the path reads as nothing", save.loadSave(), null);
check("the boot line says the file did not parse", save.bootLine().startsWith("boot: a file at /home/eliaa/.raea/enara/enara.v2.json that did not parse"), true);

let bad = 0;
for (const r of rows) {
  if (!r.pass) bad += 1;
  console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.name}: ${JSON.stringify(r.got)}${r.pass ? "" : ` (want ${JSON.stringify(r.want)})`}`);
}
console.log(JSON.stringify({ checks: rows.length, failed: bad }));
