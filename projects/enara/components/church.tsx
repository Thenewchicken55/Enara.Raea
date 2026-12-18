// The church at the end of Path 1, outside and in. Massing, position and metres are exactly the ones the composition
// already walks and looks at — only what it is made of has changed: lime-washed walls, a stone plinth course, columns
// with bases and capitals, arches, a ribbed ceiling, a timber iconostasis with painted icons, pews with legs and backs,
// flagstones worn in the middle, and candles that actually light the room (each with a warm point light and a flicker).
// Every solid carries an albedo, a normal and a packed roughness map from components/surfaces.
import { Fragment, type ReactNode } from "react";
import { Cone, Cuboid, Cylinder, Instances, Sphere, Torus, type Instance } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { PointLight, SpotLight } from "raea/light";
import { Quat, Transform } from "raea/transform";
import {
  BRONZE,
  CARVED,
  CARVED_DARK,
  FLAGS,
  GOLD,
  GOLD_BRIGHT,
  ICON,
  IRON,
  LINEN,
  PLASTER,
  PLASTER_IN,
  FLAGS_IN,
  SHADOW,
  TIMBER,
  TIMBER_WORN,
  WOOL,
} from "./surfaces";
import { breathe } from "./night-light";

/** A flame: the one thing in the building that is not a surface but a light. */
const FLAME = <StandardMaterial base_color="#ffd08a" emissive="#ff9a3c" emissiveIntensity={3.4} perceptual_roughness={0.6} reflectance={0} />;
const WAX = <StandardMaterial base_color="#f0e2c2" emissive="#8a5a28" emissiveIntensity={0.35} perceptual_roughness={0.85} reflectance={0} />;
const GLASS = <StandardMaterial base_color="#2b3d55" emissive="#4a6a94" emissiveIntensity={0.5} perceptual_roughness={0.55} reflectance={0.06} />;
const GLOW = <StandardMaterial base_color="#ffe3ad" emissive="#ffb964" emissiveIntensity={2.6} perceptual_roughness={0.7} reflectance={0} />;

function Block({
  name,
  x,
  y,
  z,
  size,
  material,
  rotation = 0,
  tilt = 0,
}: {
  name: string;
  x: number;
  y: number;
  z: number;
  size: [number, number, number];
  material: ReactNode;
  rotation?: number;
  tilt?: number;
}) {
  return (
    <Mesh3d
      transform={Transform.fromXyz(x, y, z).withRotation(Quat.fromEuler("XYZ", tilt, rotation, 0))}
      name={name}
      allowOverlap
    >
      <Cuboid half_size={size} />
      {material}
    </Mesh3d>
  );
}

/** A ring of small blocks: the arch over a door, a window's head, the ribs under a ceiling. */
function arch(centre: [number, number, number], radius: number, count: number, size: [number, number, number], sideways: boolean): Instance[] {
  const out: Instance[] = [];
  for (let i = 0; i < count; i++) {
    const a = Math.PI * (i + 0.5) / count;
    const dx = Math.cos(a) * radius;
    const dy = Math.sin(a) * radius;
    if (sideways) {
      // an arch in the y-z plane: a tunnel seen down the nave
      out.push({ position: [centre[0], centre[1] + dy, centre[2] + dx], rotation: [a, 0, 0], scale: size });
    } else {
      // an arch in the x-y plane: a doorway or a window in a wall facing z
      out.push({ position: [centre[0] + dx, centre[1] + dy, centre[2]], rotation: [0, 0, a], scale: size });
    }
  }
  return out;
}

// ---- the exterior ------------------------------------------------------------------------------------------------

/** The church above the trees: a stone plinth, plastered walls, an arched door under a porch, a drum of windows and a
 *  dome with a cross that the mist catches. */
