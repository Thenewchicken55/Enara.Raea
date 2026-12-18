// Enara — Path 3's ground: the trail the chant pulls you down, the enclosure on the ridge, the empty nave and
// the Icon. Nothing here holds state; every placement is a frame of the walk except `wall`, which is which
// front wall was built — "open" leaves the gate open to the width of its own pillars, "godot" is the two 13 m
// slabs the Godot scene built across all 22 m of it, which closed the only way to the church door.
//
// Surfaces: the scanned sets (bark, floor, rock, stone) where they exist, and the five synthesised sets in
// assets/tex/{gold,wood,plaster,cloth,tile} (gen-surfaces.py) for gold leaf, oak, lime plaster, madder cloth and
// flagstones — every solid here carries albedo, normal and roughness, and no prop is one flat primitive.
import { Bloom, Cone, Cylinder, Fog, Instances, Plane3d, Sphere, Torus, type Instance } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Affine2 } from "raea/math";
import { staticFile } from "raea";
import { Grade } from "raea/post_process";
import { FILL, KEY, breathe, lerp, litGrade } from "./night-light";
import { seed } from "./trail";

export type Tier = "low" | "medium" | "high";
export type Wall = "open" | "godot";

/** Metres. The trail runs from the spawn to the gate; the enclosure holds the courtyard; the nave holds nobody. */
export const SPAWN_Z = 4;
export const TRAIL_END_Z = -166;
export const GATE_Z = -168;
export const GATE_HALF = 1.85;
export const DOOR_Z = -180.8;
export const NAVE_FRONT_Z = -182;
export const NAVE_BACK_Z = -202;
export const NAVE_CZ = -192;
export const NAVE_HALF = 5.4;
export const COURTYARD_HALF = 8.2;
export const ICON_Z = -196;
export const ICON_ACT_Z = -194.8;

const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);
/** Night is the locked look, not a fault: fog 6 m to 30 m, the moon key front-left, the rim behind. */
const HAZE = "#121418";

export const TIERS: Record<Tier, { trees: number; far: number; bloom: number; incense: number; detail: number }> = {
  low: { trees: 34, far: 26, bloom: 0.3, incense: 8, detail: 0 },
  medium: { trees: 52, far: 30, bloom: 0.42, incense: 12, detail: 1 },
  high: { trees: 66, far: 34, bloom: 0.5, incense: 18, detail: 2 },
};

type Vec = [number, number, number];

/** The material every part carries. */
function surface(set: string, tone: string, uv: [number, number], metallic = 0, reflectance = 0) {
  return (
    <StandardMaterial
      base_color={tone}
      base_color_texture={tex(set, "diff")}
      normal_map_texture={tex(set, "nor")}
      metallic_roughness_texture={tex(set, "rough")}
      uv_transform={Affine2.fromScale(uv)}
      perceptual_roughness={1}
      metallic={metallic}
      reflectance={reflectance}
    />
  );
}

/** A sawn box: the stone course, the beam, the seat plank. */
function box(name: string, at: Vec, half: Vec, opts: { rot?: Vec; set: string; tone?: string; uv?: [number, number]; metallic?: number; reflectance?: number; overlap?: boolean }) {
  return (
    <Mesh3d key={name} transform={Transform.fromXyz(...at).withRotation(Quat.fromEuler("XYZ", ...(opts.rot ?? [0, 0, 0])))} name={name} allowOverlap={opts.overlap}>
      <Cuboid half_size={half} />
      {surface(opts.set, opts.tone ?? "#ffffff", opts.uv ?? [1, 1], opts.metallic ?? 0, opts.reflectance ?? 0)}
    </Mesh3d>
  );
}

function cyl(name: string, at: Vec, radius: number, halfHeight: number, opts: { rot?: Vec; set: string; tone?: string; uv?: [number, number]; metallic?: number; overlap?: boolean }) {
  return (
    <Mesh3d key={name} transform={Transform.fromXyz(...at).withRotation(Quat.fromEuler("XYZ", ...(opts.rot ?? [0, 0, 0])))} name={name} allowOverlap={opts.overlap}>
      <Cylinder radius={radius} half_height={halfHeight} />
      {surface(opts.set, opts.tone ?? "#ffffff", opts.uv ?? [1, 1], opts.metallic ?? 0)}
    </Mesh3d>
  );
}

function sph(name: string, at: Vec, radius: number, opts: { set: string; tone?: string; uv?: [number, number]; rot?: Vec; overlap?: boolean; scale?: Vec }) {
  return (
    <Mesh3d key={name} transform={Transform.fromXyz(...at).withRotation(Quat.fromEuler("XYZ", ...(opts.rot ?? [0, 0, 0]))).withScale(opts.scale ?? 1)} name={name} allowOverlap={opts.overlap}>
      <Sphere radius={radius} />
      {surface(opts.set, opts.tone ?? "#ffffff", opts.uv ?? [1, 1])}
    </Mesh3d>
  );
}

/** The pines that keep the trail a corridor: seeded once, so the same trees every frame, render and play. */
function corridor(count: number): { trunks: Instance[]; crowns: Instance[] } {
  const trunks: Instance[] = [];
  const crowns: Instance[] = [];
  const add = (i: number, x: number, z: number, h: number, thick: number, lean: number) => {
    trunks.push({ position: [x, h * 0.32, z], rotation: [lean * 0.4, seed(i) * 6.28, lean], scale: [thick, h * 0.32, thick] });
    for (let t = 0; t < 5; t++) {
      const f = 0.34 + t * 0.13;
      const r = h * (0.175 - t * 0.03) * (0.88 + seed(i * 29 + t) * 0.34);
      crowns.push({
        position: [x + lean * h * f * 0.5, h * f, z],
        rotation: [(seed(i * 31 + t * 7) - 0.5) * 0.16, t * 1.9 + seed(i * 37 + t) * 3, (seed(i * 41 + t) - 0.5) * 0.16],
        scale: [r, h * (0.2 + seed(i * 43 + t) * 0.09), r],
      });
    }
  };
  for (let i = 0; i < count; i++) {
    const z = SPAWN_Z + 2 - seed(i * 3 + 1) * 158;
    const side = i % 2 === 0 ? 1 : -1;
    const away = 3.8 + seed(i * 7 + 2) ** 1.4 * 22;
    add(i, side * away, z, 6.5 + seed(i * 5 + 3) * 10, 0.75 + seed(i * 13 + 7) * 0.6, side * (seed(i * 11 + 5) - 0.5) * 0.24);
  }
  for (let i = 300; i < 300 + Math.round(count * 0.4); i++) {
    const z = SPAWN_Z - seed(i * 3 + 1) * 150;
    const side = i % 2 === 0 ? 1 : -1;
    add(i, side * (3.3 + seed(i * 7 + 2) * 1.8), z, 12 + seed(i * 5 + 3) * 6, 0.7 + seed(i * 13 + 7) * 0.4, side * 0.16);
  }
  return { trunks, crowns };
}

