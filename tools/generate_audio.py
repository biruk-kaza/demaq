#!/usr/bin/env python3
"""Original, fully procedural 15-second audio for the Demaq Podcast Intro.

Everything is synthesized from scratch with numpy (no samples, no downloads),
so there are no third-party licensing concerns. Deterministic: fixed RNG seed.

Timeline (seconds, 60fps => frame = s*60). Keep in sync with src/timing.ts:
  0.00  (F000)  Scene 1: Opening Hook — dark studio room tension + low sub swell
  0.35  (F021)  lens power servo activation
  1.10  (F066)  REC indicator tone
  2.25  (F135)  optical iris push-through whoosh
  2.50  (F150)  Scene 2: World of Entertainment — 120 BPM broadcast pulse starts
  3.40  (F204)  clapperboard whip-in whoosh
  3.95  (F237)  acoustic clapperboard slate snap
  5.20  (F312)  transitional studio air sweep
  5.85  (F351)  Scene 3: Podcast Atmosphere — condenser mic warm thump + groove deepens
  8.00  (F480)  Scene 4: Brand Anticipation — drums drop to spacious tension swell
  9.20  (F552)  harmonic riser & rhythmic tension build
 11.00  (F660)  Scene 5 Stage A: BRAND IMPACT (ደማቅ ፖድካስት reveal) + metallic shimmer
 12.60  (F756)  Stage B: restrained resolution chime + signature hold fade to 15.0s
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
def kick(d=0.35):
    tt = t(d)
    f = 44 + 105 * np.exp(-tt * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-tt * 9)
    click = fast_hp(noise(d), 2400) * np.exp(-tt * 120) * 0.22
    return fade(body + click, 0.001, 0.02)


def snare(d=0.22):
    tt = t(d)
    n = fast_bp(noise(d), 1400, 8500) * np.exp(-tt * 22)
    tone = np.sin(2 * np.pi * 188 * tt) * np.exp(-tt * 30) * 0.45
    return fade(n * 0.78 + tone, 0.001, 0.02)


def hat(d=0.06):
    return fade(fast_hp(noise(d), 7200) * np.exp(-t(d) * 72), 0.0005, 0.01) * 0.46


def film_tick(d=0.03):
    """Crisp mechanical 35mm sprocket / shutter tick."""
    tt = t(d)
    n = fast_bp(noise(d), 2200, 6800) * np.exp(-tt * 150)
    return fade(n * 0.35, 0.0004, 0.006)


def impact(d=3.2, boom=36, punch=0.75):
    """Broadcast cinematic hit: clean sub weight + controlled air tail (no noisy harshness)."""
    tt = t(d)
    f = boom + 64 * np.exp(-tt * 7.5)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.35)
    burst = fast_lp(noise(d), 2400) * np.exp(-tt * 11) * punch
    rumble = fast_lp(noise(d), 140) * np.exp(-tt * 1.7) * 0.95
    transient = fast_hp(noise(d), 2600) * np.exp(-tt * 55) * 0.32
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


def riser(d=1.8):
    tt = t(d)
    x = tt / d
    n = fast_bp(noise(d), 600, 5600)
    f = 146.83 * (2 ** (x * 2.5))  # D3 sweep smoothly up
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.32
    tone2 = np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.18
    return fade((n * 0.40 + tone + tone2) * (x ** 2.1), 0.02, 0.006)


def beep(f=1760, d=0.11):
    tt = t(d)
    return fade(np.sin(2 * np.pi * f * tt) * 0.5 + np.sin(2 * np.pi * f * 2 * tt) * 0.08, 0.002, 0.025)


def clap(d=0.45):
    tt = t(d)
    snap = fast_bp(noise(d), 900, 7200) * np.exp(-tt * 58)
    wood = np.sin(2 * np.pi * 540 * tt) * np.exp(-tt * 62) * 0.58
    thud = np.sin(2 * np.pi * 112 * tt) * np.exp(-tt * 28) * 0.65
    return fade(snap * 1.05 + wood + thud, 0.0005, 0.05)


def mic_thump(d=0.45):
    tt = t(d)
    f = 68 + 42 * np.exp(-tt * 28)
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


def chime_resolve(d=2.0):
    """Subtle clean Stage B resolution accent (no harsh crash)."""
    tt = t(d)
    out = (
        np.sin(2 * np.pi * 587.33 * tt) * np.exp(-tt * 1.9) * 0.45
        + np.sin(2 * np.pi * 880.0 * tt) * np.exp(-tt * 2.2) * 0.38
        + np.sin(2 * np.pi * 1318.51 * tt) * np.exp(-tt * 2.6) * 0.22
    )
    sub = np.sin(2 * np.pi * 73.42 * tt) * np.exp(-tt * 2.5) * 0.35
    return fade(out * 0.45 + sub, 0.003, 0.4)


def lens_power(d=1.0):
    """Camera lens activation: smooth servo glide + gentle optical click."""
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
        "riser": stereo_widen(riser(1.8), 18),
        "brand-impact": stereo_widen(impact(3.6, 36, punch=0.68)),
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
    bpm = 120
    beat = 60 / bpm  # 0.5s

    def add(x, at, g=1.0, pan=0.0):
        ang = (pan + 1) * np.pi / 4
        place(L, x, at, g * np.cos(ang) * 1.414)
        place(R, x, at, g * np.sin(ang) * 1.414)

    # D minor / Ethiopian tizita-minor colour (D F G A C)
    # 0.00s - 2.50s (Scene 1: Hook) — low controlled sub swell & cinema darkness
    sub = sine(36.71, 2.55) * (np.linspace(0, 1, int(SR * 2.55)) ** 1.8) * 0.45
    add(sub, 0.0, 0.78)
    add(fast_lp(noise(2.4), 420) * (np.linspace(0, 1, int(SR * 2.4)) ** 2.6) * 0.22, 0.0, 0.9)
    p0 = pad([50, 57, 62], 8.2, 0.65) * np.linspace(0.05, 0.95, int(SR * 8.2)) ** 1.3
    add(p0, 0.0, 0.42)

    # 2.50s - 5.50s (Scene 2: World of Entertainment) — rhythmic pulse + 35mm transport ticks
    for b in range(5, 11):  # beats at 2.5, 3.0, 3.5, 4.0, 4.5, 5.0
        at = b * beat
        add(kick(), at, 0.88)
        if b % 2 == 0:
            add(snare(), at, 0.42)
        add(hat(), at + beat / 2, 0.42, pan=0.28)
    for k in range(20, 44):  # 16th sprocket ticks 2.5..5.5
        at = k * beat / 4
        add(film_tick(), at, 0.22, pan=-0.25 if k % 2 else 0.25)

    # Bass on 8ths 2.5..8.0 following Dm - Bb - C - Dm
    for i in range(10, 32):  # 2.50s..7.75s in 0.25s steps
        at = i * (beat / 2)
        root = [38, 38, 34, 36][((i - 10) // 4) % 4]
        x = np.sin(2 * np.pi * midi(root) * t(0.22)) * np.exp(-t(0.22) * 6.5)
        add(fade(x, 0.002, 0.03), at, 0.50)

    # 5.50s - 8.00s (Scene 3: Podcast Atmosphere) — warmer groove + subtle melodic motif
    for b in range(11, 16):  # beats 5.5, 6.0, 6.5, 7.0, 7.5
        at = b * beat
        add(kick(), at, 0.82)
        if b % 2 == 1:
            add(snare(), at, 0.48)
        add(hat(), at + beat / 2, 0.38, pan=0.3)
        add(hat(0.04), at + beat / 4, 0.14, pan=-0.3)

    scale = [62, 65, 67, 69, 72, 74, 77, 79]
    patt_s3 = [0, 2, 3, 2, 4, 3, 2, 0]
    for idx, step in enumerate(range(22, 32)):  # 5.50s..7.75s
        at = step * (beat / 2)
        m = scale[patt_s3[idx % len(patt_s3)]]
        add(pluck(m, 0.36), at, 0.26, pan=-0.3 if idx % 2 else 0.3)

    # 8.00s - 11.00s (Scene 4: Brand Anticipation) — drums thin to spacious tension & build toward 11.0s
    anticipation_chords = [
        (8.0, [50, 57, 62, 65], 1.5),   # Dm
        (9.5, [46, 53, 58, 62], 1.55),  # Bb
    ]
    for at, ch, dur_c in anticipation_chords:
        swell = pad(ch, dur_c, 1.15) * np.linspace(0.35, 1.0, int(SR * dur_c)) ** 1.2
        add(swell, at, 0.62)
    # Minimal anticipation pulse (8.0..10.5)
    for b in [16, 18, 20, 21]:
        add(kick(), b * beat, 0.65)
    # Eighth-note accelerating tension ticks 9.75..10.875
    for i in range(4):
        add(snare(), 9.75 + i * 0.25, 0.28 + i * 0.08)
    for i in range(6):
        add(snare(), 10.25 + i * 0.125, 0.42 + i * 0.07)

    # 11.00s - 15.00s (Scene 5: Signature Brand Reveal — Stage A Impact + Stage B Resolve)
    # Confident broadcast downbeat groove (11.00s - 12.60s = beats 22, 23, 24)
    for b in [22, 23, 24]:
        at = b * beat
        add(kick(0.42), at, 0.96)
        if b == 23:
            add(snare(), at, 0.55)
        add(hat(), at + beat / 2, 0.36, pan=0.3)

    # Resonant signature chord progression (11.0 -> 15.0)
    sig_1 = pad([38, 50, 57, 62, 65, 69], 1.7, 1.8) * np.hanning(int(SR * 1.7)) ** 0.25
    add(sig_1, 11.0, 0.72)

    # Heroic D-minor pentatonic fanfare motif over Stage A (11.00..12.60)
    hero_notes = [(11.00, 62, 0.45), (11.25, 65, 0.35), (11.50, 69, 0.45), (11.75, 74, 0.55), (12.125, 72, 0.45), (12.60, 74, 1.6)]
    for at, note, nd in hero_notes:
        add(pluck(note, nd), at, 0.36, pan=0.15)

    # Stage B (12.60s - 15.00s): warm grounded sustain that settles naturally
    final = pad([38, 50, 57, 62, 69], 2.4, 1.45) * np.exp(-t(2.4) * 0.75)
    add(final, 12.60, 0.78)
    add(sine(36.71, 2.4) * np.exp(-t(2.4) * 1.0) * 0.55, 12.60, 0.85)
    add(shimmer(2.2), 11.02, 0.28)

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
    ("lens-power", 21, 0.52),     # 0.35s
    ("rec-beep", 66, 0.42),       # 1.10s
    ("whoosh-1", 132, 0.45),      # 2.20s iris rush
    ("hook-impact", 138, 0.55),   # 2.30s controlled optical push
    ("whoosh-1", 200, 0.42),      # 3.33s clapper whip in
    ("clap", 237, 0.85),          # 3.95s slate snap
    ("whoosh-1", 312, 0.36),      # 5.20s -> podcast desk
    ("mic-thump", 351, 0.75),     # 5.85s studio mic presence
    ("riser", 552, 0.65),         # 9.20s -> 11.00s anticipation riser
    ("brand-impact", 660, 0.92),  # 11.00s Stage A title reveal
    ("metal-shimmer", 663, 0.65), # 11.05s metallic sheen
    ("final-impact", 756, 0.58),  # 12.60s Stage B restrained hold resolve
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
