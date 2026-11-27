import React from "react";
import { AbsoluteFill } from "remotion";

/** Diagonal soft light band. `p` 0..1 moves it across the frame. */
export const LightSweep: React.FC<{ p: number; width?: number; opacity?: number; angle?: number; color?: string }> = ({
  p,
  width = 360,
  opacity = 0.55,
  angle = 18,
  color = "rgba(255,244,214,1)",
}) => {
  if (p <= 0 || p >= 1) return null;
  const x = -width + p * (1920 + width * 2);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden", mixBlendMode: "screen" }}>
      <div
        style={{
          position: "absolute",
          top: -300,
          left: x - width / 2,
          width,
          height: 1700,
          transform: `rotate(${angle}deg)`,
          background: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${color} 50%, rgba(255,255,255,0) 100%)`,
          opacity,
          filter: "blur(26px)",
        }}
      />
    </AbsoluteFill>
  );
};
