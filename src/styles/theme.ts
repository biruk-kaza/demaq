import { Easing, interpolate } from "remotion";
import { FPS } from "../timing";

export const C = {
  black: "#050505",
  ink: "#0b0b0d",
  charcoal: "#17171a",
  steel: "#2a2a30",
  goldHi: "#fff1bf",
  gold: "#e0b04a",
  goldMid: "#c4922c",
  goldDeep: "#7d5614",
  silverHi: "#ffffff",
  silver: "#dce1ea",
  silverMid: "#a6b0bf",
  silverDeep: "#4a5260",
  amber: "#ff9a2e",
  red: "#e5262b",
  redGlow: "#ff3b3f",
  white: "#fff9ec",
} as const;

export const FONT = `"Demaq Ethiopic", "Noto Sans Ethiopic", sans-serif`;

export const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const inOutCubic = Easing.bezier(0.65, 0, 0.35, 1);
export const inExpo = Easing.bezier(0.7, 0, 0.84, 0);

/** Clamped 0..1 progress between [start, start+dur] with optional easing. */
export const prog = (
  frame: number,
  start: number,
  dur: number,
  easing: (t: number) => number = (t) => t,
) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** Deterministic PRNG (mulberry32). */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Deterministic camera shake normalized to real time (FPS-independent physics).
 * `decay` stays authored on a 30Hz reference timebase so physical decay duration is identical at 60fps.
 */
export const shake = (frame: number, at: number, amp = 10, decay = 0.24) => {
  const raw = frame - at;
  if (raw < 0) return { x: 0, y: 0, r: 0 };
  const d = raw * (30 / FPS);
  const k = Math.exp(-d * decay) * amp;
  if (k < 0.05) return { x: 0, y: 0, r: 0 };
  return {
    x: Math.sin(d * 2.9) * k,
    y: Math.cos(d * 3.7) * k * 0.7,
    r: Math.sin(d * 2.1) * k * 0.035,
  };
};
