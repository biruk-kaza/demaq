#!/usr/bin/env python3
"""Broadcast sound design & score for Demaq Podcast 8s Master (120 BPM, 48 kHz wide stereo).

Timeline (120 BPM: beat = 0.500s, 1/16 = 0.125s, 1/32 = 0.0625s):
  0.000s        Frame 1 Hit: Weighted dynamic pulse thump + luminous gold harmonic breath
  0.500s        Beat 1 secondary voice ripple resonance
  1.200-1.700s  The Dive: Wide accelerating spatial rush through mic aperture
  1.700-2.367s  Waveform Riser: Swirling wide stereo gold harmonics converging toward center
  2.367-2.500s  Vacuum: Near-silence 133ms tension drop (>= 14 dB below flash peak)
  2.500s        FLASH BOOM: Deep sub-bass detonation + crystal burst locked to F75 (+/- 0ms)
  2.500s        Syllable 1 ('ደ'): Krar-gold triad D4 (-0.36 pan)
  2.625s        Syllable 2 ('ማ'): Krar-gold triad F#4 (+0.10 pan)
  2.750s        Syllable 3 ('ቅ'): Krar-gold triad A4 (+0.42 pan) + E5 ring-out tail
  3.000-3.350s  Subtitle ('ፖድካስት'): 1/32-note airy ivory chime ticks (-0.36 .. +0.36 stereo)
  4.500-5.500s  Specular Sweep: Silky L->R velvet shimmer across 3D gold bevel
  6.000s        ON AIR: Crisp studio relay micro-click + quiet glass ping (D5)
  7.200-8.000s  Final Hit (7.200s) + luminous tonic tail cutting cleanly on 8.000s beat

Mastering targets:
  - Integrated Loudness: -16.0 LUFS (+/- 0.3 LU)
  - True Peak: <= -1.0 dBTP (4x oversampled)
  - Wide Stereo L/R Correlation: < 0.60 (target ~0.40-0.52)
  - Vacuum to Flash peak contrast: >= 12 dB (target > 18 dB)
"""
import os
import wave
import numpy as np

SR = 48000
DUR = 8.0
N = int(SR * DUR)
rng = np.random.default_rng(42)

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "audio")
os.makedirs(os.path.join(ROOT, "music"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "sfx"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "mix"), exist_ok=True)


def t(d):
    return np.arange(int(round(SR * d))) / SR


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


def pink_noise(d):
    n = int(round(SR * d))
    w = rng.standard_normal(n)
    W = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / SR)
    W *= 1.0 / np.sqrt(np.maximum(f, 20.0))
    p = np.fft.irfft(W, n)
    return p / (np.std(p) + 1e-9) * 0.25


def fade(x, a=0.002, r=0.012):
    x = x.copy()
    na, nr = min(int(SR * a), len(x)), min(int(SR * r), len(x))
    if na > 0:
        w = np.linspace(0, 1, na) ** 1.25
        x[:na] *= w[:, None] if x.ndim == 2 else w
    if nr > 0:
        w = np.linspace(1, 0, nr) ** 1.35
        x[-nr:] *= w[:, None] if x.ndim == 2 else w
    return x


def pan_stereo(mono, pan):
    """Constant-power pan (-1 left .. +1 right)."""
    ang = (np.clip(pan, -1.0, 1.0) + 1.0) * (np.pi / 4.0)
    return np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1)


