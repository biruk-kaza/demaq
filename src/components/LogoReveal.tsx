import React from "react";
import { AbsoluteFill } from "remotion";
import { C, inOutCubic, outExpo, prog } from "../styles/theme";
import { KineticTypography } from "./KineticTypography";

export const TITLE_LINE_1 = "ደማቅ";
export const TITLE_LINE_2 = "ፖድካስት";

type Props = {
  frame: number; // absolute @ 60fps
  start: number; // EV.brandImpact (648)
  /** Stage B resolve & light sweep frame (744) */
  finalAt: number;
};

const FX0 = 330;
const FX1 = 1590;
const FY0 = 150;
const FY1 = 930;
const L = 108;
const WAVE_BARS = [10, 18, 28, 16, 10];

const bracket = (x: number, y: number, sx: number, sy: number) =>
  `M ${x} ${y + sy * L} L ${x} ${y} L ${x + sx * L} ${y}`;

const Diamonds: React.FC<{ cx: number; y: number; p: number; n?: number }> = ({ cx, y, p, n = 7 }) => {
  const gap = 46;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const d = (i - (n - 1) / 2) * gap;
        const mid = i === (n - 1) / 2;
        const k = Math.max(0, Math.min(1, p * (n + 2) - Math.abs(i - (n - 1) / 2) * 0.9));
        const s = (mid ? 14 : 9) * k;
        return (
          <g key={i} opacity={k * 0.9}>
            <polygon points={`${cx + d},${y - s} ${cx + d + s},${y} ${cx + d},${y + s} ${cx + d - s},${y}`} fill="none" stroke={C.gold} strokeWidth={2.2} />
            <circle cx={cx + d} cy={y} r={mid ? 3.2 : 1.8} fill={mid ? C.redGlow : C.goldHi} />
          </g>
        );
      })}
    </g>
  );
};

/**
 * The signature Demaq broadcast lockup:
 * Balanced proportions, sculpted brushed gold + platinum typography resolving together out of shallow depth,
 * and refined architectural framing. Completely pixel-locked after F688 through 15.00s.
 */
export const LogoReveal: React.FC<Props> = ({ frame, start, finalAt }) => {
  const frameP = prog(frame, start + 2, 42, outExpo);
  const latticeP = prog(frame, start + 18, 44, outExpo);
  const dividerP = prog(frame, start, 28, outExpo);
  const crestP = prog(frame, start + 20, 40, outExpo);

  // Anamorphic golden blade gliding smoothly across horizontal center on ignition
  const bladeIn = prog(frame, start, 16, outExpo);
  const bladeOut = 1 - prog(frame, start + 12, 26, inOutCubic);

  // Restrained specular sheen gliding seamlessly across Stage B (12.40s..13.55s)
  const sweepRaw = prog(frame, finalAt + 2, 68, inOutCubic);
  const sweep = sweepRaw > 0 && sweepRaw < 1 ? sweepRaw : -1;
  const dash = 1 - frameP;

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <g fill="none" strokeLinecap="square">
          {[
            bracket(FX0, FY0, 1, 1),
            bracket(FX1, FY0, -1, 1),
            bracket(FX0, FY1, 1, -1),
            bracket(FX1, FY1, -1, -1),
          ].map((d, i) => (
            <path key={i} d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={dash} stroke={C.gold} strokeWidth={3.5} opacity={0.9} />
          ))}
          <rect x={FX0} y={FY0} width={FX1 - FX0} height={FY1 - FY0} pathLength={1} strokeDasharray={1} strokeDashoffset={dash} stroke={C.silverMid} strokeWidth={1.2} opacity={0.26} />
        </g>

        <Diamonds cx={960} y={FY0} p={latticeP} />
        <Diamonds cx={960} y={FY1} p={latticeP} />

        {dividerP > 0.01 && (
          <line
            x1={960 - 430 * dividerP}
            x2={960 + 430 * dividerP}
            y1={566}
            y2={566}
            stroke={C.gold}
            strokeWidth={1.8}
            opacity={0.72 * dividerP}
          />
        )}

        {bladeOut > 0.01 && (
          <line
            x1={960 - 660 * bladeIn}
            x2={960 + 660 * bladeIn}
            y1={460}
            y2={460}
            stroke={C.goldHi}
            strokeWidth={3 * bladeOut}
            opacity={0.58 * bladeOut}
          />
        )}

        <g opacity={crestP}>
          <line x1={960 - 420 * crestP} x2={960 - 82} y1={812} y2={812} stroke={C.gold} strokeWidth={2.2} opacity={0.88} />
          <line x1={960 + 82} x2={960 + 420 * crestP} y1={812} y2={812} stroke={C.gold} strokeWidth={2.2} opacity={0.88} />
          {WAVE_BARS.map((h, i) => {
            const dx = 28 + i * 10;
            const hh = (h * crestP) / 2;
            return (
              <g key={i} stroke={i % 2 === 0 ? C.goldHi : C.silver} strokeWidth={2.2} strokeLinecap="round" opacity={0.86}>
                <line x1={960 - dx} x2={960 - dx} y1={812 - hh} y2={812 + hh} />
                <line x1={960 + dx} x2={960 + dx} y1={812 - hh} y2={812 + hh} />
              </g>
            );
          })}
          <polygon points="960,799 973,812 960,825 947,812" fill={C.red} stroke={C.goldHi} strokeWidth={1.8} />
        </g>
      </svg>

      {/* Unified luxury typographic emblem */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 70 }}>
        <div style={{ marginTop: -36 }}>
          <KineticTypography
            text={TITLE_LINE_1}
            fontSize={332}
            frame={frame}
            start={start}
            dur={34}
            entrance="push"
            sweep={sweep}
            sweepStrength={0.38}
            tone="gold"
            depth={4}
          />
          <div style={{ marginTop: 18 }}>
            <KineticTypography
              text={TITLE_LINE_2}
              fontSize={178}
              weight={900}
              frame={frame}
              start={start + 6}
              dur={34}
              entrance="drop"
              letterSpacing={12}
              sweep={sweep}
              sweepStrength={0.32}
              tone="silver"
              depth={3}
            />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
