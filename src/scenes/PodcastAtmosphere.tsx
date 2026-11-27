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
 * PHASE 3 (5.35s - 8.20s @ 60fps): The Podcast Atmosphere.
 * Warm studio microphone environment revealed seamlessly behind the clearing clapperboard,
 * featuring deliberate dolly push-in, natural amber highlights, and gradual shadow narrowing
 * into Brand Anticipation.
 */
export const PodcastAtmosphere: React.FC = () => {
  const f = useAbsFrame(PHASE.podcast.from);

  const enter = prog(f, 321, 24, outExpo);
  const exitDim = prog(f, 466, 25, inOutCubic);

  // Smooth purposeful dolly push-in over the entire studio scene (no jarring zoom)
  const dollyScale = 1.01 + 0.1 * prog(f, 321, 170, inOutCubic);
  const panX = -14 * prog(f, 321, 170, inOutCubic);
  const micAccent = f >= EV.mic ? Math.exp(-(f - EV.mic) * 0.08) : 0;
  const studioSweep = prog(f, EV.mic, 64, inOutCubic);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Backdrop warmth={0.34 - 0.06 * exitDim} glowY={48} grainSeed={5} />

      <AbsoluteFill style={{ opacity: enter * (1 - 0.72 * exitDim) }}>
        <AbsoluteFill style={{ transform: `translateX(${panX}px) scale(${dollyScale})`, transformOrigin: "50% 48%" }}>
          <Img
            src={staticFile("assets/images/references/studio-mic-desk.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "52% 46%",
              filter: `contrast(1.06) brightness(${0.90 + 0.12 * micAccent})`,
            }}
          />
        </AbsoluteFill>

        {/* Natural broadcast vignetting that gently draws the eye inward toward the end of Scene 3 */}
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse at 50% 48%, rgba(5,5,7,${0.08 + 0.42 * exitDim}) 24%, rgba(5,5,7,${0.76 + 0.22 * exitDim}) 92%)`,
          }}
        />

        <LightSweep p={studioSweep} width={480} opacity={0.18} color="rgba(255,232,172,0.88)" />
        <Bloom y={520} r={420} opacity={0.12 + 0.14 * micAccent} color={C.amber} />
      </AbsoluteFill>

      <ParticleSystem frame={f} count={16} seed={29} drift={0.28} opacity={0.32 * enter * (1 - exitDim)} />
      <Flash frame={f} at={EV.mic} dur={12} strength={0.07} color={C.goldHi} />
    </AbsoluteFill>
  );
};
