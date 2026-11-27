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
 * PHASE 5 (10.80s - 15.00s @ 60fps): The Signature Brand Reveal.
 * Seamless visual continuation from BrandAnticipation at F648:
 * Stage A (648..744): Unified title emblem arrives cleanly with weighted Z-push settle (completing by F704),
 *   rebounding ShockRing from compressed core r=44px.
 * Stage B (744..899): Lockup wrapper holds exact `transform: undefined` for zero pixel drift.
 */
export const BrandReveal: React.FC = () => {
  const f = useAbsFrame(PHASE.brand.from);
  const t = f - EV.brandImpact;

  // Weighted camera impact settle (1.036 -> 1.000) completing by F704 so title is 100% locked well before Stage B
  const lockP = prog(f, EV.brandImpact, 56, outExpo);
  const push = 1.0 + 0.036 * (1 - lockP);
  const lockTransform = push > 1.0002 ? `scale(${push.toFixed(5)})` : undefined;

  // Illuminated charcoal-gold background waves drift smoothly from BrandAnticipation handoff state (-16px, scale 1.04)
  const bgDrift = prog(f, EV.brandImpact, 180, inOutCubic);
  const parX = -16 - 10 * bgDrift;

  // Atmospheric dust fades cleanly before final hold so title remains crystal clear
  const dustOpacity = 0.36 * (1 - 0.88 * prog(f, EV.finalAccent, 80));

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ transform: `translateX(${-8 - 5 * bgDrift}px) scale(${1.04 + 0.015 * bgDrift})` }}>
        <Backdrop warmth={0.38 + 0.06 * prog(f, EV.brandImpact, 44)} glowY={48} grainSeed={6} />
      </AbsoluteFill>

      {/* Matching illuminated charcoal-gold sculpted wave stage from BrandAnticipation */}
      <AbsoluteFill style={{ opacity: 0.62 - 0.14 * prog(f, EV.finalAccent, 90), transform: `translateX(${parX}px) scale(${1.04 + 0.018 * bgDrift})` }}>
        <Img
          src={staticFile("assets/images/references/charcoal-gold-waves.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(1.02) contrast(1.10)" }}
        />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(5,5,7,0.20) 24%, rgba(5,5,7,0.88) 94%)" }} />
      </AbsoluteFill>

      <LightCones intensity={0.32 - 0.06 * prog(f, EV.finalAccent, 90)} color={C.gold} tilt={12} />
      <Bloom y={500} r={740} opacity={0.26 - 0.06 * prog(f, EV.brandImpact + 36, 96)} />

      {/* Expanding ShockRing placed strictly BEHIND typography, rebounding cleanly from compressed r=44px */}
      <ShockRing frame={f} at={EV.brandImpact} dur={62} maxR={880} width={3.2} />
      <ParticleSystem frame={f} count={24} seed={33} drift={0.34} opacity={dustOpacity} />
      <ParticleSystem frame={f} count={26} seed={44} burst={{ x: 960, y: 520, at: EV.brandImpact }} opacity={0.44} />

      {/* Unified signature lockup: zero shake, pixel-locked scale=1 (`undefined`) after F704 */}
      <AbsoluteFill style={{ transform: lockTransform }}>
        <LogoReveal frame={f} start={EV.brandImpact} finalAt={EV.finalAccent} />
      </AbsoluteFill>

      <Flash frame={f} at={EV.brandImpact} dur={16} strength={t >= 0 ? 0.06 : 0} color={C.goldHi} />
    </AbsoluteFill>
  );
};
