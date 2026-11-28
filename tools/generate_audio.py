#!/usr/bin/env python3
"""Broadcast sound design & score for Demaq Podcast 15s @ 60fps Master (120 BPM, 48 kHz wide stereo).
Matches tools/generate_audio.mjs timeline and mastering targets (-16 LUFS, <= -1.0 dBTP, corr < 0.60).
"""
import os
import wave
import numpy as np

SR = 48000
DUR = 15.0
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
    ang = (np.clip(pan, -1.0, 1.0) + 1.0) * (np.pi / 4.0)
    return np.stack([mono * np.cos(ang), mono * np.sin(ang)], axis=1)


def wide_room_stereo(mono, pan=0.0, width=0.82, tail_sec=0.38):
    low = fast_lp(mono, 110.0)
    hi = mono - low
    panned = pan_stereo(hi, pan)
    base_low = np.stack([low * 0.707, low * 0.707], axis=1)

    ir_len = int(SR * tail_sec)
    tt_ir = np.arange(ir_len) / SR
    ir_env = np.exp(-tt_ir * (5.8 / tail_sec))
    ir_l = fast_bp(rng.standard_normal(ir_len) * ir_env, 180, 8200)
    ir_r = fast_bp(rng.standard_normal(ir_len) * ir_env, 180, 8200)
    ir_l /= np.sqrt(np.sum(ir_l ** 2) + 1e-9)
    ir_r /= np.sqrt(np.sum(ir_r ** 2) + 1e-9)

    fft_n = 1 << int(np.ceil(np.log2(len(hi) + ir_len)))
    HI = np.fft.rfft(hi, fft_n)
    wet_l = np.fft.irfft(HI * np.fft.rfft(ir_l, fft_n), fft_n)[: len(hi)]
    wet_r = np.fft.irfft(HI * np.fft.rfft(ir_r, fft_n), fft_n)[: len(hi)]
    wet = np.stack([wet_l, wet_r], axis=1) * width * 0.72
    return base_low + panned * (1.0 - 0.18 * width) + wet


def place_stereo(buf, x_st, at):
    i = int(round(at * SR))
    if i >= len(buf) or i < 0:
        return
    m = min(len(x_st), len(buf) - i)
    buf[i : i + m] += x_st[:m]


def noise(d):
    return rng.standard_normal(int(round(SR * d)))


def make_frame1_hit(d=0.72):
    tt = t(d)
    f = 42 + 94 * np.exp(-tt * 22)
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 8.5) * 0.94
    res = (
        np.sin(2 * np.pi * 146.83 * tt) * np.exp(-tt * 4.8) * 0.38
        + np.sin(2 * np.pi * 220.00 * tt) * np.exp(-tt * 6.0) * 0.25
        + np.sin(2 * np.pi * 739.99 * tt) * np.exp(-tt * 7.8) * 0.15
    )
    air = fast_bp(pink_noise(d), 420, 4400) * np.exp(-tt * 13.0) * 0.48
    return wide_room_stereo(fade(thump + res + air, 0.001, 0.08), pan=0.0, width=0.72, tail_sec=0.35)


def make_beat_pulse(d=0.56, freq=146.83, pan=-0.15, intensity=1.0):
    tt = t(d)
    env = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.35
    breath = fast_bp(pink_noise(d), 190, 2100) * env * 0.50
    warmth = (np.sin(2 * np.pi * freq * tt) * 0.36 + np.sin(2 * np.pi * freq * 2 * tt) * 0.20) * env
    return wide_room_stereo(fade((breath + warmth) * intensity, 0.015, 0.08), pan=pan, width=0.65, tail_sec=0.28)


def make_micro_tick(d=0.18):
    tt = t(d)
    c = fast_bp(noise(0.014), 2200, 6200) * np.exp(-t(0.014) * 280) * 0.42
    m = np.zeros_like(tt)
    m[: len(c)] = c
    return wide_room_stereo(fade(m, 0.0005, 0.04), pan=0.35, width=0.55, tail_sec=0.14)


