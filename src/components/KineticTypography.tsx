import React from "react";
import { C, FONT, outExpo, prog } from "../styles/theme";

type Props = {
  text: string;
  fontSize: number;
  weight?: 700 | 900;
  frame: number; // absolute frame
  start: number; // frame the first glyph begins to appear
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
 * code point, so splitting by character is safe) enters with masked, perspective motion.
 * Face = gradient gold or brushed silver; back layer = extrusion; third layer = light sweep.
 */
export const KineticTypography: React.FC<Props> = ({
  text,
  fontSize,
  weight = 900,
  frame,
  start,
  stagger = 3,
  letterSpacing = 0,
  sweep = -1,
  sweepStrength = 0.9,
  tone = "gold",
  depth = 12,
}) => {
  const palette = TONES[tone];
  const chars = Array.from(text);
  const n = chars.length;
  const extrude = Array.from({ length: depth }, (_, i) => `0 ${i + 1}px 0 ${i < depth * 0.5 ? palette.base : palette.edge}`).join(", ");
  return (
    <div style={{ display: "flex", justifyContent: "center", perspective: 1400, fontFamily: FONT, fontWeight: weight, fontSize, lineHeight: 1.08 }}>
      {chars.map((ch, i) => {
        const p = prog(frame, start + i * stagger, 26, outExpo);
        const pos = sweep * (n + 2) - 1 - i;
        const bgx = (100 * (1.5 - pos)) / 2;
        const common: React.CSSProperties = { letterSpacing, whiteSpace: "pre" };
        return (
          <span
            key={i}
            style={{
              position: "relative",
              display: "inline-block",
              opacity: p,
              transform: `translateY(${(1 - p) * 90}px) scale(${1 + (1 - p) * 0.28}) rotateX(${(1 - p) * -65}deg)`,
              transformOrigin: "50% 100%",
              filter: p < 1 ? `blur(${(1 - p) * 10}px)` : undefined,
              clipPath: `inset(-40px -40px ${-60 + (1 - p) * 140}px -40px)`,
            }}
          >
            {/* extrusion + glow */}
            <span
              style={{
                ...common,
                color: palette.base,
                textShadow: `${extrude}, 0 ${depth + 14}px 28px rgba(0,0,0,0.88), 0 0 48px ${palette.glow}${0.28 * p})`,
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
            {/* light sweep */}
            {sweep > -0.5 && sweep < 1.5 && (
              <span
                style={{
                  ...common,
                  position: "absolute",
                  left: 0,
                  top: 0,
                  backgroundImage: `linear-gradient(100deg, rgba(255,255,255,0) 38%, rgba(255,255,255,${sweepStrength}) 50%, rgba(255,255,255,0) 62%)`,
                  backgroundSize: "300% 100%",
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