export function ChurchExterior({ frame }: { frame: number }) {
  const bell = 0.82 + 0.18 * Math.sin(frame / 42);
  const flame = breathe(frame, 210, 0.07);
  const doorway: Instance[] = arch([0, 5.0, -279.2], 1.52, 11, [0.24, 0.42, 0.36], false);
  const drumWindows: Instance[] = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return { position: [Math.sin(a) * 2.24, 9.05, -289 + Math.cos(a) * 2.24], rotation: [0, a, 0], scale: [0.34, 1.1, 0.12] };
  });
  const steps: Instance[] = Array.from({ length: 3 }, (_, i) => ({
    position: [0, 0.09 + i * 0.16, -276.0 - i * 0.55] as [number, number, number],
    scale: [4.2 - i * 0.35, 0.08, 0.6] as [number, number, number],
  }));

  return (
    <>
      {/* the plinth the whole building stands on */}
      <Block name="church-plinth" x={0} y={0.28} z={-289.8} size={[5.6, 0.28, 11.0]} material={CARVED_DARK} />
      <Block name="church-plinth-lip" x={0} y={0.52} z={-289.8} size={[5.75, 0.05, 11.15]} material={CARVED} />

      {/* the walls, with a stone base course and a cornice */}
      <Block name="church-side-left" x={-5.2} y={4.1} z={-290} size={[0.4, 3.6, 10.0]} material={PLASTER} />
      <Block name="church-side-right" x={5.2} y={4.1} z={-290} size={[0.4, 3.6, 10.0]} material={PLASTER} />
      <Block name="church-side-base-left" x={-5.22} y={1.02} z={-290} size={[0.46, 0.5, 10.0]} material={CARVED} />
      <Block name="church-side-base-right" x={5.22} y={1.02} z={-290} size={[0.46, 0.5, 10.0]} material={CARVED} />
      <Block name="church-rear-wall" x={0} y={4.1} z={-300.2} size={[5.2, 3.6, 0.4]} material={PLASTER} />
      <Block name="church-rear-base" x={0} y={1.02} z={-300.15} size={[5.2, 0.5, 0.5]} material={CARVED} />
      <Block name="church-cornice-left" x={-5.2} y={7.78} z={-290} size={[0.62, 0.12, 10.1]} material={CARVED} />
      <Block name="church-cornice-right" x={5.2} y={7.78} z={-290} size={[0.62, 0.12, 10.1]} material={CARVED} />
      <Block name="church-cornice-rear" x={0} y={7.78} z={-300.2} size={[5.35, 0.12, 0.62]} material={CARVED} />

      {/* the front: two piers, a doorway between them, and the arch over it */}
      <Block name="church-front-left" x={-3.3} y={3.2} z={-279.3} size={[2.3, 3.2, 0.62]} material={PLASTER} />
      <Block name="church-front-right" x={3.3} y={3.2} z={-279.3} size={[2.3, 3.2, 0.62]} material={PLASTER} />
      <Block name="church-front-left-base" x={-3.3} y={1.0} z={-279.28} size={[2.34, 0.5, 0.66]} material={CARVED} />
      <Block name="church-front-right-base" x={3.3} y={1.0} z={-279.28} size={[2.34, 0.5, 0.66]} material={CARVED} />
      <Block name="church-door-lintel" x={0} y={4.1} z={-279.3} size={[1.9, 0.22, 0.66]} material={PLASTER} />
      <Instances at={doorway} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {CARVED}
      </Instances>
      {/* the porch: two columns of the road's own stone, and a hood over them */}
      {[-1, 1].map((side) => (
        <Fragment key={`porch-${side}`}>
          <Block name={`porch-base-${side}`} x={side * 2.55} y={0.72} z={-277.6} size={[0.36, 0.06, 0.36]} material={CARVED} />
          <Mesh3d transform={Transform.fromXyz(side * 2.55, 0.95, -277.6)} name={`porch-plinth-${side}`} allowOverlap>
            <Cylinder radius={0.32} half_height={0.12} />
            {CARVED_DARK}
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(side * 2.55, 2.9, -277.6)} name={`porch-shaft-${side}`} allowOverlap>
            <Cylinder radius={0.24} half_height={1.9} />
            {PLASTER}
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(side * 2.55, 4.86, -277.6)} name={`porch-capital-${side}`} allowOverlap>
            <Cylinder radius={0.34} half_height={0.14} />
            {CARVED}
          </Mesh3d>
          <Block name={`porch-capital-block-${side}`} x={side * 2.55} y={5.06} z={-277.6} size={[0.4, 0.08, 0.4]} material={CARVED} />
        </Fragment>
      ))}
      <Block name="church-porch-hood" x={0} y={5.28} z={-277.9} size={[3.2, 0.14, 0.75]} material={CARVED} />
      <Block name="church-porch-hood-tile" x={0} y={5.46} z={-277.9} size={[3.35, 0.06, 0.85]} material={CARVED_DARK} />

      {/* the doors: two leaves of planked timber, iron studs, bronze hinges, a cross over the seam */}
      <Block name="church-door-shadow" x={0} y={2.5} z={-280.0} size={[1.0, 2.5, 0.1]} material={SHADOW} />
      <Block name="church-door-left" x={-1.02} y={2.45} z={-279.65} size={[0.98, 2.38, 0.12]} material={TIMBER} rotation={0.72} />
      <Block name="church-door-right" x={1.02} y={2.45} z={-279.65} size={[0.98, 2.38, 0.12]} material={TIMBER_WORN} rotation={-0.72} />
      <Block name="church-door-seam" x={0} y={2.46} z={-279.47} size={[0.035, 2.25, 0.03]} material={BRONZE} />
      <Block name="church-door-cross" x={0} y={4.45} z={-279.37} size={[0.09, 0.42, 0.03]} material={GOLD_BRIGHT} />
      <Block name="church-door-cross-arm" x={0} y={4.52} z={-279.37} size={[0.3, 0.05, 0.03]} material={GOLD_BRIGHT} />
      {[-0.52, -0.2, 0.2, 0.52].map((x) => (
        <Fragment key={`stud-${x}`}>
          <Mesh3d transform={Transform.fromXyz(x, 1.5, -279.5)} name={`door-stud-${x}-a`} allowOverlap>
            <Sphere radius={0.035} />
            {BRONZE}
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(x, 3.3, -279.5)} name={`door-stud-${x}-b`} allowOverlap>
            <Sphere radius={0.035} />
            {BRONZE}
          </Mesh3d>
        </Fragment>
      ))}
      {[-1, 1].map((side) => (
        <Block key={`hinge-${side}`} name={`church-hinge-${side}`} x={side * 1.85} y={2.6} z={-279.5} size={[0.06, 0.34, 0.05]} material={BRONZE} />
      ))}

      {/* the roof: two pitches over the nave, a ridge, and the drum and dome over the crossing */}
      <Block name="church-roof-left" x={-2.5} y={7.85} z={-290} size={[3.45, 0.58, 11.15]} material={CARVED_DARK} rotation={-0.56} />
      <Block name="church-roof-right" x={2.5} y={7.85} z={-290} size={[3.45, 0.58, 11.15]} material={CARVED_DARK} rotation={0.56} />
      <Block name="church-roof-ridge" x={0} y={9.35} z={-290} size={[0.16, 0.1, 11.2]} material={BRONZE} />
      <Block name="church-gable-front" x={0} y={8.35} z={-279.1} size={[5.0, 1.3, 0.28]} material={PLASTER} />
      <Block name="church-gable-front-cross" x={0} y={8.6} z={-278.9} size={[0.05, 0.42, 0.03]} material={GOLD_BRIGHT} />

      {/* the drum: eight windows, a cornice, and the dome */}
      <Mesh3d transform={Transform.fromXyz(0, 9.0, -289)} name="church-drum" allowOverlap>
        <Cylinder radius={2.3} half_height={0.74} />
        {PLASTER}
      </Mesh3d>
      <Instances at={drumWindows} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {GLASS}
      </Instances>
      <Mesh3d transform={Transform.fromXyz(0, 9.78, -289)} name="church-drum-cornice" allowOverlap>
        <Cylinder radius={2.46} half_height={0.08} />
        {CARVED}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 10.5, -289).withScale([1.62, 0.86, 1.62])} name="church-dome" allowOverlap>
        <Sphere radius={1} />
        {CARVED_DARK}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 11.3, -289)} name="church-dome-collar" allowOverlap>
        <Cylinder radius={0.34} half_height={0.1} />
        {BRONZE}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 11.75, -289)} name="church-cross-stem" allowOverlap>
        <Cylinder radius={0.055} half_height={0.42} />
        {GOLD_BRIGHT}
      </Mesh3d>
      <Block name="church-cross-top" x={0} y={11.94} z={-289} size={[0.3, 0.045, 0.05]} material={GOLD_BRIGHT} />
      <Block name="church-cross-lower" x={0} y={11.66} z={-289} size={[0.22, 0.04, 0.05]} material={GOLD_BRIGHT} />

      {/* side windows: an arched head over a glazed light, with a stone sill */}
      {[-1, 1].map((side) => (
        <Fragment key={`church-window-${side}`}>
          <Block name={`church-window-sill-${side}`} x={side * 4.86} y={2.7} z={-285} size={[0.16, 0.09, 1.05]} material={CARVED} />
          <Block name={`church-window-glass-${side}`} x={side * 4.72} y={4.0} z={-285} size={[0.03, 1.05, 0.62]} material={GLASS} />
          <Instances at={arch([side * 4.86, 5.1, -285], 0.62, 7, [0.12, 0.16, 0.16], false)} shadow={false}>
            <Cuboid half_size={[0.5, 0.5, 0.5]} />
            {CARVED}
          </Instances>
          <Block name={`church-window-jamb-a-${side}`} x={side * 4.86} y={4.0} z={-285.62} size={[0.14, 1.05, 0.09]} material={CARVED} />
          <Block name={`church-window-jamb-b-${side}`} x={side * 4.86} y={4.0} z={-284.38} size={[0.14, 1.05, 0.09]} material={CARVED} />
        </Fragment>
      ))}

      {/* the door's warmth on the paving, and the two lanterns over the porch */}
      <Block name="church-threshold-light" x={0} y={0.62} z={-280.4} size={[1.1, 0.02, 1.0]} material={GLOW} />
      {[-1, 1].map((side) => (
        <Fragment key={`lantern-${side}`}>
          <Block name={`lantern-bracket-${side}`} x={side * 2.2} y={5.9} z={-278.0} size={[0.06, 0.06, 0.34]} material={IRON} />
          <Mesh3d transform={Transform.fromXyz(side * 2.2, 5.62, -277.72).withScale([flame, flame, flame])} name={`lantern-${side}`} allowOverlap>
            <Sphere radius={0.14} />
            {FLAME}
          </Mesh3d>
        </Fragment>
      ))}
      <PointLight transform={Transform.fromXyz(0, 3.4, -277.4)} intensity={165000} color="#f2b878" range={12} />
      <PointLight transform={Transform.fromXyz(0, 10.4, -289)} intensity={38000} color="#9fb6dd" range={9} />
      <Instances at={steps} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {CARVED}
      </Instances>
      <Mesh3d transform={Transform.fromXyz(0, 6.0, -279.0).withScale([bell, bell, bell])} name="church-entry-icon" allowOverlap>
        <Torus major_radius={0.22} minor_radius={0.04} />
        {GOLD_BRIGHT}
      </Mesh3d>
    </>
  );
}