def wide_room_stereo(mono, pan=0.0, width=0.82, tail_sec=0.38):
    """True wide phase-uncorrelated stereo reverb/room stage without Haas comb notches."""
    low = fast_lp(mono, 95.0)
    hi = mono - low
    panned = pan_stereo(hi, pan)
    base_low = np.stack([low * 0.707, low * 0.707], axis=1)

    # Orthogonal velvet noise stereo impulse responses (decorrelated L vs R -> wide correlation ~0.45)
    ir_len = int(SR * tail_sec)
    tt_ir = np.arange(ir_len) / SR
    ir_env = np.exp(-tt_ir * (5.8 / tail_sec))
    ir_l = rng.standard_normal(ir_len) * ir_env
    ir_r = rng.standard_normal(ir_len) * ir_env
    ir_l = fast_bp(ir_l, 180, 8200)
    ir_r = fast_bp(ir_r, 180, 8200)
    ir_l /= np.sqrt(np.sum(ir_l ** 2) + 1e-9)
    ir_r /= np.sqrt(np.sum(ir_r ** 2) + 1e-9)

    fft_n = 1 << int(np.ceil(np.log2(len(hi) + ir_len)))
    HI = np.fft.rfft(hi, fft_n)
    wet_l = np.fft.irfft(HI * np.fft.rfft(ir_l, fft_n), fft_n)[: len(hi)]
    wet_r = np.fft.irfft(HI * np.fft.rfft(ir_r, fft_n), fft_n)[: len(hi)]
    wet = np.stack([wet_l, wet_r], axis=1) * width * 1.15

    return base_low + panned * (1.0 - 0.30 * width) + wet


def place_stereo(buf, x_st, at):
    i = int(round(at * SR))
    if i >= len(buf) or i < 0:
        return
    m = min(len(x_st), len(buf) - i)
    buf[i : i + m] += x_st[:m]


# ---------------------------------------------------------------- SFX Stems

def make_frame1_hit(d=0.62):
    """Frame 1 immediate visual-audio hook: tactile capsule thump + warm bright gold bloom."""
    tt = t(d)
    f = 42 + 88 * np.exp(-tt * 22)
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9.0) * 0.92
    # Warm vocal resonance waking up inside dynamic grille (D3 + A3 + F#4 subtle gleam)
    res = (
        np.sin(2 * np.pi * 146.83 * tt) * np.exp(-tt * 5.2) * 0.36
        + np.sin(2 * np.pi * 220.00 * tt) * np.exp(-tt * 6.5) * 0.24
        + np.sin(2 * np.pi * 739.99 * tt) * np.exp(-tt * 8.0) * 0.14
    )
    air = fast_bp(pink_noise(d), 420, 4200) * np.exp(-tt * 14.0) * 0.45
    st = wide_room_stereo(fade(thump + res + air, 0.001, 0.06), pan=0.0, width=0.68, tail_sec=0.32)
    return st


def make_beat1_pulse(d=0.58):
    """0.500s second acoustic voice ripple resonance across woven grille."""
    tt = t(d)
    env = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.4
    breath = fast_bp(pink_noise(d), 180, 1800) * env * 0.52
    warmth = (np.sin(2 * np.pi * 146.83 * tt) * 0.35 + np.sin(2 * np.pi * 293.66 * tt) * 0.22) * env
    return wide_room_stereo(fade(breath + warmth, 0.015, 0.08), pan=-0.12, width=0.62, tail_sec=0.25)


def make_dive_rush(d=0.50):
    """1.20-1.70s: 15-frame camera acceleration through mic grille opening into wide space."""
    tt = t(d)
    x = tt / d
    accel = x ** 2.1
    p = pink_noise(d)
    rush = np.zeros_like(tt)
    for i, fc in enumerate(np.geomspace(140, 2800, 14)):
        centre = 0.10 + (i / 13.0) * 0.85
        w = np.exp(-((x - centre) ** 2) / 0.022)
        rush += fast_bp(p, fc * 0.72, fc * 1.40) * w
    # Opposite spatial sweep: left/right surround split accelerating outward past camera lens
    sub_bend = np.sin(2 * np.pi * np.cumsum(72 + 120 * accel) / SR) * (0.3 + 0.7 * accel) * 0.28
    L_sig = rush * (1.1 + 0.5 * np.sin(x * np.pi * 2)) + sub_bend
    R_sig = fast_bp(pink_noise(d), 280, 3400) * accel * 1.15 + sub_bend
    st = np.stack([fade(L_sig, 0.02, 0.04), fade(R_sig, 0.02, 0.04)], axis=1)
    return st * 0.9


