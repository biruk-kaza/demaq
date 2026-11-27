import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { LightSweep } from "../components/LightSweep";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, outExpo, prog } from "../styles/theme";

/**
 * PHASE 3 (4.90s - 8.40s @ 60fps): The Podcast Atmosphere.
 * Revealed crisply behind the diagonal clapperboard boom-arm wipe (F294..F338) along a matching
 * camera trajectory, preserving the authentic photographic beauty of the warm broadcast studio,
 * peaking with acoustic presence pulses on the condenser mic at F342 (5.70s), and tapering smoothly
 * into optical chiaroscuro around the mic core as BrandAnticipation awakens (NO pitch-black abyss).
 */
export const PodcastAtmosphere: React.FC = () => {
  const f = useAbsFrame(PHASE.podcast.from);

  // Diagonal arrival track syncing cleanly with the wiping clapperboard's momentum (F294..F350)
  const slideIn = prog(f, PHASE.podcast.from, 48, outExpo);
  const drift = prog(f, 336, 150, inOutCubic);

  // Purposeful cinematographer push-in centering subtly toward the suspended broadcast microphone capsule
  const scale = 1.08 - 0.04 * slideIn + 0.14 * drift;
  const panX = 42 * (1 - slideIn) - 18 * drift;
  const panY = -14 * (1 - slideIn) - 12 * drift;

  const micAccent = f >= EV.mic ? Math.exp(-(f - EV.mic) * 0.07) : 0;
  const studioSweep = prog(f, EV.mic + 8, 56, inOutCubic);

  // Acoustic presence pulse radiating softly from the microphone windscreen (centered approx x=920, y=495)
  const pulseP = prog(f, EV.mic, 58, outExpo);
  const pulse2P = prog(f, EV.mic + 16, 62, outExpo);

  // Smooth transition into Scene 4 chiaroscuro without crushing screen to black hole:
  // outer studio recedes in subtle optical defocus while center tungsten glow hands directly to BrandAnticipation
  const toBrand = prog(f, EV.anticipation - 12, 34, inOutCubic);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Backdrop warmth={0.36 - 0.08 * toBrand} glowY={48} grainSeed={5} />

      <AbsoluteFill style={{ opacity: 1 - 0.65 * toBrand }}>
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
              filter: `contrast(1.07) brightness(${0.96 + 0.09 * micAccent - 0.22 * toBrand}) ${toBrand > 0.02 ? `blur(${toBrand * 8}px)` : ""}`,
            }}
          />
        </AbsoluteFill>

        {/* Controlled broadcast chiaroscuro vignette framing the warm studio without blacking out */}
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at 49% 46%, rgba(8,6,4,${0.04 + 0.18 * toBrand}) 22%, rgba(5,5,7,${0.56 + 0.34 * toBrand}) 90%)`,
          }}
        />

        {/* Restrained acoustic presence rings originating cleanly on the condenser capsule */}
        {(pulseP > 0 && pulseP < 1) || (pulse2P > 0 && pulse2P < 1) ? (
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            {pulseP > 0 && pulseP < 1 && (
              <circle
                cx={920}
                cy={490}
                r={56 + pulseP * 240}
                fill="none"
                stroke={C.goldHi}
                strokeWidth={2 * (1 - pulseP)}
                opacity={(1 - pulseP) * 0.42}
              />
            )}
            {pulse2P > 0 && pulse2P < 1 && (
              <circle
                cx={920}
                cy={490}
                r={56 + pulse2P * 320}
                fill="none"
                stroke={C.amber}
                strokeWidth={1.5 * (1 - pulse2P)}
                opacity={(1 - pulse2P) * 0.32}
              />
            )}
          </svg>
        ) : null}

        <LightSweep p={studioSweep} width={520} opacity={0.22} color="rgba(255,232,172,0.88)" />
        <Bloom x={920} y={490} r={460} opacity={0.14 + 0.14 * micAccent + 0.06 * toBrand} color={C.amber} />
      </AbsoluteFill>

      <ParticleSystem frame={f} count={18} seed={29} drift={0.28} opacity={0.34 * (1 - 0.6 * toBrand)} />
      <Flash frame={f} at={EV.mic} dur={12} strength={0.07} color={C.goldHi} />
    </AbsoluteFill>
  );
};
