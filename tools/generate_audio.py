#!/usr/bin/env python3
"""Custom, movement-driven broadcast sound design & score for Demaq Podcast Intro (15.0s @ 48 kHz stereo).

Every sound effect is sculpted specifically around visual weight, direction, velocity, and spatial depth:
  - NO generic repeated whoosh-1 bursts
  - NO comb-filtering Haas stereo delays (low end <160 Hz strictly centered mono; room ambience decorrelated M/S)
  - Warm additive ensemble keys + wooden tizita-minor mallet plucks + tight broadcast drums
  - Spectral balance sculpted so climax impact (10.80s / F648) commands dynamic authority over slate clapper (4.13s)

Explicit Sound-to-Visual Event Timeline (60fps, mirrors src/timing.ts EV):
  0.00s - 2.40s  Warm obsidian studio drone fading smoothly in
  0.28s - 1.18s  lens-focus     (peak @0.56s) : Oiled helical brass focus purr + 5 delicate iris ticks
  1.05s - 1.23s  rec-tally      (peak @1.06s) : Warm rounded crystal tally tone
  1.88s - 2.62s  portal-pass    (peak @2.40s) : Weighted low-mid air draw + soft optical pass thud (NO explosion)
  2.40s - 3.68s  film-transport (music layer) : Decelerating 35mm sprocket shuttle ticks following FilmFrames ease
  3.32s - 3.88s  slate-lift     (peak @3.64s) : Restrained R->Center air lift under 3D clapper arrival
  4.13s - 4.52s  clap           (peak @4.14s) : Dry studio hardwood slate crack + compact early reflection
  4.73s - 5.58s  wipe-pan       (peak @5.16s) : Directional C->Left pan sweep matching clapperboard whip velocity
  5.55s - 6.07s  mic-settle     (peak @5.73s) : Intimate condenser proximity low breath upon mic focus
  7.80s - 10.65s anticipation   (peak @10.62s): Lush Dm9->Bb->A7 chord swell + organic cello-air crescendo (no siren)
 10.65s - 10.79s vacuum         (breath dip)  : Clean 145ms inhalation dip prior to unified climax
 10.80s - 13.60s brand-impact + gold-bloom    : Broadcast signature hit (Mix #1 dynamic peak) + warm brushed bell sustain
 12.40s - 15.00s sheen-resolve                : Silky Stage B air shimmer + warm grounded octave resolve fade to zero
"""
import os
import wave
import numpy as np

SR = 48000
FPS = 60
DUR = 15.0
N = int(SR * DUR)
rng = np.random.default_rng(19)

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "audio")
os.makedirs(os.path.join(ROOT, "music"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "sfx"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "mix"), exist_ok=True)


def t(d):
    return np.arange(int(SR * d)) / SR


def fast_lp(x, fc):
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


def eq_master(stereo):
    """Frequency-split mastering EQ: clear <30 Hz rumble, control 75 Hz sub mud, gently lift midrange warmth."""
    out = np.zeros_like(stereo)
    freqs = np.fft.rfftfreq(len(stereo), 1 / SR)
    hp = (freqs / 30.0) ** 4 / (1 + (freqs / 30.0) ** 4)
    # Control heavy sub boom (-3.4 dB @ 75 Hz) and clarify broadcast midrange (+2.2 dB @ 920 Hz)
    sub_cut = 10 ** (-3.4 * np.exp(-((np.log2(np.maximum(freqs, 10) / 75.0)) ** 2) / 0.65) / 20.0)
    mid_lift = 10 ** (2.2 * np.exp(-((np.log2(np.maximum(freqs, 10) / 920.0)) ** 2) / 1.1) / 20.0)
    air_trim = 10 ** (-1.5 * (1 / (1 + (6500.0 / np.maximum(freqs, 10)) ** 4)) / 20.0)
    curve = hp * sub_cut * mid_lift * air_trim
    for ch in range(2):
        X = np.fft.rfft(stereo[:, ch])
        out[:, ch] = np.fft.irfft(X * curve, len(stereo))
    return out


def fade(x, a=0.005, r=0.015):
    x = x.copy()
    na, nr = int(SR * a), int(SR * r)
    if na and na < len(x):
        x[:na] *= np.linspace(0, 1, na) ** 1.3
    if nr and nr < len(x):
        x[-nr:] *= np.linspace(1, 0, nr) ** 1.3
    return x


