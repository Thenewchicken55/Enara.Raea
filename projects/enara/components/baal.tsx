// Baal, at the side of the forest road: cast gold over the stone the road was cut from. Every solid here carries the
// gold's albedo, normal and tarnishing roughness maps (assets/tex/gold), the body is built out of a hem, eleven folds of
// drapery, a belt, a chest, shoulders, jointed arms and hands, and the face is planes rather than dots: brow, sockets,
// cheekbones, nose, lip, chin. The head turns to follow the road, and the eyes are embers that light the face from
// inside. Nothing here is one cone and two dots.
import { Cone, Cuboid, Cylinder, Sphere, Torus } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { PointLight } from "raea/light";
import { Quat, Transform } from "raea/transform";
import { GOLD, GOLD_BRIGHT, GOLD_DARK, CARVED, CARVED_DARK, BRONZE, surf } from "./surfaces";

/** The plinth's three steps and its lip, and the height the figure stands at. */
const PLINTH_TOP = 1.05;
/** Where the neck meets the shoulders: the head turns about this, not about its own centre. */
const NECK = 3.86;
/** The dial behind the head: gold gone to shadow, so the head and the rim read against it. */
const HALO = surf("gold", { tile: [3, 3], tint: "#4a3b2a", roughness: 1, metal: 0.16, reflectance: 0.02 });

