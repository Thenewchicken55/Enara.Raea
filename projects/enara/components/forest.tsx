// The forest itself: ground, the trail, the pines, the wreck, the moon and the flashlight. Everything here is a
// function of the player's pose and of the act the slice is in; nothing holds state.
import { Bloom, Cone, Cylinder, Fog, Instances, Sphere, grow, type Instance, type Solid } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Line3d, Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { TRAIL_END, TRAIL_START, pathX, seed } from "./trail";

const SKY = "#05080d";
const HAZE = "#010306";

/** Pines as stacked cones, broadleaves as a dome of spheres, over a trunk. Placements are seeded once: the same
 * forest every frame, render and play. */
function forest() {
  const trunks: Instance[] = [];
  const pines: Instance[] = [];
  const tops: Instance[] = [];
  const crowns: Instance[] = [];
  for (let i = 0; i < 84; i++) {
    const z = TRAIL_START + 6 - seed(i * 3 + 1) * 136;
    const side = i % 2 === 0 ? 1 : -1;
    const away = 3.5 + seed(i * 7 + 2) ** 1.4 * 23;
    const x = pathX(z) + side * away;
    const broadleaf = seed(i * 43 + 11) > 0.74;
    const h = broadleaf ? 6 + seed(i * 5 + 3) * 5 : 7 + seed(i * 5 + 3) * 10;
    const lean = (seed(i * 11 + 5) - 0.5) * 0.08;
    const thick = 0.75 + seed(i * 13 + 7) * 0.65;
    trunks.push({ position: [x, h * 0.26, z], rotation: [lean, seed(i) * 6.28, (seed(i * 17 + 3) - 0.5) * 0.08], scale: [thick, h * 0.26, thick] });
    if (broadleaf) {
      crowns.push({ position: [x, 0, z], rotation: [0, seed(i * 67) * 6.28, 0], scale: [h / 7, h / 7, h / 7] });
    } else {
      pines.push({ position: [x + lean, h * 0.52, z], scale: [h * 0.2, h * 0.44, h * 0.2] });
      tops.push({ position: [x, h * 0.78, z], scale: [h * 0.12, h * 0.34, h * 0.12] });
    }
  }
  return { trunks, pines, tops, crowns };
}

/** Stones and roots along the trail's edge: what the flashlight catches and what the ground is made of. */
function roots(): Instance[] {
  const out: Instance[] = [];
  for (let i = 0; i < 120; i++) {
    const z = TRAIL_START + 2 - seed(i * 53 + 7) * 118;
    const side = i % 2 === 0 ? -1 : 1;
    const sy = 0.1 + seed(i * 71 + 1) * 0.16;
    out.push({ position: [pathX(z) + side * (1.85 + seed(i * 59 + 3) * 1.3), sy * 0.5, z], rotation: [0, seed(i * 61) * 6.28, 0], scale: [0.25 + seed(i * 67 + 5) * 0.55, sy, 0.3 + seed(i * 73 + 9) * 0.7] });
  }
  return out;
}

/** Saplings and scrub at the edge of the trail: the path reads narrow without a fence. */
function scrub(): Instance[] {
  const out: Instance[] = [];
  for (let i = 0; i < 84; i++) {
    const z = TRAIL_START + 4 - seed(i * 19 + 4) * 124;
    const side = i % 2 === 0 ? -1 : 1;
    const away = 3.2 + seed(i * 23 + 9) ** 2 * 7;
    const sy = 0.45 + seed(i * 37 + 3) * 0.5;
    out.push({ position: [pathX(z) + side * away, sy * 0.5, z], scale: [0.7 + seed(i * 31 + 2) * 0.9, sy, 0.7 + seed(i * 41 + 4) * 0.9] });
  }
  return out;
}

/** The trail: flat slabs of packed dirt, each turned to the curve. */
function trail(): [number, number, number][] {
  const points: [number, number, number][] = [];
  for (let z = TRAIL_START; z > TRAIL_END - 4; z -= 1.6) points.push([pathX(z), 0.012, z]);
  return points;
}

