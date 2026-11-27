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
    <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.12 }}>
      <filter id={`grain${grainSeed}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed={grainSeed} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#grain${grainSeed})`} />
    </svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.78) 100%)" }} />
  </AbsoluteFill>
);

/** Volumetric spot cones from above (SVG Gaussian blur so edges never clip sharply). `intensity` 0..1. */
export const LightCones: React.FC<{ intensity: number; spread?: number; color?: string; tilt?: number }> = ({
  intensity,
  spread = 560,
  color = C.gold,
  tilt = 14,
}) => {
  if (intensity <= 0.001) return null;
  const cone = (cx: number, rot: number, key: string) => (
    <g key={key} transform={`translate(${cx} -80) rotate(${rot})`}>
      <polygon points={`-28,0 28,0 ${spread / 2},1320 ${-spread / 2},1320`} fill="url(#coneGrad)" />
    </g>
  );
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen", opacity: intensity * 0.22 }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="coneGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.85" />
            <stop offset="0.4" stopColor={color} stopOpacity="0.22" />
            <stop offset="0.88" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <filter id="coneBlur" x="-30%" y="-10%" width="160%" height="120%">
            <feGaussianBlur stdDeviation="38" />
          </filter>
        </defs>
        <g filter="url(#coneBlur)">
          {cone(560, tilt, "l")}
          {cone(1360, -tilt, "r")}
        </g>
      </svg>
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
