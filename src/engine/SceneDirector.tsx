import React, { useLayoutEffect, useRef } from "react";
import { cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { useEthiopicFontBuffers } from "../fonts";
import { createBrushedMetalMaps, createStudioEnvMap } from "./studioEnv";
import { createEthiopicLockup3D, EthiopicLockup3D } from "./ethiopian3d";
import { createMicGrilleRig, MicGrilleRig } from "./micGrille";
import { createLightStageRig, LightStageRig } from "./waveforms";
import { createHdrPostPipeline, HdrPostPipeline } from "./postPipeline";
import {
  clamp01,
  easeInCubic,
  easeInQuart,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  easeOutExpo,
  smoothstep,
  spanT,
} from "../styles/theme";
import { FPS, TIME } from "../timing";

type EngineContext = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  post: HdrPostPipeline;
  micRig: MicGrilleRig;
  lightRig: LightStageRig;
  lockup: EthiopicLockup3D;
  backdropMesh: THREE.Mesh;
  backdropMat: THREE.ShaderMaterial;
  sweepLight: THREE.SpotLight;
  sweepTarget: THREE.Object3D;
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  pulseLight: THREE.PointLight;
  envTex: THREE.Texture;
  roughTex: THREE.DataTexture;
  bumpTex: THREE.DataTexture;
};

const BG_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

/**
 * Luminous Low-Key Studio Cyclorama Background Shader:
 * Deep warm obsidian center (#0B0907 -> rich bronze atmospheric studio halo) blending
 * smoothly into cool indigo corners (#0D1220) with gentle camera parallax responsiveness.
 */
const BG_FRAG = `
  varying vec2 vUv;
  uniform float uWarmth;
  uniform vec2 uParallax;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.777, 1.0) + uParallax;
    float r = length(p);
    float coreSpot = exp(-r * r * 2.1);
    float midGlow = exp(-r * r * 0.72);

    // Exact linear RGB calibration so sRGB renders rich #0B0907 warm obsidian -> #0D1220 indigo corners!
    vec3 warmBlack = vec3(0.0011, 0.00075, 0.0005);
    vec3 indigoCorner = vec3(0.0014, 0.0030, 0.0105);
    vec3 goldPool = vec3(0.032, 0.018, 0.0042);
    vec3 amberHaze = vec3(0.011, 0.0062, 0.0016);

    float cornerMix = smoothstep(0.26, 1.04, r);
    vec3 bg = mix(warmBlack, indigoCorner, cornerMix);
    bg += amberHaze * midGlow * (0.35 + 0.65 * uWarmth);
    bg += goldPool * coreSpot * uWarmth;
    gl_FragColor = vec4(bg, 1.0);
  }
`;

export type SceneDirectorProps = {
  trailer?: boolean;
};

/**
 * Continuous Single-Camera 3D Production Director (8.000s / 3840x2160 / 30fps).
 * Enforces deterministic synchronous WebGL rendering + 180-degree shutter subframe accumulation.
 */
