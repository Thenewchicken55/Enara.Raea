// The trail through the forest: one curve, and everything placed against it, so the walk, the trees and the
// wreckage agree on where the path is.

/** Metres. The walk starts at the crash (z ~ 7) and goes toward -z, into the trees. */
export const TRAIL_START = 9;
export const TRAIL_END = -96;
/** How far off the centre line the player can stray before the trees stop them. */
export const TRAIL_HALF = 2.4;

/** The centre line's x at a given z. Gentle, so the corridor reads as a path and not a slalom. */
export function pathX(z: number): number {
  return 2.6 * Math.sin(z * 0.042) + 1.05 * Math.sin(z * 0.11 + 0.7);
}

/** The path's heading (about y) at a given z: 0 walks toward +z, π toward -z. */
export function pathHeading(z: number): number {
  const d = 0.05;
  return Math.atan2(pathX(z + d) - pathX(z - d), 2 * d);
}

/** A seeded number in [0, 1) from an integer: the same forest on every frame, render and play. */
export function seed(n: number): number {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}
