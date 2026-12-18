import { Cone, Cuboid, Cylinder, Sphere } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";

const gold = <StandardMaterial base_color="#80612b" metallic={0.22} perceptual_roughness={0.7} reflectance={0.06} />;
const wornGold = <StandardMaterial base_color="#b08b40" metallic={0.25} perceptual_roughness={0.62} reflectance={0.08} />;
const edgeGold = <StandardMaterial base_color="#d1ad61" metallic={0.3} perceptual_roughness={0.5} reflectance={0.1} />;
const shadowGold = <StandardMaterial base_color="#3d3020" metallic={0.1} perceptual_roughness={0.85} reflectance={0.02} />;
const ember = <StandardMaterial base_color="#55241b" emissive="#210b07" perceptual_roughness={0.7} reflectance={0} />;

/** A severe roadside idol: worn gold over a monumental carved form, watching the road. */
export function Baal({ x, z, lookYaw }: { x: number; z: number; lookYaw: number }) {
  const headRotation = Quat.fromEuler("XYZ", 0, lookYaw, 0);
  const facePoint = (offsetX: number, y: number, offsetZ: number) => Transform.fromXyz(
    x + offsetX * Math.cos(lookYaw) + offsetZ * Math.sin(lookYaw),
    y,
    z - offsetX * Math.sin(lookYaw) + offsetZ * Math.cos(lookYaw),
  ).withRotation(headRotation);

  return (
    <>
      <Mesh3d transform={Transform.fromXyz(x, 0.15, z).withScale([1.15, 1, 1])} name="baal-plinth-lower" allowOverlap>
        <Cuboid half_size={[0.82, 0.15, 0.72]} />
        {shadowGold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 0.38, z)} name="baal-plinth-upper" allowOverlap>
        <Cylinder radius={0.74} half_height={0.12} />
        {gold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.04, z)} name="baal-body" allowOverlap>
        <Cone radius={0.78} height={1.62} />
        {gold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.42, z - 0.04).withScale([1.85, 0.88, 0.84])} name="baal-carved-chest" allowOverlap>
        <Sphere radius={0.43} />
        {gold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.76, z - 0.03)} name="baal-collar" allowOverlap>
        <Cylinder radius={0.48} half_height={0.075} />
        {edgeGold}
      </Mesh3d>
      {[-1, 1].map((side) => (
        <Mesh3d key={`baal-shoulder-${side}`} transform={Transform.fromXyz(x + side * 0.48, 1.54, z).withScale([1.25, 0.72, 0.9])} name={`baal-shoulder-${side}`} allowOverlap>
          <Sphere radius={0.3} />
          {wornGold}
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(x - 0.67, 1.12, z + 0.04).withRotation(Quat.fromEuler("XYZ", 0.08, 0, -0.24))} name="baal-arm-left" allowOverlap>
        <Cylinder radius={0.14} half_height={0.58} />
        {gold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x + 0.67, 1.12, z + 0.04).withRotation(Quat.fromEuler("XYZ", -0.08, 0, 0.24))} name="baal-arm-right" allowOverlap>
        <Cylinder radius={0.14} half_height={0.58} />
        {gold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 2.33, z + 0.02).withRotation(headRotation).withScale([0.9, 0.98, 0.68])} name="baal-head" allowOverlap>
        <Sphere radius={0.5} />
        {wornGold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 2.49, z - 0.25).withRotation(Quat.fromEuler("XYZ", Math.PI / 2, lookYaw, 0)).withScale([0.78, 0.78, 0.78])} name="baal-sun-disk" allowOverlap>
        <Cylinder radius={0.52} half_height={0.055} />
        {shadowGold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 2.77, z + 0.0).withRotation(headRotation)} name="baal-brow-crest" allowOverlap>
        <Cylinder radius={0.23} half_height={0.2} />
        {edgeGold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 3.02, z).withRotation(headRotation)} name="baal-crown-spire" allowOverlap>
        <Cone radius={0.26} height={0.42} />
        {edgeGold}
      </Mesh3d>
      {[-0.22, 0.22].map((eye) => (
        <Mesh3d key={`baal-eye-${eye}`} transform={facePoint(eye, 2.34, 0.62).withScale([0.045, 0.036, 0.024])} name={`baal-eye-${eye}`} allowOverlap>
          <Sphere radius={1} />
          {ember}
        </Mesh3d>
      ))}
      <Mesh3d transform={facePoint(0, 2.14, 0.63).withScale([0.055, 0.13, 0.06])} name="baal-nose" allowOverlap>
        <Cone radius={1} height={0.8} />
        {gold}
      </Mesh3d>
      <Mesh3d transform={facePoint(0, 2.03, 0.62).withScale([0.1, 0.018, 0.02])} name="baal-mouth" allowOverlap>
        <Cuboid half_size={[1, 1, 1]} />
        {shadowGold}
      </Mesh3d>
    </>
  );
}
