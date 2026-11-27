import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom, LightCones } from "../components/CinematicLighting";
import { LogoReveal } from "../components/LogoReveal";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash, ShockRing } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, outExpo, prog, shake } from "../styles/theme";

/** PHASE 3 (+ hold through PHASE 4): the signature title reveal over dark sculpted charcoal-gold texture. */
export const BrandReveal: React.FC = () => {
  const f = useAbsFrame(PHASE.brand.from);
  const t = f - EV.brandImpact;

  // slow confident push-in over the whole scene, with restrained impact micro-shake
  const push = 1.0 + 0.055 * prog(f, EV.brandImpact, 210, outExpo);
  const sk = shake(f, EV.brandImpact, 9, 0.28);
  const par = prog(f, EV.brandImpact, 210) * 24;
  const bgIn = prog(f, EV.brandImpact, 24, outExpo);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ transform: `translateX(${-par * 0.5}px) scale(${1.04 + 0.025 * prog(f, EV.brandImpact, 210)})` }}>
        <Backdrop warmth={0.38 + 0.16 * prog(f, EV.brandImpact, 40)} glowY={48} grainSeed={6} />
      </AbsoluteFill>

      {/* Atmospheric sculpted charcoal + subtle gold wave texture */}
      <AbsoluteFill
        style={{
          opacity: 0.34 * bgIn,
          transform: `translateX(${-par}px) scale(${1.04 + 0.03 * prog(f, EV.brandImpact, 210)})`,
        }}
      >
        <Img
          src={staticFile("assets/images/references/charcoal-gold-waves.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(0.85) contrast(1.08)" }}
        />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(5,5,7,0.38) 25%, rgba(5,5,7,0.92) 92%)" }} />
      </AbsoluteFill>

      <LightCones intensity={0.44 * prog(f, EV.brandImpact + 2, 30, outExpo)} color={C.gold} tilt={12} />
      <Bloom y={500} r={740} opacity={0.34 * prog(f, EV.brandImpact, 24, outExpo)} />

      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y}px) rotate(${sk.r}deg) scale(${push})` }}>
        <LogoReveal frame={f} start={EV.brandImpact} finalAt={EV.finalImpact} />
      </AbsoluteFill>

      <ParticleSystem frame={f} count={32} seed={33} drift={0.4} opacity={0.45} />
      <ParticleSystem frame={f} count={34} seed={44} burst={{ x: 960, y: 540, at: EV.brandImpact }} opacity={0.55} />
      <ShockRing frame={f} at={EV.brandImpact} dur={38} maxR={1400} width={5} />
      <Flash frame={f} at={EV.brandImpact} dur={10} strength={t >= 0 ? 0.32 : 0} color={C.goldHi} />
    </AbsoluteFill>
  );
};
