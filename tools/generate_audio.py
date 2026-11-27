#!/usr/bin/env python3
"""Original, fully procedural 15-second audio for the Demaq Podcast Intro.

Synchronized at 100 BPM (1 beat = 0.60s = exact 36 frames @ 60fps).
Everything is synthesized cleanly with numpy (no external samples). Deterministic RNG seed.

Timeline (seconds, 60fps => frame = s*60). Mirrors src/timing.ts EV:
  0.00  (F000)  Scene 1: Opening Hook — dark obsidian room air + low D1 sub swell
  0.30  (F018)  lensPower — optical servo activation
  1.05  (F063)  recOn — REC indicator tally tone
  1.95  (F117)  optical iris portal pass-through whoosh
  2.00  (F120)  hookPush — warm aperture portal impact into set
  2.40  (F144)  Scene 2: World of Entertainment — 100 BPM groove & 35mm transport ticks
  3.50  (F210)  clapIn — clapperboard swing-in whoosh
  4.20  (F252)  clap — crisp acoustic clapperboard snap on Beat 7.0
  4.90  (F294)  boomWipe — directional boom-arm foreground wipe sweep
  5.70  (F342)  mic — condenser mic warm thump + studio melodic deepening
  7.80  (F468)  Scene 4: Brand Anticipation — drums thin to spacious harmonic suspension + waveform swells
  9.20  (F552)  riserStart — ascending harmonic riser (9.20s -> 10.65s) + tightening snare ticks
 10.65  (F639)  vacuum — crisp 150ms inhalation dip prior to climax
 10.80  (F648)  brandImpact — UNIFIED CLIMAX (ደማቅ ፖድካስት reveal) on Beat 18.0 + metallic shimmer
 12.40  (F744)  finalAccent — Stage B brushed specular sweep + warm resolution chime to 15.0s
"""
import os
import wave
import numpy as np

SR = 48000
FPS = 60
DUR = 15.0
N = int(SR * DUR)
rng = np.random.default_rng(7)

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "audio")
os.makedirs(os.path.join(ROOT, "music"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "sfx"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "mix"), exist_ok=True)


def t(d):
    return np.arange(int(SR * d)) / SR


def sine(f, d, ph=0.0):
    return np.sin(2 * np.pi * f * t(d) + ph)


