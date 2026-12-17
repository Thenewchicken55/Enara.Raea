// The vessel figure under the game's own rig, for judging its silhouette and dress before it goes into the
// chapter's stage machine. Spec staging: he stands in the road at z -38, the player stops 1.0 s before.
import { AbsoluteFill, Composition, registerRoot, staticFile } from "raea";
import { Bloom, Fog, Instances, Cylinder, Cone, type Instance } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Line3d, Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Grade, gradeLook } from "raea/post_process";
import { Devil } from "../components/devil";

const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);

/** Every line this preview shows: the spec's narration row, verbatim. */
const LINES = {
  p1DevilIntro1: "An old man stands in the road, burdened with vessels. Feathers tremble from every one. He wears them instead of clothing.",
} as const;

function trees() {
  const trunks: Instance[] = [];
  const crowns: Instance[] = [];
  let seed = 4321;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 40; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (3.4 + rnd() * 12);
    const z = -20 - rnd() * 40;
    const h = 7 + rnd() * 8;
    trunks.push({ position: [x, h * 0.32, z], scale: [0.85, h * 0.32, 0.85] });
    for (let t = 0; t < 4; t++) {
      const r = h * (0.18 - t * 0.03);
      crowns.push({ position: [x, h * (0.36 + t * 0.14), z], rotation: [0, rnd() * 6.28, 0], scale: [r, h * 0.16, r] });
    }
  }
  return { trunks, crowns };
}
const TREES = trees();

function DevilPreview() {
  const devZ = -38;
  return (
    <AbsoluteFill style={{ background: "#05080d", overflow: "hidden" }}>
      <style>{`
        @font-face { font-family: "Enara Serif"; src: url(${staticFile("fonts/eb-garamond-400-normal.woff2")}) format("woff2"); font-weight: 400; }
        @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      `}</style>
      <Camera3d transform={Transform.fromXyz(0.2, 1.62, -31).lookingAt([0.2, 1.1, devZ])} projection={{ Perspective: { fov: 1.08 } }} />
      <AmbientLight brightness={260} color="#6b7ea3" />
      <DirectionalLight transform={Transform.fromXyz(-14, 27, -26).lookingAt([3, 0, 8])} illuminance={8200} color="#8ea4d4" />
      <Fog color="#010306" near={5} far={26} />
      <Bloom intensity={0.42} threshold={0.78} />
      <Grade {...gradeLook("cinematic")} temperature={0.02} saturation={1.0} vignette={0.22} aberration={0.0018} />

      <Mesh3d transform={Transform.fromXyz(0, -0.16, -40)} name="preview-floor">
        <Cuboid half_size={[30, 0.16, 40]} />
        <StandardMaterial
          base_color="#464238"
          base_color_texture={tex("floor", "diff")}
          normal_map_texture={tex("floor", "nor")}
          metallic_roughness_texture={tex("floor", "rough")}
          uv_transform={Affine2.fromScale([22, 30])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Mesh3d>
      <Line3d name="preview-trail" points={Array.from({ length: 40 }, (_, i) => [0, 0.004, -10 - i * 1.6] as [number, number, number])} width={3.5} normal={[0, 1, 0]}>
        <StandardMaterial
          base_color="#554a3a"
          base_color_texture={tex("floor", "diff")}
          normal_map_texture={tex("floor", "nor")}
          metallic_roughness_texture={tex("floor", "rough")}
          uv_transform={Affine2.fromScale([3, 26])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Line3d>
      <Instances at={TREES.trunks}>
        <Cylinder radius={0.19} half_height={1} />
        <StandardMaterial
          base_color="#7d7368"
          base_color_texture={tex("bark", "diff")}
          normal_map_texture={tex("bark", "nor")}
          metallic_roughness_texture={tex("bark", "rough")}
          uv_transform={Affine2.fromScale([2, 3])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Instances>
      <Instances at={TREES.crowns} shadow={false}>
        <Cone radius={1} height={1} />
        <StandardMaterial base_color="#16211a" perceptual_roughness={1} reflectance={0} />
      </Instances>

      <Devil x={0.35} z={devZ} />
      {/* a little light of his own, so the vessels read before the torch is on them */}
      <PointLight transform={Transform.fromXyz(0.35, 1.2, devZ + 0.7)} intensity={16000} color="#c8b48a" range={7} />
      <SpotLight
        transform={Transform.fromXyz(0.35, 1.5, -29.6).lookingAt([0.35, 1.15, devZ])}
        intensity={7500000}
        color="#f6e8c9"
        range={26}
        outer_angle={0.38}
        inner_angle={0.12}
        radius={0.04}
        volumetric
      />

      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.4) 78%, rgba(0,0,0,0.68) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", justifyContent: "center", padding: "0 120px" }}>
        <div style={{ fontFamily: "Enara Serif", fontSize: 31, lineHeight: 1.45, color: "#e9e1cf", textAlign: "center" }}>{LINES.p1DevilIntro1}</div>
      </div>
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition id="path1-devil-preview" component={DevilPreview} width={1280} height={720} fps={60} durationInFrames={60 * 6} />
));
