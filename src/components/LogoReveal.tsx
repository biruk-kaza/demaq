import React from "react";
import { AbsoluteFill } from "remotion";
import { C, outExpo, prog } from "../styles/theme";
import { KineticTypography } from "./KineticTypography";

export const TITLE_LINE_1 = "ደማቅ";
export const TITLE_LINE_2 = "ፖድካስት";

type Props = {
  frame: number; // absolute
  start: number; // frame the reveal begins (brand impact)
  /** absolute frame the final underline + second sweep begins */
  finalAt: number;
};

const FX0 = 330;
const FX1 = 1590;
const FY0 = 150;
const FY1 = 930;
const L = 120; // bracket arm length

/** Corner bracket path, drawn from the corner outward. */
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
        const s = (mid ? 15 : 10) * k;
        return (
          <g key={i} opacity={k}>
            <polygon points={`${cx + d},${y - s} ${cx + d + s},${y} ${cx + d},${y + s} ${cx + d - s},${y}`} fill="none" stroke={C.gold} strokeWidth={2.4} />
            <circle cx={cx + d} cy={y} r={mid ? 3.5 : 2} fill={mid ? C.redGlow : C.goldHi} />
          </g>
        );
      })}
    </g>
  );
};

/** The signature lockup: bracketed film-frame, dimensional gold title, geometric ornaments. */
export const LogoReveal: React.FC<Props> = ({ frame, start, finalAt }) => {
  const t = frame - start;
  const frameP = prog(frame, start + 2, 34, outExpo);
  const latticeP = prog(frame, start + 30, 34, outExpo);
  const lineP = prog(frame, finalAt + 4, 30, outExpo);
  const sweep1 = prog(frame, start + 50, 34, (x) => x);
  const sweep2 = prog(frame, finalAt, 38, (x) => x);
  const sweep = frame < finalAt ? (sweep1 > 0 && sweep1 < 1 ? sweep1 : -1) : sweep2 > 0 && sweep2 < 1 ? sweep2 : -1;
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
            <path key={i} d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={dash} stroke={C.gold} strokeWidth={5} />
          ))}
          {/* hairline frame, drawn from the top-centre outward */}
          <rect x={FX0} y={FY0} width={FX1 - FX0} height={FY1 - FY0} pathLength={1} strokeDasharray={1} strokeDashoffset={dash} stroke={C.goldMid} strokeWidth={1.5} opacity={0.45} />
        </g>
        <Diamonds cx={960} y={FY0} p={latticeP} />
        <Diamonds cx={960} y={FY1} p={latticeP} />
        {/* final underline */}
        <g opacity={lineP}>
          <line x1={960 - 430 * lineP} x2={960 - 24} y1={812} y2={812} stroke={C.gold} strokeWidth={3} />
          <line x1={960 + 24} x2={960 + 430 * lineP} y1={812} y2={812} stroke={C.gold} strokeWidth={3} />
          <polygon points="960,798 974,812 960,826 946,812" fill={C.red} stroke={C.goldHi} strokeWidth={2} />
        </g>
      </svg>

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 70 }}>
        <div style={{ marginTop: -40 }}>
          <KineticTypography text={TITLE_LINE_1} fontSize={340} frame={frame} start={start + 6} stagger={4} sweep={sweep} depth={14} />
          <div style={{ marginTop: 4 }}>
            <KineticTypography text={TITLE_LINE_2} fontSize={196} weight={900} frame={frame} start={start + 22} stagger={3} letterSpacing={10} sweep={sweep} depth={10} />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
