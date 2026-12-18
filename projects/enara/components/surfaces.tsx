// The surfaces every prop wears. Two sources, one rule: the map supplies the detail and the palette supplies the
// value. `bark`, `floor`, `rock` and `stone` are the Poly Haven scans the forest already uses; `gold`, `plaster`,
// `wood`, `cloth`, `tile` and `icon` are generated into assets/tex by tools/make-enara-textures.py, so they are
// licence-clean and tileable by construction. Nothing here is one flat colour.
import { staticFile } from "raea";
import { Affine2 } from "raea/math";
import { StandardMaterial } from "raea/pbr";

export type SurfaceSet = "bark" | "floor" | "rock" | "stone" | "gold" | "plaster" | "wood" | "cloth" | "tile" | "icon";

const map = (set: SurfaceSet, kind: "diff" | "nor" | "rough") =>
  set === "bark" || set === "floor" || set === "rock" || set === "stone"
    ? staticFile(`tex/${set}/${set}_${kind}.jpg`)
    : staticFile(`tex/${set}/${set}_${kind}.png`);

export interface SurfaceOptions {
  /** how many times the set repeats across the prop: one number, or across and up */
  tile?: number | [number, number];
  /** the value multiplier (the map is the colour; keep this near white and let the map read) */
  tint?: string;
  /** 0-1, multiplies the packing map's roughness; 1 trusts the map */
  roughness?: number;
  /** multiplies the packing map's metalness */
  metal?: number;
  /** how much of a mirror the surface keeps of its surroundings */
  reflectance?: number;
  /** a surface that is also a light: the Woman of Light's robe, a lit window */
  emissive?: string;
  emissiveIntensity?: number;
}

/** One textured PBR material: albedo, normal and a packed roughness/metalness map, always all three. */
export function surf(set: SurfaceSet, o: SurfaceOptions = {}) {
  const tile = o.tile ?? 1;
  const [u, v] = typeof tile === "number" ? [tile, tile] : tile;
  return (
    <StandardMaterial
      base_color={o.tint ?? "#ffffff"}
      base_color_texture={map(set, "diff")}
      normal_map_texture={map(set, "nor")}
      metallic_roughness_texture={map(set, "rough")}
      uv_transform={Affine2.fromScale([u, v])}
      perceptual_roughness={Math.min(1, Math.max(0, o.roughness ?? 1))}
      metallic={o.metal ?? 1}
      reflectance={o.reflectance ?? 0.02}
      emissive={o.emissive}
      emissiveIntensity={o.emissiveIntensity}
    />
  );
}

/** Tarnished cast gold — the idol's flesh. The map carries the patina and the hammer marks. */
export const GOLD = surf("gold", { tile: [7, 7], tint: "#fff3dc", metal: 0.42, reflectance: 0.1 });
/** The same gold where the hand and the weather have kept it bright: raised edges, the face's planes. */
export const GOLD_BRIGHT = surf("gold", { tile: [11, 11], tint: "#fff8e8", roughness: 0.72, metal: 0.5, reflectance: 0.14 });
/** Gold gone almost to bronze in the recesses. */
export const GOLD_DARK = surf("gold", { tile: [4, 4], tint: "#b39a78", roughness: 1, metal: 0.3, reflectance: 0.03 });

/** Lime-washed stone: the church's walls and its plinths. */
export const PLASTER = surf("plaster", { tile: [4, 3], tint: "#cfc9bc" });
export const PLASTER_IN = surf("plaster", { tile: [4, 3], tint: "#8e8a7e" });
/** The carved stone of a column, a step, an altar: the scanned set the forest already had. */
export const CARVED = surf("stone", { tile: [2, 2], tint: "#8d8779" });
/** A wall's shadow side, the mortar between flags. */
export const CARVED_DARK = surf("stone", { tile: [3, 3], tint: "#585349" });
/** Worn flagstones for a nave's floor. */
export const FLAGS = surf("tile", { tile: [7, 9], tint: "#cbc5b8" });
/** The same flags and lime wash inside, where the moon does not reach: the night is not lifted to see them. */
export const FLAGS_IN = surf("tile", { tile: [7, 9], tint: "#8b8579" });
/** Old timber: pews, doors, the iconostasis, the attic's boards. */
export const TIMBER = surf("wood", { tile: [3, 2], tint: "#c9bda8" });
/** Timber's lighter, worked face — a pew's seat, a table top. */
export const TIMBER_WORN = surf("wood", { tile: [5, 3], tint: "#ded2bc" });
/** Wool and linen: robes, vestments, the runner, a cloth on an altar. */
export const WOOL = surf("cloth", { tile: [3, 3], tint: "#b8b0a2" });
export const LINEN = surf("cloth", { tile: [4, 4], tint: "#d8d2c4" });
/** The painted panel of an icon: gold ground, a face, a robe. One picture, not a tiling. */
export const ICON = surf("icon", { tile: 1, tint: "#f0e6d2", metal: 0.5, reflectance: 0.05 });
/** Bronze fittings: capitals, candle cups, a cross, a door's studs. */
export const BRONZE = surf("gold", { tile: [5, 5], tint: "#a08668", roughness: 1, metal: 0.5, reflectance: 0.06 });
/** Iron: the bell, a bracket, the phone's body. */
export const IRON = surf("gold", { tile: [3, 3], tint: "#6f6a63", roughness: 1, metal: 0.55 });
/** Plaster in shadow, for the inside of a roof and the walls behind the iconostasis. */
export const SHADOW = surf("plaster", { tile: [4, 4], tint: "#6b665c" });
