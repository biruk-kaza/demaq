import React from "react";
import { C, FONT, outExpo, prog } from "../styles/theme";

type Props = {
  text: string;
  fontSize: number;
  weight?: 700 | 900;
  frame: number; // absolute
  start: number; // reveal start frame
  dur?: number; // unified entrance duration in frames
  letterSpacing?: number;
  /** "push" = unified optical depth-of-field lock; "drop" = subtle architectural settle beneath divider */
  entrance?: "push" | "drop";
  /** 0..1 specular sheen gliding seamlessly across the full word */
  sweep?: number;
  sweepStrength?: number;
  /** metallic tone of the typography plate */
  tone?: "gold" | "silver";
  /** crisp milled bevel depth in px (restrained luxury, no bulky 3D block extrusion) */
  depth?: number;
};

const TONES = {
  gold: {
    base: "#7a5314",
    edge: "#3b2607",
    // Refined brushed champagne gold gradient — rich tonal roll without plastic glare
    face: `linear-gradient(174deg, #fdf0c2 0%, #f0cc6e 24%, #d6a43e 52%, #a8761c 74%, #ebbf5a 92%, ${C.goldHi} 100%)`,
    glow: "rgba(224,176,74,",
  },
  silver: {
    base: "#535b68",
    edge: "#1c2028",
    face: `linear-gradient(174deg, #ffffff 0%, #eaedf3 26%, #d2d8e2 54%, #959fae 76%, #d8dee7 92%, #ffffff 100%)`,
    glow: "rgba(220,225,234,",
  },
} as const;

/**
 * Refined sculptural Ethiopic broadcast emblem.
 * Enters as ONE cohesive optical plane (zero clipped/sliced glyph fragments and zero letter-by-letter stagger)
 * and locks to static native pixels (`transform/filter = undefined`) once settled so Stage B hold has zero jitter.
 */
export const KineticTypography: React.FC<Props> = ({
  text,
  fontSize,
  weight = 900,
  frame,
  start,
  dur = 34,
  letterSpacing = 0,
  entrance = "push",
  sweep = -1,
  sweepStrength = 0.38,
  tone = "gold",
  depth = 4,
}) => {
  const palette = TONES[tone];
  const extrude = Array.from(
    { length: depth },
    (_, i) => `0 ${i + 1}px 0 ${i < Math.ceil(depth * 0.5) ? palette.base : palette.edge}`,
  ).join(", ");

  const p = prog(frame, start, dur, outExpo);
  const settled = p >= 0.999;

  // Optical depth-of-field rack into razor focus (clears smoothly across first half of entrance)
  const focusP = prog(frame, start, Math.round(dur * 0.54), outExpo);
  const alphaP = prog(frame, start, 12, outExpo);
  const blurPx = settled ? 0 : (1 - focusP) * 7.5;

  const sweepActive = sweep > -0.2 && sweep < 1.2;
  const bgx = (1 - sweep) * 100;

  let transformStr: string | undefined;
  if (!settled) {
    if (entrance === "push") {
      transformStr = `scale(${(1 + (1 - p) * 0.11).toFixed(5)}) translateY(${((1 - p) * 8).toFixed(2)}px)`;
    } else {
      transformStr = `translateY(${(-(1 - p) * 16).toFixed(2)}px) scale(${(1 + (1 - p) * 0.04).toFixed(5)})`;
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
          opacity: settled ? 1 : alphaP,
          transform: transformStr,
          transformOrigin: "50% 50%",
          filter: blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
        }}
      >
        {/* Sleek milled edge + grounded studio key shadow */}
        <span
          style={{
            ...common,
            color: palette.base,
            textShadow: `${extrude}, 0 ${depth + 10}px 24px rgba(0,0,0,0.74), 0 0 32px ${palette.glow}${0.18 * (settled ? 1 : alphaP)})`,
          }}
        >
          {text}
        </span>

        {/* Unified continuous brushed metallic face across native Ethiopic word metrics */}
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

        {/* Smooth Stage B champagne specular light sweep */}
        {sweepActive && (
          <span
            style={{
              ...common,
              position: "absolute",
              left: 0,
              top: 0,
              backgroundImage: `linear-gradient(102deg, rgba(255,255,255,0) 34%, rgba(255,248,224,${sweepStrength}) 50%, rgba(255,255,255,0) 66%)`,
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
