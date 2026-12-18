// Babel: the town, the haul road, the tower and the helix that climbs it, the platform at the top and the king above
// its far edge. The world's *shape* lives here as functions — `groundAt` and `walkable` — because the ramp is a
// surface the feet have to read, not a pile of boxes to collide against (spec §0.6.3).
import { Cuboid, Cylinder, Instances, Sphere, type Instance } from "raea/3d";
import { Mesh3d } from "raea/mesh";
import { StandardMaterial } from "raea/pbr";
import { Affine2 } from "raea/math";
import { Quat, Transform } from "raea/transform";
import { staticFile } from "raea";
import { Figure, Silhouettes, INK, type FigureSpec } from "./people";

const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);

/** The tower stands at the end of the haul road. */
export const TOWER = { x: 0, z: -105 };
export const TIERS = 8;
export const TIER_HEIGHT = 14;
export const TOWER_HALF = 13;
/** The platform's top surface, and its half-width. */
export const PLATFORM_TOP = 112.5;
export const PLATFORM_HALF = 7;
/** The parapet keeps him on it, except the one gap on the far side. */
export const PARAPET_INSET = 0.55;
export const GAP_HALF = 1.6;

/** The helix: wider at the foot, tight at the crown, two turns for 112 m — 27 degrees, which is a stair a man
 *  climbing a monument would actually be given (Godot's 11 segments were the same climb in three times the walk). */
export const RAMP = { r0: 26, r1: 6.5, turns: 2, width: 4.4, thetaMax: 2 * Math.PI * 2 };
export const RAMP_SEGMENTS = 24;

export const SPAWN = { x: 0, z: 8 };

export function thetaOf(x: number, z: number): number {
  return Math.atan2(x, z - TOWER.z);
}

export function radiusOf(x: number, z: number): number {
  return Math.hypot(x, z - TOWER.z);
}

export function rampRadius(theta: number): number {
  return RAMP.r0 + (RAMP.r1 - RAMP.r0) * (theta / RAMP.thetaMax);
}

/** The first few metres of the helix are flat: a landing at the foot, so stepping on is not a step up. */
export const RAMP_FOOT = 0.15;

export function rampHeight(theta: number): number {
  const k = (theta - RAMP_FOOT) / (RAMP.thetaMax - RAMP_FOOT);
  return PLATFORM_TOP * Math.max(0, Math.min(1, k));
}

/** The ramp's own heading at an angle: the direction the feet travel, as the walk's yaw. */
export function rampYaw(theta: number): number {
  const r = rampRadius(theta);
  const dr = (RAMP.r1 - RAMP.r0) / RAMP.thetaMax;
  const dx = dr * Math.sin(theta) + r * Math.cos(theta);
  const dz = dr * Math.cos(theta) - r * Math.sin(theta);
  return Math.atan2(dx, dz);
}

/** A placement's Euler XYZ (the form `Instances` and a mesh both take) for a heading and a tilt along it: the array
 *  is composed as Rx*Ry*Rz, so a yawed, pitched slab needs its own decomposition. Local +z ends up the way the feet
 *  travel, including up the slope. */
export function eulerXyz(yaw: number, pitch: number): [number, number, number] {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  // R = Ry(yaw) * Rx(pitch)
  const m00 = cy;
  const m02 = sy * cp;
  const m01 = sy * sp;
  const m10 = 0;
  const m12 = -sp;
  const m20 = -sy;
  const m22 = cy * cp;
  const m21 = cy * sp;
  void m10;
  const y = Math.asin(Math.max(-1, Math.min(1, m02)));
  const x = Math.atan2(-m12, m22);
  const z = Math.atan2(-m01, m00);
  void m20;
  void m21;
  return [x, y, z];
}

export function rampPoint(theta: number): [number, number, number] {
  const r = rampRadius(theta);
  return [r * Math.sin(theta), rampHeight(theta), TOWER.z + r * Math.cos(theta)];
}

export function onPlatform(x: number, z: number): boolean {
  return Math.abs(x - TOWER.x) <= PLATFORM_HALF && Math.abs(z - TOWER.z) <= PLATFORM_HALF;
}

