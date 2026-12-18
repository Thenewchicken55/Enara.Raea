// Sizing anything onto him starts from these three numbers:
//   height 2.6 m (head sphere r 0.27 at y 2.35) · body capsule r 0.34, centre y 1.15 · shoulder half-width 0.46
// Anything made to sit outside him must be pushed out past the surface it belongs to, or it will be buried in it.
// TWO ENGINE LESSONS, both paid for: (1) <Instances at> places copies in WORLD space — a body-local list sits at
// the origin, 44 m away, and renders nothing; every group hung on him must be offset by his x and z. (2) Sizing a
// thing you cannot see is tuning blind: render the group visible before its numbers mean anything.
//
// The old man in the road, to §7.2 at the spec's height: head sphere r 0.27 at y 2.35, body capsule r 0.34 with its
// centre at y 1.15, so he is ~2.6 m tall and the eye light at (0, 2.35, 0.35) sits where his eyes are.
// Twelve vessels are placed *on his surfaces* and pushed out until roughly 60 % of each is proud of the cloth —
// Godot's vessel_positions give bearing and height, not world offsets; taken raw they sat inside the robe.
// Height remap from Godot's 1.75 m figure: feet 0.08 -> 0.14, thighs 0.62 -> 0.85, belly 1.02 -> 1.45, chest
// 1.28 -> 1.85, shoulders 1.36 -> 2.05, mouth 1.56 -> 2.28, ears 1.66 -> 2.35, crown 1.86 -> 2.55.
import { Cone, Cylinder, Sphere, Torus, Cuboid, Instances, type Instance } from "raea/3d";
import { DirectionalLight, PointLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Quat, Transform } from "raea/transform";
import { staticFile, useCurrentFrame } from "raea";
import { Srgba, LinearRgba } from "raea/color";

const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);

/** On the surface, not inside it: crown, ears, mouth, chest, belly, shoulders, thighs, feet. */
const VESSELS: [number, number, number][] = [
  [0, 2.68, 0], [-0.36, 2.35, 0], [0.36, 2.35, 0], [0, 2.28, -0.38], [0, 1.85, 0.45],
  [0, 1.45, 0.46], [-0.52, 2.06, 0.02], [0.52, 2.06, 0.02], [-0.33, 0.85, 0.35],
  [0.33, 0.85, 0.35], [-0.21, 0.15, 0.30], [0.21, 0.15, 0.30],
];
/** Five snares proud of both hands, both ankles and the back. */
const SNARES: [number, number, number][] = [
  [-0.44, 1.6, 0.12], [0.44, 1.6, 0.12], [-0.18, 0.16, 0.06], [0.18, 0.16, 0.06], [0, 1.7, -0.36],
];

const cloth = <StandardMaterial base_color="#171512" perceptual_roughness={0.95} reflectance={0} />;

