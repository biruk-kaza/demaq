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
  easeInOutCubic,
  easeInQuart,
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
 * Clean Luminous Low-Key Obsidian Cyclorama:
 * Crisp warm #0B0907 center transitioning into cool #0D1220 indigo vignette corners,
 * with tight restrained studio rim illumination directly behind the hero silhouette (ZERO muddy brown haze!).
 */
const BG_FRAG = `
  varying vec2 vUv;
  uniform float uWarmth;
  uniform vec2 uParallax;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.777, 1.0) + uParallax;
    float r = length(p);
    float coreSpot = exp(-r * r * 4.2);
    float subtleGlow = exp(-r * r * 1.45);

    vec3 warmBlack = vec3(0.0011, 0.00075, 0.0005);
    vec3 indigoCorner = vec3(0.0014, 0.0030, 0.0110);
    vec3 goldPool = vec3(0.018, 0.010, 0.0022);
    vec3 amberHaze = vec3(0.0045, 0.0025, 0.0007);

    float cornerMix = smoothstep(0.28, 1.05, r);
    vec3 bg = mix(warmBlack, indigoCorner, cornerMix);
    bg += amberHaze * subtleGlow * (0.25 + 0.55 * uWarmth);
    bg += goldPool * coreSpot * uWarmth;
    gl_FragColor = vec4(bg, 1.0);
  }
`;

export type SceneDirectorProps = {
  trailer?: boolean;
};

/**
 * Continuous Single-Camera 3D Production Director (15.000s / 60fps / 900 frames).
 * Zero dead holds: continuous virtual camera parallax, 120 BPM acoustic ripples, helical waveforms,
 * flash radial glyph ignition, grounded obsidian reflective studio floor, and clean final cut.
 */
