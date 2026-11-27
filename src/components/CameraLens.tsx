import React from "react";
import { C } from "../styles/theme";

type Props = {
  size: number;
  /** 0 = closed iris, 1 = fully open */
  aperture: number;
  /** 0..1 sweep position of the glass reflection (<0 or >1 hides it) */
  reflection: number;
  /** rotation of the focus ring in degrees */
  ringRotate?: number;
  /** extra glow 0..1 (lens flare intensity) */
  flare?: number;
};

const BLADES = 9;

/** Cinema lens, front-on, fully vector. */
export const CameraLens: React.FC<Props> = ({ size, aperture, reflection, ringRotate = 0, flare = 0 }) => {
  const irisR = 70 + aperture * 150;
  const blades = Array.from({ length: BLADES }, (_, i) => {
    const a = (i / BLADES) * 360 + aperture * 38;
    return (
      <polygon
        key={i}
        points={`0,${-irisR} 240,${-120} 240,${-330} 0,${-330}`}
        fill="url(#blade)"
        stroke="#000"
        strokeWidth={1.5}
        transform={`rotate(${a})`}
        opacity={0.98}
      />
    );
  });
  const ticks = Array.from({ length: 72 }, (_, i) => (
    <line
      key={i}
      x1={0}
      y1={-452}
      x2={0}
      y2={i % 6 === 0 ? -418 : -432}
      stroke={i % 18 === 0 ? C.goldHi : i % 6 === 0 ? C.silver : "#5a606c"}
      strokeWidth={i % 6 === 0 ? 3.5 : 1.8}
      transform={`rotate(${i * 5})`}
      opacity={i % 6 === 0 ? 0.92 : 0.72}
    />
  ));
  const refX = -300 + reflection * 600;
  return (
    <svg width={size} height={size} viewBox="-500 -500 1000 1000" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="barrel" cx="50%" cy="50%" r="55%">
          <stop offset="0" stopColor="#2b2b31" />
          <stop offset="0.7" stopColor="#101013" />
          <stop offset="1" stopColor="#050506" />
        </radialGradient>
        <radialGradient id="glass" cx="50%" cy="50%" r="65%">
          <stop offset="0" stopColor="#0a1220" />
          <stop offset="0.5" stopColor="#04070e" />
          <stop offset="1" stopColor="#010204" />
        </radialGradient>
        <linearGradient id="blade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#26262d" />
          <stop offset="1" stopColor="#09090c" />
        </linearGradient>
        <linearGradient id="goldRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.goldHi} />
          <stop offset="0.5" stopColor={C.goldMid} />
          <stop offset="1" stopColor={C.goldDeep} />
        </linearGradient>
        <linearGradient id="steelRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8d94a0" />
          <stop offset="0.5" stopColor="#3c404a" />
          <stop offset="1" stopColor="#1b1d22" />
        </linearGradient>
        <linearGradient id="streak" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff6dc" stopOpacity="0.65" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="flare" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={C.goldHi} stopOpacity="0.55" />
          <stop offset="0.35" stopColor={C.amber} stopOpacity="0.16" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="coatAmber" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={C.amber} stopOpacity="0.24" />
          <stop offset="0.65" stopColor={C.amber} stopOpacity="0.06" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="coatRed" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={C.red} stopOpacity="0.22" />
          <stop offset="0.65" stopColor={C.red} stopOpacity="0.05" />
          <stop offset="1" stopColor={C.red} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="coatBlue" cx="50%" cy="50%" r="50%">
          <stop offset="0.6" stopColor="#6fa2ff" stopOpacity="0" />
          <stop offset="0.88" stopColor="#6fa2ff" stopOpacity="0.14" />
          <stop offset="1" stopColor="#6fa2ff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="glassClip">
          <circle r={238} />
        </clipPath>
      </defs>

      <circle r={490} fill="url(#barrel)" />
      <circle r={486} fill="none" stroke="#3b3b43" strokeWidth={3} />
      <g transform={`rotate(${ringRotate})`}>{ticks}</g>
      <circle r={398} fill="none" stroke="url(#steelRing)" strokeWidth={7} />
      <circle r={372} fill="none" stroke="#000" strokeWidth={14} />
      <circle r={350} fill="none" stroke="#2c2c33" strokeWidth={3} />
      <circle r={300} fill="none" stroke="url(#steelRing)" strokeWidth={2.5} opacity={0.65} />
      <circle r={262} fill="#000" />
      <circle r={246} fill="none" stroke="url(#goldRing)" strokeWidth={4} />

      <circle r={238} fill="url(#glass)" />
      <g clipPath="url(#glassClip)">
        <g>{blades}</g>
        {/* deep pupil vignette inside the iris */}
        <circle r={238} fill="url(#glass)" opacity={0.42} />
        {/* soft anti-reflective optical coating reflections (concentric pupil coating stays dead center) */}
        <ellipse cx={-68} cy={-88} rx={138} ry={58} fill="url(#coatAmber)" transform="rotate(-28 -68 -88)" />
        <ellipse cx={68} cy={88} rx={118} ry={50} fill="url(#coatRed)" transform="rotate(-28 68 88)" />
        <circle cx={0} cy={0} r={176} fill="url(#coatBlue)" />
        <path d="M -185 -90 A 210 210 0 0 1 -65 -195" fill="none" stroke="#fff6dc" strokeWidth={3} strokeLinecap="round" opacity={0.28} />
        <rect x={refX - 60} y={-300} width={120} height={600} fill="url(#streak)" transform={`skewX(-22) translate(${0} 0)`} opacity={reflection > -0.1 && reflection < 1.1 ? 1 : 0} />
      </g>
      <circle r={238} fill="none" stroke="#000" strokeWidth={6} opacity={0.6} />
      {flare > 0 && <circle r={520} fill="url(#flare)" opacity={flare} />}
    </svg>
  );
};
