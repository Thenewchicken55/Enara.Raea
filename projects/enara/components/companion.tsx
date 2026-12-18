// The old man who asks for company on the road: a traveller in a wet coat, built the way a body is — boots, a hem,
// a coat with folds and a collar turned up, a satchel on a strap, a shoulder, a face with a brow, a nose and a beard
// of strands, hands at the end of sleeves, and a cane with an iron ferrule. He leans on the cane, and the wind moves
// the hem.
import { Cone, Cuboid, Cylinder, Sphere, Torus } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";
import { CARVED_DARK, LINEN, TIMBER, WOOL } from "./surfaces";

const SKIN = <StandardMaterial base_color="#6a5a4c" perceptual_roughness={1} reflectance={0} />;
const HAIR = <StandardMaterial base_color="#8e877d" perceptual_roughness={1} reflectance={0} />;

export function Companion({ x, z, frame }: { x: number; z: number; frame: number }) {
  const sway = 0.016 * Math.sin(frame / 49);
  const wind = Math.sin(frame / 37) * 0.05;
  return (
    <>
      {/* boots and the coat's hem */}
      {[-0.11, 0.11].map((dx) => (
        <Mesh3d key={`companion-boot-${dx}`} transform={Transform.fromXyz(x + dx, 0.06, z + 0.03)} name={`companion-boot-${dx}`} allowOverlap>
          <Cuboid half_size={[0.055, 0.06, 0.11]} />
          {CARVED_DARK}
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(x, 0.08, z).withScale([1, 1, 1])} name="companion-hem" allowOverlap>
        <Cylinder radius={0.36} half_height={0.05} />
        {WOOL}
      </Mesh3d>

      {/* the coat: a body and eleven folds, each hanging a little differently */}
      <Mesh3d transform={Transform.fromXyz(x, 0.5, z)} name="companion-coat-skirt" allowOverlap>
        <Cylinder radius={0.3} half_height={0.42} />
        {WOOL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.02, z)} name="companion-coat-body" allowOverlap>
        <Cylinder radius={0.25} half_height={0.24} />
        {WOOL}
      </Mesh3d>
      {Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * Math.PI * 2 + 0.2;
        const r = 0.31 - (i % 2) * 0.012;
        const h = 0.3 + 0.12 * Math.sin(i * 1.9) + (i % 3) * 0.03;
        return (
          <Mesh3d
            key={`companion-fold-${i}`}
            transform={Transform.fromXyz(x + Math.sin(a) * r, 0.5 + 0.05 * Math.cos(i * 2.3), z + Math.cos(a) * r)
              .withRotation(Quat.fromEuler("XYZ", wind * Math.sin(i), a, 0))}
            name={`companion-fold-${i}`}
            allowOverlap
          >
            <Cuboid half_size={[0.035, h, 0.028]} />
            {WOOL}
          </Mesh3d>
        );
      })}

      {/* shoulders, the collar turned up, the strap and the satchel */}
      <Mesh3d transform={Transform.fromXyz(x, 1.32, z - 0.01).withScale([1.15, 0.72, 0.9])} name="companion-shoulders" allowOverlap>
        <Sphere radius={0.2} />
        {WOOL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.42, z + 0.01).withScale([0.9, 0.45, 0.8])} name="companion-collar" allowOverlap>
        <Cylinder radius={0.19} half_height={0.09} />
        {LINEN}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x - 0.02, 1.06, z + 0.03).withRotation(Quat.fromEuler("XYZ", 0, 0, 0.5))} name="companion-strap" allowOverlap>
        <Cuboid half_size={[0.022, 0.26, 0.012]} />
        {CARVED_DARK}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.24, 0.82, z + 0.1)} name="companion-satchel" allowOverlap>
        <Cuboid half_size={[0.11, 0.12, 0.05]} />
        {TIMBER}
      </Mesh3d>

      {/* the head: brow, nose, cheeks, the beard as strands, and the hat pushed back */}
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.58, z + 0.05).withScale([0.78, 1.0, 0.74])} name="companion-head" allowOverlap>
        <Sphere radius={0.16} />
        {SKIN}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.63, z + 0.15).withScale([0.62, 0.1, 0.16])} name="companion-brow" allowOverlap>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {SKIN}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.58, z + 0.19).withRotation(Quat.fromEuler("XYZ", -1.3, 0, 0))} name="companion-nose" allowOverlap>
        <Cone radius={0.026} height={0.09} />
        {SKIN}
      </Mesh3d>
      {[-0.05, 0.05].map((dx) => (
        <Mesh3d key={`companion-cheek-${dx}`} transform={Transform.fromXyz(x + sway + dx, 1.55, z + 0.17).withScale([0.035, 0.03, 0.025])} name={`companion-cheek-${dx}`} allowOverlap>
          <Sphere radius={1} />
          {SKIN}
        </Mesh3d>
      ))}
      {[-0.03, 0, 0.03].map((dx, i) => (
        <Mesh3d
          key={`companion-beard-strand-${i}`}
          transform={Transform.fromXyz(x + sway + dx, 1.4 + i * 0.01, z + 0.14).withRotation(Quat.fromEuler("XYZ", 0.14, 0, dx * 3))}
          name={`companion-beard-strand-${i}`}
          allowOverlap
        >
          <Cuboid half_size={[0.03, 0.11 - i * 0.01, 0.02]} />
          {HAIR}
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.66, z + 0.02).withScale([0.86, 0.5, 0.82])} name="companion-hair" allowOverlap>
        <Sphere radius={0.16} />
        {HAIR}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.72, z - 0.01).withScale([1.05, 0.22, 1.0])} name="companion-hat" allowOverlap>
        <Cylinder radius={0.2} half_height={0.03} />
        {WOOL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.79, z - 0.01)} name="companion-hat-crown" allowOverlap>
        <Cylinder radius={0.13} half_height={0.06} />
        {WOOL}
      </Mesh3d>
      {[-0.058, 0.058].map((dx) => (
        <Mesh3d key={`companion-eye-${dx}`} transform={Transform.fromXyz(x + sway + dx, 1.6, z + 0.185).withScale([0.012, 0.012, 0.008])} name={`companion-eye-${dx}`} allowOverlap>
          <Sphere radius={1} />
          <StandardMaterial base_color="#171514" perceptual_roughness={0.6} reflectance={0.05} />
        </Mesh3d>
      ))}

      {/* arms: a sleeve, a cuff and a hand on the cane */}
      <Mesh3d transform={Transform.fromXyz(x - 0.24, 1.1, z + 0.02).withRotation(Quat.fromEuler("XYZ", 0.12, 0, 0.14))} name="companion-arm" allowOverlap>
        <Cylinder radius={0.062} half_height={0.24} />
        {WOOL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x - 0.29, 0.85, z + 0.06)} name="companion-cuff" allowOverlap>
        <Cylinder radius={0.058} half_height={0.03} />
        {LINEN}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x - 0.3, 0.79, z + 0.09).withScale([0.05, 0.06, 0.045])} name="companion-hand" allowOverlap>
        <Sphere radius={1} />
        {SKIN}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.26, 1.08, z + 0.04).withRotation(Quat.fromEuler("XYZ", -0.2, 0, -0.12))} name="companion-arm-right" allowOverlap>
        <Cylinder radius={0.058} half_height={0.22} />
        {WOOL}
      </Mesh3d>

      {/* the cane: a shaft, a crook and an iron ferrule */}
      <Mesh3d transform={Transform.fromXyz(x - 0.32, 0.62, z + 0.1).withRotation(Quat.fromEuler("XYZ", 0.05, 0, -0.06))} name="companion-cane" allowOverlap>
        <Cylinder radius={0.018} half_height={0.6} />
        {TIMBER}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x - 0.33, 0.03, z + 0.1)} name="companion-cane-ferrule" allowOverlap>
        <Cylinder radius={0.02} half_height={0.03} />
        {CARVED_DARK}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x - 0.32, 1.22, z + 0.12).withRotation(Quat.fromEuler("XYZ", Math.PI / 2, 0, 0))} name="companion-cane-crook" allowOverlap>
        <Torus major_radius={0.05} minor_radius={0.017} />
        {TIMBER}
      </Mesh3d>
    </>
  );
}
