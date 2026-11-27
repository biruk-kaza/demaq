import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { useEthiopicFonts } from "./fonts";
import { AudioTrack } from "./audio/AudioTrack";
import { OpeningHook } from "./scenes/OpeningHook";
import { EntertainmentMontage } from "./scenes/EntertainmentMontage";
import { PodcastAtmosphere } from "./scenes/PodcastAtmosphere";
import { BrandAnticipation } from "./scenes/BrandAnticipation";
import { BrandReveal } from "./scenes/BrandReveal";
import { FinalIdentity } from "./scenes/FinalIdentity";
import { PHASE } from "./timing";
import { C } from "./styles/theme";

export const DemaqIntro: React.FC = () => {
  useEthiopicFonts();
  return (
    <AbsoluteFill style={{ background: C.black }}>
      {/* Scene 3 sits beneath Scene 2's soft-feathered foreground clapperboard whip wipe */}
      <Sequence from={PHASE.podcast.from} durationInFrames={PHASE.podcast.dur} name="Scene 3: The Podcast Atmosphere">
        <PodcastAtmosphere />
      </Sequence>
      {/* Scene 2 sits beneath Scene 1 so optical iris portal opens straight into cinema production */}
      <Sequence from={PHASE.montage.from} durationInFrames={PHASE.montage.dur} name="Scene 2: The World of Entertainment">
        <EntertainmentMontage />
      </Sequence>
      <Sequence from={PHASE.hook.from} durationInFrames={PHASE.hook.dur} name="Scene 1: The Cinematic Hook">
        <OpeningHook />
      </Sequence>
      {/* Scene 4 bridges Scene 3 studio depth into optical anticipation and dissolves cleanly under Scene 5's 10-frame emergence */}
      <Sequence from={PHASE.anticipation.from} durationInFrames={PHASE.anticipation.dur} name="Scene 4: The Brand Anticipation">
        <BrandAnticipation />
      </Sequence>
      <Sequence from={PHASE.brand.from} durationInFrames={PHASE.brand.dur} name="Scene 5A: Signature Brand Reveal">
        <BrandReveal />
      </Sequence>
      <Sequence from={PHASE.final.from} durationInFrames={PHASE.final.dur} name="Scene 5B: Signature Hold">
        <FinalIdentity />
      </Sequence>
      <AudioTrack />
    </AbsoluteFill>
  );
};
