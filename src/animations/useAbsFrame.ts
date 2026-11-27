import { useCurrentFrame } from "remotion";

/** Scenes live inside <Sequence from={x}>; this returns the frame on the global 0..359 timeline. */
export const useAbsFrame = (from: number) => useCurrentFrame() + from;
