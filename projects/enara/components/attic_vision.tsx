// The attic the vision happens in: a boarded floor, timber walls with studs and braces, rafters overhead, one window
// with four panes and the cold light it lets through, and in the middle of the room a beam, a rope and a noose. It is
// not graphic — the room is empty and the rope is the image.
import { Cuboid, Cylinder, Sphere, Torus, type Instance } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Instances, Mesh3d } from "raea/mesh";
import { PointLight } from "raea/light";
import { Quat, Transform } from "raea/transform";
import { CARVED_DARK, PLASTER, SHADOW, TIMBER, TIMBER_WORN } from "./surfaces";

const ROPE = <StandardMaterial base_color="#a2937c" perceptual_roughness={1} reflectance={0} />;
const WINDOW = <StandardMaterial base_color="#8fa3bd" emissive="#4a6288" emissiveIntensity={0.7} perceptual_roughness={0.8} reflectance={0} />;

const BOARDS: Instance[] = Array.from({ length: 12 }, (_, i) => ({
  position: [0, -0.07, -3.3 + i * 0.6] as [number, number, number],
  scale: [3.4, 0.05, 0.29] as [number, number, number],
}));
const STUDS: Instance[] = Array.from({ length: 11 }, (_, i) => ({
  position: [-3.28, 1.5, -3.2 + i * 0.64] as [number, number, number],
  scale: [0.05, 1.5, 0.05] as [number, number, number],
}));
const RAFTERS: Instance[] = Array.from({ length: 8 }, (_, i) => ({
  position: [0, 3.02, -3.2 + i * 0.92] as [number, number, number],
  scale: [3.3, 0.09, 0.08] as [number, number, number],
}));

export function AtticVision() {
  return (
    <>
      <Instances at={BOARDS} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {TIMBER_WORN}
      </Instances>
      <Mesh3d transform={Transform.fromXyz(0, 1.55, -3.35)} name="attic-back-wall" allowOverlap>
        <Cuboid half_size={[3.5, 1.7, 0.15]} />
        {PLASTER}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-3.35, 1.55, 0)} name="attic-left-wall" allowOverlap>
        <Cuboid half_size={[0.15, 1.7, 3.5]} />
        {PLASTER}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(3.35, 1.55, 0)} name="attic-right-wall" allowOverlap>
        <Cuboid half_size={[0.15, 1.7, 3.5]} />
        {PLASTER}
      </Mesh3d>
      <Instances at={STUDS} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {TIMBER}
      </Instances>
      <Instances at={RAFTERS} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {TIMBER}
      </Instances>
      <Mesh3d transform={Transform.fromXyz(0, 3.28, 0)} name="attic-ceiling" allowOverlap>
        <Cuboid half_size={[3.4, 0.08, 3.4]} />
        {SHADOW}
      </Mesh3d>

      {/* the beam across the room, its braces, and the rope hung from it */}
      <Mesh3d transform={Transform.fromXyz(0, 3.0, -0.35)} name="attic-beam" allowOverlap>
        <Cuboid half_size={[3.1, 0.16, 0.14]} />
        {TIMBER}
      </Mesh3d>
      {[-1, 1].map((side) => (
        <Mesh3d key={`attic-brace-${side}`} transform={Transform.fromXyz(side * 2.3, 2.6, -0.35).withRotation(Quat.fromEuler("XYZ", 0, 0, side * 0.7))} name={`attic-brace-${side}`} allowOverlap>
          <Cuboid half_size={[0.5, 0.05, 0.05]} />
          {TIMBER}
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(0, 2.4, -0.35)} name="attic-rope" allowOverlap>
        <Cylinder radius={0.026} half_height={0.45} />
        {ROPE}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 2.72, -0.35)} name="attic-knot" allowOverlap>
        <Sphere radius={0.05} />
        {ROPE}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 1.9, -0.35).withRotation(Quat.fromEuler("XYZ", 0.06, 0, 0))} name="attic-noose" allowOverlap>
        <Torus major_radius={0.16} minor_radius={0.026} />
        {ROPE}
      </Mesh3d>

      {/* the stool, on its side, four legs and a seat */}
      <Mesh3d transform={Transform.fromXyz(0.72, 0.34, 0.42).withRotation(Quat.fromEuler("XYZ", 0.23, 0.1, 1.18))} name="attic-tipped-stool" allowOverlap>
        <Cuboid half_size={[0.48, 0.04, 0.42]} />
        {TIMBER_WORN}
      </Mesh3d>
      {[[-0.38, -0.32], [0.38, -0.32], [-0.38, 0.32], [0.38, 0.32]].map(([dx, dz]) => (
        <Mesh3d
          key={`attic-stool-leg-${dx}-${dz}`}
          transform={Transform.fromXyz(0.72 + dx * 0.9, 0.32, 0.42 + dz * 0.9).withRotation(Quat.fromEuler("XYZ", 0.23, 0.1, 1.18))}
          name={`attic-stool-leg-${dx}-${dz}`}
          allowOverlap
        >
          <Cuboid half_size={[0.03, 0.16, 0.03]} />
          {TIMBER}
        </Mesh3d>
      ))}

      {/* the window: four panes, and the cold light on the boards under it */}
      <Mesh3d transform={Transform.fromXyz(-3.24, 1.95, -0.65)} name="attic-window-light" allowOverlap>
        <Cuboid half_size={[0.02, 0.62, 0.34]} />
        {WINDOW}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-3.2, 1.95, -0.65)} name="attic-window-mullion-v" allowOverlap>
        <Cuboid half_size={[0.03, 0.62, 0.018]} />
        {TIMBER}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-3.2, 1.95, -0.65)} name="attic-window-mullion-h" allowOverlap>
        <Cuboid half_size={[0.03, 0.018, 0.34]} />
        {TIMBER}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-3.25, 2.62, -0.65)} name="attic-window-head" allowOverlap>
        <Cuboid half_size={[0.05, 0.05, 0.4]} />
        {CARVED_DARK}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-2.9, 0.0, -0.65)} name="attic-window-pool" allowOverlap>
        <Cuboid half_size={[0.35, 0.01, 0.3]} />
        <StandardMaterial base_color="#5d6c85" emissive="#2e3d55" emissiveIntensity={0.5} perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
      <PointLight transform={Transform.fromXyz(-2.6, 2.1, -0.65)} intensity={42000} color="#8ea6c8" range={6} />
    </>
  );
}
