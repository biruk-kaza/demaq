import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { CameraLens } from "../components/CameraLens";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inExpo, inOutCubic, outExpo, prog } from "../styles/theme";

const weightedPush = Easing.bezier(0.35, 0, 0.22, 1);

/**
 * PHASE 1 (0.00s - 2.70s @ 60fps): Dead-center prime cinema lens opening.
 * Smooth mechanical focus rack, warm optical reflections, crisp REC tally,
 * and a clean optical portal push where the brass lens barrel tracks right past
 * camera bounds — zero premature fadeout inside frame!
 */
export const OpeningHook: React.FC = () => {
  const f = useAbsFrame(PHASE.hook.from);

  const fadeIn = 0.35 + 0.65 * prog(f, 0, 28, outExpo);
  // Iris smoothly unlocks & opens along physical blade travel, retracting completely as portal clears
  const openBase = 0.10 + 0.72 * prog(f, EV.lensPower, 62, inOutCubic);
  const openFull = openBase + 0.38 * prog(f, EV.hookPush - 6, 30, inOutCubic);

  const refl = interpolate(f, [14, 102], [-0.15, 1.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: inOutCubic,
  });
  const flare = 0.22 * prog(f, 24, 44, outExpo) * (1 - prog(f, 102, 22));

  // Weighted optical dolly: smooth gentle crawl early, accelerating physically right into the glass core
  const push = 0.92 + 0.16 * prog(f, 0, EV.hookPush, weightedPush);
  const pass = 1 + 6.2 * prog(f, EV.hookPush, 40, inExpo);
  const lensScale = push * pass;

  // Transparent glass portal opens cleanly right before push-through peaks at F144 (2.40s)
  const portalOpen = prog(f, EV.hookPush + 2, 26, inOutCubic);

  // Subtle soft focus-ring rotation synced nicely with lensPower acceleration/deceleration
  const ringRotate = 16 * prog(f, EV.lensPower - 4, 88, weightedPush) + f * 0.16;

  // Smooth fade on REC tally attack (2-frame attack instead of abrupt 1-frame snap!)
  const recT = prog(f, EV.recOn - 1, 4, outExpo);
  const recPulse = recT * (0.82 + 0.18 * Math.sin(Math.max(0, f - EV.recOn) * 0.22));
  const vf = prog(f, EV.recOn - 12, 20, outExpo);
  const streakW = 340 + prog(f, 36, 62, outExpo) * 1160;

  // Keep surround masked around clear central pupil until ring radius sweeps totally off 1920x1080 screen corners
  const holeR = Math.round(217 * lensScale);
  const surroundDone = 1 - prog(f, 152, 10, inOutCubic);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: surroundDone }}>
      {/* Masked obsidian vignette surrounding the clear lens pupil */}
      <AbsoluteFill
        style={{
          WebkitMaskImage:
            portalOpen > 0.01
              ? `radial-gradient(circle at 50% 50%, rgba(0,0,0,${1 - portalOpen}) 0px, rgba(0,0,0,${1 - portalOpen}) ${Math.max(1, holeR - 4)}px, #000 ${holeR + 4}px)`
              : undefined,
          maskImage:
            portalOpen > 0.01
              ? `radial-gradient(circle at 50% 50%, rgba(0,0,0,${1 - portalOpen}) 0px, rgba(0,0,0,${1 - portalOpen}) ${Math.max(1, holeR - 4)}px, #000 ${holeR + 4}px)`
              : undefined,
        }}
      >
        <Backdrop warmth={0.14 + 0.12 * prog(f, 18, 72)} glowY={50} grainSeed={3} />
      </AbsoluteFill>

      {/* Machined lens barrel exits naturally past viewport corners without premature opacity fade */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: fadeIn,
          transformOrigin: "50% 50%",
          transform: `scale(${lensScale})`,
        }}
      >
        <CameraLens
          size={920}
          aperture={openFull}
          reflection={refl}
          ringRotate={ringRotate}
          flare={flare}
          portalOpen={portalOpen}
        />
      </AbsoluteFill>

      {/* Restrained horizontal anamorphic filament centered on optical axis */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          mixBlendMode: "screen",
          opacity: 0.44 * prog(f, 38, 22) * (1 - prog(f, 100, 24)),
        }}
      >
        <div
          style={{
            width: streakW,
            height: 3.5,
            borderRadius: 2,
            background: `linear-gradient(90deg, rgba(255,160,60,0), ${C.goldHi}, rgba(255,160,60,0))`,
            filter: "blur(2.5px)",
          }}
        />
      </AbsoluteFill>

      <Bloom opacity={0.11 * prog(f, 52, 40) * (1 - prog(f, EV.hookPush, 22))} r={540} />

      {/* Cinema viewfinder brackets & softly rising crimson REC tally */}
      <AbsoluteFill style={{ opacity: vf * (1 - prog(f, EV.hookPush + 4, 16)), pointerEvents: "none" }}>
        <svg width={1920} height={1080}>
          {[
            [90, 90, 1, 1],
            [1830, 90, -1, 1],
            [90, 990, 1, -1],
            [1830, 990, -1, -1],
          ].map(([x, y, sx, sy], i) => (
            <path key={i} d={`M ${x} ${y + sy * 54} L ${x} ${y} L ${x + sx * 54} ${y}`} fill="none" stroke={C.silver} strokeWidth={2.5} opacity={0.62} />
          ))}
          <circle cx={162} cy={162} r={22} fill={C.redGlow} opacity={0.16 * recPulse} />
          <circle cx={162} cy={162} r={10.5} fill={recT > 0.1 ? C.redGlow : "#3a1214"} opacity={0.55 + 0.45 * recPulse} />
        </svg>
      </AbsoluteFill>

      <ParticleSystem frame={f} count={14} seed={5} drift={0.16} opacity={0.26 * prog(f, 20, 32) * (1 - portalOpen * 0.6)} />
      <Flash frame={f} at={EV.recOn} dur={10} strength={0.025} color={C.redGlow} />
    </AbsoluteFill>
  );
};
