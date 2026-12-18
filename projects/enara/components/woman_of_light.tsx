import { Cone, Sphere } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Transform } from "raea/transform";

/** A quiet, luminous figure: a clear human silhouette without facial detail. */
export function WomanOfLight({ x, z, frame }: { x: number; z: number; frame: number }) {
  const breath = 0.96 + 0.04 * Math.sin(frame / 40);
  const robe = <StandardMaterial base_color="#dbe6ef" emissive="#9eacc1" perceptual_roughness={1} reflectance={0} />;
  const glow = <StandardMaterial base_color="#f5f3e8" emissive="#f5f0d6" perceptual_roughness={1} reflectance={0} />;
  return (
    <>
      <Mesh3d transform={Transform.fromXyz(x, 0.93, z).withScale([breath, 1, breath])} name="woman-light-robe" allowOverlap>
        <Cone radius={0.49} height={1.9} />
        {robe}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.87, z - 0.01).withScale([0.72, 1.08, 0.72])} name="woman-light-head" allowOverlap>
        <Sphere radius={0.18} />
        {glow}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x - 0.27, 1.36, z).withScale([0.58, 1.15, 0.72])} name="woman-light-sleeve-left" allowOverlap>
        <Sphere radius={0.2} />
        {robe}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.27, 1.36, z).withScale([0.58, 1.15, 0.72])} name="woman-light-sleeve-right" allowOverlap>
        <Sphere radius={0.2} />
        {robe}
      </Mesh3d>
    </>
  );
}