// ---- the interior ------------------------------------------------------------------------------------------------

/** The columns down both sides: a square plinth, a moulded base, a shaft and a capital, six a side. */
const COLUMN_Z = [-302, -306, -310, -314, -318, -322];
const COLUMN_X = 6.5;

function columnParts() {
  const plinths: Instance[] = [];
  const bases: Instance[] = [];
  const shafts: Instance[] = [];
  const capitals: Instance[] = [];
  const abaci: Instance[] = [];
  for (const x of [-COLUMN_X, COLUMN_X]) {
    for (const z of COLUMN_Z) {
      plinths.push({ position: [x, 0.08, z], scale: [0.62, 0.08, 0.62] });
      bases.push({ position: [x, 0.24, z], rotation: [0, 0, 0], scale: [0.42, 0.16, 0.42] });
      shafts.push({ position: [x, 3.5, z], scale: [0.3, 3.1, 0.3] });
      capitals.push({ position: [x, 6.68, z], scale: [0.44, 0.18, 0.44] });
      abaci.push({ position: [x, 6.94, z], scale: [0.5, 0.08, 0.5] });
    }
  }
  return { plinths, bases, shafts, capitals, abaci };
}

const COLUMNS = columnParts();
/** The arches between them, four bays a side, in the plane the nave is seen along. */
const NAVE_ARCHES: Instance[] = [-COLUMN_X, COLUMN_X].flatMap((x) =>
  COLUMN_Z.slice(0, -1).map((z) => arch([x, 6.98, z + 2], 1.86, 9, [0.26, 0.3, 0.34], true)).flat(),
);
/** The pews: seat, back, two legs and two end boards, six rows a side. */
const PEW_Z = [-316.8, -314.8, -312.8, -309.2, -307.2, -305.2];

