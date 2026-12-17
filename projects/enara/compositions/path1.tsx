// Path 1, slice 1 — the approach and the angel. Entered when the forest records choice === "idol".
// Its own composition and its own fold: the corridor is 214 m to the church door, and this slice covers the
// first ~40 m of it and the angel's three lines (p1Angel1-3, verbatim from the spec).
import { AbsoluteFill, Composition, registerRoot, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { Bloom, Cone, Cylinder, Fog, Instances, Sphere, type Instance } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Line3d, Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Grade, gradeLook } from "raea/post_process";
import { Srgba, LinearRgba } from "raea/color";

const FPS = 60;
const WIDTH = 1280;
const HEIGHT = 720;
/** The door of the church, at the end of the corridor. */
const CORRIDOR_END = -214;
const WALK = 2.2;
const TURN = 0.03;
const tex = (set: string, name: string) => staticFile(`tex/${set}/${set}_${name}.jpg`);
const HAZE = "#010306";

/** Every line this slice shows. Keys are stable voice ids for future recordings. */
const LINES = {
  p1Angel1: { who: "The Light", text: "Keep walking, traveler. The way is longer than the dark." },
  p1Angel2: { who: "The Light", text: "Whatever you meet on this road — speak with no one. Touch nothing. Not everything here wants you home." },
  p1Angel3: { who: "", text: "The light folds into the mist and is gone." },
  p1Devil1: { who: "The Old Man", text: "You came a long way to find me. Sit a moment. I know the roads men take." },
  p1Devil2: { who: "The Old Man", text: "Every snare begins where a man is wounded. I have learned them all." },
  p1DevilCraft: { who: "The Old Man", text: "I watch for what a man fears to lose. Then I make the trap look like shelter." },
  p1DevilHead: { who: "The Old Man", text: "The head: pride. Make a man certain he needs no one." },
  p1DevilEars: { who: "The Old Man", text: "The ears: lies, repeated until truth sounds strange." },
  p1DevilMouth: { who: "The Old Man", text: "The mouth: words that wound, and promises made without love." },
  p1DevilChest: { who: "The Old Man", text: "The chest: despair. A heart persuaded that it has been abandoned." },
  p1DevilHands: { who: "The Old Man", text: "The hands: greed. Take what you can, and call it your due." },
  p1DevilBack: { who: "The Old Man", text: "The back: resentment. Carry every injury until it bends you." },
  p1DevilFeet: { who: "The Old Man", text: "The feet: a road walked without asking where it leads." },
  p1Blessing: { who: "", text: "Lord Jesus Christ, Son of God, have mercy on me, a sinner." },
  p1Reveal: { who: "", text: "The snares tighten. Beneath them, something ancient recoils from the Name." },
  p1Aftermath: { who: "", text: "The road is empty. You keep walking." },
} as const;

const SNARE_LINES = ["p1DevilHead", "p1DevilEars", "p1DevilMouth", "p1DevilChest", "p1DevilHands", "p1DevilBack", "p1DevilFeet"] as const;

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
  /** line index for the current angel or Devil exchange */
  line: number;
  subtitle: Subtitle | null;
  fade: number;
  /** 1 approach, 2 angel, 3 walk on, 4 Devil intro, 5 choices, 6 craft, 7 snares, 8 blessing, 9 reveal, 10 aftermath */
  stage: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  eventAt: number;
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
  eventAt: 0,
  prevKeys: [],
};

/** The angel stands in the road 40 m in: the first thing Path 1 puts in front of you. */
const ANGEL_Z = -34;
/** The old man waits beyond the place where the angel disappeared. */
const DEVIL_Z = -82;
/** Frames each line holds, from the spec's durations (5.3 s, 8.9 s, 4.8 s). */
const LINE_FRAMES = [318, 534, 288];

const DEVIL_INTRO = ["p1Devil1", "p1Devil2"] as const;
const DEVIL_CRAFT = ["p1DevilCraft"] as const;

