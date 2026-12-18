// The one place Enara touches storage.
//
// Paths 1, 2 and 3 and the Ending share one slot, `enara.v2`, whose shape is handoffs/paths23-content.md §0.3:
//   { v: 2, choice, flags, prayer, healed, said, trips, scene, p1: {...}, p2, p3, x, z, y, yaw }
// and Path 1's own block is handoffs/path1-content.md §1.2. Everything about *how* it is stored lives in this file and
// nowhere else, so moving the save to whatever the player actually has is a one-file edit: readSave, writeSave,
// clearSave and bootLine are the whole surface, and no composition reads `localStorage` directly.
//
// WHAT IS PROVEN AND WHAT IS NOT. The format round-trips and the v1 migration reads correctly — tools/verify/save.mjs
// shows both against a stub store. What is NOT proven is a resume in the live window: raea 0.1.16's player reports
// `boot: no localStorage` (OPEN-9, logs/verify/boot-no-localstorage.json), so in this engine `writeSave` is a silent
// no-op and no still or run here can show a save surviving a relaunch. Do not call that "resumed" until a window
// shows it.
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
export type P1Save = P1Block;

export const SAVE_KEY = "enara.v2";
/** The slice's old slot, read once and migrated (§0.3). */
export const LEGACY_KEY = "enara.forest-limp.v1";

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
export function readSave(): SaveV2 | null {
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
export function writeSave(patch: Partial<SaveV2>): void {
  const s = store();
  if (!s) return;
  try {
    const current = readSave() ?? ({ v: 2 } as SaveV2);
    s.setItem(SAVE_KEY, JSON.stringify({ ...current, ...patch, v: 2 }));
  } catch {
    // a full or broken store must not stop the chapter
  }
}

export function clearSave(): void {
  const s = store();
  if (!s) return;
  try {
    s.removeItem(SAVE_KEY);
    s.removeItem(LEGACY_KEY);
  } catch {
    // nothing to do
  }
}

/** What the boot found, for the debug line: read off the store, never guessed. */
export function bootLine(): string {
  const s = store();
  if (!s) return "boot: no localStorage";
  const raw = parse(s.getItem(SAVE_KEY));
  if (!raw) return "boot: no save";
  return `boot: save v${String(raw.v ?? "?")} scene${String(raw.scene ?? "-")} choice${String(raw.choice ?? "-")}`;
}