function pewParts() {
  const seats: Instance[] = [];
  const backs: Instance[] = [];
  const legs: Instance[] = [];
  const ends: Instance[] = [];
  const kneelers: Instance[] = [];
  for (const x of [-4.5, 4.5]) {
    for (const z of PEW_Z) {
      seats.push({ position: [x, 0.44, z], scale: [2.3, 0.06, 0.42] });
      backs.push({ position: [x, 0.8, z - 0.3], rotation: [-0.1, 0, 0], scale: [2.3, 0.34, 0.05] });
      kneelers.push({ position: [x, 0.22, z + 0.42], scale: [2.2, 0.03, 0.16] });
      for (const dx of [-1.02, 1.02]) {
        legs.push({ position: [x + dx, 0.21, z], scale: [0.06, 0.21, 0.34] });
      }
      for (const dx of [-1.16, 1.16]) {
        ends.push({ position: [x + dx, 0.46, z - 0.02], scale: [0.045, 0.46, 0.44] });
      }
    }
  }
  return { seats, backs, legs, ends, kneelers };
}

const PEWS = pewParts();

/** The little icons on the screen: a gold kiosk, a painted panel, a halo. */
function smallIcon(x: number, y: number, z: number, w: number, h: number) {
  return (
    <Fragment key={`icon-${x}-${y}`}>
      <Block name={`kiosk-${x}-${y}`} x={x} y={y} z={z} size={[w / 2, h / 2, 0.06]} material={GOLD_BRIGHT} />
      <Block name={`panel-${x}-${y}`} x={x} y={y} z={z + 0.07} size={[w / 2 - 0.07, h / 2 - 0.07, 0.02]} material={ICON} />
      <Block name={`kiosk-sill-${x}-${y}`} x={x} y={y - h / 2 - 0.03} z={z + 0.02} size={[w / 2 + 0.04, 0.03, 0.08]} material={GOLD} />
    </Fragment>
  );
}

/** The empty nave: columns and arches, a ribbed ceiling, a timber iconostasis with the Icon of Christ, pews with
 *  legs and backs, candles that light the room, and the cold shaft from the open door. */
