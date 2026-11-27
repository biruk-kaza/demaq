import React from "react";
import { Composition } from "remotion";
import { DemaqIntro } from "./Composition";
import { DURATION, FPS } from "./timing";

export const Root: React.FC = () => (
  <Composition id="DemaqIntro" component={DemaqIntro} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
);