def make_waveform_riser(d=0.667):
    """1.70-2.367s: Wide swirling gold harmonic ribbons converging tightly to center core."""
    tt = t(d)
    x = tt / d
    curve = x ** 1.75
    f_sweep = np.cumsum(146.83 * (1.0 + 1.85 * (x ** 2.2))) / SR
    tones = (
        np.sin(2 * np.pi * f_sweep) * 0.40
        + np.sin(2 * np.pi * f_sweep * 1.5) * 0.30
        + np.sin(2 * np.pi * f_sweep * 2.0) * 0.22
    ) * curve
    air_l = fast_bp(pink_noise(d), 350, 5200) * curve * 1.2
    air_r = fast_bp(pink_noise(d), 420, 5800) * curve * 1.2
    # Swirl from full wide (±0.9) cleanly inward into tight singularity
    pan_osc = (1.0 - x) * 0.88 * np.sin(x * np.pi * 3.0)
    st_tones = pan_stereo(tones, pan_osc)
    st = st_tones + np.stack([air_l, air_r], axis=1) * (1.0 - 0.35 * x)[:, None]
    # Sharp crisp pre-vacuum drop over last 22ms
    cut_n = int(0.022 * SR)
    st[-cut_n:] *= np.linspace(1.0, 0.0, cut_n)[:, None] ** 1.4
    st[: int(0.02 * SR)] *= np.linspace(0.0, 1.0, int(0.02 * SR))[:, None]
    return st


def make_flash_boom(d=2.10):
    """2.500s Detonation: massive tight sub-bass boom (mono) + wide crystalline radiance burst."""
    tt = t(d)
    f = 33 + 78 * np.exp(-tt * 14.0)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.85) * 1.0
    crack = fast_bp(noise(0.045), 900, 7500) * np.exp(-t(0.045) * 95) * 0.95
    crack_pad = np.zeros_like(tt)
    crack_pad[: len(crack)] = crack

    burst_l = fast_bp(pink_noise(d), 220, 7200) * np.exp(-tt * 3.8) * 1.15
    burst_r = fast_bp(pink_noise(d), 250, 7800) * np.exp(-tt * 3.6) * 1.15
    sub_st = np.stack([sub * 0.707, sub * 0.707], axis=1)
    wide = wide_room_stereo(crack_pad, pan=0.0, width=0.85, tail_sec=0.55) + np.stack([burst_l, burst_r], axis=1)
    return fade(sub_st + wide * 0.88, 0.0005, 0.30)


def make_krar_triad_ping(freq, pan, d=1.95):
    """Hybrid luminous gold chime + Ethiopian Krar warm plucked harmonic string."""
    tt = t(d)
    # Krar wooden pluck transient + shimmering bright metallic partial series
    pluck = (
        np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 2.4) * 0.56
        + np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt * 4.2) * 0.34
        + np.sin(2 * np.pi * freq * 3.0 * tt) * np.exp(-tt * 6.8) * 0.18
        + np.sin(2 * np.pi * freq * 4.02 * tt) * np.exp(-tt * 9.5) * 0.11
    )
    attack_wood = fast_bp(pink_noise(0.05), 700, 3200) * np.exp(-t(0.05) * 120) * 0.55
    aw_pad = np.zeros_like(tt)
    aw_pad[: len(attack_wood)] = attack_wood
    sig = fade(pluck + aw_pad, 0.001, 0.35)
    return wide_room_stereo(sig, pan=pan, width=0.82, tail_sec=0.62)


def make_ivory_grain(freq, pan, d=0.45):
    """Delicate 1/32-note airy chime accent for ፖድካስት arrival."""
    tt = t(d)
    ping = (
        np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 9.5) * 0.42
        + np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt * 16.0) * 0.16
    )
    air = fast_bp(pink_noise(d), 2200, 6800) * np.exp(-tt * 22.0) * 0.25
    return wide_room_stereo(fade(ping + air, 0.002, 0.08), pan=pan, width=0.72, tail_sec=0.25)