export function ChurchInterior({ frame, abbot = false }: { frame: number; abbot?: boolean }) {
  // the candles, sustained (light pass): a long breath each, no frame of the old 7-frame flicker
  const flameA = breathe(frame, 190, 0.05);
  const flameB = breathe(frame, 233, 0.06, 1.7);
  const flameC = breathe(frame, 271, 0.04, 3.1);
  const lampSwing = 0.03 * Math.sin(frame / 74);
  const motes: Instance[] = Array.from({ length: 34 }, (_, i) => {
    const t = (frame * (0.0006 + (i % 5) * 0.00018) + i * 0.37) % 1;
    const a = i * 2.399;
    return {
      position: [Math.cos(a) * (1.4 + (i % 7) * 0.5), 0.7 + t * 4.6, -300 + Math.sin(a) * (3 + (i % 5)) - t * 3],
      scale: [0.012, 0.012, 0.012] as [number, number, number],
    };
  });

  return (
    <>
      {/* the floor and the runner down the middle */}
      <Block name="nave-floor" x={0} y={-0.13} z={-311} size={[11, 0.13, 14]} material={FLAGS_IN} />
      <Block name="nave-runner" x={0} y={0.012} z={-310.5} size={[0.65, 0.012, 9.0]} material={WOOL} />
      <Block name="nave-step" x={0} y={0.08} z={-317.4} size={[4.6, 0.08, 0.7]} material={CARVED} />

      {/* the walls, their stone base course and their cornice */}
      <Block name="nave-left-wall" x={-11.0} y={4.0} z={-311} size={[0.28, 4.0, 14]} material={PLASTER_IN} />
      <Block name="nave-right-wall" x={11.0} y={4.0} z={-311} size={[0.28, 4.0, 14]} material={PLASTER_IN} />
      <Block name="nave-back-wall" x={0} y={4.0} z={-325} size={[11, 4.0, 0.28]} material={PLASTER_IN} />
      <Block name="nave-left-base" x={-10.9} y={0.62} z={-311} size={[0.34, 0.62, 14]} material={CARVED_DARK} />
      <Block name="nave-right-base" x={10.9} y={0.62} z={-311} size={[0.34, 0.62, 14]} material={CARVED_DARK} />
      <Block name="nave-back-base" x={0} y={0.62} z={-324.9} size={[11, 0.62, 0.34]} material={CARVED_DARK} />
      <Block name="nave-left-cornice" x={-10.85} y={7.72} z={-311} size={[0.42, 0.12, 14]} material={CARVED} />
      <Block name="nave-right-cornice" x={10.85} y={7.72} z={-311} size={[0.42, 0.12, 14]} material={CARVED} />
      <Block name="nave-back-cornice" x={0} y={7.72} z={-324.85} size={[11, 0.12, 0.42]} material={CARVED} />

      {/* the ceiling, its two long beams and its seven ribs */}
      <Block name="nave-ceiling" x={0} y={8.24} z={-311} size={[11, 0.12, 14]} material={SHADOW} />
      <Block name="nave-beam-left" x={-COLUMN_X} y={7.9} z={-311} size={[0.18, 0.22, 14]} material={TIMBER} />
      <Block name="nave-beam-right" x={COLUMN_X} y={7.9} z={-311} size={[0.18, 0.22, 14]} material={TIMBER} />
      {COLUMN_Z.map((z) => (
        <Block key={`nave-rib-${z}`} name={`nave-rib-${z}`} x={0} y={7.96} z={z} size={[COLUMN_X + 0.3, 0.14, 0.2]} material={TIMBER} />
      ))}

      {/* columns, arches, capitals */}
      <Instances at={COLUMNS.plinths} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {CARVED_DARK}
      </Instances>
      <Instances at={COLUMNS.bases} shadow={false}>
        <Cylinder radius={1} half_height={1} />
        {CARVED}
      </Instances>
      <Instances at={COLUMNS.shafts} shadow={false}>
        <Cylinder radius={1} half_height={1} />
        {PLASTER}
      </Instances>
      <Instances at={COLUMNS.capitals} shadow={false}>
        <Cylinder radius={1} half_height={1} />
        {CARVED}
      </Instances>
      <Instances at={COLUMNS.abaci} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {CARVED}
      </Instances>
      <Instances at={NAVE_ARCHES} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {CARVED}
      </Instances>

      {/* the pews */}
      <Instances at={PEWS.seats} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {TIMBER_WORN}
      </Instances>
      <Instances at={PEWS.backs} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {TIMBER}
      </Instances>
      <Instances at={PEWS.legs} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {TIMBER}
      </Instances>
      <Instances at={PEWS.ends} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {TIMBER_WORN}
      </Instances>
      <Instances at={PEWS.kneelers} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {WOOL}
      </Instances>

      {/* the iconostasis: timber uprights, a cornice, two tiers of small icons, and the Icon of Christ at the centre */}
      <Block name="iconostasis" x={0} y={3.55} z={-318.9} size={[8.2, 3.55, 0.16]} material={TIMBER} />
      <Block name="iconostasis-plinth" x={0} y={0.16} z={-318.86} size={[8.3, 0.16, 0.24]} material={CARVED_DARK} />
      <Block name="iconostasis-cornice" x={0} y={7.22} z={-318.84} size={[8.4, 0.14, 0.3]} material={TIMBER_WORN} />
      <Block name="iconostasis-cross" x={0} y={7.72} z={-318.8} size={[0.05, 0.4, 0.04]} material={GOLD_BRIGHT} />
      <Block name="iconostasis-cross-arm" x={0} y={7.82} z={-318.8} size={[0.26, 0.045, 0.04]} material={GOLD_BRIGHT} />
      {[-7.0, -4.7, -2.35, 2.35, 4.7, 7.0].map((x) => (
        <Fragment key={`iconostasis-post-${x}`}>
          <Block name={`iconostasis-post-${x}`} x={x} y={3.5} z={-318.66} size={[0.13, 3.3, 0.09]} material={TIMBER_WORN} />
          <Block name={`iconostasis-post-base-${x}`} x={x} y={0.42} z={-318.62} size={[0.19, 0.16, 0.13]} material={CARVED} />
          <Block name={`iconostasis-post-cap-${x}`} x={x} y={6.9} z={-318.62} size={[0.2, 0.1, 0.14]} material={CARVED} />
        </Fragment>
      ))}
      {smallIcon(-5.85, 4.6, -318.74, 1.15, 1.5)}
      {smallIcon(5.85, 4.6, -318.74, 1.15, 1.5)}
      {smallIcon(-3.5, 4.6, -318.74, 1.0, 1.35)}
      {smallIcon(3.5, 4.6, -318.74, 1.0, 1.35)}
      {smallIcon(-5.85, 2.4, -318.74, 1.1, 1.4)}
      {smallIcon(5.85, 2.4, -318.74, 1.1, 1.4)}

      {/* the royal doors, either side of the central kiosk */}
      {[-1, 1].map((side) => (
        <Fragment key={`royal-${side}`}>
          <Block name={`royal-door-${side}`} x={side * 1.6} y={1.9} z={-318.7} size={[1.15, 1.9, 0.06]} material={TIMBER_WORN} />
          <Block name={`royal-door-panel-${side}`} x={side * 1.6} y={1.9} z={-318.62} size={[0.95, 1.7, 0.02]} material={TIMBER} />
          <Block name={`royal-door-trim-${side}`} x={side * 0.55} y={1.9} z={-318.6} size={[0.03, 1.85, 0.04]} material={GOLD} />
        </Fragment>
      ))}

      {/* the Icon of Christ: a gold kiosk, the painted panel, a halo, and the lamp that hangs before it */}
      <Block name="icon-frame" x={0} y={3.05} z={-318.62} size={[0.86, 1.2, 0.07]} material={GOLD_BRIGHT} />
      <Block name="icon-frame-inner" x={0} y={3.05} z={-318.55} size={[0.76, 1.1, 0.03]} material={GOLD} />
      <Block name="icon-panel" x={0} y={3.05} z={-318.52} size={[0.71, 1.04, 0.02]} material={ICON} />
      <Mesh3d transform={Transform.fromXyz(0, 3.72, -318.46)} name="icon-halo" allowOverlap>
        <Torus major_radius={0.34} minor_radius={0.032} />
        {GOLD_BRIGHT}
      </Mesh3d>
      <Block name="icon-kiosk-roof" x={0} y={4.34} z={-318.58} size={[0.94, 0.1, 0.12]} material={GOLD_BRIGHT} />
      <Block name="icon-kiosk-foot" x={0} y={1.76} z={-318.58} size={[0.94, 0.09, 0.14]} material={GOLD_BRIGHT} />
      {[-1, 1].map((side) => (
        <Block key={`icon-kiosk-post-${side}`} name={`icon-kiosk-post-${side}`} x={side * 0.9} y={3.05} z={-318.6} size={[0.06, 1.32, 0.08]} material={GOLD_BRIGHT} />
      ))}
      {/* the votive lamp */}
      <Mesh3d transform={Transform.fromXyz(0.55 + lampSwing, 2.45, -317.9)} name="votive-chain" allowOverlap>
        <Cylinder radius={0.008} half_height={0.62} />
        {BRONZE}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0.55 + lampSwing, 1.82, -317.9)} name="votive-cup" allowOverlap>
        <Cylinder radius={0.075} half_height={0.06} />
        {GOLD}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0.55 + lampSwing, 1.92, -317.9).withScale([flameC, flameC, flameC])} name="votive-flame" allowOverlap>
        <Sphere radius={0.032} />
        {FLAME}
      </Mesh3d>

      {/* the altar behind the screen, its cloth, its cross and its two candles */}
      <Block name="altar-table" x={0} y={0.85} z={-320.3} size={[1.3, 0.85, 0.5]} material={CARVED} />
      <Block name="altar-cloth" x={0} y={1.74} z={-320.3} size={[1.38, 0.05, 0.56]} material={LINEN} />
      <Block name="altar-cloth-drop" x={0} y={1.45} z={-319.82} size={[1.3, 0.26, 0.015]} material={LINEN} />
      <Block name="altar-cross-stem" x={0} y={2.06} z={-320.5} size={[0.03, 0.28, 0.03]} material={GOLD_BRIGHT} />
      <Block name="altar-cross-arm" x={0} y={2.16} z={-320.5} size={[0.17, 0.03, 0.03]} material={GOLD_BRIGHT} />

      {/* the candles: two floor stands at the screen, two sconces on the walls */}
      {[-1.55, 1.55].map((x, i) => {
        const flame = i === 0 ? flameA : flameB;
        return (
          <Fragment key={`stand-${x}`}>
            <Mesh3d transform={Transform.fromXyz(x, 0.05, -317.2)} name={`stand-base-${x}`} allowOverlap>
              <Cylinder radius={0.26} half_height={0.05} />
              {BRONZE}
            </Mesh3d>
            <Mesh3d transform={Transform.fromXyz(x, 0.5, -317.2)} name={`stand-stem-${x}`} allowOverlap>
              <Cylinder radius={0.045} half_height={0.45} />
              {GOLD}
            </Mesh3d>
            <Mesh3d transform={Transform.fromXyz(x, 1.02, -317.2)} name={`stand-cup-${x}`} allowOverlap>
              <Cylinder radius={0.12} half_height={0.06} />
              {GOLD_BRIGHT}
            </Mesh3d>
            <Mesh3d transform={Transform.fromXyz(x, 1.18, -317.2)} name={`stand-wax-${x}`} allowOverlap>
              <Cylinder radius={0.038} half_height={0.11} />
              {WAX}
            </Mesh3d>
            <Mesh3d transform={Transform.fromXyz(x, 1.33, -317.2).withScale([flame * 0.9, flame * 1.25, flame * 0.9])} name={`stand-flame-${x}`} allowOverlap>
              <Sphere radius={0.042} />
              {FLAME}
            </Mesh3d>
            <PointLight transform={Transform.fromXyz(x, 1.42, -317.2)} intensity={16000 * flame} color="#ffb264" range={5.5} />
          </Fragment>
        );
      })}
      {[-8, 8].map((x, i) => (
        <Fragment key={`sconce-${x}`}>
          <Block name={`sconce-bracket-${x}`} x={x} y={2.2} z={-314} size={[0.14, 0.05, 0.24]} material={IRON} />
          <Mesh3d transform={Transform.fromXyz(x - Math.sign(x) * 0.16, 2.34, -314)} name={`sconce-cup-${x}`} allowOverlap>
            <Cylinder radius={0.07} half_height={0.04} />
            {BRONZE}
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(x - Math.sign(x) * 0.16, 2.47, -314)} name={`sconce-wax-${x}`} allowOverlap>
            <Cylinder radius={0.03} half_height={0.1} />
            {WAX}
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(x - Math.sign(x) * 0.16, 2.61, -314).withScale([flameC, flameC * 1.2, flameC])} name={`sconce-flame-${x}`} allowOverlap>
            <Sphere radius={0.036} />
            {FLAME}
          </Mesh3d>
          <PointLight transform={Transform.fromXyz(x - Math.sign(x) * 0.3, 2.7, -314)} intensity={9000 * flameC} color="#ffb060" range={4.5} />
        </Fragment>
      ))}

      {/* the cold shaft from the open door: a spot through the doorway and the flags it lights */}
      <SpotLight
        transform={Transform.fromXyz(0, 4.6, -281.2).lookingAt([0, 0, -292])}
        intensity={330000}
        color="#b9cbe8"
        range={16}
        outer_angle={0.4}
        inner_angle={0.12}
        radius={0.05}
      />
      <Block name="door-light-pool" x={0} y={0.02} z={-289} size={[2.0, 0.012, 3.2]} material={GLASS} />
      <PointLight transform={Transform.fromXyz(0, 6.2, -317.2)} intensity={120000} color="#f4c98c" range={15} />

      {/* dust in the light */}
      <Instances at={motes} shadow={false}>
        <Sphere radius={1} />
        {GLOW}
      </Instances>
      {abbot && <AbbotFigure frame={frame} />}
    </>
  );
}

