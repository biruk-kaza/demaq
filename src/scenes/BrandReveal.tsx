import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom, LightCones } from "../components/CinematicLighting";
import { LogoReveal } from "../components/LogoReveal";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash, ShockRing } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, outExpo, prog } from "../styles/theme";

/**
 * PHASE 5 (10.80s - 15.00s @ 60fps): Signature Brand Climax & Final Hold.
 * Enters cleanly over BrandAnticipation via a smooth 9-frame optical resolve (zero sudden cut pop!),
 * anchors its background ribbons seamlessly at exact (-16px, scale 1.04), and locks the unified
 * `ደማቅ ፖድካስት` lockup to dead-steady `transform: undefined` pixels by F704.
 */
export const BrandReveal: React.FC = () => {
  const f = useAbsFrame(PHASE.brand.from);
  const t = f - EV.brandImpact;

  // Seamless 9-frame emergence over BrandAnticipation's expanding optical dial (eliminates F647->F648 pop)
  const sceneIn = prog(f, EV.brandImpact, 9, outExpo);

  // Weighted camera impact settle completing cleanly by F704
  const lockP = prog(f, EV.brandImpact, 56, outExpo);
  const push = 1.0 + 0.032 * (1 - lockP);
  const lockTransform = push > 1.0002 ? `scale(${push.toFixed(5)})` : undefined;

  // Matches BrandAnticipation landing (-16px, 1.04) and drifts gently into Stage B serenity
  const bgDrift = prog(f, EV.brandImpact, 180, inOutCubic);
  const parX = -16 - 10 * bgDrift;

  const dustOpacity = 0.34 * (1 - 0.88 * prog(f, EV.finalAccent, 80));

  return (
    <AbsoluteFill style={{ opacity: sceneIn }}>
      <AbsoluteFill style={{ background: C.black }}>
        <AbsoluteFill style={{ transform: `translateX(${-8 - 5 * bgDrift}px) scale(${1.04 + 0.015 * bgDrift})` }}>
          <Backdrop warmth={0.38 + 0.06 * prog(f, EV.brandImpact, 44)} glowY={48} grainSeed={6} />
        </AbsoluteFill>

        <AbsoluteFill style={{ opacity: 0.62 - 0.14 * prog(f, EV.finalAccent, 90), transform: `translateX(${parX}px) scale(${1.04 + 0.018 * bgDrift})` }}>
          <Img
            src={staticFile("assets/images/references/charcoal-gold-waves.jpg")}
            style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(1.02) contrast(1.10)" }}
          />
          <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(5,5,7,0.20) 24%, rgba(5,5,7,0.88) 94%)" }} />
        </AbsoluteFill>

        <LightCones intensity={0.32 - 0.06 * prog(f, EV.finalAccent, 90)} color={C.gold} tilt={12} />
        <Bloom y={500} r={740} opacity={0.24 - 0.06 * prog(f, EV.brandImpact + 36, 96)} />

        {/* Rebounds strictly from dialR core (r=52px -> 880px) strictly behind typography */}
        <ShockRing frame={f} at={EV.brandImpact} dur={62} maxR={880} width={3} />
        <ParticleSystem frame={f} count={24} seed={33} drift={0.34} opacity={dustOpacity} />
        <ParticleSystem frame={f} count={24} seed={44} burst={{ x: 960, y: 520, at: EV.brandImpact }} opacity={0.40} />

        <AbsoluteFill style={{ transform: lockTransform }}>
          <LogoReveal frame={f} start={EV.brandImpact} finalAt={EV.finalAccent} />
        </AbsoluteFill>

        <Flash frame={f} at={EV.brandImpact} dur={16} strength={t >= 0 ? 0.045 : 0} color={C.goldHi} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
