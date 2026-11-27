import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { CameraLens } from "../components/CameraLens";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inOutCubic, outExpo, prog } from "../styles/theme";

/**
 * PHASE 1 (0.00s - 2.80s @ 60fps): Dead-center close-up of a cinema lens.
 * Smooth mechanical ring activation, concentric glass reflection sweep, REC indicator,
 * purposeful weightful dolly push, and optical iris rush into Scene 2.
 */
export const OpeningHook: React.FC = () => {
  const f = useAbsFrame(PHASE.hook.from);

  const fadeIn = 0.45 + 0.55 * prog(f, 0, 28, outExpo);
  const open = 0.14 + 0.78 * prog(f, EV.lensPower - 6, 62, inOutCubic);
  const refl = interpolate(f, [18, 108], [-0.15, 1.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: inOutCubic,
  });
  const flare = 0.24 * prog(f, 28, 56, outExpo) * (1 - prog(f, 114, 24));

  // Dead-center dolly push (no lateral shake so optical barrel alignment never drifts off-center)
  const push = 0.92 + 0.16 * prog(f, 0, EV.hookPush, (t) => 1 - Math.pow(1 - t, 2));
  const through = 1 + 6.8 * prog(f, EV.hookPush, 24, inOutCubic);
  const exitFade = 1 - prog(f, 150, 18, inOutCubic);

  const recOn = f >= EV.recOn;
  const recPulse = recOn ? 0.8 + 0.2 * Math.sin((f - EV.recOn) * 0.24) : 0;
  const vf = prog(f, EV.recOn - 12, 20, outExpo);

  const streakW = 320 + prog(f, 40, 72, outExpo) * 1160;

  return (
    <AbsoluteFill style={{ background: C.black, opacity: exitFade }}>
      <Backdrop warmth={0.08 + 0.12 * prog(f, 20, 80)} glowY={50} grainSeed={3} />

      {/* Centered optical core */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: fadeIn,
          transformOrigin: "50% 50%",
          transform: `scale(${push * through})`,
        }}
      >
        <CameraLens size={920} aperture={open} reflection={refl} ringRotate={f * 0.42} flare={flare} />
      </AbsoluteFill>

      {/* Restrained horizontal anamorphic streak centered on optical axis */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          mixBlendMode: "screen",
          opacity: 0.48 * prog(f, 42, 28) * (1 - prog(f, 108, 28)),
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

      <Bloom opacity={0.11 * prog(f, 60, 50) * (1 - prog(f, EV.hookPush, 22))} r={560} />

      {/* Restrained cinema viewfinder framing + crimson REC beacon */}
      <AbsoluteFill style={{ opacity: vf * (1 - prog(f, EV.hookPush, 14)), pointerEvents: "none" }}>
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

      <ParticleSystem frame={f} count={14} seed={5} drift={0.16} opacity={0.28 * prog(f, 24, 36)} />
      <Flash frame={f} at={EV.recOn} dur={10} strength={0.05} color={C.redGlow} />
    </AbsoluteFill>
  );
};
