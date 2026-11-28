import React from "react";
import { Composition } from "remotion";
import { DemaqIntro } from "./Composition";
import { DURATION, FPS, HEIGHT, TRAILER_DURATION, WIDTH } from "./timing";

export const Root: React.FC = () => (
  <>
    <Composition
      id="DemaqIntro"
      component={DemaqIntro}
      durationInFrames={DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ trailer: false }}
    />
    <Composition
      id="DemaqIntroTrailer"
      component={DemaqIntro}
      durationInFrames={TRAILER_DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ trailer: true }}
    />
  </>
);
