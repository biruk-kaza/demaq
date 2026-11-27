import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { loadFonts } from "./fonts";
import { AudioTrack } from "./audio/AudioTrack";
import { OpeningHook } from "./scenes/OpeningHook";
import { EntertainmentMontage } from "./scenes/EntertainmentMontage";
import { BrandReveal } from "./scenes/BrandReveal";
import { FinalIdentity } from "./scenes/FinalIdentity";
import { PHASE } from "./timing";
import { C } from "./styles/theme";

loadFonts();

export const DemaqIntro: React.FC = () => (
  <AbsoluteFill style={{ background: C.black }}>
    <Sequence from={PHASE.montage.from} durationInFrames={PHASE.montage.dur} name="Phase 2: Entertainment Montage">
      <EntertainmentMontage />
    </Sequence>
    <Sequence from={PHASE.hook.from} durationInFrames={PHASE.hook.dur} name="Phase 1: Opening Hook">
      <OpeningHook />
    </Sequence>
    <Sequence from={PHASE.brand.from} durationInFrames={PHASE.brand.dur} name="Phase 3-4: Brand Reveal">
      <BrandReveal />
    </Sequence>
    <Sequence from={PHASE.final.from} durationInFrames={PHASE.final.dur} name="Phase 4: Final Identity">
      <FinalIdentity />
    </Sequence>
    <AudioTrack />
  </AbsoluteFill>
);