function AbbotFigure({ frame }: { frame: number }) {
  const sway = 0.012 * Math.sin(frame / 50);
  const x = 2.2 + sway;
  const z = -314.0;
  return (
    <>
      {/* robe: a hem, a body and folds, then the hood and the beard */}
      <Mesh3d transform={Transform.fromXyz(x, 0.04, z)} name="abbot-hem" allowOverlap>
        <Cylinder radius={0.42} half_height={0.04} />
        {WOOL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 0.62, z)} name="abbot-robe" allowOverlap>
        <Cylinder radius={0.3} half_height={0.56} />
        {WOOL}
      </Mesh3d>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <Mesh3d
            key={`abbot-fold-${i}`}
            transform={Transform.fromXyz(x + Math.sin(a) * 0.3, 0.6, z + Math.cos(a) * 0.3).withRotation(Quat.fromEuler("XYZ", 0, a, 0))}
            name={`abbot-fold-${i}`}
            allowOverlap
          >
            <Cuboid half_size={[0.035, 0.53, 0.03]} />
            {WOOL}
          </Mesh3d>
        );
      })}
      <Mesh3d transform={Transform.fromXyz(x, 1.25, z + 0.02).withScale([1.12, 0.72, 0.86])} name="abbot-shoulders" allowOverlap>
        <Sphere radius={0.23} />
        {WOOL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.6, z + 0.04).withScale([0.82, 0.92, 0.78])} name="abbot-head" allowOverlap>
        <Sphere radius={0.17} />
        <StandardMaterial base_color="#8a6a50" perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.74, z + 0.01).withScale([0.9, 0.62, 0.86])} name="abbot-hood" allowOverlap>
        <Sphere radius={0.18} />
        {WOOL}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.46, z + 0.16).withRotation(Quat.fromEuler("XYZ", Math.PI, 0, 0)).withScale([0.44, 0.56, 0.44])} name="abbot-beard" allowOverlap>
        <Cone radius={0.14} height={0.3} />
        <StandardMaterial base_color="#b8ac96" perceptual_roughness={1} reflectance={0} />
      </Mesh3d>
      {[-0.052, 0.052].map((eye) => (
        <Mesh3d key={`abbot-eye-${eye}`} transform={Transform.fromXyz(x + eye, 1.61, z + 0.2).withScale([0.013, 0.011, 0.009])} name={`abbot-eye-${eye}`} allowOverlap>
          <Sphere radius={1} />
          <StandardMaterial base_color="#1a1512" perceptual_roughness={1} reflectance={0} />
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(x, 1.06, z + 0.26).withRotation(Quat.fromEuler("XYZ", 0, 0, 0))} name="abbot-cross" allowOverlap>
        <Cuboid half_size={[0.02, 0.09, 0.012]} />
        {GOLD_BRIGHT}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.09, z + 0.26)} name="abbot-cross-arm" allowOverlap>
        <Cuboid half_size={[0.055, 0.014, 0.012]} />
        {GOLD_BRIGHT}
      </Mesh3d>
    </>
  );
}

