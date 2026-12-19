// The forest itself: ground, the trail, the pines, the wreck, the moon and the flashlight. Everything here is a
// function of the player's pose and of the act the slice is in; nothing holds state.
import { Bloom, Cone, Cylinder, Fog, Instances, Sphere, grow, type Instance, type Solid } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Line3d, Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Affine2 } from "raea/math";
import { staticFile } from "raea";
import { Grade } from "raea/post_process";
import { FILL, KEY, eased, litGrade } from "./night-light";
import { TRAIL_END, TRAIL_START, pathX, seed } from "./trail";

const SKY = "#05080d";

/** A scanned surface out of `assets/tex/<set>/`: albedo, normal and a separate greyscale roughness map.
 * The map carries the detail; the near-white `base_color` multiplier keeps the value the locked look wants. */
const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);
const HAZE = "#010306";

/** Pines as stacked cones over a trunk. Placements are seeded once: the same forest every frame, render and play.
 * The grown, branchy trees are kept for the two hero trees by the trail: at this size they cost more than every cone
 * in the forest together. */
export type Tier = "low" | "medium" | "high";

export const TIERS: Record<Tier, { trees: number; near: number; bloom: number; fogFar: number; motes: number }> = {
  low: { trees: 56, near: 8, bloom: 0.24, fogFar: 20, motes: 20 },
  medium: { trees: 96, near: 16, bloom: 0.42, fogFar: 26, motes: 44 },
  high: { trees: 132, near: 24, bloom: 0.5, fogFar: 32, motes: 72 },
};

function forest(count: number, nearCount: number) {
  const trunks: Instance[] = [];
  const crowns: Instance[] = [];
  const add = (i: number, x: number, z: number, h: number, thick: number, lean: number) => {
    trunks.push({ position: [x, h * 0.32, z], rotation: [lean * 0.4, seed(i) * 6.28, lean], scale: [thick, h * 0.32, thick] });
    // branch tiers: flattened cones drooping out of the trunk at their own angles, so the crown reads ragged
    // rather than as a smooth stack of cones
    for (let t = 0; t < 5; t++) {
      const f = 0.34 + t * 0.13;
      const r = h * (0.175 - t * 0.03) * (0.88 + seed(i * 29 + t) * 0.34);
      const a = t * 1.9 + seed(i * 37 + t) * 3;
      crowns.push({
        position: [x + lean * h * f * 0.5, h * f, z],
        rotation: [(seed(i * 31 + t * 7) - 0.5) * 0.16, a, (seed(i * 41 + t) - 0.5) * 0.16],
        scale: [r, h * (0.2 + seed(i * 43 + t) * 0.09), r],
      });
    }
  };
  for (let i = 0; i < count; i++) {
    const z = TRAIL_START + 6 - seed(i * 3 + 1) * 136;
    const side = i % 2 === 0 ? 1 : -1;
    const away = 3.5 + seed(i * 7 + 2) ** 1.4 * 23;
    add(i, pathX(z) + side * away, z, 6.5 + seed(i * 5 + 3) * 10, 0.75 + seed(i * 13 + 7) * 0.65, (seed(i * 11 + 5) - 0.5) * 0.3);
  }
  // the near band: tall trunks close to the trail whose crowns cross the top of the frame, so the sky is seen
  // in gaps and never as a clean gradient
  for (let i = 200; i < 200 + nearCount; i++) {
    const z = TRAIL_START + 2 - seed(i * 3 + 1) * 118;
    const side = i % 2 === 0 ? 1 : -1;
    const h = 12 + seed(i * 5 + 3) * 7;
    add(i, pathX(z) + side * (2.6 + seed(i * 7 + 2) * 2.2), z, h, 0.8 + seed(i * 13 + 7) * 0.5, side * (0.12 + seed(i * 11 + 5) * 0.1));
  }
  return { trunks, crowns };
}

