import React from "react";
import { Audio, staticFile } from "remotion";

/**
 * Single pre-mixed, peak-limited stereo track (see tools/generate_audio.py).
 * Individual stems stay in public/assets/audio/{music,sfx} for re-editing.
 */
export const AudioTrack: React.FC = () => <Audio src={staticFile("assets/audio/mix/demaq-intro-mix.wav")} volume={1} />;
