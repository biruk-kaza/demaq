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
 * PHASE 5 (11.00s - 15.00s @ 60fps): The Signature Brand Reveal.
 * Seamless visual continuation from BrandAnticipation at f=660.
 * Stage A (660..756): Weighted typography entrance, frame draw, behind-title shock ring rebound from r=40.
 * Stage B (756..899): Lockup wrapper snaps to exact `transform: undefined` so ደማቅ ፖድካስት holds 100% rock-steady.
 */
export const BrandReveal: React.FC = () => {
  const f = useAbsFrame(PHASE.brand.from);
  const t = f - EV.brandImpact;

  // Restrained Stage A lockup settle (1.032 -> 1.000) completing by f=726 so Stage B typography is 100% locked
  const lockP = prog(f, EV.brandImpact, 66, outExpo);
  const push = 1.0 + 0.032 * (1 - lockP);
  const lockTransform = push > 1.0002 ? `scale(${push})` : undefined;

  // Background drifts ultra-softly behind the steady title and settles cleanly by f=840
  const bgDrift = prog(f, EV.brandImpact, 180, inOutCubic);
  const parX = -16 - 12 * bgDrift;

  // Particles fade away before the calm final signature hold so text remains crystal unobstructed
  const dustOpacity = 0.38 * (1 - 0.85 * prog(f, EV.finalAccent, 80));

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ transform: `translateX(${-8 - 6 * bgDrift}px) scale(${1.04 + 0.015 * bgDrift})` }}>
        <Backdrop warmth={0.34 + 0.08 * prog(f, EV.brandImpact, 48)} glowY={48} grainSeed={6} />
      </AbsoluteFill>

      {/* Atmospheric sculpted charcoal + subtle gold wave texture */}
      <AbsoluteFill style={{ opacity: 0.34, transform: `translateX(${parX}px) scale(${1.04 + 0.02 * bgDrift})` }}>
        <Img
          src={staticFile("assets/images/references/charcoal-gold-waves.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.85) contrast(1.08)" }}
        />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(5,5,7,0.38) 25%, rgba(5,5,7,0.92) 92%)" }} />
      </AbsoluteFill>

      <LightCones intensity={0.24 + 0.04 * prog(f, EV.brandImpact, 60, outExpo)} color={C.gold} tilt={12} />
      <Bloom y={500} r={720} opacity={0.24 - 0.04 * prog(f, EV.brandImpact + 30, 90)} />

      {/* Expanding ShockRing placed strictly BEHIND typography, rebounding from r=40 */}
      <ShockRing frame={f} at={EV.brandImpact} dur={68} maxR={860} width={3} />
      <ParticleSystem frame={f} count={24} seed={33} drift={0.34} opacity={dustOpacity} />
      <ParticleSystem frame={f} count={28} seed={44} burst={{ x: 960, y: 540, at: EV.brandImpact }} opacity={0.48} />

      {/* Title lockup layer: zero shake, locks permanently to scale=1 after f=726 */}
      <AbsoluteFill style={{ transform: lockTransform }}>
        <LogoReveal frame={f} start={EV.brandImpact} finalAt={EV.finalAccent} />
      </AbsoluteFill>

      <Flash frame={f} at={EV.brandImpact} dur={18} strength={t >= 0 ? 0.04 : 0} color={C.goldHi} />
    </AbsoluteFill>
  );
};
