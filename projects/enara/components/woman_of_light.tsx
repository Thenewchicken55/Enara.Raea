// The Woman of Light: a figure made of cloth that is also the light. No face — she is a silhouette you read by the
// folds: a hem, a robe falling in eleven pleats, a belt, a veil over the head and shoulders, folded hands, and the
// faint bloom the cloth itself gives off. The wind moves the hem, and she breathes.
import { Cylinder, Sphere, Torus } from "raea/3d";
import { Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";
import { surf } from "./surfaces";

/** Cloth that gives light: the same weave as every other robe, emissive, so the folds still read. */
const LIT = surf("cloth", { tile: [3, 4], tint: "#eef4fb", emissive: "#9fb4cc", emissiveIntensity: 0.55, reflectance: 0.02 });
const VEIL = surf("cloth", { tile: [2, 3], tint: "#f4f6f2", emissive: "#c8d6e4", emissiveIntensity: 0.75 });

export function WomanOfLight({ x, z, frame }: { x: number; z: number; frame: number }) {
  const breath = 0.985 + 0.015 * Math.sin(frame / 40);
  const wind = Math.sin(frame / 29) * 0.06;
  return (
    <>
      {/* the hem, and the robe: three tiers and eleven pleats, breathing */}
      <Mesh3d transform={Transform.fromXyz(x, 0.03, z).withScale([breath, 1, breath])} name="woman-light-hem" allowOverlap>
        <Cylinder radius={0.42} half_height={0.03} />
        {LIT}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 0.5, z).withScale([breath, 1, breath])} name="woman-light-skirt" allowOverlap>
        <Cylinder radius={0.34} half_height={0.46} />
        {LIT}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.06, z).withScale([breath, 1, breath])} name="woman-light-body" allowOverlap>
        <Cylinder radius={0.24} half_height={0.22} />
        {LIT}
      </Mesh3d>
      {Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * Math.PI * 2;
        const r = 0.34 - (i % 2) * 0.014;
        return (
          <Mesh3d
            key={`woman-light-pleat-${i}`}
            transform={Transform.fromXyz(x + Math.sin(a) * r, 0.48 + 0.03 * Math.cos(i * 1.7), z + Math.cos(a) * r)
              .withRotation(Quat.fromEuler("XYZ", wind * Math.sin(i * 1.3), a, 0))}
            name={`woman-light-pleat-${i}`}
            allowOverlap
          >
            <Cylinder radius={0.022} half_height={0.44} />
            {LIT}
          </Mesh3d>
        );
      })}
      <Mesh3d transform={Transform.fromXyz(x, 1.18, z).withScale([breath, 1, breath])} name="woman-light-belt" allowOverlap>
        <Torus major_radius={0.255} minor_radius={0.028} />
        {VEIL}
      </Mesh3d>

      {/* shoulders, the veil over them, the head, and the hands folded at the waist */}
      <Mesh3d transform={Transform.fromXyz(x, 1.4, z).withScale([1.2 * breath, 0.66, 0.92])} name="woman-light-shoulders" allowOverlap>
        <Sphere radius={0.2} />
        {LIT}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.5, z - 0.02).withScale([1.5, 1.1, 1.1])} name="woman-light-veil" allowOverlap>
        <Sphere radius={0.2} />
        {VEIL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.72, z + 0.03).withScale([0.74, 1.0, 0.72])} name="woman-light-head" allowOverlap>
        <Sphere radius={0.155} />
        {VEIL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.52, z - 0.12).withScale([1.0, 1.05, 0.9])} name="woman-light-veil-back" allowOverlap>
        <Sphere radius={0.19} />
        {VEIL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.0, z + 0.22).withRotation(Quat.fromEuler("XYZ", 0.5, 0, 0))} name="woman-light-hands" allowOverlap>
        <Cylinder radius={0.055} half_height={0.1} />
        {VEIL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.66, z + 0.16).withScale([0.1, 0.02, 0.06])} name="woman-light-brow" allowOverlap>
        <Sphere radius={1} />
        {VEIL}
      </Mesh3d>
    </>
  );
}