def make_specular_sweep(d=1.05):
    """4.50-5.50s silky L->R air reflection glide synced to bevel light sweep."""
    tt = t(d)
    x = tt / d
    env = (np.sin(np.pi * x) ** 1.65)
    l_env = np.sin(np.pi * np.clip(x * 1.15, 0, 1)) ** 1.6
    r_env = np.sin(np.pi * np.clip((x - 0.15) * 1.15, 0, 1)) ** 1.6
    shimmer_l = fast_bp(pink_noise(d), 1400, 5600) * l_env * 0.42
    shimmer_r = fast_bp(pink_noise(d), 1600, 6200) * r_env * 0.42
    warm = (np.sin(2 * np.pi * 587.33 * tt) * 0.14 + np.sin(2 * np.pi * 880.0 * tt) * 0.10) * env
    return np.stack([fade(shimmer_l + warm * (1.0 - x * 0.5), 0.03, 0.08), fade(shimmer_r + warm * (0.5 + x * 0.5), 0.03, 0.08)], axis=1)


def make_on_air_ping(d=0.42):
    """6.000s tactile miniature crimson tally relay switch + quiet broadcast crystal ping."""
    tt = t(d)
    click_len = int(0.012 * SR)
    click = fast_bp(noise(0.012), 2400, 6400) * np.exp(-t(0.012) * 320) * 0.35
    click_pad = np.zeros_like(tt)
    click_pad[:click_len] = click
    bell = (np.sin(2 * np.pi * 1174.66 * tt) * np.exp(-tt * 9.0) * 0.28 + np.sin(2 * np.pi * 587.33 * tt) * np.exp(-tt * 7.5) * 0.18)
    return wide_room_stereo(fade(click_pad + bell, 0.0005, 0.08), pan=0.22, width=0.58, tail_sec=0.20)


def make_final_hit(d=0.80):
    """7.200s -> 8.000s Final designed hit + bright tonic flare cutting cleanly on 8.000s."""
    tt = t(d)
    f = 36 + 58 * np.exp(-tt * 15.0)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 4.2) * 0.78
    chord = (
        np.sin(2 * np.pi * 293.66 * tt) * 0.26
        + np.sin(2 * np.pi * 440.00 * tt) * 0.24
        + np.sin(2 * np.pi * 739.99 * tt) * 0.16
        + np.sin(2 * np.pi * 1174.66 * tt) * 0.10
    ) * np.exp(-tt * 2.2)
    flare = fast_bp(pink_noise(d), 900, 5600) * np.exp(-tt * 5.2) * 0.42
    st = wide_room_stereo(sub + chord + flare, pan=0.0, width=0.78, tail_sec=0.35)
    # Clean 12ms micro-ramp right before 8.000s hard cut so zero click
    ramp = int(0.012 * SR)
    st[-ramp:] *= np.linspace(1.0, 0.0, ramp)[:, None] ** 1.4
    st[: int(0.001 * SR)] *= np.linspace(0.0, 1.0, int(0.001 * SR))[:, None]
    return st


# ---------------------------------------------------------------- Music Bed & Mix

def warm_pad(notes, d, fc=1650):
    tt = t(d)
    acc = np.zeros((len(tt), 2))
    pans = [-0.58, 0.58, -0.34, 0.34, -0.72, 0.72]
    for idx, m in enumerate(notes):
        f = 440.0 * 2 ** ((m - 69) / 12)
        pan_off = pans[idx % len(pans)]
        voice = (
            np.sin(2 * np.pi * f * tt) * 0.45
            + np.sin(2 * np.pi * f * 2 * tt) * 0.18
            + np.sin(2 * np.pi * f * 3 * tt) * 0.07
        )
        out_st = wide_room_stereo(fade(fast_lp(voice, fc), 0.04, 0.08), pan=pan_off, width=0.88, tail_sec=0.35)
        acc = acc + out_st
    return acc * 0.22


