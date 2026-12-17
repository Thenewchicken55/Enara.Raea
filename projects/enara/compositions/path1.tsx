// Path 1, slice 1 — the approach and the angel. Entered when the forest records choice === "idol".
// Its own composition and its own fold: the corridor is 214 m to the church door, and this slice covers the
// opening stretch through the angel and the old man's seven snares.
import { AbsoluteFill, Audio, Composition, registerRoot, Sequence, staticFile, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { Bloom, Cone, Cylinder, Fog, Instances, Sphere, type Instance, type InstancesProps } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight, SpotLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Mesh3d } from "raea/mesh";
import { Affine2 } from "raea/math";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Grade, gradeLook } from "raea/post_process";
import { Srgba, LinearRgba } from "raea/color";
import { Devil } from "../components/devil";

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
  /** frame of the latest footfall, or -1 before the player starts walking */
  footfall: number;
  /** frames when the Light and prayer cues begin, or -1 before each event */
  angelAt: number;
  prayerAt: number;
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
  footfall: -1,
  angelAt: -1,
  prayerAt: -1,
  stage: 1,
  eventAt: 0,
  prevKeys: [],
};

/** The angel stands in the road 40 m in: the first thing Path 1 puts in front of you. */
const ANGEL_Z = -34;
/** The old man waits beyond the place where the angel disappeared. */
const DEVIL_Z = -80;
/** Frames each line holds, from the spec's durations (5.3 s, 8.9 s, 4.8 s). */
const LINE_FRAMES = [318, 534, 288];

const DEVIL_INTRO = ["p1Devil1", "p1Devil2"] as const;
const DEVIL_CRAFT = ["p1DevilCraft"] as const;

function step(s: Game, input: FrameInput, frame: number): Game {
  const keys = input.keys.map((k) => (k.length === 1 ? k.toLowerCase() : k));
  const pressed = keys.filter((k) => !s.prevKeys.includes(k));
  const advance = pressed.includes("e") || pressed.includes(" ") || pressed.includes("Enter");
  let { x, z, yaw, angel, line, subtitle, fade, stage, eventAt, footfall, angelAt, prayerAt } = s;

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
    if (frame - footfall >= 30) footfall = frame;
  }

  if (stage === 1 && z <= ANGEL_Z + 6) {
    stage = 2;
    angel = 0;
    angelAt = frame;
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
      eventAt = frame;
    } else if (!subtitle && line === 3) {
      stage = 3;
      eventAt = frame;
    }
  }

  if (stage === 3 && z <= DEVIL_Z + 4) {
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
      prayerAt = frame;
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

  if (stage === 9 && frame - eventAt >= 255) {
    stage = 10;
    subtitle = { key: "p1Aftermath", until: frame + 300 };
  }

  if (stage === 10 && pressed.includes("Enter") && frame - eventAt >= 300) {
    return { ...INITIAL, prevKeys: keys };
  }

  return { ...s, x, z, yaw, angel, line, subtitle, fade, stage, eventAt, footfall, angelAt, prayerAt, prevKeys: keys };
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
  for (let i = 0; i < 100; i++) {
    const z = 4 - rnd() * 212;
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (3.2 + rnd() * 16);
    const h = 7 + rnd() * 9;
    trunks.push({ position: [x, h * 0.22, z], scale: [0.8 + rnd() * 0.5, h * 0.22, 0.8 + rnd() * 0.5] });
    for (let t = 0; t < 4; t++) {
      const r = h * (0.19 - t * 0.035) * (0.9 + rnd() * 0.3);
      crowns.push({ position: [x, h * (0.54 + t * 0.13), z], rotation: [0, rnd() * 6.28, 0], scale: [r, h * 0.16, r] });
    }
  }
  return { trunks, crowns };
}

const TREES = trees();
// Instances forwards allowOverlap at runtime, although its public prop type omits it.
const CROWN_INSTANCES = { at: TREES.crowns, shadow: false, allowOverlap: true } as unknown as InstancesProps;

