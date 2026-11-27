#!/usr/bin/env python3
"""Original, fully procedural audio for the Demaq Podcast Intro.

Everything is synthesized from scratch with numpy (no samples, no downloads),
so there are no third-party licensing concerns. Deterministic: fixed RNG seed.

Timeline (seconds, 30fps => frame = s*30). Keep in sync with src/timing.ts:
  0.00  low sub swell begins (camera powers on)
  0.45  lens whoosh / camera activate
  1.10  REC indicator beep
  1.85  hook impact
  2.00  whoosh -> montage, kick pattern starts (120 BPM)
  3.00  clapperboard clap
  4.00  microphone thump + riser peak build
  5.00  BRAND IMPACT (title reveal), metallic shimmer
  9.00  final impact, long tail to 12.0
"""
import os
import wave
import numpy as np

SR = 48000
DUR = 12.0
N = int(SR * DUR)
rng = np.random.default_rng(7)

ROOT = os.path.join(os.path.dirname(__file__), "..", "public", "assets", "audio")
os.makedirs(os.path.join(ROOT, "music"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "sfx"), exist_ok=True)


def t(d):
    return np.arange(int(SR * d)) / SR


def env_exp(d, decay):
    return np.exp(-t(d) * decay)


def sine(f, d, ph=0.0):
    return np.sin(2 * np.pi * f * t(d) + ph)


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    prev = 0.0
    for i in range(len(x)):  # simple 1-pole; short signals only
        prev = (1 - a) * x[i] + a * prev
        y[i] = prev
    return y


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
    if na:
        x[:na] *= np.linspace(0, 1, na)
    if nr:
        x[-nr:] *= np.linspace(1, 0, nr)
    return x


def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    m = min(len(x), len(buf) - i)
    buf[i:i + m] += x[:m] * gain


def noise(d):
    return rng.standard_normal(int(SR * d))


# ---------------------------------------------------------------- one-shots
def kick(d=0.35):
    tt = t(d)
    f = 45 + 110 * np.exp(-tt * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-tt * 9)
    click = fast_hp(noise(d), 2500) * np.exp(-tt * 120) * 0.25
    return fade(body + click, 0.001, 0.02)


def snare(d=0.22):
    tt = t(d)
    n = fast_bp(noise(d), 1500, 9000) * np.exp(-tt * 22)
    tone = np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 30) * 0.5
    return fade(n * 0.8 + tone, 0.001, 0.02)


def hat(d=0.06):
    return fade(fast_hp(noise(d), 7000) * np.exp(-t(d) * 70), 0.0005, 0.01) * 0.5


def impact(d=3.0, boom=38):
    """Cinematic hit: sub drop + noise burst + low rumble tail."""
    tt = t(d)
    f = boom + 70 * np.exp(-tt * 6)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 1.3)
    burst = fast_lp(noise(d), 4000) * np.exp(-tt * 9) * 0.9
    rumble = fast_lp(noise(d), 180) * np.exp(-tt * 1.6) * 1.2
    crack = fast_hp(noise(d), 3000) * np.exp(-tt * 50) * 0.5
    return fade(sub * 1.1 + burst + rumble + crack, 0.0008, 0.3)


def whoosh(d=0.6, f0=300, f1=6000, peak=0.5):
    tt = t(d)
    n = noise(d)
    out = np.zeros_like(n)
    # sweep via crossfading band-passed segments
    bands = np.geomspace(f0, f1, 14)
    shape = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.6
    for i, fc in enumerate(bands):
        band = fast_bp(n, fc * 0.7, fc * 1.4)
        centre = i / (len(bands) - 1)
        w = np.exp(-((tt / d - centre) ** 2) / 0.02)
        out += band * w
    return fade(out * shape * peak * 3.0, 0.01, 0.05)


def riser(d=1.2):
    tt = t(d)
    x = tt / d
    n = fast_hp(noise(d), 1200)
    f = 220 * (2 ** (x * 3.0))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35
    tone2 = np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.2
    return fade((n * 0.45 + tone + tone2) * x ** 2.2, 0.01, 0.005)


def beep(f=1760, d=0.12):
    tt = t(d)
    return fade(np.sin(2 * np.pi * f * tt) * 0.55 + np.sin(2 * np.pi * f * 2 * tt) * 0.1, 0.002, 0.02)


def clap(d=0.5):
    tt = t(d)
    snap = fast_bp(noise(d), 800, 7000) * np.exp(-tt * 55)
    wood = np.sin(2 * np.pi * 520 * tt) * np.exp(-tt * 60) * 0.6
    thud = np.sin(2 * np.pi * 110 * tt) * np.exp(-tt * 28) * 0.7
    return fade(snap * 1.1 + wood + thud, 0.0005, 0.05)


def mic_thump(d=0.45):
    tt = t(d)
    f = 70 + 40 * np.exp(-tt * 30)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 12)
    pop = fast_lp(noise(d), 600) * np.exp(-tt * 40) * 0.6
    return fade(body + pop, 0.001, 0.03)


