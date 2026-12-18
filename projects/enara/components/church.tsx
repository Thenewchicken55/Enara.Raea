import { Fragment, type ReactNode } from "react";
import { Cone, Cuboid, Cylinder, Sphere, Torus } from "raea/3d";
import { StandardMaterial } from "raea/pbr";
import { Mesh3d } from "raea/mesh";
import { PointLight } from "raea/light";
import { Quat, Transform } from "raea/transform";

const stone = <StandardMaterial base_color="#777267" perceptual_roughness={0.96} reflectance={0.02} />;
const shadowStone = <StandardMaterial base_color="#343432" perceptual_roughness={1} reflectance={0} />;
const roof = <StandardMaterial base_color="#343c3c" metallic={0.08} perceptual_roughness={0.85} reflectance={0.02} />;
const bronze = <StandardMaterial base_color="#8a6635" metallic={0.28} perceptual_roughness={0.6} reflectance={0.06} />;
const churchLight = <StandardMaterial base_color="#e4c27c" emissive="#a56d2e" perceptual_roughness={0.68} reflectance={0.02} />;
const wood = <StandardMaterial base_color="#47382b" perceptual_roughness={0.9} reflectance={0.02} />;
const warmWood = <StandardMaterial base_color="#604832" perceptual_roughness={0.86} reflectance={0.04} />;
const iconGold = <StandardMaterial base_color="#c49a4d" metallic={0.16} perceptual_roughness={0.64} reflectance={0.08} />;
const iconBlue = <StandardMaterial base_color="#182d43" metallic={0.04} perceptual_roughness={0.86} reflectance={0.02} />;
const candle = <StandardMaterial base_color="#ffca70" emissive="#ef8f3c" perceptual_roughness={0.5} reflectance={0} />;
const linen = <StandardMaterial base_color="#c9b99b" perceptual_roughness={1} reflectance={0} />;
const bread = <StandardMaterial base_color="#b37a3e" perceptual_roughness={0.94} reflectance={0} />;
const phone = <StandardMaterial base_color="#17191b" metallic={0.1} perceptual_roughness={0.55} reflectance={0.06} />;
const abbotRobe = <StandardMaterial base_color="#3f3025" perceptual_roughness={0.96} reflectance={0} />;
const abbotSkin = <StandardMaterial base_color="#80624b" perceptual_roughness={1} reflectance={0} />;
const abbotBeard = <StandardMaterial base_color="#b5a995" perceptual_roughness={1} reflectance={0} />;
const iconHair = <StandardMaterial base_color="#382c24" perceptual_roughness={1} reflectance={0} />;
const iconFace = <StandardMaterial base_color="#d0a980" perceptual_roughness={1} reflectance={0} />;
const iconRobe = <StandardMaterial base_color="#263950" perceptual_roughness={0.9} reflectance={0.02} />;
const runner = <StandardMaterial base_color="#4a292b" perceptual_roughness={0.96} reflectance={0} />;

function Block({ name, x, y, z, size, material, rotation = 0 }: { name: string; x: number; y: number; z: number; size: [number, number, number]; material: ReactNode; rotation?: number }) {
  return (
    <Mesh3d transform={Transform.fromXyz(x, y, z).withRotation(Quat.fromEuler("XYZ", 0, rotation, 0))} name={name} allowOverlap>
      <Cuboid half_size={size} />
      {material}
    </Mesh3d>
  );
}

