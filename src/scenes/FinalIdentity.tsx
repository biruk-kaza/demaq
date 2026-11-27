import React from "react";
import { AbsoluteFill } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Bloom } from "../components/CinematicLighting";
import { LightSweep } from "../components/LightSweep";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, outExpo, prog } from "../styles/theme";

/**
 * STAGE B (12.40s - 15.00s @ 60fps): Silk Resolve Hold.
 * Eliminates the abrupt Flash pop at F744; replaces it with a smooth bell-shaped golden focal glow
 * and wide champagne specular sweep gliding cleanly across settled typography.
 */
export const FinalIdentity: React.FC = () => {
  const f = useAbsFrame(PHASE.final.from);
  const glowRise = prog(f, EV.finalAccent, 18, outExpo);
  const glowFade = Math.exp(-Math.max(0, f - (EV.finalAccent + 12)) * 0.042);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Bloom y={500} r={820} opacity={0.14 * glowRise * glowFade} color={C.goldHi} />
      <LightSweep p={prog(f, EV.finalAccent + 2, 72, inOutCubic)} width={560} opacity={0.13} color="rgba(255,234,176,0.88)" />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 58%, rgba(0,0,0,0.44) 100%)",
          opacity: prog(f, 804, 78, inOutCubic),
        }}
      />
    </AbsoluteFill>
  );
};
