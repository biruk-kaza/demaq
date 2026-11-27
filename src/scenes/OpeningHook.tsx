import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { CameraLens } from "../components/CameraLens";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inExpo, inOutCubic, outExpo, prog } from "../styles/theme";

/**
 * PHASE 1 (0.00s - 2.70s @ 60fps): Dead-center close-up of a cinema prime lens.
 * Warm obsidian optics (no blue glare), mechanical iris activation, crimson REC tally,
 * and a true optical portal dolly where the dilating iris clears open directly onto Scene 2's set.
 */
export const OpeningHook: React.FC = () => {
  const f = useAbsFrame(PHASE.hook.from);

  const fadeIn = 0.42 + 0.58 * prog(f, 0, 26, outExpo);
  // Mechanical iris opens gently on lensPower, then widens clear off edge during hookPush
  const openBase = 0.12 + 0.72 * prog(f, EV.lensPower - 4, 62, inOutCubic);
  const openFull = openBase + 0.36 * prog(f, EV.hookPush - 8, 28, inOutCubic);

  const refl = interpolate(f, [14, 102], [-0.15, 1.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: inOutCubic,
  });
  const flare = 0.24 * prog(f, 24, 48, outExpo) * (1 - prog(f, 106, 22));

  // Smooth dead-center dolly push + accelerated pass through the dilated lens filter ring
  const push = 0.92 + 0.16 * prog(f, 0, EV.hookPush, (t) => 1 - Math.pow(1 - t, 2));
  const pass = 1 + 5.6 * prog(f, EV.hookPush, 34, inExpo);
  const lensScale = push * pass;

  // Center lens aperture opens transparently (`portalOpen`) right as Scene 2 starts at F118,
  // while the outer obsidian surround masks out smoothly once the brass ring exceeds 16:9 corners.
  const portalOpen = prog(f, EV.hookPush - 2, 22, inOutCubic);
  const surroundFade = 1 - prog(f, EV.hookPush + 16, 20, inOutCubic);

  const recOn = f >= EV.recOn;
  const recPulse = recOn ? 0.8 + 0.2 * Math.sin((f - EV.recOn) * 0.24) : 0;
  const vf = prog(f, EV.recOn - 10, 18, outExpo);
  const streakW = 340 + prog(f, 36, 66, outExpo) * 1160;

  // Pixel radius of the clear aperture hole around screen center matching <CameraLens size={920} /> (inner r=236/1000 * 920 = 217px)
  const holeR = Math.round(217 * lensScale);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Obsidian surround outside the clear lens portal (lets Scene 2 shine inside the iris!) */}
      <AbsoluteFill
        style={{
          opacity: surroundFade,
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
        <Backdrop warmth={0.14 + 0.14 * prog(f, 18, 72)} glowY={50} grainSeed={3} />
      </AbsoluteFill>

      {/* Dead-center machined cinema lens barrel & iris portal */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: fadeIn * surroundFade,
          transformOrigin: "50% 50%",
          transform: `scale(${lensScale})`,
        }}
      >
        <CameraLens
          size={920}
          aperture={openFull}
          reflection={refl}
          ringRotate={f * 0.42}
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
          opacity: 0.46 * prog(f, 38, 24) * (1 - prog(f, 102, 24)),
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

      <Bloom opacity={0.12 * prog(f, 54, 42) * (1 - prog(f, EV.hookPush, 20))} r={540} />

      {/* Cinema viewfinder frame marks + crimson REC beacon */}
      <AbsoluteFill style={{ opacity: vf * (1 - prog(f, EV.hookPush + 4, 14)), pointerEvents: "none" }}>
        <svg width={1920} height={1080}>
          {[
            [90, 90, 1, 1],
            [1830, 90, -1, 1],
            [90, 990, 1, -1],
            [1830, 990, -1, -1],
          ].map(([x, y, sx, sy], i) => (
            <path key={i} d={`M ${x} ${y + sy * 54} L ${x} ${y} L ${x + sx * 54} ${y}`} fill="none" stroke={C.silver} strokeWidth={2.5} opacity={0.62} />
          ))}
          <circle cx={162} cy={162} r={22} fill={C.redGlow} opacity={0.18 * recPulse} />
          <circle cx={162} cy={162} r={10.5} fill={recOn ? C.redGlow : "#3a1214"} opacity={recOn ? recPulse : 0.55} />
        </svg>
      </AbsoluteFill>

      <ParticleSystem frame={f} count={14} seed={5} drift={0.16} opacity={0.28 * prog(f, 20, 32) * surroundFade} />
      <Flash frame={f} at={EV.recOn} dur={10} strength={0.05} color={C.redGlow} />
    </AbsoluteFill>
  );
};
