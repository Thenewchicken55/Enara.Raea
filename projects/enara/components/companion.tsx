import { Cone, Cylinder, Sphere } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";

const coat = <StandardMaterial base_color="#272629" perceptual_roughness={0.96} reflectance={0} />;
const skin = <StandardMaterial base_color="#5b5149" perceptual_roughness={1} reflectance={0} />;
const hair = <StandardMaterial base_color="#77716a" perceptual_roughness={1} reflectance={0} />;
const beard = <StandardMaterial base_color="#898178" perceptual_roughness={1} reflectance={0} />;
const eyes = <StandardMaterial base_color="#171514" perceptual_roughness={1} reflectance={0} />;
const cane = <StandardMaterial base_color="#403222" perceptual_roughness={0.9} reflectance={0} />;

/** The lonely traveler who asks the player to share the road. */
export function Companion({ x, z, frame }: { x: number; z: number; frame: number }) {
  const sway = 0.018 * Math.sin(frame / 49);
  return (
    <>
      <Mesh3d transform={Transform.fromXyz(x, 0.84, z)} name="companion-coat" allowOverlap>
        <Cone radius={0.37} height={1.52} />
        {coat}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.45, z - 0.02).withScale([1.1, 0.8, 1])} name="companion-shoulders" allowOverlap>
        <Sphere radius={0.21} />
        {coat}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.57, z + 0.06).withScale([0.68, 1.1, 0.62])} name="companion-head" allowOverlap>
        <Sphere radius={0.17} />
        {skin}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.65, z + 0.01).withScale([0.77, 0.66, 0.76])} name="companion-hair" allowOverlap>
        <Sphere radius={0.17} />
        {hair}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + sway, 1.42, z + 0.16).withRotation(Quat.fromEuler("XYZ", Math.PI, 0, 0)).withScale([0.42, 0.72, 0.45])} name="companion-beard" allowOverlap>
        <Cone radius={0.15} height={0.34} />
        {beard}
      </Mesh3d>
      {[-0.055, 0.055].map((eye) => (
        <Mesh3d key={`companion-eye-${eye}`} transform={Transform.fromXyz(x + sway + eye, 1.6, z + 0.2).withScale([0.013, 0.013, 0.008])} name={`companion-eye-${eye}`} allowOverlap>
          <Sphere radius={1} />
          {eyes}
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(x + 0.33, 0.92, z + 0.04).withRotation(Quat.fromEuler("XYZ", 0.06, 0, -0.18))} name="companion-cane" allowOverlap>
        <Cylinder radius={0.025} half_height={0.61} />
        {cane}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x - 0.24, 1.04, z).withRotation(Quat.fromEuler("XYZ", 0, 0, 0.17))} name="companion-arm" allowOverlap>
        <Cylinder radius={0.06} half_height={0.35} />
        {coat}
      </Mesh3d>
    </>
  );
}
