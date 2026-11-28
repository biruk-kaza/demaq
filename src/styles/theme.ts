/**
 * Luminous Low-Key Luxury Color System for "ደማቅ" (Bright / Vivid / Brilliant).
 * Warm obsidian base + cool indigo corner shadows vs sculpted 6-stop 24k gold & warm ivory.
 */
export const PALETTE = {
  // Never pure #000/#060606
  baseBlack: "#0B0907",
  indigoShadow: "#0D1220",

  // 6-stop real metallic gold ramp (for softbox reflection tuning & highlights)
  goldStops: ["#FFF1C2", "#F0C766", "#D9A23A", "#B07A1C", "#6E4A0F", "#2E1E05"] as const,
  goldHighlight: "#FFF1C2",
  goldLight: "#F0C766",
  goldMid: "#D9A23A",
  goldDeep: "#B07A1C",
  goldDark: "#6E4A0F",
  goldCoreShadow: "#2E1E05",

  // Subtitle satin ceramic (never chrome or cool silver)
  ivory: "#EFE6D2",

  // Bloom (#E8A33D screen blend)
  bloom: "#E8A33D",

  // Accent (#E03A2F ONLY for ON AIR light & one Shot 1 flicker)
  onAirRed: "#E03A2F",
} as const;

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
export const easeOutExpo = (t: number): number => {
  const c = clamp01(t);
  return c >= 1 ? 1 : 1 - Math.pow(2, -10 * c);
};
export const easeInCubic = (t: number): number => Math.pow(clamp01(t), 3);
export const easeInQuart = (t: number): number => Math.pow(clamp01(t), 4);
export const easeInOutCubic = (t: number): number => {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

/** Damped spring overshoot settle (physical mass: anticipation -> overshoot -> settle). */
export const easeOutBack = (t: number, s = 1.35): number => {
  const c = clamp01(t) - 1;
  return 1 + (s + 1) * c * c * c + s * c * c;
};

/** Unit time progress in [tStart, tEnd]. */
export const spanT = (t: number, tStart: number, tEnd: number): number =>
  clamp01((t - tStart) / Math.max(1e-6, tEnd - tStart));
