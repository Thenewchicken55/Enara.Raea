import { Cuboid, Cylinder, Torus } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";

const wood = <StandardMaterial base_color="#514438" perceptual_roughness={1} reflectance={0} />;
const rope = <StandardMaterial base_color="#b0a18c" perceptual_roughness={1} reflectance={0} />;
const floor = <StandardMaterial base_color="#43392d" perceptual_roughness={1} reflectance={0} />;

/** A brief, non-graphic attic vision built from simple architectural shapes. */
export function AtticVision() {
  return (
    <>
      <Mesh3d transform={Transform.fromXyz(0, -0.14, 0).withScale([1, 1, 1])} name="attic-floor" allowOverlap>
        <Cuboid half_size={[3.5, 0.14, 3.5]} />
        {floor}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 1.55, -3.35)} name="attic-back-wall" allowOverlap>
        <Cuboid half_size={[3.5, 1.7, 0.15]} />
        {wood}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-3.35, 1.55, 0)} name="attic-left-wall" allowOverlap>
        <Cuboid half_size={[0.15, 1.7, 3.5]} />
        {wood}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(3.35, 1.55, 0)} name="attic-right-wall" allowOverlap>
        <Cuboid half_size={[0.15, 1.7, 3.5]} />
        {wood}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 3.0, -0.35)} name="attic-beam" allowOverlap>
        <Cuboid half_size={[3.1, 0.16, 0.22]} />
        {wood}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 2.41, -0.35)} name="attic-rope" allowOverlap>
        <Cylinder radius={0.026} half_height={0.43} />
        {rope}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 1.9, -0.35)} name="attic-noose" allowOverlap>
        <Torus major_radius={0.16} minor_radius={0.028} />
        {rope}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0.72, 0.34, 0.42).withRotation(Quat.fromEuler("XYZ", 0.23, 0.1, 1.18))} name="attic-tipped-stool" allowOverlap>
        <Cuboid half_size={[0.48, 0.34, 0.42]} />
        {wood}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-3.16, 1.95, -0.65)} name="attic-window-light" allowOverlap>
        <Cuboid half_size={[0.02, 0.65, 0.16]} />
        <StandardMaterial base_color="#7f91ad" emissive="#354665" perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
    </>
  );
}
