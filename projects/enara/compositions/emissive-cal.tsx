// Calibration only: does `emissive` reach the frame? One sphere, its emissive set by prop, everything else fixed.
import { AbsoluteFill, Composition, registerRoot } from "raea";
import { Sphere } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Srgba, LinearRgba } from "raea/color";

function Cal({ e }: { e: number }) {
  return (
    <AbsoluteFill style={{ background: "#000000" }}>
      <Camera3d transform={Transform.fromXyz(0, 0, 3)} projection={{ Perspective: { fov: 1.08 } }} />
      <Mesh3d transform={Transform.fromXyz(0, 0, 0)} name="cal-sphere">
        <Sphere radius={0.5} />
        <StandardMaterial baseColor="#202020" base_color="#202020" emissive={LinearRgba.from(Srgba.hex("#ffffff")).mul(e)} perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition id="emissive-cal" component={Cal} width={640} height={360} fps={60} durationInFrames={10} defaultProps={{ e: 0 }} />
));
