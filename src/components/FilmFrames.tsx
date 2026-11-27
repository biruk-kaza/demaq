import React from "react";
import { C } from "../styles/theme";

type Props = {
  /** horizontal scroll offset in px */
  offset: number;
  frameW?: number;
  frameH?: number;
  count?: number;
};

const FRAME_ART = [
  // abstract "scenes": light cones, horizon, silhouette-circle, spotlight, curtain
  (w: number, h: number, k: string) => (
    <g key={k}>
      <rect width={w} height={h} fill="#14100a" />
      <polygon points={`${w * 0.5},0 ${w * 0.15},${h} ${w * 0.85},${h}`} fill={C.amber} opacity={0.35} />
      <circle cx={w * 0.5} cy={h * 0.62} r={h * 0.14} fill="#000" />
      <rect x={w * 0.42} y={h * 0.74} width={w * 0.16} height={h * 0.26} rx={10} fill="#000" />
    </g>
  ),
  (w: number, h: number, k: string) => (
    <g key={k}>
      <rect width={w} height={h} fill="#1a0b0c" />
      <rect y={h * 0.66} width={w} height={h * 0.34} fill="#000" />
      <circle cx={w * 0.7} cy={h * 0.5} r={h * 0.22} fill={C.red} opacity={0.75} />
      <rect y={h * 0.64} width={w} height={4} fill={C.gold} opacity={0.8} />
    </g>
  ),
  (w: number, h: number, k: string) => (
    <g key={k}>
      <rect width={w} height={h} fill="#0d0d10" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={i * (w / 7)} width={w / 7 - 6} height={h} fill={i % 2 ? "#16161a" : "#201a10"} />
      ))}
      <ellipse cx={w / 2} cy={h * 0.55} rx={w * 0.22} ry={h * 0.32} fill={C.gold} opacity={0.5} />
    </g>
  ),
];

/** Horizontal 35mm strip with sprocket holes and abstract, code-drawn frames. */
export const FilmFrames: React.FC<Props> = ({ offset, frameW = 460, frameH = 300, count = 9 }) => {
  const pitch = frameW + 30;
  const stripH = frameH + 120;
  const total = pitch * count;
  const x0 = -((offset % total) + total) % total;
  return (
    <svg width={1920} height={stripH} style={{ overflow: "visible" }}>
      <rect width={1920} height={stripH} fill="#060607" />
      <rect width={1920} height={4} y={0} fill={C.goldMid} opacity={0.7} />
      <rect width={1920} height={4} y={stripH - 4} fill={C.goldMid} opacity={0.7} />
      {[0, 1].map((rep) => (
        <g key={rep} transform={`translate(${x0 + rep * total} 0)`}>
          {Array.from({ length: count }, (_, i) => (
            <g key={i} transform={`translate(${i * pitch + 15} 60)`}>
              {FRAME_ART[i % FRAME_ART.length](frameW, frameH, `f${i}`)}
              <rect width={frameW} height={frameH} fill="none" stroke="#2c2c33" strokeWidth={3} />
            </g>
          ))}
          {Array.from({ length: count * 6 }, (_, i) => (
            <g key={`s${i}`}>
              <rect x={i * (pitch / 6) + 8} y={14} width={22} height={30} rx={5} fill="#000" stroke="#3a3a42" strokeWidth={2} />
              <rect x={i * (pitch / 6) + 8} y={stripH - 44} width={22} height={30} rx={5} fill="#000" stroke="#3a3a42" strokeWidth={2} />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
};
