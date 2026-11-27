import React from "react";
import { AbsoluteFill } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Bloom } from "../components/CinematicLighting";
import { LightSweep } from "../components/LightSweep";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, prog } from "../styles/theme";

/**
 * STAGE B (12.40s - 15.00s @ 60fps): Signature Hold finishing touches over locked identity.
 * Adds a restrained golden focal resolve glow, wide optical specular sheen sweeping smoothly
 * over the locked hardware/title, and balanced broadcast vignette framing into the episode.
 */
export const FinalIdentity: React.FC = () => {
  const f = useAbsFrame(PHASE.final.from);
  const pulse = Math.exp(-(f - EV.finalAccent) * 0.045);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Bloom y={500} r={820} opacity={0.18 * pulse * prog(f, EV.finalAccent, 10)} color={C.goldHi} />
      <LightSweep p={prog(f, EV.finalAccent + 2, 72, inOutCubic)} width={560} opacity={0.14} color="rgba(255,234,176,0.88)" />
      <Flash frame={f} at={EV.finalAccent} dur={16} strength={0.04} color={C.goldHi} />
      {/* Balanced vignette poise across final 1.2s keeping text crisp & authoritative */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.44) 100%)",
          opacity: prog(f, 804, 78, inOutCubic),
        }}
      />
    </AbsoluteFill>
  );
};
