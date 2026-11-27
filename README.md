# Demaq Podcast Intro — ደማቅ ፖድካስት

15-second broadcast cinematic intro (`1920x1080`, `60 fps`, `900 frames`, `H.264 / yuv420p` + `48 kHz stereo AAC`). Built with Remotion, React 18, TypeScript, and procedural numpy audio.

## Commands

    npm ci
    npm run dev       # Remotion Studio live preview
    npm run render    # -> output/demaq-podcast-intro.mp4
    npm run verify    # ffprobe/ffmpeg QA (supports both full ffmpeg and minimal builds)
    npm run audio     # regenerate all 15.0s music/SFX stems & mix (Python 3 + numpy)

## GitHub Actions

`.github/workflows/render.yml` installs FFmpeg + browser dependencies on `ubuntu-24.04` (Node 22), typechecks (`npx tsc --noEmit`), renders the full 15s/60fps composition (`npm run render`), runs full QA verification (`npm run verify`), and uploads `output/demaq-podcast-intro.mp4` as a downloadable artifact (`demaq-podcast-intro`).

## Structure

- `src/timing.ts` — single source of truth for phases and sync frames at 60 FPS (mirrored in `tools/generate_audio.py` `EVENTS`).
- `src/scenes/`:
  - `OpeningHook.tsx` (0.00s–2.80s) — dead-center macro cinema lens activation, optical reflections, REC indicator, and iris push-through.
  - `EntertainmentMontage.tsx` (2.50s–5.77s) — 35mm film strip glide, behind-the-scenes cinema rig, and mechanical clapperboard slate slam wiping into the studio.
  - `PodcastAtmosphere.tsx` (5.35s–8.20s) — warm condenser studio microphone push-in and natural ambient vignette transition.
  - `BrandAnticipation.tsx` (7.90s–11.10s) — dark sculpted charcoal-gold geometry, overhead studio beams, and converging focus ring building toward the title impact.
  - `BrandReveal.tsx` & `FinalIdentity.tsx` (11.00s–15.00s) — Stage A weighted reveal of **ደማቅ ፖድካስት** followed by Stage B rock-steady signature hold with refined optical sheen and final broadcast settle.
- `src/components/` — `CameraLens`, `Clapperboard`, `FilmFrames`, `CinematicLighting`, `ParticleSystem`, `LightSweep`, `KineticTypography`, `LogoReveal`, `SceneTransitions`.
- `public/assets/audio/` — `mix/` (final mix), `music/` (15s theme bed), `sfx/` (stems). All deterministically synthesized from code at -1.0 dBFS peak.
- `public/assets/fonts/` — Noto Sans Ethiopic 700 & 900 (SIL OFL 1.1).

All motion is deterministic (seeded PRNG, frame-accurate at 60 FPS). No external runtime network fetches or celebrity photos are used.
