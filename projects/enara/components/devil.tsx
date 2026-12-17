// The old man in the road: a hooded man 1.75 m tall under jars, feathers trembling from every one.
// Built so the human outline reads first — head with a gap above the shoulders, one robe falling to the ground,
// two cloth arms — and the vessels hang off that outline as small bulges rather than replacing it.
import { Cone, Cylinder, Sphere, type Instance } from "raea/3d";
import { DirectionalLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Quat, Transform } from "raea/transform";
import { staticFile } from "raea";

const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);

/** Jars at chest, back and hips, each with a fan of feathers. Seeded: the same man every frame. */
function load(): { jars: Instance[]; feathers: Instance[] } {
  const jars: Instance[] = [];
  const feathers: Instance[] = [];
  let seed = 7717;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  // chest, back and hips: angles chosen so he is hung on, not buried
  const spots: [number, number][] = [
    [0.35, 1.12], [2.2, 1.18], [4.1, 0.94],
  ];
  for (const [a, y] of spots) {
    const r = 0.31 + rnd() * 0.04;
    const s = 0.075 + rnd() * 0.025;
    jars.push({
      position: [Math.cos(a) * r, y, Math.sin(a) * r],
      rotation: [0.15 + rnd() * 0.25, a, (rnd() - 0.5) * 0.3],
      scale: [s, s * 1.25, s],
    });
    for (let f = 0; f < 5; f++) {
      feathers.push({
        position: [Math.cos(a) * (r + 0.03), y + s * 1.3, Math.sin(a) * (r + 0.03)],
        rotation: [0.7 + rnd() * 0.8, a + (rnd() - 0.5) * 1.1, (rnd() - 0.5) * 1.2],
        scale: [0.012 + rnd() * 0.008, 0.13 + rnd() * 0.09, 0.012 + rnd() * 0.008],
      });
    }
  }
  return { jars, feathers };
}

const LOAD = load();
const stone = (
  <StandardMaterial
    base_color="#736c5e"
    base_color_texture={tex("stone", "diff")}
    normal_map_texture={tex("stone", "nor")}
    metallic_roughness_texture={tex("stone", "rough")}
    uv_transform={Affine2.fromScale([1, 1])}
    perceptual_roughness={1}
    reflectance={0}
  />
);

/** At (x, z), facing +z toward the player. 1.75 m from the ground to the top of the hood. */
export function Devil({ x, z }: { x: number; z: number }) {
  return (
    <>
      <DirectionalLight transform={Transform.fromXyz(x - 1.6, 3.2, z - 2.4).lookingAt([x, 1.25, z])} illuminance={1500} color="#8ea4d4" />
      {/* one robe falling to the ground, and its hem */}
      <Mesh3d transform={Transform.fromXyz(x, 0.8, z)} name="devil-robe">
        <Cylinder radius={0.24} half_height={0.42} />
        <StandardMaterial base_color="#171512" perceptual_roughness={0.95} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 0.3, z)} name="devil-hem">
        <Cone radius={0.32} height={0.6} />
        <StandardMaterial base_color="#141210" perceptual_roughness={0.95} reflectance={0} />
      </Mesh3d>
      {/* shoulders, neck, head: the gap between head and shoulder line is what makes him a man */}
      <Mesh3d transform={Transform.fromXyz(x, 1.33, z).withScale([1.6, 0.62, 1.05])} name="devil-shoulders">
        <Sphere radius={0.2} />
        <StandardMaterial base_color="#171512" perceptual_roughness={0.95} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.45, z)} name="devil-neck">
        <Cylinder radius={0.055} half_height={0.06} />
        <StandardMaterial base_color="#4a4136" perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.56, z + 0.01)} name="devil-head">
        <Sphere radius={0.105} />
        <StandardMaterial
          base_color="#8a8073"
          base_color_texture={tex("bark", "diff")}
          normal_map_texture={tex("bark", "nor")}
          metallic_roughness_texture={tex("bark", "rough")}
          uv_transform={Affine2.fromScale([1, 1])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.66, z - 0.02).withRotation(Quat.fromEuler("XYZ", 0.18, 0, 0))} name="devil-hood">
        <Cone radius={0.12} height={0.24} />
        <StandardMaterial base_color="#141210" perceptual_roughness={0.95} reflectance={0} />
      </Mesh3d>
      {/* arms, hanging at his sides rather than folded into the load */}
      <Mesh3d transform={Transform.fromXyz(x - 0.25, 1.1, z).withRotation(Quat.fromEuler("XYZ", 0, 0, 0.2))} name="devil-arm-a">
        <Cylinder radius={0.042} half_height={0.26} />
        <StandardMaterial base_color="#171512" perceptual_roughness={0.95} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.25, 1.1, z).withRotation(Quat.fromEuler("XYZ", 0, 0, -0.2))} name="devil-arm-b">
        <Cylinder radius={0.042} half_height={0.26} />
        <StandardMaterial base_color="#171512" perceptual_roughness={0.95} reflectance={0} />
      </Mesh3d>
      {LOAD.jars.map((j, i) => (
        <Mesh3d
          key={`jar-${i}`}
          transform={Transform.fromXyz(x + j.position[0], j.position[1], z + j.position[2]).withRotation(Quat.fromEuler("XYZ", j.rotation![0], j.rotation![1], j.rotation![2])).withScale(j.scale!)}
          name={`jar-${i}`}
        >
          <Cylinder radius={1} half_height={1} />
          {stone}
        </Mesh3d>
      ))}
      {LOAD.feathers.map((f, i) => (
        <Mesh3d
          key={`feather-${i}`}
          transform={Transform.fromXyz(x + f.position[0], f.position[1], z + f.position[2]).withRotation(Quat.fromEuler("XYZ", f.rotation![0], f.rotation![1], f.rotation![2])).withScale(f.scale!)}
          name={`feather-${i}`}
        >
          <Cone radius={1} height={1} />
          <StandardMaterial base_color="#f6f0e2" emissive="#8a8471" perceptual_roughness={0.85} reflectance={0.1} />
        </Mesh3d>
      ))}
    </>
  );
}