const CORRIDORS: Record<Tier, { trunks: Instance[]; crowns: Instance[] }> = {
  low: corridor(TIERS.low.trees),
  medium: corridor(TIERS.medium.trees),
  high: corridor(TIERS.high.trees),
};

/** Scrub and stones along the curbs: the path reads narrow without a fence. */
function edges(): Instance[] {
  const out: Instance[] = [];
  for (let i = 0; i < 90; i++) {
    const z = SPAWN_Z - seed(i * 19 + 4) * 168;
    const side = i % 2 === 0 ? -1 : 1;
    const away = 2.3 + seed(i * 23 + 9) ** 2 * 5;
    const sy = 0.3 + seed(i * 37 + 3) * 0.5;
    out.push({ position: [side * away, sy * 0.4, z], rotation: [0, seed(i * 53) * 6.28, 0], scale: [0.6 + seed(i * 31 + 2) * 0.8, sy, 0.6 + seed(i * 41 + 4) * 0.8] });
  }
  return out;
}
const EDGES = edges();

/** The trail's curbs as laid stones — many pieces, not one long rail — and the flagstones of the courtyard. */
function curbs(): Instance[] {
  const out: Instance[] = [];
  for (let z = SPAWN_Z + 2; z > GATE_Z; z -= 1.15) {
    for (const side of [-1, 1]) {
      const i = Math.round(z * 7 + side * 3);
      out.push({
        position: [side * 1.92 + (seed(i * 5 + 1) - 0.5) * 0.05, 0.045, z],
        rotation: [0, (seed(i * 11 + 3) - 0.5) * 0.08, 0],
        scale: [0.17 + seed(i * 13 + 7) * 0.05, 0.09 + seed(i * 17 + 5) * 0.03, 0.5 + seed(i * 19 + 9) * 0.12],
      });
    }
  }
  return out;
}
const CURBS = curbs();
const MARKERS: Instance[] = [];
for (let z = 2; z > TRAIL_END_Z + 4; z -= 20) MARKERS.push({ position: [0, 0.012, z], scale: [2.6, 1, 0.5] });

/** Incense across the courtyard and into the nave: the only thing moving in the air. */
function incense(frame: number, count: number): Instance[] {
  const out: Instance[] = [];
  for (let i = 0; i < count; i++) {
    const t = frame * 0.0016;
    const a = seed(i * 3 + 1) * 6.28 + t * (0.5 + seed(i * 7 + 2));
    out.push({
      position: [
        Math.cos(a) * (0.8 + seed(i * 11) * 4.4),
        0.45 + seed(i * 17 + 3) * 2.3 + Math.sin(t + i) * 0.07,
        -179 - seed(i * 13 + 7) * 21 + Math.sin(frame * 0.004 + i * 2) * 0.6,
      ],
      scale: 0.011 + seed(i * 19 + 4) * 0.008,
    });
  }
  return out;
}

export interface MonasteryFrame {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  sway: number;
  rise: number;
  nod: number;
  frame: number;
  quality: Tier;
  wall: Wall;
  /** the Icon's light, 0.4 in the storm to 5.0 at dawn — already eased, so the beat's step is a 1.5 s rise */
  icon: number;
  candles: boolean;
  /** 0..1, the candles as they are lit: eased, so they go out and come back rather than cut (light pass) */
  candleMix: number;
  storm: boolean;
  /** 0..1, the storm as it arrives: eased, so the fog thickens over 2 s instead of jumping */
  stormMix: number;
  dawn: boolean;
  /** 0..1, how far the monk has stepped aside */
  monkShift: number;
}

/** The monk: robe of folded wool, hood, folded hands — a silhouette at the gate, in the one cold pool of light. */
function watchman(shift: number, frame: number) {
  const x = -2.4 + 2.2 * shift;
  const z = -170 - 0.9 * shift;
  const breath = Math.sin(frame * 0.02 + 1.4) * 0.006;
  const yaw = 2.62;
  const parts: any[] = [];
  // the robe: a stack of narrowing courses, each turned a little, so the hem is many pieces
  for (let i = 0; i < 6; i++) {
    const r = 0.34 - i * 0.022;
    parts.push(
      cyl(`monk-robe-${i}`, [x, 0.14 + i * 0.19 + breath, z], r, 0.095, {
        rot: [0, yaw + i * 0.06, 0],
        set: "cloth",
        tone: "#76767a",
        uv: [2.4, 0.5],
      }),
    );
  }
  // pleats: eight folds down the front
  for (let i = 0; i < 8; i++) {
    const a = yaw + Math.PI + (i - 3.5) * 0.28;
    parts.push(
      box(`monk-pleat-${i}`, [x + Math.sin(a) * 0.3, 0.62 + breath, z + Math.cos(a) * 0.3], [0.028, 0.5, 0.016], {
        rot: [0, a, 0],
        set: "cloth",
        tone: "#66666a",
        uv: [0.4, 1.6],
      }),
    );
  }
  // scapular over the shoulders, hood, head, beard, hands
  parts.push(
    box("monk-scapular", [x - 0.05, 1.28 + breath, z], [0.27, 0.28, 0.13], { rot: [0, yaw, 0], set: "cloth", tone: "#3f3f3b", uv: [1.4, 1.4], overlap: true }),
    sph("monk-hood", [x - 0.03, 1.5 + breath, z - 0.04], 0.14, { set: "cloth", tone: "#434340", uv: [1, 1], overlap: true }),
    sph("monk-head", [x + 0.01, 1.5 + breath, z + 0.01], 0.105, { set: "plaster", tone: "#8a8272", uv: [1, 1] }),
    box("monk-brow", [x + 0.02, 1.53 + breath, z + 0.1], [0.07, 0.012, 0.012], { set: "stone", tone: "#6b665c", uv: [0.5, 0.5] }),
    box("monk-nose", [x + 0.03, 1.49 + breath, z + 0.115], [0.014, 0.032, 0.022], { set: "plaster", tone: "#8f8776", uv: [0.4, 0.4] }),
    box("monk-mouth", [x + 0.03, 1.455 + breath, z + 0.11], [0.022, 0.006, 0.01], { set: "stone", tone: "#4d4a44", uv: [0.4, 0.4] }),
    box("monk-beard", [x + 0.02, 1.4 + breath, z + 0.085], [0.05, 0.075, 0.03], { set: "cloth", tone: "#6a6a64", uv: [0.6, 0.6] }),
    box("monk-hands", [x + 0.02, 0.98 + breath, z + 0.2], [0.085, 0.045, 0.05], { rot: [0.4, yaw, 0], set: "plaster", tone: "#7d7466", uv: [0.6, 0.4], overlap: true }),
  );
  for (const [i, dx] of [-0.13, 0.13].entries()) {
    parts.push(box(`monk-foot-${i}`, [x + dx, 0.04, z + 0.1], [0.07, 0.04, 0.14], { rot: [0, yaw, 0], set: "stone", tone: "#4a463f", uv: [0.5, 0.5] }));
  }
  return parts;
}

