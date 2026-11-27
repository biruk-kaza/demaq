// Single source of truth for the edit @ 60 FPS (15.0s = 900 frames).
// Synchronized frame-for-frame with custom foley & score in tools/generate_audio.py.
export const FPS = 60;
export const DURATION = 900; // 15.0s

export const PHASE = {
  hook: { from: 0, dur: 162 },           // 0.00s - 2.70s (lens inspection -> optical portal focus pull into set)
  montage: { from: 118, dur: 222 },      // 1.97s - 5.67s (35mm cinema gate -> 3D tilted slate -> R-to-L whip pan)
  podcast: { from: 282, dur: 222 },      // 4.70s - 8.40s (matched lateral camera settle -> warm studio push -> chiaroscuro morph)
  anticipation: { from: 456, dur: 204 }, // 7.60s - 11.00s (acoustic frequency waves & lens reticle accelerating into F648 core)
  brand: { from: 648, dur: 252 },        // 10.80s - 15.00s (unified optical focus-lock reveal & rock-steady hold)
  final: { from: 744, dur: 156 },        // 12.40s - 15.00s (Stage B silk specular sheen & natural broadcast tail)
} as const;

// Explicit visual-audio sync points (60fps frames)
export const EV = {
  lensPower: 17,      // 0.28s geared iris mechanical unlock
  recOn: 63,          // 1.05s viewfinder frame lock + REC tally
  hookPush: 116,      // 1.93s weighted dolly push through dilated glass portal
  clapIn: 200,        // 3.33s 3D clapperboard rises cleanly into camera space
  clap: 248,          // 4.13s crisp acoustic studio slate snap
  boomWipe: 284,      // 4.73s directional whip pan & soft optical light wipe into studio
  mic: 344,           // 5.73s studio microphone settle & gentle acoustic breath
  anticipation: 468,  // 7.80s frequency filaments emerge from studio core
  riserStart: 546,    // 9.10s accelerating optical lock & string crescendo
  brandImpact: 648,   // 10.80s unified ደማቅ ፖድካስት optical focus lock
  finalAccent: 744,   // 12.40s restrained champagne specular sweep & resolve
} as const;
