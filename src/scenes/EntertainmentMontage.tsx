import React from "react";
import { AbsoluteFill, Easing, Img, staticFile } from "remotion";
import { useAbsFrame } from "../animations/useAbsFrame";
import { Backdrop, Bloom } from "../components/CinematicLighting";
import { FilmFrames } from "../components/FilmFrames";
import { Clapperboard } from "../components/Clapperboard";
import { ParticleSystem } from "../components/ParticleSystem";
import { Flash } from "../components/SceneTransitions";
import { PHASE, EV } from "../timing";
import { C, inExpo, inOutCubic, outExpo, prog } from "../styles/theme";

const easeStrip = Easing.bezier(0.22, 0.65, 0.32, 1);

/**
 * PHASE 2 (1.97s - 5.67s @ 60fps): World of Entertainment.
 *  - Beat 2A (118..226): Large-format 35mm cinema strip decelerates naturally out of lens push
 *    over behind-the-scenes camera rig, then pivots downward-back in 3D space as Focus Pull hands to the slate.
 *  - Beat 2B (200..336): 3D-tilted Clapperboard rises from matching depth plane, holds subtle alive drift
 *    before & after crisp F248 snap (ZERO dead zones), then whips R->L across soft feathered warm optical light bridge
 *    into matching leftward studio camera pan.
 */