/** Every angle the helix passes over a place, nearest turn and the ones under it. */
interface Rung {
  theta: number;
  radius: number;
  height: number;
  /** how far off the centreline the deck reaches: the walk is 4.4 wide, and the foot of it flares into an apron */
  band: number;
}

/** The apron at the foot: a man walking up the haul road meets the helix head-on, so the first turn of it is wide
 *  enough to step onto and turn with. */
function apron(theta: number): number {
  return theta < 0.6 ? 3.6 * (1 - theta / 0.6) : 0;
}

function rampCandidates(x: number, z: number): Rung[] {
  const r = radiusOf(x, z);
  const t = thetaOf(x, z);
  const out: Rung[] = [];
  for (let k = 0; k <= RAMP.turns; k++) {
    const theta = t + 2 * Math.PI * k;
    if (theta < -1e-6 || theta > RAMP.thetaMax + 1e-6) continue;
    const radius = rampRadius(theta);
    const band = RAMP.width / 2 + apron(theta);
    if (Math.abs(r - radius) > band + 0.2) continue;
    out.push({ theta, radius, height: rampHeight(theta), band });
  }
  return out;
}

/** The angle of the ramp's rung nearest a foot at `y`, or null when he is not on the helix. */
export function rampThetaNear(x: number, z: number, y: number): number | null {
  let best: number | null = null;
  let closest = Infinity;
  for (const c of rampCandidates(x, z)) {
    const d = Math.abs(c.height - y);
    if (d < closest) {
      closest = d;
      best = c.theta;
    }
  }
  return best;
}

/** The height of the world under a foot at (x, z) that is at `y` now. The platform first, then the one rung of the
 *  helix he can reach, then the plain. */
export function groundAt(x: number, z: number, y: number): number {
  if (onPlatform(x, z) && y > PLATFORM_TOP - 5) return PLATFORM_TOP;
  let best = 0;
  let closest = Infinity;
  for (const c of rampCandidates(x, z)) {
    const d = Math.abs(c.height - y);
    if (d > 3 && !(c.height === 0 && y < 1)) continue;
    if (d < closest) {
      closest = d;
      best = c.height;
    }
  }
  return best;
}

/** Where a step may land: the rail on the ramp's outer edge, the parapet (with its one gap), the tower's foot. */
export function walkable(nx: number, nz: number, y: number, gapOpen: boolean): { x: number; z: number } {
  let x = nx;
  let z = nz;
  // the ramp: a rail he cannot pass, at every height
  if (y > 0.7 && y < PLATFORM_TOP - 0.6) {
    const r = radiusOf(x, z);
    let pick: Rung | null = null;
    let closest = Infinity;
    for (const c of rampCandidates(x, z)) {
      const d = Math.abs(c.height - y);
      if (d < closest) {
        closest = d;
        pick = c;
      }
    }
    if (pick) {
      const inner = pick.radius - pick.band + 0.3;
      const outer = pick.radius + pick.band - 0.3;
      const clamped = Math.max(inner, Math.min(outer, r));
      if (clamped !== r && r > 1e-6) {
        x = (x / r) * clamped;
        z = TOWER.z + ((z - TOWER.z) / r) * clamped;
      }
      return { x, z };
    }
  }
  // the platform: the parapet, or the gap once the path gives it to him
  if (onPlatform(x, z) && y > PLATFORM_TOP - 3) {
    const limit = PLATFORM_HALF - PARAPET_INSET - 0.35;
    const inGap = gapOpen && z < TOWER.z && Math.abs(x) < GAP_HALF - 0.25;
    x = Math.max(TOWER.x - limit, Math.min(TOWER.x + limit, x));
    if (!inGap) z = Math.max(TOWER.z - limit, Math.min(TOWER.z + limit, z));
    return { x, z };
  }
  // the town floor: the street's width, and the tower is solid
  if (y > 2) return { x, z };
  const street = 6.2;
  x = Math.max(-street, Math.min(street, x));
  const half = TOWER_HALF + 0.4;
  if (Math.abs(x) < half && Math.abs(z - TOWER.z) < half) {
    const dx = half - Math.abs(x);
    const dz = half - Math.abs(z - TOWER.z);
    if (dx < dz) x = Math.sign(x || 1) * half;
    else z = TOWER.z + Math.sign(z - TOWER.z || 1) * half;
  }
  return { x, z };
}