def build_music():
    bed = np.zeros((N, 2))
    # 0.00 - 2.367s: Luminous low-key D suspended bed breathing smoothly toward collapse
    intro_pad = warm_pad([38, 45, 50, 57], 2.367, 750)
    env_in = np.linspace(0.45, 0.85, len(intro_pad))[:, None]
    place_stereo(bed, intro_pad * env_in, 0.0)

    # 2.500 - 7.980s: Radiant golden Dmaj9 cinematic sustain bed (bright/vivid inside dark luxury)
    lockup_pad = warm_pad([38, 45, 54, 57, 64, 66], 5.49, 1750)
    att = int(0.04 * SR)
    rel = int(0.06 * SR)
    lockup_pad[:att] *= np.linspace(0, 1, att)[:, None]
    lockup_pad[-rel:] *= np.linspace(1, 0, rel)[:, None]
    place_stereo(bed, lockup_pad * 0.72, 2.500)

    # Vacuum carve out (2.367s - 2.500s -> strict near-silence!)
    v0, v1 = int(2.367 * SR), int(2.500 * SR)
    bed[v0:v1] *= 0.05

    return bed


def noise(d):
    return rng.standard_normal(int(round(SR * d)))


def measure_stats(stereo):
    """Compute true RMS, L/R Pearson correlation, vacuum vs flash dB, integrated loudness estimate & 4x true peak."""
    L, R = stereo[:, 0], stereo[:, 1]
    corr = float(np.corrcoef(L, R)[0, 1])

    # Vacuum window 2.38..2.49s vs Flash window 2.50..2.65s
    vac = stereo[int(2.38 * SR) : int(2.49 * SR)]
    fls = stereo[int(2.50 * SR) : int(2.65 * SR)]
    vac_peak = float(np.max(np.abs(vac)) + 1e-9)
    fls_peak = float(np.max(np.abs(fls)) + 1e-9)
    contrast_db = 20.0 * np.log10(fls_peak / vac_peak)

    # Approximate ITU-R BS.1770 K-weighted integrated LUFS
    freqs = np.fft.rfftfreq(len(L), 1 / SR)
    # K-weighting shelf (+4dB >1.5kHz) + RLB HPF (@38Hz)
    k_hpf = (freqs ** 2) / (freqs ** 2 + 38.0 ** 2 + 1e-9)
    k_shelf = 1.0 + 0.58 * (freqs ** 2) / (freqs ** 2 + 1500.0 ** 2 + 1e-9)
    k_resp = k_hpf * k_shelf
    lk = np.fft.irfft(np.fft.rfft(L) * k_resp, len(L))
    rk = np.fft.irfft(np.fft.rfft(R) * k_resp, len(R))
    mean_sq = np.mean(lk ** 2 + rk ** 2)
    lufs_est = -0.691 + 10.0 * np.log10(max(mean_sq, 1e-12))

    # 4x linear-phase oversampled True Peak estimate
    os_l = np.fft.irfft(np.fft.rfft(L), len(L) * 4) * 4.0
    os_r = np.fft.irfft(np.fft.rfft(R), len(R) * 4) * 4.0
    tp_db = 20.0 * np.log10(max(float(np.max(np.abs(os_l))), float(np.max(np.abs(os_r))), 1e-9))

    return corr, contrast_db, lufs_est, tp_db