/** The pilgrim: bent double with the weight of three winters, head low, hands on the ground. */
function pilgrim(frame: number) {
  const sway = Math.sin(frame * 0.013) * 0.008;
  const parts: any[] = [];
  for (let i = 0; i < 5; i++) {
    parts.push(
      cyl(`pilgrim-robe-${i}`, [2.8 + i * 0.012, 0.13 + i * 0.15, -174 + i * 0.03 + sway], 0.33 - i * 0.03, 0.078, {
        rot: [0.32 + i * 0.05, -0.7, 0],
        set: "cloth",
        tone: "#555a5e",
        uv: [2.2, 0.5],
      }),
    );
  }
  parts.push(
    box("pilgrim-back", [2.84, 0.86 + sway, -174.12], [0.26, 0.15, 0.18], { rot: [0.42, -0.7, 0], set: "cloth", tone: "#4b5053", uv: [1.4, 0.8], overlap: true }),
    sph("pilgrim-hood", [2.88, 0.74 + sway, -174.39], 0.13, { set: "cloth", tone: "#454a4d", uv: [1, 1] }),
    sph("pilgrim-head", [2.885, 0.72 + sway, -174.34], 0.095, { set: "plaster", tone: "#7f7a70", uv: [1, 1] }),
    box("pilgrim-brow", [2.89, 0.745 + sway, -174.26], [0.06, 0.01, 0.01], { set: "stone", tone: "#5f5c56", uv: [0.4, 0.4] }),
    box("pilgrim-nose", [2.9, 0.71 + sway, -174.255], [0.012, 0.028, 0.018], { set: "plaster", tone: "#7d7466", uv: [0.4, 0.4] }),
  );
  for (const [i, dx] of [-0.16, 0.16].entries()) {
    parts.push(box(`pilgrim-arm-${i}`, [2.8 + dx, 0.5 + sway, -174.3], [0.045, 0.26, 0.045], { rot: [0.6, -0.7, 0], set: "cloth", tone: "#4a4f52", uv: [0.5, 1] }));
    parts.push(box(`pilgrim-hand-${i}`, [2.8 + dx, 0.09, -174.46], [0.04, 0.02, 0.05], { set: "plaster", tone: "#6d6660", uv: [0.4, 0.4] }));
  }
  return parts;
}

