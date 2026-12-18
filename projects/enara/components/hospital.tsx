// Enara — the Ending's room: a hospital ward at morning, seen from the bed. Nothing here holds state; every placement
// is fixed and only the light and the camera move. The one thing that is not like the rest of the game is the time of
// day: this is the only scene that is not night, so the window is the hero and the sun's pool is the warm light.
//
// Surfaces: every solid carries albedo + normal + roughness from assets/tex (components/surfaces.tsx), and no prop is
// one flat primitive — the bed has frame, legs, castors, side rails, headboard slats, mattress, pillow, blanket with
// folds and the shape of the man under it; the monitor has a base, a column, a yoke and a bezel; the IV stand has a
// five-wheel base, a telescoped pole, a hook, a bag and the tube running to the arm; the window has a frame, a sill, a
// mullion, a transom, a rail and tied-back curtains, and the morning behind it (sky, horizon, sun, treeline, a far
// roof). `flat` draws the same shapes as one untextured grey each under one light: the "before" the art bar names.
import { Bloom, Cylinder, Fog, Plane3d, Sphere, Torus } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { Capsule3d, Cuboid, Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Grade } from "raea/post_process";
import { litGrade } from "./night-light";
import { StandardMaterial } from "raea/pbr";
import { surf, type SurfaceOptions, type SurfaceSet } from "./surfaces";

/** The room, in metres. The far wall is the window's; the bed head is at the near end, where the eyes are. */
export const ROOM = { x0: -3.0, x1: 3.0, z0: -3.4, z1: 2.3, h: 2.72 };
/** Where the patient's eyes are, and where the bed's centre line runs. */
export const EYE = { x: 0.35, y: 1.1, z: 1.52 };
export const BED_X = 0.35;
/** The window's opening, and the door's, on the far wall. */
export const WINDOW = { x0: -2.45, x1: -0.8, y0: 0.98, y1: 2.18 };
export const DOOR = { x0: 1.2, x1: 2.06, y0: 0, y1: 2.06 };

export interface HospitalFrame {
  frame: number;
  /** the point the eyes are on: the doctor's face, the window, the ceiling */
  gaze: [number, number, number];
  /** the man's breath, 0..1, and how far the morning has come up (0.55 at the fade-in, 1 at the end) */
  breath: number;
  morning: number;
  /** the bedside lamp, 0..1 */
  lamp: number;
  /** the "before": one flat grey per prop under one light, no maps, no rig */
  flat?: boolean;
  quality?: "low" | "medium" | "high";
}

type Vec = [number, number, number];

/** The one material call: the textured PBR set, or — in the "before" — a single flat grey. */
const M = (flat: boolean) => (set: SurfaceSet, o: SurfaceOptions = {}) => (flat ? <StandardMaterial base_color="#9aa0a6" /> : surf(set, o));

function part(flat: boolean, welded = false) {
  const mat = M(flat);

  const box = (name: string, at: Vec, half: Vec, set: SurfaceSet, o: SurfaceOptions & { rot?: Vec; weld?: boolean } = {}) => (
    <Mesh3d key={name} name={name} allowOverlap={o.weld ?? welded} transform={Transform.fromXyz(...at).withRotation(Quat.fromEuler("XYZ", ...(o.rot ?? [0, 0, 0])))}>
      <Cuboid half_size={half} />
      {mat(set, o)}
    </Mesh3d>
  );

  const cyl = (name: string, at: Vec, radius: number, halfH: number, set: SurfaceSet, o: SurfaceOptions & { rot?: Vec; weld?: boolean } = {}) => (
    <Mesh3d key={name} name={name} allowOverlap={o.weld ?? welded} transform={Transform.fromXyz(...at).withRotation(Quat.fromEuler("XYZ", ...(o.rot ?? [0, 0, 0])))}>
      <Cylinder radius={radius} half_height={halfH} />
      {mat(set, o)}
    </Mesh3d>
  );

  const sph = (name: string, at: Vec, radius: number, set: SurfaceSet, o: SurfaceOptions & { rot?: Vec; scale?: Vec; weld?: boolean } = {}) => (
    <Mesh3d
      key={name}
      name={name}
      allowOverlap={o.weld ?? welded}
      transform={Transform.fromXyz(...at)
        .withRotation(Quat.fromEuler("XYZ", ...(o.rot ?? [0, 0, 0])))
        .withScale(o.scale ?? 1)}
    >
      <Sphere radius={radius} />
      {mat(set, o)}
    </Mesh3d>
  );

  const tor = (name: string, at: Vec, major: number, minor: number, set: SurfaceSet, o: SurfaceOptions & { rot?: Vec; weld?: boolean } = {}) => (
    <Mesh3d key={name} name={name} allowOverlap={o.weld ?? welded} transform={Transform.fromXyz(...at).withRotation(Quat.fromEuler("XYZ", ...(o.rot ?? [0, 0, 0])))}>
      <Torus major_radius={major} minor_radius={minor} />
      {mat(set, o)}
    </Mesh3d>
  );

  const plane = (name: string, at: Vec, half: [number, number], normal: Vec, set: SurfaceSet, o: SurfaceOptions = {}) => (
    <Mesh3d key={name} name={name} transform={Transform.fromXyz(...at)}>
      <Plane3d half_size={half} normal={normal} />
      {mat(set, o)}
    </Mesh3d>
  );

  const capsule = (name: string, at: Vec, radius: number, halfLength: number, set: SurfaceSet, o: SurfaceOptions & { rot?: Vec; weld?: boolean } = {}) => (
    <Mesh3d key={name} name={name} allowOverlap={o.weld ?? welded} transform={Transform.fromXyz(...at).withRotation(Quat.fromEuler("XYZ", ...(o.rot ?? [0, 0, 0])))}>
      <Capsule3d radius={radius} half_length={halfLength} />
      {mat(set, o)}
    </Mesh3d>
  );

  return { box, cyl, sph, tor, plane, capsule };
}

