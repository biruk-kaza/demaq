# Asset Manifest

| File | Purpose | Source | License | Required |
|---|---|---|---|---|
| public/assets/fonts/noto-sans-ethiopic-ethiopic-700-normal.woff2 | Title font (700) | npm @fontsource/noto-sans-ethiopic 5.1.0 (Google Noto Sans Ethiopic) | SIL OFL 1.1 | Yes |
| public/assets/fonts/noto-sans-ethiopic-ethiopic-900-normal.woff2 | Title font (900, main title) | same | SIL OFL 1.1 | Yes |
| public/assets/images/references/studio-mic-desk.jpg | Podcast studio microphone & headphones shot (Phase 2) | User-supplied reference (`i_6b095d489b3481919a364cda9234fb04`) | User-supplied | Yes |
| public/assets/images/references/cinema-camera-rig.jpg | Behind-the-scenes cinema camera rig shot (Phase 2) | User-supplied reference (`i_6b095d75ed4881918908712d148a2f58`) | User-supplied | Yes |
| public/assets/images/references/charcoal-gold-waves.jpg | Dark matte charcoal & subtle gold wave backdrop (Phase 3–4) | User-supplied reference (`i_6b095d8148048191a02efb833acb1517`) | User-supplied | Yes |
| public/assets/audio/mix/demaq-intro-mix.wav | Final stereo mix used by the composition | tools/generate_audio.py | Original | Yes |
| public/assets/audio/music/demaq-intro-theme.wav | Music bed stem | tools/generate_audio.py | Original | Source for mix |
| public/assets/audio/sfx/*.wav (lens-power, rec-beep, hook-impact, whoosh-1, clap, mic-thump, riser, brand-impact, metal-shimmer, final-impact) | SFX stems | tools/generate_audio.py | Original | Source for mix |
| public/assets/video, src/assets | Reserved, empty | n/a | n/a | No |

No external network fetches at render time; no celebrity photos; no placeholder assets.