export function Path1() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const debug = Boolean((defaultProps as { debug?: boolean }).debug);
  const s = useGameState(INITIAL, step);

  const line = s.subtitle ? LINES[s.subtitle.key as keyof typeof LINES] : null;
  // the light comes out of the mist at 40 m and holds; once it has spoken it is gone
  const lit = s.stage === 2
    ? (s.line === 3 ? Math.max(0, 1 - (frame - s.eventAt) / 90) : Math.min(1, s.angel / 60))
    : 0;
  const lightBreath = 0.96 + 0.04 * Math.sin(frame / 34);
  const promptBreath = 0.88 + 0.12 * (0.5 + 0.5 * Math.sin(frame / 38));
  const walking = s.stage === 1 || s.stage === 3;
  const eye = 1.62;
  const dx = Math.sin(s.yaw);
  const dz = Math.cos(s.yaw);
  const cx = s.x;
  const cz = s.z;
  const breathingSway = s.stage === 1 || s.stage === 3 ? 0 : 0.035 * Math.sin(frame / 48);

  return (
    <AbsoluteFill style={{ background: "#05080d", overflow: "hidden" }}>
      <Audio src={staticFile("audio/wind.wav")} endAt={1200} loop volume={walking ? 0.045 : 0.028} gainDb={-6} />
      {s.footfall >= 0 && frame - s.footfall < 26 && (
        <Sequence from={s.footfall} durationInFrames={26}>
          <Audio src={staticFile("audio/step.wav")} gainDb={-9} volume={0.55} />
        </Sequence>
      )}
      {s.angelAt >= 0 && frame - s.angelAt < 300 && (
        <Sequence from={s.angelAt} durationInFrames={300}>
          <Audio src={staticFile("audio/light.wav")} gainDb={-12} volume={0.2} />
        </Sequence>
      )}
      {s.prayerAt >= 0 && frame - s.prayerAt < 144 && (
        <Sequence from={s.prayerAt} durationInFrames={144}>
          <Audio src={staticFile("audio/prayer.wav")} gainDb={-12} volume={0.45} />
        </Sequence>
      )}
      <style>{`
        @font-face { font-family: "Enara Serif"; src: url(${staticFile("fonts/eb-garamond-400-normal.woff2")}) format("woff2"); font-weight: 400; }
        @font-face { font-family: "Enara Sans"; src: url(${staticFile("fonts/inter-400-normal.woff2")}) format("woff2"); font-weight: 400; }
      `}</style>
      <Camera3d transform={Transform.fromXyz(cx + breathingSway, eye, cz).lookingAt([cx + breathingSway + dx * 6, eye - 0.9, cz + dz * 6])} projection={{ Perspective: { fov: 1.08 } }} />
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
      <Instances at={TREES.trunks} shadow={false}>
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
      <Instances {...CROWN_INSTANCES}>
        <Cone radius={1} height={1} />
        <StandardMaterial base_color="#16211a" perceptual_roughness={1} reflectance={0} />
      </Instances>

      {s.stage >= 3 && s.stage < 9 && <Devil x={-0.8} z={DEVIL_Z} frame={frame} />}

      {/* the light out of the mist: a bloomed core, a translucent column, and the fog it lights */}
      {s.stage >= 2 && lit > 0.01 && (
        <>
          {/* concentric strata, one centre height: the width is a set of dimmer steps and the crown is lost in the trees */}
          <Mesh3d transform={Transform.fromXyz(0.4, 1.55, ANGEL_Z).withScale([0.075, 1.25, 0.075])} name={`angel-stratum-0`}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#ffffff" emissive={LinearRgba.from(Srgba.hex("#ffffff")).mul(5)} perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.55, ANGEL_Z).withScale([0.14, 1.36, 0.14])} name={`angel-stratum-1`}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#eaf3ff" emissive={LinearRgba.from(Srgba.hex("#eaf3ff")).mul(2.5)} perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.55, ANGEL_Z).withScale([0.21, 1.48, 0.21])} name={`angel-stratum-2`}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#dbe9ff" emissive={LinearRgba.from(Srgba.hex("#dbe9ff")).mul(0.9)} perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(0.4, 1.55, ANGEL_Z).withScale([0.3, 1.55, 0.3])} name={`angel-stratum-3`}>
            <Sphere radius={1} />
            <StandardMaterial base_color="#cfe2ff" emissive={LinearRgba.from(Srgba.hex("#cfe2ff")).mul(0.25)} perceptual_roughness={1} reflectance={0} />
          </Mesh3d>
          <PointLight transform={Transform.fromXyz(0.4, 2.0, ANGEL_Z)} intensity={520000 * lit * lightBreath} color="#dbe8ff" range={34} />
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
      />

      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.4) 78%, rgba(0,0,0,0.68) 100%)" }} />
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: s.fade }} />
      {line && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: s.stage >= 4 && s.stage <= 8 ? 92 : 130, display: "flex", flexDirection: "column", alignItems: "center", padding: "0 120px" }}>
          {line.who && (
            <div style={{ fontFamily: "Enara Sans", fontSize: 27, letterSpacing: 2, color: "rgba(207,226,255,0.65)", marginBottom: 8 }}>{line.who.toUpperCase()}</div>
          )}
          <div style={{ fontFamily: "Enara Serif", fontSize: 33, lineHeight: 1.45, color: "#e9e1cf", textAlign: "center" }}>{line.text}</div>
        </div>
      )}
      {(s.stage === 4 || s.stage === 6 || s.stage === 7 || s.stage === 8) && (
        <div style={{ position: "absolute", right: 52, top: 92, opacity: promptBreath, fontFamily: "Enara Sans", fontSize: 35, lineHeight: 1, letterSpacing: 0.5, color: "rgba(233,225,207,0.72)" }}>
          E / SPACE — CONTINUE
        </div>
      )}
      {s.stage === 5 && (
        <div style={{ position: "absolute", right: 76, bottom: 84, opacity: promptBreath, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8, fontFamily: "Enara Sans", fontSize: 35, lineHeight: 1.1, letterSpacing: 0.3, color: "#e9e1cf" }}>
          <span>1 — Ask about his craft</span>
          <span>2 — Ask about the snares</span>
          <span>3 — Cross yourself</span>
        </div>
      )}
      {s.stage === 10 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: "42%", display: "flex", flexDirection: "column", alignItems: "center", gap: 22, textAlign: "center", fontFamily: "Enara Serif", fontSize: 34, letterSpacing: 3, color: "#e9e1cf" }}>
          <span>THE ROAD AHEAD</span>
          {frame - s.eventAt >= 300 && <span style={{ opacity: promptBreath, fontFamily: "Enara Sans", fontSize: 32, lineHeight: 1, letterSpacing: 0.5 }}>ENTER — WALK AGAIN</span>}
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
  <Composition id="path1" component={Path1} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 126} defaultProps={{ debug: false }} />
));