def make_dive_rush(d=0.75):
    tt = t(d)
    x = tt / d
    accel = x ** 2.15
    p = pink_noise(d)
    rush = np.zeros_like(tt)
    for i, fc in enumerate(np.geomspace(140, 2800, 14)):
        centre = 0.08 + (i / 13.0) * 0.87
        rush += fast_bp(p, fc * 0.72, fc * 1.40) * np.exp(-((x - centre) ** 2) / 0.022)
    sub_bend = np.sin(2 * np.pi * np.cumsum(68 + 135 * accel) / SR) * (0.28 + 0.72 * accel) * 0.32
    L_sig = rush * (1.05 + 0.45 * np.sin(x * np.pi * 2)) + sub_bend
    R_sig = fast_bp(pink_noise(d), 260, 3600) * accel * 1.15 + sub_bend
    return np.stack([fade(L_sig, 0.02, 0.04), fade(R_sig, 0.02, 0.04)], axis=1) * 0.9


def make_waveform_riser(d=1.117):
    tt = t(d)
    x = tt / d
    curve = x ** 1.75
    f_sweep = np.cumsum(146.83 * (1.0 + 1.95 * (x ** 2.1))) / SR
    tones = (np.sin(2 * np.pi * f_sweep) * 0.42 + np.sin(2 * np.pi * f_sweep * 1.5) * 0.30 + np.sin(2 * np.pi * f_sweep * 2.0) * 0.22) * curve
    air_l = fast_bp(pink_noise(d), 320, 5200) * curve * 1.15
    air_r = fast_bp(pink_noise(d), 390, 5800) * curve * 1.15
    st = pan_stereo(tones, (1.0 - x) * 0.90 * np.sin(x * np.pi * 4.0)) + np.stack([air_l, air_r], axis=1) * (1.0 - 0.35 * x)[:, None]
    cut_n = int(0.024 * SR)
    st[-cut_n:] *= np.linspace(1.0, 0.0, cut_n)[:, None] ** 1.4
    st[: int(0.03 * SR)] *= np.linspace(0.0, 1.0, int(0.03 * SR))[:, None]
    return st


def make_flash_boom(d=2.40):
    tt = t(d)
    f = 33 + 80 * np.exp(-tt * 14.0)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.8) * 1.02
    crack = fast_bp(noise(0.05), 900, 7600) * np.exp(-t(0.05) * 95) * 0.96
    crack_pad = np.zeros_like(tt)
    crack_pad[: len(crack)] = crack
    burst_l = fast_bp(pink_noise(d), 220, 7200) * np.exp(-tt * 3.7) * 1.12
    burst_r = fast_bp(pink_noise(d), 250, 7800) * np.exp(-tt * 3.7) * 1.12
    sub_st = np.stack([sub * 0.707, sub * 0.707], axis=1)
    wide = wide_room_stereo(crack_pad, pan=0.0, width=0.85, tail_sec=0.60) + np.stack([burst_l, burst_r], axis=1)
    return fade(sub_st + wide * 0.88, 0.0005, 0.35)


def make_krar_triad_ping(freq, pan, d=2.10):
    tt = t(d)
    pluck = (
        np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 2.3) * 0.56
        + np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt * 4.0) * 0.34
        + np.sin(2 * np.pi * freq * 3.0 * tt) * np.exp(-tt * 6.5) * 0.18
        + np.sin(2 * np.pi * freq * 4.02 * tt) * np.exp(-tt * 9.0) * 0.11
    )
    attack_wood = fast_bp(pink_noise(0.05), 700, 3400) * np.exp(-t(0.05) * 115) * 0.55
    aw_pad = np.zeros_like(tt)
    aw_pad[: len(attack_wood)] = attack_wood
    return wide_room_stereo(fade(pluck + aw_pad, 0.001, 0.38), pan=pan, width=0.84, tail_sec=0.65)


def make_ivory_grain(freq, pan, d=0.48):
    tt = t(d)
    ping = np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 9.2) * 0.42 + np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt * 15.5) * 0.16
    air = fast_bp(pink_noise(d), 2200, 6800) * np.exp(-tt * 21.0) * 0.26
    return wide_room_stereo(fade(ping + air, 0.002, 0.08), pan=pan, width=0.74, tail_sec=0.25)


