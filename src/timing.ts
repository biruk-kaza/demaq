// Single source of truth for the edit. Keep in sync with tools/generate_audio.py (EVENTS).
export const FPS = 30;
export const DURATION = 360; // 12.0s

export const PHASE = {
  hook: { from: 0, dur: 66 }, // 0.0 - 2.2s (overlaps montage by 6f for the push-through)
  montage: { from: 60, dur: 96 }, // 2.0 - 5.2s
  brand: { from: 150, dur: 210 }, // 5.0 - 12.0s (title persists to final frame)
  final: { from: 270, dur: 90 }, // 9.0 - 12.0s
} as const;

// Audio-visual sync points (frames)
export const EV = {
  lensPower: 13,
  recOn: 33,
  hookImpact: 55,
  clapIn: 72,
  clap: 90,
  mic: 120,
  brandImpact: 150,
  finalImpact: 270,
} as const;
