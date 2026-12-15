// Path 1, slice 1 — the approach and the angel. Entered when the forest records choice === "idol".
// Its own composition and its own fold: the corridor is 214 m to the church door, and this slice covers the
// first ~40 m of it and the angel's three lines (p1Angel1-3, verbatim from the spec).
import { AbsoluteFill, Composition, interpolate, registerRoot, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { Bloom, Cone, Cylinder, Fog, Instances, Sphere, type Instance } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Line3d, Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Grade, gradeLook } from "raea/post_process";

const FPS = 60;
const WIDTH = 1280;
const HEIGHT = 720;
/** The door of the church, at the end of the corridor. */
const CORRIDOR_END = -214;
const WALK = 2.2;
const TURN = 0.03;
const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);
const HAZE = "#010306";

/** Every line this slice shows. Keys are stable and the file name is the voice id: assets/audio/voice/p1Angel1.wav. */
const LINES = {
  p1Angel1: { who: "The Light", text: "Keep walking, traveler. The way is longer than the dark." },
  p1Angel2: { who: "The Light", text: "Whatever you meet on this road — speak with no one. Touch nothing. Not everything here wants you home." },
  p1Angel3: { who: "", text: "The light folds into the mist and is gone." },
  p1Card: "PATH 1 — THE IDOL",
} as const;

interface Subtitle {
  key: keyof typeof LINES;
  until: number;
}

interface Game {
  x: number;
  z: number;
  yaw: number;
  /** frames since the light came out of the mist; -1 before */
  angel: number;
  /** which of the angel's lines is up */
  line: number;
  subtitle: Subtitle | null;
  fade: number;
  /** 1 walking, 2 the light, 3 walked on */
  stage: 1 | 2 | 3;
  prevKeys: string[];
}

const INITIAL: Game = {
  x: 0,
  z: 6,
  yaw: Math.PI,
  angel: -1,
  line: 0,
  subtitle: null,
  fade: 1,
  stage: 1,
  prevKeys: [],
};

/** The angel stands in the road 40 m in: the first thing Path 1 puts in front of you. */
const ANGEL_Z = -34;
/** Frames each line holds, from the spec's durations (5.3 s, 8.9 s, 4.8 s). */
const LINE_FRAMES = [318, 534, 288];

function step(s: Game, input: FrameInput, frame: number): Game {
  const keys = input.keys.map((k) => (k.length === 1 ? k.toLowerCase() : k));
  let { x, z, yaw, angel, line, subtitle, fade, stage } = s;

  if (fade > 0) fade = Math.max(0, fade - 1 / 85);
  if (subtitle && frame >= subtitle.until) subtitle = null;

  const turn = (keys.includes("a") || keys.includes("ArrowLeft") ? 1 : 0) - (keys.includes("d") || keys.includes("ArrowRight") ? 1 : 0);
  yaw += turn * TURN;
  if (input.pointer) {
    const ox = (input.pointer.x - WIDTH / 2) / (WIDTH / 2);
    if (Math.abs(ox) > 0.12) yaw -= (ox - Math.sign(ox) * 0.12) * 0.016;
  }

  const forward = keys.includes("w") || keys.includes("ArrowUp") ? 1 : 0;
  const back = keys.includes("s") || keys.includes("ArrowDown") ? 1 : 0;
  // while the light speaks he stands still, the way he would in life
  const allowed = stage === 2 ? 0 : 1;
  const dist = ((forward - back * 0.55) * WALK * allowed) / FPS;
  if (dist !== 0) {
    z = Math.max(CORRIDOR_END + 2, Math.min(8, z + Math.cos(yaw) * dist));
    x = Math.max(-2.2, Math.min(2.2, x + Math.sin(yaw) * dist));
  }

  if (stage === 1 && z <= ANGEL_Z + 6) {
    stage = 2;
    angel = 0;
    line = 1;
    subtitle = { key: "p1Angel1", until: frame + LINE_FRAMES[0] };
  }

  if (stage === 2) {
    angel += 1;
    if (!subtitle && line === 1) {
      line = 2;
      subtitle = { key: "p1Angel2", until: frame + LINE_FRAMES[1] };
    } else if (!subtitle && line === 2) {
      line = 3;
      subtitle = { key: "p1Angel3", until: frame + LINE_FRAMES[2] };
    } else if (!subtitle && line === 3) {
      stage = 3;
    }
  }

  return { ...s, x, z, yaw, angel, line, subtitle, fade, stage, prevKeys: keys };
}

/** The corridor's trees: the same cone language as the forest, placed once. */
function trees(): { trunks: Instance[]; crowns: Instance[] } {
  const trunks: Instance[] = [];
  const crowns: Instance[] = [];
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 140; i++) {
    const z = 4 - rnd() * 212;
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (3.2 + rnd() * 16);
    const h = 7 + rnd() * 9;
    trunks.push({ position: [x, h * 0.32, z], scale: [0.8 + rnd() * 0.5, h * 0.32, 0.8 + rnd() * 0.5] });
    for (let t = 0; t < 4; t++) {
      const r = h * (0.19 - t * 0.035) * (0.9 + rnd() * 0.3);
      crowns.push({ position: [x, h * (0.36 + t * 0.14), z], rotation: [0, rnd() * 6.28, 0], scale: [r, h * 0.16, r] });
    }
  }
  return { trunks, crowns };
}

