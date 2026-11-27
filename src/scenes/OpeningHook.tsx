import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { CameraLens } from "../components/CameraLens";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inExpo, inOutCubic, outExpo, prog, shake } from "../styles/theme";

/** PHASE 1: extreme close-up of a cinema lens. Light crosses the glass, REC lights, impact, push through. */
export const OpeningHook: React.FC = () => {
  const f = useAbsFrame(PHASE.hook.from);

  const fadeIn = 0.45 + 0.55 * prog(f, 0, 14, outExpo);
  const open = 0.12 + 0.78 * prog(f, EV.lensPower - 4, 30, inOutCubic);
  const refl = interpolate(f, [8, 44], [-0.15, 1.15], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: inOutCubic });
  const flare = 0.4 * prog(f, 14, 30, outExpo) * (1 - prog(f, 46, 10));

  // slow push-in, then rush through the iris right after the impact
  const push = 0.92 + 0.2 * prog(f, 0, EV.hookImpact, (t) => 1 - Math.pow(1 - t, 2));
  const through = 1 + 9 * prog(f, EV.hookImpact + 1, 10, inExpo);
  const sk = shake(f, EV.hookImpact, 16, 0.28);

  const recOn = f >= EV.recOn;
  const recPulse = recOn ? 0.75 + 0.25 * Math.sin((f - EV.recOn) * 0.55) : 0;
  const vf = prog(f, EV.recOn - 6, 10);

  const streakW = 300 + prog(f, 20, 36, outExpo) * 1300;

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Backdrop warmth={0.1 + 0.18 * prog(f, 10, 40)} glowY={50} grainSeed={3} />
      <AbsoluteFill
        style={{
          transform: `translate(${sk.x}px, ${sk.y}px) rotate(${sk.r}deg)`,
        }}
      >
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: fadeIn, transform: `scale(${push * through})` }}>
          <CameraLens size={1080} aperture={open} reflection={refl} ringRotate={f * 0.9} flare={flare} />
        </AbsoluteFill>
        {/* anamorphic streak */}
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", mixBlendMode: "screen", opacity: 0.8 * prog(f, 20, 14) * (1 - prog(f, 44, 14)) }}>
          <div style={{ width: streakW, height: 5, borderRadius: 3, background: `linear-gradient(90deg, rgba(255,160,60,0), ${C.goldHi}, rgba(255,160,60,0))`, filter: "blur(2px)" }} />
        </AbsoluteFill>
        <Bloom opacity={0.16 * prog(f, 30, 25) * (1 - prog(f, EV.hookImpact + 2, 8))} r={650} />
      </AbsoluteFill>

      {/* viewfinder: corner marks + REC indicator */}
      <AbsoluteFill style={{ opacity: vf * (1 - prog(f, EV.hookImpact, 6)) }}>
        <svg width={1920} height={1080}>
          {[
            [90, 90, 1, 1],
            [1830, 90, -1, 1],
            [90, 990, 1, -1],
            [1830, 990, -1, -1],
          ].map(([x, y, sx, sy], i) => (
            <path key={i} d={`M ${x} ${y + sy * 60} L ${x} ${y} L ${x + sx * 60} ${y}`} fill="none" stroke={C.white} strokeWidth={3} opacity={0.75} />
          ))}
          <circle cx={170} cy={170} r={34} fill={C.redGlow} opacity={0.25 * recPulse} />
          <circle cx={170} cy={170} r={16} fill={recOn ? C.redGlow : "#3a1214"} opacity={recOn ? recPulse : 0.6} />
        </svg>
      </AbsoluteFill>

      <ParticleSystem frame={f} count={46} seed={5} drift={0.35} opacity={0.6 * prog(f, 12, 20)} />
      <Flash frame={f} at={EV.recOn} dur={6} strength={0.12} color={C.redGlow} />
      <Flash frame={f} at={EV.hookImpact} dur={10} strength={0.85} />
    </AbsoluteFill>
  );
};
