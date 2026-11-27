import React from "react";
import { AbsoluteFill } from "remotion";
import { C, prog } from "../styles/theme";

/** Short light flash: fast attack, exponential release. */
export const Flash: React.FC<{ frame: number; at: number; dur?: number; strength?: number; color?: string }> = ({
  frame,
  at,
  dur = 9,
  strength = 0.9,
  color = C.white,
}) => {
  const d = frame - at;
  if (d < -2 || d > dur) return null;
  const o = d < 0 ? Math.max(0, 1 + d * 0.42) * 0.45 : Math.exp((-d / dur) * 4.5);
  return <AbsoluteFill style={{ background: color, opacity: o * strength, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

/**
 * Whip move: content slides through the frame with horizontal motion blur.
 * `p` is 0..1 progress; direction +1 (left->right) or -1.
 */
export const Whip: React.FC<{ p: number; dir?: 1 | -1; distance?: number; children: React.ReactNode }> = ({ p, dir = 1, distance = 1700, children }) => {
  const e = 1 - Math.pow(1 - p, 4);
  const x = (1 - e) * distance * -dir;
  const speed = Math.abs(Math.pow(1 - p, 3));
  return (
    <AbsoluteFill style={{ transform: `translateX(${x}px)`, filter: speed > 0.02 ? `blur(${speed * 26}px)` : undefined, opacity: Math.min(1, p * 6) }}>
      {children}
    </AbsoluteFill>
  );
};

/** Expanding gold shock ring. */
export const ShockRing: React.FC<{ frame: number; at: number; dur?: number; x?: number; y?: number; maxR?: number; width?: number }> = ({
  frame,
  at,
  dur = 36,
  x = 960,
  y = 540,
  maxR = 1500,
  width = 10,
}) => {
  const p = prog(frame, at, dur, (t) => 1 - Math.pow(1 - t, 3));
  if (frame < at || p >= 1) return null;
  const r = 52 + p * maxR;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={1920} height={1080}>
        <circle cx={x} cy={y} r={r} fill="none" stroke={C.goldHi} strokeWidth={width * (1 - p) + 1} opacity={(1 - p) * 0.9} />
        <circle cx={x} cy={y} r={r * 0.82} fill="none" stroke={C.gold} strokeWidth={(width / 2) * (1 - p) + 0.5} opacity={(1 - p) * 0.6} />
      </svg>
    </AbsoluteFill>
  );
};

/** Letterbox bars: cinematic 2.39-ish framing that can slide in/out. */
export const Letterbox: React.FC<{ amount: number }> = ({ amount }) => (
  <>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: amount, background: "#000" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: amount, background: "#000" }} />
  </>
);
