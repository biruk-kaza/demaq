import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { C, rng } from "../styles/theme";

type Props = {
  frame: number;
  count?: number;
  seed?: number;
  /** burst origin; if set particles radiate from it starting at `burstAt` */
  burst?: { x: number; y: number; at: number };
  /** ambient upward drift speed (px/frame) */
  drift?: number;
  opacity?: number;
};

type P = { x: number; y: number; r: number; v: number; a: number; ph: number; hue: number };

/** Deterministic gold dust: ambient drift + optional burst. Same frame => same pixels. */
export const ParticleSystem: React.FC<Props> = ({ frame, count = 70, seed = 11, burst, drift = 0.5, opacity = 1 }) => {
  const parts = useMemo<P[]>(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({
      x: r() * 1920,
      y: r() * 1080,
      r: 1 + r() * 3.2,
      v: 0.4 + r() * 1.2,
      a: r() * Math.PI * 2,
      ph: r() * 100,
      hue: r(),
    }));
  }, [count, seed]);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {parts.map((p, i) => {
          let x = p.x + Math.sin((frame + p.ph) * 0.03 * p.v) * 24;
          let y = (((p.y - frame * drift * p.v) % 1180) + 1180) % 1180 - 50;
          let o = (0.25 + 0.55 * Math.abs(Math.sin((frame + p.ph) * 0.05))) * opacity;
          if (burst) {
            const d = frame - burst.at;
            if (d >= 0) {
              const dist = Math.pow(d, 0.78) * 38 * p.v;
              x = burst.x + Math.cos(p.a) * dist;
              y = burst.y + Math.sin(p.a) * dist * 0.7 + d * 0.35;
              o = Math.max(0, 1 - d / 70) * opacity * 0.95;
            } else {
              o = 0;
            }
          }
          return <circle key={i} cx={x} cy={y} r={p.r} fill={p.hue > 0.82 ? C.redGlow : p.hue > 0.4 ? C.gold : C.goldHi} opacity={o} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
