import React from "react";
import { AbsoluteFill } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom, LightCones } from "../components/CinematicLighting";
import { LogoReveal } from "../components/LogoReveal";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash, ShockRing } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, outExpo, prog, shake } from "../styles/theme";

/** PHASE 3 (+ hold through PHASE 4): the signature title reveal. */
export const BrandReveal: React.FC = () => {
  const f = useAbsFrame(PHASE.brand.from);
  const t = f - EV.brandImpact;

  // camera: slow push-in over the whole scene, with an initial impact shake
  const push = 1.0 + 0.075 * prog(f, EV.brandImpact, 210, outExpo);
  const sk = shake(f, EV.brandImpact, 12, 0.25);
  const par = prog(f, EV.brandImpact, 210) * 30; // parallax shift of background layers

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill style={{ transform: `translateX(${-par}px) scale(${1.05 + 0.02 * prog(f, EV.brandImpact, 210)})` }}>
        <Backdrop warmth={0.55 + 0.2 * prog(f, EV.brandImpact, 40)} glowY={48} grainSeed={6} />
      </AbsoluteFill>
      <LightCones intensity={0.7 * prog(f, EV.brandImpact + 2, 30, outExpo)} color={C.gold} tilt={12} />
      <Bloom y={500} r={760} opacity={0.5 * prog(f, EV.brandImpact, 24, outExpo)} />

      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y}px) rotate(${sk.r}deg) scale(${push})` }}>
        <LogoReveal frame={f} start={EV.brandImpact} finalAt={EV.finalImpact} />
      </AbsoluteFill>

      <ParticleSystem frame={f} count={90} seed={33} drift={0.55} opacity={0.85} />
      <ParticleSystem frame={f} count={80} seed={44} burst={{ x: 960, y: 540, at: EV.brandImpact }} />
      <ShockRing frame={f} at={EV.brandImpact} dur={40} maxR={1600} />
      <ShockRing frame={f} at={EV.brandImpact + 5} dur={46} maxR={1100} width={4} />
      <Flash frame={f} at={EV.brandImpact} dur={12} strength={t >= 0 ? 1 : 0} color={C.goldHi} />
    </AbsoluteFill>
  );
};
