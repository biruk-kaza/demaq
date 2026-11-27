import React from "react";
import { C, FONT, outExpo, prog } from "../styles/theme";

type Props = {
  text: string;
  fontSize: number;
  weight?: 700 | 900;
  frame: number; // absolute
  start: number; // reveal start frame
  dur?: number; // unified transition duration in frames
  letterSpacing?: number;
  /** "center" = symmetrical optical gate unveil; "top" = drops crisply out from behind divider hairline */
  wipeDirection?: "center" | "top";
  /** 0..1 light-sweep position across the whole metallic plate (outside range = off) */
  sweep?: number;
  sweepStrength?: number;
  /** metallic tone of the extruded typography */
  tone?: "gold" | "silver";
  /** extrusion depth in px */
  depth?: number;
};

const TONES = {
  gold: {
    base: C.goldDeep,
    edge: "#3a2608",
    // Warm architectural brushed champagne gold — rich highlights without plastic glare
    face: `linear-gradient(174deg, ${C.goldHi} 0%, #f1cc6c 24%, ${C.goldMid} 50%, #8b6016 68%, #e5b74f 86%, ${C.goldHi} 100%)`,
    glow: "rgba(224,176,74,",
  },
  silver: {
    base: C.silverDeep,
    edge: "#1b1f28",
    face: `linear-gradient(174deg, ${C.silverHi} 0%, #edf0f5 25%, ${C.silver} 52%, #76808f 68%, #cfd6df 86%, ${C.silverHi} 100%)`,
    glow: "rgba(220,225,234,",
  },
} as const;

/**
 * Unified sculptural Ethiopic metallic brand plate.
 * Renders the full word as a SINGLE unified typographic body (zero per-character stagger!)
 * preserving native HarfBuzz Ethiopic shaping and locking onto native static pixels
 * (`transform/filter/clipPath = undefined`) once settled so 60fps hold has zero shimmer.
 */
export const KineticTypography: React.FC<Props> = ({
  text,
  fontSize,
  weight = 900,
  frame,
  start,
  dur = 30,
  letterSpacing = 0,
  wipeDirection = "center",
  sweep = -1,
  sweepStrength = 0.45,
  tone = "gold",
  depth = 12,
}) => {
  const palette = TONES[tone];
  const extrude = Array.from(
    { length: depth },
    (_, i) => `0 ${i + 1}px 0 ${i < depth * 0.5 ? palette.base : palette.edge}`,
  ).join(", ");

  const p = prog(frame, start, dur, outExpo);
  const settled = p >= 0.999;

  // Brisk mask unveil completes in first 55% of duration so entire word reads immediately together
  const maskP = prog(frame, start, Math.round(dur * 0.55), outExpo);
  // Crisp optical rack-focus clears rapidly in first 50% of duration
  const focusP = prog(frame, start, Math.round(dur * 0.5), outExpo);
  const blurPx = settled ? 0 : (1 - focusP) * 6.5;

  const sweepActive = sweep > -0.2 && sweep < 1.2;
  const bgx = (1 - sweep) * 100;

  let transformStr: string | undefined;
  let clipStr: string | undefined;

  if (!settled) {
    if (wipeDirection === "center") {
      const sideCut = (1 - maskP) * 50;
      transformStr = `scale(${1 + (1 - p) * 0.14}) translateY(${(1 - p) * 14}px)`;
      clipStr = maskP < 0.999 ? `inset(-50px ${sideCut.toFixed(2)}% -50px ${sideCut.toFixed(2)}%)` : undefined;
    } else {
      transformStr = `translateY(${-(1 - p) * 32}px) scale(${1 + (1 - p) * 0.04})`;
      const topCut = (1 - maskP) * 105;
      clipStr = maskP < 0.999 ? `inset(${topCut.toFixed(2)}% -40px -48px -40px)` : undefined;
    }
  }

  const common: React.CSSProperties = {
    fontFamily: FONT,
    fontWeight: weight,
    fontSize,
    lineHeight: 1.08,
    letterSpacing,
    whiteSpace: "nowrap",
    display: "inline-block",
  };

  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <span
        style={{
          position: "relative",
          display: "inline-block",
          opacity: settled ? 1 : Math.min(1, p * 3.2),
          transform: transformStr,
          transformOrigin: "50% 50%",
          filter: blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
          clipPath: clipStr,
        }}
      >
        {/* Dimensional metallic extrusion + studio key shadow */}
        <span
          style={{
            ...common,
            color: palette.base,
            textShadow: `${extrude}, 0 ${depth + 14}px 28px rgba(0,0,0,0.88), 0 0 42px ${palette.glow}${0.24 * (settled ? 1 : p)})`,
          }}
        >
          {text}
        </span>

        {/* Unified continuous metallic face across all Ethiopic glyphs */}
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
          {text}
        </span>

        {/* Unified continuous brushed specular sheen gliding seamlessly left-to-right */}
        {sweepActive && (
          <span
            style={{
              ...common,
              position: "absolute",
              left: 0,
              top: 0,
              backgroundImage: `linear-gradient(102deg, rgba(255,255,255,0) 32%, rgba(255,246,216,${sweepStrength}) 50%, rgba(255,255,255,0) 68%)`,
              backgroundSize: "300% 100%",
              backgroundRepeat: "no-repeat",
              backgroundPosition: `${bgx.toFixed(2)}% 0%`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              WebkitTextFillColor: "transparent",
              color: "transparent",
            }}
          >
            {text}
          </span>
        )}
      </span>
    </div>
  );
};