def shimmer(d=2.2):
    """Metallic bell cluster for the gold title reveal."""
    tt = t(d)
    out = np.zeros_like(tt)
    for f, g, dc in [(1318, 1.0, 1.8), (1976, 0.7, 2.2), (2637, 0.6, 2.6), (3951, 0.45, 3.2), (5274, 0.3, 4.0), (7902, 0.2, 5.0)]:
        out += g * np.sin(2 * np.pi * f * tt + rng.uniform(0, 6.28)) * np.exp(-tt * dc)
    sweep = fast_hp(noise(d), 6000) * np.exp(-tt * 2.5) * 0.12
    return fade((out * 0.18 + sweep), 0.002, 0.3)


def lens_power(d=0.9):
    """Camera activation: servo whirr + short focus ratchet."""
    tt = t(d)
    f = 180 + 900 * (tt / d) ** 1.5
    servo = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 * np.sin(np.pi * np.clip(tt / d, 0, 1))
    ratchet = (np.sign(np.sin(2 * np.pi * 22 * tt)) > 0) * fast_hp(noise(d), 2000) * 0.15 * (tt > 0.5)
    return fade(servo + ratchet, 0.02, 0.1)


# ---------------------------------------------------------------- stereo helpers
def to_stereo(x, pan=0.0):
    l = np.sqrt((1 - pan) / 2 + 0.5 * (1 - abs(pan)) * 0)  # placeholder, replaced below
    ang = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(ang), x * np.sin(ang)], axis=1)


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
        "lens-power": stereo_widen(lens_power()),
        "rec-beep": stereo_widen(beep(), 8),
        "hook-impact": stereo_widen(impact(2.2, 42)),
        "whoosh-1": stereo_widen(whoosh(0.7, 250, 7000)),
        "clap": stereo_widen(clap(), 6),
        "mic-thump": stereo_widen(mic_thump(), 6),
        "riser": stereo_widen(riser(1.2), 18),
        "brand-impact": stereo_widen(impact(3.4, 36)),
        "metal-shimmer": stereo_widen(shimmer(), 22),
        "final-impact": stereo_widen(impact(3.0, 34)),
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
        for det in (-0.07, 0.0, 0.07):
            ff = f * 2 ** (det / 12)
            saw = 2 * ((tt * ff) % 1.0) - 1
            out += saw * 0.1
    out = fast_lp(out, 1400 * bright)
    return out


def pluck(m, d=0.5):
    tt = t(d)
    f = midi(m)
    saw = 2 * ((tt * f) % 1.0) - 1
    sq = np.sign(np.sin(2 * np.pi * f * tt))
    x = (saw * 0.6 + sq * 0.3) * np.exp(-tt * 8)
    return fade(fast_lp(x, 5200), 0.001, 0.02) * 0.5