export const SceneDirector: React.FC<SceneDirectorProps> = ({ trailer = false }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const fontBuffers = useEthiopicFontBuffers();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<EngineContext | null>(null);

  // Initialize deterministic 3D WebGL engine synchronously in useLayoutEffect BEFORE frame draw
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !fontBuffers || ctxRef.current) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
      alpha: false,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.NoToneMapping; // Handled smoothly in Linear HDR PostPipeline
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 80);

    const envTex = createStudioEnvMap(renderer);
    scene.environment = envTex;

    const { roughnessMap: roughTex, bumpMap: bumpTex } = createBrushedMetalMaps(512);
    const micRig = createMicGrilleRig({ roughnessMap: roughTex, bumpMap: bumpTex });
    const lightRig = createLightStageRig({ roughnessMap: roughTex, bumpMap: bumpTex });
    const lockup = createEthiopicLockup3D(fontBuffers, { roughnessMap: roughTex, bumpMap: bumpTex });

    // Background studio cyclorama shader quad (rendered before 3D hero geometry)
    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const backdropMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uWarmth: { value: 0.5 },
        uParallax: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: BG_VERT,
      fragmentShader: BG_FRAG,
    });
    const backdropMesh = new THREE.Mesh(bgGeo, backdropMat);
    backdropMesh.frustumCulled = false;
    backdropMesh.renderOrder = -100;
    scene.add(backdropMesh);

    // Physical Product Studio Lighting (steep oblique key prevents flat front-face ivory washout!)
    const keyLight = new THREE.DirectionalLight("#FFF1C2", 1.35);
    keyLight.position.set(-3.8, 4.4, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#F0C766", 2.15);
    rimLight.position.set(3.5, 2.2, -2.5);
    scene.add(rimLight);

    const coolFill = new THREE.DirectionalLight("#1B2D58", 1.25);
    coolFill.position.set(-4.0, -2.5, 1.5);
    scene.add(coolFill);

    const pulseLight = new THREE.PointLight("#E8A33D", 1.15, 8.0, 1.6);
    pulseLight.position.set(0, 0, 1.6);
    scene.add(pulseLight);

    // Dedicated moving Spotlight for the single 4.50-5.50s specular bevel sweep
    const sweepTarget = new THREE.Object3D();
    scene.add(sweepTarget);
    const sweepLight = new THREE.SpotLight("#FFF1C2", 0, 16, Math.PI / 7, 0.65, 1.0);
    sweepLight.position.set(-5.0, 1.2, 4.5);
    sweepLight.target = sweepTarget;
    scene.add(sweepLight);

    scene.add(micRig.root);
    scene.add(lightRig.root);
    scene.add(lockup.root);

    const post = createHdrPostPipeline(renderer, width, height);

    ctxRef.current = {
      renderer,
      scene,
      camera,
      post,
      micRig,
      lightRig,
      lockup,
      backdropMesh,
      backdropMat,
      sweepLight,
      sweepTarget,
      keyLight,
      rimLight,
      pulseLight,
      envTex,
      roughTex,
      bumpTex,
    };

    return () => {
      const c = ctxRef.current;
      if (!c) return;
      c.micRig.dispose();
      c.lightRig.dispose();
      c.lockup.dispose();
      c.post.dispose();
      c.backdropMesh.geometry.dispose();
      c.backdropMat.dispose();
      c.envTex.dispose();
      c.roughTex.dispose();
      c.bumpTex.dispose();
      c.renderer.dispose();
      ctxRef.current = null;
    };
  }, [fontBuffers, width, height]);

  // Synchronous per-frame 3D scene update + 180-deg shutter temporal accumulation
  // Held explicitly via Remotion delayRender until gl.finish() + rAF flush guarantees pixel capture!
  useLayoutEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !fontBuffers) return;
    const renderHandle = delayRender(`Rendering 3D frame ${frame}`, { timeoutInMilliseconds: 30000 });
    let cancelled = false;

    try {

    // Map optional 15s trailer cut by extending Shot 1 (+2.5s) and Lockup (+4.5s) without adding any holds
    const mapTime = (rawFrame: number): number => {
      const rawSec = rawFrame / FPS;
      if (!trailer) return rawSec;
      // Smoothly map 15s trailer into core 8s dramatic arc cleanly extending Shot 1 (0..3.7s) & Lockup (6.2..15s)
      if (rawSec <= 3.7) return (rawSec / 3.7) * 1.2;
      if (rawSec <= 6.2) return 1.2 + ((rawSec - 3.7) / 2.5) * 1.3;
      if (rawSec <= 7.4) return 2.5 + (rawSec - 6.2);
      return 3.7 + ((rawSec - 7.4) / 7.6) * 4.3;
    };

    const tCenter = mapTime(frame);
    const hardCutBlack = frame >= durationInFrames - 1; // Final frame (239 @ 8.000s) hard cuts crisp black!

    // Adaptive temporal subframe count for true 180-degree shutter motion blur:
    // High sample count during fast optical Dive (1.20-1.70), Ring Collapse (1.70-2.37), & Glyph Detonation (2.50-3.45)!
    const isFastDive = tCenter >= 1.15 && tCenter <= 1.75;
    const isFastGlyph = tCenter >= 2.48 && tCenter <= 3.55;
    const isCollapse = tCenter > 1.75 && tCenter < 2.38;
    const subSamples = hardCutBlack ? 1 : isFastDive ? 16 : isFastGlyph ? 8 : isCollapse ? 6 : 3;

    // 180-degree shutter window = 0.5 * (1 / FPS) = ±0.25 frames around current frame center
    const halfShutterFrames = 0.25;

    const evaluateAt = (t: number) => {
      // -------------------------------------------------------------
      // 1) ONE CONTINUOUS VIRTUAL CAMERA CHOREOGRAPHY
      // -------------------------------------------------------------
      let camX = 0;
      let camY = 0;
      let camZ = 2.95;
      let lookX = 0;
      let lookY = 0;
      let lookZ = 0;
      let fov = 38;

      if (t < TIME.diveStart) {
        // SHOT 1 (0.00 - 1.20s): 9% ease-out push-in on macro woven mic grille + subtle parallax arc
        const p1 = easeOutCubic(spanT(t, 0.0, TIME.diveStart));
        camX = -0.36 * (1 - p1 * 0.72);
        camY = 0.16 * (1 - p1 * 0.68);
        camZ = 2.68 - 0.25 * p1; // 9.3% macro push-in filling 4K frame edge-to-edge!
        lookX = 0.02 * (1 - p1);
        lookY = -0.02 * (1 - p1);
        lookZ = -0.35;
        fov = 38;
      } else if (t < TIME.diveEnd) {
        // THE DIVE (1.20 - 1.70s, 15 frames): Accelerating flight straight THROUGH circular mic opening!
        const dP = spanT(t, TIME.diveStart, TIME.diveEnd);
        const accel = easeInCubic(dP) * 0.65 + easeInQuart(dP) * 0.35;
        const align = easeOutCubic(spanT(t, TIME.diveStart, TIME.diveStart + 0.22));
        camX = -0.10 * (1 - align);
        camY = 0.05 * (1 - align);
        camZ = 2.43 - 3.73 * accel; // plunges cleanly from +2.43 straight through z=0 port to -1.30!
        lookX = 0;
        lookY = 0;
        lookZ = -3.8;
        fov = 38 + 14 * accel; // dynamic wide dive barrel stretch
      } else if (t < TIME.flash) {
        // CONVERGENCE & 4-FRAME ANTICIPATION HOLD (1.70 - 2.50s)
        const cP = spanT(t, TIME.diveEnd, TIME.convergeEnd);
        const settleCam = easeOutCubic(Math.min(1, cP * 1.4));
        const holdDrift = t >= TIME.convergeEnd ? (t - TIME.convergeEnd) * 0.12 : 0;
        camX = 0;
        camY = 0;
        camZ = -1.30 + 0.38 * settleCam - holdDrift;
        lookX = 0;
        lookY = 0;
        lookZ = -3.8;
        fov = 52 - 14 * easeOutCubic(spanT(t, TIME.diveEnd, 2.05));
      } else {
        // BRAND DETONATION -> LIVING LOCKUP (2.50 - 8.00s): Full ring + monument breathes cleanly inside 16:9 margins!
        const burstCam = easeOutExpo(spanT(t, TIME.flash, 3.70));
        const lockupPush = easeInOutCubic(spanT(t, 3.70, TIME.totalSec));
        const finalNudge = t >= TIME.finalHit ? easeOutCubic(spanT(t, TIME.finalHit, TIME.totalSec)) * 0.08 : 0;
        // Framed at z = 6.56 -> 6.36 (3.1% continuous push-in) so enlarged circular ring & brackets frame with luxury air!
        camZ = 6.84 - 0.28 * burstCam - 0.20 * lockupPush - finalNudge;
        camX = Math.sin(Math.max(0, t - TIME.flash) * 0.65) * 0.06;
        camY = -0.11 + Math.cos(Math.max(0, t - TIME.flash) * 0.45) * 0.025;
        lookX = 0;
        lookY = -0.14;
        lookZ = 0;
        fov = 35;
      }

      ctx.camera.fov = fov;
      ctx.camera.position.set(camX, camY, camZ);
      ctx.camera.lookAt(lookX, lookY, lookZ);
      ctx.camera.updateProjectionMatrix();

      // Update cyclorama backdrop parallax & warm atmosphere
      const shot1Warmth = 0.65 * Math.exp(-t * 1.4) + 0.35 * (1 - smoothstep(TIME.diveStart, TIME.diveEnd, t));
      const lockupWarmth =
        t >= TIME.flash
          ? 0.58 + 0.32 * Math.exp(-(t - TIME.flash) * 2.1) + 0.26 * Math.exp(-Math.max(0, t - TIME.finalHit) * 3.0) * (t >= TIME.finalHit ? 1 : 0)
          : 0.30 * smoothstep(TIME.diveEnd, TIME.convergeEnd, t);
      ctx.backdropMat.uniforms.uWarmth.value = Math.max(shot1Warmth, lockupWarmth);
      ctx.backdropMat.uniforms.uParallax.value.set(-camX * 0.08, -camY * 0.08);

      // Update Mic Grille & Waveform / Aperture Rigs
      ctx.micRig.update(t);
      ctx.lightRig.update(t, camZ);

      // -------------------------------------------------------------
      // 2) ETHIOPIC 3D TYPOGRAPHY: ZERO TEXT BEFORE 2.500s!
      // -------------------------------------------------------------
      const textVisible = t >= TIME.flash;
      ctx.lockup.root.visible = textVisible;

      if (textVisible) {
        // Staggered NON-UNIFORM 16th-note syllable ignition: Light -> Metal!
        // 'ደ' @ 2.500s (dur 0.58s), 'ማ' @ 2.625s (dur 0.52s), 'ቅ' @ 2.750s (dur 0.62s)
        const titleConfigs = [
          { start: TIME.glyph1, dur: 0.58, zStart: -0.95, yawStart: -0.22, pitchStart: 0.14 },
          { start: TIME.glyph2, dur: 0.52, zStart: -1.10, yawStart: 0.12, pitchStart: -0.10 },
          { start: TIME.glyph3, dur: 0.62, zStart: -0.90, yawStart: 0.24, pitchStart: 0.12 },
        ];

        ctx.lockup.titleGlyphs.forEach((g, idx) => {
          const cfg = titleConfigs[idx];
          if (t < cfg.start) {
            g.pivot.visible = false;
            return;
          }
          g.pivot.visible = true;
          const p = spanT(t, cfg.start, cfg.start + cfg.dur);
          // Mass: physical overshoot + settle via easeOutBack!
          const moveBack = easeOutBack(Math.min(1, p * 1.05), 1.15);
          const settleSmooth = easeOutCubic(p);

          g.pivot.position.set(
            g.baseX,
            g.baseY - (1 - settleSmooth) * 0.06,
            (1 - moveBack) * cfg.zStart,
          );
          g.pivot.rotation.set(
            (1 - moveBack) * cfg.pitchStart,
            (1 - moveBack) * cfg.yawStart,
            (1 - settleSmooth) * (idx === 1 ? 0.04 : -0.05),
          );
          const sc = 0.72 + 0.28 * moveBack;
          g.pivot.scale.setScalar(sc);

          // LIGHT -> METAL cooling transition (blazes bright #FFF1C2 light -> cools into sculpted 6-stop gold metal!)
          const heat = Math.pow(1 - easeOutExpo(spanT(t, cfg.start, cfg.start + cfg.dur * 0.92)), 1.4);
          const finalHitPulse = t >= TIME.finalHit ? Math.exp(-(t - TIME.finalHit) * 4.0) * 0.45 : 0;
          g.material.emissive.set(heat > 0.35 ? "#FFF1C2" : "#E8A33D");
          g.material.emissiveIntensity = heat * 3.8 + finalHitPulse;
        });

        // Subtitle 'ፖድካስት': Warm Ivory #EFE6D2, 1/32-note stagger (3.00s -> 3.65s crisp & legible before 3.70s!)
        const subStaggerS = [3.000, 3.0625, 3.125, 3.1875, 3.250];
        const subDurs = [0.36, 0.38, 0.35, 0.39, 0.37]; // organic staggered settle lengths!

        ctx.lockup.subtitleGlyphs.forEach((g, idx) => {
          const st = subStaggerS[idx];
          const dur = subDurs[idx];
          if (t < st) {
            g.pivot.visible = false;
            return;
          }
          g.pivot.visible = true;
          const p = spanT(t, st, st + dur);
          const back = easeOutBack(p, 0.95);
          const smooth = easeOutCubic(p);

          g.pivot.position.set(
            g.baseX,
            g.baseY - (1 - smooth) * 0.08,
            (1 - back) * -0.42,
          );
          g.pivot.rotation.set((1 - back) * 0.12, 0, 0);
          g.pivot.scale.setScalar(0.84 + 0.16 * back);

          // Emerge gently from soft warm ivory mist into satin ceramic ivory
          const mistGlow = Math.pow(1 - easeOutExpo(p), 1.6);
          const finalIvoryPulse = t >= TIME.finalHit ? Math.exp(-(t - TIME.finalHit) * 5.0) * 0.22 : 0;
          g.material.emissiveIntensity = mistGlow * 1.45 + finalIvoryPulse;
        });
      }

      // -------------------------------------------------------------
      // 3) DYNAMIC STUDIO LIGHTING & SINGLE 4.50-5.50s SPECULAR SWEEP
      // -------------------------------------------------------------
      const f1Glow = Math.exp(-t * 2.2) * 0.95;
      const diveBoost = smoothstep(TIME.diveStart, TIME.diveEnd, t) * (1 - smoothstep(TIME.diveEnd, TIME.flash, t)) * 1.4;
      ctx.pulseLight.position.set(
        t < TIME.diveEnd ? -0.15 : 0,
        t < TIME.diveEnd ? 0.1 : -0.1,
        t < TIME.diveEnd ? 1.45 : 3.2,
      );
      ctx.pulseLight.intensity = 0.65 + f1Glow + diveBoost;

      // Single crisp Specular Sweep travelling across 3D bevels (4.50 - 5.50s)
      if (t >= TIME.sweepStart && t <= TIME.sweepEnd) {
        const sw = easeInOutCubic(spanT(t, TIME.sweepStart, TIME.sweepEnd));
        const sweepEnv = Math.sin(Math.PI * sw);
        const xPos = -4.2 + sw * 8.4;
        ctx.sweepLight.position.set(xPos, 0.85, 3.8);
        ctx.sweepTarget.position.set(xPos * 0.65, -0.05, 0);
        ctx.sweepLight.intensity = 15.0 * sweepEnv;
      } else {
        ctx.sweepLight.intensity = 0;
      }

      // Final Hit light swell at 7.20s
      const hitRim = t >= TIME.finalHit ? Math.exp(-(t - TIME.finalHit) * 3.8) * 1.35 : 0;
      ctx.keyLight.intensity = 1.35 + hitRim * 0.45;
      ctx.rimLight.intensity = 2.15 + hitRim * 1.1;
    };

    ctx.post.beginAccum();
    for (let s = 0; s < subSamples; s++) {
      const offsetFrac = subSamples === 1 ? 0 : (s / (subSamples - 1) - 0.5) * 2.0 * halfShutterFrames;
      const sampleTime = Math.max(0, mapTime(frame + offsetFrac));
      evaluateAt(sampleTime);
      ctx.renderer.setRenderTarget(ctx.post.sceneRT);
      ctx.renderer.clear();
      ctx.renderer.render(ctx.scene, ctx.camera);
      ctx.post.accumulateSample(s, subSamples);
    }

    // Post-processing optical envelope parameters
    const diveProgress = spanT(tCenter, TIME.diveStart, TIME.diveEnd);
    const diveBlur = tCenter >= TIME.diveStart && tCenter < TIME.diveEnd + 0.08 ? Math.sin(Math.PI * clamp01(diveProgress)) ** 1.15 * 1.0 : 0;

    // Sharp Flash Frame peak right at 2.500s (F75), peaking 100%, decaying cleanly
    const dFlash = tCenter - TIME.flash;
    const flashPeak =
      dFlash >= -0.025 && dFlash <= 0.35
        ? dFlash < 0
          ? smoothstep(-0.025, 0.0, dFlash) * 0.45
          : Math.exp(-dFlash * 16.0)
        : 0;

    // Subtle Frame 1 luminous hook halo + 7.20s final glow flare
    const frame1Flare = Math.exp(-tCenter * 3.8) * 0.55;
    const finalFlare = tCenter >= TIME.finalHit ? Math.exp(-(tCenter - TIME.finalHit) * 3.1) * 0.85 : 0;
    const flareGlow = Math.max(frame1Flare, finalFlare);

    // Breathing anamorphic streak in Shot 1 (and reactive flare on 2.50s / 7.20s)
    const shot1Anam = tCenter < 1.55 ? (0.42 + 0.32 * Math.sin(tCenter * Math.PI * 2.0)) * (1 - smoothstep(1.15, 1.55, tCenter)) : 0;
    const anamorphic = Math.min(1.0, shot1Anam + flashPeak * 0.75 + finalFlare * 0.60);

    // Warm #E8A33D Screen Bloom (15-24% sweet spot settling gently through lockup)
    const bloomStrength =
      tCenter < TIME.flash
        ? 0.16 + diveBlur * 0.06
        : 0.22 - 0.05 * smoothstep(TIME.flash, 4.4, tCenter) + finalFlare * 0.04;

    ctx.post.compositeToScreen(subSamples > 1, {
      diveBlur,
      flashPeak,
      flareGlow,
      anamorphic,
      bloomStrength,
      grainSeed: frame * 1.37,
      hardCutBlack,
    });

    const gl = ctx.renderer.getContext();
    gl.flush();
    gl.finish();

    const rafId = requestAnimationFrame(() => {
      if (!cancelled) continueRender(renderHandle);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      continueRender(renderHandle);
    };
    } catch (err) {
      if (!cancelled) cancelRender(err);
      return () => {
        cancelled = true;
        continueRender(renderHandle);
      };
    }
  }, [frame, fontBuffers, durationInFrames, trailer]);

  return (
    <div style={{ width: "100%", height: "100%", backgroundColor: "#0B0907", overflow: "hidden" }}>
      <canvas ref={canvasRef} width={width} height={height} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
};
