import React from "react";
import { AbsoluteFill } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom, LightCones } from "../components/CinematicLighting";
import { FilmFrames } from "../components/FilmFrames";
import { Clapperboard } from "../components/Clapperboard";
import { PodcastMicrophone } from "../components/PodcastMicrophone";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash, Whip } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inExpo, outExpo, prog, shake } from "../styles/theme";

const STRIP_H = 420;

/** PHASE 2: film strip whip -> clapperboard slam -> studio mic + lights -> everything converges to a point. */
export const EntertainmentMontage: React.FC = () => {
  const f = useAbsFrame(PHASE.montage.from);

  // ---- Beat A: film strip (60 - 78)
  const aIn = prog(f, 60, 5);
  const aOut = prog(f, 68, 8, inExpo);
  const stripOffset = (f - 60) * 62 * (1 - 0.55 * prog(f, 60, 18));

  // ---- Beat B: clapperboard (72 - 108)
  const bP = prog(f, EV.clapIn, 14);
  const bOut = prog(f, 104, 10, inExpo);
  const arm = -30 + 30 * prog(f, EV.clap - 6, 6, inExpo) - 3 * Math.exp(-(f - EV.clap) * 0.5) * (f >= EV.clap ? 1 : 0);
  const bShake = shake(f, EV.clap, 14, 0.3);

  // ---- Beat C: mic + lights (112 - 150)
  const cP = prog(f, EV.mic - 4, 16, outExpo);
  const cScale = (2.4 - 1.4 * cP) * (1 - 0.88 * prog(f, 140, 10, inExpo));
  const flick = f >= EV.mic + 2 ? [1, 0.2, 1, 0.5, 1][Math.min(4, Math.floor((f - EV.mic - 2) / 3))] : 0;
  const lights = (f >= EV.mic + 2 ? flick : 0) * prog(f, EV.mic, 24, outExpo);
  const onAir = f >= EV.mic ? 0.5 + 0.5 * Math.sin((f - EV.mic) * 0.5) ** 2 : 0;
  const cShake = shake(f, EV.mic, 12, 0.3);
  const converge = prog(f, 138, 12, inExpo);

  const ringR = 520 - 330 * converge;

  return (
    <AbsoluteFill>
      <Backdrop warmth={0.3 + 0.35 * prog(f, 110, 38)} glowY={52} grainSeed={4} />

      {/* A */}
      {f < 80 && (
        <AbsoluteFill style={{ opacity: aIn * (1 - aOut), transform: `translateX(${-aOut * 1500}px)`, filter: `blur(${(1 - aIn) * 10 + aOut * 24}px)` }}>
          <div style={{ position: "absolute", top: (1080 - STRIP_H) / 2, left: 0 }}>
            <FilmFrames offset={stripOffset} frameH={STRIP_H - 120} frameW={520} />
          </div>
          <AbsoluteFill style={{ background: "linear-gradient(90deg, #000 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 78%, #000 100%)" }} />
        </AbsoluteFill>
      )}

      {/* B */}
      {f >= 68 && f < 120 && (
        <AbsoluteFill style={{ transform: `translate(${bShake.x}px, ${bShake.y}px) rotate(${bShake.r}deg)` }}>
          <Whip p={bP} dir={-1} distance={1800}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - bOut, transform: `translateY(${bOut * 380}px) scale(${1 - bOut * 0.2})`, filter: bOut > 0 ? `blur(${bOut * 22}px)` : undefined }}>
              <div style={{ transform: "rotate(-4deg)", filter: "drop-shadow(0 40px 60px rgba(0,0,0,0.8))" }}>
                <Clapperboard width={1000} armAngle={arm} />
              </div>
            </AbsoluteFill>
          </Whip>
          <Bloom x={960} y={540} r={600} opacity={f >= EV.clap ? 0.5 * Math.exp(-(f - EV.clap) * 0.18) : 0} />
        </AbsoluteFill>
      )}

      {/* C */}
      {f >= EV.mic - 6 && (
        <AbsoluteFill style={{ transform: `translate(${cShake.x}px, ${cShake.y}px)` }}>
          <LightCones intensity={lights * (1 - converge)} />
          <AbsoluteFill style={{ pointerEvents: "none" }}>
            <svg width={1920} height={1080}>
              <circle cx={960} cy={540} r={ringR} fill="none" stroke={C.gold} strokeWidth={4 + converge * 10} opacity={cP * 0.8} />
              <circle cx={960} cy={540} r={ringR + 26} fill="none" stroke={C.goldMid} strokeWidth={1.5} opacity={cP * 0.5} />
            </svg>
          </AbsoluteFill>
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: cP, transform: `scale(${cScale})`, filter: `brightness(${1 + converge * 2.2}) blur(${(1 - cP) * 14}px)` }}>
            <PodcastMicrophone height={760} onAir={onAir} />
          </AbsoluteFill>
          <Bloom opacity={0.2 + 0.7 * converge} r={300 + 300 * converge} color={C.goldHi} />
        </AbsoluteFill>
      )}

      <ParticleSystem frame={f} count={60} seed={21} drift={0.7} opacity={0.7} />
      <Flash frame={f} at={EV.clapIn} dur={5} strength={0.15} color={C.goldHi} />
      <Flash frame={f} at={EV.clap} dur={6} strength={0.22} />
      <Flash frame={f} at={EV.mic} dur={7} strength={0.18} color={C.goldHi} />
    </AbsoluteFill>
  );
};
