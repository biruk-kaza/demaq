import React from "react";
import { C } from "../styles/theme";

type Props = {
  height: number;
  /** 0..1 on-air ring intensity */
  onAir: number;
};

/** Broadcast condenser microphone on a boom, vector. */
export const PodcastMicrophone: React.FC<Props> = ({ height, onAir }) => {
  const grid = Array.from({ length: 11 }, (_, i) => (
    <line key={`h${i}`} x1={-96} x2={96} y1={-250 + i * 30} y2={-250 + i * 30} stroke="#000" strokeWidth={3} opacity={0.5} />
  ));
  const gridV = Array.from({ length: 7 }, (_, i) => (
    <line key={`v${i}`} x1={-72 + i * 24} x2={-72 + i * 24} y1={-270} y2={60} stroke="#000" strokeWidth={3} opacity={0.5} />
  ));
  return (
    <svg height={height} width={(height * 420) / 900} viewBox="-210 -330 420 900" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="mgold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={C.goldDeep} />
          <stop offset="0.35" stopColor={C.goldHi} />
          <stop offset="0.7" stopColor={C.goldMid} />
          <stop offset="1" stopColor={C.goldDeep} />
        </linearGradient>
        <linearGradient id="mbody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0c0c0e" />
          <stop offset="0.4" stopColor="#3a3a42" />
          <stop offset="1" stopColor="#0a0a0c" />
        </linearGradient>
        <clipPath id="capsule">
          <rect x={-100} y={-275} width={200} height={340} rx={100} />
        </clipPath>
        <radialGradient id="onair" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={C.redGlow} stopOpacity="0.9" />
          <stop offset="1" stopColor={C.red} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={-100} rx={190} ry={260} fill="url(#onair)" opacity={onAir * 0.55} />
      <g clipPath="url(#capsule)">
        <rect x={-100} y={-275} width={200} height={340} fill="url(#mbody)" />
        {grid}
        {gridV}
        <rect x={-100} y={-275} width={200} height={340} fill="url(#mgold)" opacity={0.18} />
      </g>
      <rect x={-100} y={-275} width={200} height={340} rx={100} fill="none" stroke="url(#mgold)" strokeWidth={8} />
      <rect x={-112} y={-30} width={224} height={26} rx={13} fill="url(#mgold)" />
      <rect x={-112} y={-30} width={224} height={26} rx={13} fill="none" stroke={C.red} strokeWidth={3} opacity={onAir} />
      <path d="M -125 -10 Q -125 150 0 150 Q 125 150 125 -10" fill="none" stroke="url(#mgold)" strokeWidth={10} strokeLinecap="round" />
      <rect x={-14} y={150} width={28} height={300} fill="url(#mbody)" />
      <rect x={-130} y={440} width={260} height={26} rx={13} fill="url(#mgold)" />
    </svg>
  );
};