export const SceneDirector: React.FC<SceneDirectorProps> = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const fontBuffers = useEthiopicFontBuffers();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<EngineContext | null>(null);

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
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 80);

    const envTex = createStudioEnvMap(renderer);
    scene.environment = envTex;

    const { roughnessMap: roughTex, bumpMap: bumpTex } = createBrushedMetalMaps(512);
    const micRig = createMicGrilleRig({ roughnessMap: roughTex, bumpMap: bumpTex });
    const lightRig = createLightStageRig({ roughnessMap: roughTex, bumpMap: bumpTex });
    const lockup = createEthiopicLockup3D(fontBuffers, { roughnessMap: roughTex, bumpMap: bumpTex });

    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const backdropMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uWarmth: { value: 0.4 },
        uParallax: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: BG_VERT,
      fragmentShader: BG_FRAG,
    });
    const backdropMesh = new THREE.Mesh(bgGeo, backdropMat);
    backdropMesh.frustumCulled = false;
    backdropMesh.renderOrder = -100;
    scene.add(backdropMesh);

    // Steep oblique overhead sculptural key (lights bevel chamfers without flooding flat front +Z faces!)
    const keyLight = new THREE.DirectionalLight("#FFF1C2", 0.72);
    keyLight.position.set(-5.5, 6.2, 0.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#F0C766", 2.1);
    rimLight.position.set(3.6, 2.4, -2.4);
    scene.add(rimLight);

    const coolFill = new THREE.DirectionalLight("#1B2D58", 1.15);
    coolFill.position.set(-4.0, -2.6, 1.4);
    scene.add(coolFill);

    const pulseLight = new THREE.PointLight("#E8A33D", 0.7, 8.0, 1.6);
    pulseLight.position.set(0, 0, 1.6);
    scene.add(pulseLight);

    // Sweeping architectural spotlight gliding cleanly L->R across bevels (7.60 - 9.20s)
    const sweepTarget = new THREE.Object3D();
    scene.add(sweepTarget);
    const sweepLight = new THREE.SpotLight("#FFF1C2", 0, 18, Math.PI / 7, 0.65, 1.0);
    sweepLight.position.set(-5.0, 1.2, 4.8);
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

  useLayoutEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || !fontBuffers) return;
    const renderHandle = delayRender(`Rendering 3D frame ${frame}`, { timeoutInMilliseconds: 90000 });
    let cancelled = false;

    try {
      const tCenter = frame / FPS;
      const hardCutBlack = frame >= durationInFrames - 1;

      // Adaptive temporal subframe count for 180-deg shutter blur on fast motion (lightning-fast on smooth sweeps!)
      const isFastDive = tCenter >= TIME.diveStart - 0.05 && tCenter <= TIME.diveEnd + 0.05;
      const isCollapseBurst = tCenter > TIME.diveEnd + 0.05 && tCenter < TIME.convergeEnd;
      const isGlyphErupt = tCenter >= TIME.flash - 0.03 && tCenter <= TIME.legibleBy;
      const subSamples = hardCutBlack ? 1 : isFastDive ? 8 : isCollapseBurst ? 5 : isGlyphErupt ? 5 : 1;
      const halfShutterFrames = 0.25;

      const evaluateAt = (t: number) => {
        // -------------------------------------------------------------
        // 1) ONE CONTINUOUS VIRTUAL CAMERA CHOREOGRAPHY (ZERO DEAD HOLDS!)
        // -------------------------------------------------------------
        let camX = 0;
        let camY = 0;
        let camZ = 2.95;
        let lookX = 0;
        let lookY = 0;
        let lookZ = 0;
        let fov = 38;

        if (t < TIME.diveStart) {
          // SHOT 1 (0.00 - 3.50s): Continuous 3/4 orbital macro arc -> axial alignment + 17% push-in!
          // Showcases real Z-parallax between curved steel weave, machined gold collar & 12-blade turbine core!
          const p1 = easeOutCubic(spanT(t, 0.0, TIME.diveStart));
          const orbitAng = (1 - p1) * 0.36; // ~20.6 deg off-axis 3/4 view sweeping smoothly to 0!
          const radiusCam = 2.92 - 0.52 * p1;
          camX = -Math.sin(orbitAng) * radiusCam;
          camY = 0.26 * (1 - p1);
          camZ = Math.cos(orbitAng) * radiusCam;
          lookX = 0.04 * (1 - p1);
          lookY = -0.02 * (1 - p1);
          lookZ = -0.42;
          fov = 38;
        } else if (t < TIME.diveEnd) {
          // THE DIVE (3.50 - 4.25s, 45 frames): Accelerating plunge straight through central aperture!
          const dP = spanT(t, TIME.diveStart, TIME.diveEnd);
          const accel = easeInCubic(dP) * 0.65 + easeInQuart(dP) * 0.35;
          camX = 0;
          camY = 0;
          camZ = 2.40 - 3.75 * accel; // 2.40 -> -1.35 cleanly through turbine throat
          lookX = 0;
          lookY = 0;
          lookZ = -3.8;
          fov = 38 + 14 * accel;
        } else if (t < TIME.flash) {
          // WAVEFORM CONVERGENCE & 8-FRAME ANTICIPATION HOLD (4.25 - 5.50s)
          const cP = spanT(t, TIME.diveEnd, TIME.convergeEnd);
          const settleCam = easeOutCubic(Math.min(1, cP * 1.4));
          const holdDrift = t >= TIME.convergeEnd ? (t - TIME.convergeEnd) * 0.14 : 0;
          camX = 0;
          camY = 0;
          camZ = -1.35 + 0.42 * settleCam - holdDrift;
          lookX = 0;
          lookY = 0;
          lookZ = -3.8;
          fov = 52 - 15 * easeOutCubic(spanT(t, TIME.diveEnd, 4.95));
        } else {
          // FLASH DETONATION & CONTINUOUS LIVING MONUMENT (5.50 - 15.00s):
          // Smooth S-curve architectural dolly arc exposing extruded 3D bevels, floor horizon & ring Z-parallax!
          const burstCam = easeOutExpo(spanT(t, TIME.flash, 6.85));
          const arcPhase = spanT(t, 6.85, TIME.totalSec);
          const dollyPush = easeInOutCubic(arcPhase);
          const finalSurge = t >= TIME.finalHit ? easeOutCubic(spanT(t, TIME.finalHit, TIME.totalSec)) * 0.14 : 0;

          // Continuous slow orbital hero wave: swings gracefully left (-0.82) -> right (+0.58) -> axial settle (0)!
          const arcWave = Math.sin(arcPhase * Math.PI * 1.85) * (1.0 - 0.55 * arcPhase) * 0.72 * smoothstep(5.9, 7.2, t);
          const craneY = -0.18 + Math.cos(arcPhase * Math.PI * 1.4) * 0.12 * smoothstep(5.9, 7.4, t);

          camX = arcWave;
          camY = craneY;
          camZ = 8.48 - 0.36 * burstCam - 0.72 * dollyPush - finalSurge;
          lookX = 0;
          lookY = -0.14;
          lookZ = -0.10;
          fov = 35;
        }

        ctx.camera.fov = fov;
        ctx.camera.position.set(camX, camY, camZ);
        ctx.camera.lookAt(lookX, lookY, lookZ);
        ctx.camera.updateProjectionMatrix();

        // Update cyclorama parallax & crisp studio warmth
        const shot1Warmth = 0.52 * Math.exp(-t * 1.1) + 0.25 * (1 - smoothstep(TIME.diveStart, TIME.diveEnd, t));
        const lockupWarmth =
          t >= TIME.flash
            ? 0.42 +
              0.28 * Math.exp(-(t - TIME.flash) * 2.4) +
              (t >= TIME.finalHit ? 0.30 * Math.exp(-(t - TIME.finalHit) * 2.8) : 0)
            : 0.24 * smoothstep(TIME.diveEnd, TIME.convergeEnd, t);
        ctx.backdropMat.uniforms.uWarmth.value = Math.max(shot1Warmth, lockupWarmth);
        ctx.backdropMat.uniforms.uParallax.value.set(-camX * 0.055, -camY * 0.055);

        ctx.micRig.update(t);
        ctx.lightRig.update(t, camZ, camX);

        // -------------------------------------------------------------
        // 2) ETHIOPIC 3D TYPOGRAPHY: ZERO TEXT BEFORE 5.500s (F330)!
        // -------------------------------------------------------------
        const textVisible = t >= TIME.flash;
        ctx.lockup.root.visible = textVisible;

        if (textVisible) {
          // Staggered NON-UNIFORM 16th-note syllable ignition erupting cleanly in dedicated spatial columns!
          const titleConfigs = [
            { start: TIME.glyph1, dur: 0.64, xMul: 0.90, zStart: -1.35, yawStart: -0.26, pitchStart: 0.14 },
            { start: TIME.glyph2, dur: 0.56, xMul: 0.92, zStart: -1.50, yawStart: 0.10, pitchStart: -0.12 },
            { start: TIME.glyph3, dur: 0.68, xMul: 0.94, zStart: -1.30, yawStart: 0.26, pitchStart: 0.12 },
          ];

          ctx.lockup.titleGlyphs.forEach((g, idx) => {
            const cfg = titleConfigs[idx];
            if (t < cfg.start) {
              g.pivot.visible = false;
              return;
            }
            g.pivot.visible = true;
            const p = spanT(t, cfg.start, cfg.start + cfg.dur);
            const moveBack = easeOutBack(Math.min(1, p * 1.04), 1.12);
            const settleSmooth = easeOutCubic(p);

            // Preserve left/center/right spatial ordering (xStart = g.baseX * xMul) so glyphs NEVER pass through each other!
            const xStart = g.baseX * cfg.xMul;
            const curX = xStart + (g.baseX - xStart) * settleSmooth;
            const curY = g.baseY * settleSmooth;
            g.pivot.position.set(curX, curY, (1 - moveBack) * cfg.zStart);
            g.pivot.rotation.set(
              (1 - moveBack) * cfg.pitchStart,
              (1 - moveBack) * cfg.yawStart,
              (1 - settleSmooth) * (idx === 1 ? 0.04 : -0.05),
            );
            g.pivot.scale.setScalar(0.62 + 0.38 * moveBack);

            const heat = Math.pow(1 - easeOutExpo(spanT(t, cfg.start, cfg.start + cfg.dur * 0.9)), 1.45);
            const echoFlare = t >= TIME.echoSwell ? Math.exp(-(t - TIME.echoSwell) * 3.0) * 0.16 : 0;
            const finalHitPulse = t >= TIME.finalHit ? Math.exp(-(t - TIME.finalHit) * 3.6) * 0.42 : 0;
            g.material.emissive.set(heat > 0.35 ? "#FFF1C2" : "#E8A33D");
            g.material.emissiveIntensity = heat * 3.6 + echoFlare + finalHitPulse;
          });

          // Subtitle 'ፖድካስት': Warm Ivory #EFE6D2, 1/32-note stagger (6.000s -> 6.65s crisp before 6.90s!)
          const subStaggerS = [6.000, 6.0625, 6.125, 6.1875, 6.250];
          const subDurs = [0.38, 0.40, 0.37, 0.41, 0.39];

          ctx.lockup.subtitleGlyphs.forEach((g, idx) => {
            const st = subStaggerS[idx];
            const dur = subDurs[idx];
            if (t < st) {
              g.pivot.visible = false;
              return;
            }
            g.pivot.visible = true;
            const p = spanT(t, st, st + dur);
            const back = easeOutBack(p, 0.92);
            const smooth = easeOutCubic(p);

            g.pivot.position.set(g.baseX, g.baseY - (1 - smooth) * 0.08, (1 - back) * -0.45);
            g.pivot.rotation.set((1 - back) * 0.12, 0, 0);
            g.pivot.scale.setScalar(0.84 + 0.16 * back);

            const mistGlow = Math.pow(1 - easeOutExpo(p), 1.6);
            const finalIvoryPulse = t >= TIME.finalHit ? Math.exp(-(t - TIME.finalHit) * 4.5) * 0.22 : 0;
            g.material.emissiveIntensity = mistGlow * 1.4 + finalIvoryPulse;
          });
        }

        // -------------------------------------------------------------
        // 3) DYNAMIC STUDIO LIGHTING & 7.60-9.20s SPECULAR BEVEL SWEEP
        // -------------------------------------------------------------
        // Keep pulseLight ONLY active inside Shot 1 / Dive; zero front point-light blob on lockup gold faces!
        const f1Glow = Math.exp(-t * 2.1) * 0.85;
        const diveBoost =
          smoothstep(TIME.diveStart, TIME.diveEnd, t) * (1 - smoothstep(TIME.diveEnd, TIME.flash, t)) * 1.35;
        const shot1PulseFade = 1.0 - smoothstep(TIME.diveEnd, TIME.flash, t);
        ctx.pulseLight.position.set(-0.15, 0.1, 1.45);
        ctx.pulseLight.intensity = (0.55 + f1Glow + diveBoost) * shot1PulseFade;

        if (t >= TIME.sweepStart && t <= TIME.sweepEnd) {
          const sw = easeInOutCubic(spanT(t, TIME.sweepStart, TIME.sweepEnd));
          const sweepEnv = Math.sin(Math.PI * sw);
          const xPos = -4.2 + sw * 8.4;
          ctx.sweepLight.position.set(xPos, 0.95, 4.2);
          ctx.sweepTarget.position.set(xPos * 0.65, -0.05, 0);
          ctx.sweepLight.intensity = 17.5 * sweepEnv;
        } else {
          ctx.sweepLight.intensity = 0;
        }

        const echoRim = t >= TIME.echoSwell ? Math.exp(-(t - TIME.echoSwell) * 2.8) * 0.65 : 0;
        const hitRim = t >= TIME.finalHit ? Math.exp(-(t - TIME.finalHit) * 3.4) * 1.45 : 0;
        ctx.keyLight.intensity = 0.72 + echoRim * 0.35 + hitRim * 0.55;
        ctx.rimLight.intensity = 2.10 + echoRim * 0.55 + hitRim * 1.25;
      };

      ctx.post.beginAccum();
      for (let s = 0; s < subSamples; s++) {
        const offsetFrac = subSamples === 1 ? 0 : (s / (subSamples - 1) - 0.5) * 2.0 * halfShutterFrames;
        const sampleTime = Math.max(0, (frame + offsetFrac) / FPS);
        evaluateAt(sampleTime);
        ctx.renderer.setRenderTarget(ctx.post.sceneRT);
        ctx.renderer.clear();
        ctx.renderer.render(ctx.scene, ctx.camera);
        ctx.post.accumulateSample(s, subSamples);
      }

      const diveProgress = spanT(tCenter, TIME.diveStart, TIME.diveEnd);
      const diveBlur =
        tCenter >= TIME.diveStart && tCenter < TIME.diveEnd + 0.08
          ? Math.sin(Math.PI * clamp01(diveProgress)) ** 1.15
          : 0;

      // Sharp tight Flash Frame peak on 5.500s (F330), decaying swiftly to preserve obsidian dark studio contrast!
      const dFlash = tCenter - TIME.flash;
      const flashPeak =
        dFlash >= -0.02 && dFlash <= 0.22
          ? dFlash < 0
            ? smoothstep(-0.02, 0.0, dFlash) * 0.45
            : Math.exp(-dFlash * 24.0)
          : 0;

      const frame1Flare = Math.exp(-tCenter * 3.4) * 0.42;
      const finalFlare = tCenter >= TIME.finalHit ? Math.exp(-(tCenter - TIME.finalHit) * 3.6) * 0.18 : 0;
      const flareGlow = Math.max(frame1Flare, finalFlare);

      const shot1Anam =
        tCenter < TIME.diveEnd
          ? (0.42 + 0.32 * Math.sin(tCenter * Math.PI * 2.0)) * (1 - smoothstep(TIME.diveStart - 0.05, TIME.diveEnd, tCenter))
          : 0;
      const anamorphic = Math.min(1.0, shot1Anam + flashPeak * 0.78 + finalFlare * 0.62);

      const bloomStrength =
        tCenter < TIME.flash
          ? 0.16 + diveBlur * 0.05
          : 0.20 - 0.04 * smoothstep(TIME.flash, 7.0, tCenter) + finalFlare * 0.04;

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
  }, [frame, fontBuffers, durationInFrames]);

  return (
    <div style={{ width: "100%", height: "100%", backgroundColor: "#0B0907", overflow: "hidden" }}>
      <canvas ref={canvasRef} width={width} height={height} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
};
