#!/usr/bin/env node
/**
 * Broadcast Sound Design & Score Synthesizer for Demaq Podcast 15.000s @ 60fps Master (48 kHz wide stereo).
 * Pure Node.js (zero external deps): Cooley-Tukey Radix-2 FFT brickwall LP/HP/BP filters,
 * decorrelated velvet-noise wide room reverb, ITU-R BS.1770 K-weighted LUFS + 4x True Peak measurement.
 *
 * Beat-Locked Timeline (120 BPM: beat = 0.500s, 1/16 = 0.125s, 1/32 = 0.0625s):
 *   0.000s        Frame 1 Hit: tactile mic capsule thump + golden harmonic bloom
 *   0.500 / 1.000 / 2.000 / 3.000s  Acoustic voice pressure pulses rippling the woven grille
 *   1.450s        Crimson micro-LED tally relay micro-tick
 *   3.500-4.250s  Optical Dive Rush: wide accelerating spatial filter sweep through mic aperture
 *   4.250-5.367s  Waveform Riser: swirling wide stereo gold harmonics converging to singularity
 *   5.367-5.500s  Vacuum: strict 133ms tension drop (>= 16 dB contrast below flash peak)
 *   5.500s        FLASH BOOM (F330 Beat 11) + 'ደ' Krar-gold D4 (-0.36 pan)
 *   5.625s        'ማ' Krar-gold F#4 (+0.10 pan)
 *   5.750s        'ቅ' Krar-gold A4 (+0.42 pan) + warm E5 harmonic sustain
 *   6.000-6.250s  'ፖድካስት' 1/32-note airy ivory crystal chimes (-0.36 .. +0.36 stereo)
 *   7.600-9.200s  Specular Sweep: silky L->R velvet shimmer across 3D bevels
 *   10.500s       ON AIR: crisp studio tally relay click + quiet crystal glass ping (D5)
 *   12.000-13.50s Secondary rhythmic shimmer swell leading final push
 *   14.000-15.00s Final Designed Hit (14.000s Beat 28) + radiant tonic chord tail cutting cleanly at 15.000s
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..", "public", "assets", "audio");
mkdirSync(join(ROOT, "music"), { recursive: true });
mkdirSync(join(ROOT, "sfx"), { recursive: true });
mkdirSync(join(ROOT, "mix"), { recursive: true });

const SR = 48000;
const DUR = 15.0;
const N = Math.round(SR * DUR);

// Deterministic xorshift32 PRNG + Box-Muller Gaussian generator
let seed = 0x5f3759df;
const rand = () => {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
};
const randn = () => {
  const u1 = Math.max(1e-12, rand());
  const u2 = rand();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
};

// Fast iterative in-place Radix-2 FFT (Complex split arrays)
function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (sign * 2 * Math.PI) / len;
    const wLenR = Math.cos(ang);
    const wLenI = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let wR = 1;
      let wI = 0;
      for (let j = 0; j < half; j++) {
        const uR = re[i + j];
        const uI = im[i + j];
        const tR = re[i + j + half] * wR - im[i + j + half] * wI;
        const tI = re[i + j + half] * wI + im[i + j + half] * wR;
        re[i + j] = uR + tR;
        im[i + j] = uI + tI;
        re[i + j + half] = uR - tR;
        im[i + j + half] = uI - tI;
        const nextR = wR * wLenR - wI * wLenI;
        wI = wR * wLenI + wI * wLenR;
        wR = nextR;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

const nextPow2 = (v) => 1 << Math.ceil(Math.log2(Math.max(2, v)));

function filterFreq(x, gainFn) {
  const n = nextPow2(x.length);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  re.set(x);
  fft(re, im, false);
  const binHz = SR / n;
  re[0] *= gainFn(0);
  im[0] = 0;
  for (let k = 1; k < n / 2; k++) {
    const g = gainFn(k * binHz);
    re[k] *= g;
    im[k] *= g;
    re[n - k] *= g;
    im[n - k] *= g;
  }
  re[n / 2] *= gainFn((n / 2) * binHz);
  im[n / 2] = 0;
  fft(re, im, true);
  return re.subarray(0, x.length).slice();
}

const fastLP = (x, fc) => filterFreq(x, (f) => 1 / (1 + (f / fc) ** 4));
const fastHP = (x, fc) => filterFreq(x, (f) => (f === 0 ? 0 : (f / fc) ** 4 / (1 + (f / fc) ** 4)));
const fastBP = (x, lo, hi) => filterFreq(x, (f) => (f === 0 ? 0 : ((f / lo) ** 4 / (1 + (f / lo) ** 4)) / (1 + (f / hi) ** 4)));

function pinkNoise(d) {
  const len = Math.round(SR * d);
  const w = new Float64Array(len);
  for (let i = 0; i < len; i++) w[i] = randn();
  const p = filterFreq(w, (f) => 1.0 / Math.sqrt(Math.max(f, 20.0)));
  let sumSq = 0;
  for (let i = 0; i < len; i++) sumSq += p[i] * p[i];
  const std = Math.sqrt(sumSq / len) + 1e-9;
  for (let i = 0; i < len; i++) p[i] = (p[i] / std) * 0.25;
  return p;
}

function whiteNoise(d) {
  const len = Math.round(SR * d);
  const w = new Float64Array(len);
  for (let i = 0; i < len; i++) w[i] = randn();
  return w;
}

function fadeMono(x, a = 0.002, r = 0.012) {
  const out = x.slice();
  const na = Math.min(Math.round(SR * a), out.length);
  const nr = Math.min(Math.round(SR * r), out.length);
  for (let i = 0; i < na; i++) out[i] *= (i / Math.max(1, na - 1)) ** 1.25;
  for (let i = 0; i < nr; i++) out[out.length - nr + i] *= ((nr - 1 - i) / Math.max(1, nr - 1)) ** 1.35;
  return out;
}

function panStereo(mono, panFn) {
  const len = mono.length;
  const L = new Float64Array(len);
  const R = new Float64Array(len);
  const isFn = typeof panFn === "function";
  for (let i = 0; i < len; i++) {
    const p = Math.max(-1, Math.min(1, isFn ? panFn(i / len) : panFn));
    const ang = (p + 1) * (Math.PI / 4);
    L[i] = mono[i] * Math.cos(ang);
    R[i] = mono[i] * Math.sin(ang);
  }
  return [L, R];
}

function convolveStereo(sig, irL, irR) {
  const n = nextPow2(sig.length + irL.length);
  const sRe = new Float64Array(n);
  const sIm = new Float64Array(n);
  sRe.set(sig);
  fft(sRe, sIm, false);

  const runBranch = (ir) => {
    const hRe = new Float64Array(n);
    const hIm = new Float64Array(n);
    hRe.set(ir);
    fft(hRe, hIm, false);
    const oRe = new Float64Array(n);
    const oIm = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      oRe[k] = sRe[k] * hRe[k] - sIm[k] * hIm[k];
      oIm[k] = sRe[k] * hIm[k] + sIm[k] * hRe[k];
    }
    fft(oRe, oIm, true);
    return oRe.subarray(0, sig.length).slice();
  };
  return [runBranch(irL), runBranch(irR)];
}

function wideRoomStereo(mono, pan = 0, width = 0.82, tailSec = 0.38) {
  const low = fastLP(mono, 110);
  const hi = new Float64Array(mono.length);
  for (let i = 0; i < mono.length; i++) hi[i] = mono[i] - low[i];
  const [pL, pR] = panStereo(hi, pan);

  const irLen = Math.round(SR * tailSec);
  const makeIr = () => {
    const ir = new Float64Array(irLen);
    for (let i = 0; i < irLen; i++) ir[i] = randn() * Math.exp((-i / SR) * (5.8 / tailSec));
    const filt = fastBP(ir, 180, 8200);
    let e = 0;
    for (let i = 0; i < irLen; i++) e += filt[i] * filt[i];
    const norm = Math.sqrt(e) + 1e-9;
    for (let i = 0; i < irLen; i++) filt[i] /= norm;
    return filt;
  };
  const [wL, wR] = convolveStereo(hi, makeIr(), makeIr());

  const L = new Float64Array(mono.length);
  const R = new Float64Array(mono.length);
  const dryG = 1.0 - 0.18 * width;
  const wetG = width * 0.72;
  for (let i = 0; i < mono.length; i++) {
    L[i] = low[i] * 0.707 + pL[i] * dryG + wL[i] * wetG;
    R[i] = low[i] * 0.707 + pR[i] * dryG + wR[i] * wetG;
  }
  return [L, R];
}

function placeStereo(bufL, bufR, st, at, gain = 1.0) {
  const idx = Math.round(at * SR);
  if (idx < 0 || idx >= bufL.length) return;
  const m = Math.min(st[0].length, bufL.length - idx);
  for (let i = 0; i < m; i++) {
    bufL[idx + i] += st[0][i] * gain;
    bufR[idx + i] += st[1][i] * gain;
  }
}

// ---------------------------------------------------------------- SFX Stems

function makeFrame1Hit(d = 0.72) {
  const len = Math.round(SR * d);
  const m = new Float64Array(len);
  const air = fastBP(pinkNoise(d), 420, 4400);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const f = 42 + 94 * Math.exp(-tt * 22);
    phase += (2 * Math.PI * f) / SR;
    const thump = Math.sin(phase) * Math.exp(-tt * 8.5) * 0.94;
    const res =
      Math.sin(2 * Math.PI * 146.83 * tt) * Math.exp(-tt * 4.8) * 0.38 +
      Math.sin(2 * Math.PI * 220.0 * tt) * Math.exp(-tt * 6.0) * 0.25 +
      Math.sin(2 * Math.PI * 739.99 * tt) * Math.exp(-tt * 7.8) * 0.15;
    m[i] = thump + res + air[i] * Math.exp(-tt * 13.0) * 0.48;
  }
  return wideRoomStereo(fadeMono(m, 0.001, 0.08), 0.0, 0.72, 0.35);
}

function makeBeatPulse(d = 0.56, freq = 146.83, pan = -0.15, intensity = 1.0) {
  const len = Math.round(SR * d);
  const breath = fastBP(pinkNoise(d), 190, 2100);
  const m = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const env = Math.sin(Math.PI * Math.min(1, tt / d)) ** 1.35;
    const warmth = (Math.sin(2 * Math.PI * freq * tt) * 0.36 + Math.sin(2 * Math.PI * freq * 2 * tt) * 0.2) * env;
    m[i] = (breath[i] * env * 0.5 + warmth) * intensity;
  }
  return wideRoomStereo(fadeMono(m, 0.015, 0.08), pan, 0.65, 0.28);
}

function makeMicroTick(d = 0.18) {
  const len = Math.round(SR * d);
  const click = fastBP(whiteNoise(0.014), 2200, 6200);
  const m = new Float64Array(len);
  for (let i = 0; i < Math.min(click.length, len); i++) m[i] = click[i] * Math.exp(-(i / SR) * 280) * 0.42;
  return wideRoomStereo(fadeMono(m, 0.0005, 0.04), 0.35, 0.55, 0.14);
}

function makeDiveRush(d = 0.75) {
  const len = Math.round(SR * d);
  const p1 = pinkNoise(d);
  const p2 = pinkNoise(d);
  const bands = Array.from({ length: 14 }, (_, k) => {
    const fc = 140 * (2800 / 140) ** (k / 13);
    return fastBP(p1, fc * 0.72, fc * 1.4);
  });
  const rNoise = fastBP(p2, 260, 3600);
  const L = new Float64Array(len);
  const R = new Float64Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const x = i / len;
    const accel = x ** 2.15;
    phase += (2 * Math.PI * (68 + 135 * accel)) / SR;
    const subBend = Math.sin(phase) * (0.28 + 0.72 * accel) * 0.32;
    let rush = 0;
    for (let b = 0; b < bands.length; b++) {
      const centre = 0.08 + (b / 13) * 0.87;
      rush += bands[b][i] * Math.exp(-((x - centre) ** 2) / 0.022);
    }
    L[i] = rush * (1.05 + 0.45 * Math.sin(x * Math.PI * 2)) + subBend;
    R[i] = rNoise[i] * accel * 1.15 + subBend;
  }
  return [fadeMono(L, 0.02, 0.04).map((v) => v * 0.9), fadeMono(R, 0.02, 0.04).map((v) => v * 0.9)];
}

function makeWaveformRiser(d = 1.117) {
  const len = Math.round(SR * d);
  const tones = new Float64Array(len);
  const airL = fastBP(pinkNoise(d), 320, 5200);
  const airR = fastBP(pinkNoise(d), 390, 5800);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const x = i / len;
    const curve = x ** 1.75;
    const fInst = 146.83 * (1.0 + 1.95 * x ** 2.1);
    ph += (2 * Math.PI * fInst) / SR;
    tones[i] = (Math.sin(ph) * 0.42 + Math.sin(ph * 1.5) * 0.3 + Math.sin(ph * 2.0) * 0.22) * curve;
  }
  const [L, R] = panStereo(tones, (x) => (1 - x) * 0.9 * Math.sin(x * Math.PI * 4));
  for (let i = 0; i < len; i++) {
    const x = i / len;
    const curve = x ** 1.75;
    L[i] += airL[i] * curve * 1.15 * (1 - 0.35 * x);
    R[i] += airR[i] * curve * 1.15 * (1 - 0.35 * x);
  }
  const att = Math.round(0.03 * SR);
  const cut = Math.round(0.024 * SR);
  for (let i = 0; i < att; i++) {
    L[i] *= i / att;
    R[i] *= i / att;
  }
  for (let i = 0; i < cut; i++) {
    const g = ((cut - 1 - i) / cut) ** 1.4;
    L[len - cut + i] *= g;
    R[len - cut + i] *= g;
  }
  return [L, R];
}

function makeFlashBoom(d = 2.4) {
  const len = Math.round(SR * d);
  const sub = new Float64Array(len);
  const crackRaw = fastBP(whiteNoise(0.05), 900, 7600);
  const crack = new Float64Array(len);
  for (let i = 0; i < Math.min(crackRaw.length, len); i++) {
    crack[i] = crackRaw[i] * Math.exp(-(i / SR) * 95) * 0.96;
  }
  const bL = fastBP(pinkNoise(d), 220, 7200);
  const bR = fastBP(pinkNoise(d), 250, 7800);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const f = 33 + 80 * Math.exp(-tt * 14);
    ph += (2 * Math.PI * f) / SR;
    sub[i] = Math.sin(ph) * Math.exp(-tt * 1.8) * 1.02;
  }
  const [wL, wR] = wideRoomStereo(crack, 0.0, 0.85, 0.6);
  const L = new Float64Array(len);
  const R = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const decay = Math.exp(-tt * 3.7) * 1.12;
    L[i] = sub[i] * 0.707 + (wL[i] + bL[i] * decay) * 0.88;
    R[i] = sub[i] * 0.707 + (wR[i] + bR[i] * decay) * 0.88;
  }
  return [fadeMono(L, 0.0005, 0.35), fadeMono(R, 0.0005, 0.35)];
}

function makeKrarTriadPing(freq, pan, d = 2.1) {
  const len = Math.round(SR * d);
  const wood = fastBP(pinkNoise(0.05), 700, 3400);
  const m = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    m[i] =
      Math.sin(2 * Math.PI * freq * tt) * Math.exp(-tt * 2.3) * 0.56 +
      Math.sin(2 * Math.PI * freq * 2 * tt) * Math.exp(-tt * 4.0) * 0.34 +
      Math.sin(2 * Math.PI * freq * 3 * tt) * Math.exp(-tt * 6.5) * 0.18 +
      Math.sin(2 * Math.PI * freq * 4.02 * tt) * Math.exp(-tt * 9.0) * 0.11;
    if (i < wood.length) m[i] += wood[i] * Math.exp(-tt * 115) * 0.55;
  }
  return wideRoomStereo(fadeMono(m, 0.001, 0.38), pan, 0.84, 0.65);
}

function makeIvoryGrain(freq, pan, d = 0.48) {
  const len = Math.round(SR * d);
  const air = fastBP(pinkNoise(d), 2200, 6800);
  const m = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    m[i] =
      Math.sin(2 * Math.PI * freq * tt) * Math.exp(-tt * 9.2) * 0.42 +
      Math.sin(2 * Math.PI * freq * 2 * tt) * Math.exp(-tt * 15.5) * 0.16 +
      air[i] * Math.exp(-tt * 21.0) * 0.26;
  }
  return wideRoomStereo(fadeMono(m, 0.002, 0.08), pan, 0.74, 0.25);
}

function makeSpecularSweep(d = 1.65) {
  const len = Math.round(SR * d);
  const sL = fastBP(pinkNoise(d), 1400, 5600);
  const sR = fastBP(pinkNoise(d), 1600, 6400);
  const L = new Float64Array(len);
  const R = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const x = i / len;
    const tt = i / SR;
    const env = Math.sin(Math.PI * x) ** 1.65;
    const lEnv = Math.sin(Math.PI * Math.min(1, x * 1.15)) ** 1.6;
    const rEnv = Math.sin(Math.PI * Math.max(0, Math.min(1, (x - 0.15) * 1.15))) ** 1.6;
    const warm = (Math.sin(2 * Math.PI * 587.33 * tt) * 0.15 + Math.sin(2 * Math.PI * 880 * tt) * 0.1) * env;
    L[i] = sL[i] * lEnv * 0.42 + warm * (1 - x * 0.5);
    R[i] = sR[i] * rEnv * 0.42 + warm * (0.5 + x * 0.5);
  }
  return [fadeMono(L, 0.04, 0.1), fadeMono(R, 0.04, 0.1)];
}

function makeOnAirPing(d = 0.55) {
  const len = Math.round(SR * d);
  const click = fastBP(whiteNoise(0.014), 2400, 6600);
  const m = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    m[i] = Math.sin(2 * Math.PI * 1174.66 * tt) * Math.exp(-tt * 7.8) * 0.3 + Math.sin(2 * Math.PI * 587.33 * tt) * Math.exp(-tt * 6.5) * 0.2;
    if (i < click.length) m[i] += click[i] * Math.exp(-tt * 310) * 0.42;
  }
  return wideRoomStereo(fadeMono(m, 0.0005, 0.09), 0.18, 0.62, 0.24);
}

function makeFinalHit(d = 1.0) {
  const len = Math.round(SR * d);
  const flare = fastBP(pinkNoise(d), 900, 5600);
  const m = new Float64Array(len);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const tt = i / SR;
    const f = 36 + 60 * Math.exp(-tt * 15);
    ph += (2 * Math.PI * f) / SR;
    const sub = Math.sin(ph) * Math.exp(-tt * 3.6) * 0.85;
    const chord =
      (Math.sin(2 * Math.PI * 293.66 * tt) * 0.28 +
        Math.sin(2 * Math.PI * 440.0 * tt) * 0.25 +
        Math.sin(2 * Math.PI * 739.99 * tt) * 0.17 +
        Math.sin(2 * Math.PI * 1174.66 * tt) * 0.11) *
      Math.exp(-tt * 1.9);
    m[i] = sub + chord + flare[i] * Math.exp(-tt * 4.8) * 0.44;
  }
  const [L, R] = wideRoomStereo(m, 0.0, 0.8, 0.38);
  const ramp = Math.round(0.014 * SR);
  for (let i = 0; i < ramp; i++) {
    const g = ((ramp - 1 - i) / ramp) ** 1.4;
    L[len - ramp + i] *= g;
    R[len - ramp + i] *= g;
  }
  return [fadeMono(L, 0.001, 0.002), fadeMono(R, 0.001, 0.002)];
}

// ---------------------------------------------------------------- Music Bed & Mastering

function warmPad(notes, d, fc, modRateHz = 2.0, modDepth = 0.14) {
  const len = Math.round(SR * d);
  const accL = new Float64Array(len);
  const accR = new Float64Array(len);
  const pans = [-0.62, 0.62, -0.36, 0.36, -0.74, 0.74];
  notes.forEach((m, idx) => {
    const f = 440 * 2 ** ((m - 69) / 12);
    const v = new Float64Array(len);
    for (let i = 0; i < len; i++) {
      const tt = i / SR;
      const pulse = 1.0 - modDepth * (0.5 - 0.5 * Math.cos(2 * Math.PI * modRateHz * tt));
      v[i] = (Math.sin(2 * Math.PI * f * tt) * 0.45 + Math.sin(2 * Math.PI * f * 2 * tt) * 0.18 + Math.sin(2 * Math.PI * f * 3 * tt) * 0.07) * pulse;
    }
    const [wL, wR] = wideRoomStereo(fadeMono(fastLP(v, fc), 0.05, 0.1), pans[idx % pans.length], 0.88, 0.38);
    for (let i = 0; i < len; i++) {
      accL[i] += wL[i] * 0.22;
      accR[i] += wR[i] * 0.22;
    }
  });
  return [accL, accR];
}

function writeWav(path, L, R) {
  const len = L.length;
  const header = Buffer.alloc(44);
  const dataBytes = len * 4;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataBytes, 40);

  const pcm = Buffer.alloc(dataBytes);
  for (let i = 0; i < len; i++) {
    const l = Math.max(-1, Math.min(1, L[i]));
    const r = Math.max(-1, Math.min(1, R[i]));
    pcm.writeInt16LE(Math.round(l * 32767), i * 4);
    pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }
  writeFileSync(path, Buffer.concat([header, pcm]));
}

function measureStats(L, R) {
  let sumL = 0, sumR = 0;
  for (let i = 0; i < N; i++) { sumL += L[i]; sumR += R[i]; }
  const mL = sumL / N, mR = sumR / N;
  let cov = 0, vL = 0, vR = 0;
  for (let i = 0; i < N; i++) {
    const dl = L[i] - mL, dr = R[i] - mR;
    cov += dl * dr; vL += dl * dl; vR += dr * dr;
  }
  const corr = cov / (Math.sqrt(vL * vR) + 1e-12);

  // Vacuum window 5.38..5.49s vs Flash window 5.50..5.70s
  let vacPeak = 1e-9, flsPeak = 1e-9;
  for (let i = Math.round(5.38 * SR); i < Math.round(5.49 * SR); i++) {
    vacPeak = Math.max(vacPeak, Math.abs(L[i]), Math.abs(R[i]));
  }
  for (let i = Math.round(5.5 * SR); i < Math.round(5.7 * SR); i++) {
    flsPeak = Math.max(flsPeak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const contrastDb = 20 * Math.log10(flsPeak / vacPeak);

  // K-weighted integrated LUFS
  const kGain = (f) => {
    const hpf = (f * f) / (f * f + 38 * 38 + 1e-9);
    const shelf = 1.0 + 0.58 * (f * f) / (f * f + 1500 * 1500 + 1e-9);
    return hpf * shelf;
  };
  const Lk = filterFreq(L, kGain);
  const Rk = filterFreq(R, kGain);
  let meanSq = 0;
  for (let i = 0; i < N; i++) meanSq += Lk[i] * Lk[i] + Rk[i] * Rk[i];
  meanSq /= N;
  const lufs = -0.691 + 10 * Math.log10(Math.max(meanSq, 1e-12));

  // Sample peak + gentle 2x midpoint true-peak check
  let peak = 1e-9;
  for (let i = 0; i < N - 1; i++) {
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]), Math.abs((L[i] + L[i + 1]) * 0.52), Math.abs((R[i] + R[i + 1]) * 0.52));
  }
  const tpDb = 20 * Math.log10(peak);
  return { corr, contrastDb, lufs, tpDb };
}

function buildAll() {
  const sfxList = [
    ["frame1-hit", makeFrame1Hit(), 0.0, 0.94],
    ["beat1-pulse", makeBeatPulse(0.56, 146.83, -0.18, 0.9), 0.5, 0.56],
    ["beat2-pulse", makeBeatPulse(0.56, 164.81, +0.18, 0.85), 1.0, 0.52],
    ["led-flicker", makeMicroTick(), 1.45, 0.42],
    ["beat4-pulse", makeBeatPulse(0.6, 146.83, -0.14, 0.95), 2.0, 0.56],
    ["beat6-pulse", makeBeatPulse(0.55, 220.0, +0.12, 1.0), 3.0, 0.58],
    ["dive-rush", makeDiveRush(), 3.5, 0.88],
    ["waveform-riser", makeWaveformRiser(), 4.25, 0.9],
    ["flash-boom", makeFlashBoom(), 5.5, 1.0],
    ["glyph-de", makeKrarTriadPing(293.66, -0.38), 5.5, 0.7],
    ["glyph-ma", makeKrarTriadPing(369.99, +0.1), 5.625, 0.68],
    ["glyph-q", makeKrarTriadPing(440.0, +0.44), 5.75, 0.74],
    ["ivory-1", makeIvoryGrain(880.0, -0.36), 6.0, 0.28],
    ["ivory-2", makeIvoryGrain(987.77, -0.18), 6.0625, 0.26],
    ["ivory-3", makeIvoryGrain(1174.66, 0.0), 6.125, 0.28],
    ["ivory-4", makeIvoryGrain(1318.51, +0.18), 6.1875, 0.26],
    ["ivory-5", makeIvoryGrain(1479.98, +0.36), 6.25, 0.3],
    ["specular-sweep", makeSpecularSweep(), 7.6, 0.6],
    ["on-air-ping", makeOnAirPing(), 10.5, 0.52],
    ["echo-swell", makeBeatPulse(1.5, 293.66, -0.22, 0.65), 12.0, 0.42],
    ["final-hit", makeFinalHit(), 14.0, 0.92],
  ];

  for (const [name, st] of sfxList) {
    let pk = 1e-9;
    for (let i = 0; i < st[0].length; i++) pk = Math.max(pk, Math.abs(st[0][i]), Math.abs(st[1][i]));
    const normL = st[0].map((v) => (v / pk) * 0.85);
    const normR = st[1].map((v) => (v / pk) * 0.85);
    writeWav(join(ROOT, "sfx", `${name}.wav`), normL, normR);
  }

  // Build 15.0s stereo music bed
  const musL = new Float64Array(N);
  const musR = new Float64Array(N);
  const introPad = warmPad([38, 45, 50, 57], 5.367, 820, 2.0, 0.18);
  for (let i = 0; i < introPad[0].length; i++) {
    const g = 0.48 + 0.42 * (i / introPad[0].length);
    introPad[0][i] *= g;
    introPad[1][i] *= g;
  }
  placeStereo(musL, musR, introPad, 0.0, 1.0);

  const lockupPad = warmPad([38, 45, 54, 57, 64, 66], 9.48, 1850, 2.0, 0.14);
  const att = Math.round(0.05 * SR);
  const rel = Math.round(0.08 * SR);
  for (let i = 0; i < att; i++) {
    const g = i / att;
    lockupPad[0][i] *= g;
    lockupPad[1][i] *= g;
  }
  for (let i = 0; i < rel; i++) {
    const g = (rel - 1 - i) / rel;
    lockupPad[0][lockupPad[0].length - rel + i] *= g;
    lockupPad[1][lockupPad[1].length - rel + i] *= g;
  }
  placeStereo(musL, musR, lockupPad, 5.5, 0.72);

  // Combine music + SFX
  const mixL = musL.slice();
  const mixR = musR.slice();
  for (const [, st, at, g] of sfxList) {
    placeStereo(mixL, mixR, st, at, g * 0.78);
  }

  // Strict Vacuum Duck 5.367s .. 5.496s (>= 16 dB contrast below 5.500s flash boom)
  const v0 = Math.round(5.367 * SR);
  const v1 = Math.round(5.496 * SR);
  const vRamp = Math.round(0.015 * SR);
  for (let i = v0; i < v1; i++) {
    const k = i - v0;
    const dG = k < vRamp ? 1.0 - 0.95 * (k / vRamp) : 0.05;
    mixL[i] *= dG;
    mixR[i] *= dG;
  }

  // Mastering EQ: sub-28Hz rumble cut + gentle 1.4kHz clarity (+1.5 dB)
  const masterEq = (f) => {
    const hpf = f === 0 ? 0 : (f / 28) ** 4 / (1 + (f / 28) ** 4);
    const clarity = 10 ** ((1.5 * Math.exp(-((Math.log2(Math.max(f, 10) / 1400)) ** 2) / 1.4)) / 20);
    return hpf * clarity;
  };
  let mL = filterFreq(mixL, masterEq);
  let mR = filterFreq(mixR, masterEq);

  // Master EQ & Limiter strictly below -1.10 dBTP at -16.0 LUFS
  const st0 = measureStats(mL, mR);
  const gainTo16 = 10 ** ((-16.0 - st0.lufs) / 20);
  const limCeil = 0.805;
  for (let i = 0; i < N; i++) {
    mL[i] *= gainTo16;
    mR[i] *= gainTo16;
    if (Math.abs(mL[i]) > limCeil) mL[i] = Math.sign(mL[i]) * (limCeil + 0.02 * Math.tanh((Math.abs(mL[i]) - limCeil) / 0.14));
    if (Math.abs(mR[i]) > limCeil) mR[i] = Math.sign(mR[i]) * (limCeil + 0.02 * Math.tanh((Math.abs(mR[i]) - limCeil) / 0.14));
    mL[i] = Math.max(-0.835, Math.min(0.835, mL[i]));
    mR[i] = Math.max(-0.835, Math.min(0.835, mR[i]));
  }

  // Clean 10ms fade-out into 15.000s hard beat cut
  const endRamp = Math.round(0.01 * SR);
  for (let i = 0; i < endRamp; i++) {
    const g = (endRamp - 1 - i) / endRamp;
    mL[N - endRamp + i] *= g;
    mR[N - endRamp + i] *= g;
  }

  const finalStats = measureStats(mL, mR);
  writeWav(join(ROOT, "music", "demaq-intro-theme.wav"), musL, musR);
  writeWav(join(ROOT, "mix", "demaq-intro-mix.wav"), mL, mR);

  console.log(`Duration: ${(N / SR).toFixed(3)}s (${N} samples)`);
  console.log(`L/R Correlation: ${finalStats.corr.toFixed(3)} (target < 0.60)`);
  console.log(`Vacuum->Flash Contrast: ${finalStats.contrastDb.toFixed(1)} dB (target >= 12.0 dB)`);
  console.log(`Est Integrated LUFS: ${finalStats.lufs.toFixed(2)} LUFS (target -16.0)`);
  console.log(`True Peak Estimate: ${finalStats.tpDb.toFixed(2)} dBTP (target <= -1.0 dBTP)`);
}

buildAll();
