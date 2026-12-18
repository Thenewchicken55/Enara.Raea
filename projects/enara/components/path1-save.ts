// Path 1's block of the shared save slot — shaped here, stored by the one seam below.
//
// The slot is paths23-content.md §0.3's `enara.v2` and Path 1's own block is handoffs/path1-content.md §1.2. The store
// itself is **not** this thread's: components/game-save.ts (OPEN-9) owns the file-backed `enara.v2` that survives a
// relaunch. Until it lands, the store below is a localStorage adapter behind the same three calls, so swapping in the
// real module is the one line marked SEAM — Path 1 never calls a storage API directly, only readPath1 / writePath1 /
// clearPath1, which carry the block and its key names unchanged either way.
//
// WHAT IS PROVEN AND WHAT IS NOT. The block's shape, the merge into a slot, the v1 migration and the no-store case are
// proven (tools/verify/save.mjs, 12 checks). A resume in the live window is NOT: raea 0.1.16's player reports
// `boot: no localStorage` (OPEN-9, logs/verify/boot-no-localstorage.json), so in this engine every write is a no-op and
// no still can show a save surviving a relaunch. Do not call that "resumed" until a window shows it.
export interface P1Block {
  scene: "p1";
  phase: number;
  line: string | null;
  z: number;
  x: number;
  yaw: number;
  flags: Record<string, true>;
  prayerLocked: boolean;
  ending: "covenant" | "church" | null;
  route: "covenant" | "church" | null;
}

export interface SaveV2 {
  v: 2;
  choice?: "idol" | "babel" | "monastery" | null;
  flags?: Record<string, true>;
  prayer?: number;
  healed?: boolean;
  said?: number;
  trips?: number;
  scene?: "forest" | "p1" | "p2" | "p3" | "ending";
  p1?: P1Block;
  p2?: Record<string, unknown>;
  p3?: Record<string, unknown>;
  x?: number;
  z?: number;
  y?: number;
  yaw?: number;
}

/** Path 1's checkpoint block as this module stores it. */
/** What Path 1 found on boot, for the debug line. */
export function bootLine(): string {
  const s = store();
  if (!s) return "boot: no localStorage";
  const raw = parse(s.get(SAVE_KEY));
  if (!raw) return "boot: no save";
  return `boot: save v${String(raw.v ?? "?")} scene${String(raw.scene ?? "-")} choice${String(raw.choice ?? "-")}`;
}

export const SAVE_KEY = "enara.v2";
export { readSlot as __readSlot, writeSlot as __writeSlot, clearSlot as __clearSlot };
/** The slice's old slot, read once and migrated (§0.3). */
export const LEGACY_KEY = "enara.forest-limp.v1";

// SEAM — the one line that changes when OPEN-9's components/game-save.ts lands: `return gameSave();` here, and
// readSlot/writeSlot/clearSlot calling its read/write/clear. The block, the key names and every Path 1 call site stay.
function store(): Storage | null {
  try {
    return (globalThis as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
}

function parse(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const str = (v: unknown): "idol" | "babel" | "monastery" | null | undefined =>
  v === "idol" || v === "babel" || v === "monastery" || v === null ? (v as "idol" | "babel" | "monastery" | null) : undefined;

/** The slot, or a v1 slot migrated into it, or null. Never throws: a game keeps going without a save file. */
function readSlot(): SaveV2 | null {
  const s = store();
  if (!s) return null;
  const v2 = parse(s.getItem(SAVE_KEY));
  if (v2 && Number(v2.v) === 2) return v2 as unknown as SaveV2;
  const v1 = parse(s.getItem(LEGACY_KEY));
  if (v1) {
    return {
      v: 2,
      choice: str(v1.choice) ?? null,
      prayer: Number(v1.prayer ?? 0),
      healed: Boolean(v1.healed),
      trips: Number(v1.trips ?? 0),
      x: Number(v1.x ?? 0),
      z: Number(v1.z ?? 0),
      yaw: Number(v1.yaw ?? Math.PI),
      flags: {},
      scene: "forest",
    };
  }
  return null;
}

/** Merge a patch into the slot. A no-op where there is no store — which is this engine's player, today. */
function writeSlot(patch: Partial<SaveV2>): void {
  const s = store();
  if (!s) return;
  try {
    const current = readSlot() ?? ({ v: 2 } as SaveV2);
    s.setItem(SAVE_KEY, JSON.stringify({ ...current, ...patch, v: 2 }));
  } catch {
    // a full or broken store must not stop the chapter
  }
}

function clearSlot(): void {
  const s = store();
  if (!s) return;
  try {
    s.removeItem(SAVE_KEY);
    s.removeItem(LEGACY_KEY);
  } catch {
    // nothing to do
  }
}



/** Path 1's checkpoint: its block, and the key names the Ending seam and the fork share (all of them present). */
export function readPath1(): P1Block | null {
  return readSlot()?.p1 ?? null;
}

export function writePath1(block: P1Block, shared: { choice: "idol"; prayer: number; healed: boolean }): void {
  writeSlot({ scene: "p1", p1: block, ...shared });
}

/** The cards clear the slot, as the forest's card does (§2.4). */
export function clearPath1(): void {
  clearSlot();
}