def build_music():
    L = np.zeros(N)
    R = np.zeros(N)
    bpm = 120
    beat = 60 / bpm  # 0.5s

    def add(x, at, g=1.0, pan=0.0):
        ang = (pan + 1) * np.pi / 4
        place(L, x, at, g * np.cos(ang) * 1.414)
        place(R, x, at, g * np.sin(ang) * 1.414)

    # D minor world: Dm - Bb - C - Dm  (root notes D2, Bb1, C2, D2)
    # 0-2s : dark swell building from sub
    sub = sine(36.7, 2.2) * np.linspace(0, 1, int(SR * 2.2)) ** 2 * 0.5
    add(sub, 0.0, 0.8)
    add(fast_lp(noise(2.0), 500) * np.linspace(0, 1, int(SR * 2.0)) ** 3 * 0.25, 0.0, 1.0)

    # tension pad 0-5
    p1 = pad([50, 57, 62], 5.2, 0.6) * np.linspace(0.0, 1.0, int(SR * 5.2)) ** 1.5
    add(p1, 0.0, 0.5)

    # 2-5s : pulse - four-on-the-floor kick, offbeat hats, snare build
    for b in range(int(2.0 / beat), int(5.0 / beat)):
        at = b * beat
        add(kick(), at, 0.95)
        add(hat(), at + beat / 2, 0.5, pan=0.3)
    # sixteenth hats rising 3.5-5.0
    for k in range(int(3.5 / (beat / 4)), int(5.0 / (beat / 4))):
        at = k * beat / 4
        add(hat(), at, 0.15 + 0.35 * (at - 3.5) / 1.5, pan=-0.3)
    # snare roll accelerating 4.0-5.0
    at, gap = 4.0, 0.25
    while at < 4.98:
        add(snare(), at, 0.35 + 0.5 * (at - 4.0))
        gap = max(0.04, gap * 0.78)
        at += gap

    # bass line (square-ish sub) 2-5 on 8ths following Dm-Bb-C-Dm
    bass_roots = [38, 38, 34, 34, 36, 36, 38, 38]  # per half-bar across 2..6
    for i in range(int(2.0 / (beat / 2)), int(5.0 / (beat / 2))):
        at = i * beat / 2
        root = [38, 38, 34, 36][((i - 4) // 2) % 4]
        x = np.sin(2 * np.pi * midi(root) * t(0.22)) * np.exp(-t(0.22) * 6)
        add(fade(x, 0.002, 0.03), at, 0.5)

    # 5-9s : BRAND section - full groove, arps, brass-like stabs
    for b in range(int(5.0 / beat), int(9.0 / beat)):
        at = b * beat
        add(kick(), at, 1.0)
        if b % 2 == 1:
            add(snare(), at, 0.6)
        add(hat(), at + beat / 2, 0.45, pan=0.35)
        add(hat(0.04), at + beat / 4, 0.18, pan=-0.35)
        add(hat(0.04), at + 3 * beat / 4, 0.18, pan=-0.35)
    # driving 8th-note bass
    prog = [38, 34, 36, 38]  # D, Bb, C, D (one bar each = 2s)
    for i in range(int(5.0 / (beat / 2)), int(9.0 / (beat / 2))):
        at = i * beat / 2
        bar = min(int((at - 5.0) / 2.0), 3)
        root = prog[bar]
        x = (np.sin(2 * np.pi * midi(root) * t(0.24)) + 0.35 * np.sin(2 * np.pi * midi(root + 12) * t(0.24))) * np.exp(-t(0.24) * 5)
        add(fade(x, 0.002, 0.03), at, 0.55)
    # arpeggio in D minor pentatonic (D F G A C) - a nod to a modal, Ethiopian-adjacent colour
    scale = [62, 65, 67, 69, 72, 74, 77, 79]
    patt = [0, 2, 3, 5, 3, 2, 4, 6]
    for i in range(int(5.0 / (beat / 2)), int(9.0 / (beat / 2))):
        at = i * beat / 2
        m = scale[patt[i % len(patt)]] + [0, -2, -1, 0][min(int((at - 5.0) / 2.0), 3)]
        add(pluck(m, 0.4), at, 0.35, pan=-0.4 if i % 2 else 0.4)
    # chord stabs / pads per bar
    chords = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [50, 57, 62, 65]]
    for bar in range(4):
        at = 5.0 + bar * 2.0
        add(pad(chords[bar], 2.1, 1.6) * np.hanning(int(SR * 2.1)) ** 0.3, at, 0.55)

    # 9-12s : final hit chord, resolve and fade
    final = pad([38, 50, 57, 62, 65, 69], 3.0, 2.0)
    final *= np.exp(-t(3.0) * 0.55)
    add(final, 9.0, 0.9)
    add(sine(36.7, 3.0) * np.exp(-t(3.0) * 0.9) * 0.6, 9.0, 0.9)
    add(kick(0.5), 9.0, 1.0)
    # bell tail
    add(shimmer(2.2), 9.0, 0.35)

    # stereo width on bus (mid/side-ish via small haas)
    mid = (L + R) / 2
    side = (L - R) / 2 * 1.2
    L, R = mid + side, mid - side
    out = np.stack([L, R], axis=1)
    out = soft_limit(out, 1.25)
    # master fade out in the final 0.6s
    fo = int(SR * 0.6)
    out[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    out[: int(SR * 0.01)] *= np.linspace(0, 1, int(SR * 0.01))[:, None]
    write_wav(os.path.join(ROOT, "music", "demaq-intro-theme.wav"), out, 0.7)
    return out


# (sfx name, frame @30fps, gain). Frames mirror src/timing.ts EV; whooshes lead their visual by design.
EVENTS = [
    ("lens-power", 13, 0.55),
    ("rec-beep", 33, 0.45),
    ("hook-impact", 55, 0.8),
    ("whoosh-1", 52, 0.5),
    ("whoosh-1", 66, 0.4),
    ("clap", 90, 0.85),
    ("mic-thump", 120, 0.8),
    ("riser", 114, 0.6),
    ("brand-impact", 150, 0.95),
    ("metal-shimmer", 152, 0.7),
    ("final-impact", 270, 0.9),
]


def build_mix(music, sfx):
    mix = music.copy() * 0.8
    for name, frame, g in EVENTS:
        x = sfx[name]
        i = int(frame / 30 * SR)
        m = min(len(x), len(mix) - i)
        mix[i:i + m] += x[:m] * g * 0.55
    mix = soft_limit(mix, 1.1)
    # DC / sub rumble guard, then hard ceiling at -1 dBFS
    mix = mix - mix.mean(axis=0)
    mix = mix / max(np.max(np.abs(mix)), 1e-9) * 0.891
    os.makedirs(os.path.join(ROOT, "mix"), exist_ok=True)
    write_wav(os.path.join(ROOT, "mix", "demaq-intro-mix.wav"), mix, 0.891)
    return mix


if __name__ == "__main__":
    _sfx = build_sfx()
    _music = build_music()
    _mix = build_mix(_music, _sfx)
    print("peak dBFS:", 20 * np.log10(np.max(np.abs(_mix))))
    print("audio generated in", os.path.abspath(ROOT))
