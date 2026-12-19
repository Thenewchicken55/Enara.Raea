// One night, graded rather than washed (Elia, 2026-12-18: "the game is too dark all around please make it lighter and
// get rid of the flashs light", then of the lift that answered her: "the brightness you added is like a smoky
// brightness … maybe icrease thhe contrast again"). The light is brighter than the night she first saw and darker in
// the shadows than the lift that followed it: a real black point, a bright point worth looking at, nothing between
// them left grey. Every lit beat sits at mean luma 0.15–0.20 with its darkest tenth at 0.05–0.08, and no light in the
// game jumps — a flame breathes on a six-second cycle and a beat's light arrives over 1.5 s or more.
import { gradeLook, type GradeProps } from "raea/post_process";

/** What every scene's ambient fill is multiplied by, and its key with it. The key carries most of the pass: light on
 *  the surfaces that face the moon reads as luminous, while the same light spread into ambient reads as fog. */
export const FILL = 0.8;
export const KEY = 10.0;

export function smooth01(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * smooth01(t);
}

/** 0 at `at`, 1 `frames` later, eased at both ends: how a scripted light change arrives (1.5 s by default). */
export function ramp(frame: number, at: number, frames = 90): number {
  return at < 0 ? 0 : smooth01((frame - at) / frames);
}

/** A flame's slow breath around 1 — six seconds round by default. Sustained glow, never a flicker. */
export function breathe(frame: number, period = 360, amp = 0.06, phase = 0): number {
  return 1 + amp * Math.sin((frame / period) * Math.PI * 2 + phase);
}

/** A light whose target the state machine steps, made to travel instead: the value follows `target` over `frames`
 *  whenever the target changes, and sits at it otherwise. Keyed per light, so two never share a ramp. */
const eases = new Map<string, { from: number; to: number; at: number; frames: number }>();
export function eased(key: string, target: number, frame: number, frames = 90): number {
  const e = eases.get(key);
  if (!e) {
    eases.set(key, { from: target, to: target, at: frame, frames });
    return target;
  }
  if (e.to !== target) {
    const from = e.from + (e.to - e.from) * smooth01((frame - e.at) / e.frames);
    eases.set(key, { from, to: target, at: frame, frames });
  }
  const n = eases.get(key)!;
  return n.from + (n.to - n.from) * smooth01((frame - n.at) / n.frames);
}

/** The grade every scene carries: a curve, not a lift. `lift` is the black point and nothing else — a tenth of a
 *  level off zero, so a shadow reads black without being a hole (at 0.02 the darkest decile sat at 0.17, which is the
 *  smoke Elia saw) — and `gamma` digs the toe under it, which is where the contrast comes from: Bevy applies the
 *  shadows section over the frame's shadows, and a night frame is nearly all shadows, so `lift` and `gamma` act on
 *  almost every pixel while `midtones` and `highlights` only move the few that reach them. A scene keeps its own
 *  temperature, saturation, exposure and vignette over it. */
export function litGrade(over: GradeProps = {}): GradeProps {
  const { shadows, midtones, highlights, ...rest } = over;
  return gradeLook("cinematic", {
    ...rest,
    exposure: rest.exposure ?? 0.4,
    shadows: { lift: 0.0032, gamma: 0.85, ...shadows },
    midtones: { contrast: 1.12, ...midtones },
    highlights: { gain: 1.06, ...highlights },
  });
}
