# Asset Manifest

| File | Purpose | Source | License | Required |
|---|---|---|---|---|
| `public/assets/fonts/noto-sans-ethiopic-ethiopic-700-normal.woff2` | Title font (700) | npm `@fontsource/noto-sans-ethiopic` 5.1.0 (Google Noto Sans Ethiopic) | SIL OFL 1.1 | Yes |
| `public/assets/fonts/noto-sans-ethiopic-ethiopic-900-normal.woff2` | Title font (900, signature lockup) | same | SIL OFL 1.1 | Yes |
| `public/assets/images/references/studio-mic-desk.jpg` | Podcast studio microphone & headphones shot (Scene 2 strip & Scene 3 hero) | User-supplied reference | User-supplied | Yes |
| `public/assets/images/references/cinema-camera-rig.jpg` | Behind-the-scenes cinema camera rig shot (Scene 2) | User-supplied reference | User-supplied | Yes |
| `public/assets/images/references/charcoal-gold-waves.jpg` | Dark matte charcoal & subtle gold wave backdrop (Scene 4 & Scene 5) | User-supplied reference | User-supplied | Yes |
| `public/assets/audio/mix/demaq-intro-mix.wav` | Final 15.0s 48kHz stereo mix used by `AudioTrack.tsx` | `tools/generate_audio.py` | Original | Yes |
| `public/assets/audio/music/demaq-intro-theme.wav` | 15.0s music bed stem | `tools/generate_audio.py` | Original | Source for mix |
| `public/assets/audio/sfx/*.wav` (`lens-focus`, `rec-tally`, `portal-pass`, `slate-lift`, `clap`, `wipe-pan`, `mic-settle`, `anticipation-swell`, `brand-impact`, `gold-bloom`, `sheen-resolve`) | Custom movement-specific SFX stems | `tools/generate_audio.py` | Original | Source for mix |
| `public/assets/video`, `src/assets` | Reserved, empty | n/a | n/a | No |

No external network fetches at render time; no celebrity photos; no placeholder assets.
