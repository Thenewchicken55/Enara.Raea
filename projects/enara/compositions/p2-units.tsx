// A measuring probe, not part of the path: one Cuboid half_size 0.5 beside one sdf.box(1,1,1), and one Cylinder
// half_height 0.5 beside one sdf.cylinder(0.5, 1), so the units of the solid expressions are known rather than guessed.
import { Composition, registerRoot } from "raea";
import { AmbientLight, DirectionalLight } from "raea/light";
import { Instances, sdf } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Cylinder, Mesh3d } from "raea/mesh";
import { Transform } from "raea/transform";
import { Camera3d } from "raea/camera";

const SOLID = sdf.box(1, 1, 1).text;
const SOLID_CYL = sdf.cylinder(0.5, 1).text;

function Probe() {
  return (
    <>
      <Camera3d transform={Transform.fromXyz(0, 3, 9).lookingAt([0, 0.5, 0])} projection={{ Perspective: { fov: 0.9 } }} />
      <AmbientLight brightness={900} color="#ffffff" />
      <DirectionalLight transform={Transform.fromXyz(-4, 8, 6).lookingAt([0, 0, 0])} illuminance={30000} color="#ffffff" />
      <Mesh3d transform={Transform.fromXyz(-2.5, 0.5, 0)} name="cuboid-half-0.5">
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        <StandardMaterial base_color="#c84a4a" perceptual_roughness={0.8} />
      </Mesh3d>
      <Instances at={[{ position: [2.5, 0.5, 0] }]} shape={SOLID} name="sdf-box-1">
        <StandardMaterial base_color="#4a7ac8" perceptual_roughness={0.8} />
      </Instances>
      <Mesh3d transform={Transform.fromXyz(-2.5, 0.5, 4)} name="cylinder-half-0.5">
        <Cylinder radius={0.5} half_height={0.5} />
        <StandardMaterial base_color="#4ac86a" perceptual_roughness={0.8} />
      </Mesh3d>
      <Instances at={[{ position: [2.5, 0.5, 4] }]} shape={SOLID_CYL} name="sdf-cylinder-0.5-1">
        <StandardMaterial base_color="#c8c04a" perceptual_roughness={0.8} />
      </Instances>
      <Mesh3d transform={Transform.fromXyz(0, -0.05, 2)} name="floor">
        <Cuboid half_size={[8, 0.05, 8]} />
        <StandardMaterial base_color="#2a2a2e" perceptual_roughness={1} />
      </Mesh3d>
    </>
  );
}

registerRoot(() => <Composition id="p2-units" component={Probe} width={1280} height={720} fps={30} durationInFrames={60} />);