/** A small Orthodox church rising above the trees, warmly lit at the threshold. */
export function ChurchExterior({ frame }: { frame: number }) {
  const bell = 0.82 + 0.18 * Math.sin(frame / 42);
  return (
    <>
      <Block name="church-side-left" x={-5.2} y={3.7} z={-290} size={[0.4, 3.7, 10.0]} material={stone} />
      <Block name="church-side-right" x={5.2} y={3.7} z={-290} size={[0.4, 3.7, 10.0]} material={stone} />
      <Block name="church-rear-wall" x={0} y={3.7} z={-300.2} size={[5.2, 3.7, 0.4]} material={stone} />
      <Block name="church-front-left" x={-3.3} y={3.2} z={-279.3} size={[2.3, 3.2, 0.62]} material={stone} />
      <Block name="church-front-right" x={3.3} y={3.2} z={-279.3} size={[2.3, 3.2, 0.62]} material={stone} />
      <Block name="church-door-lintel" x={0} y={6.1} z={-279.3} size={[5.85, 0.34, 0.74]} material={stone} />
      <Block name="church-door-shadow" x={0} y={2.55} z={-280.0} size={[1.0, 2.55, 0.1]} material={shadowStone} />
      <Block name="church-door-left" x={-1.02} y={2.45} z={-279.65} size={[0.98, 2.38, 0.12]} material={wood} rotation={0.72} />
      <Block name="church-door-right" x={1.02} y={2.45} z={-279.65} size={[0.98, 2.38, 0.12]} material={warmWood} rotation={-0.72} />
      <Block name="church-door-seam" x={0} y={2.46} z={-279.47} size={[0.035, 2.25, 0.03]} material={bronze} />
      <Block name="church-door-cross" x={0} y={4.45} z={-279.37} size={[0.16, 0.55, 0.04]} material={bronze} />
      <Block name="church-door-cross-arm" x={0} y={4.56} z={-279.37} size={[0.39, 0.055, 0.04]} material={bronze} />
      <Block name="church-roof-left" x={-2.5} y={7.85} z={-290} size={[3.45, 0.58, 11.15]} material={roof} rotation={-0.56} />
      <Block name="church-roof-right" x={2.5} y={7.85} z={-290} size={[3.45, 0.58, 11.15]} material={roof} rotation={0.56} />
      {[-4.8, 4.8].map((x) => (
        <Block key={`church-pilaster-${x}`} name={`church-pilaster-${x}`} x={x} y={3.8} z={-278.75} size={[0.22, 3.75, 0.34]} material={bronze} />
      ))}
      <Mesh3d transform={Transform.fromXyz(0, 9.0, -289)} name="church-drum" allowOverlap>
        <Cylinder radius={2.3} half_height={0.74} />
        {stone}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 9.98, -289).withScale([1.6, 0.78, 1.6])} name="church-dome" allowOverlap>
        <Sphere radius={1} />
        {roof}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 11.55, -289)} name="church-cross-stem" allowOverlap>
        <Cylinder radius={0.075} half_height={0.73} />
        {churchLight}
      </Mesh3d>
      <Block name="church-cross-top" x={0} y={11.9} z={-289} size={[0.43, 0.07, 0.07]} material={churchLight} />
      <Block name="church-cross-lower" x={0} y={11.55} z={-289} size={[0.32, 0.06, 0.07]} material={churchLight} />
      {[-1, 1].map((side) => (
        <Fragment key={`church-window-${side}`}>
          <Block name={`church-window-frame-${side}`} x={side * 4.75} y={4.0} z={-285} size={[0.09, 1.25, 0.95]} material={bronze} />
          <Block name={`church-window-glass-${side}`} x={side * 4.63} y={4.0} z={-285} size={[0.035, 1.08, 0.78]} material={<StandardMaterial base_color="#263950" emissive="#344961" perceptual_roughness={0.7} reflectance={0} />} />
        </Fragment>
      ))}
      <Block name="church-entrance-warmth" x={0} y={2.55} z={-280.1} size={[0.16, 0.67, 0.035]} material={<StandardMaterial base_color="#ba8b52" emissive="#6b4020" perceptual_roughness={1} reflectance={0} />} />
      <Block name="church-door-frame-left" x={-2.22} y={2.5} z={-279.2} size={[0.24, 2.6, 0.32]} material={bronze} />
      <Block name="church-door-frame-right" x={2.22} y={2.5} z={-279.2} size={[0.24, 2.6, 0.32]} material={bronze} />
      <Block name="church-door-frame-top" x={0} y={5.22} z={-279.2} size={[2.42, 0.22, 0.32]} material={bronze} />
      <Mesh3d transform={Transform.fromXyz(-2.8, 6.35, -278.3).withScale([0.18, 0.18, 0.18])} name="church-lantern-left" allowOverlap>
        <Sphere radius={1} />
        <StandardMaterial base_color="#ffd598" emissive="#f2a854" perceptual_roughness={0.6} reflectance={0} />
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(2.8, 6.35, -278.3).withScale([0.18, 0.18, 0.18])} name="church-lantern-right" allowOverlap>
        <Sphere radius={1} />
        <StandardMaterial base_color="#ffd598" emissive="#f2a854" perceptual_roughness={0.6} reflectance={0} />
      </Mesh3d>
      <Block name="church-step-one" x={0} y={0.1} z={-276.5} size={[3.7, 0.1, 0.72]} material={stone} />
      <Block name="church-step-two" x={0} y={0.28} z={-277.35} size={[3.05, 0.18, 0.42]} material={stone} />
      <Mesh3d transform={Transform.fromXyz(0, 6.0, -279.0).withScale([bell, bell, bell])} name="church-entry-icon" allowOverlap>
        <Torus major_radius={0.22} minor_radius={0.04} />
        {iconGold}
      </Mesh3d>
    </>
  );
}