export const EntertainmentMontage: React.FC = () => {
  const f = useAbsFrame(PHASE.montage.from);

  // Behind-the-scenes cinema rig camera dolly left
  const rigMove = prog(f, 118, 210, inOutCubic);
  const rigPan = -56 * rigMove;
  const rigScale = 1.06 + 0.06 * rigMove;

  // Non-linear momentum strip glide: brisk kinetic arrival from lens pass settling gracefully toward slate handoff
  const stripP = prog(f, 118, 114, easeStrip);
  const stripOffset = 1850 * stripP;
  const stripRecede = prog(f, 194, 38, inOutCubic);
  const stripOpacity = prog(f, 120, 14, outExpo) * (1 - prog(f, 204, 28, inOutCubic));
  const stripScale = 1.0 - 0.18 * stripRecede;
  const stripTiltX = stripRecede * 24;
  const stripY = stripRecede * 130;

  // Integrated 3D Clapperboard choreography
  const clapInP = prog(f, EV.clapIn, 34, outExpo);
  const whipP = prog(f, EV.boomWipe, 48, inOutCubic);

  // Gentle alive micro-orbit across slate hold (F234..F284) so consecutive frames NEVER stall flat
  const floatP = prog(f, 230, 56, inOutCubic);
  const enterX = (1 - clapInP) * 480;
  const enterY = (1 - clapInP) * 180;
  const enterZRot = -11 + clapInP * 7; // -11 -> -4 deg
  const enterYRot = 18 - clapInP * 14 - floatP * 8; // +18 -> +4 -> -4 deg 3D turn!
  const enterXRot = -8 + clapInP * 8;

  // Directional whip exit right-to-left (-X) matching boom-arm silhouette tilt (-21deg)
  const whipX = -whipP * 1650;
  const whipY = whipP * 240;
  const whipZRot = -whipP * 17; // -4 -> -21 deg
  const whipYRot = -whipP * 38; // swings outward smoothly toward camera-left
  const whipScale = (0.94 + 0.06 * clapInP) + whipP * 0.36;

  // Crisp slate jaw mechanics (8-frame cock -> razor F248 snap -> clean 1-frame mechanical settle)
  const cock = -30 - 5 * prog(f, EV.clap - 18, 10, inOutCubic);
  const close = 35 * prog(f, EV.clap - 8, 8, inExpo);
  const dClap = (f - EV.clap) * 0.5;
  const recoil = dClap >= 0 ? -2.2 * Math.exp(-dClap * 0.62) : 0;
  const arm = cock + close + recoil;

  // Restrained optical camera nod on snap (pure smooth downward spring, no horizontal wobble)
  const snapDrop = dClap >= 0 ? 5.5 * Math.exp(-dClap * 0.42) * Math.sin(dClap * 0.9) : 0;

  // Diagonal key-light sheen rolling smoothly right after snap
  const slateSheen = prog(f, EV.clap + 2, 34, inOutCubic);

  // Soft, organically feathered right-to-left optical whip mask (NO hard PowerPoint polygon cut!)
  // Wide 42% feather keeps Scene 2 -> Scene 3 light & depth flowing naturally behind the sweeping slate.
  const wipeCenterPct = 138 - whipP * 180; // +138% -> -42%
  const softMask =
    whipP > 0.005
      ? `linear-gradient(104deg, #000 ${wipeCenterPct - 24}%, rgba(0,0,0,0) ${wipeCenterPct + 18}%)`
      : undefined;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Production set layer with wide optical light-feathered wipe revealing PodcastAtmosphere behind it */}
      <AbsoluteFill
        style={{
          WebkitMaskImage: softMask,
          maskImage: softMask,
        }}
      >
        <AbsoluteFill style={{ background: C.black }}>
          <Backdrop warmth={0.28 + 0.12 * prog(f, 120, 90)} glowY={48} grainSeed={4} />
        </AbsoluteFill>

        {/* Behind-the-scenes cinema rig backdrop */}
        <AbsoluteFill
          style={{
            opacity: 0.56 + 0.12 * prog(f, 128, 50),
            transform: `translate(${rigPan}px, ${snapDrop * 0.35}px) scale(${rigScale})`,
            transformOrigin: "54% 48%",
          }}
        >
          <Img
            src={staticFile("assets/images/references/cinema-camera-rig.jpg")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "52% 46%",
              filter: `contrast(1.08) saturate(0.88) brightness(0.84) ${clapInP > 0.1 ? `blur(${(clapInP * 4.2).toFixed(2)}px)` : ""}`,
            }}
          />
          <AbsoluteFill
            style={{
              background: "radial-gradient(ellipse at 52% 48%, rgba(8,7,6,0.16) 14%, rgba(5,5,7,0.82) 92%)",
            }}
          />
        </AbsoluteFill>

        <Bloom x={960} y={520} r={620} opacity={0.14 + (dClap >= 0 ? 0.16 * Math.exp(-dClap * 0.25) : 0)} color={C.amber} />

        {/* Beat 2A: 35mm cinema strip rolling with real eased momentum then tipping back into depth */}
        {stripOpacity > 0.005 && (
          <AbsoluteFill
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: stripOpacity,
              transform: `perspective(1400px) translateY(${stripY}px) scale(${stripScale}) rotateX(${stripTiltX}deg) rotate(-2.5deg)`,
              filter: stripRecede > 0.05 ? `blur(${(stripRecede * 7).toFixed(2)}px)` : undefined,
            }}
          >
            <FilmFrames offset={stripOffset} frameW={620} frameH={360} count={5} />
          </AbsoluteFill>
        )}

        <ParticleSystem frame={f} count={20} seed={21} drift={0.38} opacity={0.34} />
      </AbsoluteFill>

      {/* Directional warm optical flare sweeping behind foreground slate during wipe bridge */}
      {whipP > 0.05 && whipP < 0.95 && (
        <Bloom
          x={1920 * ((wipeCenterPct) / 100)}
          y={540}
          r={480}
          opacity={0.22 * Math.sin(whipP * Math.PI)}
          color={C.amber}
        />
      )}

      {/* Foreground 3D-perspective Clapperboard */}
      {f >= EV.clapIn - 2 && f < 336 && (
        <AbsoluteFill
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: Math.min(1, clapInP * 2.2) * (1 - prog(f, 322, 12, inExpo)),
            transform: `perspective(1400px) translate3d(${enterX + whipX}px, ${enterY + whipY + snapDrop}px, 0px) scale(${whipScale}) rotateY(${enterYRot + whipYRot}deg) rotateX(${enterXRot}deg) rotateZ(${enterZRot + whipZRot}deg)`,
            filter:
              whipP > 0.1
                ? `blur(${(whipP * 7).toFixed(2)}px) drop-shadow(0 36px 56px rgba(0,0,0,0.85))`
                : "drop-shadow(0 36px 56px rgba(0,0,0,0.85))",
          }}
        >
          <Clapperboard width={920} armAngle={arm} sheen={slateSheen} />
        </AbsoluteFill>
      )}

      <Flash frame={f} at={EV.clap} dur={12} strength={0.07} color={C.goldHi} />
    </AbsoluteFill>
  );
};
