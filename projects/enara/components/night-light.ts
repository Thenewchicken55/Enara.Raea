// The light pass (Elia, 2026-12-18: "the game is too dark all around please make it lighter and get rid of the flashs
// light"). One night, lifted: every lit beat sits at mean luma 0.16–0.22 with its darkest tenth off the floor, and no
// light in the game jumps — a flame breathes on a six-second cycle and a beat's light arrives over 1.5 s or more.
import { gradeLook, type GradeProps } from "raea/post_process";

/** What every scene's ambient fill is multiplied by, and its key with it. The lift is mostly indirect, so the
 *  silhouettes survive it and the frame reads as one moonlit night rather than a grey one. */
export const FILL = 1.9;
export const KEY = 1.8;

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

/** The grade every scene carries after the lift: a third of a stop of exposure, the blacks lifted off zero, the
 *  highlights held under the clip. A scene keeps its own temperature, saturation and vignette over it. */
export function litGrade(over: GradeProps = {}): GradeProps {
  const { shadows, midtones, highlights, ...rest } = over;
  return gradeLook("cinematic", {
    exposure: 0.32,
    ...rest,
    shadows: { lift: 0.012, ...shadows },
    midtones: { contrast: 1.04, ...midtones },
    highlights: { gain: 0.97, ...highlights },
  });
}
