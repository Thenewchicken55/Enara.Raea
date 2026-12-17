// The old man in the road: a hooded man 1.75 m tall, jars hung on him with a fan of feathers out of each mouth.
// The reader must be able to count the vessels by counting the feather clusters, so every cluster breaks the
// outline on the sides and back; two jars bump past the robe deliberately.
import { Cone, Cylinder, Sphere, type Instance } from "raea/3d";
import { DirectionalLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Quat, Transform } from "raea/transform";
import { staticFile } from "raea";

const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);

/** Three vessels: hip (bumping past the robe), shoulder blade (bumping past the shoulder), and one at the chest. */
function load(): { jars: Instance[]; feathers: Instance[] } {
  const jars: Instance[] = [];
  const feathers: Instance[] = [];
  let seed = 9917;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  // angle around him, height, distance from centre (past the 0.24 m robe where it must read)
  const spots: [number, number, number][] = [
    [0.5, 0.88, 0.27], // hip, front-left: its body breaks the silhouette sideways
    [2.5, 1.38, 0.26], // shoulder blade, behind-right: breaks the shoulder line
    [4.05, 1.18, 0.15], // ribs, tucked left of centre: not a yoke across the chest
  ];
  for (const [a, y, r] of spots) {
    const s = 0.085 + rnd() * 0.02;
    jars.push({
      position: [Math.cos(a) * r, y, Math.sin(a) * r],
      rotation: [0.1 + rnd() * 0.2, a, (rnd() - 0.5) * 0.25],
      scale: [s, s * 1.3, s],
    });
    // a fan of five out of the mouth, splayed away from the body so the tips clear the outline
    for (let f = 0; f < 5; f++) {
      const spread = (f - 2) * 0.34;
      const tilt = 0.5 + Math.abs(f - 2) * 0.14;
      const base: [number, number, number] = [Math.cos(a) * (r + 0.02), y + s * 1.35, Math.sin(a) * (r + 0.02)];
      // the shaft leans out of the mouth, the tip breaks further down: a feather hangs, it does not spike
      feathers.push({
        position: base,
        rotation: [tilt, a + spread, spread * 0.6],
        scale: [0.011 + rnd() * 0.004, 0.17 + rnd() * 0.03, 0.011 + rnd() * 0.004],
      });
      feathers.push({
        position: [base[0] + Math.cos(a + spread) * 0.05, base[1] - 0.1, base[2] + Math.sin(a + spread) * 0.05],
        rotation: [tilt + 0.55, a + spread, spread * 0.6],
        scale: [0.008 + rnd() * 0.003, 0.12 + rnd() * 0.03, 0.008 + rnd() * 0.003],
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
const cloth = <StandardMaterial base_color="#171512" perceptual_roughness={0.95} reflectance={0} />;

/** At (x, z), facing +z toward the player. 1.75 m from the ground to the top of the hood. */
export function Devil({ x, z }: { x: number; z: number }) {
  return (
    <>
      {/* the moon, harder and further behind: the only thing separating him from the trunks at 10 m */}
      <DirectionalLight transform={Transform.fromXyz(x - 1.9, 3.4, z - 2.4).lookingAt([x, 1.35, z])} illuminance={4200} color="#8ea4d4" />
      <Mesh3d transform={Transform.fromXyz(x, 0.8, z)} name="devil-robe">
        <Cylinder radius={0.24} half_height={0.42} />
        {cloth}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 0.3, z)} name="devil-hem">
        <Cone radius={0.32} height={0.6} />
        <StandardMaterial base_color="#141210" perceptual_roughness={0.95} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.33, z).withScale([1.6, 0.62, 1.05])} name="devil-shoulders">
        <Sphere radius={0.2} />
        {cloth}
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
      <Mesh3d transform={Transform.fromXyz(x - 0.29, 1.1, z).withRotation(Quat.fromEuler("XYZ", 0, 0, 0.28))} name="devil-arm-a">
        <Cylinder radius={0.042} half_height={0.26} />
        {cloth}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.29, 1.1, z).withRotation(Quat.fromEuler("XYZ", 0, 0, -0.28))} name="devil-arm-b">
        <Cylinder radius={0.042} half_height={0.26} />
        {cloth}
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
          <StandardMaterial base_color="#f6f0e2" emissive="#a29a84" perceptual_roughness={0.85} reflectance={0.1} />
        </Mesh3d>
      ))}
    </>
  );
}
