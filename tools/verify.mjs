// Post-render QA: node tools/verify.mjs [path-to-mp4]
// Works with full FFmpeg/ffprobe (Linux/CI) and minimal Remotion FFmpeg builds (Windows).
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dir = dirname(fileURLToPath(import.meta.url));
const remotionFfmpeg = resolve(__dir, "../node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe");

const file = process.argv[2] ?? "output/demaq-podcast-intro.mp4";
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) failed++;
};

check("MP4 exists", existsSync(file), existsSync(file) ? `${(statSync(file).size / 1e6).toFixed(2)} MB` : file);
if (!existsSync(file)) process.exit(1);

// ── Resolve bins ────────────────────────────────────────────────────────────
const ffprobeBin = (() => {
  try { execFileSync("ffprobe", ["-version"], { stdio: "ignore" }); return "ffprobe"; } catch {}
  return null; // not available
})();

const ffmpegBin = (() => {
  try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); return "ffmpeg"; } catch {}
  if (existsSync(remotionFfmpeg)) return remotionFfmpeg;
  return null;
})();

if (!ffmpegBin && !ffprobeBin) { console.error("FATAL: no ffmpeg/ffprobe found"); process.exit(1); }

// ── Probe video metadata ────────────────────────────────────────────────────
let width = 0, height = 0, fps = 0, dur = 0, frameCount = 0;
let vCodec = "", pixFmt = "", aCodec = "", aChannels = 0, aSampleRate = 0;

if (ffprobeBin) {
  // Full ffprobe JSON path (Linux CI)
  const probe = JSON.parse(
    execFileSync(ffprobeBin, ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]).toString()
  );
  const v = probe.streams.find((s) => s.codec_type === "video");
  const a = probe.streams.find((s) => s.codec_type === "audio");
  const [n, d] = v.r_frame_rate.split("/").map(Number);
  fps = n / d;
  width = v.width; height = v.height;
  dur = parseFloat(probe.format.duration);
  frameCount = parseInt(v.nb_frames ?? "0", 10);
  vCodec = v.codec_name; pixFmt = v.pix_fmt;
  if (a) { aCodec = a.codec_name; aChannels = a.channels; aSampleRate = parseInt(a.sample_rate); }
} else {
  // Parse ffmpeg -i stderr (bundled minimal build)
  const info = spawnSync(ffmpegBin, ["-i", file], { encoding: "utf8" });
  const stderr = info.stderr + info.stdout;
  const durM = /Duration:\s*([\d:]+\.[\d]+)/.exec(stderr);
  if (durM) {
    const [h, m, s] = durM[1].split(":").map(Number);
    dur = h * 3600 + m * 60 + s;
  }
  // e.g. "Video: h264 (avc1 / ...), yuv420p(tv, ...), 1920x1080, ... 60 fps"
  const vidM = /Video:\s*(\w+)[^\n]*?,\s*(\w+)[^\n]*?,\s*(\d+)x(\d+)[^\n]*?([\d.]+)\s*fps/.exec(stderr);
  if (vidM) {
    vCodec = vidM[1]; pixFmt = vidM[2];
    width = parseInt(vidM[3]); height = parseInt(vidM[4]);
    fps = parseFloat(vidM[5]);
    frameCount = Math.round(dur * fps);
  }
  const audM = /Audio:\s*(\w+)[^,]*,\s*(\d+)\s*Hz,\s*(stereo|mono|[\d.]+ch)/.exec(stderr);
  if (audM) {
    aCodec = audM[1]; aSampleRate = parseInt(audM[2]);
    aChannels = audM[3] === "stereo" ? 2 : audM[3] === "mono" ? 1 : parseInt(audM[3]);
  }
  console.log(`  [probe via ffmpeg -i stderr: ${dur.toFixed(3)}s, ${width}x${height}, ${fps}fps, ${vCodec}, ${pixFmt}]`);
}

// frameCount is exact when ffprobe was available, approximate (derived from dur*fps) otherwise
const frameCountApprox = !ffprobeBin;

