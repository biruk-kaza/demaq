import { Config } from "@remotion/cli/config";

// Lossless PNG intermediates preserve 4K subtle warm obsidian / cool indigo dithered gradients
Config.setVideoImageFormat("png");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setOverwriteOutput(true);
// Keep concurrency=1 for safe deterministic 4K WebGL2 GPU VRAM utilization (half-float + MSAA targets)
Config.setConcurrency(1);
