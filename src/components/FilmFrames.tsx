import React from "react";
import { Img, staticFile } from "remotion";
import { C } from "../styles/theme";

type Props = {
  /** horizontal scroll offset in px */
  offset: number;
  frameW?: number;
  frameH?: number;
  count?: number;
};

// Focused crops strictly within filmmaking & studio optical atmosphere (no spoilers of wide podcast reveal or brand waves)
const FRAME_SOURCES: Array<{ src: string; pos: string; zoom: number; tint?: string }> = [
  { src: "assets/images/references/cinema-camera-rig.jpg", pos: "58% 18%", zoom: 1.65 }, // Director's monitor & lens HUD
  { src: "assets/images/references/cinema-camera-rig.jpg", pos: "55% 58%", zoom: 1.55 }, // Cinema prime barrel & matte rail
  { src: "assets/images/references/studio-mic-desk.jpg", pos: "33% 26%", zoom: 1.85 },   // Warm tungsten Edison studio bokeh
  { src: "assets/images/references/cinema-camera-rig.jpg", pos: "84% 38%", zoom: 1.65 }, // Studio tungsten backlight reflection
  { src: "assets/images/references/cinema-camera-rig.jpg", pos: "52% 48%", zoom: 1.15 }, // Full cinema camera rig shoulder profile
];

/** Large-format 35mm cinema strip with sprocket perforations, frame-gate borders, and warm tungsten halation. */
export const FilmFrames: React.FC<Props> = ({ offset, frameW = 640, frameH = 380, count = 5 }) => {
  const pitch = frameW + 36;
  const stripH = frameH + 124;
  const total = pitch * count;
  const x0 = -((offset % total) + total) % total;

  return (
    <div
      style={{
        position: "relative",
        width: 2240,
        height: stripH,
        overflow: "hidden",
        background: "linear-gradient(180deg, #0b0b0e 0%, #050507 18%, #050507 82%, #0b0b0e 100%)",
        boxShadow: "0 30px 90px rgba(0,0,0,0.88)",
      }}
    >
      {/* Brushed champagne-gold 35mm rail borders */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3.5, background: `linear-gradient(90deg, ${C.goldDeep}, ${C.goldHi}, ${C.goldMid})`, opacity: 0.8 }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3.5, background: `linear-gradient(90deg, ${C.goldMid}, ${C.goldHi}, ${C.goldDeep})`, opacity: 0.8 }} />

      {[0, 1].map((rep) => (
        <div
          key={rep}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: total,
            height: stripH,
            transform: `translateX(${x0 + rep * total}px)`,
          }}
        >
          {Array.from({ length: count }, (_, i) => {
            const meta = FRAME_SOURCES[i % FRAME_SOURCES.length];
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: i * pitch + 18,
                  top: 62,
                  width: frameW,
                  height: frameH,
                  overflow: "hidden",
                  borderRadius: 4,
                  border: "2px solid #353741",
                  boxShadow: "inset 0 0 28px rgba(0,0,0,0.65)",
                  background: "#09090c",
                }}
              >
                <Img
                  src={staticFile(meta.src)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: meta.pos,
                    transform: `scale(${meta.zoom})`,
                    transformOrigin: meta.pos,
                    filter: "contrast(1.09) saturate(0.95) brightness(0.92)",
                  }}
                />
                {/* Optical film-gate vignette & subtle amber edge halation */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "radial-gradient(ellipse at center, rgba(0,0,0,0) 44%, rgba(5,5,7,0.52) 100%), linear-gradient(90deg, rgba(255,154,46,0.08) 0%, rgba(0,0,0,0) 14%, rgba(0,0,0,0) 86%, rgba(255,154,46,0.08) 100%)",
                  }}
                />
              </div>
            );
          })}

          {Array.from({ length: count * 6 }, (_, i) => (
            <React.Fragment key={i}>
              <div
                style={{
                  position: "absolute",
                  left: i * (pitch / 6) + 12,
                  top: 14,
                  width: 24,
                  height: 32,
                  borderRadius: 5,
                  background: "#020203",
                  border: "1.5px solid #444752",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: i * (pitch / 6) + 12,
                  top: stripH - 46,
                  width: 24,
                  height: 32,
                  borderRadius: 5,
                  background: "#020203",
                  border: "1.5px solid #444752",
                }}
              />
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
  );
};
