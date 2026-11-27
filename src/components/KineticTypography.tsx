import React from "react";
import { C, FONT, outExpo, prog } from "../styles/theme";

type Props = {
  text: string;
  fontSize: number;
  weight?: 700 | 900;
  frame: number; // absolute
  start: number; // frame the first glyph begins to appear
  dur?: number; // per-glyph settle duration in frames
  stagger?: number;
  letterSpacing?: number;
  /** 0..1 light-sweep position across the whole line (outside range = off) */
  sweep?: number;
  sweepStrength?: number;
  /** metallic tone of the extruded glyphs */
  tone?: "gold" | "silver";
  /** extrusion depth in px */
  depth?: number;
};

const TONES = {
  gold: {
    base: C.goldDeep,
    edge: "#3d2808",
    face: `linear-gradient(172deg, ${C.goldHi} 0%, #f3cf72 22%, ${C.goldMid} 48%, #8f6416 64%, #e8bd5a 84%, ${C.goldHi} 100%)`,
    glow: "rgba(224,176,74,",
  },
  silver: {
    base: C.silverDeep,
    edge: "#1e222b",
    face: `linear-gradient(172deg, ${C.silverHi} 0%, #eef1f6 24%, ${C.silver} 50%, #7d8694 66%, #d4dae3 85%, ${C.silverHi} 100%)`,
    glow: "rgba(220,225,234,",
  },
} as const;

/**
 * Metallic dimensional Ethiopic type. Each glyph (an Ethiopic syllable is a single
 * code point, so splitting by character is safe) enters with weighted perspective motion
 * and locks onto native flat pixels (`transform/filter/clipPath` unset) once `p >= 1`
 * so the settled lockup never shimmers or wobbles.
 */
export const KineticTypography: React.FC<Props> = ({
  text,
  fontSize,
  weight = 900,
  frame,
  start,
  dur = 42,
  stagger = 6,
  letterSpacing = 0,
  sweep = -1,
  sweepStrength = 0.55,
  tone = "gold",
  depth = 12,
}) => {
  const palette = TONES[tone];
  const chars = Array.from(text);
  const n = chars.length;
  const extrude = Array.from({ length: depth }, (_, i) => `0 ${i + 1}px 0 ${i < depth * 0.5 ? palette.base : palette.edge}`).join(", ");
  const sweepActive = sweep > -0.25 && sweep < 1.25;

  return (
    <div style={{ display: "flex", justifyContent: "center", perspective: 1400, fontFamily: FONT, fontWeight: weight, fontSize, lineHeight: 1.08 }}>
      {chars.map((ch, i) => {
        const p = prog(frame, start + i * stagger, dur, outExpo);
        const settled = p >= 0.999;
        const blurPx = p < 0.85 ? ((0.85 - p) / 0.85) * 8 : 0;
        const pos = sweep * (n + 2) - 1 - i;
        const bgx = (100 * (1.5 - pos)) / 2;
        const common: React.CSSProperties = { letterSpacing, whiteSpace: "pre" };
        return (
          <span
            key={i}
            style={{
              position: "relative",
              display: "inline-block",
              opacity: settled ? 1 : p,
              transform: settled
                ? undefined
                : `translateY(${(1 - p) * 76}px) scale(${1 + (1 - p) * 0.22}) rotateX(${(1 - p) * -55}deg)`,
              transformOrigin: "50% 100%",
              filter: blurPx > 0.05 ? `blur(${blurPx}px)` : undefined,
              clipPath: settled ? undefined : `inset(-40px -40px ${-60 + (1 - p) * 140}px -40px)`,
            }}
          >
            {/* extrusion + glow */}
            <span
              style={{
                ...common,
                color: palette.base,
                textShadow: `${extrude}, 0 ${depth + 14}px 28px rgba(0,0,0,0.88), 0 0 44px ${palette.glow}${0.26 * (settled ? 1 : p)})`,
              }}
            >
              {ch}
            </span>
            {/* metallic face */}
            <span
              style={{
                ...common,
                position: "absolute",
                left: 0,
                top: 0,
                backgroundImage: palette.face,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                WebkitTextFillColor: "transparent",
                color: "transparent",
              }}
            >
              {ch}
            </span>
            {/* subtle wide light sweep */}
            {sweepActive && (
              <span
                style={{
                  ...common,
                  position: "absolute",
                  left: 0,
                  top: 0,
                  backgroundImage: `linear-gradient(100deg, rgba(255,255,255,0) 30%, rgba(255,246,216,${sweepStrength}) 50%, rgba(255,255,255,0) 70%)`,
                  backgroundSize: "320% 100%",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: `${bgx}% 0%`,
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  color: "transparent",
                }}
              >
                {ch}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
};