function step(s: Game, input: FrameInput, frame: number): Game {
  const keys = input.keys.map((k) => (k.length === 1 ? k.toLowerCase() : k));
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  const advance = pressed.includes("e") || pressed.includes(" ") || pressed.includes("Enter");
  let { x, z, yaw, angel, line, subtitle, fade, stage, eventAt } = s;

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
  const allowed = stage === 2 || stage === 4 || stage === 5 || stage === 6 || stage === 7 || stage === 8 || stage === 9 || stage === 10 ? 0 : 1;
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

  if (stage === 3 && z <= DEVIL_Z + 6) {
    stage = 4;
    line = 0;
    subtitle = { key: DEVIL_INTRO[0], until: frame + 360 };
  }

  if (stage === 4 && advance) {
    if (line + 1 < DEVIL_INTRO.length) {
      line += 1;
      subtitle = { key: DEVIL_INTRO[line], until: frame + 330 };
    } else {
      stage = 5;
      subtitle = null;
    }
  }

  if (stage === 5) {
    if (pressed.includes("1")) {
      stage = 6;
      line = 0;
      subtitle = { key: DEVIL_CRAFT[0], until: frame + 360 };
    } else if (pressed.includes("2")) {
      stage = 7;
      line = 0;
      subtitle = { key: SNARE_LINES[0], until: frame + 330 };
    } else if (pressed.includes("3")) {
      stage = 8;
      subtitle = { key: "p1Blessing", until: frame + 330 };
    }
  }

  if (stage === 6 && advance) {
    stage = 5;
    subtitle = null;
  }

  if (stage === 7 && advance) {
    if (line + 1 < SNARE_LINES.length) {
      line += 1;
      subtitle = { key: SNARE_LINES[line], until: frame + 300 };
    } else {
      stage = 5;
      subtitle = null;
    }
  }

  if (stage === 8 && advance) {
    stage = 9;
    eventAt = frame;
    subtitle = { key: "p1Reveal", until: frame + 300 };
  }

  if (stage === 9 && frame - eventAt >= 150) {
    stage = 10;
    subtitle = { key: "p1Aftermath", until: frame + 300 };
  }

  if (stage === 10 && pressed.includes("Enter") && frame - eventAt >= 300) {
    return { ...INITIAL, prevKeys: keys };
  }

  return { ...s, x, z, yaw, angel, line, subtitle, fade, stage, eventAt, prevKeys: keys };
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
  const shell = (defaultProps as { angelShell?: string }).angelShell === "fade" ? "fade" : "none";
  const s = useGameState(INITIAL, step);

  const line = s.subtitle ? LINES[s.subtitle.key as keyof typeof LINES] : null;
  // the light comes out of the mist at 40 m and holds; once it has spoken it is gone
  const lit = s.stage === 2 ? Math.min(1, s.angel / 60) : s.stage === 3 ? Math.max(0, 1 - (s.angel - 1140) / 90) : 0;
  const eye = 1.62;
  const dx = Math.sin(s.yaw);
  const dz = Math.cos(s.yaw);
  const cx = s.x;
  const cz = s.z;
  const devilFade = s.stage === 9 ? Math.max(0, 1 - (frame - s.eventAt) / 150) : s.stage === 10 ? 0 : 1;

  return (
    <AbsoluteFill style={{ background: "#05080d", overflow: "hidden" }}>
      <style>{`
        @font-face { font-family: "Enara Serif"; src: url(${staticFile("fonts/eb-garamond-400-normal.woff2")}) format("woff2"); font-weight: 400; }
        @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      `}</style>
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

      {/* the light out of the mist: a bloomed core, a translucent column, and the fog it lights */}
      {s.stage >= 2 && lit > 0.01 && (
        <>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.75, ANGEL_Z)} name="angel-core">
            <Sphere radius={0.22 + 0.06 * lit} />
            <StandardMaterial
              base_color={Srgba.hex("#eef6ff").with_alpha(0.85)}
              emissive={LinearRgba.from(Srgba.hex("#dbe8ff")).mul(2.6)}
              alpha_mode="Blend"
              unlit
            />
          </Mesh3d>
          {shell === "none" ? (
            <Mesh3d transform={Transform.fromXyz(0.4, 1.9, ANGEL_Z).withRotation(Quat.fromEuler("XYZ", Math.PI, 0, 0)).withScale([1, 3.4, 1])} name="angel-glow">
              <Cone radius={1.1} height={1} />
              <StandardMaterial
                base_color={Srgba.hex("#cfe2ff").with_alpha(0.045)}
                emissive={LinearRgba.from(Srgba.hex("#cfe2ff")).mul(0.5)}
                alpha_mode="Blend"
                unlit
                double_sided
              />
            </Mesh3d>
          ) : (
            [0, 1, 2, 3, 4].map((i2) => (
              <Mesh3d key={`angel-shell-${i2}`} transform={Transform.fromXyz(0.4, 1.05 + i2 * 0.55, ANGEL_Z).withScale([1, 1, 1])} name={`angel-shell-${i2}`}>
                <Cylinder radius={0.3 - Math.abs(2 - i2) * 0.03} half_height={0.28} />
                <StandardMaterial
                  base_color={Srgba.hex("#cfe2ff").with_alpha(0.045 + (2 - Math.abs(2 - i2)) * 0.05)}
                  emissive={LinearRgba.from(Srgba.hex("#9fc0e8")).mul(0.35)}
                  alpha_mode="Blend"
                  unlit
                />
              </Mesh3d>
            ))
          )}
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
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: s.fade }} />
      {line && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", flexDirection: "column", alignItems: "center", padding: "0 120px" }}>
          {line.who && (
            <div style={{ fontFamily: "Enara Sans", fontSize: 12, letterSpacing: 3, color: "rgba(207,226,255,0.55)", marginBottom: 12 }}>{line.who.toUpperCase()}</div>
          )}
          <div style={{ fontFamily: "Enara Serif", fontSize: 33, lineHeight: 1.45, color: "#e9e1cf", textAlign: "center" }}>{line.text}</div>
        </div>
      )}
      {(s.stage === 4 || s.stage === 6 || s.stage === 7 || s.stage === 8) && (
        <div style={{ position: "absolute", right: 52, bottom: 42, fontFamily: "Enara Sans", fontSize: 12, letterSpacing: 1.5, color: "rgba(233,225,207,0.58)" }}>
          E / SPACE — CONTINUE
        </div>
      )}
      {s.stage === 5 && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 28, display: "flex", justifyContent: "center", gap: 34, fontFamily: "Enara Sans", fontSize: 13, letterSpacing: 1, color: "#e9e1cf" }}>
          <span>1 — ASK ABOUT HIS CRAFT</span>
          <span>2 — ASK ABOUT THE SNARES</span>
          <span>3 — CROSS YOURSELF</span>
        </div>
      )}
      {s.stage === 10 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: "42%", display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center", fontFamily: "Enara Serif", fontSize: 34, letterSpacing: 3, color: "#e9e1cf" }}>
          <span>THE ROAD AHEAD</span>
          {frame - s.eventAt >= 300 && <span style={{ fontFamily: "Enara Sans", fontSize: 12, letterSpacing: 2 }}>ENTER — WALK AGAIN</span>}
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
