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

const FRAME_SOURCES = [
  { src: "assets/images/references/cinema-camera-rig.jpg", pos: "52% 42%" },
  { src: "assets/images/references/studio-mic-desk.jpg", pos: "50% 45%" },
  { src: "assets/images/references/charcoal-gold-waves.jpg", pos: "50% 50%" },
];

/** Horizontal 35mm strip with sprocket holes and curated cinema/studio production frames. */
export const FilmFrames: React.FC<Props> = ({ offset, frameW = 520, frameH = 300, count = 6 }) => {
  const pitch = frameW + 28;
  const stripH = frameH + 120;
  const total = pitch * count;
  const x0 = -((offset % total) + total) % total;

  return (
    <div style={{ position: "relative", width: 1920, height: stripH, overflow: "hidden", background: "#060607" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: C.goldMid, opacity: 0.65 }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, background: C.goldMid, opacity: 0.65 }} />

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
                  left: i * pitch + 14,
                  top: 60,
                  width: frameW,
                  height: frameH,
                  overflow: "hidden",
                  border: "2px solid #2b2d34",
                  background: "#0a0a0d",
                }}
              >
                <Img
                  src={staticFile(meta.src)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: meta.pos,
                    filter: "contrast(1.06) saturate(0.92) brightness(0.88)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(0,0,0,0.45) 100%)",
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
                  left: i * (pitch / 6) + 8,
                  top: 14,
                  width: 22,
                  height: 30,
                  borderRadius: 5,
                  background: "#000",
                  border: "1.5px solid #353740",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: i * (pitch / 6) + 8,
                  top: stripH - 44,
                  width: 22,
                  height: 30,
                  borderRadius: 5,
                  background: "#000",
                  border: "1.5px solid #353740",
                }}
              />
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
  );
};