/** The empty nave, its candlelit iconostasis, and the small aid/telephone room. */
export function ChurchInterior({ frame, abbot = false }: { frame: number; abbot?: boolean }) {
  const flame = 0.94 + 0.06 * Math.sin(frame / 8);
  return (
    <>
      <Block name="nave-floor" x={0} y={-0.13} z={-311} size={[11, 0.13, 14]} material={<StandardMaterial base_color="#514332" perceptual_roughness={0.94} reflectance={0.02} />} />
      <Block name="nave-runner" x={0} y={0.015} z={-310.5} size={[0.65, 0.015, 9.0]} material={runner} />
      <Block name="nave-left-wall" x={-11.0} y={4} z={-311} size={[0.22, 4, 14]} material={stone} />
      <Block name="nave-right-wall" x={11.0} y={4} z={-311} size={[0.22, 4, 14]} material={stone} />
      <Block name="nave-back-wall" x={0} y={4} z={-325} size={[11, 4, 0.22]} material={stone} />
      <Block name="nave-ceiling" x={0} y={8.0} z={-311} size={[11, 0.25, 14]} material={shadowStone} />
      {[-9.4, 9.4].map((x) => (
        <Fragment key={`nave-pillar-${x}`}>
          <Block name={`nave-pillar-${x}`} x={x} y={3.6} z={-310} size={[0.52, 3.6, 0.5]} material={stone} />
          <Block name={`nave-capital-${x}`} x={x} y={7.3} z={-310} size={[0.78, 0.16, 0.72]} material={bronze} />
        </Fragment>
      ))}
      {[-5.8, -3.8, -1.8, 1.8, 3.8, 5.8].map((z) => (
        <Fragment key={`pew-${z}`}>
          <Block name={`pew-left-${z}`} x={-4.5} y={0.58} z={z - 311} size={[2.4, 0.56, 0.36]} material={wood} />
          <Block name={`pew-left-back-${z}`} x={-4.5} y={1.22} z={z - 311 - 0.25} size={[2.4, 0.48, 0.13]} material={warmWood} />
          <Block name={`pew-right-${z}`} x={4.5} y={0.58} z={z - 311} size={[2.4, 0.56, 0.36]} material={wood} />
          <Block name={`pew-right-back-${z}`} x={4.5} y={1.22} z={z - 311 - 0.25} size={[2.4, 0.48, 0.13]} material={warmWood} />
        </Fragment>
      ))}
      <Block name="iconostasis" x={0} y={3.55} z={-318.9} size={[8.2, 3.55, 0.2]} material={wood} />
      {[-7.0, -4.7, -2.35, 0, 2.35, 4.7, 7.0].map((x) => (
        <Block key={`iconostasis-pillar-${x}`} name={`iconostasis-pillar-${x}`} x={x} y={3.8} z={-318.63} size={[0.12, 3.25, 0.065]} material={bronze} />
      ))}
      <Block name="icon-frame" x={0} y={3.05} z={-318.55} size={[1.7, 2.35, 0.12]} material={iconGold} />
      <Block name="icon-panel" x={0} y={3.05} z={-318.38} size={[1.42, 2.08, 0.08]} material={iconBlue} />
      <Mesh3d transform={Transform.fromXyz(0, 3.77, -318.18)} name="icon-halo" allowOverlap>
        <Torus major_radius={0.48} minor_radius={0.045} />
        {iconGold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 3.72, -318.11).withScale([0.32, 0.4, 0.28])} name="icon-hair" allowOverlap>
        <Sphere radius={1} />
        {iconHair}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 3.74, -317.8).withScale([0.34, 0.46, 0.3])} name="icon-face" allowOverlap>
        <Sphere radius={1} />
        {iconFace}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 3.43, -317.98).withRotation(Quat.fromEuler("XYZ", Math.PI, 0, 0)).withScale([0.42, 0.62, 0.18])} name="icon-beard" allowOverlap>
        <Cone radius={0.16} height={0.38} />
        {iconHair}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 2.47, -318.18)} name="icon-robe" allowOverlap>
        <Cone radius={0.52} height={1.3} />
        {iconRobe}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 2.65, -317.85)} name="icon-robe-cross" allowOverlap>
        <Cuboid half_size={[0.055, 0.3, 0.018]} />
        {iconGold}
      </Mesh3d>
      {[-0.1, 0.1].map((x) => (
        <Mesh3d key={`icon-eye-${x}`} transform={Transform.fromXyz(x, 3.78, -317.49).withScale([0.025, 0.018, 0.018])} name={`icon-eye-${x}`} allowOverlap>
          <Sphere radius={1} />
          {iconHair}
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(0, 5.42, -318.4)} name="icon-cross-stem" allowOverlap>
        <Cylinder radius={0.07} half_height={0.45} />
        {iconGold}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 5.58, -318.4)} name="icon-cross-arm" allowOverlap>
        <Cylinder radius={0.055} half_height={0.29} />
        {iconGold}
      </Mesh3d>
      <Block name="altar-table" x={0} y={0.85} z={-320.3} size={[2.6, 0.85, 1.0]} material={stone} />
      <Block name="altar-cloth" x={0} y={1.77} z={-320.3} size={[2.75, 0.09, 1.08]} material={linen} />
      {[-1.4, 1.4].map((x) => (
        <Fragment key={`nave-candle-${x}`}>
          <Mesh3d transform={Transform.fromXyz(x, 2.05, -319.25).withScale([flame, flame, flame])} name={`nave-candle-${x}`} allowOverlap>
            <Cylinder radius={0.11} half_height={0.28} />
            {candle}
          </Mesh3d>
          <Mesh3d transform={Transform.fromXyz(x, 2.45, -319.25).withScale([0.05 * flame, 0.12 * flame, 0.05 * flame])} name={`nave-flame-${x}`} allowOverlap>
            <Sphere radius={1} />
            {candle}
          </Mesh3d>
        </Fragment>
      ))}
      {[-6.8, -5.2, 5.2, 6.8].map((x) => (
        <Block key={`wall-candle-${x}`} name={`wall-candle-${x}`} x={x} y={2.15} z={-316.1} size={[0.09, 0.42, 0.09]} material={candle} />
      ))}
      <PointLight transform={Transform.fromXyz(0, 6.2, -317.2)} intensity={360000} color="#f4c98c" range={15} />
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
      <Mesh3d transform={Transform.fromXyz(x, 0.82, z)} name="abbot-robe" allowOverlap>
        <Cone radius={0.37} height={1.48} />
        {abbotRobe}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.48, z + 0.02).withScale([1.12, 0.75, 0.86])} name="abbot-shoulders" allowOverlap>
        <Sphere radius={0.23} />
        {abbotRobe}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.67, z + 0.06).withScale([0.8, 0.9, 0.75])} name="abbot-head" allowOverlap>
        <Sphere radius={0.18} />
        {abbotSkin}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.75, z + 0.01).withScale([0.85, 0.58, 0.8])} name="abbot-hair" allowOverlap>
        <Sphere radius={0.18} />
        {abbotBeard}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, 1.52, z + 0.19).withRotation(Quat.fromEuler("XYZ", Math.PI, 0, 0)).withScale([0.38, 0.54, 0.4])} name="abbot-beard" allowOverlap>
        <Cone radius={0.15} height={0.28} />
        {abbotBeard}
      </Mesh3d>
      {[-0.052, 0.052].map((eye) => (
        <Mesh3d key={`abbot-eye-${eye}`} transform={Transform.fromXyz(x + eye, 1.67, z + 0.215).withScale([0.014, 0.012, 0.01])} name={`abbot-eye-${eye}`} allowOverlap>
          <Sphere radius={1} />
          {phone}
        </Mesh3d>
      ))}
    </>
  );
}

