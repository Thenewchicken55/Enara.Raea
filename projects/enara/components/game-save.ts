// The game's one save slot, on the engine's filesystem bridge - because the page raea runs a composition on has no
// localStorage at all (docs/VERIFICATION.md section C: the forest's own boot line read `boot: no localStorage`).
//
// A composition can reach the engine's native calls through `globalThis.__raea_call` (the same bridge sdk/app's
// native.ts is sugar over), and `fs.open`/`fs.write`/`fs.read`/`fs.mv` are answered by the live player:
// engine/io/host/src/shell/fs/calls.rs, paths rooted at the folder `fs.open` was given, bytes base64
// (engine/io/host/src/shell/fs/calls.rs:114 `let data = dec64(...)`).
//
// The block is the one paths23-content.md section 0.3 names, unchanged: { v: 2, choice, flags, prayer, healed, said,
// trips, p2, p3, x, z, y, yaw }, one slot, at ~/.raea/enara/enara.v2.json, with a v1 save migrated on read and the slot
// cleared where the game already clears it (the card's ENTER).

export type Choice = "idol" | "babel" | "monastery";

/** §0.3's `scene`: which chapter he was inside when the slot was written, so a relaunch opens there. */
export type Scene = "forest" | "p1" | "p2" | "p3" | "ending";

/** paths23-content.md section 0.3's block, field for field. */
export interface SaveV2 {
  v: 2;
  choice: Choice | null;
  flags: Record<string, true>;
  prayer: number;
  healed: boolean;
  said: string[];
  trips: number;
  scene: Scene | null;
  /** Path 1's own block (path1-content.md §1.2): `{ scene: "p1", phase, line, beat, z, x, yaw, flags, prayerLocked,
   *  ending, route }` — `beat` is the named beat the phase waits on, added so a resume lands where it can proceed. */
  p1: Record<string, unknown> | null;
  p2: Record<string, unknown> | null;
  p3: Record<string, unknown> | null;
  x: number | null;
  y: number | null;
  z: number | null;
  yaw: number | null;
  /** when it was written, ms: the only field the spec does not name, and the one that dates a resume. */
  savedAt: number;
}

type Bridge = (name: string, json: string) => string | undefined;

const bridge = (): Bridge | null => {
  const g = globalThis as { __raea_call?: Bridge };
  return typeof g.__raea_call === "function" ? g.__raea_call : null;
};

/** Whether this host can keep a save at all (a render cannot; the live player can). */
export const canSave = (): boolean => bridge() !== null;

const call = (name: string, args: unknown): unknown => {
  const b = bridge();
  if (!b) throw new Error(`no engine bridge for ${name}`);
  const out = b(name, JSON.stringify(args));
  return out === undefined || out === "" ? undefined : JSON.parse(out);
};

/** Standard base64, as the fs calls read bytes. */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const b64 = (bytes: Uint8Array): string => {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : "=") + (i + 2 < bytes.length ? B64[n & 63] : "=");
  }
  return out;
};
const unb64 = (s: string): Uint8Array => {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, "");
  const out = new Uint8Array(Math.floor((clean.length * 6) / 8));
  let acc = 0;
  let bits = 0;
  let at = 0;
  for (const ch of clean) {
    acc = (acc << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at++] = (acc >> bits) & 0xff;
    }
  }
  return out.subarray(0, at);
};

const FILE = "enara.v2.json";
const HOME_DIR = ".raea/enara";

/**
 * Saving is opt-in per composition, because nothing inside a composition can tell a player from a render: the bridge,
 * the env and every host call answer the same in `raea play` and `raea render` (probed: same `window: null`, same
 * `host.has`, same env). A composition that can be played calls enableSave() at module load; a composition that is
 * only rendered never does, so a render is a render of the wreck whatever is on the player's disk.
 */
let enabled = false;
/** On for this run of the composition: read the slot at boot, write it as the game goes. */
export function enableSave(): void {
  enabled = true;
}
export const savingEnabled = (): boolean => enabled;

let handle: { id: number; root: string } | null = null;
let handleFailed = false;
/** Why the store is unavailable, for the boot line. */
export let storeNote = "not opened";

function open(): { id: number; root: string } | null {
  if (handle || handleFailed) return handle;
  try {
    const home = call("host.env", { name: "HOME" }) as string | null;
    const root = `${home ?? "."}/${HOME_DIR}`;
    handle = call("fs.open", { root }) as { id: number; root: string };
    storeNote = handle.root;
  } catch (e) {
    handleFailed = true;
    storeNote = `no file store (${e instanceof Error ? e.message : String(e)})`;
  }
  return handle;
}