// ---- the room the night ends in -----------------------------------------------------------------------------------

/** The after-hours room: boards underfoot, plaster walls, a bed with a frame, and a table with bread, water and a
 *  telephone that still works. */
export function AidRoom({ frame }: { frame: number }) {
  const breath = breathe(frame, 168, 0.035);
  const lamp = breathe(frame, 204, 0.05);
  const boards: Instance[] = Array.from({ length: 22 }, (_, i) => ({
    position: [0, -0.06, -298.6 - i * 0.82] as [number, number, number],
    scale: [3.0, 0.05, 0.39] as [number, number, number],
  }));
  return (
    <>
      {/* the room's shell */}
      <Instances at={boards} shadow={false}>
        <Cuboid half_size={[0.5, 0.5, 0.5]} />
        {TIMBER_WORN}
      </Instances>
      <Block name="aid-room-left-wall" x={-6} y={3.3} z={-307} size={[0.18, 3.3, 9]} material={PLASTER_IN} />
      <Block name="aid-room-right-wall" x={6} y={3.3} z={-307} size={[0.18, 3.3, 9]} material={PLASTER_IN} />
      <Block name="aid-room-back-wall" x={0} y={3.3} z={-316} size={[6, 3.3, 0.18]} material={PLASTER_IN} />
      <Block name="aid-room-ceiling" x={0} y={6.7} z={-307} size={[6, 0.18, 9]} material={SHADOW} />
      <Block name="aid-room-base-left" x={-5.9} y={0.42} z={-307} size={[0.22, 0.42, 9]} material={CARVED_DARK} />
      <Block name="aid-room-base-right" x={5.9} y={0.42} z={-307} size={[0.22, 0.42, 9]} material={CARVED_DARK} />
      <Block name="aid-room-beam" x={0} y={6.3} z={-307} size={[6, 0.16, 0.2]} material={TIMBER} />

      {/* the window, and the small light it lets in */}
      <Block name="aid-window-frame" x={-5.86} y={3.3} z={-306} size={[0.08, 0.72, 0.55]} material={CARVED} />
      <Block name="aid-window-glass" x={-5.8} y={3.3} z={-306} size={[0.02, 0.62, 0.46]} material={GLASS} />
      <PointLight transform={Transform.fromXyz(-5.4, 3.3, -306)} intensity={15000} color="#93a9cc" range={6} />

      {/* the bed: four posts, a frame, a mattress, a blanket and a pillow */}
      <Block name="rest-bed-base" x={-3.2} y={0.3} z={-309.7} size={[0.66, 0.06, 1.4]} material={TIMBER} />
      {[[-0.62, -1.36], [0.62, -1.36], [-0.62, 1.36], [0.62, 1.36]].map(([dx, dz]) => (
        <Block key={`bed-post-${dx}-${dz}`} name={`bed-post-${dx}-${dz}`} x={-3.2 + dx} y={0.34} z={-309.7 + dz} size={[0.05, 0.34, 0.05]} material={TIMBER_WORN} />
      ))}
      <Block name="rest-bed-cover" x={-3.2} y={0.55} z={-309.7} size={[0.6, 0.07, 1.3]} material={LINEN} />
      <Block name="rest-blanket" x={-3.2} y={0.63} z={-309.95} size={[0.62, 0.03, 0.85]} material={WOOL} />
      <Block name="rest-pillow" x={-3.2} y={0.68} z={-308.62} size={[0.34, 0.06, 0.24]} material={LINEN} />

      {/* the counter the room keeps its few things on: bread, water, bandages, and the telephone */}
      <Block name="rest-table" x={1.6} y={0.51} z={-306.4} size={[2.2, 0.05, 0.36]} material={TIMBER_WORN} />
      <Block name="rest-table-front" x={1.6} y={0.74} z={-306.02} size={[2.2, 0.22, 0.03]} material={TIMBER} />
      {[[-1.9, -0.3], [1.9, -0.3], [-1.9, 0.3], [1.9, 0.3]].map(([dx, dz]) => (
        <Block key={`table-leg-${dx}-${dz}`} name={`table-leg-${dx}-${dz}`} x={1.6 + dx} y={0.24} z={-306.4 + dz} size={[0.045, 0.24, 0.045]} material={TIMBER} />
      ))}
      <Mesh3d transform={Transform.fromXyz(0.55, 0.62, -306.28).withScale([1.15 * breath, 0.85 * breath, 1.0])} name="aid-bread" allowOverlap>
        <Sphere radius={0.19} />
        <StandardMaterial base_color="#b98547" perceptual_roughness={0.9} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(1.0, 0.64, -306.28)} name="aid-water" allowOverlap>
        <Cylinder radius={0.085} half_height={0.11} />
        <StandardMaterial base_color="#b8d0cf" metallic={0.1} perceptual_roughness={0.28} reflectance={0.12} />
      </Mesh3d>
      <Block name="aid-bandages" x={1.32} y={0.58} z={-306.5} size={[0.12, 0.06, 0.1]} material={LINEN} />

      {/* the telephone on its own tall stand by the wall: a body, a dial, a receiver on its cradle, a lamp over it */}
      <Block name="telephone-table" x={3.35} y={0.56} z={-308.5} size={[0.34, 0.56, 0.27]} material={TIMBER} />
      <Block name="telephone-table-top" x={3.35} y={1.13} z={-308.5} size={[0.4, 0.03, 0.32]} material={TIMBER_WORN} />
      <Block name="telephone-table-shelf" x={3.35} y={0.72} z={-308.5} size={[0.34, 0.02, 0.27]} material={TIMBER_WORN} />
      <Mesh3d transform={Transform.fromXyz(3.35, 1.22, -308.5)} name="telephone-base" allowOverlap>
        <Cuboid half_size={[0.21, 0.07, 0.16]} />
        {IRON}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(3.35, 1.3, -308.5)} name="telephone-dial" allowOverlap>
        <Torus major_radius={0.085} minor_radius={0.018} />
        {BRONZE}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(3.35, 1.46, -308.5).withRotation(Quat.fromEuler("XYZ", 0, 0, Math.PI / 2))} name="telephone-receiver" allowOverlap>
        <Cylinder radius={0.036} half_height={0.19} />
        {IRON}
      </Mesh3d>
      {[-0.18, 0.18].map((x) => (
        <Mesh3d key={`telephone-earpiece-${x}`} transform={Transform.fromXyz(3.35 + x, 1.46, -308.5).withScale([0.06, 0.065, 0.055])} name={`telephone-earpiece-${x}`} allowOverlap>
          <Sphere radius={1} />
          {IRON}
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(3.35, 1.62, -308.5).withScale([0.022, 0.022, 0.022])} name="telephone-light" allowOverlap>
        <Sphere radius={1} />
        {GLOW}
      </Mesh3d>
      <Block name="telephone-cable" x={3.35} y={1.05} z={-308.72} size={[0.012, 0.18, 0.012]} material={IRON} />

      {/* the lantern, and the pool it puts on the boards */}
      <Mesh3d transform={Transform.fromXyz(0, 4.9, -313.6)} name="aid-lantern-chain" allowOverlap>
        <Cylinder radius={0.008} half_height={0.75} />
        {BRONZE}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 4.08, -313.6).withScale([1, 1.3, 1])} name="aid-lantern-body" allowOverlap>
        <Cylinder radius={0.09} half_height={0.1} />
        {BRONZE}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 4.08, -313.6).withScale([lamp, lamp, lamp])} name="aid-lantern" allowOverlap>
        <Sphere radius={0.075} />
        {FLAME}
      </Mesh3d>
      <PointLight transform={Transform.fromXyz(0, 4.0, -313.4)} intensity={38000 * lamp} color="#edc587" range={11} />
    </>
  );
}
