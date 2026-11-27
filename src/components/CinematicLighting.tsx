import React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "../styles/theme";

/** Dark studio backdrop: radial falloff, floor glow, vignette and fine film grain. */
export const Backdrop: React.FC<{ warmth?: number; glowY?: number; grainSeed?: number }> = ({
  warmth = 0.25,
  glowY = 52,
  grainSeed = 1,
}) => (
  <AbsoluteFill>
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 70% 60% at 50% ${glowY}%, rgba(224,176,74,${warmth * 0.55}) 0%, rgba(120,70,20,${warmth * 0.25}) 38%, rgba(10,10,12,0) 72%), radial-gradient(ellipse at 50% 50%, ${C.charcoal} 0%, ${C.ink} 55%, ${C.black} 100%)`,
      }}
    />
    <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.16 }}>
      <filter id={`grain${grainSeed}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={grainSeed} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#grain${grainSeed})`} />
    </svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.78) 100%)" }} />
  </AbsoluteFill>
);

/** Volumetric spot cones from above. `intensity` 0..1. */
export const LightCones: React.FC<{ intensity: number; spread?: number; color?: string; tilt?: number }> = ({
  intensity,
  spread = 520,
  color = C.gold,
  tilt = 14,
}) => {
  if (intensity <= 0.001) return null;
  const cone = (x: number, rot: number, key: string) => (
    <div
      key={key}
      style={{
        position: "absolute",
        left: x - spread / 2,
        top: -60,
        width: spread,
        height: 1300,
        transformOrigin: "50% 0%",
        transform: `rotate(${rot}deg)`,
        background: `linear-gradient(180deg, ${color} 0%, rgba(255,200,110,0.22) 35%, rgba(255,200,110,0) 85%)`,
        clipPath: "polygon(46% 0, 54% 0, 100% 100%, 0 100%)",
        opacity: intensity * 0.5,
        mixBlendMode: "screen",
        filter: "blur(14px)",
      }}
    />
  );
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {cone(560, tilt, "l")}
      {cone(1360, -tilt, "r")}
    </AbsoluteFill>
  );
};

/** Full-frame warm bloom behind hero elements. */
export const Bloom: React.FC<{ x?: number; y?: number; r?: number; opacity: number; color?: string }> = ({
  x = 960,
  y = 540,
  r = 700,
  opacity,
  color = C.amber,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: "50%",
      background: `radial-gradient(circle, ${color} 0%, rgba(0,0,0,0) 65%)`,
      opacity,
      mixBlendMode: "screen",
    }}
  />
);
