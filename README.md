# Demaq Podcast Intro — ደማቅ ፖድካስት

12-second cinematic intro (1920x1080, 30fps, H.264 + stereo AAC). Remotion + React + TypeScript.

## Run
    npm ci
    npm run dev       # Remotion Studio preview
    npm run render    # -> output/demaq-podcast-intro.mp4
    npm run verify    # ffprobe/ffmpeg QA (needs ffmpeg on PATH)
    npm run audio     # regenerate all music/SFX (python3 + numpy)

## GitHub Actions
`.github/workflows/render.yml` renders on push to main or manually (Actions tab > Run workflow). Download the MP4 from the run's artifacts.

## Structure
- `src/timing.ts` — single source of truth for phases and sync frames (mirrored in `tools/generate_audio.py` EVENTS).
- `src/scenes/` — OpeningHook (0-2s), EntertainmentMontage (2-5s), BrandReveal (5-9s, persists), FinalIdentity (9-12s accents).
- `src/components/` — CameraLens, Clapperboard, PodcastMicrophone, FilmFrames, CinematicLighting, ParticleSystem, LightSweep, KineticTypography, LogoReveal, SceneTransitions.
- `public/assets/audio/` — `mix/` (final mix used by the video), `music/` (bed), `sfx/` (stems). All synthesized from code.
- `public/assets/fonts/` — Noto Sans Ethiopic 700/900 (SIL OFL 1.1).

All animation is deterministic (seeded PRNG, frame-based). No logo was supplied, so the typographic title is used; no photos of real people are used.