/** The shell: floor, ceiling, the far wall with its two openings, the two side walls. */
function shell(flat: boolean) {
  const { box, plane } = part(flat);
  const { z0, z1, h } = ROOM;
  const parts = [
    // the vinyl floor, its seams read in the map
    plane("floor", [0, 0.002, (z0 + z1) / 2], [3.0, (z1 - z0) / 2], [0, 1, 0], "tile", { tile: [5, 8], tint: "#7f8478", roughness: 0.72, reflectance: 0.06 }),
    // the ceiling, warm lime wash, a touch darker than the walls
    plane("ceiling", [0, h - 0.004, (z0 + z1) / 2], [3.0, (z1 - z0) / 2], [0, -1, 0], "plaster", { tile: [5, 4], tint: "#b9b6ac" }),
    // the left wall, and its dado rail
    box("wall-left", [-3.06, h / 2, (z0 + z1) / 2], [0.06, h / 2, (z1 - z0) / 2], "plaster", { tile: [5, 3], tint: "#cdc8bb" }),
    box("wall-left-dado", [-2.985, 0.92, (z0 + z1) / 2], [0.012, 0.035, (z1 - z0) / 2], "wood", { tile: [10, 1], tint: "#b3ab99" }),
    box("wall-left-skirting", [-2.985, 0.06, (z0 + z1) / 2], [0.018, 0.06, (z1 - z0) / 2], "wood", { tile: [10, 1], tint: "#9a9384" }),
    // the right wall
    box("wall-right", [3.06, h / 2, (z0 + z1) / 2], [0.06, h / 2, (z1 - z0) / 2], "plaster", { tile: [5, 3], tint: "#c6c1b4" }),
    box("wall-right-dado", [2.985, 0.92, (z0 + z1) / 2], [0.012, 0.035, (z1 - z0) / 2], "wood", { tile: [10, 1], tint: "#ada594" }),
    box("wall-right-skirting", [2.985, 0.06, (z0 + z1) / 2], [0.018, 0.06, (z1 - z0) / 2], "wood", { tile: [10, 1], tint: "#9a9384" }),
    // the near wall behind the bed head (behind the eyes: it exists so the room closes)
    box("wall-near", [0, h / 2, z1 + 0.06], [3.06, h / 2, 0.06], "plaster", { tile: [5, 3], tint: "#b3aea2" }),
  ];

  // the far wall, in pieces around the window and the door
  const wz = z0 - 0.06;
  const piece = (name: string, x0: number, x1: number, y0: number, y1: number, tint: string) =>
    box(name, [(x0 + x1) / 2, (y0 + y1) / 2, wz], [(x1 - x0) / 2, (y1 - y0) / 2, 0.06], "plaster", { tile: [2.4, 2.4], tint });
  parts.push(
    piece("far-left", ROOM.x0 - 0.06, WINDOW.x0, 0, h, "#cac5b8"),
    piece("far-mid", WINDOW.x1, DOOR.x0, 0, h, "#cac5b8"),
    piece("far-right", DOOR.x1, ROOM.x1 + 0.06, 0, h, "#cac5b8"),
    piece("far-sill", WINDOW.x0, WINDOW.x1, 0, WINDOW.y0, "#c2bdb0"),
    piece("far-window-head", WINDOW.x0, WINDOW.x1, WINDOW.y1, h, "#cac5b8"),
    piece("far-door-head", DOOR.x0, DOOR.x1, DOOR.y1, h, "#cac5b8"),
  );
  return parts;
}

/** The window: frame, mullion, transom, sill, the rail and the tied-back curtains. */
function windowUnit(flat: boolean) {
  const { box, cyl, tor } = part(flat, true);
  const { x0, x1, y0, y1 } = WINDOW;
  const z = ROOM.z0 + 0.02;
  const frameTint = "#d8d3c4";
  const parts = [
    // the reveal, so the opening has a depth
    box("win-reveal-l", [x0 - 0.03, (y0 + y1) / 2, z + 0.03], [0.03, (y1 - y0) / 2, 0.09], "plaster", { tile: [1, 1], tint: "#b9b3a5" }),
    box("win-reveal-r", [x1 + 0.03, (y0 + y1) / 2, z + 0.03], [0.03, (y1 - y0) / 2, 0.09], "plaster", { tile: [1, 1], tint: "#b9b3a5" }),
    box("win-reveal-t", [(x0 + x1) / 2, y1 + 0.03, z + 0.03], [(x1 - x0) / 2 + 0.03, 0.03, 0.09], "plaster", { tile: [1, 1], tint: "#b9b3a5" }),
    // the frame and its cross
    box("win-frame-l", [x0 + 0.025, (y0 + y1) / 2, z + 0.02], [0.025, (y1 - y0) / 2, 0.045], "wood", { tile: [1, 3], tint: frameTint }),
    box("win-frame-r", [x1 - 0.025, (y0 + y1) / 2, z + 0.02], [0.025, (y1 - y0) / 2, 0.045], "wood", { tile: [1, 3], tint: frameTint }),
    box("win-frame-t", [(x0 + x1) / 2, y1 - 0.025, z + 0.02], [(x1 - x0) / 2, 0.025, 0.045], "wood", { tile: [3, 1], tint: frameTint }),
    box("win-frame-b", [(x0 + x1) / 2, y0 + 0.025, z + 0.02], [(x1 - x0) / 2, 0.025, 0.045], "wood", { tile: [3, 1], tint: frameTint }),
    box("win-mullion", [(x0 + x1) / 2, (y0 + y1) / 2, z + 0.015], [0.018, (y1 - y0) / 2, 0.032], "wood", { tile: [1, 3], tint: frameTint }),
    box("win-transom", [(x0 + x1) / 2, y1 - 0.45, z + 0.015], [(x1 - x0) / 2, 0.016, 0.032], "wood", { tile: [3, 1], tint: frameTint }),
    // the sill: a stone ledge with a lip
    box("win-sill", [(x0 + x1) / 2, y0 - 0.02, z + 0.09], [(x1 - x0) / 2 + 0.06, 0.025, 0.11], "stone", { tile: [2, 1], tint: "#c9c4b6" }),
    // the rail, and the curtains bunched at both edges
    cyl("curtain-rail", [(x0 + x1) / 2, y1 + 0.22, z + 0.2], 0.018, (x1 - x0) / 2 + 0.22, "gold", { rot: [0, 0, Math.PI / 2], tile: [4, 1], tint: "#a89a80", metal: 0.4 }),
    tor("curtain-rail-l", [x0 - 0.24, y1 + 0.22, z + 0.2], 0.03, 0.011, "gold", { rot: [0, Math.PI / 2, 0], tile: [1, 1], tint: "#a89a80" }),
    tor("curtain-rail-r", [x1 + 0.24, y1 + 0.22, z + 0.2], 0.03, 0.011, "gold", { rot: [0, Math.PI / 2, 0], tile: [1, 1], tint: "#a89a80" }),
  ];
  // the curtains: a fold is a thin slab turned a little; seven of them a side, longer at the outer edge
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const left = i % 2 === 0;
    const x = left ? x0 - 0.2 + t * 0.34 : x1 + 0.2 - t * 0.34;
    const top = y1 + 0.19;
    const drop = 1.34 - t * 0.5;
    parts.push(
      box(`curtain-${left ? "l" : "r"}-${i}`, [x, top - drop / 2, z + 0.2 + (left ? t : -t) * 0.05], [0.028, drop / 2, 0.035], "cloth", {
        rot: [0, left ? 0.28 : -0.28, left ? 0.06 : -0.06],
        tile: [1, 3],
        tint: "#cfcabd",
      }),
    );
  }
  return parts;
}

/** The morning outside: the sky step by step from cold to warm, the treeline, a far roof, and the sun's glow behind it. */
function outside(flat: boolean, rise: number) {
  const { plane, sph, box, cyl } = part(flat);
  const z = ROOM.z0 - 3.4;
  // the sky's own bands: the top of the glass is still night's blue, the horizon is the sun's
  const bands: Array<[string, number, number, number]> = [
    ["#b9c9d6", 2.55, 0.42, 1.5],
    ["#d9cfc2", 2.14, 0.34, 1.9],
    ["#f0d2a6", 1.78, 0.3, 2.5],
    ["#f6d9a4", 1.48, 0.3, 3.1],
  ];
  const parts = bands.map(([tone, y, half, glow], i) => plane(`sky-${i}`, [0, y, z], [9, half], [0, 0, 1], "plaster", { tile: [1, 1], tint: tone, emissive: tone, emissiveIntensity: glow * rise, roughness: 1 }));
  parts.push(
    // the sun, low and still behind the trees: a glow, not a lamp
    sph("sun-glow", [-2.15, 1.62, z + 1.2], 0.42, "gold", { weld: true, tile: [1, 1], tint: "#ffe6bd", emissive: "#ffe0ae", emissiveIntensity: 2.0 }),
    sph("sun", [-2.15, 1.62, z + 1.1], 0.14, "gold", { weld: true, tile: [1, 1], tint: "#fff4d8", emissive: "#fff2d0", emissiveIntensity: 5.0 }),
    // the trees, with air between them, and the far roofs under them
    box("far-roof", [1.9, 0.98, z + 2.6], [4.6, 0.09, 0.9], "stone", { tile: [6, 2], tint: "#3a3d36" }),
    box("far-roof-2", [-3.6, 0.9, z + 2.4], [1.8, 0.15, 0.8], "stone", { tile: [3, 1], tint: "#31342d" }),
  );
  for (let i = 0; i < 9; i++) {
    const x = -6.2 + i * 1.42;
    const h = 1.62 + ((i * 37) % 7) * 0.13;
    parts.push(
      box(`treeline-${i}`, [x, 0.96 + h / 2, z + 1.6], [0.3, h / 2, 0.3], "stone", { tile: [1, 1], tint: "#20241d" }),
      cyl(`treetrunk-${i}`, [x, 0.98 + h * 0.42, z + 1.65], 0.055, h * 0.42, "bark", { tile: [1, 2], tint: "#2a2b24" }),
    );
  }
  return parts;
}

