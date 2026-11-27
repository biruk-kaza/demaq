import React from "react";
import { AbsoluteFill } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Bloom } from "../components/CinematicLighting";
import { LightSweep } from "../components/LightSweep";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, prog } from "../styles/theme";

/**
 * STAGE B (12.60s - 15.00s @ 60fps): Signature Hold finishing touches over the locked identity.
 * Adds only a warm focal resolve pulse, wide optical golden sheen, and balanced edge vignette
 * while keeping the typography 100% still and dominant.
 */
export const FinalIdentity: React.FC = () => {
  const f = useAbsFrame(PHASE.final.from);
  const pulse = Math.exp(-(f - EV.finalAccent) * 0.045);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Bloom y={500} r={820} opacity={0.20 * pulse * prog(f, EV.finalAccent, 10)} color={C.goldHi} />
      <LightSweep p={prog(f, EV.finalAccent + 2, 76, inOutCubic)} width={580} opacity={0.16} color="rgba(255,234,176,0.9)" />
      <Flash frame={f} at={EV.finalAccent} dur={16} strength={0.04} color={C.goldHi} />
      {/* Gentle calm vignette settle across final second for clean cut into episode */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(0,0,0,0.48) 100%)",
          opacity: prog(f, 800, 80, inOutCubic),
        }}
      />
    </AbsoluteFill>
  );
};
