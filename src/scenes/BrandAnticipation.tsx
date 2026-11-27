import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom, LightCones } from "../components/CinematicLighting";
import { LightSweep } from "../components/LightSweep";
import { ParticleSystem } from "../components/ParticleSystem";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, outExpo, prog } from "../styles/theme";

const WAVE_SAMPLES = 96;
const smoothAccel = Easing.bezier(0.42, 0, 0.25, 1);
const inCubic = Easing.in(Easing.cubic);

const buildWavePath = (
  cx: number,
  cy: number,
  span: number,
  amp: number,
  phase: number,
  harmonics: number,
): string => {
  const xStart = cx - span / 2;
  const pts: string[] = [];
  for (let i = 0; i <= WAVE_SAMPLES; i++) {
    const u = i / WAVE_SAMPLES;
    const env = Math.pow(Math.sin(Math.PI * u), 1.6);
    const wave =
      Math.sin(u * Math.PI * harmonics * 2 - phase) * 0.62 +
      Math.sin(u * Math.PI * (harmonics * 1.5) * 2 + phase * 1.35) * 0.28 +
      Math.cos(u * Math.PI * (harmonics * 2.5) * 2 - phase * 0.8) * 0.1;
    const x = xStart + u * span;
    const y = cy + wave * amp * env;
    pts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
};

/**
 * PHASE 4 (7.60s - 11.00s @ 60fps): Architectural Sound & Lens Convergence.
 * Bridges the glowing podcast microphone smoothly into sculpted charcoal-gold ribbon space:
 *  - Continuous camera track & scale settling cleanly onto BrandReveal's (-16px, 1.04) exact coordinates at F648.
 *  - Active harmonic audio waves & calibrated 36-tick optical dial accelerating smoothly right into F648
 *    (zero static dead hold at F630..644!), while lingering cleanly under BrandReveal's 10-frame emergence.
 */
export const BrandAnticipation: React.FC = () => {
  const f = useAbsFrame(PHASE.anticipation.from);

  const enter = prog(f, PHASE.anticipation.from, 36, inOutCubic);

  // Camera motion runs continuously past F648 into F660 so there is zero frame velocity snap at cut
  const driftP = prog(f, EV.anticipation - 10, EV.brandImpact - (EV.anticipation - 10), inOutCubic);
  const bgOpacity = 0.52 + 0.18 * prog(f, EV.anticipation, 120, outExpo);
  const parX = 14 - 30 * driftP; // +14 -> -16px matching BrandReveal
  const bgScale = 1.12 - 0.08 * driftP; // 1.12 -> 1.04 matching BrandReveal

  const beamIntensity = 0.22 + 0.12 * prog(f, EV.riserStart, 102, smoothAccel);
  const beamTilt = 17 - 5 * driftP;
  const bgSheen = prog(f, 488, 108, inOutCubic);
  const guideP = prog(f, 476, 68, outExpo);

  // Calibrated optical ring accelerates continuously all the way into exact F648 climax (zero pause!)
  const dialIn = prog(f, PHASE.anticipation.from + 4, 34, outExpo);
  const compress = prog(f, EV.riserStart, EV.brandImpact - EV.riserStart, smoothAccel); // F546 -> F648!
  const finalSqueeze = prog(f, EV.brandImpact - 24, 24, inCubic); // smooth final acceleration curve cleanly into F648!
  const dialR = 320 - 220 * compress - 48 * finalSqueeze; // 320 -> 52px continuous up to F648!

  // Subtle acceleration in rotation speed as dial contracts
  const relF = Math.max(0, f - PHASE.anticipation.from);
  const dialRotCw = relF * 0.42 + compress * 42;
  const dialRotCcw = -relF * 0.28 - compress * 26;

  // Dissolve dial & waveforms smoothly *after* F648 as BrandReveal takes full opacity over 12 frames (F648..660)
  const handoffExpand = prog(f, EV.brandImpact, 12, outExpo);
  const dialRadiusOut = dialR + handoffExpand * 120;
  const hudFadeOut = 1 - prog(f, EV.brandImpact, 12, inOutCubic);

  // Harmonic studio soundwave swelling cleanly on musical suspension and tightening right into F648
  const waveSpread = 260 + 1140 * prog(f, 462, 44, outExpo) - 640 * compress - 220 * finalSqueeze;
  const beatSwell = 0.72 + 0.28 * Math.sin((relF / 36) * Math.PI * 2);
  const ampMain = 36 * beatSwell * (1 - 0.65 * compress) * (1 - 0.85 * finalSqueeze) + 1.2;
  const phase = relF * 0.13;

  const wave1 = buildWavePath(960, 520, waveSpread, ampMain, phase, 4.5);
  const wave2 = buildWavePath(960, 520, waveSpread * 0.92, ampMain * 0.64, -phase * 1.25 + 1.1, 6.2);
  const wave3 = buildWavePath(960, 520, waveSpread * 0.85, ampMain * 0.42, phase * 1.65 + 2.4, 8.0);

  const ticks = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const ang = (i / 36) * Math.PI * 2;
        const major = i % 3 === 0;
        return { ang, major };
      }),
    [],
  );

  const coreEnergy = 0.14 + 0.16 * compress + 0.18 * finalSqueeze;

  return (
    <AbsoluteFill style={{ opacity: enter }}>
      <AbsoluteFill style={{ transform: `translateX(${parX * 0.5}px) scale(${1.02 + 0.02 * driftP})` }}>
        <Backdrop warmth={0.32 + 0.08 * driftP} glowY={48} grainSeed={6} />
      </AbsoluteFill>

      {/* Sculpted charcoal-gold ribbons */}
      <AbsoluteFill style={{ opacity: bgOpacity, transform: `translateX(${parX}px) scale(${bgScale})` }}>
        <Img
          src={staticFile("assets/images/references/charcoal-gold-waves.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(1.06) contrast(1.12)" }}
        />
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse at center, rgba(5,5,7,0.14) 24%, rgba(5,5,7,0.84) 94%)",
          }}
        />
      </AbsoluteFill>

      <LightSweep p={bgSheen} width={540} opacity={0.12} color="rgba(255,234,172,0.85)" />
      <LightCones intensity={beamIntensity} color={C.gold} tilt={beamTilt} />
      <Bloom x={960} y={520} r={540 - 150 * compress} opacity={coreEnergy} color={compress > 0.6 ? C.goldHi : C.gold} />

      {/* Optical Dial + Studio Frequency Filaments */}
      <AbsoluteFill style={{ pointerEvents: "none", opacity: hudFadeOut }}>
        <svg width={1920} height={1080}>
          <defs>
            <linearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={C.gold} stopOpacity="0" />
              <stop offset="0.18" stopColor={C.gold} stopOpacity="0.85" />
              <stop offset="0.5" stopColor={C.goldHi} stopOpacity="1" />
              <stop offset="0.82" stopColor={C.gold} stopOpacity="0.85" />
              <stop offset="1" stopColor={C.gold} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="waveSilver" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={C.silverMid} stopOpacity="0" />
              <stop offset="0.5" stopColor={C.silverHi} stopOpacity="0.72" />
              <stop offset="1" stopColor={C.silverMid} stopOpacity="0" />
            </linearGradient>
          </defs>

          <g opacity={0.34 * guideP} stroke={C.silverMid} strokeWidth={1.35}>
            <line x1={330} x2={330 + 78 * guideP} y1={520} y2={520} />
            <line x1={1590 - 78 * guideP} x2={1590} y1={520} y2={520} />
            <line x1={960} x2={960} y1={150} y2={150 + 44 * guideP} />
            <line x1={960} x2={960} y1={930 - 44 * guideP} y2={930} />
          </g>

          <g opacity={dialIn}>
            <path d={wave3} fill="none" stroke="url(#waveSilver)" strokeWidth={1.25} opacity={0.55} />
            <path d={wave2} fill="none" stroke="url(#waveGrad)" strokeWidth={1.6} opacity={0.78} />
            <path d={wave1} fill="none" stroke="url(#waveGrad)" strokeWidth={2.4 + finalSqueeze * 1.4} opacity={0.95} />
          </g>

          <g transform="translate(960 520)" opacity={dialIn}>
            <g transform={`rotate(${dialRotCw})`}>
              <circle r={dialRadiusOut} fill="none" stroke={C.gold} strokeWidth={2 + compress * 1.5} opacity={0.68 + 0.28 * compress} />
              {ticks.map(({ ang, major }, i) => {
                const r0 = dialRadiusOut + (major ? 4 : 7);
                const r1 = dialRadiusOut + (major ? 18 : 13);
                return (
                  <line
                    key={i}
                    x1={Math.cos(ang) * r0}
                    y1={Math.sin(ang) * r0}
                    x2={Math.cos(ang) * r1}
                    y2={Math.sin(ang) * r1}
                    stroke={major ? C.goldHi : C.silverMid}
                    strokeWidth={major ? 1.8 : 1.1}
                    opacity={0.72 * (1 - 0.4 * compress)}
                  />
                );
              })}
            </g>

            <g transform={`rotate(${dialRotCcw})`} opacity={0.48 + 0.25 * compress}>
              <circle
                r={dialRadiusOut + 36 * (1 - 0.72 * compress)}
                fill="none"
                stroke={C.silver}
                strokeWidth={1.5}
                strokeDasharray="110 75"
              />
            </g>

            <g opacity={0.48 + 0.52 * compress} transform={`scale(${0.8 + 0.32 * compress + 0.22 * finalSqueeze})`}>
              <polygon points="0,-10 10,0 0,10 -10,0" fill={C.redGlow} stroke={C.goldHi} strokeWidth={1.6} />
            </g>
          </g>
        </svg>
      </AbsoluteFill>

      <ParticleSystem frame={f} count={24} seed={33} drift={0.34} opacity={0.34 * enter} />
    </AbsoluteFill>
  );
};