const GROUND = "#4b4235";
const MUD = "#332a20";
const STONE = "#6a6154";
const STONE_DARK = "#4a443a";
const ROOF = "#2c2419";
const INK_STONE = "#221c15";

const groundMaterial = (
  <StandardMaterial
    base_color={GROUND}
    base_color_texture={tex("floor", "diff")}
    normal_map_texture={tex("floor", "nor")}
    metallic_roughness_texture={tex("floor", "rough")}
    uv_transform={Affine2.fromScale([110, 132])}
    perceptual_roughness={1}
    reflectance={0}
  />
);

const stoneMaterial = (
  <StandardMaterial
    base_color={STONE}
    base_color_texture={tex("stone", "diff")}
    normal_map_texture={tex("stone", "nor")}
    metallic_roughness_texture={tex("stone", "rough")}
    uv_transform={Affine2.fromScale([9, 9])}
    perceptual_roughness={1}
    reflectance={0}
  />
);

/** Seeded so the town is the same town every frame and every render. */
function rnd(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

interface Hut {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
  side: number;
}

function town(): Hut[] {
  const r = rnd(90210);
  const huts: Hut[] = [];
  for (let i = 0; i < 9; i++) {
    for (const side of [-1, 1]) {
      if (r() < 0.15) continue;
      const w = 3 + r() * 1.5;
      const h = 3.5 + r() * 3.5;
      const d = 4 + r() * 1.5;
      huts.push({
        x: side * (6.5 + w / 2),
        z: -14 - 6 * i - r() * 1.2,
        w,
        h,
        d,
        yaw: side * (r() - 0.5) * 0.32,
        side,
      });
    }
  }
  return huts;
}

const HUTS = town();

const HUT_BODIES: Instance[] = HUTS.map((h) => ({
  position: [h.x, h.h / 2, h.z],
  rotation: [0, h.yaw, 0],
  scale: [h.w, h.h, h.d],
}));
const HUT_ROOFS: Instance[] = HUTS.map((h) => ({
  position: [h.x, h.h + 0.16, h.z],
  rotation: [0, h.yaw, 0],
  scale: [h.w + 0.5, 0.32, h.d + 0.5],
}));
const HUT_WINDOWS: Instance[] = HUTS.map((h) => {
  const inner = h.side * 6.5;
  return {
    position: [inner - h.side * 0.06, h.h * 0.52, h.z + 0.4],
    rotation: [0, 0, 0],
    scale: [0.06, 0.9, 0.62],
  };
});

const TOWER_TIERS: Instance[] = Array.from({ length: TIERS }, (_, i) => {
  const half = TOWER_HALF * Math.pow(0.82, i);
  return { position: [TOWER.x, i * TIER_HEIGHT + TIER_HEIGHT / 2, TOWER.z], scale: [half * 2, TIER_HEIGHT, half * 2] };
});
const TOWER_LEDGES: Instance[] = Array.from({ length: TIERS }, (_, i) => {
  const half = TOWER_HALF * Math.pow(0.82, i);
  return { position: [TOWER.x, i * TIER_HEIGHT + 0.35, TOWER.z], scale: [half * 2 + 1.1, 0.7, half * 2 + 1.1] };
});

/** One straight slab a segment, laid along the helix's own heading: the joints meet because the surface is one
 *  function, not because eleven boxes were placed to touch. */
const RAMP_SLABS: Instance[] = [];
const RAMP_RAILS: Instance[] = [];
const RAMP_POSTS: Instance[] = [];
for (let i = 0; i < RAMP_SEGMENTS; i++) {
  const step = RAMP.thetaMax / RAMP_SEGMENTS;
  const t0 = i * step;
  const t1 = (i + 1) * step;
  const a = rampPoint(t0);
  const b = rampPoint(t1);
  const yaw = rampYaw((t0 + t1) / 2);
  const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const slope = Math.atan2(b[1] - a[1], run);
  const len = Math.hypot(run, b[1] - a[1]);
  const mid: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2];
  RAMP_SLABS.push({ position: mid, rotation: eulerXyz(yaw, -slope), scale: [RAMP.width, 0.4, len * 1.04] });
  const outX = Math.cos(yaw) * (RAMP.width / 2 - 0.12);
  const outZ = -Math.sin(yaw) * (RAMP.width / 2 - 0.12);
  RAMP_RAILS.push({
    position: [mid[0] + outX, mid[1] + 1.15, mid[2] + outZ],
    rotation: eulerXyz(yaw, -slope),
    scale: [0.09, 0.09, len * 1.02],
  });
  RAMP_POSTS.push({ position: [b[0] + outX, b[1] + 0.6, b[2] + outZ], rotation: [0, yaw, 0], scale: [1, 1, 1] });
}

