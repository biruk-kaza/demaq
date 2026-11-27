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
const L = 108; // corner bracket arm length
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
 * The signature Demaq broadcast emblem:
 * Unified sculptural entrance where `ደማቅ` unveils symmetrically from the compressed horizon blade
 * and `ፖድካስት` locks immediately beneath it from the golden divider bar — forming ONE cohesive
 * broadcast identity within 0.65s, holding razor-steady across Stage B (12.40s–15.00s).
 */
export const LogoReveal: React.FC<Props> = ({ frame, start, finalAt }) => {
  const frameP = prog(frame, start + 2, 42, outExpo);
  const latticeP = prog(frame, start + 20, 44, outExpo);
  const dividerP = prog(frame, start + 2, 26, outExpo);
  const crestP = prog(frame, start + 22, 40, outExpo);

  // Brief anamorphic golden impact blade at exact climax frame expanding horizontally behind Line 1
  const bladeIn = prog(frame, start, 12, outExpo);
  const bladeOut = 1 - prog(frame, start + 10, 26, inOutCubic);

  // Restrained metallic specular sweep during Stage B (12.46s..13.53s)
  const sweepRaw = prog(frame, finalAt + 4, 64, inOutCubic);
  const sweep = sweepRaw > 0 && sweepRaw < 1 ? sweepRaw : -1;
  const dash = 1 - frameP;

  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {/* Architectural broadcast corner brackets + hairline box */}
        <g fill="none" strokeLinecap="square">
          {[
            bracket(FX0, FY0, 1, 1),
            bracket(FX1, FY0, -1, 1),
            bracket(FX0, FY1, 1, -1),
            bracket(FX1, FY1, -1, -1),
          ].map((d, i) => (
            <path key={i} d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={dash} stroke={C.gold} strokeWidth={4} opacity={0.9} />
          ))}
          <rect x={FX0} y={FY0} width={FX1 - FX0} height={FY1 - FY0} pathLength={1} strokeDasharray={1} strokeDashoffset={dash} stroke={C.silverMid} strokeWidth={1.25} opacity={0.28} />
        </g>

        <Diamonds cx={960} y={FY0} p={latticeP} />
        <Diamonds cx={960} y={FY1} p={latticeP} />

        {/* Central golden divider hairline parting Line 1 & Line 2 cleanly */}
        {dividerP > 0.01 && (
          <line
            x1={960 - 440 * dividerP}
            x2={960 + 440 * dividerP}
            y1={568}
            y2={568}
            stroke={C.gold}
            strokeWidth={2}
            opacity={0.75 * dividerP}
          />
        )}

        {/* Anamorphic ignition flare blade on impact frame */}
        {bladeOut > 0.01 && (
          <line
            x1={960 - 680 * bladeIn}
            x2={960 + 680 * bladeIn}
            y1={460}
            y2={460}
            stroke={C.goldHi}
            strokeWidth={3.5 * bladeOut}
            opacity={0.68 * bladeOut}
          />
        )}

        {/* Signature podcast waveform underline & central crimson diamond crest */}
        <g opacity={crestP}>
          <line x1={960 - 430 * crestP} x2={960 - 82} y1={812} y2={812} stroke={C.gold} strokeWidth={2.5} opacity={0.9} />
          <line x1={960 + 82} x2={960 + 430 * crestP} y1={812} y2={812} stroke={C.gold} strokeWidth={2.5} opacity={0.9} />
          {WAVE_BARS.map((h, i) => {
            const dx = 28 + i * 10;
            const hh = (h * crestP) / 2;
            return (
              <g key={i} stroke={i % 2 === 0 ? C.goldHi : C.silver} strokeWidth={2.5} strokeLinecap="round" opacity={0.88}>
                <line x1={960 - dx} x2={960 - dx} y1={812 - hh} y2={812 + hh} />
                <line x1={960 + dx} x2={960 + dx} y1={812 - hh} y2={812 + hh} />
              </g>
            );
          })}
          <polygon points="960,799 973,812 960,825 947,812" fill={C.red} stroke={C.goldHi} strokeWidth={2} />
        </g>
      </svg>

      {/* Unified two-tone sculptural Ethiopic title lockup */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 70 }}>
        <div style={{ marginTop: -36 }}>
          <KineticTypography
            text={TITLE_LINE_1}
            fontSize={340}
            frame={frame}
            start={start}
            dur={32}
            wipeDirection="center"
            sweep={sweep}
            sweepStrength={0.44}
            tone="gold"
            depth={12}
          />
          <div style={{ marginTop: 14 }}>
            <KineticTypography
              text={TITLE_LINE_2}
              fontSize={184}
              weight={900}
              frame={frame}
              start={start + 6}
              dur={32}
              wipeDirection="top"
              letterSpacing={12}
              sweep={sweep}
              sweepStrength={0.36}
              tone="silver"
              depth={8}
            />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