export function Monastery(p: MonasteryFrame) {
  const { x, z, yaw, pitch, sway, rise, nod, frame, quality, wall, icon, candleMix, stormMix, dawn, monkShift } = p;
  const tier = TIERS[quality] ?? TIERS.medium;
  const trees = CORRIDORS[quality] ?? CORRIDORS.medium;
  const eye = 1.62 + rise;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const cx = x + rightX * sway;
  const cz = z + rightZ * sway;
  const lookX = cx + Math.sin(yaw) * cosP * 6;
  const lookY = eye + Math.sin(pitch) * 6 + nod;
  const lookZ = cz + Math.cos(yaw) * cosP * 6;
  const fogFar = lerp(dawn ? tier.far * 1.15 : tier.far, tier.far * 0.55, stormMix);
  const candleGlow = candleMix;
  /** each candle's own breath, five seconds round: a sustained glow, never the 4-frame flicker it had */
  const flick = (i: number) => breathe(frame, 300 + i * 29, 0.045, i * 1.1);
  /** the Icon's halo, held: no pulse on the thing the whole nave is lit by */
  const halo = 0.96;
  const warm = dawn ? "#fff3dc" : "#ffe2ae";
  const stone = "#8b8478";
  const crypt = "#6d675c";
  /** What the fog can still show, and nothing else: the gate's nearest stone is 160 m from the trail's mouth and the
   *  nave's front wall 178 m, all of it past `fogFar`, so mounting them there spends a whole interior's draw calls and
   *  its eleven lights painting haze over the trail. Path 1 mounts its interior the same way (its `inside` gate); this
   *  is the same rule by distance, two metres inside the haze so nothing can pop while a pixel of it is still visible. */
  const court = z < GATE_Z + fogFar + 2;
  const nave = z < NAVE_FRONT_Z + fogFar + 2;

  return (
    <>
      <Camera3d transform={Transform.fromXyz(cx, eye, cz).lookingAt([lookX, lookY, lookZ])} projection={{ Perspective: { fov: 1.08 } }} />
      {/* the locked rig: the moon front-left, a rim behind, the ambient the forest has */}
      <AmbientLight brightness={360 * FILL * 0.84} color="#8b93a0" />
      <DirectionalLight transform={Transform.fromXyz(-14, 27, -26).lookingAt([3, 0, 8])} illuminance={8200 * KEY} color="#8ea4d4" />
      <DirectionalLight transform={Transform.fromXyz(9, 14, 3).lookingAt([-6, 2, -40])} illuminance={700 * FILL} color="#44608f" />
      {/* the moon through the gate and through the door: the two pools the beats stand in, each mounted with its space */}
      {court && <SpotLight transform={Transform.fromXyz(-3.4, 8.2, -162).lookingAt([-1.6, 0, -171])} intensity={3000000} color="#b9c6d8" range={26} outer_angle={0.42} inner_angle={0.16} radius={0.1} />}
      {nave && <SpotLight transform={Transform.fromXyz(0, 7.4, -176.2).lookingAt([0, 0, -184])} intensity={900000} color="#a9b8cc" range={20} outer_angle={0.38} inner_angle={0.14} radius={0.1} />}
      <Fog color={HAZE} near={6} far={fogFar} />
      <Bloom intensity={tier.bloom} threshold={0.78} />
      <Grade {...litGrade({ temperature: -0.02, saturation: 0.94, shadows: { saturation: 0.94, contrast: 1 }, vignette: 0.22, aberration: 0.0018, exposure: 0.48 })} />

      {/* the ridge floor, the trail laid over it, and the courtyard's flagstones */}
      <Mesh3d key="ground" transform={Transform.fromXyz(0, -0.16, -84)} name="ground">
        <Cuboid half_size={[70, 0.16, 110]} />
        {surface("floor", "#5a564c", [46, 72])}
      </Mesh3d>
      <Mesh3d key="trail" transform={Transform.fromXyz(0, 0.006, -80)} name="trail">
        <Plane3d half_size={[1.7, 86]} normal={[0, 1, 0]} />
        {/* wet flagstone: the locked look's reflectance, and rough where the water sits */}
        <StandardMaterial
          base_color="#a8a094"
          base_color_texture={tex("tile", "diff")}
          normal_map_texture={tex("tile", "nor")}
          metallic_roughness_texture={tex("tile", "rough")}
          uv_transform={Affine2.fromScale([2.2, 120])}
          perceptual_roughness={0.86}
          reflectance={0.1}
        />
      </Mesh3d>
      {court && <Mesh3d key="courtyard" transform={Transform.fromXyz(0, 0.004, -176)} name="courtyard">
        <Plane3d half_size={[10.5, 13]} normal={[0, 1, 0]} />
        <StandardMaterial
          base_color="#9c9386"
          base_color_texture={tex("tile", "diff")}
          normal_map_texture={tex("tile", "nor")}
          metallic_roughness_texture={tex("tile", "rough")}
          uv_transform={Affine2.fromScale([11, 13])}
          perceptual_roughness={0.9}
          reflectance={0.04}
        />
      </Mesh3d>}
      <Instances at={MARKERS} shadow={false}>
        <Cuboid half_size={[1, 0.02, 0.25]} />
        {surface("stone", "#4a463f", [1, 0.4])}
      </Instances>
      <Instances at={CURBS} shadow={false}>
        <Cuboid half_size={[1, 1, 1]} />
        {surface("tile", "#5c574d", [0.4, 0.5])}
      </Instances>

      <Instances at={trees.trunks} shadow={false}>
        <Cylinder radius={0.19} half_height={1} />
        {surface("bark", "#7d7368", [2, 3])}
      </Instances>
      <Instances at={trees.crowns} shadow={false}>
        <Cone radius={1} height={1} />
        <StandardMaterial base_color="#141c15" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={EDGES} shadow={false}>
        <Sphere radius={0.5} allowOverlap />
        {surface("rock", "#5c5750", [2, 2])}
      </Instances>

      {/* the enclosure: a stone wall with a base course, a coping and pilasters, and the gate's two pillars */}
      {court && [-1, 1].map((side) => (
        <>
          <Mesh3d key={`side-${side}`} transform={Transform.fromXyz(side * 11, 1.5, -180)} name={`side-${side}`}>
            <Cuboid half_size={[0.4, 1.5, 12]} />
            {surface("stone", stone, [4, 7])}
          </Mesh3d>
          <Mesh3d key={`side-base-${side}`} transform={Transform.fromXyz(side * 11.06, 0.14, -180)} name={`side-base-${side}`}>
            <Cuboid half_size={[0.52, 0.14, 12]} />
            {surface("stone", "#6f6a60", [6, 0.5])}
          </Mesh3d>
          <Mesh3d key={`side-cope-${side}`} transform={Transform.fromXyz(side * 11.02, 3.06, -180)} name={`side-cope-${side}`}>
            <Cuboid half_size={[0.5, 0.08, 12]} />
            {surface("stone", "#7b7468", [6, 0.4])}
          </Mesh3d>
          {[-174, -180, -186].map((pz, i) => (
            <Mesh3d key={`side-pil-${side}-${i}`} transform={Transform.fromXyz(side * 10.62, 1.5, pz)} name={`side-pil-${side}-${i}`}>
              <Cuboid half_size={[0.1, 1.5, 0.42]} />
              {surface("stone", "#837c70", [0.5, 3])}
            </Mesh3d>
          ))}
        </>
      ))}
      {court && (wall === "godot"
        ? [-1, 1].map((side) => (
            // the bug, kept only to prove it: two 13 m slabs whose inner ends meet across the gate
            <Mesh3d key={`front-bug-${side}`} transform={Transform.fromXyz(side * 4.5, 1.6, GATE_Z)} name={`front-bug-${side}`}>
              <Cuboid half_size={[6.5, 1.6, 0.4]} />
              {surface("stone", stone, [9, 4])}
            </Mesh3d>
          ))
        : [-1, 1].flatMap((side) => [
              <Mesh3d key={`front-${side}`} transform={Transform.fromXyz(side * 6.62, 1.5, GATE_Z)} name={`front-${side}`}>
                <Cuboid half_size={[4.35, 1.5, 0.4]} />
                {surface("stone", stone, [3, 5])}
              </Mesh3d>,
              <Mesh3d key={`front-base-${side}`} transform={Transform.fromXyz(side * 6.62, 0.14, GATE_Z + 0.04)} name={`front-base-${side}`}>
                <Cuboid half_size={[4.35, 0.14, 0.5]} />
                {surface("stone", "#6f6a60", [7, 0.5])}
              </Mesh3d>,
              <Mesh3d key={`front-cope-${side}`} transform={Transform.fromXyz(side * 6.62, 3.04, GATE_Z)} name={`front-cope-${side}`}>
                <Cuboid half_size={[4.35, 0.07, 0.5]} />
                {surface("stone", "#7b7468", [7, 0.4])}
              </Mesh3d>,
              ...[-9.2, -6.2, -3.6].map((px, i) => (
                <Mesh3d key={`front-pil-${side}-${i}`} transform={Transform.fromXyz(side * Math.abs(px), 1.4, GATE_Z - 0.02)} name={`front-pil-${side}-${i}`}>
                  <Cuboid half_size={[0.11, 1.4, 0.46]} />
                  {surface("stone", "#837c70", [0.6, 3])}
                </Mesh3d>
              )),
            ]))}
      {court && [-1, 1].map((side) => (
        <>
          {/* pillar: plinth, shaft, capital, and a small cross on top */}
          <Mesh3d key={`plin-${side}`} transform={Transform.fromXyz(side * 2.2, 0.16, GATE_Z)} name={`plin-${side}`} allowOverlap>
            <Cuboid half_size={[0.52, 0.16, 0.62]} />
            {surface("stone", "#6d675c", [0.8, 0.4])}
          </Mesh3d>
          <Mesh3d key={`shaft-${side}`} transform={Transform.fromXyz(side * 2.2, 1.36, GATE_Z)} name={`shaft-${side}`} allowOverlap>
            <Cuboid half_size={[0.35, 1.2, 0.45]} />
            {surface("stone", "#877f72", [0.7, 2.4])}
          </Mesh3d>
          <Mesh3d key={`cap-${side}`} transform={Transform.fromXyz(side * 2.2, 2.68, GATE_Z)} name={`cap-${side}`}>
            <Cuboid half_size={[0.48, 0.1, 0.58]} />
            {surface("stone", "#7d766a", [0.8, 0.3])}
          </Mesh3d>
          <Mesh3d key={`cap2-${side}`} transform={Transform.fromXyz(side * 2.2, 2.78, GATE_Z)} name={`cap2-${side}`}>
            <Cuboid half_size={[0.4, 0.05, 0.5]} />
            {surface("stone", "#8b8478", [0.8, 0.2])}
          </Mesh3d>
        </>
      ))}
      {/* lintel: a beam with a moulding under it and a hood over it */}
      {court && <Mesh3d key="lintel" transform={Transform.fromXyz(0, 3.35, GATE_Z)} name="lintel">
        <Cuboid half_size={[2.7, 0.22, 0.5]} />
        {surface("stone", "#8b8478", [3.4, 0.6])}
      </Mesh3d>}
      {court && <Mesh3d key="lintel-mould" transform={Transform.fromXyz(0, 3.13, GATE_Z)} name="lintel-mould" allowOverlap>
        <Cuboid half_size={[2.86, 0.05, 0.56]} />
        {surface("stone", "#767066", [4, 0.2])}
      </Mesh3d>}
      {court && <Mesh3d key="lintel-hood" transform={Transform.fromXyz(0, 3.72, GATE_Z)} name="lintel-hood">
        <Cuboid half_size={[2.9, 0.14, 0.62]} />
        {surface("stone", "#7d766a", [4, 0.3])}
      </Mesh3d>}
      {court && <Mesh3d key="lintel-cross-v" transform={Transform.fromXyz(0, 4.06, GATE_Z)} name="lintel-cross-v">
        <Cuboid half_size={[0.05, 0.27, 0.05]} />
        {surface("stone", "#938c7f", [0.2, 0.6])}
      </Mesh3d>}
      {court && <Mesh3d key="lintel-cross-h" transform={Transform.fromXyz(0, 4.13, GATE_Z)} name="lintel-cross-h">
        <Cuboid half_size={[0.17, 0.05, 0.05]} />
        {surface("stone", "#938c7f", [0.4, 0.2])}
      </Mesh3d>}

      {/* the nave: floor, four walls, and the portal that has to dwarf him. Mounted only once the haze can show it */}
      {nave && (
        <>
      <Mesh3d key="nave-floor" transform={Transform.fromXyz(0, -0.1, NAVE_CZ)} name="nave-floor">
        <Cuboid half_size={[6, 0.1, 10]} />
        {surface("tile", "#6d675c", [8, 14])}
      </Mesh3d>
      {[-1, 1].map((side) => (
        <>
          <Mesh3d key={`nave-out-${side}`} transform={Transform.fromXyz(side * 6.1, 3, NAVE_CZ)} name={`nave-out-${side}`}>
            <Cuboid half_size={[0.15, 3, 10]} />
            {surface("plaster", "#9a9286", [3, 1.2])}
          </Mesh3d>
          <Mesh3d key={`nave-in-${side}`} transform={Transform.fromXyz(side * 5.92, 3, NAVE_CZ)} name={`nave-in-${side}`}>
            <Cuboid half_size={[0.02, 3, 10]} />
            {surface("plaster", "#7f7a6e", [10, 3])}
          </Mesh3d>
          <Mesh3d key={`nave-dado-${side}`} transform={Transform.fromXyz(side * 5.88, 0.5, NAVE_CZ)} name={`nave-dado-${side}`}>
            <Cuboid half_size={[0.02, 0.5, 10]} />
            {surface("stone", "#7a7468", [12, 1])}
          </Mesh3d>
          <Mesh3d key={`nave-cope-${side}`} transform={Transform.fromXyz(side * 6.1, 5.96, NAVE_CZ)} name={`nave-cope-${side}`}>
            <Cuboid half_size={[0.22, 0.06, 10.1]} />
            {surface("stone", "#838075", [12, 0.3])}
          </Mesh3d>
          {[-185, -191, -197].map((pz, i) => (
            <>
              <Mesh3d key={`nave-pil-${side}-${i}`} transform={Transform.fromXyz(side * 5.82, 2.1, pz)} name={`nave-pil-${side}-${i}`}>
                <Cuboid half_size={[0.03, 1.9, 0.3]} />
                {surface("plaster", "#848074", [0.5, 3])}
              </Mesh3d>
              <Mesh3d key={`nave-pilbase-${side}-${i}`} transform={Transform.fromXyz(side * 5.83, 0.14, pz)} name={`nave-pilbase-${side}-${i}`}>
                <Cuboid half_size={[0.05, 0.1, 0.36]} />
                {surface("stone", "#7a7468", [0.6, 0.2])}
              </Mesh3d>
              <Mesh3d key={`nave-pilcap-${side}-${i}`} transform={Transform.fromXyz(side * 5.83, 4.08, pz)} name={`nave-pilcap-${side}-${i}`}>
                <Cuboid half_size={[0.06, 0.08, 0.38]} />
                {surface("stone", "#838075", [0.6, 0.2])}
              </Mesh3d>
            </>
          ))}
        </>
      ))}
      <Mesh3d key="nave-back" transform={Transform.fromXyz(0, 3, NAVE_BACK_Z)} name="nave-back">
        <Cuboid half_size={[6, 3, 0.25]} />
        {surface("plaster", "#77736a", [10, 3])}
      </Mesh3d>
      {[-1, 1].map((side) => (
        <Mesh3d key={`nave-front-${side}`} transform={Transform.fromXyz(side * 3.75, 3, NAVE_FRONT_Z)} name={`nave-front-${side}`}>
          <Cuboid half_size={[2.25, 3, 0.25]} />
          {surface("plaster", "#969084", [2, 1.4])}
        </Mesh3d>
      ))}
      {/* the portal: pilasters, a lintel with a hood, voussoirs over it, the threshold, two oak leaves */}
      {[-1, 1].map((side) => (
        <>
          <Mesh3d key={`portal-${side}`} transform={Transform.fromXyz(side * 1.86, 2.3, NAVE_FRONT_Z + 0.16)} name={`portal-${side}`} allowOverlap>
            <Cuboid half_size={[0.34, 2.3, 0.2]} />
            {surface("stone", "#8e8779", [0.6, 4])}
          </Mesh3d>
          <Mesh3d key={`portal-base-${side}`} transform={Transform.fromXyz(side * 1.86, 0.22, NAVE_FRONT_Z + 0.18)} name={`portal-base-${side}`} allowOverlap>
            <Cuboid half_size={[0.44, 0.22, 0.26]} />
            {surface("stone", "#827b6f", [0.7, 0.4])}
          </Mesh3d>
          <Mesh3d key={`portal-cap-${side}`} transform={Transform.fromXyz(side * 1.86, 4.7, NAVE_FRONT_Z + 0.18)} name={`portal-cap-${side}`} allowOverlap>
            <Cuboid half_size={[0.46, 0.12, 0.28]} />
            {surface("stone", "#948d80", [0.7, 0.3])}
          </Mesh3d>
        </>
      ))}
      <Mesh3d key="portal-lintel" transform={Transform.fromXyz(0, 4.62, NAVE_FRONT_Z + 0.12)} name="portal-lintel" allowOverlap>
        <Cuboid half_size={[1.9, 0.24, 0.3]} />
        {surface("stone", "#948d80", [2.6, 0.5])}
      </Mesh3d>
      {/* voussoirs: nine stones turning over the door, each its own piece */}
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (i / 8);
        const rx = Math.cos(a) * 1.72;
        const ry = 4.86 + Math.sin(a) * 0.0;
        return (
          <Mesh3d key={`voussoir-${i}`} transform={Transform.fromXyz(rx, 4.98 + Math.sin(a) * 0.3, NAVE_FRONT_Z + 0.14).withRotation(Quat.fromEuler("XYZ", 0, 0, a - Math.PI / 2))} name={`voussoir-${i}`} allowOverlap>
            <Cuboid half_size={[0.16, 0.2, 0.26]} />
            {surface("stone", "#8b8478", [0.4, 0.4])}
          </Mesh3d>
        );
      })}
      <Mesh3d key="threshold" transform={Transform.fromXyz(0, 0.06, NAVE_FRONT_Z + 0.42)} name="threshold">
        <Cuboid half_size={[1.72, 0.06, 0.5]} />
        {surface("stone", "#7d796e", [2.4, 0.6])}
      </Mesh3d>
      {[-1, 1].map((side) => (
        <Mesh3d key={`leaf-${side}`} transform={Transform.fromXyz(side * 1.45, 2.2, NAVE_FRONT_Z + 0.02).withRotation(Quat.fromEuler("XYZ", 0, side * 1.2, 0))} name={`leaf-${side}`}>
          <Cuboid half_size={[0.72, 2.1, 0.04]} />
          {surface("wood", "#6b5a48", [1.4, 4])}
        </Mesh3d>
      ))}
      {[-1, 1].map((side) =>
        [1.1, 2.5, 3.6].map((hy, i) => (
          <Mesh3d key={`leaf-band-${side}-${i}`} transform={Transform.fromXyz(side * 1.45, hy, NAVE_FRONT_Z + 0.02).withRotation(Quat.fromEuler("XYZ", 0, side * 1.2, 0))} name={`leaf-band-${side}-${i}`}>
            <Cuboid half_size={[0.74, 0.05, 0.05]} />
            {surface("stone", "#3c3a36", [1.4, 0.1])}
          </Mesh3d>
        )),
      )}

      {/* the two windows each side, in the wall this time, with a recess, a sill and a mullion */}
      {[-186, -196].map((wz) =>
        [-1, 1].map((side) => (
          <>
            <Mesh3d key={`win-${wz}-${side}`} transform={Transform.fromXyz(side * 5.88, 3.4, wz)} name={`win-${wz}-${side}`}>
              <Cuboid half_size={[0.02, 0.72, 0.5]} />
              <StandardMaterial base_color="#c08a44" emissive="#ffb766" emissiveIntensity={candleGlow * 1.7} perceptual_roughness={0.6} />
            </Mesh3d>
            <Mesh3d key={`win-mull-${wz}-${side}`} transform={Transform.fromXyz(side * 5.86, 3.4, wz)} name={`win-mull-${wz}-${side}`}>
              <Cuboid half_size={[0.02, 0.74, 0.035]} />
              {surface("stone", "#3a3833", [0.1, 0.6])}
            </Mesh3d>
            <Mesh3d key={`win-sill-${wz}-${side}`} transform={Transform.fromXyz(side * 5.82, 2.64, wz)} name={`win-sill-${wz}-${side}`}>
              <Cuboid half_size={[0.12, 0.06, 0.62]} />
              {surface("stone", "#8b8478", [0.2, 0.8])}
            </Mesh3d>
            <Mesh3d key={`win-jamb-${wz}-${side}`} transform={Transform.fromXyz(side * 5.86, 3.4, wz - 0.52)} name={`win-jamb-${wz}-${side}`}>
              <Cuboid half_size={[0.03, 0.76, 0.05]} />
              {surface("stone", "#7d766a", [0.1, 1])}
            </Mesh3d>
          </>
        )),
      )}
      {[-186, -196].map((wz) =>
        [-1, 1].map((side) => (
          <Mesh3d key={`win-jamb2-${wz}-${side}`} transform={Transform.fromXyz(side * 5.86, 3.4, wz + 0.52)} name={`win-jamb2-${wz}-${side}`}>
            <Cuboid half_size={[0.03, 0.76, 0.05]} />
            {surface("stone", "#7d766d", [0.1, 1])}
          </Mesh3d>
        )),
      )}

      {/* the aisle runner, and three rows of pews with a seat, a back, ends, knees and a ledge */}
      <Mesh3d key="runner" transform={Transform.fromXyz(0, 0.012, -191.4)} name="runner">
        <Cuboid half_size={[0.72, 0.012, 8.4]} />
        <StandardMaterial base_color="#6a322c" base_color_texture={tex("cloth", "diff")} normal_map_texture={tex("cloth", "nor")} metallic_roughness_texture={tex("cloth", "rough")} uv_transform={Affine2.fromScale([1, 12])} perceptual_roughness={0.92} reflectance={0.02} />
      </Mesh3d>
      {[-186, -188.4, -190.8].flatMap((pz) =>
        [-1, 1].flatMap((side) => {
          const px = side * 2.6;
          return [
            box(`pew-seat-${pz}-${side}`, [px, 0.46, pz], [1.62, 0.035, 0.21], { set: "wood", tone: "#6d5f4e", uv: [3.2, 0.5] }),
            box(`pew-back-${pz}-${side}`, [px, 0.8, pz + 0.22], [1.62, 0.33, 0.028], { rot: [0.06, 0, 0], set: "wood", tone: "#5f5344", uv: [3.2, 0.7] }),
            box(`pew-ledge-${pz}-${side}`, [px, 1.16, pz + 0.24], [1.62, 0.022, 0.07], { set: "wood", tone: "#6b5c4b", uv: [3.2, 0.2] }),
            box(`pew-knee-${pz}-${side}`, [px, 0.16, pz - 0.3], [1.62, 0.03, 0.06], { set: "wood", tone: "#574c3f", uv: [3.2, 0.2] }),
            box(`pew-end-a-${pz}-${side}`, [px - 1.58, 0.42, pz], [0.03, 0.42, 0.24], { set: "wood", tone: "#5a4d3e", uv: [0.3, 0.8], overlap: true }),
            box(`pew-end-b-${pz}-${side}`, [px + 1.58, 0.42, pz], [0.03, 0.42, 0.24], { set: "wood", tone: "#5a4d3e", uv: [0.3, 0.8], overlap: true }),
            box(`pew-foot-a-${pz}-${side}`, [px - 1.58, 0.04, pz + 0.16], [0.05, 0.04, 0.34], { set: "wood", tone: "#4e4437", uv: [0.3, 0.4], overlap: true }),
            box(`pew-foot-b-${pz}-${side}`, [px + 1.58, 0.04, pz + 0.16], [0.05, 0.04, 0.34], { set: "wood", tone: "#4e4437", uv: [0.3, 0.4], overlap: true }),
          ];
        }),
      )}

      {/* the altar: a step, the body, a moulded top and a cloth over it, and a cross standing on it */}
      <Mesh3d key="altar-step" transform={Transform.fromXyz(0, 0.07, -200.9)} name="altar-step">
        <Cuboid half_size={[1.85, 0.07, 0.78]} />
        {surface("stone", "#6f6a60", [1.4, 0.4])}
      </Mesh3d>
      <Mesh3d key="altar-body" transform={Transform.fromXyz(0, 0.53, -200.9)} name="altar-body">
        <Cuboid half_size={[1.6, 0.44, 0.5]} />
        {surface("stone", "#847d70", [1.4, 0.8])}
      </Mesh3d>
      <Mesh3d key="altar-top" transform={Transform.fromXyz(0, 1.01, -200.9)} name="altar-top">
        <Cuboid half_size={[1.76, 0.05, 0.56]} />
        {surface("stone", "#8f8880", [1.6, 0.2])}
      </Mesh3d>
      <Mesh3d key="altar-cloth" transform={Transform.fromXyz(0, 1.06, -200.9)} name="altar-cloth">
        <Cuboid half_size={[1.7, 0.012, 0.52]} />
        {surface("cloth", "#7a3c33", [2.6, 0.8])}
      </Mesh3d>
      {[1, -1].map((side) => (
        <Mesh3d key={`altar-drop-${side}`} transform={Transform.fromXyz(0, 0.99, -200.9 + side * 0.5)} name={`altar-drop-${side}`}>
          <Cuboid half_size={[1.7, 0.05, 0.012]} />
          {surface("cloth", "#733a31", [2.6, 0.2])}
        </Mesh3d>
      ))}
      <Mesh3d key="altar-cross-v" transform={Transform.fromXyz(0, 1.4, -201.3)} name="altar-cross-v">
        <Cuboid half_size={[0.035, 0.3, 0.028]} />
        {surface("gold", "#a08a4e", [0.2, 0.6], 0.6)}
      </Mesh3d>
      <Mesh3d key="altar-cross-h" transform={Transform.fromXyz(0, 1.47, -201.3)} name="altar-cross-h">
        <Cuboid half_size={[0.14, 0.035, 0.028]} />
        {surface("gold", "#a08a4e", [0.4, 0.2], 0.6)}
      </Mesh3d>

      {/* a table under the candlesticks: top, apron, four legs */}
      <Mesh3d key="credence-top" transform={Transform.fromXyz(0, 0.82, -200.2)} name="credence-top">
        <Cuboid half_size={[0.92, 0.025, 0.34]} />
        {surface("wood", "#5e5343", [1.6, 0.5])}
      </Mesh3d>
      <Mesh3d key="credence-apron" transform={Transform.fromXyz(0, 0.79, -200.2)} name="credence-apron">
        <Cuboid half_size={[0.86, 0.02, 0.28]} />
        {surface("wood", "#4a4034", [1.6, 0.7])}
      </Mesh3d>
      {[[-0.8, -200.48], [0.8, -200.48], [-0.8, -199.94], [0.8, -199.94]].map(([lx, lz], i) => (
        <Mesh3d key={`credence-leg-${i}`} transform={Transform.fromXyz(lx, 0.4, lz)} name={`credence-leg-${i}`}>
          <Cuboid half_size={[0.028, 0.4, 0.028]} />
          {surface("wood", "#4a4034", [0.2, 0.8])}
        </Mesh3d>
      ))}
      {/* four candles: a brass stick with its base, knop and cup; wax; a flame; and its light */}
      {[-1.4, -0.7, 0.7, 1.4].map((c, i) => {
        const fx = c * 0.5;
        const fz = NAVE_CZ - 8.6 + Math.abs(c) * 0.3;
        return (
          <>
            <Mesh3d key={`cand-base-${i}`} transform={Transform.fromXyz(fx, 0.86, fz)} name={`cand-base-${i}`}>
              <Cylinder radius={0.075} half_height={0.018} />
              {surface("gold", "#8b7440", [0.4, 0.2], 0.8)}
            </Mesh3d>
            <Mesh3d key={`cand-stem-${i}`} transform={Transform.fromXyz(fx, 1.06, fz)} name={`cand-stem-${i}`}>
              <Cylinder radius={0.018} half_height={0.19} />
              {surface("gold", "#8b7440", [0.2, 0.6], 0.8)}
            </Mesh3d>
            <Mesh3d key={`cand-knop-${i}`} transform={Transform.fromXyz(fx, 1.16, fz)} name={`cand-knop-${i}`}>
              <Sphere radius={0.035} />
              {surface("gold", "#8b7440", [0.2, 0.2], 0.8)}
            </Mesh3d>
            <Mesh3d key={`cand-cup-${i}`} transform={Transform.fromXyz(fx, 1.27, fz)} name={`cand-cup-${i}`}>
              <Cylinder radius={0.048} half_height={0.02} />
              {surface("gold", "#8b7440", [0.2, 0.2], 0.8)}
            </Mesh3d>
            <Mesh3d key={`candle-${i}`} transform={Transform.fromXyz(fx, 1.42, fz)} name={`candle-${i}`}>
              <Cylinder radius={0.032} half_height={0.13} />
              {surface("plaster", "#b3a88f", [0.2, 0.5])}
            </Mesh3d>
            <Mesh3d key={`flame-${i}`} transform={Transform.fromXyz(fx, 1.585, fz)} name={`flame-${i}`}>
              <Cone radius={0.02} height={0.06} />
              <StandardMaterial base_color="#ffe0a8" emissive="#ffd289" emissiveIntensity={candleGlow * 2.6 * flick(i)} />
            </Mesh3d>
            {candleGlow > 0.01 && <PointLight key={`candlelight-${i}`} transform={Transform.fromXyz(fx, 1.6, fz)} intensity={9000 * candleGlow * flick(i)} color="#ffbf6a" range={5} />}
          </>
        );
      })}

      {/* the Icon: a kiosk with carved posts and a gold frame, a mosaic field, a halo, a cross, and a face */}
      <>
        {[-1, 1].map((side) => (
          <>
            <Mesh3d key={`icon-postbase-${side}`} transform={Transform.fromXyz(side * 0.72, 0.06, ICON_Z - 0.36)} name={`icon-postbase-${side}`}>
              <Cuboid half_size={[0.11, 0.06, 0.11]} />
              {surface("wood", "#4d4538", [0.2, 0.2])}
            </Mesh3d>
            <Mesh3d key={`icon-post-${side}`} transform={Transform.fromXyz(side * 0.72, 0.44, ICON_Z - 0.36)} name={`icon-post-${side}`}>
              <Cuboid half_size={[0.045, 0.36, 0.045]} />
              {surface("wood", "#5b5342", [0.2, 0.8])}
            </Mesh3d>
            <Mesh3d key={`icon-postcap-${side}`} transform={Transform.fromXyz(side * 0.72, 0.81, ICON_Z - 0.36)} name={`icon-postcap-${side}`} allowOverlap>
              <Cuboid half_size={[0.075, 0.035, 0.075]} />
              {surface("wood", "#4d4538", [0.2, 0.2])}
            </Mesh3d>
          </>
        ))}
        <Mesh3d key="icon-ledge" transform={Transform.fromXyz(0, 0.86, ICON_Z - 0.36)} name="icon-ledge">
          <Cuboid half_size={[0.82, 0.03, 0.1]} />
          {surface("wood", "#5b5342", [0.8, 0.1])}
        </Mesh3d>
        <Mesh3d key="icon-frame" transform={Transform.fromXyz(0, 1.9, ICON_Z - 0.35)} name="icon-frame">
          <Cuboid half_size={[0.85, 1.1, 0.06]} />
          {surface("gold", "#c9a862", [1.4, 1.6], 0.75, 0.25)}
        </Mesh3d>
        <Mesh3d key="icon-bead" transform={Transform.fromXyz(0, 1.9, ICON_Z - 0.29)} name="icon-bead" allowOverlap>
          <Cuboid half_size={[0.79, 1.04, 0.02]} />
          {surface("gold", "#d2b070", [1.2, 1.4], 0.8, 0.3)}
        </Mesh3d>
        <Mesh3d key="icon-mosaic" transform={Transform.fromXyz(0, 1.9, ICON_Z - 0.27)} name="icon-mosaic" allowOverlap>
          <Plane3d half_size={[0.725, 0.975]} normal={[0, 0, 1]} />
          <StandardMaterial
            base_color="#7a5a20"
            base_color_texture={tex("gold", "diff")}
            normal_map_texture={tex("gold", "nor")}
            metallic_roughness_texture={tex("gold", "rough")}
            uv_transform={Affine2.fromScale([1.5, 2])}
            emissiveMap={tex("gold", "diff")}
            emissive="#ffdc98"
            emissiveIntensity={0.42 * icon}
            perceptual_roughness={1}
            metallic={0.5}
          />
        </Mesh3d>
        {/* the face: an oval of warm plaster, a dark frame of hair, brow, eyes, a long nose, moustache, mouth, beard.
            Every feature sits just in front of the head's own surface, so none of them is buried in it. */}
        {sph("icon-head", [0, 2.06, ICON_Z - 0.21], 0.15, { set: "plaster", tone: "#c2b295", uv: [0.4, 0.5], scale: [1, 1.3, 0.5], overlap: true })}
        {box("icon-hair", [0, 2.215, ICON_Z - 0.12], [0.16, 0.045, 0.008], { set: "cloth", tone: "#3b3227", uv: [0.5, 0.3] })}
        {box("icon-hair-l", [-0.155, 2.05, ICON_Z - 0.12], [0.028, 0.17, 0.008], { set: "cloth", tone: "#3b3227", uv: [0.2, 0.4] })}
        {box("icon-hair-r", [0.155, 2.05, ICON_Z - 0.12], [0.028, 0.17, 0.008], { set: "cloth", tone: "#3b3227", uv: [0.2, 0.4] })}
        {box("icon-beard", [0, 1.905, ICON_Z - 0.12], [0.075, 0.08, 0.012], { set: "cloth", tone: "#463a2d", uv: [0.4, 0.4] })}
        {box("icon-brow-l", [-0.055, 2.115, ICON_Z - 0.115], [0.04, 0.008, 0.005], { rot: [0, 0, 0.08], set: "cloth", tone: "#40372b", uv: [0.2, 0.1] })}
        {box("icon-brow-r", [0.055, 2.115, ICON_Z - 0.115], [0.04, 0.008, 0.005], { rot: [0, 0, -0.08], set: "cloth", tone: "#40372b", uv: [0.2, 0.1] })}
        {sph("icon-eye-l", [-0.048, 2.087, ICON_Z - 0.112], 0.012, { set: "wood", tone: "#241c12", uv: [0.1, 0.1], scale: [1.5, 1, 0.5] })}
        {sph("icon-eye-r", [0.048, 2.087, ICON_Z - 0.112], 0.012, { set: "wood", tone: "#241c12", uv: [0.1, 0.1], scale: [1.5, 1, 0.5] })}
        {box("icon-nose", [0, 2.04, ICON_Z - 0.105], [0.011, 0.05, 0.014], { set: "plaster", tone: "#cbb997", uv: [0.2, 0.2], overlap: true })}
        {box("icon-moustache", [0, 2.008, ICON_Z - 0.107], [0.05, 0.008, 0.007], { set: "cloth", tone: "#514334", uv: [0.2, 0.1] })}
        {box("icon-mouth", [0, 1.988, ICON_Z - 0.11], [0.018, 0.004, 0.004], { set: "cloth", tone: "#4a3a2c", uv: [0.1, 0.1] })}
        <Mesh3d key="icon-cross-v" transform={Transform.fromXyz(0, 2.78, ICON_Z - 0.22)} name="icon-cross-v" allowOverlap>
          <Cuboid half_size={[0.02, 0.17, 0.01]} />
          {surface("gold", "#e6d3a4", [0.2, 0.4], 0.8)}
        </Mesh3d>
        <Mesh3d key="icon-cross-h" transform={Transform.fromXyz(0, 2.85, ICON_Z - 0.22)} name="icon-cross-h" allowOverlap>
          <Cuboid half_size={[0.11, 0.02, 0.01]} />
          {surface("gold", "#e6d3a4", [0.3, 0.2], 0.8)}
        </Mesh3d>
      </>
      {icon > 0.05 && <PointLight transform={Transform.fromXyz(0, 1.9, ICON_Z - 0.9)} intensity={130000 * icon} color={warm} range={9} />}
      {/* a warm pool on the nave floor from the Icon: the beat's spot, and everything else falls into the fog */}
      {icon > 0.05 && <PointLight transform={Transform.fromXyz(0, 2.6, ICON_Z + 0.6)} intensity={48000 * icon} color={warm} range={11} />}
        </>
      )}

      {/* incense, low in the air between the gate and the altar; the two figures who stand in the courtyard */}
      {court && (
        <>
          <Instances at={incense(frame, tier.incense)} shadow={false}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#b9b4a8" unlit transparent opacity={0.055} />
          </Instances>
          {watchman(monkShift, frame)}
          {pilgrim(frame)}
        </>
      )}
    </>
  );
}