const TREES = trees();

export function Path1() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const debug = Boolean((defaultProps as { debug?: boolean }).debug);
  const s = useGameState(INITIAL, step);

  const line = s.subtitle ? LINES[s.subtitle.key] : null;
  // the light comes out of the mist at 40 m and holds; once it has spoken it is gone
  const lit = s.stage === 2 ? Math.min(1, s.angel / 60) : s.stage === 3 ? Math.max(0, 1 - (s.angel - 1140) / 90) : 0;
  const eye = 1.62;
  const dx = Math.sin(s.yaw);
  const dz = Math.cos(s.yaw);
  const cx = s.x;
  const cz = s.z;

  return (
    <AbsoluteFill style={{ background: "#05080d", overflow: "hidden" }}>
      <Camera3d transform={Transform.fromXyz(cx, eye, cz).lookingAt([cx + dx * 6, eye - 0.1, cz + dz * 6])} projection={{ Perspective: { fov: 1.08 } }} />
      <AmbientLight brightness={260} color="#6b7ea3" />
      <DirectionalLight transform={Transform.fromXyz(-14, 27, -26).lookingAt([3, 0, 8])} illuminance={8200} color="#8ea4d4" />
      <Fog color={HAZE} near={5} far={26} />
      <Bloom intensity={0.42} threshold={0.78} />
      <Grade {...gradeLook("cinematic")} temperature={0.02} saturation={1.0} vignette={0.22} aberration={0.0018} />

      <Mesh3d transform={Transform.fromXyz(0, -0.16, -100)} name="corridor-floor">
        <Cuboid half_size={[44, 0.16, 110]} />
        <StandardMaterial
          base_color="#464238"
          base_color_texture={tex("floor", "diff")}
          normal_map_texture={tex("floor", "nor")}
          metallic_roughness_texture={tex("floor", "rough")}
          uv_transform={Affine2.fromScale([35, 88])}
          perceptual_roughness={1}
          reflectance={0}
        />
      </Mesh3d>
      <Line3d name="corridor-trail" points={Array.from({ length: 100 }, (_, i) => [0, 0.004, 6 - i * 2.2] as [number, number, number])} width={3.5} normal={[0, 1, 0]}>
        <StandardMaterial
          base_color="#554a3a"
          base_color_texture={tex("floor", "diff")}
          normal_map_texture={tex("floor", "nor")}
          metallic_roughness_texture={tex("floor", "rough")}
          uv_transform={Affine2.fromScale([3, 80])}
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

      {/* the light out of the mist: a column, a core, and the only warm-cold thing in the corridor */}
      {s.stage >= 2 && lit > 0.01 && (
        <>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.7, ANGEL_Z)} name="angel-core">
            <Sphere radius={0.3 + 0.1 * lit} />
            <StandardMaterial base_color="#ffffff" emissive="#dfeeff" unlit />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.7, ANGEL_Z).withScale([1, 4.2, 1])} name="angel-column">
            <Cylinder radius={0.5} half_height={0.5} />
            <StandardMaterial base_color="#cfe2ff" emissive="#9fc0e8" unlit />
          </Mesh3d>
          <PointLight transform={Transform.fromXyz(0.4, 2.0, ANGEL_Z)} intensity={520000 * lit} color="#dbe8ff" range={34} />
        </>
      )}

      <SpotLight
        transform={Transform.fromXyz(cx + 0.26 * Math.cos(s.yaw), eye - 0.2, cz - 0.26 * Math.sin(s.yaw)).lookingAt([cx + dx * 6, eye - 0.4, cz + dz * 6])}
        intensity={7500000}
        color="#f6e8c9"
        range={26}
        outer_angle={0.38}
        inner_angle={0.12}
        radius={0.04}
        volumetric
      />

      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.4) 78%, rgba(0,0,0,0.68) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: interpolate(s.fade, [1, 0], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }} />
      {line && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", flexDirection: "column", alignItems: "center", padding: "0 120px" }}>
          {line.who && (
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: 12, letterSpacing: 3, color: "rgba(207,226,255,0.55)", marginBottom: 12 }}>{line.who.toUpperCase()}</div>
          )}
          <div style={{ fontFamily: "EB Garamond, serif", fontSize: 33, lineHeight: 1.45, color: "#e9e1cf", textAlign: "center" }}>{line.text}</div>
        </div>
      )}
      {debug && (
        <div style={{ position: "absolute", left: 16, bottom: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.75)" }}>
          {`path1 stage${s.stage} line${s.line} z${s.z.toFixed(1)} angel${s.angel}`}
        </div>
      )}
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition id="path1" component={Path1} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 120} defaultProps={{ debug: false }} />
));
