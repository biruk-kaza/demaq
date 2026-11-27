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

  const fadeIn = 0.4 + 0.6 * prog(f, 0, 14, outExpo);
  const open = 0.14 + 0.76 * prog(f, EV.lensPower - 4, 30, inOutCubic);
  const refl = interpolate(f, [8, 44], [-0.15, 1.15], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: inOutCubic });
  const flare = 0.28 * prog(f, 14, 30, outExpo) * (1 - prog(f, 46, 10));

  // slow push-in, then smooth optical rush through the iris after the impact
  const push = 0.94 + 0.18 * prog(f, 0, EV.hookImpact, (t) => 1 - Math.pow(1 - t, 2));
  const through = 1 + 7.5 * prog(f, EV.hookImpact + 1, 10, inExpo);
  const exitFade = 1 - prog(f, 61, 5, inOutCubic);
  const sk = shake(f, EV.hookImpact, 11, 0.3);

  const recOn = f >= EV.recOn;
  const recPulse = recOn ? 0.78 + 0.22 * Math.sin((f - EV.recOn) * 0.5) : 0;
  const vf = prog(f, EV.recOn - 6, 10);

  const streakW = 300 + prog(f, 20, 36, outExpo) * 1200;

  return (
    <AbsoluteFill style={{ background: C.black, opacity: exitFade }}>
      <Backdrop warmth={0.08 + 0.14 * prog(f, 10, 40)} glowY={50} grainSeed={3} />
      <AbsoluteFill
        style={{
          transform: `translate(${sk.x}px, ${sk.y}px) rotate(${sk.r}deg)`,
        }}
      >
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: fadeIn, transform: `scale(${push * through})` }}>
          <CameraLens size={1080} aperture={open} reflection={refl} ringRotate={f * 0.85} flare={flare} />
        </AbsoluteFill>
        {/* anamorphic streak */}
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", mixBlendMode: "screen", opacity: 0.6 * prog(f, 20, 14) * (1 - prog(f, 44, 14)) }}>
          <div style={{ width: streakW, height: 4, borderRadius: 2, background: `linear-gradient(90deg, rgba(255,160,60,0), ${C.goldHi}, rgba(255,160,60,0))`, filter: "blur(2px)" }} />
        </AbsoluteFill>
        <Bloom opacity={0.12 * prog(f, 30, 25) * (1 - prog(f, EV.hookImpact + 2, 8))} r={600} />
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
            <path key={i} d={`M ${x} ${y + sy * 54} L ${x} ${y} L ${x + sx * 54} ${y}`} fill="none" stroke={C.silver} strokeWidth={2.5} opacity={0.65} />
          ))}
          <circle cx={162} cy={162} r={24} fill={C.redGlow} opacity={0.2 * recPulse} />
          <circle cx={162} cy={162} r={11} fill={recOn ? C.redGlow : "#3a1214"} opacity={recOn ? recPulse : 0.55} />
        </svg>
      </AbsoluteFill>

      <ParticleSystem frame={f} count={18} seed={5} drift={0.3} opacity={0.35 * prog(f, 12, 20)} />
      <Flash frame={f} at={EV.recOn} dur={5} strength={0.08} color={C.redGlow} />
      <Flash frame={f} at={EV.hookImpact} dur={8} strength={0.42} />
    </AbsoluteFill>
  );
};
