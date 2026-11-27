import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom, LightCones } from "../components/CinematicLighting";
import { ParticleSystem } from "../components/ParticleSystem";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, outExpo, prog } from "../styles/theme";

/**
 * PHASE 4 (7.90s - 11.10s @ 60fps): The Brand Anticipation.
 * Transitions seamlessly out of studio ambience into sculpted charcoal-gold geometry,
 * overhead studio beams, and converging optical focus rings that draw the eye dead center
 * to launch the Brand Reveal at 11.00s (F660) without premature title spoilers.
 */
export const BrandAnticipation: React.FC = () => {
  const f = useAbsFrame(PHASE.anticipation.from);

  // Seamless cross-dissolve in over Scene 3 tail (474..506)
  const enter = prog(f, 474, 32, inOutCubic);
  const bgOpacity = 0.2 + 0.14 * prog(f, 480, 120, outExpo);

  // Subtle horizontal parallax landing cleanly at (-16px, scale 1.04) at f=660 to match BrandReveal
  const driftP = prog(f, 474, 186, inOutCubic);
  const parX = -16 * driftP;
  const bgScale = 1.02 + 0.02 * driftP;

  // Beams awaken gradually over Scene 4 to land at intensity 0.24 at f=660
  const beamIntensity = 0.24 * prog(f, 496, 120, outExpo);

  // Peripheral architectural reticle prepares gently (515..595)
  const guideP = prog(f, 515, 76, outExpo);

  // Converging center broadcast ring: enters gently at EV.riserStart (552),
  // tightens along smooth inOutCubic curve (604..660) down to exact r=40 at f=660
  const ringIn = prog(f, EV.riserStart, 36, outExpo);
  const converge = prog(f, 604, 56, inOutCubic);
  const ringR = 460 - 420 * converge;
  const centerCharge = 0.06 + 0.14 * prog(f, 560, 100, inOutCubic);

  return (
    <AbsoluteFill style={{ opacity: enter }}>
      <AbsoluteFill style={{ transform: `translateX(${parX * 0.5}px) scale(${1.025 + 0.015 * driftP})` }}>
        <Backdrop warmth={0.22 + 0.12 * prog(f, 480, 180)} glowY={48} grainSeed={6} />
      </AbsoluteFill>

      {/* Dark sculpted charcoal-gold wave background matching BrandReveal handoff state */}
      <AbsoluteFill style={{ opacity: bgOpacity, transform: `translateX(${parX}px) scale(${bgScale})` }}>
        <Img
          src={staticFile("assets/images/references/charcoal-gold-waves.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.85) contrast(1.08)" }}
        />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(5,5,7,0.38) 25%, rgba(5,5,7,0.92) 92%)" }} />
      </AbsoluteFill>

      <LightCones intensity={beamIntensity} color={C.gold} tilt={12} />
      <Bloom y={540} r={420 + 100 * converge} opacity={centerCharge} color={C.gold} />

      {/* Minimal architectural alignment reticles + converging optical focus ring */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <svg width={1920} height={1080}>
          {/* Subtle peripheral axis ticks preparing frame bounds */}
          <g opacity={0.24 * guideP} stroke={C.silverMid} strokeWidth={1.25}>
            <line x1={330} x2={330 + 64 * guideP} y1={540} y2={540} />
            <line x1={1590 - 64 * guideP} x2={1590} y1={540} y2={540} />
            <line x1={960} x2={960} y1={150} y2={150 + 36 * guideP} />
            <line x1={960} x2={960} y1={930 - 36 * guideP} y2={930} />
          </g>

          {/* Dual converging broadcast rings tightening to r=40 at exact BrandReveal downbeat (f=660) */}
          <circle
            cx={960}
            cy={540}
            r={ringR}
            fill="none"
            stroke={C.gold}
            strokeWidth={2 + converge * 2.5}
            opacity={ringIn * (0.55 + 0.35 * converge)}
          />
          <circle
            cx={960}
            cy={540}
            r={ringR + 24 * (1 - converge * 0.7)}
            fill="none"
            stroke={C.silverMid}
            strokeWidth={1.25}
            opacity={ringIn * 0.35}
          />
        </svg>
      </AbsoluteFill>

      <ParticleSystem frame={f} count={24} seed={33} drift={0.34} opacity={0.32 * enter} />
    </AbsoluteFill>
  );
};