def make_specular_sweep(d=1.65):
    tt = t(d)
    x = tt / d
    env = np.sin(np.pi * x) ** 1.65
    l_env = np.sin(np.pi * np.clip(x * 1.15, 0, 1)) ** 1.6
    r_env = np.sin(np.pi * np.clip((x - 0.15) * 1.15, 0, 1)) ** 1.6
    shimmer_l = fast_bp(pink_noise(d), 1400, 5600) * l_env * 0.42
    shimmer_r = fast_bp(pink_noise(d), 1600, 6400) * r_env * 0.42
    warm = (np.sin(2 * np.pi * 587.33 * tt) * 0.15 + np.sin(2 * np.pi * 880.0 * tt) * 0.10) * env
    return np.stack([fade(shimmer_l + warm * (1.0 - x * 0.5), 0.04, 0.10), fade(shimmer_r + warm * (0.5 + x * 0.5), 0.04, 0.10)], axis=1)


def make_on_air_ping(d=0.55):
    tt = t(d)
    click = fast_bp(noise(0.014), 2400, 6600) * np.exp(-t(0.014) * 310) * 0.42
    click_pad = np.zeros_like(tt)
    click_pad[: len(click)] = click
    bell = np.sin(2 * np.pi * 1174.66 * tt) * np.exp(-tt * 7.8) * 0.30 + np.sin(2 * np.pi * 587.33 * tt) * np.exp(-tt * 6.5) * 0.20
    return wide_room_stereo(fade(click_pad + bell, 0.0005, 0.09), pan=0.18, width=0.62, tail_sec=0.24)


def make_final_hit(d=1.00):
    tt = t(d)
    f = 36 + 60 * np.exp(-tt * 15.0)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 3.6) * 0.85
    chord = (
        np.sin(2 * np.pi * 293.66 * tt) * 0.28
        + np.sin(2 * np.pi * 440.00 * tt) * 0.25
        + np.sin(2 * np.pi * 739.99 * tt) * 0.17
        + np.sin(2 * np.pi * 1174.66 * tt) * 0.11
    ) * np.exp(-tt * 1.9)
    flare = fast_bp(pink_noise(d), 900, 5600) * np.exp(-tt * 4.8) * 0.44
    st = wide_room_stereo(sub + chord + flare, pan=0.0, width=0.80, tail_sec=0.38)
    ramp = int(0.014 * SR)
    st[-ramp:] *= np.linspace(1.0, 0.0, ramp)[:, None] ** 1.4
    return st


def warm_pad(notes, d, fc, mod_rate=2.0, mod_depth=0.14):
    tt = t(d)
    acc = np.zeros((len(tt), 2))
    pans = [-0.62, 0.62, -0.36, 0.36, -0.74, 0.74]
    pulse = 1.0 - mod_depth * (0.5 - 0.5 * np.cos(2 * np.pi * mod_rate * tt))
    for idx, m in enumerate(notes):
        f = 440.0 * 2 ** ((m - 69) / 12)
        voice = (np.sin(2 * np.pi * f * tt) * 0.45 + np.sin(2 * np.pi * f * 2 * tt) * 0.18 + np.sin(2 * np.pi * f * 3 * tt) * 0.07) * pulse
        acc = acc + wide_room_stereo(fade(fast_lp(voice, fc), 0.05, 0.10), pan=pans[idx % len(pans)], width=0.88, tail_sec=0.38)
    return acc * 0.22


def build_music():
    bed = np.zeros((N, 2))
    intro_pad = warm_pad([38, 45, 50, 57], 5.367, 820, 2.0, 0.18)
    place_stereo(bed, intro_pad * np.linspace(0.48, 0.90, len(intro_pad))[:, None], 0.0)
    lockup_pad = warm_pad([38, 45, 54, 57, 64, 66], 9.48, 1850, 2.0, 0.14)
    att, rel = int(0.05 * SR), int(0.08 * SR)
    lockup_pad[:att] *= np.linspace(0, 1, att)[:, None]
    lockup_pad[-rel:] *= np.linspace(1, 0, rel)[:, None]
    place_stereo(bed, lockup_pad * 0.72, 5.500)
    v0, v1 = int(5.367 * SR), int(5.500 * SR)
    bed[v0:v1] *= 0.05
    return bed