/** A quiet after-hours room where the player rests and calls for help. */
export function AidRoom({ frame }: { frame: number }) {
  const breath = 0.95 + 0.05 * Math.sin(frame / 18);
  return (
    <>
      <Block name="aid-room-floor" x={0} y={-0.13} z={-307} size={[6, 0.13, 9]} material={<StandardMaterial base_color="#594936" perceptual_roughness={0.95} reflectance={0.01} />} />
      <Block name="aid-room-left-wall" x={-6} y={3.3} z={-307} size={[0.18, 3.3, 9]} material={stone} />
      <Block name="aid-room-right-wall" x={6} y={3.3} z={-307} size={[0.18, 3.3, 9]} material={stone} />
      <Block name="aid-room-back-wall" x={0} y={3.3} z={-316} size={[6, 3.3, 0.18]} material={stone} />
      <Block name="aid-room-ceiling" x={0} y={6.7} z={-307} size={[6, 0.18, 9]} material={shadowStone} />
      <Block name="rest-bed-base" x={-3.2} y={0.27} z={-309.7} size={[1.35, 0.27, 2.85]} material={wood} />
      <Block name="rest-bed-cover" x={-3.2} y={0.65} z={-309.7} size={[1.22, 0.14, 2.62]} material={linen} />
      <Block name="rest-pillow" x={-3.2} y={0.91} z={-307.45} size={[0.72, 0.12, 0.5]} material={linen} />
      <Block name="rest-table" x={0.6} y={0.58} z={-305.4} size={[1.0, 0.58, 0.66]} material={warmWood} />
      <Mesh3d transform={Transform.fromXyz(0.25, 1.3, -305.25).withScale([breath, breath, breath])} name="aid-bread" allowOverlap>
        <Sphere radius={0.38} />
        {bread}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0.95, 1.18, -305.25)} name="aid-water" allowOverlap>
        <Cylinder radius={0.17} half_height={0.4} />
        <StandardMaterial base_color="#b8d0cf" metallic={0.1} perceptual_roughness={0.32} reflectance={0.12} />
      </Mesh3d>
      <Block name="aid-bandages" x={0.95} y={1.43} z={-305.5} size={[0.22, 0.16, 0.28]} material={linen} />
      <Block name="telephone-table" x={3.35} y={0.54} z={-308.5} size={[0.78, 0.54, 0.58]} material={wood} />
      <Mesh3d transform={Transform.fromXyz(3.35, 1.23, -308.5)} name="telephone-base" allowOverlap>
        <Cuboid half_size={[0.38, 0.12, 0.3]} />
        {phone}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(3.35, 1.38, -308.5)} name="telephone-dial" allowOverlap>
        <Torus major_radius={0.15} minor_radius={0.028} />
        {bronze}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(3.35, 1.66, -308.5).withRotation(Quat.fromEuler("XYZ", 0, 0, Math.PI / 2))} name="telephone-receiver" allowOverlap>
        <Cylinder radius={0.065} half_height={0.34} />
        {phone}
      </Mesh3d>
      {[-0.32, 0.32].map((x) => (
        <Mesh3d key={`telephone-earpiece-${x}`} transform={Transform.fromXyz(3.35 + x, 1.66, -308.5).withScale([0.11, 0.13, 0.11])} name={`telephone-earpiece-${x}`} allowOverlap>
          <Sphere radius={1} />
          {phone}
        </Mesh3d>
      ))}
      <Mesh3d transform={Transform.fromXyz(3.35, 2.08, -308.5).withScale([0.05, 0.05, 0.05])} name="telephone-light" allowOverlap>
        <Sphere radius={1} />
        {candle}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(0, 5.0, -313.8).withScale([breath, breath, breath])} name="aid-room-lantern" allowOverlap>
        <Sphere radius={0.12} />
        {candle}
      </Mesh3d>
      <PointLight transform={Transform.fromXyz(0, 4.8, -313.5)} intensity={210000} color="#edc587" range={11} />
    </>
  );
}
