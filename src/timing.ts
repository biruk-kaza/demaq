// Single source of truth for the edit @ 60 FPS (15.0s = 900 frames).
// Keep synchronized with EVENTS in tools/generate_audio.py.
export const FPS = 60;
export const DURATION = 900; // 15.0s

export const PHASE = {
  hook: { from: 0, dur: 168 },           // 0.00s - 2.80s (iris push-through overlaps montage)
  montage: { from: 150, dur: 196 },      // 2.50s - 5.77s (film strip + clapperboard slam)
  podcast: { from: 321, dur: 171 },      // 5.35s - 8.20s (warm studio microphone push)
  anticipation: { from: 474, dur: 192 }, // 7.90s - 11.10s (charcoal-gold build & ring convergence)
  brand: { from: 660, dur: 240 },        // 11.00s - 15.00s (signature reveal & rock-steady hold)
  final: { from: 756, dur: 144 },        // 12.60s - 15.00s (Stage B metallic sweep & final resolve)
} as const;

// Audio-visual sync points (60fps frames)
export const EV = {
  lensPower: 21,      // 0.35s
  recOn: 66,          // 1.10s
  hookPush: 138,      // 2.30s
  clapIn: 204,        // 3.40s
  clap: 237,          // 3.95s
  micIn: 324,         // 5.40s
  mic: 351,           // 5.85s
  anticipation: 480,  // 8.00s
  riserStart: 552,    // 9.20s
  brandImpact: 660,   // 11.00s (Stage A impact)
  finalAccent: 756,   // 12.60s (Stage B light sweep + hold settle)
} as const;