def fast_lp(x, fc):
    """FFT brickwall-ish lowpass (fast for long arrays)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))


def fast_hp(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (f / fc) ** 4 / (1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))


def fast_bp(x, lo, hi):
    return fast_lp(fast_hp(x, lo), hi)


def fade(x, a=0.004, r=0.01):
    x = x.copy()
    na, nr = int(SR * a), int(SR * r)
    if na and na < len(x):
        x[:na] *= np.linspace(0, 1, na)
    if nr and nr < len(x):
        x[-nr:] *= np.linspace(1, 0, nr)
    return x


def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf) or i < 0:
        return
    m = min(len(x), len(buf) - i)
    buf[i:i + m] += x[:m] * gain


def noise(d):
    return rng.standard_normal(int(SR * d))


# ---------------------------------------------------------------- one-shots
def kick(d=0.38):
    tt = t(d)
    f = 42 + 110 * np.exp(-tt * 27)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-tt * 8.5)
    click = fast_hp(noise(d), 2200) * np.exp(-tt * 115) * 0.22
    return fade(body + click, 0.001, 0.02)


def snare(d=0.22):
    tt = t(d)
    n = fast_bp(noise(d), 1400, 8200) * np.exp(-tt * 22)
    tone = np.sin(2 * np.pi * 186 * tt) * np.exp(-tt * 30) * 0.45
    return fade(n * 0.78 + tone, 0.001, 0.02)


def hat(d=0.06):
    return fade(fast_hp(noise(d), 7200) * np.exp(-t(d) * 72), 0.0005, 0.01) * 0.44


def film_tick(d=0.03):
    """Crisp mechanical 35mm sprocket / shutter tick."""
    tt = t(d)
    n = fast_bp(noise(d), 2200, 6800) * np.exp(-tt * 155)
    return fade(n * 0.34, 0.0004, 0.006)


def impact(d=3.2, boom=36, punch=0.75):
    """Broadcast cinematic hit: clean sub weight + controlled air tail."""
    tt = t(d)
    f = boom + 66 * np.exp(-tt * 7.8)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.32)
    burst = fast_lp(noise(d), 2400) * np.exp(-tt * 11) * punch
    rumble = fast_lp(noise(d), 140) * np.exp(-tt * 1.75) * 0.92
    transient = fast_hp(noise(d), 2600) * np.exp(-tt * 56) * 0.32
    return fade(sub * 1.15 + burst + rumble + transient, 0.0008, 0.35)


def whoosh(d=0.65, f0=240, f1=4800, peak=0.42):
    tt = t(d)
    n = noise(d)
    out = np.zeros_like(n)
    bands = np.geomspace(f0, f1, 14)
    shape = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.7
    for i, fc in enumerate(bands):
        band = fast_bp(n, fc * 0.7, fc * 1.4)
        centre = i / (len(bands) - 1)
        w = np.exp(-((tt / d - centre) ** 2) / 0.022)
        out += band * w
    return fade(out * shape * peak * 2.8, 0.015, 0.06)


def riser(d=1.45):
    tt = t(d)
    x = tt / d
    n = fast_bp(noise(d), 550, 5600)
    f = 146.83 * (2 ** (x * 2.4))  # D3 climbing smoothly 2.4 octaves into peak
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.34
    tone2 = np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.19
    # Cut tail crisply cleanly right before 10.65s breath gap
    return fade((n * 0.38 + tone + tone2) * (x ** 2.0), 0.02, 0.025)


def beep(f=1760, d=0.11):
    tt = t(d)
    return fade(np.sin(2 * np.pi * f * tt) * 0.5 + np.sin(2 * np.pi * f * 2 * tt) * 0.08, 0.002, 0.025)


def clap(d=0.45):
    tt = t(d)
    snap = fast_bp(noise(d), 950, 7400) * np.exp(-tt * 58)
    wood = np.sin(2 * np.pi * 540 * tt) * np.exp(-tt * 62) * 0.58
    thud = np.sin(2 * np.pi * 112 * tt) * np.exp(-tt * 28) * 0.65
    return fade(snap * 1.05 + wood + thud, 0.0005, 0.05)


def mic_thump(d=0.45):
    tt = t(d)
    f = 66 + 44 * np.exp(-tt * 28)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 11)
    pop = fast_lp(noise(d), 450) * np.exp(-tt * 38) * 0.55
    return fade(body + pop, 0.001, 0.04)


def shimmer(d=2.4):
    """Refined golden metallic chordal shimmer (D minor 9th partials)."""
    tt = t(d)
    out = np.zeros_like(tt)
    for f, g, dc in [(1174.66, 1.0, 1.7), (1760.0, 0.72, 2.0), (2349.32, 0.58, 2.4), (2936.65, 0.42, 2.9), (4400.0, 0.25, 3.6)]:
        out += g * np.sin(2 * np.pi * f * tt + rng.uniform(0, 6.28)) * np.exp(-tt * dc)
    sweep = fast_hp(noise(d), 5800) * np.exp(-tt * 2.8) * 0.09
    return fade((out * 0.16 + sweep), 0.004, 0.35)


def chime_resolve(d=2.2):
    """Warm Stage B resolution bell accent synchronized with brushed specular sweep."""
    tt = t(d)
    out = (
        np.sin(2 * np.pi * 587.33 * tt) * np.exp(-tt * 1.8) * 0.45
        + np.sin(2 * np.pi * 880.0 * tt) * np.exp(-tt * 2.1) * 0.38
        + np.sin(2 * np.pi * 1318.51 * tt) * np.exp(-tt * 2.5) * 0.22
    )
    sub = np.sin(2 * np.pi * 73.42 * tt) * np.exp(-tt * 2.4) * 0.35
    return fade(out * 0.45 + sub, 0.003, 0.4)


def lens_power(d=1.0):
    """Camera lens activation: smooth servo glide + gentle optical ratchet."""
    tt = t(d)
    f = 160 + 780 * (tt / d) ** 1.4
    servo = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.24 * np.sin(np.pi * np.clip(tt / d, 0, 1))
    ratchet = (np.sign(np.sin(2 * np.pi * 20 * tt)) > 0) * fast_bp(noise(d), 1600, 4800) * 0.10 * (tt > 0.45)
    return fade(servo + ratchet, 0.02, 0.12)


# ---------------------------------------------------------------- stereo helpers
def stereo_widen(x, delay_ms=14):
    d = int(SR * delay_ms / 1000)
    r = np.concatenate([np.zeros(d), x[:-d]]) if d else x
    return np.stack([x, r], axis=1)


def write_wav(path, stereo, peak=0.89):
    s = stereo.copy()
    m = np.max(np.abs(s)) or 1.0
    s = s / m * peak
    pcm = (np.clip(s, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def soft_limit(x, drive=1.0):
    return np.tanh(x * drive) / np.tanh(drive)


# ---------------------------------------------------------------- SFX files
def build_sfx():
    sfx = {
        "lens-power": stereo_widen(lens_power(1.0)),
        "rec-beep": stereo_widen(beep(), 8),
        "whoosh-1": stereo_widen(whoosh(0.65, 220, 4800, 0.38)),
        "hook-impact": stereo_widen(impact(2.0, 40, punch=0.45)),
        "clap": stereo_widen(clap(), 6),
        "mic-thump": stereo_widen(mic_thump(), 7),
        "riser": stereo_widen(riser(1.45), 18),
        "brand-impact": stereo_widen(impact(3.8, 36, punch=0.72)),
        "metal-shimmer": stereo_widen(shimmer(2.4), 22),
        "final-impact": stereo_widen(chime_resolve(2.2), 18),
    }
    for name, x in sfx.items():
        write_wav(os.path.join(ROOT, "sfx", name + ".wav"), x, 0.85)
    return sfx


# ---------------------------------------------------------------- music bed
def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def pad(notes, d, bright=1.0):
    tt = t(d)
    out = np.zeros_like(tt)
    for m in notes:
        f = midi(m)
        for det in (-0.06, 0.0, 0.06):
            ff = f * 2 ** (det / 12)
            saw = 2 * ((tt * ff) % 1.0) - 1
            out += saw * 0.09
    return fast_lp(out, 1300 * bright)


def pluck(m, d=0.5):
    tt = t(d)
    f = midi(m)
    saw = 2 * ((tt * f) % 1.0) - 1
    sq = np.sign(np.sin(2 * np.pi * f * tt))
    x = (saw * 0.55 + sq * 0.25) * np.exp(-tt * 7.5)
    return fade(fast_lp(x, 4600), 0.002, 0.03) * 0.48


def build_music():
    L = np.zeros(N)
    R = np.zeros(N)
    bpm = 100
    beat = 60.0 / bpm  # 0.60s exact (36 frames @ 60fps)

    def add(x, at, g=1.0, pan=0.0):
        ang = (pan + 1) * np.pi / 4
        place(L, x, at, g * np.cos(ang) * 1.414)
        place(R, x, at, g * np.sin(ang) * 1.414)

    # D minor / Ethiopian tizita-minor colour (D F G A C)
    # 0.00s - 2.40s (Scene 1: Hook) — dark obsidian tension + rising sub D1
    sub = sine(36.71, 2.35) * (np.linspace(0, 1, int(SR * 2.35)) ** 1.8) * 0.46
    add(sub, 0.0, 0.78)
    add(fast_lp(noise(2.2), 420) * (np.linspace(0, 1, int(SR * 2.2)) ** 2.4) * 0.24, 0.0, 0.9)
    p0 = pad([50, 57, 62], 7.8, 0.68) * np.linspace(0.06, 0.96, int(SR * 7.8)) ** 1.25
    add(p0, 0.0, 0.44)

    # 2.40s - 5.40s (Scene 2: World of Production) — Beats 4, 5, 6, 7 (CLAP!), 8
    for b in range(4, 9):
        at = b * beat
        add(kick(), at, 0.90)
        if b in (5, 7):
            add(snare(), at, 0.46)
        add(hat(), at + beat / 2, 0.42, pan=0.28)
    # Crisp 35mm transport sprocket ticks cleanly spanning FilmFrames window (2.40s..3.60s)
    for k in range(16, 25):  # 16th-note = 0.15s = 9 frames
        add(film_tick(), k * beat / 4, 0.24, pan=-0.28 if k % 2 else 0.28)

    # Warm sub bass on 8th notes 2.40s..7.65s following Dm - Bb - C - Dm
    for i in range(8, 26):  # 2.40s..7.50s
        at = i * (beat / 2)
        root = [38, 38, 34, 36][((i - 8) // 4) % 4]
        x = np.sin(2 * np.pi * midi(root) * t(0.26)) * np.exp(-t(0.26) * 6.0)
        add(fade(x, 0.002, 0.03), at, 0.52)

    # 5.40s - 7.80s (Scene 3: Podcast Atmosphere) — Beats 9..12 warmer groove + melodic motif
    for b in range(9, 13):
        at = b * beat
        add(kick(), at, 0.84)
        if b % 2 == 1:
            add(snare(), at, 0.48)
        add(hat(), at + beat / 2, 0.38, pan=0.3)
        add(hat(0.04), at + beat / 4, 0.15, pan=-0.3)

    scale = [62, 65, 67, 69, 72, 74, 77, 79]
    patt_s3 = [0, 2, 3, 2, 4, 3, 2, 0]
    for idx, step in enumerate(range(18, 26)):  # 5.40s..7.50s
        at = step * (beat / 2)
        m = scale[patt_s3[idx % len(patt_s3)]]
        add(pluck(m, 0.38), at, 0.28, pan=-0.3 if idx % 2 else 0.3)

    # 7.80s - 10.65s (Scene 4: Brand Anticipation) — spacious chordal surge matching animated soundwaves
    anticipation_chords = [
        (7.80, [50, 57, 62, 65], 1.45),   # Dm wave awakening
        (9.20, [46, 53, 58, 62], 1.45),   # Bb riser intensification
    ]
    for at, ch, dur_c in anticipation_chords:
        swell = pad(ch, dur_c, 1.2) * np.linspace(0.32, 1.0, int(SR * dur_c)) ** 1.15
        add(swell, at, 0.64)
    for b in [13, 14, 15, 16]:  # 7.80, 8.40, 9.00, 9.60 sparse heartbeat anchor kicks
        add(kick(), b * beat, 0.68)
    # Crisp accelerating tension snare ticks 9.45s..10.575s stopping clean before the 150ms inhalation vacuum
    for i in range(4):
        add(snare(), 9.45 + i * 0.22, 0.30 + i * 0.08)
    for i in range(4):
        add(snare(), 10.22 + i * 0.10, 0.44 + i * 0.08)

    # Crisp 150ms tension vacuum duck (10.65s..10.79s) right before the 10.80s brand eruption
    v0, v1 = int(10.65 * SR), int(10.795 * SR)
    duck = np.ones(v1 - v0)
    duck[:int(0.03 * SR)] = np.linspace(1.0, 0.14, int(0.03 * SR))
    duck[int(0.03 * SR):] = 0.14
    L[v0:v1] *= duck
    R[v0:v1] *= duck

    # 10.80s - 15.00s (Scene 5: Signature Brand Reveal — Beat 18 Impact -> Beat 21 Stage B Resolve)
    for b in [18, 19, 20]:  # 10.80, 11.40, 12.00 confident broadcast beats
        at = b * beat
        add(kick(0.44), at, 0.96)
        if b == 19:
            add(snare(), at, 0.56)
        add(hat(), at + beat / 2, 0.36, pan=0.3)

    # Monumental Stage A signature chord (10.80s -> 12.60s)
    sig_1 = pad([38, 50, 57, 62, 65, 69], 1.85, 1.85) * np.hanning(int(SR * 1.85)) ** 0.24
    add(sig_1, 10.80, 0.76)

    # Heroic D-minor pentatonic fanfare motif over Stage A (10.80..12.40)
    hero_notes = [
        (10.80, 62, 0.45),
        (11.10, 65, 0.35),
        (11.40, 69, 0.45),
        (11.70, 74, 0.55),
        (12.05, 72, 0.45),
        (12.40, 74, 1.8),
    ]
    for at, note, nd in hero_notes:
        add(pluck(note, nd), at, 0.38, pan=0.14)

    # Stage B (12.40s - 15.00s): warm grounded sustain settling cleanly into final hold
    final = pad([38, 50, 57, 62, 69], 2.6, 1.48) * np.exp(-t(2.6) * 0.72)
    add(final, 12.40, 0.80)
    add(sine(36.71, 2.6) * np.exp(-t(2.6) * 0.95) * 0.55, 12.40, 0.85)
    add(shimmer(2.2), 10.82, 0.28)

    # Stereo M/S polish
    mid = (L + R) / 2
    side = (L - R) / 2 * 1.18
    L, R = mid + side, mid - side
    out = np.stack([L, R], axis=1)
    out = soft_limit(out, 1.2)
    fo = int(SR * 0.85)
    out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.6
    out[: int(SR * 0.015)] *= np.linspace(0, 1, int(SR * 0.015))[:, None]
    write_wav(os.path.join(ROOT, "music", "demaq-intro-theme.wav"), out, 0.72)
    return out


# (sfx name, frame @60fps, gain). Mirrors src/timing.ts EV.
EVENTS = [
    ("lens-power", 18, 0.52),     # 0.30s
    ("rec-beep", 63, 0.42),       # 1.05s
    ("whoosh-1", 114, 0.46),      # 1.90s optical portal pass
    ("hook-impact", 120, 0.54),   # 2.00s push through iris onto set
    ("whoosh-1", 208, 0.44),      # 3.47s clapper swing in
    ("clap", 252, 0.88),          # 4.20s crisp slate snap
    ("whoosh-1", 294, 0.42),      # 4.90s boom-arm foreground wipe
    ("mic-thump", 342, 0.78),     # 5.70s studio mic hero arrival
    ("riser", 552, 0.68),         # 9.20s -> 10.65s riser into vacuum
    ("brand-impact", 648, 0.94),  # 10.80s unified title climax
    ("metal-shimmer", 650, 0.66), # 10.83s metallic sheen
    ("final-impact", 744, 0.60),  # 12.40s Stage B brushed sweep resolve
]


def build_mix(music, sfx):
    mix = music.copy() * 0.8
    for name, frame, g in EVENTS:
        x = sfx[name]
        i = int(frame / FPS * SR)
        m = min(len(x), len(mix) - i)
        if m > 0:
            mix[i:i + m] += x[:m] * g * 0.55
    mix = soft_limit(mix, 1.08)
    mix = mix - mix.mean(axis=0)
    mix = mix / max(np.max(np.abs(mix)), 1e-9) * 0.891
    fo = int(SR * 0.45)
    mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
    write_wav(os.path.join(ROOT, "mix", "demaq-intro-mix.wav"), mix, 0.891)
    return mix


if __name__ == "__main__":
    _sfx = build_sfx()
    _music = build_music()
    _mix = build_mix(_music, _sfx)
    print("duration s:", len(_mix) / SR)
    print("peak dBFS:", 20 * np.log10(np.max(np.abs(_mix))))
    print("audio generated in", os.path.abspath(ROOT))
