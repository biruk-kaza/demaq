import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { FilmFrames } from "../components/FilmFrames";
import { Clapperboard } from "../components/Clapperboard";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash, Whip } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inExpo, inOutCubic, outExpo, prog, shake } from "../styles/theme";

const STRIP_H = 420;

/**
 * PHASE 2 (2.50s - 5.77s @ 60fps): World of Entertainment.
 * 35mm production film strip emerges from the lens iris, hands off via whip-pan
 * into the BTS cinema rig + clapperboard slam, then drops cleanly away to wipe in Scene 3.
 */
export const EntertainmentMontage: React.FC = () => {
  const f = useAbsFrame(PHASE.montage.from);

  // Beat A: 35mm strip (150 - 226)
  const aIn = prog(f, 150, 14, outExpo);
  const aOut = prog(f, 198, 22, inExpo);
  const stripOffset = (f - 150) * 24 * (1 - 0.35 * prog(f, 150, 68));

  // Beat B: cinema rig atmosphere + clapperboard slam (202 - 332)
  const bP = prog(f, EV.clapIn, 26);
  const bOut = prog(f, 304, 24, inExpo);
  // Subtle anticipation lift (-30 -> -34 deg) before the crisp snap at EV.clap (237)
  const lift = -30 - 4 * prog(f, 214, 12, inOutCubic);
  const close = 34 * prog(f, EV.clap - 11, 11, inExpo);
  const dClap = (f - EV.clap) * 0.5; // normalized to 30Hz physics
  const recoil = dClap >= 0 ? -2.8 * Math.exp(-dClap * 0.55) : 0;
  const arm = lift + close + recoil;
  const bShake = shake(f, EV.clap, 7, 0.34);

  // Fade the Montage dark base away as Clapperboard clears so PodcastAtmosphere behind it reveals cleanly
  const bgFade = 1 - prog(f, 321, 16, inOutCubic);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: C.black, opacity: bgFade }}>
        <Backdrop warmth={0.18 + 0.14 * prog(f, 210, 80)} glowY={50} grainSeed={4} />
        <ParticleSystem frame={f} count={20} seed={21} drift={0.42} opacity={0.34 * bgFade} />
      </AbsoluteFill>

      {/* Beat A: 35mm cinema strip */}
      {f < 226 && (
        <AbsoluteFill
          style={{
            opacity: aIn * (1 - aOut),
            transform: `translateX(${-aOut * 1450}px) scale(${1.04 - 0.04 * aIn})`,
            filter: aOut > 0.02 ? `blur(${aOut * 14}px)` : undefined,
          }}
        >
          <div style={{ position: "absolute", top: (1080 - STRIP_H) / 2, left: 0 }}>
            <FilmFrames offset={stripOffset} frameH={STRIP_H - 120} frameW={520} />
          </div>
          <AbsoluteFill style={{ background: "linear-gradient(90deg, #000 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 82%, #000 100%)" }} />
        </AbsoluteFill>
      )}

      {/* Beat B: BTS cinema rig backdrop + crisp clapperboard slam */}
      {f >= 200 && f < 336 && (
        <AbsoluteFill style={{ transform: `translate(${bShake.x}px, ${bShake.y}px) rotate(${bShake.r}deg)` }}>
          <AbsoluteFill
            style={{
              opacity: 0.28 * bP * (1 - bOut) * bgFade,
              transform: `scale(${1.06 + 0.04 * prog(f, 204, 96)}) translateX(${-prog(f, 204, 96) * 32}px)`,
            }}
          >
            <Img src={staticFile("assets/images/references/cinema-camera-rig.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(0.76) contrast(1.08)" }} />
            <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(5,5,7,0.35) 0%, rgba(5,5,7,0.92) 80%)" }} />
          </AbsoluteFill>

          <Whip p={bP} dir={-1} distance={1500}>
            <AbsoluteFill
              style={{
                alignItems: "center",
                justifyContent: "center",
                opacity: 1 - bOut,
                transform: `translateY(${bOut * 580}px) scale(${1 - bOut * 0.2})`,
                filter: bOut > 0.02 ? `blur(${bOut * 15}px)` : undefined,
              }}
            >
              <div style={{ transform: "rotate(-3.5deg)", filter: "drop-shadow(0 36px 54px rgba(0,0,0,0.85))" }}>
                <Clapperboard width={940} armAngle={arm} />
              </div>
            </AbsoluteFill>
          </Whip>
          <Bloom x={960} y={540} r={520} opacity={dClap >= 0 ? 0.22 * Math.exp(-dClap * 0.22) : 0} />
        </AbsoluteFill>
      )}

      <Flash frame={f} at={EV.clapIn} dur={8} strength={0.04} color={C.goldHi} />
      <Flash frame={f} at={EV.clap} dur={12} strength={0.12} />
    </AbsoluteFill>
  );
};