def build_all():
    sfx = {
        "frame1-hit": (make_frame1_hit(), 0.000, 0.94),
        "beat1-pulse": (make_beat_pulse(0.56, 146.83, -0.18, 0.9), 0.500, 0.56),
        "beat2-pulse": (make_beat_pulse(0.56, 164.81, 0.18, 0.85), 1.000, 0.52),
        "led-flicker": (make_micro_tick(), 1.450, 0.42),
        "beat4-pulse": (make_beat_pulse(0.60, 146.83, -0.14, 0.95), 2.000, 0.56),
        "beat6-pulse": (make_beat_pulse(0.55, 220.0, 0.12, 1.0), 3.000, 0.58),
        "dive-rush": (make_dive_rush(), 3.500, 0.88),
        "waveform-riser": (make_waveform_riser(), 4.250, 0.90),
        "flash-boom": (make_flash_boom(), 5.500, 1.00),
        "glyph-de": (make_krar_triad_ping(293.66, -0.38), 5.500, 0.70),
        "glyph-ma": (make_krar_triad_ping(369.99, 0.10), 5.625, 0.68),
        "glyph-q": (make_krar_triad_ping(440.00, 0.44), 5.750, 0.74),
        "ivory-1": (make_ivory_grain(880.00, -0.36), 6.000, 0.28),
        "ivory-2": (make_ivory_grain(987.77, -0.18), 6.0625, 0.26),
        "ivory-3": (make_ivory_grain(1174.66, 0.00), 6.125, 0.28),
        "ivory-4": (make_ivory_grain(1318.51, 0.18), 6.1875, 0.26),
        "ivory-5": (make_ivory_grain(1479.98, 0.36), 6.250, 0.30),
        "specular-sweep": (make_specular_sweep(), 7.600, 0.60),
        "on-air-ping": (make_on_air_ping(), 10.500, 0.52),
        "echo-swell": (make_beat_pulse(1.5, 293.66, -0.22, 0.65), 12.000, 0.42),
        "final-hit": (make_final_hit(), 14.000, 0.92),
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
    for _, (arr, at, g) in sfx.items():
        place_stereo(mix, arr * g * 0.78, at)

    v0, v1 = int(5.367 * SR), int(5.496 * SR)
    ramp = int(0.015 * SR)
    mix[v0 : v0 + ramp] *= np.linspace(1.0, 0.05, ramp)[:, None]
    mix[v0 + ramp : v1] *= 0.05

    freqs = np.fft.rfftfreq(N, 1 / SR)
    hpf = (freqs / 28.0) ** 4 / (1 + (freqs / 28.0) ** 4)
    clarity = 10 ** (1.5 * np.exp(-((np.log2(np.maximum(freqs, 10) / 1400.0)) ** 2) / 1.4) / 20.0)
    for ch in range(2):
        mix[:, ch] = np.fft.irfft(np.fft.rfft(mix[:, ch]) * hpf * clarity, N)

    lim_ceil = 0.805
    over = np.abs(mix) > lim_ceil
    if np.any(over):
        mix = np.where(over, np.sign(mix) * (lim_ceil + 0.02 * np.tanh((np.abs(mix) - lim_ceil) / 0.14)), mix)
        mix = np.clip(mix, -0.835, 0.835)

    end_ramp = int(0.010 * SR)
    mix[-end_ramp:] *= np.linspace(1.0, 0.0, end_ramp)[:, None]

    for subpath, arr in [("music/demaq-intro-theme.wav", music), ("mix/demaq-intro-mix.wav", mix)]:
        pcm = (np.clip(arr, -1, 1) * 32767).astype(np.int16)
        with wave.open(os.path.join(ROOT, subpath), "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    build_all()
