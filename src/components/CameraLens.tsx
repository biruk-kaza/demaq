import React from "react";
import { C } from "../styles/theme";

type Props = {
  size: number;
  /** 0 = closed iris, 1 = wide open, >1 = retracted behind barrel edge */
  aperture: number;
  /** 0..1 sweep position of the glass reflection (<0 or >1 hides it) */
  reflection: number;
  /** rotation of the focus ring in degrees */
  ringRotate?: number;
  /** extra glow 0..1 (lens flare intensity) */
  flare?: number;
  /** 0..1 transparency of the central glass aperture portal (used during transition into Scene 2) */
  portalOpen?: number;
};

const BLADES = 9;

/** Cinema prime lens, front-on, dead center, warm obsidian-gold-crimson studio optics (zero cold blue). */
export const CameraLens: React.FC<Props> = ({
  size,
  aperture,
  reflection,
  ringRotate = 0,
  flare = 0,
  portalOpen = 0,
}) => {
  // Clamp inner iris blade edge smoothly from r=54 (stopped down) to r=238 (fully recessed)
  const clampedAp = Math.max(0, Math.min(1.12, aperture));
  const irisR = 54 + clampedAp * 165;
  const blades = Array.from({ length: BLADES }, (_, i) => {
    const a = (i / BLADES) * 360 + clampedAp * 42;
    const tipR = Math.min(238, irisR);
    return (
      <polygon
        key={i}
        points={`0,${-tipR} 230,${-Math.max(96, tipR * 0.56)} 245,-320 0,-320`}
        fill="url(#blade)"
        stroke="#060607"
        strokeWidth={1.5}
        transform={`rotate(${a})`}
        opacity={Math.max(0, Math.min(0.98, 1.15 - clampedAp * 0.95))}
      />
    );
  });

  const ticks = Array.from({ length: 72 }, (_, i) => (
    <line
      key={i}
      x1={0}
      y1={-454}
      x2={0}
      y2={i % 6 === 0 ? -418 : -434}
      stroke={i % 18 === 0 ? C.goldHi : i % 6 === 0 ? C.silver : "#5a606c"}
      strokeWidth={i % 6 === 0 ? 3.5 : 1.8}
      transform={`rotate(${i * 5})`}
      opacity={i % 6 === 0 ? 0.94 : 0.7}
    />
  ));

  const refX = -300 + reflection * 600;
  const glassOpacity = Math.max(0, 1 - portalOpen);

  return (
    <svg width={size} height={size} viewBox="-500 -500 1000 1000" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="barrel" cx="50%" cy="50%" r="55%">
          <stop offset="0" stopColor="#2c2927" />
          <stop offset="0.72" stopColor="#121113" />
          <stop offset="1" stopColor="#050506" />
        </radialGradient>
        <radialGradient id="glass" cx="50%" cy="50%" r="65%">
          <stop offset="0" stopColor="#18130e" />
          <stop offset="0.52" stopColor="#090707" />
          <stop offset="1" stopColor="#020203" />
        </radialGradient>
        <linearGradient id="blade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#262428" />
          <stop offset="1" stopColor="#0a0a0c" />
        </linearGradient>
        <linearGradient id="goldRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.goldHi} />
          <stop offset="0.5" stopColor={C.goldMid} />
          <stop offset="1" stopColor={C.goldDeep} />
        </linearGradient>
        <linearGradient id="steelRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9ca2ad" />
          <stop offset="0.5" stopColor="#424650" />
          <stop offset="1" stopColor="#191a1f" />
        </linearGradient>
        <linearGradient id="streak" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff4d4" stopOpacity="0.58" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="flare" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={C.goldHi} stopOpacity="0.48" />
          <stop offset="0.38" stopColor={C.amber} stopOpacity="0.14" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="coatAmber" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={C.amber} stopOpacity="0.22" />
          <stop offset="0.65" stopColor={C.amber} stopOpacity="0.05" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="coatRed" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={C.red} stopOpacity="0.18" />
          <stop offset="0.65" stopColor={C.red} stopOpacity="0.04" />
          <stop offset="1" stopColor={C.red} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="coatChampagne" cx="50%" cy="50%" r="50%">
          <stop offset="0.68" stopColor={C.gold} stopOpacity="0" />
          <stop offset="0.92" stopColor={C.goldHi} stopOpacity="0.14" />
          <stop offset="1" stopColor={C.goldHi} stopOpacity="0" />
        </radialGradient>
        <clipPath id="glassClip">
          <circle r={238} />
        </clipPath>
        {/* Annular cutout keeps the outer machined barrel solid while letting the glass core turn crystal clear */}
        <mask id="barrelHoleMask">
          <rect x={-520} y={-520} width={1040} height={1040} fill="white" />
          <circle cx={0} cy={0} r={236} fill="black" />
        </mask>
      </defs>

      {/* Outer machined barrel & focus markings */}
      <g mask={portalOpen > 0.01 ? "url(#barrelHoleMask)" : undefined}>
        <circle r={490} fill="url(#barrel)" />
        <circle r={486} fill="none" stroke="#3d3b41" strokeWidth={3} />
        <g transform={`rotate(${ringRotate})`}>{ticks}</g>
        <circle r={398} fill="none" stroke="url(#steelRing)" strokeWidth={7} />
        <circle r={372} fill="none" stroke="#000" strokeWidth={14} />
        <circle r={350} fill="none" stroke="#2c2b30" strokeWidth={3} />
        <circle r={300} fill="none" stroke="url(#steelRing)" strokeWidth={2.5} opacity={0.68} />
        <circle r={262} fill="#050506" />
      </g>

      {/* Central glass element & iris blades — fades cleanly open as portalOpen approaches 1 */}
      {glassOpacity > 0.005 && (
        <g opacity={glassOpacity}>
          <circle r={238} fill="url(#glass)" />
          <g clipPath="url(#glassClip)">
            <g>{blades}</g>
            <circle r={238} fill="url(#glass)" opacity={0.36} />
            <ellipse cx={-68} cy={-88} rx={138} ry={58} fill="url(#coatAmber)" transform="rotate(-28 -68 -88)" />
            <ellipse cx={68} cy={88} rx={118} ry={50} fill="url(#coatRed)" transform="rotate(-28 68 88)" />
            <circle cx={0} cy={0} r={182} fill="url(#coatChampagne)" />
            <path d="M -185 -90 A 210 210 0 0 1 -65 -195" fill="none" stroke="#fff6dc" strokeWidth={3} strokeLinecap="round" opacity={0.32} />
            <rect
              x={refX - 60}
              y={-300}
              width={120}
              height={600}
              fill="url(#streak)"
              transform="skewX(-22)"
              opacity={reflection > -0.1 && reflection < 1.1 ? 1 : 0}
            />
          </g>
        </g>
      )}

      {/* Gold brass filter ring stays illuminated around the aperture portal as it clears viewport */}
      <circle r={244} fill="none" stroke="url(#goldRing)" strokeWidth={4.5} />
      <circle r={238} fill="none" stroke="#000" strokeWidth={5} opacity={0.55 * glassOpacity} />
      {flare > 0 && <circle r={520} fill="url(#flare)" opacity={flare * glassOpacity} />}
    </svg>
  );
};