def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf) or i < 0:
        return
    m = min(len(x), len(buf) - i)
    buf[i : i + m] += x[:m] * gain


def noise(d):
    return rng.standard_normal(int(SR * d))


def pink_noise(d):
    """Smooth -3dB/octave pink noise via FFT spectral shaping (warm air/silk instead of harsh white hiss)."""
    n = int(SR * d)
    w = rng.standard_normal(n)
    W = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / SR)
    W *= 1.0 / np.sqrt(np.maximum(f, 20.0))
    p = np.fft.irfft(W, n)
    return p / (np.std(p) + 1e-9) * 0.25


def studio_stereo(mono, width=0.22):
    """
    Comb-free phase-coherent M/S room ambience:
    - Sub & low-end (<180 Hz) stay 100% locked centered mono (zero comb cancellation or bass smear!).
    - Above 180 Hz gets soft symmetric early studio reflections for organic dimension.
    """
    low = fast_lp(mono, 180.0)
    hi = mono - low
    d1, d2 = int(0.0037 * SR), int(0.0061 * SR)
    ref_l = np.concatenate([np.zeros(d1), hi[:-d1]]) * 0.42 - np.concatenate([np.zeros(d2), hi[:-d2]]) * 0.28
    ref_r = np.concatenate([np.zeros(d1), hi[:-d1]]) * -0.42 + np.concatenate([np.zeros(d2), hi[:-d2]]) * 0.28
    L = low + hi + ref_l * width
    R = low + hi + ref_r * width
    return np.stack([L, R], axis=1)


def pan_curve(mono, pan_arr):
    """Smooth constant-power stereo panning across duration."""
    ang = (np.clip(pan_arr, -1.0, 1.0) + 1.0) * (np.pi / 4.0)
    return np.stack([mono * np.cos(ang) * 1.414, mono * np.sin(ang) * 1.414], axis=1)


# ---------------------------------------------------------------- custom foley & SFX

def make_lens_focus(d=0.92):
    """Oiled helical machined-brass camera focus gear + whisper-quiet iris ticks (no laser siren, precision refined)."""
    tt = t(d)
    env = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.5
    # Delicate brushed anodized metal housing friction (band-limited 160-900 Hz, subtle, refined)
    gear = (
        np.sin(2 * np.pi * (108 + 18 * (tt / d)) * tt) * 0.08
        + fast_bp(pink_noise(d), 240, 920) * 0.44
    ) * env
    # 5 delicate precision detent micro-ticks accelerating slightly with focus rack
    ticks = np.zeros_like(tt)
    for step_t in [0.18, 0.34, 0.48, 0.61, 0.72]:
        tk_len = int(0.016 * SR)
        tk_t = np.arange(tk_len) / SR
        tk = (fast_bp(noise(0.016), 1900, 4200) * 0.42 + np.sin(2 * np.pi * 1650 * tk_t) * 0.06) * np.exp(-tk_t * 220)
        place(ticks, tk, step_t, 0.50)
    mono = fade(gear * 0.72 + ticks * 0.46, 0.03, 0.14)
    return studio_stereo(mono, width=0.14)


def make_rec_tally(d=0.18):
    """Restrained optical camera viewfinder tally blip."""
    tt = t(d)
    f0 = 1174.66  # D6
    tone = (np.sin(2 * np.pi * f0 * tt) * 0.45 + np.sin(2 * np.pi * f0 * 2 * tt) * 0.06) * np.exp(-tt * 24)
    return studio_stereo(fade(tone, 0.006, 0.04), width=0.12)