// ── Stream checks ───────────────────────────────────────────────────────────
check("Resolution 1920x1080 (or 3840x2160)", (width === 1920 && height === 1080) || (width === 3840 && height === 2160), `${width}x${height}`);
check("Frame rate 60 fps", Math.abs(fps - 60) < 0.05, `${fps}`);
check("Frame count 900", ffprobeBin ? frameCount === 900 : Math.abs(frameCount - 900) <= 6, `${frameCount} frames${frameCountApprox ? " (±6 approx)" : ""}`);
check("Video codec H.264", vCodec === "h264", vCodec);
check("Pixel format yuv420p", pixFmt === "yuv420p", pixFmt);
check("Duration 14.8-15.2 s", dur >= 14.8 && dur <= 15.2, `${dur.toFixed(3)} s`);
check(
  "Audio stream present (AAC stereo 48kHz)",
  !!aCodec && aCodec === "aac" && aChannels === 2 && aSampleRate === 48000,
  aCodec ? `${aCodec}, ${aChannels}ch, ${aSampleRate}Hz` : "none",
);

// ── Audio loudness ──────────────────────────────────────────────────────────
let peakDb = NaN;
let audioDetail = "loudness filters unavailable";
if (ffmpegBin) {
  const vol = spawnSync(ffmpegBin, ["-hide_banner", "-i", file, "-map", "0:a", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
  const vStderr = (vol.stderr ?? "") + (vol.stdout ?? "");
  const pk = /max_volume:\s*(-?[\d.]+)/.exec(vStderr)?.[1];
  if (pk) {
    peakDb = parseFloat(pk);
    const meanDb = parseFloat(/mean_volume:\s*(-?[\d.]+)/.exec(vStderr)?.[1] ?? "NaN");
    audioDetail = `volumedetect: max ${peakDb} dBFS, mean ${meanDb} dBFS`;
  } else {
    // Try loudnorm fallback
    const ln = spawnSync(ffmpegBin, ["-hide_banner", "-i", file, "-vn", "-af", "loudnorm=print_format=json", "-f", "null", "-"], { encoding: "utf8" });
    const lStderr = (ln.stderr ?? "") + (ln.stdout ?? "");
    const jsonMatch = /\{[\s\S]*"input_tp"[\s\S]*\}/.exec(lStderr);
    if (jsonMatch) {
      const stats = JSON.parse(jsonMatch[0]);
      peakDb = parseFloat(stats.input_tp);
      audioDetail = `loudnorm fallback: true peak ${peakDb} dBTP, integrated ${stats.input_i} LUFS`;
    }
  }
}
check("No clipping (peak <= -0.3 dBFS)", Number.isFinite(peakDb) && peakDb <= -0.3, audioDetail);

// ── Black frame detection ───────────────────────────────────────────────────
let blackRuns = [];
let blackMethod = "skipped (no ffmpeg)";
if (ffmpegBin) {
  blackMethod = "blackdetect";
  const bd = spawnSync(ffmpegBin, ["-hide_banner", "-i", file, "-vf", "blackdetect=d=0.15:pix_th=0.04", "-an", "-f", "null", "-"], { encoding: "utf8" });
  const bdStderr = (bd.stderr ?? "") + (bd.stdout ?? "");
  if (bd.status === 0 || bdStderr.includes("black_start")) {
    blackRuns = [...bdStderr.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map((m) => `${m[1]}-${m[2]}s`);
  } else {
    blackMethod = "rawvideo luma fallback";
    const raw = spawnSync(
      ffmpegBin,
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
        let sum = 0, maxL = 0;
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
          if (len > maxBlackFrames) blackRuns.push(`${(runStart / fps).toFixed(2)}-${((end + 1) / fps).toFixed(2)}s`);
          runStart = -1;
        }
      }
    }
  }
}
check("No black-frame runs > 0.15 s", blackRuns.length === 0, `${blackMethod}${blackRuns.length ? ": " + blackRuns.join(", ") : ""}`);

// ── Title spelling guard ────────────────────────────────────────────────────
const eth3d = readFileSync("src/engine/ethiopian3d.ts", "utf8");
const l1 = /TITLE_TEXT = "([^"]+)"/.exec(eth3d)?.[1];
const l2 = /SUBTITLE_TEXT = "([^"]+)"/.exec(eth3d)?.[1];
check("Title text is exactly 'ደማቅ ፖድካስት'", `${l1} ${l2}` === "ደማቅ ፖድካስት", `${l1} ${l2}`);

process.exit(failed ? 1 : 0);
