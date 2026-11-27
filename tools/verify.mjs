// Post-render QA: node tools/verify.mjs [path-to-mp4]
// Works with full FFmpeg (Linux/CI) and minimal Remotion FFmpeg builds (Windows).
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";

const file = process.argv[2] ?? "output/demaq-podcast-intro.mp4";
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failed++;
};

check("MP4 exists", existsSync(file), existsSync(file) ? `${(statSync(file).size / 1e6).toFixed(2)} MB` : file);
if (!existsSync(file)) process.exit(1);

const probe = JSON.parse(
  execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]).toString(),
);
const v = probe.streams.find((s) => s.codec_type === "video");
const a = probe.streams.find((s) => s.codec_type === "audio");
const [n, d] = v.r_frame_rate.split("/").map(Number);
const fps = n / d;
const dur = parseFloat(probe.format.duration);
const frameCount = parseInt(v.nb_frames ?? "0", 10);

check("Resolution 1920x1080", v.width === 1920 && v.height === 1080, `${v.width}x${v.height}`);
check("Frame rate 60 fps", Math.abs(fps - 60) < 0.05, `${fps}`);
check("Frame count 900", frameCount === 900, `${frameCount} frames`);
check("Video codec H.264", v.codec_name === "h264", v.codec_name);
check("Pixel format yuv420p", v.pix_fmt === "yuv420p", v.pix_fmt);
check("Duration 14.8-15.2 s", dur >= 14.8 && dur <= 15.2, `${dur.toFixed(3)} s`);
check(
  "Audio stream present (AAC stereo 48kHz)",
  !!a && a.codec_name === "aac" && a.channels === 2 && String(a.sample_rate) === "48000",
  a ? `${a.codec_name}, ${a.channels}ch, ${a.sample_rate}Hz` : "none",
);

// Audio level / clipping: try volumedetect first, fall back to EBU R128 loudnorm JSON (always available)
const vol = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-map", "0:a", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
let peakDb = parseFloat(/max_volume:\s*(-?[\d.]+)/.exec(vol.stderr ?? "")?.[1] ?? "NaN");
let audioDetail = "";
if (vol.status === 0 && Number.isFinite(peakDb)) {
  const meanDb = parseFloat(/mean_volume:\s*(-?[\d.]+)/.exec(vol.stderr ?? "")?.[1] ?? "NaN");
  audioDetail = `volumedetect: max ${peakDb} dBFS, mean ${meanDb} dBFS`;
} else {
  const ln = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-vn", "-af", "loudnorm=print_format=json", "-f", "null", "-"], { encoding: "utf8" });
  const jsonMatch = /\{[\s\S]*"input_tp"[\s\S]*\}/.exec(ln.stderr ?? "");
  if (jsonMatch) {
    const stats = JSON.parse(jsonMatch[0]);
    peakDb = parseFloat(stats.input_tp);
    audioDetail = `loudnorm fallback: true peak ${peakDb} dBTP, integrated ${stats.input_i} LUFS`;
  } else {
    audioDetail = "loudness filters unavailable";
  }
}
check("No clipping (peak <= -0.3 dBFS)", Number.isFinite(peakDb) && peakDb <= -0.3, audioDetail);

// Black frames: try blackdetect first, fall back to 80x45 raw luma stream inspection
const bd = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-vf", "blackdetect=d=0.15:pix_th=0.04", "-an", "-f", "null", "-"], { encoding: "utf8" });
let blackRuns = [];
let blackMethod = "blackdetect";
if (bd.status === 0) {
  blackRuns = [...(bd.stderr ?? "").matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map((m) => `${m[1]}-${m[2]}s`);
} else {
  blackMethod = "rawvideo luma fallback";
  const raw = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-an", "-vf", "scale=80:45", "-c:v", "rawvideo", "-pix_fmt", "gray", "-f", "image2pipe", "pipe:1"],
    { maxBuffer: 25e6 },
  );
  if (raw.status !== 0 || !raw.stdout?.length) {
    blackRuns = ["failed to decode video frames"];
  } else {
    const stride = 80 * 45;
    const total = Math.floor(raw.stdout.length / stride);
    const maxBlackFrames = Math.floor(0.15 * fps);
    let runStart = -1;
    for (let i = 0; i < total; i++) {
      let sum = 0;
      let maxL = 0;
      const off = i * stride;
      for (let k = 0; k < stride; k++) {
        const px = raw.stdout[off + k];
        sum += px;
        if (px > maxL) maxL = px;
      }
      const meanL = sum / stride;
      const isBlack = meanL < 8 && maxL < 24;
      if (isBlack && runStart === -1) runStart = i;
      if ((!isBlack || i === total - 1) && runStart !== -1) {
        const end = isBlack ? i : i - 1;
        const len = end - runStart + 1;
        if (len > maxBlackFrames) {
          blackRuns.push(`${(runStart / fps).toFixed(2)}-${((end + 1) / fps).toFixed(2)}s`);
        }
        runStart = -1;
      }
    }
  }
}
check("No black-frame runs > 0.15 s", blackRuns.length === 0, `${blackMethod}${blackRuns.length ? ": " + blackRuns.join(", ") : ""}`);

// Title spelling guard
const logo = readFileSync("src/components/LogoReveal.tsx", "utf8");
const l1 = /TITLE_LINE_1 = "([^"]+)"/.exec(logo)?.[1];
const l2 = /TITLE_LINE_2 = "([^"]+)"/.exec(logo)?.[1];
check("Title text is exactly 'ደማቅ ፖድካስት'", `${l1} ${l2}` === "ደማቅ ፖድካስት", `${l1} ${l2}`);

process.exit(failed ? 1 : 0);