export function Baal({ x, z, lookYaw, frame }: { x: number; z: number; lookYaw: number; frame: number }) {
  // the gaze: the road's own pull, plus the slow drift of something that has been standing here a very long time
  const gaze = lookYaw + 0.07 * Math.sin(frame / 58) + 0.02 * Math.sin(frame / 19);
  // the embers, sustained (light pass): one slow breath, well under a frame's own difference
  const emberPulse = 0.86 + 0.1 * Math.sin(frame / 96) + 0.03 * Math.sin(frame / 233);
  const breath = 1 + 0.004 * Math.sin(frame / 41);
  const c = Math.cos(gaze);
  const s = Math.sin(gaze);
  const qHead = Quat.fromEuler("XYZ", 0, gaze, 0);

  /** A point in the head's own frame, in the world: turned about the neck. */
  const headPoint = (lx: number, ly: number, lz: number) =>
    Transform.fromXyz(x + lx * c + lz * s, ly, z - lx * s + lz * c).withRotation(qHead);

  /** A point on the plinth, unturned. */
  const at = (lx: number, ly: number, lz: number) => Transform.fromXyz(x + lx, ly, z + lz);

  return (
    <>
      {/* --- the plinth: three steps, each with its own molding, on the bedrock ------------------------ */}
      <Mesh3d transform={at(0, 0.19, 0)} name="baal-step-1" allowOverlap>
        <Cuboid half_size={[1.34, 0.19, 1.2]} />
        {CARVED_DARK}
      </Mesh3d>
      <Mesh3d transform={at(0, 0.4, 0)} name="baal-step-1-lip" allowOverlap>
        <Cuboid half_size={[1.42, 0.045, 1.28]} />
        {CARVED}
      </Mesh3d>
      <Mesh3d transform={at(0, 0.6, 0)} name="baal-step-2" allowOverlap>
        <Cuboid half_size={[1.1, 0.17, 0.98]} />
        {CARVED_DARK}
      </Mesh3d>
      <Mesh3d transform={at(0, 0.78, 0)} name="baal-step-2-lip" allowOverlap>
        <Cuboid half_size={[1.18, 0.04, 1.06]} />
        {CARVED}
      </Mesh3d>
      <Mesh3d transform={at(0, 0.93, 0)} name="baal-step-3" allowOverlap>
        <Cuboid half_size={[0.88, 0.13, 0.78]} />
        {CARVED}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP - 0.02, 0)} name="baal-plinth-lip" allowOverlap>
        <Cuboid half_size={[0.95, 0.05, 0.85]} />
        {GOLD_DARK}
      </Mesh3d>

      {/* --- the robe: a hem, three tapering tiers and eleven folds, each catching the beam differently -- */}
      <Mesh3d transform={at(0, PLINTH_TOP + 0.035, 0)} name="baal-hem" allowOverlap>
        <Torus major_radius={0.62} minor_radius={0.055} />
        {GOLD_BRIGHT}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP + 0.28, 0).withScale([1, breath, 1])} name="baal-skirt-1" allowOverlap>
        <Cylinder radius={0.6} half_height={0.24} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP + 0.72, 0)} name="baal-skirt-2" allowOverlap>
        <Cylinder radius={0.5} half_height={0.22} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP + 1.1, 0)} name="baal-skirt-3" allowOverlap>
        <Cylinder radius={0.42} half_height={0.2} />
        {GOLD}
      </Mesh3d>
      {Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * Math.PI * 2 + 0.14;
        const r = 0.58 - (i % 3) * 0.02;
        const h = 0.62 + 0.1 * Math.sin(i * 2.1);
        return (
          <Mesh3d
            key={`baal-fold-${i}`}
            transform={Transform.fromXyz(x + Math.sin(a) * r, PLINTH_TOP + 0.42 + 0.16 * Math.cos(i * 1.7), z + Math.cos(a) * r)
              .withRotation(Quat.fromEuler("XYZ", 0.05 * Math.sin(i), a, 0))}
            name={`baal-fold-${i}`}
            allowOverlap
          >
            <Cuboid half_size={[0.055, h, 0.05]} />
            {i % 4 === 0 ? GOLD_BRIGHT : GOLD}
          </Mesh3d>
        );
      })}
      <Mesh3d transform={at(0, PLINTH_TOP + 1.3, 0)} name="baal-belt" allowOverlap>
        <Torus major_radius={0.44} minor_radius={0.06} />
        {GOLD_BRIGHT}
      </Mesh3d>

      {/* --- the torso: a chest wider than the waist, a pectoral plate, a collar ---------------------- */}
      <Mesh3d transform={at(0, PLINTH_TOP + 1.52, 0)} name="baal-torso" allowOverlap>
        <Cylinder radius={0.4} half_height={0.24} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP + 1.86, 0.02).withScale([1.16, 0.78, 0.9])} name="baal-chest" allowOverlap>
        <Sphere radius={0.46} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP + 1.83, 0.36).withScale([0.78, 0.62, 0.24])} name="baal-pectoral" allowOverlap>
        <Sphere radius={0.46} />
        {GOLD_BRIGHT}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP + 1.9, 0.44).withRotation(Quat.fromEuler("XYZ", 0, 0, 0))} name="baal-pectoral-sun" allowOverlap>
        <Torus major_radius={0.17} minor_radius={0.028} />
        {GOLD_DARK}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP + 2.14, 0)} name="baal-collar" allowOverlap>
        <Cylinder radius={0.3} half_height={0.05} />
        {BRONZE}
      </Mesh3d>
      <Mesh3d transform={at(0, PLINTH_TOP + 2.04, 0)} name="baal-cowl" allowOverlap>
        <Cylinder radius={0.42} half_height={0.09} />
        {GOLD_DARK}
      </Mesh3d>

      {/* --- shoulders and jointed arms: shoulder, elbow, forearm, hand ------------------------------ */}
      {[-1, 1].map((side) => (
        <Mesh3d key={`baal-shoulder-${side}`} transform={at(side * 0.44, PLINTH_TOP + 2.02, 0).withScale([1.05, 0.85, 0.95])} name={`baal-shoulder-${side}`} allowOverlap>
          <Sphere radius={0.24} />
          {GOLD}
        </Mesh3d>
      ))}
      {[-1, 1].map((side) => (
        <Mesh3d
          key={`baal-upper-arm-${side}`}
          transform={at(side * 0.5, PLINTH_TOP + 1.62, 0.01).withRotation(Quat.fromEuler("XYZ", 0, 0, side * 0.12))}
          name={`baal-upper-arm-${side}`}
          allowOverlap
        >
          <Cylinder radius={0.115} half_height={0.23} />
          {GOLD}
        </Mesh3d>
      ))}
      {[-1, 1].map((side) => (
        <Mesh3d
          key={`baal-forearm-${side}`}
          transform={at(side * 0.54, PLINTH_TOP + 1.16, 0.16).withRotation(Quat.fromEuler("XYZ", -0.55, 0, side * 0.04))}
          name={`baal-forearm-${side}`}
          allowOverlap
        >
          <Cylinder radius={0.095} half_height={0.22} />
          {GOLD}
        </Mesh3d>
      ))}
      {[-1, 1].map((side) => (
        <Mesh3d
          key={`baal-elbow-${side}`}
          transform={at(side * 0.51, PLINTH_TOP + 1.38, 0.06)}
          name={`baal-elbow-${side}`}
          allowOverlap
        >
          <Sphere radius={0.12} />
          {GOLD_DARK}
        </Mesh3d>
      ))}
      {[-1, 1].map((side) => (
        <Mesh3d
          key={`baal-hand-${side}`}
          transform={at(side * 0.56, PLINTH_TOP + 0.9, 0.36).withRotation(Quat.fromEuler("XYZ", -0.35, side * 0.2, 0))}
          name={`baal-hand-${side}`}
          allowOverlap
        >
          <Cuboid half_size={[0.085, 0.13, 0.055]} />
          {GOLD_BRIGHT}
        </Mesh3d>
      ))}

      {/* --- the neck and the head ---------------------------------------------------------------- */}
      <Mesh3d transform={at(0, NECK - 0.1, 0.02)} name="baal-neck" allowOverlap>
        <Cylinder radius={0.15} half_height={0.13} />
        {GOLD}
      </Mesh3d>
      {/* the skull, wider at the jaw than a ball, and the planes of a face over it */}
      <Mesh3d transform={headPoint(0, NECK + 0.28, 0).withScale([0.3, 0.34, 0.3])} name="baal-skull" allowOverlap>
        <Sphere radius={1} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={headPoint(0, NECK + 0.17, 0.06).withScale([0.25, 0.22, 0.21])} name="baal-jaw" allowOverlap>
        <Sphere radius={1} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={headPoint(0, NECK + 0.36, 0.22).withRotation(Quat.fromEuler("XYZ", -0.12, 0, 0)).withScale([0.26, 0.045, 0.09])} name="baal-brow" allowOverlap>
        <Cuboid half_size={[1, 1, 1]} />
        {GOLD_BRIGHT}
      </Mesh3d>
      {[-1, 1].map((side) => (
        <Mesh3d key={`baal-cheek-${side}`} transform={headPoint(side * 0.16, NECK + 0.24, 0.2).withScale([0.09, 0.08, 0.07])} name={`baal-cheek-${side}`} allowOverlap>
          <Sphere radius={1} />
          {GOLD}
        </Mesh3d>
      ))}
      {/* sockets: the eyes sit in shadow whatever the beam does */}
      {[-1, 1].map((side) => (
        <Mesh3d key={`baal-socket-${side}`} transform={headPoint(side * 0.105, NECK + 0.31, 0.245).withScale([0.062, 0.045, 0.03])} name={`baal-socket-${side}`} allowOverlap>
          <Sphere radius={1} />
          {GOLD_DARK}
        </Mesh3d>
      ))}
      <Mesh3d transform={headPoint(0, NECK + 0.26, 0.28).withRotation(Quat.fromEuler("XYZ", -1.35, 0, 0))} name="baal-nose" allowOverlap>
        <Cone radius={0.045} height={0.17} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={headPoint(0, NECK + 0.3, 0.26).withScale([0.03, 0.055, 0.02])} name="baal-nose-bridge" allowOverlap>
        <Cuboid half_size={[1, 1, 1]} />
        {GOLD_BRIGHT}
      </Mesh3d>
      {/* the mouth: a recess with a lip over it */}
      <Mesh3d transform={headPoint(0, NECK + 0.14, 0.27).withScale([0.09, 0.022, 0.02])} name="baal-mouth" allowOverlap>
        <Cuboid half_size={[1, 1, 1]} />
        {GOLD_DARK}
      </Mesh3d>
      <Mesh3d transform={headPoint(0, NECK + 0.165, 0.285).withScale([0.085, 0.012, 0.016])} name="baal-lip" allowOverlap>
        <Cuboid half_size={[1, 1, 1]} />
        {GOLD_DARK}
      </Mesh3d>
      <Mesh3d transform={headPoint(0, NECK + 0.09, 0.25).withScale([0.075, 0.03, 0.03])} name="baal-chin" allowOverlap>
        <Sphere radius={1} />
        {GOLD}
      </Mesh3d>
      {[-1, 1].map((side) => (
        <Mesh3d key={`baal-ear-${side}`} transform={headPoint(side * 0.29, NECK + 0.28, 0.02).withScale([0.03, 0.07, 0.045])} name={`baal-ear-${side}`} allowOverlap>
          <Sphere radius={1} />
          {GOLD_DARK}
        </Mesh3d>
      ))}

      {/* --- the crown: three tiers, and the sun behind the head ----------------------------------- */}
      <Mesh3d transform={headPoint(0, NECK + 0.66, 0)} name="baal-crown-1" allowOverlap>
        <Cylinder radius={0.24} half_height={0.055} />
        {GOLD_BRIGHT}
      </Mesh3d>
      <Mesh3d transform={headPoint(0, NECK + 0.76, 0)} name="baal-crown-2" allowOverlap>
        <Cylinder radius={0.19} half_height={0.045} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={headPoint(0, NECK + 0.85, 0)} name="baal-crown-3" allowOverlap>
        <Cylinder radius={0.13} half_height={0.04} />
        {GOLD_BRIGHT}
      </Mesh3d>
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <Mesh3d
            key={`baal-crown-spike-${i}`}
            transform={headPoint(Math.sin(a) * 0.2, NECK + 0.72, Math.cos(a) * 0.2).withRotation(Quat.fromEuler("XYZ", 0, a, 0))}
            name={`baal-crown-spike-${i}`}
            allowOverlap
          >
            <Cone radius={0.04} height={0.22} />
            {GOLD_BRIGHT}
          </Mesh3d>
        );
      })}
      <Mesh3d transform={at(0, NECK + 0.3, -0.34).withRotation(Quat.fromEuler("XYZ", Math.PI / 2, 0, 0))} name="baal-sun-disk" allowOverlap>
        <Cylinder radius={0.68} half_height={0.03} />
        {HALO}
      </Mesh3d>
      <Mesh3d transform={at(0, NECK + 0.3, -0.32).withRotation(Quat.fromEuler("XYZ", Math.PI / 2, 0, 0))} name="baal-sun-rim" allowOverlap>
        <Torus major_radius={0.68} minor_radius={0.035} />
        {GOLD_BRIGHT}
      </Mesh3d>
      <Mesh3d transform={at(0, NECK + 0.3, -0.36).withRotation(Quat.fromEuler("XYZ", Math.PI / 2, 0, 0))} name="baal-sun-rim-inner" allowOverlap>
        <Torus major_radius={0.42} minor_radius={0.02} />
        {BRONZE}
      </Mesh3d>

      {/* --- the eyes: two embers, and the light they put on the face ------------------------------- */}
      {[-1, 1].map((side) => (
        <Mesh3d
          key={`baal-eye-${side}`}
          transform={headPoint(side * 0.105, NECK + 0.31, 0.275).withScale([0.05, 0.032, 0.025])}
          name={`baal-eye-${side}`}
          allowOverlap
        >
          <Sphere radius={1} />
          <StandardMaterial
            base_color="#ff9a52"
            emissive="#ff6a22"
            emissiveIntensity={4.2 * emberPulse}
            perceptual_roughness={0.7}
            reflectance={0}
          />
        </Mesh3d>
      ))}
      <PointLight transform={Transform.fromXyz(x, NECK + 0.3, z + 1.15)} intensity={380000 * emberPulse} color="#ff7c38" range={7} />
    </>
  );
}
