// The silhouette cast: there is no rig and no animation in this engine, so a person is Godot's own two primitives —
// a cylinder for the body and a sphere for the head (npc.gd:46-65) — placed, yawed, and moved by a sine bob. At
// night, in fog, with the moon behind them, that is what a person reads as.
import type { ReactNode } from "react";
import { Cuboid, Cylinder, Instances, Sphere, type Instance } from "raea/3d";
import { Mesh3d } from "raea/mesh";
import { StandardMaterial } from "raea/pbr";
import { Quat, Transform } from "raea/transform";

/** Near-black, roughness 1: the moon draws the rim, the fog does the rest. */
export const INK = "#151310";

function skin(color: string): ReactNode {
  return <StandardMaterial base_color={color} perceptual_roughness={1} reflectance={0} />;
}

export interface FigureSpec {
  x: number;
  z: number;
  y?: number;
  /** metres, head to foot */
  height?: number;
  /** radians; the way the body faces */
  yaw?: number;
  /** how far the walk's bob has the body up or down this frame */
  bob?: number;
}

/** The two placements one body needs: its trunk and its head. */
export function parts(f: FigureSpec): { body: Instance; head: Instance } {
  const h = f.height ?? 1.75;
  const y = (f.y ?? 0) + (f.bob ?? 0);
  const yaw = f.yaw ?? 0;
  return {
    body: { position: [f.x, y + h * 0.42, f.z], rotation: [0, yaw, 0], scale: [1, h * 0.42, 1] },
    head: { position: [f.x, y + h * 0.885, f.z], rotation: [0, yaw, 0], scale: [h * 0.075, h * 0.075, h * 0.075] },
  };
}

/** Many bodies, two draws: a patrol, a queue, a street. */
export function Silhouettes({ at, color = INK }: { at: FigureSpec[]; color?: string }) {
  const bodies = at.map((f) => parts(f).body);
  const heads = at.map((f) => parts(f).head);
  return (
    <>
      <Instances at={bodies} shadow={false}>
        <Cylinder radius={0.28} half_height={2} />
        {skin(color)}
      </Instances>
      <Instances at={heads} shadow={false}>
        <Sphere radius={1} />
        {skin(color)}
      </Instances>
    </>
  );
}

export interface FigureProps extends FigureSpec {
  /** an arm out from the shoulder, in radians from hanging down — the beggar's palm, the thief's offer */
  arm?: number;
  /** kneeling: no pose exists without a rig, so the body is a little over half its height with the head low */
  kneel?: boolean;
  /** a stone on the back, for the haul road */
  load?: boolean;
  color?: string;
}

/** One person in the light, close enough to need an arm or a load. */
export function Figure({ arm, kneel, load, color = INK, height = 1.75, yaw = 0, x, z, y = 0, bob = 0 }: FigureProps) {
  const h = kneel ? height * 0.62 : height;
  const base = y + bob;
  const trunk = kneel ? h * 0.46 : h * 0.42;
  return (
    <>
      <Mesh3d transform={Transform.fromXyz(x, base + trunk, z).withRotation(Quat.fromEuler("XYZ", 0, yaw, 0)).withScale([1, trunk, 1])} name="figure-body" allowOverlap>
        <Cylinder radius={0.28} half_height={1} />
        {skin(color)}
      </Mesh3d>
      <Mesh3d transform={Transform.fromXyz(x, base + h * 0.885, z).withRotation(Quat.fromEuler("XYZ", 0, yaw, 0)).withScale([h * 0.075, h * 0.075, h * 0.075])} name="figure-head" allowOverlap>
        <Sphere radius={1} />
        {skin(color)}
      </Mesh3d>
      {arm !== undefined && (
        <Mesh3d
          transform={Transform.fromXyz(x + Math.sin(yaw) * 0.16 + Math.cos(yaw) * 0.18, base + h * 0.62, z + Math.cos(yaw) * 0.16 - Math.sin(yaw) * 0.18)
            .withRotation(Quat.fromEuler("YXZ", yaw, arm, 0))
            .withScale([1, h * 0.22, 1])}
          name="figure-arm" allowOverlap
        >
          <Cylinder radius={0.055} half_height={1} />
          {skin(color)}
        </Mesh3d>
      )}
      {load && (
        <Mesh3d transform={Transform.fromXyz(x - Math.sin(yaw) * 0.34, base + h * 0.72, z - Math.cos(yaw) * 0.34).withRotation(Quat.fromEuler("XYZ", 0, yaw, 0))} name="figure-load" allowOverlap>
          <Cuboid half_size={[0.26, 0.2, 0.16]} />
          <StandardMaterial base_color="#4b4740" perceptual_roughness={0.98} reflectance={0} />
        </Mesh3d>
      )}
    </>
  );
}