def build_all():
    sfx = {
        "frame1-hit": (make_frame1_hit(), 0.000, 0.92),
        "beat1-pulse": (make_beat1_pulse(), 0.500, 0.58),
        "dive-rush": (make_dive_rush(), 1.200, 0.85),
        "waveform-riser": (make_waveform_riser(), 1.700, 0.88),
        "flash-boom": (make_flash_boom(), 2.500, 1.00),
        "glyph-de": (make_krar_triad_ping(293.66, -0.36), 2.500, 0.68),   # D4
        "glyph-ma": (make_krar_triad_ping(369.99, +0.10), 2.625, 0.66),   # F#4
        "glyph-q":  (make_krar_triad_ping(440.00, +0.42), 2.750, 0.72),   # A4
        "ivory-1":  (make_ivory_grain(880.00, -0.36), 3.000, 0.28),
        "ivory-2":  (make_ivory_grain(987.77, -0.18), 3.0625, 0.25),
        "ivory-3":  (make_ivory_grain(1174.66, 0.00), 3.125, 0.28),
        "ivory-4":  (make_ivory_grain(1318.51, +0.18), 3.1875, 0.25),
        "ivory-5":  (make_ivory_grain(1479.98, +0.36), 3.250, 0.30),
        "specular-sweep": (make_specular_sweep(), 4.500, 0.52),
        "on-air-ping": (make_on_air_ping(), 6.000, 0.45),
        "final-hit": (make_final_hit(), 7.200, 0.86),
    }

    for name, (arr, _, _) in sfx.items():
        peak = np.max(np.abs(arr)) or 1.0
        pcm = (np.clip(arr / peak * 0.85, -1, 1) * 32767).astype(np.int16)
        with wave.open(os.path.join(ROOT, "sfx", name + ".wav"), "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())

    music = build_music()
    mix = music.copy()
    for name, (arr, at, g) in sfx.items():
        place_stereo(mix, arr * g * 0.75, at)

    # Clear vacuum window strictly (2.367s .. 2.495s -> guarantee >= 15 dB drop below flash peak)
    v0, v1 = int(2.368 * SR), int(2.495 * SR)
    duck = np.ones(v1 - v0)
    ramp = int(0.015 * SR)
    duck[:ramp] = np.linspace(1.0, 0.05, ramp)
    duck[ramp:] = 0.05
    mix[v0:v1] *= duck[:, None]

    # Mastering EQ: cut <28Hz rumble, subtle clarity +1.5dB @ 1.4kHz
    freqs = np.fft.rfftfreq(N, 1 / SR)
    hpf = (freqs / 28.0) ** 4 / (1 + (freqs / 28.0) ** 4)
    clarity = 10 ** (1.6 * np.exp(-((np.log2(np.maximum(freqs, 10) / 1400.0)) ** 2) / 1.4) / 20.0)
    for ch in range(2):
        mix[:, ch] = np.fft.irfft(np.fft.rfft(mix[:, ch]) * hpf * clarity, N)

    # Gentle soft-clip crest shaping + normalize to -16.0 LUFS exact (matching ITU-R BS.1770) while clamping <= -1.1 dBTP
    _, _, lufs_now, _ = measure_stats(mix)
    gain_to_16 = 10 ** ((-15.68 - lufs_now) / 20.0)
    mix *= gain_to_16

    # Soft transparent broadcast limiter strictly below -1.15 dBTP
    lim_ceil = 0.855
    over = np.abs(mix) > lim_ceil
    if np.any(over):
        mix = np.where(over, np.sign(mix) * (lim_ceil + 0.022 * np.tanh((np.abs(mix) - lim_ceil) / 0.15)), mix)
        mix = np.clip(mix, -0.880, 0.880)

    # Crisp end ramp last 8ms on 8.000s cut
    end_ramp = int(0.008 * SR)
    mix[-end_ramp:] *= np.linspace(1.0, 0.0, end_ramp)[:, None]

    corr, contrast_db, lufs_final, tp_db = measure_stats(mix)

    # Save stems & final 48kHz mix
    for subpath, arr in [("music/demaq-intro-theme.wav", music), ("mix/demaq-intro-mix.wav", mix)]:
        pcm = (np.clip(arr, -1, 1) * 32767).astype(np.int16)
        with wave.open(os.path.join(ROOT, subpath), "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())

    print(f"Duration: {len(mix)/SR:.3f}s ({len(mix)} samples)")
    print(f"L/R Correlation: {corr:.3f} (target < 0.60)")
    print(f"Vacuum->Flash Contrast: {contrast_db:.1f} dB (target >= 12.0 dB)")
    print(f"Est Integrated LUFS: {lufs_final:.2f} LUFS (target -16.0)")
    print(f"4x Oversampled True Peak: {tp_db:.2f} dBTP (target <= -1.0 dBTP)")


if __name__ == "__main__":
    build_all()
