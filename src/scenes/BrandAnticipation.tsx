import React, { useMemo } from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom, LightCones } from "../components/CinematicLighting";
import { LightSweep } from "../components/LightSweep";
import { ParticleSystem } from "../components/ParticleSystem";
import { PHASE, EV } from "../timing";
import { C, inExpo, inOutCubic, outExpo, prog } from "../styles/theme";

const WAVE_SAMPLES = 96;

/**
 * Generates an SVG spline path for a studio audio filament anchored cleanly to zero at both ends
 * using a smooth raised-cosine (Hann) taper envelope so endpoints never snap sharply.
 */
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
    const u = i / WAVE_SAMPLES; // 0..1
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
 * PHASE 4 (7.80s - 10.90s @ 60fps): Sculpted Brand Anticipation.
 * Eliminates the dark visual vacuum completely by building an architectural bridge from
 * the studio microphone & camera lens into brand geometry:
 *  - Illuminated charcoal-gold textured architecture with camera tracking continuity into BrandReveal.
 *  - Audio waveform awakening from the microphone focus core, swelling with the D-minor chords
 *    before compressing tightly into a white-gold horizon blade.
 *  - Dual calibrated lens ticks (callback to Scene 1) converging smoothly onto the broadcast crimson diamond.
 *  - Crisp 150ms inhalation compress (F639..F648) priming the 10.80s title eruption.
 */
