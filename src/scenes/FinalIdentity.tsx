import React from "react";
import { AbsoluteFill } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Bloom } from "../components/CinematicLighting";
import { LightSweep } from "../components/LightSweep";
import { Flash, ShockRing } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, outExpo, prog } from "../styles/theme";

/** PHASE 4: final light accent over the settled lockup. The title itself continues from BrandReveal. */
export const FinalIdentity: React.FC = () => {
  const f = useAbsFrame(PHASE.final.from);
  const pulse = Math.exp(-(f - EV.finalImpact) * 0.07);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Bloom y={500} r={900} opacity={0.42 * pulse * prog(f, EV.finalImpact, 4)} color={C.goldHi} />
      <LightSweep p={prog(f, EV.finalImpact, 40, outExpo)} width={420} opacity={0.45} />
      <ShockRing frame={f} at={EV.finalImpact} dur={34} maxR={900} width={6} />
      <Flash frame={f} at={EV.finalImpact} dur={7} strength={0.18} color={C.goldHi} />
      {/* gentle settle: tighten the vignette for the last second so the cut to the episode is clean */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)", opacity: prog(f, 300, 50) }} />
    </AbsoluteFill>
  );
};
