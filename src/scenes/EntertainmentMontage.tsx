import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { FilmFrames } from "../components/FilmFrames";
import { Clapperboard } from "../components/Clapperboard";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inExpo, inOutCubic, outExpo, prog, shake } from "../styles/theme";

/**
 * PHASE 2 (1.97s - 5.70s @ 60fps): World of Entertainment.
 * Revealed straight through Scene 1's opening iris portal:
 *  - Beat 2A (118..226): Behind-the-scenes cinema rig environment + large-format 35mm film gate rolling horizontally.
 *  - Beat 2B (210..338): Clapperboard enters smoothly in 3D space, snaps crisp at F252 (4.20s), takes a warm tungsten key sweep,
 *    then pivots to -21deg matching the podcast microphone boom arm and performs a clean diagonal foreground wipe into Scene 3.
 */
export const EntertainmentMontage: React.FC = () => {
  const f = useAbsFrame(PHASE.montage.from);

  // Behind-the-scenes camera set sits vividly illuminated right inside the opening iris portal
  const rigPan = -48 * prog(f, 120, 175, inOutCubic);
  const rigScale = 1.06 + 0.06 * prog(f, 120, 175, inOutCubic);

  // Beat 2A: 35mm strip slides purposefully along the production gate, then pulls into upper-depth bokeh as Slate arrives
  const stripOffset = (f - 118) * 19;
  const stripPushBack = prog(f, 200, 38, inOutCubic);
  const stripOpacity = prog(f, 120, 16, outExpo) * (1 - prog(f, 212, 24, inOutCubic));
  const stripScale = 1.0 - 0.14 * stripPushBack;
  const stripY = -95 * stripPushBack;

  // Beat 2B: Dimensional Clapperboard entry -> Snap at EV.clap (F252) -> Key Light Sweep -> Diagonal Boom Wipe (F294..338)
  const clapInP = prog(f, EV.clapIn, 32, outExpo);
  const boomWipeP = prog(f, EV.boomWipe, 44, inOutCubic);

  // Smooth entry curve from lower-right into right-weighted hero framing
  const enterX = (1 - clapInP) * 620;
  const enterY = (1 - clapInP) * 260;
  const enterRot = -14 + clapInP * 9; // lands at -5 deg

  // Diagonal boom-arm wipe exit: tilts to -21deg matching studio-mic-desk.jpg boom arm and exits left-downward
  const wipeRot = -5 - boomWipeP * 16; // -5 deg -> -21 deg
  const wipeX = -boomWipeP * 1480;
  const wipeY = boomWipeP * 420;
  const wipeScale = (0.94 + 0.06 * clapInP) + boomWipeP * 0.48;

  // Clapper jaw physics (anticipation cock -32 -> -37 deg, crisp slam at F252, damped 1-bounce recoil)
  const cock = -32 - 5 * prog(f, EV.clap - 22, 12, inOutCubic);
  const close = 37 * prog(f, EV.clap - 10, 10, inExpo);
  const dClap = (f - EV.clap) * 0.5;
  const recoil = dClap >= 0 ? -2.4 * Math.exp(-dClap * 0.58) : 0;
  const arm = cock + close + recoil;
  const impactShake = shake(f, EV.clap, 6, 0.36);

  // Diagonal tungsten sheen passing cleanly over slate between snap and wipe (F258..F296)
  const slateSheen = prog(f, EV.clap + 4, 38, inOutCubic);

  // Clean diagonal edge mask moving across screen synchronized behind the sweeping clapperboard,
  // exposing crystal-clear Scene 3 (PodcastAtmosphere) behind the wiping edge (zero dark gap!)
  const clipLeftX = Math.round(135 - boomWipeP * 175); // sweeps cleanly from 135% to -40% across frame
  const revealPolygon =
    boomWipeP > 0.005
      ? `polygon(0% 0%, ${clipLeftX}% 0%, ${clipLeftX - 24}% 100%, 0% 100%)`
      : undefined;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Masked Production Stage layer: wipes diagonally clean off to reveal bright Podcast Studio behind slate */}
      <AbsoluteFill style={{ clipPath: revealPolygon }}>
        <AbsoluteFill style={{ background: C.black }}>
          <Backdrop warmth={0.28 + 0.12 * prog(f, 120, 90)} glowY={48} grainSeed={4} />
        </AbsoluteFill>

        {/* Behind-the-scenes cinema rig backdrop (well-lit, warm tungsten studio key, never muddy!) */}
        <AbsoluteFill
          style={{
            opacity: 0.54 + 0.14 * prog(f, 130, 60),
            transform: `translateX(${rigPan}px) scale(${rigScale})`,
            transformOrigin: "55% 48%",
          }}
        >
          <Img
            src={staticFile("assets/images/references/cinema-camera-rig.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "52% 46%",
              filter: `contrast(1.08) saturate(0.86) brightness(0.82) ${clapInP > 0.2 ? `blur(${clapInP * 4.5}px)` : ""}`,
            }}
          />
          <AbsoluteFill
            style={{
              background: "radial-gradient(ellipse at 52% 48%, rgba(8,7,6,0.18) 12%, rgba(5,5,7,0.82) 92%)",
            }}
          />
        </AbsoluteFill>

        <Bloom x={960} y={520} r={620} opacity={0.14 + (dClap >= 0 ? 0.18 * Math.exp(-dClap * 0.24) : 0)} color={C.amber} />

        {/* Beat 2A: Large-format angled 35mm cinema strip */}
        {stripOpacity > 0.005 && (
          <AbsoluteFill
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: stripOpacity,
              transform: `translateY(${stripY}px) scale(${stripScale}) rotate(-2.5deg)`,
              filter: stripPushBack > 0.05 ? `blur(${stripPushBack * 8}px)` : undefined,
            }}
          >
            <FilmFrames offset={stripOffset} frameW={620} frameH={360} count={5} />
          </AbsoluteFill>
        )}

        <ParticleSystem frame={f} count={20} seed={21} drift={0.38} opacity={0.34} />
      </AbsoluteFill>

      {/* Foreground Clapperboard layer stays above the wipe seam so it acts as the physical wiping cutter */}
      {f >= EV.clapIn - 4 && f < 340 && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: Math.min(1, clapInP * 2.4) * (1 - prog(f, 326, 12, inExpo)),
            transform: `translate(${enterX + wipeX + impactShake.x}px, ${enterY + wipeY + impactShake.y}px) scale(${wipeScale}) rotate(${enterRot + wipeRot + impactShake.r}deg)`,
            filter: boomWipeP > 0.08 ? `blur(${boomWipeP * 6}px) drop-shadow(0 36px 56px rgba(0,0,0,0.85))` : "drop-shadow(0 36px 56px rgba(0,0,0,0.85))",
          }}
        >
          <Clapperboard width={920} armAngle={arm} sheen={slateSheen} />
        </AbsoluteFill>
      )}

      <Flash frame={f} at={EV.clap} dur={12} strength={0.11} color={C.goldHi} />
    </AbsoluteFill>
  );
};