/** The saved block, or null. A v1 file (prayer/healed/choice, the shape the localStorage save had) is migrated. */
export function loadSave(): SaveV2 | null {
  if (!enabled) return null;
  const h = open();
  if (!h) return null;
  try {
    const raw = call("fs.read", { id: h.id, path: `/${FILE}` }) as string;
    const text = new TextDecoder().decode(unb64(raw));
    const it = JSON.parse(text) as Partial<SaveV2> & { v?: number; said?: unknown; trips?: unknown };
    if (it.v !== 2 && it.v !== 1) return null;
    return {
      v: 2,
      choice: (it.choice ?? null) as Choice | null,
      flags: (it.flags ?? {}) as Record<string, true>,
      prayer: typeof it.prayer === "number" ? it.prayer : 0,
      healed: Boolean(it.healed),
      said: Array.isArray(it.said) ? (it.said as string[]) : [],
      trips: typeof it.trips === "number" ? it.trips : 0,
      scene: (it.scene ?? null) as Scene | null,
      p1: (it.p1 ?? null) as Record<string, unknown> | null,
      p2: (it.p2 ?? null) as Record<string, unknown> | null,
      p3: (it.p3 ?? null) as Record<string, unknown> | null,
      x: typeof it.x === "number" ? it.x : null,
      y: typeof it.y === "number" ? it.y : null,
      z: typeof it.z === "number" ? it.z : null,
      yaw: typeof it.yaw === "number" ? it.yaw : null,
      savedAt: typeof (it as { savedAt?: number }).savedAt === "number" ? (it as { savedAt: number }).savedAt : 0,
    };
  } catch {
    return null;
  }
}

/** Writes the block whole (one slot: a patch is merged over what is there). Returns whether it landed. */
export function writeSave(patch: Partial<Omit<SaveV2, "v">>): boolean {
  if (!enabled) return false;
  const h = open();
  if (!h) return false;
  const now = Date.now();
  const next: SaveV2 = {
    v: 2,
    choice: null,
    flags: {},
    prayer: 0,
    healed: false,
    said: [],
    trips: 0,
    scene: null,
    p1: null,
    p2: null,
    p3: null,
    x: null,
    y: null,
    z: null,
    yaw: null,
    savedAt: now,
    ...(loadSave() ?? {}),
    ...patch,
    v: 2,
    savedAt: now,
  };
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(next));
    // a temp file and a rename, so a quit mid-write cannot leave half a save
    call("fs.write", { id: h.id, path: `/${FILE}.tmp`, data: b64(bytes) });
    call("fs.mv", { id: h.id, src: `/${FILE}.tmp`, dest: `/${FILE}` });
    return true;
  } catch {
    return false;
  }
}

/** The slot is one, and the game deletes it where it always did: at the card's ENTER. */
export function clearSave(): boolean {
  if (!enabled) return false;
  const h = open();
  if (!h) return false;
  try {
    call("fs.rm", { id: h.id, path: `/${FILE}` });
    return true;
  } catch {
    return false;
  }
}

/** The line the debug HUD prints: what the store is, and what it handed back this boot. */
export function bootLine(): string {
  if (!enabled) return "boot: save off - this composition is not the playable entry (compositions/enara.tsx is)";
  if (!canSave()) return "boot: no file store - this host has no engine bridge";
  const h = open();
  if (!h) return `boot: ${storeNote}`;
  const save = loadSave();
  if (!save) {
    // two different failures, and the line should not blur them: nothing on disk, or a file that is there and did not
    // parse into the block (a truncated write, a hand-made file with a shape this loader rejects).
    const there = (() => {
      try {
        return call("fs.exists", { id: h.id, path: `/${FILE}` }) === true;
      } catch {
        return false;
      }
    })();
    return there ? `boot: a file at ${h.root}/${FILE} that did not parse` : `boot: no save - the wreck (${h.root}/${FILE})`;
  }
  // no "how long ago": the composition runtime's Date.now() is not the host clock (a probe wrote a 2026-01 stamp in
  // front of a 2026-12 file), so the age is not a fact this line can report. The path is.
  return `boot: save v2 scene${save.scene ?? "-"} prayer${save.prayer} heal${save.healed ? 1 : 0} z${(save.z ?? 0).toFixed(1)} choice${save.choice ?? "-"} · ${h.root}/${FILE}`;
}
