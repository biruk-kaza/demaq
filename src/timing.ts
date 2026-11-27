// Single source of truth for the edit @ 60 FPS (15.0s = 900 frames, 100 BPM = 36f/beat).
// Keep synchronized with EVENTS in tools/generate_audio.py.
export const FPS = 60;
export const DURATION = 900; // 15.0s

export const PHASE = {
  hook: { from: 0, dur: 162 },           // 0.00s - 2.70s (lens opening -> iris portal push-through)
  montage: { from: 118, dur: 224 },      // 1.97s - 5.70s (seen through opening iris -> 35mm gate -> clapperboard boom-arm wipe)
  podcast: { from: 294, dur: 210 },      // 4.90s - 8.40s (revealed behind wiping clapper -> warm studio push -> acoustic isolation)
  anticipation: { from: 468, dur: 186 }, // 7.80s - 10.90s (sculpted soundwaves, optical calibration dial & 150ms compression coil)
  brand: { from: 648, dur: 252 },        // 10.80s - 15.00s (unified ደማቅ ፖድካስት climax & rock-steady signature hold)
  final: { from: 744, dur: 156 },        // 12.40s - 15.00s (Stage B metallic specular sweep & final resolve)
} as const;

// Audio-visual sync points (60fps frames, aligned to 100 BPM = 0.60s = 36f beat grid)
export const EV = {
  lensPower: 18,      // 0.30s (beat 0.5) iris mechanical unlock
  recOn: 63,          // 1.05s REC beacon tally + anamorphic streak
  hookPush: 120,      // 2.00s dolly push through transparent open lens iris into BTS set
  clapIn: 210,        // 3.50s clapperboard swings into foreground over camera rig
  clap: 252,          // 4.20s (beat 7.0) crisp slate snap
  boomWipe: 294,      // 4.90s clapperboard pivots to -21deg & wipes along boom trajectory
  mic: 342,           // 5.70s (beat 9.5) studio microphone hero arrival & thump
  anticipation: 468,  // 7.80s (beat 13.0) optical chiaroscuro & waveform awakening
  riserStart: 552,    // 9.20s dial lock & harmonic riser escalation
  vacuum: 639,        // 10.65s 150ms compression inhale prior to climax
  brandImpact: 648,   // 10.80s (beat 18.0) unified ደማቅ ፖድካስት climax
  finalAccent: 744,   // 12.40s Stage B metallic sheen sweep + resolve chime
} as const;