export const BrandAnticipation: React.FC = () => {
  const f = useAbsFrame(PHASE.anticipation.from);

  // Smooth handoff over Scene 3's illuminated chiaroscuro tail (F468..F498)
  const enter = prog(f, PHASE.anticipation.from, 28, inOutCubic);

  // Illuminated charcoal-gold ribbons clearly visible (0.50 -> 0.68), matching BrandReveal's (-16, scale 1.04) landing cleanly at F648!
  const driftP = prog(f, PHASE.anticipation.from, 180, inOutCubic);
  const bgOpacity = 0.48 + 0.2 * prog(f, EV.anticipation, 120, outExpo);
  const parX = 14 - 30 * driftP; // slides smoothly +14px -> -16px
  const bgScale = 1.12 - 0.08 * driftP; // settles 1.12 -> 1.04

  // Studio overhead beam cones brighten purposefully and align to exact BrandReveal tilt=12
  const beamIntensity = 0.2 + 0.12 * prog(f, EV.riserStart, 96, inOutCubic);
  const beamTilt = 17 - 5 * driftP;

  // Periodic sheen rolling slowly across the metallic charcoal-gold curves (F496..F596)
  const bgSheen = prog(f, 492, 108, inOutCubic);

  // Peripheral studio frame reticles establish FX0=330..FX1=1590 bounds
  const guideP = prog(f, 488, 64, outExpo);

  // Calibrated optical ring (echoes CameraLens ticks from Scene 1)
  const dialIn = prog(f, 474, 34, outExpo);
  const compress = prog(f, EV.riserStart, 87, inOutCubic); // F552..F639
  const inhale = prog(f, EV.vacuum, 9, inExpo); // crisp 150ms final squeeze F639..F648
  const dialR = 310 - 252 * compress - 14 * inhale; // 310 -> 58 -> 44px matching ShockRing origin!
  const dialRotCw = (f - PHASE.anticipation.from) * 0.36;
  const dialRotCcw = -(f - PHASE.anticipation.from) * 0.24;

  // Dual harmonic waveform spanning across center horizon, tapering smoothly into tight filament prior to impact
  const waveSpread = 240 + 1140 * prog(f, 470, 42, outExpo) - 620 * compress - 200 * inhale;
  const beatSwell = 0.72 + 0.28 * Math.sin(((f - PHASE.anticipation.from) / 36) * Math.PI * 2);
  const riserBoost = 1 + 0.55 * prog(f, EV.riserStart, 64, inOutCubic);
  const ampMain = (34 * beatSwell * riserBoost * (1 - 0.78 * compress)) * (1 - 0.88 * inhale) + 1.5;
  const phase = (f - PHASE.anticipation.from) * 0.12;

  const wave1 = buildWavePath(960, 520, waveSpread, ampMain, phase, 4.5);
  const wave2 = buildWavePath(960, 520, waveSpread * 0.92, ampMain * 0.64, -phase * 1.25 + 1.1, 6.2);
  const wave3 = buildWavePath(960, 520, waveSpread * 0.85, ampMain * 0.42, phase * 1.65 + 2.4, 8.0);

  // Calibration ticks around the primary optical ring
  const ticks = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const ang = (i / 36) * Math.PI * 2;
        const major = i % 3 === 0;
        return { ang, major };
      }),
    [],
  );

  // Central focal energy brightens into crisp white-gold blade charge right at F648
  const coreEnergy = 0.14 + 0.16 * compress + 0.24 * inhale;

  return (
    <AbsoluteFill style={{ opacity: enter }}>
      <AbsoluteFill style={{ transform: `translateX(${parX * 0.5}px) scale(${1.02 + 0.02 * driftP})` }}>
        <Backdrop warmth={0.3 + 0.1 * driftP} glowY={48} grainSeed={6} />
      </AbsoluteFill>

      {/* Clearly visible sculpted charcoal-gold background ribbons flowing continuously into BrandReveal */}
      <AbsoluteFill style={{ opacity: bgOpacity, transform: `translateX(${parX}px) scale(${bgScale})` }}>
        <Img
          src={staticFile("assets/images/references/charcoal-gold-waves.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(1.06) contrast(1.12)" }}
        />
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse at center, rgba(5,5,7,0.14) 24%, rgba(5,5,7,0.82) 94%)",
          }}
        />
      </AbsoluteFill>

      <LightSweep p={bgSheen} width={540} opacity={0.12} color="rgba(255,234,172,0.85)" />
      <LightCones intensity={beamIntensity} color={C.gold} tilt={beamTilt} />
      <Bloom x={960} y={520} r={520 - 140 * compress} opacity={coreEnergy} color={compress > 0.6 ? C.goldHi : C.gold} />

      {/* Precision Acoustic Filaments + Optical Lens Calibration Geometry */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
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

          {/* Subtle peripheral axis guides marking BrandReveal frame bounds (FX0=330..FX1=1590) */}
          <g opacity={0.34 * guideP} stroke={C.silverMid} strokeWidth={1.35}>
            <line x1={330} x2={330 + 78 * guideP} y1={520} y2={520} />
            <line x1={1590 - 78 * guideP} x2={1590} y1={520} y2={520} />
            <line x1={960} x2={960} y1={150} y2={150 + 44 * guideP} />
            <line x1={960} x2={960} y1={930 - 44 * guideP} y2={930} />
          </g>

          {/* Harmonic studio soundwaves evolving smoothly from center horizon */}
          <g opacity={dialIn}>
            <path d={wave3} fill="none" stroke="url(#waveSilver)" strokeWidth={1.25} opacity={0.55} />
            <path d={wave2} fill="none" stroke="url(#waveGrad)" strokeWidth={1.6} opacity={0.78} />
            <path d={wave1} fill="none" stroke="url(#waveGrad)" strokeWidth={2.4 + inhale * 1.4} opacity={0.95} />
          </g>

          {/* Charged horizontal white-gold filament right before F648 brand ignition */}
          {inhale > 0.05 && (
            <line
              x1={960 - 420 * (1 - 0.55 * inhale)}
              x2={960 + 420 * (1 - 0.55 * inhale)}
              y1={520}
              y2={520}
              stroke={C.goldHi}
              strokeWidth={1.8 + 2.2 * inhale}
              opacity={0.75 * inhale}
            />
          )}

          {/* Rotating calibrated optical ring (callback to Scene 1 cinema lens) */}
          <g transform={`translate(960 520)`} opacity={dialIn}>
            <g transform={`rotate(${dialRotCw})`}>
              <circle r={dialR} fill="none" stroke={C.gold} strokeWidth={2 + compress * 1.5} opacity={0.65 + 0.3 * compress} />
              {ticks.map(({ ang, major }, i) => {
                const r0 = dialR + (major ? 4 : 7);
                const r1 = dialR + (major ? 18 : 13);
                return (
                  <line
                    key={i}
                    x1={Math.cos(ang) * r0}
                    y1={Math.sin(ang) * r0}
                    x2={Math.cos(ang) * r1}
                    y2={Math.sin(ang) * r1}
                    stroke={major ? C.goldHi : C.silverMid}
                    strokeWidth={major ? 1.8 : 1.1}
                    opacity={0.72 * (1 - 0.45 * compress)}
                  />
                );
              })}
            </g>

            {/* Segmented outer brushed platinum gimbal arcs counter-rotating cleanly */}
            <g transform={`rotate(${dialRotCcw})`} opacity={0.48 + 0.25 * compress}>
              <circle
                r={dialR + 36 * (1 - 0.72 * compress)}
                fill="none"
                stroke={C.silver}
                strokeWidth={1.5}
                strokeDasharray="110 75"
              />
            </g>

            {/* Pinpoint broadcast crimson diamond tally beacon at optical axis */}
            <g opacity={0.45 + 0.55 * compress} transform={`scale(${0.8 + 0.35 * compress + 0.25 * inhale})`}>
              <polygon points="0,-10 10,0 0,10 -10,0" fill={C.redGlow} stroke={C.goldHi} strokeWidth={1.6} />
            </g>
          </g>
        </svg>
      </AbsoluteFill>

      <ParticleSystem frame={f} count={24} seed={33} drift={0.34} opacity={0.34 * enter} />
    </AbsoluteFill>
  );
};