let broadleaf: Solid | null = null;
/** A grown dome-crowned tree, drawn at every broadleaf placement: a silhouette with branches in it, not a lollipop. */
function broadleafSolid() {
  if (!broadleaf) broadleaf = grow.tree({ height: 7, crown: "dome", width: 1.05, points: 120, leaves: 1, seed: 12 }, "all");
  return broadleaf;
}

let hero: { wood: Solid; leaves: Solid } | null = null;
/** One grown pine near the path, for when the flashlight is close enough to read branch work. */
function heroTree() {
  if (!hero) {
    const o = { height: 13, crown: "cone" as const, points: 300, width: 0.8, seed: 21 };
    hero = { wood: grow.tree(o, "wood"), leaves: grow.tree(o, "leaves") };
  }
  return hero;
}

const FOREST = forest();
const ROOTS = roots();
const SCRUB = scrub();
const TRAIL = trail();
const HERO = [
  { x: pathX(-6) - 3.6, z: -6, s: 1.0 },
  { x: pathX(-34) + 3.9, z: -34, s: 0.95 },
];

export interface Pose {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  sway: number;
  rise: number;
  nod: number;
  frame: number;
  healed: boolean;
  healT: number;
}

export function Forest({ pose }: { pose: Pose }) {
  const { x, z, yaw, pitch, sway, rise, nod, frame, healed, healT } = pose;
  const eye = 1.62 + rise;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const dx = Math.sin(yaw) * cosP;
  const dy = Math.sin(pitch);
  const dz = Math.cos(yaw) * cosP;
  const cx = x + rightX * sway;
  const cz = z + rightZ * sway;
  const lookX = cx + dx * 6;
  const lookY = eye + dy * 6 + nod;
  const lookZ = cz + dz * 6;
  const heroTrees = heroTree;
  // the wreck's one working headlight, not quite dying
  const flicker = 0.55 + 0.3 * Math.sin(frame * 0.41) + 0.15 * Math.sin(frame * 1.7 + 1.2);
  const head = Math.max(0, flicker);
  const wreckX = pathX(7.4) + 2.1;
  const farLight = Math.min(1, Math.max(0, (frame - healT - 90) / 150));
  return (
    <>
      <Camera3d transform={Transform.fromXyz(cx, eye, cz).lookingAt([lookX, lookY, lookZ])} projection={{ Perspective: { fov: 1.08 } }} />
      <AmbientLight brightness={190} color="#6b7ea3" />
      <DirectionalLight transform={Transform.fromXyz(-14, 27, -26).lookingAt([3, 0, 8])} illuminance={7000} color="#8ea4d4" />
      <Fog color={HAZE} near={7} far={32} />
      <Bloom intensity={0.55} threshold={0.75} />

      <Mesh3d transform={Transform.fromXyz(0, -0.16, -44)} name="ground">
        <Cuboid half_size={[48, 0.16, 88]} />
        <StandardMaterial base_color="#12140c" perceptual_roughness={1} reflectance={0.0} />
      </Mesh3d>

      <Line3d name="trail" points={TRAIL} width={3.5} normal={[0, 1, 0]}>
        <StandardMaterial base_color="#2a2317" perceptual_roughness={1} reflectance={0} />
      </Line3d>

      <Instances at={FOREST.trunks}>
        <Cylinder radius={0.19} half_height={1} />
        <StandardMaterial base_color="#171310" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={FOREST.pines}>
        <Cone radius={1} height={1} />
        <StandardMaterial base_color="#0d1611" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={FOREST.tops}>
        <Cone radius={1} height={1} />
        <StandardMaterial base_color="#111b14" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={FOREST.crowns} shape={broadleafSolid()}>
        <StandardMaterial base_color="#0a120d" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={SCRUB} shadow={false}>
        <Sphere radius={0.5} />
        <StandardMaterial base_color="#0c130d" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={ROOTS}>
        <Sphere radius={0.5} />
        <StandardMaterial base_color="#2a251c" perceptual_roughness={1} reflectance={0} />
      </Instances>

      {HERO.map((t, i) => (
        <Mesh3d key={`hero-wood-${i}`} transform={Transform.fromXyz(t.x, 0, t.z).withScale(t.s)} name={`hero-wood-${i}`} shape={heroTrees().wood}>
          <StandardMaterial base_color="#171310" perceptual_roughness={1} reflectance={0} />
        </Mesh3d>
      ))}
      {HERO.map((t, i) => (
        <Mesh3d key={`hero-leaves-${i}`} transform={Transform.fromXyz(t.x, 0, t.z).withScale(t.s)} name={`hero-leaves-${i}`} shape={heroTrees().leaves}>
          <StandardMaterial base_color="#0e1912" perceptual_roughness={1} reflectance={0} />
        </Mesh3d>
      ))}

      {/* the car, behind the player, on its side of the trail */}
      <>
        <Mesh3d transform={Transform.fromXyz(wreckX, 0.62, 7.2).withRotation(Quat.fromEuler("XYZ", 0.06, 0.5, -0.14))} name="wreck-body">
          <Cuboid half_size={[0.92, 0.42, 2.0]} />
          <StandardMaterial base_color="#3d3a35" perceptual_roughness={0.55} metallic={0.35} reflectance={0.25} />
        </Mesh3d>
        <Mesh3d transform={Transform.fromXyz(wreckX, 1.28, 6.8).withRotation(Quat.fromEuler("XYZ", 0.2, 0.5, -0.3))} name="wreck-cabin">
          <Cuboid half_size={[0.82, 0.4, 1.05]} />
          <StandardMaterial base_color="#171a1d" perceptual_roughness={0.35} metallic={0.2} reflectance={0.25} />
        </Mesh3d>
        {[
          [wreckX - 0.9, 0.36, 5.7],
          [wreckX + 0.9, 0.36, 5.7],
          [wreckX - 0.85, 0.34, 8.6],
        ].map(([wx, wy, wz], i) => (
          <Mesh3d key={`wheel-${i}`} transform={Transform.fromXyz(wx, wy, wz).withRotation(Quat.fromEuler("XYZ", Math.PI / 2, 0, 0.25))} name={`wheel-${i}`}>
            <Cylinder radius={0.36} half_height={0.14} />
            <StandardMaterial base_color="#0c0c0d" perceptual_roughness={0.9} reflectance={0} />
          </Mesh3d>
        ))}
        <Mesh3d transform={Transform.fromXyz(wreckX - 0.62, 0.82, 9.15)} name="headlight">
          <Cuboid half_size={[0.2, 0.11, 0.03]} />
          <StandardMaterial base_color="#fff6dd" emissive="#ffe7b0" />
        </Mesh3d>
        <PointLight transform={Transform.fromXyz(wreckX - 0.62, 0.82, 9.25)} intensity={42000 * head} color="#ffd9a0" range={13} />
      </>


      {/* the light through the trees, once the walk stops hurting */}
      {healed && (
        <>
          <Mesh3d transform={Transform.fromXyz(pathX(TRAIL_END + 4), 2.3, TRAIL_END + 4)} name="far-light">
            <Sphere radius={0.22} />
            <StandardMaterial base_color="#ffffff" emissive="#dfeeff" />
          </Mesh3d>
          <PointLight transform={Transform.fromXyz(pathX(TRAIL_END + 4), 2.3, TRAIL_END + 4)} intensity={400000 * farLight} color="#cfe2ff" range={26} />
        </>
      )}

      {/* the light the flashlight throws back off the ground: the hand's own spill */}
      <PointLight transform={Transform.fromXyz(cx, eye - 1.1, cz)} intensity={26000} color="#c9b9a0" range={7} />
      {/* the flashlight in the right hand: it throws the trees' shadows as the walk moves it */}
      <SpotLight
        transform={Transform.fromXyz(cx + rightX * 0.26, eye - 0.2 + rise * 0.2, cz + rightZ * 0.26).lookingAt([lookX + rightX * 0.3, lookY - 0.18, lookZ + rightZ * 0.3])}
        intensity={7500000}
        color="#f6e8c9"
        range={26}
        outer_angle={0.38}
        inner_angle={0.12}
        radius={0.04}
      />
    </>
  );
}