const RAMP_PILLARS: Instance[] = Array.from({ length: 7 }, (_, i) => {
  const theta = (i + 0.5) * (RAMP.thetaMax / 7);
  const p = rampPoint(theta);
  const h = Math.max(0.4, p[1] - 0.22);
  const out = 1.9;
  return {
    position: [p[0] + Math.sin(theta) * out, h / 2, p[2] + Math.cos(theta) * out] as [number, number, number],
    scale: [1, h / 2, 1] as [number, number, number],
  };
});

const SLAVES = [
  { from: [-2.5, -40] as [number, number], to: [-2.5, -70] as [number, number], speed: 1.05, phase: 0 },
  { from: [2.5, -45] as [number, number], to: [2.5, -78] as [number, number], speed: 0.92, phase: 0.45 },
  { from: [-3, -60] as [number, number], to: [-3, -85] as [number, number], speed: 1.24, phase: 0.72 },
];

/** The three who carry the stones down: a straight walk and back, speed and offset as Godot's. */
export function slaveFigures(frame: number, halted: boolean): FigureSpec[] {
  return SLAVES.map((s) => {
    const span = Math.abs(s.to[1] - s.from[1]);
    const t = halted ? s.phase : (frame / 60) * (s.speed / span) + s.phase;
    const u = t % 2;
    const k = u < 1 ? u : 2 - u;
    const z = s.from[1] + (s.to[1] - s.from[1]) * k;
    const bob = halted ? 0 : Math.abs(Math.sin(frame / 13 + s.phase * 9)) * 0.05;
    return { x: s.from[0], z, y: 0.06, height: 1.7, yaw: u < 1 ? Math.PI : 0, bob };
  });
}

const EMBERS = Array.from({ length: 30 }, (_, i) => i);

export interface TownProps {
  frame: number;
  /** the parapet's one gap is open: the path has given it to him */
  gapOpen: boolean;
  /** the slaves halt when the tongues scatter */
  halted: boolean;
  /** the thief mid-theft, at the edge of the light */
  theft: { x: number; z: number } | null;
  /** the thief at the ramp's foot, holding the flint out */
  thiefReturn: boolean;
  /** the beggar, until the decision is made */
  beggar: boolean;
  /** 0: standing above the far edge; 1.6 s of toppling; then gone */
  kingFall: number;
  quality: "low" | "medium" | "high";
}

