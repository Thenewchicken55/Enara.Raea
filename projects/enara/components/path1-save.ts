// Path 1's checkpoint, kept as three names over the one store: components/game-save.ts owns the slot (the file-backed
// `enara.v2` at ~/.raea/enara/enara.v2.json), and Path 1's block is the one handoffs/path1-content.md §1.2 names,
// `{ scene: "p1", phase, line, beat, z, x, yaw, flags, prayerLocked, ending, route }`, stored under the slot's `p1` field.
//
// There is no second implementation and no second store here: the page a composition runs on has no localStorage, so a
// storage adapter of its own would write nowhere the player can read (OPEN-9, logs/verify/boot-no-localstorage.json).
import { clearSave, loadSave, writeSave } from "./game-save";

export interface P1Block {
  scene: "p1";
  phase: number;
  line: string | null;
  /** the named beat the phase was waiting on: phases 4, 5, 7, 10, 11 and 12 act on it and not on position */
  beat: string;
  z: number;
  x: number;
  yaw: number;
  flags: Record<string, true>;
  prayerLocked: boolean;
  ending: "covenant" | "church" | null;
  route: "covenant" | "church" | null;
}

/** Path 1's checkpoint, or null: saving off, no store, no slot, or a slot that is some other scene's. */
export function readPath1(): P1Block | null {
  const block = loadSave()?.p1 as P1Block | undefined;
  return block && block.scene === "p1" ? block : null;
}

/** Path 1's checkpoint, written whole into the slot; the shared fields stay shared (§1.2). */
export function writePath1(block: P1Block, shared: { choice: "idol"; prayer: number; healed: boolean }): void {
  writeSave({ ...shared, scene: "p1", p1: { ...block }, x: block.x, z: block.z, yaw: block.yaw });
}

/** The end cards clear the slot (§2.4), as the forest's card does. */
export function clearPath1(): void {
  clearSave();
}