def make_portal_pass(d=0.74):
    """
    Weighted camera travel straight THROUGH dilating prime lens glass (peaking ~0.52s = 2.40s / F144).
    Velvet air pressure draw + damped lens housing resonance (zero harsh white-noise explosion!).
    """
    tt = t(d)
    x = tt / d
    pk = np.exp(-((x - 0.68) ** 2) / 0.045)
    air = np.zeros_like(tt)
    p = pink_noise(d)
    for i, fc in enumerate(np.geomspace(110, 1150, 12)):
        band = fast_bp(p, fc * 0.72, fc * 1.38)
        centre = 0.12 + (i / 11.0) * 0.68
        w = np.exp(-((x - centre) ** 2) / 0.025)
        air += band * w
    # Soft warm low-end proximity pass peaking right at 0.52s
    f_low = 64 - 26 * np.clip((x - 0.55) * 2.2, 0, 1)
    chest = np.sin(2 * np.pi * np.cumsum(f_low) / SR) * pk * 0.34
    mono = fade(air * pk * 2.1 + chest, 0.04, 0.12)
    return studio_stereo(mono, width=0.28)


def make_slate_lift(d=0.56):
    """Subtle low-velocity cloth/air displacement panning softly R (+0.38) -> Center (0) under 3D clapper entry."""
    tt = t(d)
    x = tt / d
    env = np.sin(np.pi * np.clip(x, 0, 1)) ** 1.6
    air = fast_bp(pink_noise(d), 120, 780) * env * 1.8
    mono = fade(air, 0.04, 0.10)
    return pan_curve(mono, 0.38 * (1.0 - x))


def make_clap(d=0.38):
    """Dry studio hardwood slate snap: crisp 3ms slap + resonant maple body + short room reflection."""
    tt = t(d)
    # 3ms double-contact jaw strike micro-transients (clapper jaw + body rebound 3ms apart)
    impact_noise = fast_bp(noise(d), 1100, 6200) * np.exp(-tt * 72)
    rebound = np.zeros_like(tt)
    place(rebound, fast_bp(noise(0.06), 1400, 5600) * np.exp(-t(0.06) * 90), 0.0032, 0.48)
    wood1 = np.sin(2 * np.pi * 640 * tt) * np.exp(-tt * 78) * 0.55
    wood2 = np.sin(2 * np.pi * 1380 * tt) * np.exp(-tt * 95) * 0.28
    room = fast_bp(pink_noise(d), 380, 3200) * np.exp(-tt * 22) * 0.32
    mono = fade(impact_noise * 0.92 + rebound + wood1 + wood2 + room, 0.0006, 0.05)
    return studio_stereo(mono, width=0.20)


def make_wipe_pan(d=0.85):
    """
    Directional Center -> Left (-0.80) motion sweep synchronized to Clapperboard foreground whip (4.73s -> 5.58s).
    Warm filtered silk air body + soft gimbal rail glide (totally distinct from lens portal!).
    """
    tt = t(d)
    x = tt / d
    env = (np.sin(np.pi * np.clip(x, 0, 1)) ** 1.55)
    p = pink_noise(d)
    sweep = np.zeros_like(tt)
    for i, fc in enumerate(np.geomspace(180, 1650, 12)):
        band = fast_bp(p, fc * 0.72, fc * 1.38)
        centre = 0.1 + (i / 11.0) * 0.72
        w = np.exp(-((x - centre) ** 2) / 0.028)
        sweep += band * w
    glide = np.sin(2 * np.pi * (140 - 45 * x) * tt) * env * 0.12
    mono = fade(sweep * env * 2.2 + glide, 0.04, 0.12)
    # Sweeps actively Center (0.1) -> Left (-0.82) matching clapper exit past camera-left edge
    return pan_curve(mono, 0.10 - 0.92 * (x ** 1.25))


def make_mic_settle(d=0.52):
    """Warm, intimate studio microphone focus proximity breath (subtle damped shock-mount low weight)."""
    tt = t(d)
    f = 62 * np.exp(-tt * 8) + 38
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9.5) * 0.72
    air = fast_lp(pink_noise(d), 380) * np.exp(-tt * 14) * 0.65
    return studio_stereo(fade(body + air, 0.008, 0.08), width=0.14)