/** The town, the road, the tower and everyone in it. */
export function BabelTown({ frame, gapOpen, halted, theft, thiefReturn, beggar, kingFall, quality }: TownProps) {
  const embers: Instance[] = EMBERS.map((i) => {
    const rate = 0.0011 + (i % 5) * 0.00012;
    const p = (frame * rate + i * 0.137) % 1;
    const a = i * 2.399;
    const spread = 8 + (i % 7) * 3.4;
    return {
      position: [Math.cos(a) * spread, 12 + p * 104, TOWER.z + Math.sin(a) * spread],
      scale: [0.05, 0.05, 0.05],
    };
  });
  const slaves = slaveFigures(frame, halted);
  const bodyDensity = quality === "low" ? 0.6 : 1;
  const visibleSlaves = slaves.slice(0, Math.max(2, Math.round(slaves.length * bodyDensity)));

  // the king: upright above the far edge, then over the side in 1.6 s with one bounce
  const fall = Math.min(1, kingFall);
  const tip = Math.min(1, fall / 0.62);
  const kingTilt = 1.53 * (1 - Math.pow(1 - tip, 2)) + (fall > 0.72 ? 0.07 * Math.sin((fall - 0.72) * 22) : 0);
  const kingDrop = fall > 0.66 ? -(fall - 0.66) * 90 : 0;
  const kingGone = fall >= 0.995;

  return (
    <>
      {/* the plain, the street and the haul road */}
      <Mesh3d transform={Transform.fromXyz(0, -0.16, -130)} name="babel-ground">
        <Cuboid half_size={[150, 0.16, 180]} />
        {groundMaterial}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 0.02, -55)} name="haul-road">
        <Cuboid half_size={[2.25, 0.03, 38]} />
        <StandardMaterial base_color={MUD} perceptual_roughness={0.94} reflectance={0.02} />
      </Mesh3d>

      {/* the huts: one draw for the walls, one for the roofs, one for every window */}
      <Instances at={HUT_BODIES} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        <StandardMaterial
          base_color={STONE_DARK}
          base_color_texture={tex("stone", "diff")}
          normal_map_texture={tex("stone", "nor")}
          uv_transform={Affine2.fromScale([1.4, 1.4])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Instances>
      <Instances at={HUT_ROOFS} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        <StandardMaterial base_color={ROOF} perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={HUT_WINDOWS} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        <StandardMaterial base_color="#e8a85a" emissive="#e08a3a" emissiveIntensity={1.4} perceptual_roughness={0.7} reflectance={0} />
      </Instances>

      {/* the tower: eight tapering tiers of the same stone the slaves carried */}
      <Instances at={TOWER_TIERS} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {stoneMaterial}
      </Instances>
      <Instances at={TOWER_LEDGES} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        <StandardMaterial base_color={INK_STONE} perceptual_roughness={1} reflectance={0} />
      </Instances>

      {/* the helix, its rail and its posts */}
      <Instances at={RAMP_SLABS} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        <StandardMaterial
          base_color={STONE}
          base_color_texture={tex("stone", "diff")}
          normal_map_texture={tex("stone", "nor")}
          uv_transform={Affine2.fromScale([2, 2])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Instances>
      <Instances at={RAMP_RAILS} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        <StandardMaterial base_color="#3a3128" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={RAMP_POSTS} shadow={false}>
        <Cylinder radius={0.05} half_height={1.0} />
        <StandardMaterial base_color="#3a3128" perceptual_roughness={1} reflectance={0} />
      </Instances>
      {/* the helix does not float: seven piers carry it back to the ground */}
      <Instances at={RAMP_PILLARS} shadow={false}>
        <Cylinder radius={0.42} half_height={1} />
        <StandardMaterial base_color={STONE_DARK} perceptual_roughness={1} reflectance={0} />
      </Instances>

      {/* the platform and its parapet, with the one gap shut until the punishment opens it */}
      <Mesh3d transform={Transform.fromXyz(TOWER.x, PLATFORM_TOP - 0.5, TOWER.z)} name="platform">
        <Cuboid half_size={[PLATFORM_HALF, 0.5, PLATFORM_HALF]} />
        {stoneMaterial}
      </Mesh3d>
      {[
        { x: TOWER.x, z: TOWER.z + PLATFORM_HALF - PARAPET_INSET / 2, sx: PLATFORM_HALF, sz: PARAPET_INSET / 2 },
        { x: TOWER.x, z: TOWER.z - PLATFORM_HALF + PARAPET_INSET / 2, sx: PLATFORM_HALF, sz: PARAPET_INSET / 2 },
        { x: TOWER.x - PLATFORM_HALF + PARAPET_INSET / 2, z: TOWER.z, sx: PARAPET_INSET / 2, sz: PLATFORM_HALF },
        { x: TOWER.x + PLATFORM_HALF - PARAPET_INSET / 2, z: TOWER.z, sx: PARAPET_INSET / 2, sz: PLATFORM_HALF },
      ].map((p, i) => (
        <Mesh3d
          key={`parapet-${i}`}
          transform={Transform.fromXyz(p.x, PLATFORM_TOP + 0.5, p.z)}
          name={`parapet-${i}`}
          allowOverlap
        >
          <Cuboid half_size={[p.sx, 0.5, p.sz]} />
          <StandardMaterial base_color={STONE_DARK} perceptual_roughness={1} reflectance={0} />
        </Mesh3d>
      ))}
      {/* the far side's gap: its two stubs stand, and the centre of it is drawn only while the path withholds it */}
      {[-(PLATFORM_HALF + GAP_HALF) / 2, (PLATFORM_HALF + GAP_HALF) / 2].map((x, i) => (
        <Mesh3d
          key={`gap-stub-${i}`}
          transform={Transform.fromXyz(x, PLATFORM_TOP + 0.5, TOWER.z - PLATFORM_HALF + PARAPET_INSET / 2)}
          name={`gap-stub-${i}`}
          allowOverlap
        >
          <Cuboid half_size={[(PLATFORM_HALF - GAP_HALF) / 2, 0.5, PARAPET_INSET / 2]} />
          <StandardMaterial base_color={STONE_DARK} perceptual_roughness={1} reflectance={0} />
        </Mesh3d>
      ))}
      {!gapOpen && (
        <Mesh3d transform={Transform.fromXyz(TOWER.x, PLATFORM_TOP + 0.5, TOWER.z - PLATFORM_HALF + PARAPET_INSET / 2)} name="parapet-gap-closed" allowOverlap>
          <Cuboid half_size={[GAP_HALF, 0.5, PARAPET_INSET / 2]} />
          <StandardMaterial base_color={STONE_DARK} perceptual_roughness={1} reflectance={0} />
        </Mesh3d>
      )}

      {/* the ember column over the crown: the town burning something all night */}
      <Instances at={embers} shadow={false}>
        <Sphere radius={1} />
        <StandardMaterial base_color="#c08440" emissive="#d79a4a" emissiveIntensity={2.2} perceptual_roughness={1} reflectance={0} />
      </Instances>

      {/* the crowd below the platform: the town's own windows are all of it the player sees, plus the three haulers */}
      <Silhouettes at={visibleSlaves} />

      {/* the beggar, until the decision is made */}
      {beggar && <Figure x={1.6} z={-20} y={0.06} yaw={2.79} height={1.72} arm={1.15} />}

      {/* the thief: crossing the road in the dark, then cornered at the ramp's foot */}
      {theft && <Figure x={theft.x} z={theft.z} y={0.06} yaw={-Math.PI / 2} height={1.66} />}
      {thiefReturn && <Figure x={-3.5} z={-74} y={0.06} yaw={2.62} height={1.66} arm={1.3} />}

      {/* the king: a voice with a silhouette, over the far edge's drop, gold-lit from the town below */}
      {!kingGone && <King frame={frame} fall={fall} tilt={kingTilt} drop={kingDrop} />}
    </>
  );
}

/** The king, in two primitives and no face: a trunk that topples about its feet and a head that goes over the edge
 *  with it. He never has an expression to show — the label is what the player has instead of a face (C1). */
function King({ fall, tilt, drop }: { frame: number; fall: number; tilt: number; drop: number }) {
  const base: [number, number, number] = [TOWER.x, PLATFORM_TOP, TOWER.z - PLATFORM_HALF + 0.9];
  const half = 2.6;
  void fall;
  return (
    <>
      <Mesh3d
        transform={Transform.fromXyz(base[0], base[1] + half * Math.cos(tilt) + drop, base[2] - half * Math.sin(tilt))
          .withRotation(Quat.fromEuler("XYZ", -tilt, 0, 0))
          .withScale([1, half, 1])}
        name="king"
      >
        <Cylinder radius={0.27} half_height={1} />
        <StandardMaterial base_color={INK} perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
      <Mesh3d
        transform={Transform.fromXyz(base[0], base[1] + half * 2 * Math.cos(tilt) + drop, base[2] - half * 2 * Math.sin(tilt)).withScale([0.26, 0.3, 0.26])}
        name="king-head"
      >
        <Sphere radius={1} />
        <StandardMaterial base_color={INK} perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
    </>
  );
}
