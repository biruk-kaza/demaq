import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { C, rng } from "../styles/theme";
import { FPS } from "../timing";

type Props = {
  frame: number;
  count?: number;
  seed?: number;
  /** burst origin; if set particles radiate from it starting at `burstAt` */
  burst?: { x: number; y: number; at: number };
  /** ambient upward drift speed (px per 1/30s reference step) */
  drift?: number;
  opacity?: number;
};

type P = { x: number; y: number; r: number; v: number; a: number; ph: number; hue: number };

/** Deterministic subtle ambient gold dust (FPS-normalized for silky 60fps motion). */
export const ParticleSystem: React.FC<Props> = ({ frame, count = 40, seed = 11, burst, drift = 0.45, opacity = 1 }) => {
  const parts = useMemo<P[]>(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({
      x: r() * 1920,
      y: r() * 1080,
      r: 0.9 + r() * 2.6,
      v: 0.4 + r() * 1.1,
      a: r() * Math.PI * 2,
      ph: r() * 100,
      hue: r(),
    }));
  }, [count, seed]);

  if (opacity <= 0.005) return null;
  const fRef = frame * (30 / FPS);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {parts.map((p, i) => {
          let x = p.x + Math.sin((fRef + p.ph) * 0.03 * p.v) * 22;
          let y = (((p.y - fRef * drift * p.v) % 1180) + 1180) % 1180 - 50;
          let o = (0.22 + 0.5 * Math.abs(Math.sin((fRef + p.ph) * 0.045))) * opacity;
          if (burst) {
            const d = (frame - burst.at) * (30 / FPS);
            if (d >= 0) {
              const dist = Math.pow(d, 0.78) * 34 * p.v;
              x = burst.x + Math.cos(p.a) * dist;
              y = burst.y + Math.sin(p.a) * dist * 0.7 + d * 0.35;
              o = Math.max(0, 1 - d / 56) * opacity * 0.9;
            } else {
              o = 0;
            }
          }
          if (o <= 0.005) return null;
          return <circle key={i} cx={x} cy={y} r={p.r} fill={p.hue > 0.85 ? C.redGlow : p.hue > 0.42 ? C.gold : C.goldHi} opacity={o} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