def make_anticipation_swell(d=1.55):
    """Organic bowed-string + warm air swell rising cleanly into 10.65s vacuum breath (ZERO shrill siren!)."""
    tt = t(d)
    x = tt / d
    # Bowed D-minor rich warm fifth harmonic swell gently opening LPF from 420->2500Hz
    f_root = 146.83  # D3
    tones = (
        np.sin(2 * np.pi * f_root * tt) * 0.35
        + np.sin(2 * np.pi * (f_root * 1.5) * tt) * 0.28
        + np.sin(2 * np.pi * (f_root * 2.0) * tt) * 0.22
        + np.sin(2 * np.pi * (f_root * 2.25) * tt) * 0.12  # D minor 9 warmth
    )
    air = fast_bp(pink_noise(d), 240, 2600) * 1.4
    # Smooth exponential growth peaking ~1.35s then dipping smoothly for the vacuum breath
    curve = (x ** 2.2) * (1.0 - np.clip((x - 0.90) / 0.10, 0, 1) ** 2)
    mono = fade((tones * 0.55 + air * 0.45) * curve, 0.04, 0.04)
    return studio_stereo(mono, width=0.32)


def make_brand_impact(d=3.4):
    """
    Focused, authoritative broadcast emblem impact:
    Controlled tight low weight (42->34 Hz) + warm wooden transient punch + crisp room tail (no muddy distortion).
    """
    tt = t(d)
    f = 34 + 62 * np.exp(-tt * 11.5)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.45) * 0.95
    knock = np.sin(2 * np.pi * 118 * tt) * np.exp(-tt * 28) * 0.62
    burst = fast_bp(pink_noise(d), 140, 1800) * np.exp(-tt * 9.5) * 0.85
    rumble = fast_lp(pink_noise(d), 150) * np.exp(-tt * 1.9) * 0.72
    mono = fade(sub + knock + burst + rumble, 0.001, 0.40)
    return studio_stereo(mono, width=0.26)


def make_gold_bloom(d=2.4):
    """Warm brushed champagne-gold acoustic harmonic shimmer supporting the title (zero vibrato wobble or harsh ring)."""
    tt = t(d)
    attack = np.clip(tt / 0.025, 0, 1) ** 1.3
    out = np.zeros_like(tt)
    # Tighter natural acoustic decay + pure consonant fifth/octave intervals (no wavy vibrato!)
    for freq, amp, decay in [(293.66, 0.48, 2.1), (440.00, 0.42, 2.3), (587.33, 0.32, 2.6), (880.00, 0.18, 3.0), (1174.66, 0.09, 3.4)]:
        out += amp * np.sin(2 * np.pi * freq * tt) * np.exp(-tt * decay)
    silk = fast_bp(pink_noise(d), 1900, 4800) * np.exp(-tt * 3.6) * 0.24
    mono = fade((out * 0.34 + silk) * attack, 0.008, 0.45)
    return studio_stereo(mono, width=0.34)


def make_sheen_resolve(d=2.3):
    """Silky Stage B specular air brush + warm grounded octave resolve tapering cleanly to zero."""
    tt = t(d)
    x = tt / d
    sweep_env = np.sin(np.pi * np.clip(x / 0.48, 0, 1)) ** 1.8 * (x < 0.48)
    silk = fast_bp(pink_noise(d), 1500, 4200) * sweep_env * 0.32
    bell = (
        np.sin(2 * np.pi * 440.00 * tt) * np.exp(-tt * 1.9) * 0.32
        + np.sin(2 * np.pi * 587.33 * tt) * np.exp(-tt * 2.2) * 0.26
    ) * np.clip(tt / 0.03, 0, 1)
    low_pad = np.sin(2 * np.pi * 73.42 * tt) * np.exp(-tt * 1.8) * 0.26
    mono = fade(silk + bell * 0.40 + low_pad, 0.015, 0.65)
    return studio_stereo(mono, width=0.28)


def film_tick():
    tt = t(0.024)
    n = fast_bp(noise(0.024), 1800, 5200) * np.exp(-tt * 175)
    return fade(n * 0.30, 0.0005, 0.006)


# ---------------------------------------------------------------- drum & musical instruments

def studio_kick(d=0.36):
    tt = t(d)
    f = 46 + 104 * np.exp(-tt * 32)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 10.5)
    beater = fast_bp(noise(d), 1200, 4200) * np.exp(-tt * 120) * 0.28
    return fade(body + beater, 0.001, 0.025)


def studio_snare(d=0.22):
    tt = t(d)
    brush = fast_bp(pink_noise(d), 950, 5600) * np.exp(-tt * 24) * 1.1
    shell = np.sin(2 * np.pi * 194 * tt) * np.exp(-tt * 34) * 0.42
    return fade(brush * 0.72 + shell, 0.001, 0.02)