/** The bed, the man under the blanket, and the headboard he is propped against. */
function bed(flat: boolean, breath: number) {
  const { box, cyl, sph, tor, capsule } = part(flat, true);
  const x = BED_X;
  const parts = [
    // the frame: two iron rails and a foot end
    box("bed-rail-l", [x - 0.7, 0.44, 0.86], [0.035, 0.05, 0.98], "gold", { tile: [1, 6], tint: "#8d9096", metal: 0.5, roughness: 0.9 }),
    box("bed-rail-r", [x + 0.7, 0.44, 0.86], [0.035, 0.05, 0.98], "gold", { tile: [1, 6], tint: "#8d9096", metal: 0.5, roughness: 0.9 }),
    box("bed-foot-bar", [x, 0.44, -0.1], [0.72, 0.05, 0.035], "gold", { tile: [4, 1], tint: "#8d9096", metal: 0.5 }),
    box("bed-head-bar", [x, 0.44, 1.82], [0.72, 0.05, 0.035], "gold", { tile: [4, 1], tint: "#8d9096", metal: 0.5 }),
    // the mattress: its ticking, its piping, the seam down the middle
    box("mattress", [x, 0.55, 0.86], [0.62, 0.075, 0.98], "cloth", { tile: [3, 5], tint: "#cfc8b8" }),
    box("mattress-pipe", [x, 0.625, 0.86], [0.63, 0.008, 0.99], "cloth", { tile: [3, 5], tint: "#bdb5a4" }),
    // the headboard: a timber frame he is propped against, with slats
    box("head-frame-l", [x - 0.74, 0.92, 1.9], [0.045, 0.5, 0.045], "wood", { tile: [1, 3], tint: "#b9a88c" }),
    box("head-frame-r", [x + 0.74, 0.92, 1.9], [0.045, 0.5, 0.045], "wood", { tile: [1, 3], tint: "#b9a88c" }),
    box("head-top", [x, 1.4, 1.9], [0.79, 0.05, 0.05], "wood", { tile: [4, 1], tint: "#c2b194" }),
    box("head-panel", [x, 1.05, 1.93], [0.72, 0.32, 0.025], "wood", { tile: [4, 2], tint: "#a99a80" }),
    // the pillow: a squash of linen under the head
    sph("pillow", [x, 0.68, 1.6], 0.5, "cloth", { scale: [1.1, 0.36, 0.62], tile: [2, 2], tint: "#ddd6c6" }),
    sph("pillow-crease", [x + 0.16, 0.7, 1.58], 0.34, "cloth", { scale: [1.05, 0.3, 0.55], tile: [2, 2], tint: "#cbc3b2" }),
    // the man under the blanket: chest, belly, a knee, and the feet at the end of the bed
    // the blanket over him: his chest, his legs, his knees, his feet, all under one cloth
    box("blanket", [x, 0.68, 0.66], [0.635, 0.075, 0.84], "cloth", { tile: [4, 5], tint: "#9b9b91" }),
    box("blanket-drape-l", [x - 0.635, 0.55, 0.6], [0.012, 0.07, 0.78], "cloth", { rot: [0, 0, 0.05], tile: [1, 5], tint: "#93938a" }),
    box("blanket-drape-r", [x + 0.635, 0.55, 0.6], [0.012, 0.07, 0.78], "cloth", { rot: [0, 0, -0.05], tile: [1, 5], tint: "#93938a" }),
    box("body-chest", [x + 0.02, 0.74 + breath * 0.004, 1.1], [0.34, 0.055, 0.26], "cloth", { tile: [3, 3], tint: "#b4ae9f" }),
    capsule("body-thigh", [x + 0.01, 0.77, 0.62], 0.16, 0.36, "cloth", { rot: [Math.PI / 2, 0, 0], tile: [3, 3], tint: "#bdb7a8" }),
    capsule("body-knee", [x + 0.02, 0.79, 0.3], 0.175, 0.09, "cloth", { rot: [Math.PI / 2, 0, 0], tile: [3, 3], tint: "#c3bdad" }),
    capsule("body-shin", [x + 0.02, 0.75, 0.0], 0.135, 0.16, "cloth", { rot: [Math.PI / 2, 0, 0], tile: [2, 2], tint: "#b8b2a3" }),
    capsule("body-feet", [x + 0.03, 0.74, -0.14], 0.11, 0.05, "cloth", { rot: [Math.PI / 2, 0, 0], tile: [2, 2], tint: "#aea89a" }),
    // the sheet turned down over the chest, and the blanket's folds down the length of him
    box("sheet-turn", [x, 0.77, 1.36], [0.5, 0.028, 0.085], "cloth", { rot: [0.16, 0, 0], tile: [3, 1], tint: "#e2dbcb" }),
    box("blanket-fold-a", [x - 0.22, 0.78, 0.44], [0.045, 0.04, 0.5], "cloth", { rot: [0, 0.05, 0.04], tile: [1, 5], tint: "#8c8c83" }),
    box("blanket-fold-b", [x + 0.24, 0.79, 0.36], [0.04, 0.035, 0.45], "cloth", { rot: [0, -0.04, -0.03], tile: [1, 5], tint: "#a3a398" }),
    box("blanket-hem", [x, 0.7, -0.16], [0.5, 0.06, 0.022], "cloth", { tile: [4, 1], tint: "#87877e" }),
    // the folded spare blanket on the foot of the bed
    box("foot-blanket", [x, 0.75, -0.02], [0.5, 0.062, 0.16], "cloth", { tile: [3, 1], tint: "#8b8d88" }),
    box("foot-blanket-2", [x, 0.815, -0.02], [0.48, 0.05, 0.15], "cloth", { tile: [3, 1], tint: "#7f817c" }),
  ];
  // the castors and the legs
  for (const [i, [dx, dz]] of [
    [-0.62, -0.04],
    [0.62, -0.04],
    [-0.62, 1.76],
    [0.62, 1.76],
  ].entries()) {
    parts.push(
      cyl(`bed-leg-${i}`, [x + dx, 0.22, dz], 0.026, 0.22, "gold", { tile: [1, 1], tint: "#8d9096", metal: 0.5 }),
      cyl(`bed-castor-${i}`, [x + dx, 0.06, dz], 0.058, 0.022, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#5f6166", metal: 0.35 }),
      sph(`bed-castor-hub-${i}`, [x + dx, 0.055, dz], 0.022, "gold", { tile: [1, 1], tint: "#71737a", metal: 0.4 }),
    );
  }
  // the side rails: a top bar, two uprights, a lower bar — hospital steel
  for (const [side, dx] of [
    ["l", -0.68],
    ["r", 0.68],
  ] as const) {
    parts.push(
      box(`rail-${side}-top`, [x + dx, 0.94, 1.1], [0.022, 0.022, 0.36], "gold", { tile: [1, 4], tint: "#a7aab0", metal: 0.55 }),
      box(`rail-${side}-low`, [x + dx, 0.78, 1.1], [0.019, 0.019, 0.34], "gold", { tile: [1, 4], tint: "#9b9ea4", metal: 0.5 }),
      cyl(`rail-${side}-up-a`, [x + dx, 0.86, 1.44], 0.016, 0.09, "gold", { weld: true, tile: [1, 1], tint: "#a7aab0", metal: 0.55 }),
      cyl(`rail-${side}-up-b`, [x + dx, 0.86, 0.76], 0.016, 0.09, "gold", { weld: true, tile: [1, 1], tint: "#a7aab0", metal: 0.55 }),
    );
  }
  // the chart clip on the foot rail
  parts.push(
    box("chart", [x + 0.3, 0.52, -0.12], [0.11, 0.075, 0.006], "plaster", { rot: [-0.2, 0, 0], tile: [1, 1], tint: "#e4ddcc" }),
    tor("chart-clip", [x + 0.3, 0.6, -0.135], 0.02, 0.006, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#9fa2a8" }),
  );
  return parts;
}

/** The monitor on its stand: base, column, yoke, bezel, the screen and its waveform. */
function monitor(flat: boolean, frame: number) {
  const { box, cyl, sph } = part(flat, true);
  const x = 1.42;
  const z = 0.5;
  const parts = [
    cyl("mon-base", [x, 0.02, z], 0.24, 0.02, "gold", { tile: [2, 2], tint: "#7d8086", metal: 0.45 }),
    cyl("mon-wheel-a", [x - 0.16, 0.035, z + 0.16], 0.035, 0.012, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#55575c" }),
    cyl("mon-wheel-b", [x + 0.16, 0.035, z + 0.16], 0.035, 0.012, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#55575c" }),
    cyl("mon-wheel-c", [x, 0.035, z - 0.18], 0.035, 0.012, "gold", { rot: [Math.PI / 2, 0, 0], tile: [1, 1], tint: "#55575c" }),
    cyl("mon-column", [x, 0.62, z], 0.028, 0.58, "gold", { tile: [1, 6], tint: "#8f9298", metal: 0.5 }),
    cyl("mon-collar", [x, 0.9, z], 0.042, 0.04, "gold", { weld: true, tile: [1, 1], tint: "#6d7076", metal: 0.5 }),
    // the head, turned toward the bed
    box("mon-head", [x - 0.02, 1.06, z], [0.24, 0.19, 0.055], "gold", { weld: true, rot: [0.1, -0.34, 0], tile: [2, 2], tint: "#c3c5c8", metal: 0.25 }),
    box("mon-bezel", [x - 0.035, 1.06, z], [0.225, 0.175, 0.012], "gold", { weld: true, rot: [0.1, -0.34, 0], tile: [2, 2], tint: "#4c4e52", metal: 0.2 }),
    <Mesh3d key="mon-screen" name="mon-screen" allowOverlap transform={Transform.fromXyz(x - 0.045, 1.06, z).withRotation(Quat.fromEuler("XYZ", 0.1, -0.34, 0))}>
      <Cuboid half_size={[0.2, 0.15, 0.004]} />
      <StandardMaterial base_color="#0b1512" emissive="#1d5c46" emissiveIntensity={flat ? 0 : 0.5} perceptual_roughness={0.12} metallic={0} reflectance={0.12} />
    </Mesh3d>,
    // its knobs and the cuff hosing
    cyl("mon-knob-a", [x - 0.16, 0.9, z + 0.03], 0.016, 0.01, "gold", { rot: [Math.PI / 2, 0, 0], tile: [1, 1], tint: "#55575c" }),
    cyl("mon-knob-b", [x - 0.1, 0.9, z + 0.03], 0.014, 0.01, "gold", { rot: [Math.PI / 2, 0, 0], tile: [1, 1], tint: "#55575c" }),
  ];
  // the trace: one beat's worth of slabs, static, so nothing is rebuilt per frame
  const wave = [0.0, 0.02, 0.05, 0.3, -0.18, 0.06, 0.01, 0, 0.015, 0.02, 0.0, 0.01];
  for (const [i, v] of wave.entries()) {
    parts.push(
      <Mesh3d
        key={`mon-wave-${i}`}
        name={`mon-wave-${i}`}
        allowOverlap
        transform={Transform.fromXyz(x - 0.11 + i * 0.019, 1.07 + v * 0.18, z + 0.005).withRotation(Quat.fromEuler("XYZ", 0.1, -0.34, 0))}
      >
        <Cuboid half_size={[0.0075, 0.004, 0.001]} />
        <StandardMaterial base_color="#0b1512" emissive="#5fdcae" emissiveIntensity={flat ? 0 : 2.4} perceptual_roughness={1} metallic={0} />
      </Mesh3d>,
    );
  }
  // the pulse's number, as three bars of a seven-segment readout
  for (let i = 0; i < 3; i++) {
    const on = [1, 1, 1][i] === 1;
    parts.push(
      box(`mon-digit-${i}`, [x - 0.14 + i * 0.045, 1.2, z + 0.005], [0.014, 0.022, 0.001], "plaster", {
        rot: [0.1, -0.34, 0],
        tile: [1, 1],
        tint: "#0d1a16",
        emissive: on ? "#7ae0b4" : "#0d1a16",
        emissiveIntensity: on ? 1.8 : 0,
      }),
    );
  }
  return parts;
}

/** The IV stand: its five wheels, the pole, the hook, the bag, and the line running to his arm. */
function ivStand(flat: boolean) {
  const { box, cyl, sph, tor } = part(flat, true);
  const x = -0.34;
  const z = 0.86;
  const parts = [
    cyl("iv-hub", [x, 0.09, z], 0.05, 0.02, "gold", { tile: [1, 1], tint: "#8f9298", metal: 0.45 }),
    cyl("iv-pole", [x, 0.95, z], 0.016, 0.87, "gold", { tile: [1, 8], tint: "#a3a6ac", metal: 0.55 }),
    cyl("iv-pole-top", [x, 0.02 + 1.9, z], 0.011, 0.12, "gold", { tile: [1, 2], tint: "#b0b3b9", metal: 0.55 }),
    tor("iv-hook", [x + 0.055, 1.98, z], 0.045, 0.008, "gold", { rot: [0, Math.PI / 2, 0], tile: [1, 1], tint: "#b0b3b9", metal: 0.5 }),
    // the bag: a soft body with a shoulder and a label band
    box("iv-bag", [x + 0.06, 1.78, z], [0.055, 0.115, 0.038], "cloth", { rot: [0, 0, 0.02], tile: [1, 2], tint: "#cfd3cc" }),
    box("iv-bag-label", [x + 0.06, 1.78, z + 0.04], [0.04, 0.05, 0.002], "plaster", { tile: [1, 1], tint: "#dfe2d8" }),
    box("iv-bag-neck", [x + 0.06, 1.9, z], [0.022, 0.022, 0.02], "cloth", { tile: [1, 1], tint: "#c3c7c0" }),
    // the drip chamber and the line: short cylinders down and across to the arm
    cyl("iv-drip", [x + 0.06, 1.6, z], 0.017, 0.035, "cloth", { tile: [1, 1], tint: "#c9cdc6" }),
  ];
  // the line hangs in one plane (y down, z toward the arm), so a single turn about x lays each segment along it
  const lineX = x + 0.1;
  const path: Vec[] = [
    [lineX, 1.56, z],
    [lineX, 1.34, z - 0.06],
    [lineX, 1.12, z - 0.16],
    [lineX, 0.94, z - 0.3],
    [lineX, 0.84, z - 0.44],
  ];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const mid: Vec = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    parts.push(cyl(`iv-line-${i}`, mid, 0.0045, Math.hypot(dy, dz) / 2, "cloth", { rot: [Math.atan2(dz, dy), 0, 0], tile: [1, 1], tint: "#bfc3bc" }));
  }
  // the wheels
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    parts.push(sph(`iv-wheel-${i}`, [x + Math.cos(a) * 0.17, 0.035, z + Math.sin(a) * 0.17], 0.032, "gold", { scale: [1, 0.62, 1], tile: [1, 1], tint: "#4e5055", metal: 0.3 }));
  }
  // the arm it goes into: his own, under the sheet, with the cannula taped down
  parts.push(
    sph("his-forearm", [BED_X - 0.34, 0.79, 1.05], 0.36, "plaster", { scale: [0.3, 0.2, 0.42], tile: [1, 1], tint: "#8f857a" }),
    box("his-wrist-tape", [BED_X - 0.62, 0.79, 0.94], [0.025, 0.012, 0.045], "cloth", { rot: [0, 0.3, 0], tile: [1, 1], tint: "#d8d2c2" }),
  );
  return parts;
}

/** The visitor's chair with a coat over it, and the bedside locker with the jug and the lamp. */
function furniture(flat: boolean, lamp: number) {
  const { box, cyl, sph, tor, plane } = part(flat, true);
  const parts = [
    // legs, seat, back posts, slats, armrests
    ...([
      [-0.2, 0.18],
      [0.2, 0.18],
      [-0.2, -0.18],
      [0.2, -0.18],
    ] as const).map(([dx, dz], i) => cyl(`chair-leg-${i}`, [-2.05 + dx, 0.23, -0.72 + dz], 0.018, 0.23, "wood", { rot: [dz > 0 ? 0.06 : -0.06, 0, 0], tile: [1, 3], tint: "#a08e74" })),
    box("chair-seat", [-2.05, 0.47, -0.72], [0.23, 0.025, 0.21], "wood", { rot: [0, 0.22, 0], tile: [2, 2], tint: "#b8a586" }),
    box("chair-seat-rail", [-2.05, 0.44, -0.72], [0.21, 0.012, 0.19], "wood", { rot: [0, 0.22, 0], tile: [2, 2], tint: "#94836b" }),
    cyl("chair-post-l", [-2.21, 0.72, -0.93], 0.019, 0.26, "wood", { tile: [1, 3], tint: "#9d8b71" }),
    cyl("chair-post-r", [-1.89, 0.72, -0.86], 0.019, 0.26, "wood", { tile: [1, 3], tint: "#9d8b71" }),
    box("chair-back-rail", [-2.05, 0.97, -0.89], [0.18, 0.022, 0.022], "wood", { rot: [0, 0.22, 0], tile: [2, 1], tint: "#b8a586" }),
    box("chair-back-rail-2", [-2.05, 0.84, -0.9], [0.17, 0.014, 0.018], "wood", { rot: [0, 0.22, 0], tile: [2, 1], tint: "#ab997b" }),
    box("chair-arm-l", [-2.24, 0.62, -0.74], [0.02, 0.016, 0.19], "wood", { rot: [0, 0.22, 0], tile: [1, 2], tint: "#b09d80" }),
    box("chair-arm-r", [-1.86, 0.62, -0.7], [0.02, 0.016, 0.19], "wood", { rot: [0, 0.22, 0], tile: [1, 2], tint: "#b09d80" }),
    // the coat over the back: a heavy dark cloth, hanging in folds
    box("coat-back", [-2.06, 0.86, -0.99], [0.2, 0.16, 0.035], "cloth", { rot: [0, 0.22, 0], tile: [2, 2], tint: "#4c4f52" }),
    box("coat-fold-l", [-2.22, 0.76, -0.97], [0.035, 0.2, 0.03], "cloth", { rot: [0, 0.22, 0.05], tile: [1, 3], tint: "#43464a" }),
    box("coat-fold-r", [-1.9, 0.74, -0.95], [0.03, 0.22, 0.028], "cloth", { rot: [0, 0.22, -0.04], tile: [1, 3], tint: "#505356" }),
    box("coat-collar", [-2.06, 1.02, -0.96], [0.19, 0.03, 0.05], "cloth", { rot: [0.2, 0.22, 0], tile: [2, 1], tint: "#3d4043" }),
  ];

  // the locker
  const lx = 1.22;
  const lz = 1.5;
  parts.push(
    box("locker-body", [lx, 0.34, lz], [0.26, 0.34, 0.24], "wood", { tile: [2, 3], tint: "#b6a78b" }),
    box("locker-top", [lx, 0.69, lz], [0.27, 0.02, 0.25], "wood", { tile: [2, 2], tint: "#cbbd9f" }),
    box("locker-drawer", [lx, 0.52, lz + 0.245], [0.24, 0.07, 0.008], "wood", { rot: [0, 0, 0], tile: [2, 1], tint: "#c2b294" }),
    box("locker-drawer-2", [lx, 0.34, lz + 0.245], [0.24, 0.13, 0.008], "wood", { tile: [2, 1], tint: "#b0a184" }),
    cyl("locker-handle", [lx, 0.52, lz + 0.258], 0.014, 0.06, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#9b9ea4", metal: 0.5 }),
    cyl("locker-handle-2", [lx, 0.34, lz + 0.258], 0.012, 0.05, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#9b9ea4", metal: 0.5 }),
    box("locker-plinth", [lx, 0.04, lz], [0.25, 0.04, 0.23], "wood", { tile: [2, 1], tint: "#8d8168" }),
    // the water jug and the cup
    cyl("jug-body", [lx - 0.1, 0.79, lz - 0.02], 0.055, 0.07, "plaster", { tile: [1, 1], tint: "#d9d6ca" }),
    cyl("jug-neck", [lx - 0.1, 0.87, lz - 0.02], 0.032, 0.018, "plaster", { tile: [1, 1], tint: "#d9d6ca" }),
    box("jug-handle", [lx - 0.05, 0.82, lz - 0.02], [0.014, 0.04, 0.01], "plaster", { tile: [1, 1], tint: "#cfcdc1" }),
    cyl("cup", [lx + 0.1, 0.755, lz + 0.08], 0.032, 0.04, "plaster", { tile: [1, 1], tint: "#e0ddd2" }),
    // the lamp: a stem, a shade, and the warm bulb it hides
    cyl("lamp-stem", [lx + 0.2, 1.02, lz + 0.18], 0.012, 0.3, "gold", { tile: [1, 4], tint: "#a4a7ac", metal: 0.5 }),
    cyl("lamp-base", [lx + 0.2, 0.72, lz + 0.18], 0.06, 0.012, "gold", { tile: [1, 1], tint: "#8e9196", metal: 0.5 }),
    cyl("lamp-shade", [lx + 0.2, 1.34, lz + 0.18], 0.1, 0.065, "cloth", { tile: [2, 1], tint: "#d6c9ac", emissive: "#ffcf8f", emissiveIntensity: 0.4 * lamp }),
    sph("lamp-bulb", [lx + 0.2, 1.31, lz + 0.18], 0.026, "plaster", { tile: [1, 1], tint: "#fff2d4", emissive: "#ffd7a0", emissiveIntensity: 2.0 * lamp }),
  );

  // the sink on the left wall, and the mirror over it
  parts.push(
    box("sink-unit", [-2.78, 0.42, -1.95], [0.2, 0.42, 0.3], "plaster", { tile: [2, 3], tint: "#d2cec2" }),
    box("sink-bowl", [-2.76, 0.83, -1.95], [0.18, 0.035, 0.26], "plaster", { tile: [1, 1], tint: "#dcd8cc" }),
    box("sink-rim", [-2.76, 0.865, -1.95], [0.19, 0.008, 0.27], "gold", { tile: [2, 1], tint: "#a9acb1", metal: 0.5 }),
    cyl("sink-tap", [-2.86, 0.98, -1.95], 0.012, 0.11, "gold", { tile: [1, 2], tint: "#b2b5ba", metal: 0.6 }),
    cyl("sink-spout", [-2.8, 1.08, -1.95], 0.01, 0.05, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#b2b5ba", metal: 0.6 }),
    box("mirror-frame", [-2.96, 1.55, -1.95], [0.012, 0.3, 0.24], "gold", { tile: [1, 1], tint: "#9a9da2", metal: 0.4 }),
    plane("mirror-glass", [-2.94, 1.55, -1.95], [0.22, 0.28], [-1, 0, 0], "plaster", { tile: [1, 1], tint: "#8e9aa2", roughness: 0.2, metal: 0.05, reflectance: 0.5 }),
    box("towel", [-2.75, 0.62, -2.28], [0.03, 0.16, 0.1], "cloth", { rot: [0.1, 0, 0], tile: [1, 2], tint: "#cbc6b8" }),
    cyl("soap", [-2.74, 0.9, -2.24], 0.03, 0.05, "plaster", { tile: [1, 1], tint: "#d5d2c6" }),
  );
  return parts;
}

/** The door, ajar, with the corridor's cold light in the gap; the clock; the print; the ceiling's panel and its tube. */
function details(flat: boolean, frame: number, morning: number) {
  const { box, cyl, sph, tor, plane } = part(flat, true);
  const { x0, x1, y1 } = DOOR;
  const z = ROOM.z0;
  const cx = (x0 + x1) / 2;
  const parts = [
    // the leaf, hung at the left jamb and swung in a little
    box("door-leaf", [x0 + 0.42, y1 / 2, z - 0.06], [0.42, y1 / 2 - 0.02, 0.022], "wood", { rot: [0, -0.12, 0], tile: [2, 4], tint: "#a8997c" }),
    box("door-panel-a", [x0 + 0.42, 1.55, z - 0.075], [0.3, 0.34, 0.008], "wood", { rot: [0, -0.12, 0], tile: [2, 3], tint: "#b4a486" }),
    box("door-panel-b", [x0 + 0.42, 0.62, z - 0.075], [0.3, 0.4, 0.008], "wood", { rot: [0, -0.12, 0], tile: [2, 3], tint: "#b4a486" }),
    cyl("door-handle", [x1 - 0.14, 1.02, z - 0.16], 0.014, 0.05, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#b0b3b8", metal: 0.6 }),
    box("door-jamb-l", [x0 - 0.03, y1 / 2, z + 0.02], [0.03, y1 / 2, 0.07], "wood", { tile: [1, 4], tint: "#c4b493" }),
    box("door-jamb-r", [x1 + 0.03, y1 / 2, z + 0.02], [0.03, y1 / 2, 0.07], "wood", { tile: [1, 4], tint: "#c4b493" }),
    box("door-head", [cx, y1 + 0.03, z + 0.02], [(x1 - x0) / 2 + 0.03, 0.03, 0.07], "wood", { tile: [2, 1], tint: "#c4b493" }),
    // the corridor: a strip of its floor and a cold wall, so the gap has something behind it
    box("corridor-floor", [cx + 0.3, -0.02, z - 1.0], [1.5, 0.02, 1.0], "tile", { tile: [4, 3], tint: "#9aa0a0" }),
    box("corridor-far", [cx + 0.3, 1.0, z - 2.6], [1.8, 1.0, 0.05], "plaster", { tile: [3, 2], tint: "#8d969c", emissive: "#6d8b9c", emissiveIntensity: 0.45 }),
    // the clock over the door
    tor("clock-rim", [cx, 2.42, z + 0.03], 0.13, 0.018, "gold", { tile: [1, 1], tint: "#9aa0a6", metal: 0.45 }),
    cyl("clock-face", [cx, 2.42, z + 0.035], 0.122, 0.008, "plaster", { rot: [Math.PI / 2, 0, 0], tile: [1, 1], tint: "#e6e1d3" }),
    box("clock-hand-h", [cx + 0.03, 2.46, z + 0.045], [0.035, 0.005, 0.002], "plaster", { rot: [0, 0, 0.5], tile: [1, 1], tint: "#3d3a33" }),
    box("clock-hand-m", [cx - 0.01, 2.48, z + 0.045], [0.004, 0.05, 0.002], "plaster", { rot: [0, 0, 0.1], tile: [1, 1], tint: "#3d3a33" }),
    // the print between the window and the door: a pale field with a band of colour
    box("print-frame", [-0.05, 1.72, z + 0.02], [0.24, 0.17, 0.02], "wood", { tile: [1, 1], tint: "#b3a68b" }),
    plane("print-field", [-0.05, 1.72, z + 0.045], [0.21, 0.14], [0, 0, 1], "plaster", { tile: [1, 1], tint: "#d8d2c0" }),
    box("print-band", [-0.05, 1.68, z + 0.048], [0.18, 0.035, 0.002], "plaster", { tile: [1, 1], tint: "#9aa38a" }),
    // the hand gel bracket by the door
    box("gel-bracket", [1.02, 1.24, z + 0.06], [0.05, 0.02, 0.05], "gold", { tile: [1, 1], tint: "#a9acb1", metal: 0.45 }),
    cyl("gel-bottle", [1.02, 1.17, z + 0.06], 0.035, 0.06, "plaster", { tile: [1, 1], tint: "#d3d6ce" }),
    // the O2 outlet and the nurse call by the bed head
    box("o2-plate", [-0.12, 1.5, 2.22], [0.12, 0.07, 0.012], "plaster", { tile: [1, 1], tint: "#cfcaba" }),
    cyl("o2-port", [-0.17, 1.5, 2.2], 0.016, 0.02, "gold", { rot: [Math.PI / 2, 0, 0], tile: [1, 1], tint: "#9ea1a6", metal: 0.5 }),
    cyl("o2-port-2", [-0.07, 1.5, 2.2], 0.016, 0.02, "gold", { rot: [Math.PI / 2, 0, 0], tile: [1, 1], tint: "#9ea1a6", metal: 0.5 }),
    box("call-plate", [0.75, 1.44, 2.22], [0.05, 0.07, 0.012], "plaster", { tile: [1, 1], tint: "#d6d1c1" }),
    sph("call-button", [0.75, 1.44, 2.2], 0.022, "plaster", { scale: [1, 1, 0.5], tile: [1, 1], tint: "#b8463a", emissive: "#a83a30", emissiveIntensity: 0.25 }),
    cyl("call-cable", [0.75, 1.2, 2.18], 0.004, 0.22, "cloth", { tile: [1, 4], tint: "#c9c4b4" }),
    // the ceiling: its panel over the bed, and the tube over the window (both off at this hour)
    box("ceil-panel", [BED_X, ROOM.h - 0.03, 0.7], [0.42, 0.012, 0.6], "plaster", { tile: [2, 3], tint: "#cbc7bb" }),
    cyl("ceil-tube", [-1.6, ROOM.h - 0.1, -2.6], 0.035, 0.5, "plaster", { rot: [0, 0, Math.PI / 2], tile: [1, 4], tint: "#cfd2cc" }),
    box("ceil-tube-housing", [-1.6, ROOM.h - 0.05, -2.6], [0.52, 0.03, 0.07], "gold", { tile: [3, 1], tint: "#a5a8ac", metal: 0.4 }),
    // the radiator under the window: fins, a pipe, a valve
    ...Array.from({ length: 9 }, (_, i) =>
      box(`rad-fin-${i}`, [-2.32 + i * 0.16, 0.38, -3.24], [0.055, 0.24, 0.07], "gold", { tile: [1, 2], tint: "#c4c6c8", metal: 0.35 }),
    ),
    cyl("rad-pipe", [-1.62, 0.1, -3.24], 0.018, 0.1, "gold", { tile: [1, 1], tint: "#a8aab0", metal: 0.5 }),
    cyl("rad-valve", [-1.6, 0.14, -3.2], 0.03, 0.015, "gold", { rot: [0, 0, Math.PI / 2], tile: [1, 1], tint: "#92959a", metal: 0.5 }),
  ];
  return parts;
}


/** What hangs on the walls: a cabinet over the locker, a notice board, the O2 rail. */
function wallThings(flat: boolean) {
  const { box, cyl, plane } = part(flat, true);
  const x = 3.0;
  return [
    box("wall-cabinet", [x - 0.14, 1.62, 0.55], [0.14, 0.24, 0.42], "wood", { tile: [2, 2], tint: "#b8ab92" }),
    box("wall-cabinet-door", [x - 0.28, 1.62, 0.55], [0.006, 0.21, 0.38], "wood", { tile: [2, 2], tint: "#c3b69c" }),
    cyl("wall-cabinet-handle", [x - 0.3, 1.62, 0.24], 0.008, 0.05, "gold", { rot: [Math.PI / 2, 0, 0], tile: [1, 1], tint: "#9ea1a6", metal: 0.5 }),
    box("notice-board", [x - 0.02, 1.44, -1.5], [0.012, 0.28, 0.4], "wood", { tile: [1, 1], tint: "#8f8a7a" }),
    plane("notice-paper", [x - 0.04, 1.44, -1.5], [0.34, 0.23], [-1, 0, 0], "plaster", { tile: [1, 1], tint: "#cfc9b6" }),
    box("notice-paper-2", [x - 0.05, 1.42, -1.62], [0.12, 0.08, 0.003], "plaster", { tile: [1, 1], tint: "#d8d2be" }),
    box("notice-paper-3", [x - 0.05, 1.5, -1.36], [0.1, 0.05, 0.003], "plaster", { tile: [1, 1], tint: "#dde3d8" }),
  ];
}

/** The doctor at the foot of the bed: a coat, a lanyard, a chart in one hand. Built from pieces like the monk and the
 *  pilgrim (no rig, no skinning), so he reads as a person in shadow with the window's light on one shoulder. */
function doctor(flat: boolean, breath: number) {
  const { box, cyl, sph, tor } = part(flat, true);
  const x = 1.16;
  const z = -1.48;
  const sway = Math.sin(breath * Math.PI * 2) * 0.006;
  const hip = 0.86;
  const coat = "#c9cdd0";
  const coatDark = "#a8adb1";
  const trouser = "#41464e";
  const skin = "#8a7c70";
  const parts = [
    // shoes, trousers, and the hem of the coat over them
    box("doc-shoe-l", [x - 0.11, 0.045, z - 0.05], [0.055, 0.042, 0.13], "gold", { tile: [1, 1], tint: "#2c2e31", metal: 0.18, roughness: 0.9 }),
    box("doc-shoe-r", [x + 0.11, 0.045, z - 0.05], [0.055, 0.042, 0.13], "gold", { tile: [1, 1], tint: "#2c2e31", metal: 0.18, roughness: 0.9 }),
    cyl("doc-shin-l", [x - 0.1, 0.26, z + 0.01], 0.062, 0.2, "cloth", { tile: [1, 2], tint: trouser }),
    cyl("doc-shin-r", [x + 0.1, 0.26, z + 0.01], 0.062, 0.2, "cloth", { tile: [1, 2], tint: trouser }),
    cyl("doc-thigh-l", [x - 0.1, 0.63, z + 0.005], 0.075, 0.18, "cloth", { tile: [1, 2], tint: trouser }),
    cyl("doc-thigh-r", [x + 0.1, 0.63, z + 0.005], 0.075, 0.18, "cloth", { tile: [1, 2], tint: trouser }),
    box("doc-coat-skirt", [x + sway, hip + 0.12, z], [0.2, 0.19, 0.125], "cloth", { tile: [2, 2], tint: coat }),
    box("doc-coat-hem", [x + sway, hip - 0.06, z], [0.2, 0.014, 0.125], "cloth", { tile: [2, 1], tint: coatDark }),
    // the coat's body: a chest, two fronts, a collar
    box("doc-torso", [x + sway, 1.14, z], [0.165, 0.16, 0.1], "cloth", { tile: [2, 2], tint: coat }),
    box("doc-chest", [x + sway, 1.31, z], [0.175, 0.055, 0.105], "cloth", { tile: [2, 1], tint: coat }),
    box("doc-front-l", [x + sway - 0.06, 1.02, z + 0.105], [0.075, 0.14, 0.012], "cloth", { rot: [0, 0, 0.03], tile: [1, 2], tint: "#d3d7d9" }),
    box("doc-front-r", [x + sway + 0.06, 1.02, z + 0.105], [0.075, 0.14, 0.012], "cloth", { rot: [0, 0, -0.03], tile: [1, 2], tint: "#d3d7d9" }),
    box("doc-lapel-l", [x + sway - 0.085, 1.3, z + 0.112], [0.028, 0.1, 0.014], "cloth", { rot: [0, 0, 0.32], tile: [1, 2], tint: "#dde1e2" }),
    box("doc-lapel-r", [x + sway + 0.085, 1.3, z + 0.112], [0.028, 0.1, 0.014], "cloth", { rot: [0, 0, -0.32], tile: [1, 2], tint: "#dde1e2" }),
    box("doc-shirt", [x + sway, 1.28, z + 0.1], [0.06, 0.12, 0.01], "cloth", { tile: [1, 2], tint: "#b9bfc2" }),
    // the badge on the front
    box("doc-badge", [x + sway - 0.1, 1.14, z + 0.118], [0.028, 0.04, 0.004], "plaster", { tile: [1, 1], tint: "#dfe3e2" }),
    // shoulders and the arms: the right bent up holding a chart, the left hanging
    sph("doc-shoulder-l", [x + sway - 0.19, 1.36, z], 0.075, "cloth", { scale: [1, 0.85, 1], tile: [1, 1], tint: coat }),
    sph("doc-shoulder-r", [x + sway + 0.19, 1.36, z], 0.075, "cloth", { scale: [1, 0.85, 1], tile: [1, 1], tint: coat }),
    cyl("doc-upper-l", [x + sway - 0.235, 1.15, z + 0.02], 0.055, 0.11, "cloth", { rot: [0.12, 0, -0.12], tile: [1, 2], tint: coat }),
    cyl("doc-fore-l", [x + sway - 0.25, 0.95, z + 0.08], 0.045, 0.1, "cloth", { rot: [0.5, 0, -0.1], tile: [1, 2], tint: coat }),
    sph("doc-hand-l", [x + sway - 0.25, 0.85, z + 0.16], 0.045, "plaster", { scale: [0.8, 1.1, 0.7], tile: [1, 1], tint: skin }),
    cyl("doc-upper-r", [x + sway + 0.235, 1.17, z + 0.03], 0.055, 0.1, "cloth", { rot: [0.5, 0, 0.1], tile: [1, 2], tint: coat }),
    cyl("doc-fore-r", [x + sway + 0.215, 1.0, z + 0.19], 0.045, 0.1, "cloth", { rot: [1.25, 0, 0.05], tile: [1, 2], tint: coat }),
    sph("doc-hand-r", [x + sway + 0.2, 0.95, z + 0.3], 0.045, "plaster", { scale: [0.8, 1.1, 0.7], tile: [1, 1], tint: skin }),
    // the chart and its clip
    box("doc-chart", [x + sway + 0.16, 1.03, z + 0.33], [0.11, 0.075, 0.006], "plaster", { rot: [0.35, -0.2, 0], tile: [1, 1], tint: "#dcd8cb" }),
    box("doc-chart-clip", [x + sway + 0.16, 1.1, z + 0.32], [0.03, 0.012, 0.008], "gold", { rot: [0.35, -0.2, 0], tile: [1, 1], tint: "#9fa2a8", metal: 0.5 }),
    // the neck, the head, the hair, and the few planes a face needs at two metres
    cyl("doc-neck", [x + sway, 1.44, z], 0.048, 0.05, "plaster", { tile: [1, 1], tint: skin }),
    sph("doc-head", [x + sway, 1.56, z], 0.107, "plaster", { scale: [0.94, 1.06, 0.96], tile: [1, 1], tint: "#93847a" }),
    box("doc-jaw", [x + sway, 1.5, z + 0.03], [0.07, 0.045, 0.07], "plaster", { rot: [0.1, 0, 0], tile: [1, 1], tint: "#8b7c72" }),
    box("doc-nose", [x + sway, 1.55, z + 0.1], [0.014, 0.03, 0.022], "plaster", { tile: [1, 1], tint: "#8d7e73" }),
    box("doc-brow", [x + sway, 1.6, z + 0.09], [0.075, 0.008, 0.02], "plaster", { tile: [1, 1], tint: "#6f6259" }),
    sph("doc-hair", [x + sway, 1.62, z - 0.01], 0.1, "cloth", { scale: [1.02, 0.72, 1.04], tile: [1, 1], tint: "#2b2724" }),
    box("doc-ear-l", [x + sway - 0.1, 1.56, z], [0.012, 0.028, 0.02], "plaster", { tile: [1, 1], tint: "#8a7b71" }),
    box("doc-ear-r", [x + sway + 0.1, 1.56, z], [0.012, 0.028, 0.02], "plaster", { tile: [1, 1], tint: "#8a7b71" }),
    // the stethoscope: two tubes and the diaphragm
    cyl("doc-steth-tube-l", [x + sway - 0.05, 1.3, z + 0.115], 0.008, 0.09, "gold", { rot: [0.1, 0, 0.12], tile: [1, 2], tint: "#4a4d52", metal: 0.3 }),
    cyl("doc-steth-tube-r", [x + sway + 0.05, 1.3, z + 0.115], 0.008, 0.09, "gold", { rot: [0.1, 0, -0.12], tile: [1, 2], tint: "#4a4d52", metal: 0.3 }),
    tor("doc-steth-cup", [x + sway + 0.02, 1.19, z + 0.125], 0.032, 0.008, "gold", { tile: [1, 1], tint: "#8e9296", metal: 0.5 }),
  ];
  return parts;
}

export function Hospital({ gaze, frame, breath, morning, lamp, flat = false }: HospitalFrame) {
  const eye: Vec = [EYE.x, EYE.y + breath * 0.005, EYE.z];
  const look: Vec = [gaze[0], gaze[1] + breath * 0.008, gaze[2]];
  const rise = Math.max(0.25, Math.min(1, morning));

  return (
    <>
      <Camera3d transform={Transform.fromXyz(...eye).lookingAt(look)} projection={{ Perspective: { fov: flat ? 1.08 : 1.06 } }} />

      {flat ? (
        // the "before": one light, no rig, so the comparison is the light and the surfaces and nothing else
        <>
          <AmbientLight brightness={520} color="#b9c0c8" />
          <DirectionalLight transform={Transform.fromXyz(-14, 22, -30).lookingAt([0, 0.8, 0.4])} illuminance={9000 * 1.15} color="#c8d0da" />
        </>
      ) : (
        <>
          {/* the morning's key: the sun through the window, raking across the floor and the foot of the bed */}
          <SpotLight
            transform={Transform.fromXyz(-1.66, 1.9, ROOM.z0 + 0.05).lookingAt([0.16, 0.62, 0.22])}
            intensity={1500000 * rise}
            color="#ffd7a6"
            range={11}
            outer_angle={0.4}
            inner_angle={0.17}
            radius={0.06}
          />
          {/* the window's light on the doctor's shoulder: his side of the room, from the same window */}
          <SpotLight
            transform={Transform.fromXyz(-2.1, 2.05, ROOM.z0 + 0.1).lookingAt([0.86, 1.2, -0.78])}
            intensity={420000 * rise}
            color="#ffe3bd"
            range={9}
            outer_angle={0.42}
            inner_angle={0.16}
            radius={0.2}
          />
          {/* the sun itself, as a direction: from beyond the window, low and warm, so everything facing the glass is lit */}
          <DirectionalLight transform={Transform.fromXyz(-4.4, 4.6, -7.2).lookingAt([1.6, 0.4, 1.8])} illuminance={7200 * 1.2 * rise} color="#ffd8a6" />
          {/* the sky's fill through the same window, wide and cold, so the shadow side stays a sky's shadow */}
          <DirectionalLight transform={Transform.fromXyz(-6.4, 3.2, -5.2).lookingAt([0.8, 0.8, 1.6])} illuminance={1300 * rise} color="#aec2d6" />
          {/* the corridor's cold rim through the ajar door */}
          <PointLight transform={Transform.fromXyz(1.62, 1.72, ROOM.z0 - 0.35)} intensity={34000 * rise} color="#a6c2dc" range={6.5} />
          {/* the bedside lamp: the warm pool the doctor stands in */}
          <PointLight transform={Transform.fromXyz(1.42, 1.28, 1.66)} intensity={11000 * lamp} color="#ffcf96" range={3.6} />
          {/* the bedside's small warm light: his face, the blanket's folds, the rails' sheen */}
          <PointLight transform={Transform.fromXyz(0.9, 1.66, 0.3)} intensity={46000} color="#ffd3a6" range={5.4} />
          {/* the window's own bounce on the sill and the curtain's edge */}
          <PointLight transform={Transform.fromXyz(-1.6, 1.6, ROOM.z0 + 0.4)} intensity={12000 * rise} color="#ffe8c6" range={4} />
          {/* the room's fill, lifted least of any scene: the ward is already morning (light pass) */}
          <AmbientLight brightness={(86 + 18 * rise) * 1.55} color="#6b7890" />
        </>
      )}

      <Fog color="#171a1e" near={2.2} far={flat ? 40 : 26} />
      {!flat && <Bloom intensity={0.5} threshold={0.74} />}
      <Grade
        {...litGrade({
          temperature: flat ? 0 : 0.055,
          saturation: flat ? 0.9 : 0.98,
          vignette: 0.26,
          exposure: flat ? 0 : -0.22,
          shadows: { lift: 0.012 },
        })}
      />

      {shell(flat)}
      {windowUnit(flat)}
      {outside(flat, rise)}
      {bed(flat, breath)}
      {monitor(flat, frame)}
      {ivStand(flat)}
      {furniture(flat, lamp)}
      {details(flat, frame, rise)}
      {wallThings(flat)}
      {doctor(flat, breath)}
    </>
  );
}
