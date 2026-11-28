// Single source of truth for the 8.000s 4K 30fps master (and optional 15s trailer cut).
// Hard-locked to the 120 BPM grid (1 beat = 0.500s = 15 frames @ 30fps; 1/16 = 0.125s; 1/32 = 0.0625s).
export const FPS = 30;
export const WIDTH = 3840;
export const HEIGHT = 2160;
export const DURATION = 240; // 8.000s exact @ 30fps (frames 0..239)
export const TRAILER_DURATION = 450; // 15.000s optional trailer cut (extends Shot 1 + Lockup only)

export const BPM = 120;
export const BEAT_SEC = 60 / BPM; // 0.500s

/** Exact event timestamps in seconds (continuous evaluation supports sub-frame hits & 180-deg shutter blur). */
export const TIME = {
  hookStart: 0.0,
  shot1Beat2: 0.5,
  shot1LedFlicker: 0.42, // single brief subtle #E03A2F flicker inside Shot 1
  diveStart: 1.2, // F36: 15-frame accelerating dive through mic grille opening
  diveEnd: 1.7, // F51: circular match-cut onto thin gold ring
  convergeEnd: 2.3667, // F71: ring & waveforms collapse to blinding point
  holdEnd: 2.5, // F75: end of 4-frame vacuum hold (2.37s - 2.50s)
  flash: 2.5, // F75: FLASH FRAME + sub-bass boom + 'ደ' ignition
  glyph1: 2.5, // ደ
  glyph2: 2.625, // ማ (1/16 note stagger)
  glyph3: 2.75, // ቅ (1/16 note stagger)
  decorFollow: 2.78, // aperture ring, minimal corner ticks & 3-depth dust follow AFTER glyphs start
  subStart: 3.0, // ፖድካስት warm ivory 1/32-note stagger starts
  subStep: 0.0625, // 1/32 note = 0.0625s
  legibleBy: 3.7, // full name crisp and completely legible by 3.70s
  sweepStart: 4.5, // single specular sweep across 3D bevel
  sweepEnd: 5.5,
  onAir: 6.0, // small red ON AIR indicator switches on with soft glow + quiet ping
  finalHit: 7.2, // designed final audio hit + glow flare
  cutBlack: 7.9667, // F239 final beat frame hard cut to black right into 8.000s boundary
  totalSec: 8.0,
} as const;