def studio_hat(d=0.055):
    tt = t(d)
    return fade(fast_bp(pink_noise(d), 5200, 11000) * np.exp(-tt * 82), 0.0005, 0.01) * 0.40


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def warm_ensemble(notes, d, cutoff=1250):
    """Band-limited additive warm keys / cello-like sustained bed (replaces raw buzzy sawtooths)."""
    tt = t(d)
    out = np.zeros_like(tt)
    for m in notes:
        f = midi(m)
        for det in (-0.04, 0.0, 0.04):
            ff = f * (2 ** (det / 12))
            voice = (
                np.sin(2 * np.pi * ff * tt) * 0.55
                + np.sin(2 * np.pi * ff * 2 * tt) * 0.24
                + np.sin(2 * np.pi * ff * 3 * tt) * 0.09
                + np.sin(2 * np.pi * ff * 4 * tt) * 0.03
            )
            out += voice * 0.09
    return fade(fast_lp(out, cutoff), 0.04, 0.08)


def tizita_mallet(m, d=0.45):
    """Organic damped wooden mallet / krar-inspired warm pluck (replaces 8-bit square-wave pluck!)."""
    tt = t(d)
    f = midi(m)
    tone = (
        np.sin(2 * np.pi * f * tt) * np.exp(-tt * 6.5) * 0.65
        + np.sin(2 * np.pi * f * 2 * tt) * np.exp(-tt * 14.0) * 0.25
        + np.sin(2 * np.pi * f * 3 * tt) * np.exp(-tt * 28.0) * 0.08
    )
    knock = fast_bp(pink_noise(d), 600, 2200) * np.exp(-tt * 140) * 0.16
    return fade(tone + knock, 0.002, 0.04) * 0.58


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


# ---------------------------------------------------------------- build stems

def build_sfx():
    sfx = {
        "lens-focus": make_lens_focus(0.92),
        "rec-tally": make_rec_tally(0.18),
        "portal-pass": make_portal_pass(0.74),
        "slate-lift": make_slate_lift(0.56),
        "clap": make_clap(0.38),
        "wipe-pan": make_wipe_pan(0.85),
        "mic-settle": make_mic_settle(0.52),
        "anticipation-swell": make_anticipation_swell(1.55),
        "brand-impact": make_brand_impact(3.40),
        "gold-bloom": make_gold_bloom(2.60),
        "sheen-resolve": make_sheen_resolve(2.40),
    }
    for name, x in sfx.items():
        write_wav(os.path.join(ROOT, "sfx", name + ".wav"), x, 0.85)
    return sfx


