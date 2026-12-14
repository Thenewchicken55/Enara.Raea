import { AbsoluteFill, Composition, registerRoot } from "raea";
import { Camera3d } from "raea/camera";
import { AmbientLight, DirectionalLight } from "raea/light";
import { Cuboid, Mesh3d } from "raea/mesh";
import { StandardMaterial } from "raea/pbr";
import { Transform } from "raea/transform";

function Min() {
  return (
    <AbsoluteFill style={{ background: "#05080d" }}>
      <Camera3d transform={Transform.fromXyz(0, 1.6, 4).lookingAt([0, 1.6, 0])} projection={{ Perspective: { fov: 1 } }} />
      <AmbientLight brightness={200} />
      <DirectionalLight transform={Transform.fromXyz(3, 5, 2).lookingAt([0, 0, 0])} illuminance={8000} />
      <Mesh3d transform={Transform.fromXyz(0, 1, 0)}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        <StandardMaterial base_color="#888888" />
      </Mesh3d>
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="min" component={Min} width={1280} height={720} fps={60} durationInFrames={600} />);
