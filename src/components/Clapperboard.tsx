import React from "react";
import { C } from "../styles/theme";

type Props = {
  width: number;
  /** arm angle in degrees: negative = open, 0 = closed */
  armAngle: number;
};

/** Film clapperboard, vector. No text: purely graphic. */
export const Clapperboard: React.FC<Props> = ({ width, armAngle }) => {
  const stripes = (y: number, flip: boolean) =>
    Array.from({ length: 9 }, (_, i) => {
      const x = i * 120 - 30;
      return (
        <polygon
          key={i}
          points={flip ? `${x},${y + 70} ${x + 60},${y + 70} ${x + 120},${y} ${x + 60},${y}` : `${x},${y} ${x + 60},${y} ${x + 120},${y + 70} ${x + 60},${y + 70}`}
          fill={i % 2 === 0 ? "url(#cg)" : "#0a0a0c"}
        />
      );
    });
  return (
    <svg width={width} height={(width * 760) / 1000} viewBox="0 0 1000 760" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="cg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.goldHi} />
          <stop offset="0.55" stopColor={C.goldMid} />
          <stop offset="1" stopColor={C.goldDeep} />
        </linearGradient>
        <linearGradient id="cbody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25252b" />
          <stop offset="1" stopColor="#0d0d10" />
        </linearGradient>
        <clipPath id="armClip">
          <rect x={0} y={0} width={1000} height={70} rx={6} />
        </clipPath>
        <clipPath id="topClip">
          <rect x={0} y={0} width={1000} height={70} rx={6} />
        </clipPath>
      </defs>
      {/* body */}
      <rect x={0} y={180} width={1000} height={560} rx={14} fill="url(#cbody)" stroke="#3a3a42" strokeWidth={4} />
      <g clipPath="url(#topClip)" transform="translate(0 110)">
        <rect width={1000} height={70} fill="#0a0a0c" />
        {stripes(0, true)}
      </g>
      {/* data rules (abstract slate fields) */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={40} x2={960} y1={290 + i * 110} y2={290 + i * 110} stroke={C.gold} strokeWidth={3} opacity={0.55} />
          <rect x={40} y={252 + i * 110} width={90 + i * 40} height={14} rx={7} fill={C.gold} opacity={0.35} />
        </g>
      ))}
      <line x1={500} x2={500} y1={190} y2={730} stroke={C.gold} strokeWidth={3} opacity={0.45} />
      {/* clapper arm, hinged at left */}
      <g transform={`rotate(${armAngle} 14 110)`}>
        <rect x={0} y={40} width={1000} height={70} rx={6} fill="#0a0a0c" />
        <g clipPath="url(#armClip)" transform="translate(0 40)">{stripes(0, false)}</g>
        <rect x={0} y={40} width={1000} height={70} rx={6} fill="none" stroke="#3a3a42" strokeWidth={3} />
      </g>
      <circle cx={14} cy={110} r={16} fill="#999" stroke="#222" strokeWidth={4} />
    </svg>
  );
};
