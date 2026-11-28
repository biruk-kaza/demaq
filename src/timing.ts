// Single source of truth for the 15.000s 60fps master (900 frames: 0..899).
// Hard-locked to the 120 BPM grid (1 beat = 0.500s = 30 frames @ 60fps; 1/16 = 0.125s; 1/32 = 0.0625s).
export const FPS = 60;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const ULTRA_WIDTH = 3840;
export const ULTRA_HEIGHT = 2160;
export const DURATION = 900; // 15.000s exact @ 60fps (frames 0..899)

export const BPM = 120;
export const BEAT_SEC = 60 / BPM; // 0.500s

/**
 * Exact continuous-time event sync points (seconds, 120 BPM locked).
 * Zero dead static gaps: every beat drives camera parallax, acoustic energy, or metallic light motion.
 */
export const TIME = {
  // ACT I — SHOT 1: Macro Dynamic Mic Capsule + Multi-Beat Acoustic Ripples (0.000s -> 3.500s | F0 -> F210)
  hookStart: 0.0,
  shot1Beat1: 0.5,
  shot1Beat2: 1.0,
  shot1LedFlicker: 1.45, // brief single #E03A2F micro-LED studio flicker on mic collar
  shot1Beat4: 2.0,
  shot1Beat6: 3.0,

  // ACT II — OPTICAL APERTURE DIVE (3.500s -> 4.250s | F210 -> F255, 45 frames)
  diveStart: 3.5, // F210: accelerating camera plunge through gold bezel & turbine blades
  diveEnd: 4.25, // F255: circular match-cut onto floating gold aperture ring

  // ACT III — WAVEFORM CONVERGENCE & VACUUM HOLD (4.250s -> 5.500s | F255 -> F330)
  convergeEnd: 5.3667, // F322: ring & helical light waveforms collapse tightly to pinpoint singularity
  holdEnd: 5.5, // F330: end of 8-frame (0.133s) vacuum anticipation hold

  // ACT IV — FLASH DETONATION & ETHIOPIC 3D IGNITION (5.500s -> 7.000s | F330 -> F420)
  flash: 5.5, // F330 (Beat 11): FLASH FRAME + sub-bass boom + 'ደ' ignition
  glyph1: 5.5, // ደ
  glyph2: 5.625, // ማ (1/16 note stagger)
  glyph3: 5.75, // ቅ (1/16 note stagger)
  decorFollow: 5.82, // architectural aperture ring, reflective studio floor & fine dust bloom AFTER glyphs begin
  subStart: 6.0, // ፖድካስት warm ivory 1/32-note stagger starts
  subStep: 0.0625, // 1/32 note = 0.0625s
  legibleBy: 6.9, // full brand name sculpted & completely legible by 6.90s

  // ACT V — LIVING MONUMENT CHOREOGRAPHY (7.000s -> 15.000s | F420 -> F900)
  sweepStart: 7.6, // sweeping specular spotlight & hero parallax arc across 3D gold bevels
  sweepEnd: 9.2,
  onAir: 10.5, // Beat 21 (F630): crimson ON AIR jewel anchored at ring base switches on with ping
  echoSwell: 12.0, // Beat 24: rhythmic secondary rim flare + accelerated final push-in
  finalHit: 14.0, // Beat 28 (F840): designed final tonic impact + anamorphic flare
  cutBlack: 14.9833, // F899: hard cut to pure black right on the 15.000s beat boundary
  totalSec: 15.0,
} as const;
