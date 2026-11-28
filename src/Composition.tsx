import React from "react";
import { AbsoluteFill } from "remotion";
import { AudioTrack } from "./audio/AudioTrack";
import { SceneDirector, SceneDirectorProps } from "./engine/SceneDirector";

export const DemaqIntro: React.FC<SceneDirectorProps> = ({ trailer = false }) => (
  <AbsoluteFill style={{ backgroundColor: "#0B0907" }}>
    <SceneDirector trailer={trailer} />
    <AudioTrack />
  </AbsoluteFill>
);