/** Saplings and scrub at the edge of the trail: the path reads narrow without a fence. */
function scrub(): Instance[] {
  const out: Instance[] = [];
  for (let i = 0; i < 48; i++) {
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
  for (let z = TRAIL_START; z > TRAIL_END - 4; z -= 1.6) points.push([pathX(z), 0.004, z]);
  return points;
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

const FORESTS: Record<Tier, { trunks: Instance[]; crowns: Instance[] }> = {
  low: forest(TIERS.low.trees, TIERS.low.near),
  medium: forest(TIERS.medium.trees, TIERS.medium.near),
  high: forest(TIERS.high.trees, TIERS.high.near),
};
/** Stones and roots along the trail's edge: what the flashlight catches and what the ground is made of. */
function roots(): Instance[] {
  const out: Instance[] = [];
  for (let i = 0; i < 120; i++) {
    const z = TRAIL_START + 2 - seed(i * 53 + 7) * 118;
    const side = i % 2 === 0 ? -1 : 1;
    const sy = 0.16 + seed(i * 71 + 1) * 0.24;
    out.push({ position: [pathX(z) + side * (1.85 + seed(i * 59 + 3) * 1.3), sy * 0.34, z], rotation: [0, seed(i * 61) * 6.28, 0], scale: [0.25 + seed(i * 67 + 5) * 0.55, sy, 0.3 + seed(i * 73 + 9) * 0.7] });
  }
  return out;
}

const ROOTS = roots();
const SCRUB = scrub();
/** Boulders the beam has to climb over, and the banks that stop the ground reading as a table top. */
const BANKS = [1, 2, 3, 4].flatMap((k) => {
  const z = TRAIL_START - 10 - k * 24;
  return [-1, 1].map((side) => ({
    x: pathX(z) + side * 26,
    z,
    shape: grow.terrain({ size: 22, height: 1.3 + seed(k * 7 + side) * 0.9, freq: 0.05, seed: k * 13 + side * 5 }),
  }));
});
const BOULDERS = [
  { x: pathX(-12) - 2.6, z: -12.4, s: 0.85, seed: 31 },
  { x: pathX(-24) + 2.9, z: -24.2, s: 1.15, seed: 47 },
  { x: pathX(-52) - 3.1, z: -52.6, s: 1.4, seed: 59 },
  { x: pathX(-70) + 2.4, z: -70.3, s: 0.7, seed: 73 },
].map((r) => ({ x: r.x, z: r.z, shape: grow.boulder({ size: r.s, squash: 0.72, rough: 0.5, seed: r.seed }) as Solid }));
const TRAIL = trail();
const HERO = [
  { x: pathX(-6) - 3.6, z: -6, s: 1.0 },
  { x: pathX(-34) + 3.9, z: -34, s: 0.95 },
];

/** Motes drifting in the beam: the one weather the forest has. Rebuilt from the frame, so they never stand still. */
function motes(frame: number, x: number, z: number, count: number): Instance[] {
  const out: Instance[] = [];
  for (let i = 0; i < count; i++) {
    const a = seed(i * 3 + 1) * 6.28 + frame * 0.0006 * (0.4 + seed(i * 7 + 2));
    const d = 0.35 + seed(i * 11 + 5) * 3.2;
    const zz = z - 0.3 - seed(i * 13 + 7) * 4.2;
    out.push({
      position: [x + Math.cos(a) * d * 0.7, 0.18 + seed(i * 17 + 3) * 1.2 + Math.sin(frame * 0.01 + i) * 0.05, zz],
      scale: 0.003 + seed(i * 19 + 4) * 0.004,
    });
  }
  return out;
}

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
  quality: Tier;
  /** the junction: three lights at the end of the trail, and the one already taken */
  fork?: { phase: number; chosen: string | null; lights: { id: string; x: number; color: string }[]; z: number };
}

export function Forest({ pose }: { pose: Pose }) {
  const { x, z, yaw, pitch, sway, rise, nod, frame, healed, healT, quality, fork } = pose;
  const tier = TIERS[quality] ?? TIERS.medium;
  const FOREST = FORESTS[quality] ?? FORESTS.medium;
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
  // the wreck's one working headlight, not quite dying: a slow dimming, never the strobe it was (light pass)
  const head = 0.66 + 0.07 * Math.sin(frame / 71) + 0.03 * Math.sin(frame / 173 + 1.2);
  const wreckX = pathX(7.4) + 2.1;
  const farLight = Math.min(1, Math.max(0, (frame - healT - 90) / 150));
  return (
    <>
      <Camera3d transform={Transform.fromXyz(cx, eye, cz).lookingAt([lookX, lookY, lookZ])} projection={{ Perspective: { fov: 1.08 } }} />
      <AmbientLight brightness={260 * FILL * 1.12} color="#7d8ba6" />
      <DirectionalLight transform={Transform.fromXyz(-14, 27, -26).lookingAt([3, 0, 8])} illuminance={8200 * KEY} color="#8ea4d4" />
      <DirectionalLight transform={Transform.fromXyz(9, 14, 3).lookingAt([-6, 2, -40])} illuminance={700 * FILL} color="#44608f" />
      <Fog color={HAZE} near={5} far={tier.fogFar} />
      <Bloom intensity={tier.bloom} threshold={0.78} />
      <Grade {...litGrade({ temperature: 0.02, saturation: 1.0, shadows: { saturation: 0.94, contrast: 1 }, vignette: 0.22, aberration: 0.0018, exposure: 2.25 })} />

      <Mesh3d transform={Transform.fromXyz(0, -0.16, -44)} name="ground">
        <Cuboid half_size={[48, 0.16, 88]} />
        <StandardMaterial
          base_color="#464238"
          base_color_texture={tex("floor", "diff")}
          normal_map_texture={tex("floor", "nor")}
          metallic_roughness_texture={tex("floor", "rough")}
          uv_transform={Affine2.fromScale([38, 70])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Mesh3d>

      <Line3d name="trail" points={TRAIL} width={3.5} normal={[0, 1, 0]}>
        <StandardMaterial
          base_color="#554a3a"
          base_color_texture={tex("floor", "diff")}
          normal_map_texture={tex("floor", "nor")}
          metallic_roughness_texture={tex("floor", "rough")}
          uv_transform={Affine2.fromScale([3, 40])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Line3d>

      {BANKS.map((b, i) => (
        <Mesh3d key={`bank-${i}`} transform={Transform.fromXyz(b.x, 0, b.z)} name={`bank-${i}`} shape={b.shape}>
          <StandardMaterial
            base_color="#1d1c18"
            base_color_texture={tex("stone", "diff")}
            normal_map_texture={tex("stone", "nor")}
            metallic_roughness_texture={tex("stone", "rough")}
            uv_transform={Affine2.fromScale([8, 8])}
            perceptual_roughness={1}
            reflectance={0}
          />
        </Mesh3d>
      ))}

      <Instances at={FOREST.trunks}>
        <Cylinder radius={0.19} half_height={1} />
        <StandardMaterial
          base_color="#7d7368"
          base_color_texture={tex("bark", "diff")}
          normal_map_texture={tex("bark", "nor")}
          metallic_roughness_texture={tex("bark", "rough")}
          uv_transform={Affine2.fromScale([2, 3])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Instances>
      <Instances at={FOREST.crowns} shadow={false}>
        <Cone radius={1} height={1} />
        <StandardMaterial base_color="#16211a" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={SCRUB} shadow={false}>
        <Sphere radius={0.5} />
        <StandardMaterial base_color="#0c130d" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={ROOTS}>
        <Sphere radius={0.5} />
        <StandardMaterial
          base_color="#7a7466"
          base_color_texture={tex("rock", "diff")}
          normal_map_texture={tex("rock", "nor")}
          metallic_roughness_texture={tex("rock", "rough")}
          uv_transform={Affine2.fromScale([2, 2])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Instances>
      {BOULDERS.map((b, i) => (
        <Mesh3d key={`boulder-${i}`} transform={Transform.fromXyz(b.x, -0.12, b.z)} name={`boulder-${i}`} shape={b.shape}>
          <StandardMaterial
            base_color="#6a6458"
            base_color_texture={tex("stone", "diff")}
            normal_map_texture={tex("stone", "nor")}
            metallic_roughness_texture={tex("stone", "rough")}
            uv_transform={Affine2.fromScale([2, 2])}
            perceptual_roughness={1}
            reflectance={0}
          />
        </Mesh3d>
      ))}
      {/* dust standing in the beam */}
      <Instances at={motes(frame, cx, cz, tier.motes)} shadow={false}>
        <Sphere radius={0.5} />
        <StandardMaterial base_color="#9a8f7c" unlit />
      </Instances>

      {HERO.map((t, i) => (
        <Mesh3d key={`hero-wood-${i}`} transform={Transform.fromXyz(t.x, 0, t.z).withScale(t.s)} name={`hero-wood-${i}`} shape={heroTrees().wood}>
          <StandardMaterial
            base_color="#867c70"
            base_color_texture={tex("bark", "diff")}
            normal_map_texture={tex("bark", "nor")}
            metallic_roughness_texture={tex("bark", "rough")}
            uv_transform={Affine2.fromScale([2, 3])}
            perceptual_roughness={1}
            reflectance={0}
          />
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


      {/* the junction: three lights past the trees, each the first thing its path shows */}
      {fork && fork.phase === 4 && (
        <>
          {fork.lights.map((l) => (
            <PointLight
              key={`fork-${l.id}`}
              transform={Transform.fromXyz(l.x, 1.15, fork.z + 0.8)}
              intensity={120000 * FILL * eased(`fork-${l.id}`, fork.chosen === null || fork.chosen === l.id ? 1 : 0.1, frame, 100)}
              color={l.color}
              range={16}
            />
          ))}
          <Mesh3d transform={Transform.fromXyz(fork.lights[0].x, 1.05, fork.z + 0.8)} name="fork-idol">
            <Cuboid half_size={[0.16, 0.42, 0.12]} />
            <StandardMaterial base_color="#f2d089" emissive="#ffc46b" perceptual_roughness={0.5} metallic={0.6} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(fork.lights[1].x, 0.62, fork.z + 0.8)} name="fork-babel">
            <Sphere radius={0.3} />
            <StandardMaterial base_color="#ffbb72" emissive="#ff8a3c" unlit />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(fork.lights[2].x, 1.4, fork.z + 0.8)} name="fork-monastery">
            <Sphere radius={0.17} />
            <StandardMaterial base_color="#ffffff" emissive="#dbe8ff" unlit />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(fork.lights[2].x - 0.9, 1.5, fork.z + 1.1)} name="fork-post-a">
            <Cuboid half_size={[0.16, 1.5, 0.16]} />
            <StandardMaterial base_color="#2b2a26" perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(fork.lights[2].x + 0.9, 1.5, fork.z + 1.1)} name="fork-post-b">
            <Cuboid half_size={[0.16, 1.5, 0.16]} />
            <StandardMaterial base_color="#2b2a26" perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(fork.lights[2].x, 3.0, fork.z + 1.1)} name="fork-lintel">
            <Cuboid half_size={[1.06, 0.16, 0.16]} />
            <StandardMaterial base_color="#2b2a26" perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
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
        volumetric
      />
    </>
  );
}
