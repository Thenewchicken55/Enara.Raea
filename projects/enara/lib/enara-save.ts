// Enara's save, shared by every scene: one slot, `enara.v2`, and the v1 slot the forest already wrote.
// Paths 2 and 3 keep their decisions in `flags` under Godot's own names, so the ending's mapping survives verbatim,
// and hold their own progress in `p2`/`p3`. The forest's fields (prayer, healed, said, trips) ride along untouched.
export type Choice = "idol" | "babel" | "monastery";
export type Scene = "forest" | "p2" | "p3" | "ending";

/** Path 2's own progress: the three decisions, the climb's line count, and the two traversals. */
export interface P2Save {
  beggar: "give" | "ask" | "ignore" | null;
  flint: "demand" | "forgive" | "ignore" | null;
  king: "cheer" | "silent" | "pray" | null;
  /** how many altitude lines have fired, 0-3 */
  climb: number;
  punished: boolean;
  glided: boolean;
}

/** Path 3's own progress; carried here so the two paths share one file and neither loses the other's fields. */
export interface P3Save {
  gate: string | null;
  pilgrim: string | null;
  verse: number;
  whispers: number;
  misses: number;
  storm: boolean;
  dawn: boolean;
}

export interface Save {
  v: 2;
  choice: Choice | null;
  flags: Record<string, true>;
  prayer: number;
  healed: boolean;
  said: number;
  trips: number;
  p2: P2Save;
  p3: P3Save;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scene: Scene;
  phase: number;
}

export const SAVE_KEY = "enara.v2";
/** What the forest slice writes today: `{ v: 1, prayer, healed, x, z, yaw, choice }`. */
export const LEGACY_KEY = "enara.forest-limp.v1";

/** The Godot flag names Path 2 sets, unchanged, because the ending reads them by name. */
export const FLAGS = {
  gaveAlms: "gave_alms_babel",
  askedBeggar: "asked_beggar_babel",
  ignoredBeggar: "ignored_beggar_babel",
  demandedFlint: "demanded_flint_babel",
  forgaveThief: "forgave_thief_babel",
  ignoredThief: "ignored_thief_babel",
  cheeredKing: "cheered_babel_king",
  silentAtKing: "silent_at_babel_king",
  prayedAtKing: "prayed_at_babel_king",
  climbed: "babel_climbed",
  descended: "babel_descended",
} as const;

export const EMPTY_P2: P2Save = { beggar: null, flint: null, king: null, climb: 0, punished: false, glided: false };
export const EMPTY_P3: P3Save = { gate: null, pilgrim: null, verse: 0, whispers: 0, misses: 0, storm: false, dawn: false };

function store(): Storage | null {
  try {
    return (globalThis as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
}

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

/** A v1 save is the forest's: it knows the prayer and the choice, and nothing of either path's beats, so it resumes
 *  at that path's opening rather than inventing progress. */
function fromV1(raw: Record<string, unknown>): Save {
  const choice = raw.choice === "idol" || raw.choice === "babel" || raw.choice === "monastery" ? raw.choice : null;
  const healed = Boolean(raw.healed) || num(raw.prayer, 0) >= 8;
  return {
    v: 2,
    choice,
    flags: {},
    prayer: num(raw.prayer, 0),
    healed,
    said: 0,
    trips: 0,
    p2: { ...EMPTY_P2 },
    p3: { ...EMPTY_P3 },
    x: num(raw.x, 0),
    y: 0,
    z: num(raw.z, 0),
    yaw: num(raw.yaw, Math.PI),
    scene: choice === "babel" ? "p2" : choice === "monastery" ? "p3" : "forest",
    phase: 1,
  };
}

/** The one slot, read once when a composition's module loads. v2 first, then a migrated v1, then nothing. */
export function readSave(): Save | null {
  const s = store();
  if (!s) return null;
  try {
    const v2 = s.getItem(SAVE_KEY);
    if (v2) {
      const raw = JSON.parse(v2) as Partial<Save>;
      return {
        v: 2,
        choice: raw.choice === "idol" || raw.choice === "babel" || raw.choice === "monastery" ? raw.choice : null,
        flags: raw.flags ?? {},
        prayer: num(raw.prayer, 0),
        healed: Boolean(raw.healed),
        said: num(raw.said, 0),
        trips: num(raw.trips, 0),
        p2: { ...EMPTY_P2, ...(raw.p2 ?? {}) },
        p3: { ...EMPTY_P3, ...(raw.p3 ?? {}) },
        x: num(raw.x, 0),
        y: num(raw.y, 0),
        z: num(raw.z, 0),
        yaw: num(raw.yaw, Math.PI),
        scene: raw.scene ?? "forest",
        phase: num(raw.phase, 1),
      };
    }
    const v1 = s.getItem(LEGACY_KEY);
    if (v1) return fromV1(JSON.parse(v1) as Record<string, unknown>);
  } catch {
    return null;
  }
  return null;
}

/** Merge a patch into the slot. A save that cannot be written never stops the game. */
export function writeSave(patch: Partial<Save>) {
  const s = store();
  if (!s) return;
  try {
    const current = readSave();
    const next: Save = { ...(current ?? fromV1({})), ...patch, v: 2 };
    s.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    // a game keeps going without a save file
  }
}

/** What the composition found when it booted: the one line that proves a save survived a relaunch. */
export function bootLine(): string {
  const s = store();
  if (!s) return "boot: no localStorage";
  try {
    if (s.getItem(SAVE_KEY)) {
      const save = readSave();
      if (!save) return "boot: save v2 unreadable";
      return `boot: save v2 choice ${save.choice ?? "-"} scene ${save.scene} phase ${save.phase} p2.beggar ${save.p2.beggar ?? "-"} p2.flint ${save.p2.flint ?? "-"} p2.king ${save.p2.king ?? "-"}`;
    }
    const v1 = s.getItem(LEGACY_KEY);
    if (v1) {
      const save = fromV1(JSON.parse(v1) as Record<string, unknown>);
      return `boot: save v1 migrated — choice ${save.choice ?? "-"} healed ${save.healed ? 1 : 0}`;
    }
    return "boot: no save — the path's first frame";
  } catch {
    return "boot: save unreadable — the path's first frame";
  }
}
