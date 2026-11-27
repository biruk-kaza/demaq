import React from "react";
import { C } from "../styles/theme";

type Props = {
  width: number;
  /** arm angle in degrees: negative = open, 0 = closed */
  armAngle: number;
  /** 0..1 diagonal specular key light sweep across the slate surface */
  sheen?: number;
};

/** Studio cinema clapperboard with brushed bevel shading, warm tungsten rim highlight, and machined hinge plate. */
export const Clapperboard: React.FC<Props> = ({ width, armAngle, sheen = -1 }) => {
  const stripes = (y: number, flip: boolean) =>
    Array.from({ length: 9 }, (_, i) => {
      const x = i * 120 - 30;
      return (
        <polygon
          key={i}
          points={
            flip
              ? `${x},${y + 70} ${x + 60},${y + 70} ${x + 120},${y} ${x + 60},${y}`
              : `${x},${y} ${x + 60},${y} ${x + 120},${y + 70} ${x + 60},${y + 70}`
          }
          fill={i % 2 === 0 ? "url(#cg)" : "#0b0b0e"}
        />
      );
    });

  const sheenX = -420 + sheen * 1840;

  return (
    <svg width={width} height={(width * 760) / 1000} viewBox="0 0 1000 760" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="cg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6f1e6" />
          <stop offset="0.55" stopColor="#c4bfba" />
          <stop offset="1" stopColor="#727987" />
        </linearGradient>
        <linearGradient id="cbody" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#272930" />
          <stop offset="0.5" stopColor="#16171c" />
          <stop offset="1" stopColor="#090a0d" />
        </linearGradient>
        <linearGradient id="rimLight" x1="1" y1="0" x2="0.2" y2="0.8">
          <stop offset="0" stopColor={C.goldHi} stopOpacity="0.65" />
          <stop offset="0.35" stopColor={C.amber} stopOpacity="0.22" />
          <stop offset="1" stopColor="#4c4f5c" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id="hingeMetal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.silverHi} />
          <stop offset="0.5" stopColor="#7e8592" />
          <stop offset="1" stopColor="#32353d" />
        </linearGradient>
        <linearGradient id="slateSheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff3d1" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff3d1" stopOpacity="0.22" />
          <stop offset="1" stopColor="#fff3d1" stopOpacity="0" />
        </linearGradient>
        <clipPath id="armClip">
          <rect x={0} y={0} width={1000} height={70} rx={6} />
        </clipPath>
        <clipPath id="topClip">
          <rect x={0} y={0} width={1000} height={70} rx={6} />
        </clipPath>
        <clipPath id="bodyClip">
          <rect x={0} y={180} width={1000} height={560} rx={14} />
        </clipPath>
      </defs>

      {/* Matte slate body with warm right-edge tungsten key rim */}
      <rect x={0} y={180} width={1000} height={560} rx={14} fill="url(#cbody)" stroke="url(#rimLight)" strokeWidth={4} />
      <rect x={6} y={186} width={988} height={548} rx={10} fill="none" stroke="rgba(255,241,191,0.14)" strokeWidth={1.5} />

      {sheen > 0 && sheen < 1 && (
        <g clipPath="url(#bodyClip)">
          <rect x={sheenX} y={140} width={340} height={680} fill="url(#slateSheen)" transform="skewX(-22)" />
        </g>
      )}

      <g clipPath="url(#topClip)" transform="translate(0 110)">
        <rect width={1000} height={70} fill="#09090b" />
        {stripes(0, true)}
      </g>
      <rect x={0} y={110} width={1000} height={70} rx={6} fill="none" stroke="#4c4f5c" strokeWidth={2.5} />

      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line
            x1={42}
            x2={958}
            y1={292 + i * 110}
            y2={292 + i * 110}
            stroke={i === 0 ? C.gold : C.silverMid}
            strokeWidth={i === 0 ? 2.5 : 1.8}
            opacity={i === 0 ? 0.75 : 0.38}
          />
          <rect
            x={42}
            y={254 + i * 110}
            width={i === 0 ? 180 : 100 + i * 36}
            height={11}
            rx={5.5}
            fill={i === 0 ? C.gold : C.silver}
            opacity={i === 0 ? 0.58 : 0.28}
          />
        </g>
      ))}
      <line x1={500} x2={500} y1={194} y2={724} stroke={C.silverMid} strokeWidth={1.8} opacity={0.28} />
      <circle cx={936} cy={236} r={7} fill={C.redGlow} opacity={0.85} />

      <g transform={`rotate(${armAngle} 16 110)`}>
        <rect x={0} y={40} width={1000} height={70} rx={6} fill="#09090b" />
        <g clipPath="url(#armClip)" transform="translate(0 40)">
          {stripes(0, false)}
        </g>
        <rect x={0} y={40} width={1000} height={70} rx={6} fill="none" stroke="url(#rimLight)" strokeWidth={3} />
      </g>

      <path d="M -8 102 L 96 102 L 72 192 L -8 192 Z" fill="url(#hingeMetal)" stroke="#16171c" strokeWidth={3} />
      <circle cx={18} cy={126} r={9} fill="#202229" stroke={C.silver} strokeWidth={2.5} />
      <circle cx={58} cy={148} r={7} fill="#202229" stroke={C.silverMid} strokeWidth={2} />
      <circle cx={22} cy={170} r={7} fill="#202229" stroke={C.silverMid} strokeWidth={2} />
    </svg>
  );
};
