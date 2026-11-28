import React from "react";
import { Composition } from "remotion";
import { DemaqIntro } from "./Composition";
import { DURATION, FPS, HEIGHT, ULTRA_HEIGHT, ULTRA_WIDTH, WIDTH } from "./timing";

export const Root: React.FC = () => (
  <>
    <Composition
      id="DemaqIntro"
      component={DemaqIntro}
      durationInFrames={DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="DemaqIntro4K"
      component={DemaqIntro}
      durationInFrames={DURATION}
      fps={FPS}
      width={ULTRA_WIDTH}
      height={ULTRA_HEIGHT}
    />
  </>
);
