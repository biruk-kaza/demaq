import { Config } from "@remotion/cli/config";

// PNG intermediates guarantee true yuv420p output (no yuvj420p) and band-free charcoal gradients
Config.setVideoImageFormat("png");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setOverwriteOutput(true);
