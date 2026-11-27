// Post-render QA: node tools/verify.mjs [path-to-mp4]
// Needs ffmpeg + ffprobe on PATH. Exits non-zero on any failed check.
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
const dur = parseFloat(probe.format.duration);

check("Resolution 1920x1080", v.width === 1920 && v.height === 1080, `${v.width}x${v.height}`);
check("Frame rate 30 fps", Math.abs(n / d - 30) < 0.01, `${n / d}`);
check("Video codec H.264", v.codec_name === "h264", v.codec_name);
check("Duration 10-12.1 s", dur >= 10 && dur <= 12.1, `${dur.toFixed(3)} s`);
check("Audio stream present (AAC stereo)", !!a && a.codec_name === "aac" && a.channels === 2, a ? `${a.codec_name}, ${a.channels}ch, ${a.sample_rate}Hz` : "none");

// Audio level / clipping
const vol = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-map", "0:a", "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" }).stderr;
const maxV = parseFloat(/max_volume:\s*(-?[\d.]+)/.exec(vol)?.[1] ?? "NaN");
const meanV = parseFloat(/mean_volume:\s*(-?[\d.]+)/.exec(vol)?.[1] ?? "NaN");
check("No clipping (max <= -0.3 dBFS)", maxV <= -0.3, `max ${maxV} dB, mean ${meanV} dB`);

// Black frames: report any run of black longer than 0.15 s
const bd = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-vf", "blackdetect=d=0.15:pix_th=0.04", "-an", "-f", "null", "-"], { encoding: "utf8" }).stderr;
const blacks = [...bd.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)];
check("No black-frame runs > 0.15 s", blacks.length === 0, blacks.map((m) => `${m[1]}-${m[2]}s`).join(", "));

// Title spelling guard
const logo = readFileSync("src/components/LogoReveal.tsx", "utf8");
const l1 = /TITLE_LINE_1 = "([^"]+)"/.exec(logo)?.[1];
const l2 = /TITLE_LINE_2 = "([^"]+)"/.exec(logo)?.[1];
check("Title text is exactly 'ደማቅ ፖድካስት'", `${l1} ${l2}` === "ደማቅ ፖድካስት", `${l1} ${l2}`);

process.exit(failed ? 1 : 0);