export function Devil({ x, z, frame: given }: { x: number; z: number; frame?: number }) {
  const live = useCurrentFrame();
  const frame = typeof given === "number" ? given : live;
  const t = frame / 60;
  const tremble = Math.sin(t * 2 * Math.PI * 3.1) * 0.02;
  const sway = Math.sin(t * 2 * Math.PI * 0.55) * 0.01;
  // the eye's light, sustained (light pass): a five-second body, not the 2.7 Hz strobe it had
  const flicker = 1 + Math.sin(t * 2 * Math.PI * 0.2) * 0.05;

  const vessels: Instance[] = VESSELS.map(([vx, vy, vz], i) => ({
    position: [x + vx + sway * (i % 2 === 0 ? 1 : -1), vy, z + vz],
    scale: [0.85, 1.25, 0.85],
  }));
  const feathers: Instance[] = VESSELS.map(([vx, vy, vz], i) => ({
    position: [x + vx * 1.06, vy + 0.28 + tremble, z + vz + 0.1],
    rotation: [0.42 + (i % 2 === 0 ? 0.1 : -0.1) + tremble * 8, (i % 2 === 0 ? 1 : -1) * 0.42, 0.18],
  }));
  const cords: Instance[] = VESSELS.map(([vx, vy, vz]) => ({
    position: [x + vx * 0.74, vy, z + vz * 0.72],
    rotation: [0.5, Math.atan2(vx, vz || 0.01), 0],
  }));
  const snares: Instance[] = SNARES.map(([sx, sy, sz]) => ({ position: [x + sx, sy, z + sz], rotation: [Math.PI / 2, 0, 0] }));

  return (
    <>
      <DirectionalLight transform={Transform.fromXyz(x - 1.9, 4.4, z - 2.4).lookingAt([x, 1.6, z])} illuminance={4200} color="#8ea4d4" />
      <Mesh3d transform={Transform.fromXyz(x, 1.15, z)} name="devil-body">
        <Cylinder radius={0.34} half_height={0.9} />
        {cloth}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 0.3, z)} name="devil-hem" allowOverlap>
        <Cone radius={0.46} height={0.62} />
        {cloth}
      </Mesh3d>
      {/* the shoulder mass sits on the capsule's flanks: two lobes whose inner edge is tangent to r 0.34, and the arms
          hang from inside them — the cloth of the cape and the cloth of the arm are the same material, so the seam
          never shows; the neck and the robe hem are the same case, a body inside its own collar and skirt */}
      <Mesh3d transform={Transform.fromXyz(x - 0.55, 2.06, z)} name="devil-shoulder-a" allowOverlap>
        <Sphere radius={0.21} />
        {cloth}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.55, 2.06, z)} name="devil-shoulder-b" allowOverlap>
        <Sphere radius={0.21} />
        {cloth}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 2.185, z)} name="devil-neck" allowOverlap>
        <Cylinder radius={0.09} half_height={0.09} />
        <StandardMaterial base_color="#4a4136" perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 2.35, z + 0.02)} name="devil-head">
        <Sphere radius={0.27} />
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
      {/* its base sits on the crown, not around it: the ring is above the head sphere's top at y 2.62 */}
      <Mesh3d transform={Transform.fromXyz(x, 2.782, z - 0.02).withRotation(Quat.fromEuler("XYZ", 0.2, 0, 0))} name="devil-hood">
        <Cone radius={0.3} height={0.42} />
        {cloth}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x - 0.54, 1.52, z).withRotation(Quat.fromEuler("XYZ", 0, 0, 0.22))} name="devil-arm-a" allowOverlap floating>
        <Cylinder radius={0.07} half_height={0.4} />
        {cloth}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.54, 1.52, z).withRotation(Quat.fromEuler("XYZ", 0, 0, -0.22))} name="devil-arm-b" allowOverlap floating>
        <Cylinder radius={0.07} half_height={0.4} />
        {cloth}
      </Mesh3d>

      <Instances at={vessels}>
        <Sphere radius={0.16} />
        <StandardMaterial base_color="#524737" perceptual_roughness={1} reflectance={0} />
      </Instances>
      <Instances at={cords} shadow={false}>
        <Cuboid half_size={[0.012, 0.16, 0.012]} />
        {cloth}
      </Instances>
      <Instances at={feathers} shadow={false}>
        <Cuboid half_size={[0.06, 0.14, 0.008]} />
        <StandardMaterial base_color="#f6f0e2" emissive="#b9b09a" perceptual_roughness={0.85} reflectance={0.1} />
      </Instances>
      <Instances at={snares} shadow={false}>
        <Torus major_radius={0.09} minor_radius={0.02} />
        <StandardMaterial base_color="#2a251c" perceptual_roughness={0.9} reflectance={0.1} />
      </Instances>

      <Mesh3d transform={Transform.fromXyz(x - 0.09, 2.35, z + 0.28)} name="devil-eye-a">
        <Sphere radius={0.025} />
        <StandardMaterial base_color="#cc1408" emissive={LinearRgba.from(Srgba.hex("#cc1408")).mul(3)} unlit />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.09, 2.35, z + 0.28)} name="devil-eye-b">
        <Sphere radius={0.025} />
        <StandardMaterial base_color="#cc1408" emissive={LinearRgba.from(Srgba.hex("#cc1408")).mul(3)} unlit />
      </Mesh3d>
      {/* the cast, not a lit face: 300 at 8 cm keeps his head darker than his cloth (§7.2 asked for eyes and a cast) */}
      <PointLight transform={Transform.fromXyz(x, 2.35, z + 0.35)} intensity={300 * flicker} color="#cc1408" range={4} />
    </>
  );
}