def build_music():
    L = np.zeros(N)
    R = np.zeros(N)
    bpm = 100
    beat = 60.0 / bpm  # 0.60s exact (36 frames @ 60fps)

    def add(x, at, g=1.0, pan=0.0):
        ang = (pan + 1) * np.pi / 4
        place(L, x, at, g * np.cos(ang) * 1.414)
        place(R, x, at, g * np.sin(ang) * 1.414)

    # 0.00s - 2.40s: Warm dark obsidian cinema room drone (D2/A2/D3, slow gentle breath in)
    tt0 = t(2.45)
    drone = warm_ensemble([38, 45, 50], 2.45, 680) * (np.linspace(0.05, 0.95, int(SR * 2.45)) ** 1.35)
    sub_intro = np.sin(2 * np.pi * 36.71 * tt0) * (np.linspace(0, 1, int(SR * 2.45)) ** 1.6) * 0.24
    add(drone, 0.0, 0.62)
    add(sub_intro, 0.0, 0.55)

    # 2.40s - 7.80s: Warm continuous lush Dm bed underneath production & podcast scenes
    p_mid = warm_ensemble([50, 57, 62, 65], 5.45, 920) * np.hanning(int(SR * 5.45)) ** 0.22
    add(p_mid, 2.38, 0.48)

    # 2.40s - 5.40s (Act II: Production): Tight broadcast groove + decelerating 35mm transport ticks
    for b in range(4, 9):  # Beats 4..8 (2.40, 3.00, 3.60, 4.20, 4.80)
        at = b * beat
        add(studio_kick(), at, 0.82)
        if b in (5, 7):
            add(studio_snare(), at, 0.42)
        add(studio_hat(), at + beat / 2, 0.34, pan=0.25)
    # Decelerating 35mm sprocket shuttle ticks aligned to easeStrip (2.40s -> 3.65s)
    shuttle_t = 2.40
    step = 0.095
    while shuttle_t < 3.62:
        add(film_tick(), shuttle_t, 0.22 * (1.0 - (shuttle_t - 2.40) * 0.45), pan=-0.18)
        shuttle_t += step
        step *= 1.075  # decelerates naturally matching visual strip deceleration!

    # Warm bass groove (Dm - Bb - C - Dm) locked cleanly centered
    for i in range(8, 26):  # 2.40s .. 7.50s
        at = i * (beat / 2)
        root = [38, 38, 34, 36][((i - 8) // 4) % 4]
        tb = t(0.28)
        xb = (np.sin(2 * np.pi * midi(root) * tb) * 0.82 + np.sin(2 * np.pi * midi(root + 12) * tb) * 0.20) * np.exp(-tb * 6.5)
        add(fade(xb, 0.003, 0.03), at, 0.44)

    # 5.40s - 7.80s (Act III: Studio Podcast): Deep groove + Ethiopian tizita-minor warm wooden motif
    for b in range(9, 13):
        at = b * beat
        add(studio_kick(), at, 0.78)
        if b % 2 == 1:
            add(studio_snare(), at, 0.44)
        add(studio_hat(), at + beat / 2, 0.32, pan=0.25)

    scale = [62, 65, 67, 69, 72, 74, 77, 79]
    patt_s3 = [0, 2, 3, 2, 4, 3, 2, 0]
    for idx, st in enumerate(range(18, 26)):  # 5.40s..7.50s
        at = st * (beat / 2)
        m = scale[patt_s3[idx % len(patt_s3)]]
        add(tizita_mallet(m, 0.42), at, 0.34, pan=-0.22 if idx % 2 else 0.22)

    # 7.80s - 10.65s (Act IV: Anticipation Bridge): Rich Dm9 -> Bbmaj7 -> A7sus4 chord progression
    anticipation_chords = [
        (7.80, [50, 57, 62, 64, 65], 1.42, 1150),  # Dm9 warm suspension
        (9.10, [46, 53, 58, 62, 65], 1.56, 1550),  # Bbmaj7 lifting intensity
    ]
    for at, ch, dc, fc in anticipation_chords:
        swell = warm_ensemble(ch, dc, fc) * (np.linspace(0.35, 1.0, int(SR * dc)) ** 1.15)
        add(swell, at, 0.62)

    # Restrained warm heartbeat anchors (NO EDM snare clutter!)
    for b in [13, 14, 15, 16]:
        add(studio_kick(), b * beat, 0.62)
    # Soft damped brushed pulse rising quietly into 10.60s vacuum
    for i in range(6):
        add(studio_snare(), 9.45 + i * 0.19, 0.20 + i * 0.05)

    # Crisp 150ms inhalation tension tuck (10.65s -> 10.795s) right prior to Beat 18 impact
    v0, v1 = int(10.65 * SR), int(10.795 * SR)
    duck = np.ones(v1 - v0)
    nramp = int(0.035 * SR)
    duck[:nramp] = np.linspace(1.0, 0.12, nramp)
    duck[nramp:] = 0.12
    L[v0:v1] *= duck
    R[v0:v1] *= duck

    # 10.80s - 15.00s (Act V: Unified Signature Reveal — Beat 18 Climax -> Beat 21 Resolve)
    for b in [18, 19, 20]:  # 10.80, 11.40, 12.00
        at = b * beat
        add(studio_kick(0.42), at, 0.88)
        if b == 19:
            add(studio_snare(), at, 0.50)
        add(studio_hat(), at + beat / 2, 0.30, pan=0.25)

    # Majestic Stage A chord (10.80 -> 12.55s)
    sig_1 = warm_ensemble([38, 50, 57, 62, 65, 69], 1.85, 1900) * np.hanning(int(SR * 1.85)) ** 0.22
    add(sig_1, 10.80, 0.72)

    # Warm signature tizita-minor mallet identity motif (10.80 -> 12.40)
    hero_notes = [
        (10.80, 62, 0.48),
        (11.10, 65, 0.38),
        (11.40, 69, 0.48),
        (11.70, 74, 0.55),
        (12.05, 72, 0.48),
        (12.40, 74, 1.90),
    ]
    for at, note, nd in hero_notes:
        add(tizita_mallet(note, nd), at, 0.42, pan=0.10)

    # Stage B (12.40 -> 15.00s): Warm resonant sustain fading smoothly with natural tail
    final_pad = warm_ensemble([38, 50, 57, 62, 69], 2.6, 1500) * (np.exp(-t(2.6) * 0.78))
    add(final_pad, 12.40, 0.74)
    add(np.sin(2 * np.pi * 36.71 * t(2.6)) * np.exp(-t(2.6) * 1.15) * 0.28, 12.40, 0.70)

    # Balanced gentle M/S width + mastering EQ
    mid = (L + R) / 2
    side = (L - R) / 2 * 1.14
    out = np.stack([mid + side, mid - side], axis=1)
    out = eq_master(out)
    out = soft_limit(out, 1.12)
    # Long 1.35s musical fadeout ensuring zero abrupt cutoff at 15.00s
    fo = int(SR * 1.35)
    out[-fo:] *= (np.linspace(1, 0, fo)[:, None] ** 1.75)
    out[: int(SR * 0.02)] *= np.linspace(0, 1, int(SR * 0.02))[:, None]
    write_wav(os.path.join(ROOT, "music", "demaq-intro-theme.wav"), out, 0.72)
    return out


# Explicit visual-audio sync map (mirrors src/timing.ts EV)
# Calibrated levels so climax @ 10.80s is undisputed dynamic peak, while slate @ 4.13s stays balanced!
EVENTS = [
    ("lens-focus", 17, 0.48),           # 0.28s gear + aperture helical unlock
    ("rec-tally", 63, 0.40),            # 1.05s viewfinder tally tone
    ("portal-pass", 113, 0.64),         # 1.88s weighted dolly push through iris glass (peaking ~2.40s)
    ("slate-lift", 199, 0.36),          # 3.32s soft R->Center air under 3D clapper entry
    ("clap", 248, 0.64),                # 4.13s crisp hardwood slate crack (tight & tucked below 10.80s climax!)
    ("wipe-pan", 284, 0.54),            # 4.73s C->Left pan sweep matching clapper whip R->L
    ("mic-settle", 333, 0.56),          # 5.55s warm condenser proximity settle
    ("anticipation-swell", 546, 0.62),  # 9.10s -> 10.65s organic cello-air swell
    ("brand-impact", 648, 1.00),        # 10.80s UNIFIED CLIMAX (#1 dynamic anchor!)
    ("gold-bloom", 649, 0.52),          # 10.82s restrained brushed acoustic shimmer
    ("sheen-resolve", 744, 0.52),       # 12.40s Stage B silk specular resolve
]


def build_mix(music, sfx):
    mix = music.copy() * 0.82
    for name, frame, g in EVENTS:
        x = sfx[name]
        i = int(frame / FPS * SR)
        m = min(len(x), len(mix) - i)
        if m > 0:
            mix[i : i + m] += x[:m] * g * 0.56
    mix = eq_master(mix)
    mix = soft_limit(mix, 1.08)
    mix = mix - mix.mean(axis=0)
    mix = mix / max(np.max(np.abs(mix)), 1e-9) * 0.891
    # Clean 1.1s natural decay fade into 15.00s silence (never cuts abruptly!)
    fo = int(SR * 1.10)
    mix[-fo:] *= (np.linspace(1, 0, fo)[:, None] ** 1.6)
    write_wav(os.path.join(ROOT, "mix", "demaq-intro-mix.wav"), mix, 0.891)
    return mix


if __name__ == "__main__":
    _sfx = build_sfx()
    _music = build_music()
    _mix = build_mix(_music, _sfx)
    print("duration s:", len(_mix) / SR)
    print("peak dBFS:", 20 * np.log10(np.max(np.abs(_mix))))
    print("audio generated cleanly in", os.path.abspath(ROOT))
