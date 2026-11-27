import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { FilmFrames } from "../components/FilmFrames";
import { Clapperboard } from "../components/Clapperboard";
import { LightSweep } from "../components/LightSweep";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash, Whip } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inExpo, inOutCubic, outExpo, prog, shake } from "../styles/theme";

const STRIP_H = 420;

/** PHASE 2: 35mm production strip -> cinema rig + clapperboard slam -> warm podcast studio mic push -> converges to brand reveal. */
export const EntertainmentMontage: React.FC = () => {
  const f = useAbsFrame(PHASE.montage.from);

  // ---- Beat A: film strip (60 - 84)
  const aIn = prog(f, 60, 6, outExpo);
  const aOut = prog(f, 73, 9, inExpo);
  const stripOffset = (f - 60) * 52 * (1 - 0.5 * prog(f, 60, 22));

  // ---- Beat B: cinema rig atmosphere + clapperboard (72 - 116)
  const bP = prog(f, EV.clapIn, 14);
  const bOut = prog(f, 105, 10, inExpo);
  // Subtle anticipation lift (-30 -> -34) before the crisp slam at EV.clap (90)
  const lift = -30 - 4 * prog(f, 79, 5, inOutCubic);
  const close = 34 * prog(f, EV.clap - 6, 6, inExpo);
  const recoil = f >= EV.clap ? -2.8 * Math.exp(-(f - EV.clap) * 0.55) : 0;
  const arm = lift + close + recoil;
  const bShake = shake(f, EV.clap, 9, 0.32);

  // ---- Beat C: real podcast studio push-in + broadcast rings (112 - 150)
  const cIn = prog(f, 112, 10, outExpo);
  const converge = prog(f, 138, 12, inExpo);
  const cScale = 1.03 + 0.11 * prog(f, 112, 38, outExpo) + 0.16 * converge;
  const cShake = shake(f, EV.mic, 7, 0.32);
  const ringR = 540 - 380 * converge;
  const micSweep = prog(f, EV.mic, 26, outExpo);

  return (
    <AbsoluteFill style={{ background: C.black }}>
      <Backdrop warmth={0.22 + 0.28 * prog(f, 110, 38)} glowY={52} grainSeed={4} />

      {/* Beat A: 35mm cinema strip */}
      {f < 84 && (
        <AbsoluteFill
          style={{
            opacity: aIn * (1 - aOut),
            transform: `translateX(${-aOut * 1400}px) scale(${1.04 - 0.04 * aIn})`,
            filter: aOut > 0.02 ? `blur(${aOut * 14}px)` : undefined,
          }}
        >
          <div style={{ position: "absolute", top: (1080 - STRIP_H) / 2, left: 0 }}>
            <FilmFrames offset={stripOffset} frameH={STRIP_H - 120} frameW={520} />
          </div>
          <AbsoluteFill style={{ background: "linear-gradient(90deg, #000 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 82%, #000 100%)" }} />
        </AbsoluteFill>
      )}

      {/* Beat B: subtle BTS cinema rig backdrop + crisp clapperboard slam */}
      {f >= 70 && f < 118 && (
        <AbsoluteFill style={{ transform: `translate(${bShake.x}px, ${bShake.y}px) rotate(${bShake.r}deg)` }}>
          <AbsoluteFill
            style={{
              opacity: 0.26 * bP * (1 - bOut),
              transform: `scale(${1.06 + 0.04 * prog(f, 72, 40)}) translateX(${-prog(f, 72, 40) * 32}px)`,
            }}
          >
            <Img src={staticFile("assets/images/references/cinema-camera-rig.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(0.75) contrast(1.08)" }} />
            <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(5,5,7,0.35) 0%, rgba(5,5,7,0.92) 80%)" }} />
          </AbsoluteFill>

          <Whip p={bP} dir={-1} distance={1500}>
            <AbsoluteFill
              style={{
                alignItems: "center",
                justifyContent: "center",
                opacity: 1 - bOut,
                transform: `translateY(${bOut * 340}px) scale(${1 - bOut * 0.16})`,
                filter: bOut > 0.02 ? `blur(${bOut * 14}px)` : undefined,
              }}
            >
              <div style={{ transform: "rotate(-3.5deg)", filter: "drop-shadow(0 36px 54px rgba(0,0,0,0.85))" }}>
                <Clapperboard width={960} armAngle={arm} />
              </div>
            </AbsoluteFill>
          </Whip>
          <Bloom x={960} y={540} r={540} opacity={f >= EV.clap ? 0.28 * Math.exp(-(f - EV.clap) * 0.2) : 0} />
        </AbsoluteFill>
      )}

      {/* Beat C: authentic podcast studio desk push-in + broadcast focus rings */}
      {f >= 112 && (
        <AbsoluteFill style={{ transform: `translate(${cShake.x}px, ${cShake.y}px)`, opacity: cIn * (1 - converge) }}>
          <AbsoluteFill style={{ transform: `scale(${cScale})` }}>
            <Img
              src={staticFile("assets/images/references/studio-mic-desk.jpg")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "52% 45%",
                filter: `contrast(1.06) brightness(${0.92 + 0.18 * (f >= EV.mic ? Math.exp(-(f - EV.mic) * 0.14) : 0)})`,
              }}
            />
          </AbsoluteFill>
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,${0.12 + 0.55 * converge}) 28%, rgba(5,5,7,${0.78 + 0.2 * converge}) 92%)`,
            }}
          />
          <LightSweep p={micSweep} width={320} opacity={0.32} />
          <AbsoluteFill style={{ pointerEvents: "none" }}>
            <svg width={1920} height={1080}>
              <circle cx={960} cy={520} r={ringR} fill="none" stroke={C.gold} strokeWidth={3 + converge * 6} opacity={cIn * 0.72} />
              <circle cx={960} cy={520} r={ringR + 24} fill="none" stroke={C.silverMid} strokeWidth={1.25} opacity={cIn * 0.38} />
            </svg>
          </AbsoluteFill>
          <Bloom opacity={0.14 + 0.45 * converge} r={320 + 240 * converge} color={C.goldHi} />
        </AbsoluteFill>
      )}

      <ParticleSystem frame={f} count={24} seed={21} drift={0.5} opacity={0.4} />
      <Flash frame={f} at={EV.clapIn} dur={5} strength={0.12} color={C.goldHi} />
      <Flash frame={f} at={EV.clap} dur={6} strength={0.16} />
      <Flash frame={f} at={EV.mic} dur={6} strength={0.14} color={C.goldHi} />
    </AbsoluteFill>
  );
};
