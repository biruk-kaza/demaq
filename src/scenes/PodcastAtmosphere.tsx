import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { LightSweep } from "../components/LightSweep";
import { ParticleSystem } from "../components/ParticleSystem";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, outExpo, prog } from "../styles/theme";

/**
 * PHASE 3 (4.70s - 8.40s @ 60fps): The Podcast Atmosphere.
 * Arrives via smooth R->L camera whip deceleration matching the sweeping clapperboard momentum,
 * glides seamlessly into warm condenser mic focus without any step brightness spike,
 * and transitions organically via soft optical chiaroscuro into Scene 4's sculpted frequency core.
 */
export const PodcastAtmosphere: React.FC = () => {
  const f = useAbsFrame(PHASE.podcast.from);

  // Smooth lateral pan matching EntertainmentMontage's whip momentum (F282..F348)
  const slideIn = prog(f, PHASE.podcast.from, 60, outExpo);
  // Continuous purposeful dolly destination toward microphone grille center
  const dolly = prog(f, 326, 170, inOutCubic);

  const scale = 1.08 - 0.03 * slideIn + 0.14 * dolly;
  const panX = 160 * (1 - slideIn) - 24 * dolly;
  const panY = -14 * dolly;

  // Smooth bell-shaped acoustic breathing swell around EV.mic (ZERO 1-frame step jump!)
  const micAttack = prog(f, EV.mic - 6, 10, outExpo);
  const micRelease = Math.exp(-Math.max(0, f - (EV.mic + 4)) * 0.055);
  const micAccent = micAttack * micRelease;

  const studioSweep = prog(f, EV.mic + 10, 62, inOutCubic);

  // Gentle concentric acoustic resonance waves on windscreen capsule (x=920, y=490)
  const pulseP = prog(f, EV.mic, 60, outExpo);
  const pulse2P = prog(f, EV.mic + 16, 62, outExpo);

  // Organic chiaroscuro isolation into BrandAnticipation (F452..F498)
  const toBrand = prog(f, EV.anticipation - 16, 42, inOutCubic);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Backdrop warmth={0.36 - 0.06 * toBrand} glowY={48} grainSeed={5} />

      <AbsoluteFill style={{ opacity: 1 - 0.62 * toBrand }}>
        <AbsoluteFill
          style={{
            transform: `translate(${panX}px, ${panY}px) scale(${scale})`,
            transformOrigin: "50% 46%",
          }}
        >
          <Img
            src={staticFile("assets/images/references/studio-mic-desk.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "52% 46%",
              filter: `contrast(1.06) brightness(${(0.95 + 0.06 * micAccent - 0.18 * toBrand).toFixed(3)}) ${toBrand > 0.02 ? `blur(${(toBrand * 8).toFixed(2)}px)` : ""}`,
            }}
          />
        </AbsoluteFill>

        {/* Balanced warm chiaroscuro room vignette framing focus on condenser capsule */}
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at 49% 46%, rgba(8,6,4,${(0.04 + 0.16 * toBrand).toFixed(3)}) 24%, rgba(5,5,7,${(0.54 + 0.34 * toBrand).toFixed(3)}) 90%)`,
          }}
        />

        {(pulseP > 0 && pulseP < 1) || (pulse2P > 0 && pulse2P < 1) ? (
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            {pulseP > 0 && pulseP < 1 && (
              <circle
                cx={920}
                cy={490}
                r={58 + pulseP * 230}
                fill="none"
                stroke={C.goldHi}
                strokeWidth={2 * (1 - pulseP)}
                opacity={(1 - pulseP) * 0.38}
              />
            )}
            {pulse2P > 0 && pulse2P < 1 && (
              <circle
                cx={920}
                cy={490}
                r={58 + pulse2P * 300}
                fill="none"
                stroke={C.amber}
                strokeWidth={1.5 * (1 - pulse2P)}
                opacity={(1 - pulse2P) * 0.28}
              />
            )}
          </svg>
        ) : null}

        <LightSweep p={studioSweep} width={520} opacity={0.18} color="rgba(255,232,172,0.88)" />
        <Bloom x={920} y={490} r={460} opacity={0.14 + 0.10 * micAccent + 0.05 * toBrand} color={C.amber} />
      </AbsoluteFill>

      <ParticleSystem frame={f} count={18} seed={29} drift={0.28} opacity={0.34 * (1 - 0.55 * toBrand)} />
    </AbsoluteFill>
  );
};
