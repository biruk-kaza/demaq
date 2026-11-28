import * as THREE from "three";
import { clamp01, easeInCubic, easeInQuart, easeOutCubic, easeOutExpo, smoothstep, spanT } from "../styles/theme";
import { TIME } from "../timing";

export type LightStageRig = {
  root: THREE.Group;
  update: (t: number, cameraZ: number, cameraX: number) => void;
  dispose: () => void;
};

const hash1 = (n: number): number => {
  const x = Math.sin(n * 127.1 + 31.7) * 43758.5453123;
  return x - Math.floor(x);
};

/**
 * Cohesive Architectural Studio Light Stage:
 *  - Circular/Aperture match-cut ring + secondary precision counter-rotating titanium index ring
 *  - 16 helical sculptural 3D gold light waveform ribbons (Sound -> Light convergence)
 *  - Grounded dark brushed-obsidian reflective studio floor plane (eliminates empty "space" void!)
 *  - Physically anchored ON AIR crimson broadcast jewel seated cleanly onto the bottom ring crown
 *  - Subtle sub-millimeter studio pinpoint glints in 3 depth strata (no blurry snow dots, no box corners!)
 */
export const createLightStageRig = (
  metalMaps: { roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture },
): LightStageRig => {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // ------------------------------------------------------------------
  // 1) HERO DUAL-TRACK APERTURE RING (Match-cut circle -> Collapse -> Monument Seal)
  // ------------------------------------------------------------------
  const ringGeo = new THREE.TorusGeometry(1.0, 0.013, 24, 160);
  geometries.push(ringGeo);

  const ringShaderUniforms = {
    uTime: { value: 0 },
    uPulseAmt: { value: 0 },
  };
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#E8B44B"),
    metalness: 1.0,
    roughness: 0.15,
    roughnessMap: metalMaps.roughnessMap,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.0014,
    envMapIntensity: 1.65,
    clearcoat: 0.35,
    clearcoatRoughness: 0.1,
    emissive: new THREE.Color("#E8A33D"),
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 1,
  });
  ringMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = ringShaderUniforms.uTime;
    shader.uniforms.uPulseAmt = ringShaderUniforms.uPulseAmt;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocalPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocalPos = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uTime;\nuniform float uPulseAmt;\nvarying vec3 vLocalPos;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        // Dual opposing orbital highlights continuously glinting cleanly around the bevel ring!
        float ang = atan(vLocalPos.y, vLocalPos.x);
        float glintA = pow(max(0.0, cos(ang - uTime * 1.45)), 10.0);
        float glintB = pow(max(0.0, cos(ang + uTime * 0.95 + 3.14159)), 14.0);
        totalEmissiveRadiance += vec3(1.0, 0.90, 0.62) * (glintA * 0.85 + glintB * 0.55) * uPulseAmt;`,
      );
  };
  materials.push(ringMat);
  const heroRing = new THREE.Mesh(ringGeo, ringMat);
  root.add(heroRing);

  // Outer precision brushed dark-titanium calibration bezel ring (architectural depth parallax!)
  const outerRingGeo = new THREE.TorusGeometry(1.0, 0.0055, 16, 160);
  geometries.push(outerRingGeo);
  const outerRingMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#262B38"),
    metalness: 0.92,
    roughness: 0.28,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 0,
  });
  materials.push(outerRingMat);
  const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
  root.add(outerRing);

  // Subtle radial precision aperture notch ticks integrated right along the outer titanium ring (not boxy corners!)
  const tickGeo = new THREE.BoxGeometry(0.008, 0.055, 0.012);
  geometries.push(tickGeo);
  const tickMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#D9A23A"),
    metalness: 1.0,
    roughness: 0.18,
    envMapIntensity: 1.4,
    transparent: true,
    opacity: 0,
  });
  materials.push(tickMat);
  const ringTicksGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    // 12, 3, 9 o'clock cardinal studio ticks (6 o'clock reserved cleanly for ON AIR jewel mount!)
    if (i === 2) continue;
    const ang = (i * Math.PI) / 2 + Math.PI / 2;
    const tk = new THREE.Mesh(tickGeo, tickMat);
    tk.position.set(Math.cos(ang) * 2.38, Math.sin(ang) * 2.38, 0);
    tk.rotation.z = ang - Math.PI / 2;
    ringTicksGroup.add(tk);
  }
  root.add(ringTicksGroup);

  // Collapsed point singularity: diamond pinpoint flare
  const coreGeo = new THREE.PlaneGeometry(0.95, 0.95);
  geometries.push(coreGeo);
  const coreMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        float core = exp(-d * d * 34.0);
        float halo = exp(-d * d * 5.8);
        float crossStreak = exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 3.8);
        vec3 col = mix(vec3(0.91, 0.64, 0.24), vec3(1.0, 0.96, 0.84), clamp(core * 1.25, 0.0, 1.0));
        float intensity = (core * 2.5 + halo * 0.58 + crossStreak * 0.95) * smoothstep(1.0, 0.25, d) * uOpacity;
        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });
  materials.push(coreMat);
  const pointCore = new THREE.Mesh(coreGeo, coreMat);
  root.add(pointCore);

  // Expanding thin golden aperture shockwave at flash frame (5.50s)
  const shockGeo = new THREE.RingGeometry(0.965, 1.0, 128);
  geometries.push(shockGeo);
  const shockMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#FFF1C2"),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(shockMat);
  const shockRing = new THREE.Mesh(shockGeo, shockMat);
  root.add(shockRing);

  // ------------------------------------------------------------------
  // 2) 16 SCULPTED 3D GOLD WAVEFORM RIBBONS (4.25s - 5.367s: Sound -> Light)
  // ------------------------------------------------------------------
  const RIBBON_COUNT = 16;
  const SEGMENTS = 68;
  type RibbonData = {
    mesh: THREE.Mesh;
    geo: THREE.BufferGeometry;
    mat: THREE.ShaderMaterial;
    azOffset: number;
    freqMul: number;
    speedMul: number;
    radiusScale: number;
    phase: number;
  };
  const ribbons: RibbonData[] = [];
  const ribbonGroup = new THREE.Group();
  root.add(ribbonGroup);

  for (let i = 0; i < RIBBON_COUNT; i++) {
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array((SEGMENTS + 1) * 2 * 3);
    const uvs = new Float32Array((SEGMENTS + 1) * 2 * 2);
    const idxs: number[] = [];
    for (let s = 0; s <= SEGMENTS; s++) {
      const u = s / SEGMENTS;
      uvs[s * 4 + 0] = u;
      uvs[s * 4 + 1] = 0;
      uvs[s * 4 + 2] = u;
      uvs[s * 4 + 3] = 1;
      if (s < SEGMENTS) {
        const b = s * 2;
        idxs.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(idxs);
    geometries.push(geo);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uAlpha: { value: 1.0 },
        uIntensity: { value: 2.2 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uAlpha;
        uniform float uIntensity;
        void main() {
          float v = abs(vUv.y - 0.5) * 2.0;
          float core = exp(-v * v * 6.5);
          float edge = smoothstep(1.0, 0.0, v);
          float along = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
          vec3 col = mix(vec3(0.88, 0.52, 0.10), vec3(1.0, 0.95, 0.76), core);
          float a = (edge * 0.35 + core * 0.98) * along * uAlpha;
          gl_FragColor = vec4(col * uIntensity, a);
        }
      `,
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    ribbonGroup.add(mesh);
    ribbons.push({
      mesh,
      geo,
      mat,
      azOffset: (i / RIBBON_COUNT) * Math.PI * 2 + (i % 2 ? 0.18 : -0.11),
      freqMul: 2.5 + (i % 4) * 0.85,
      speedMul: (i % 2 === 0 ? 1 : -1) * (0.95 + (i % 3) * 0.26),
      radiusScale: 2.6 + (i % 3) * 0.85,
      phase: i * 0.71,
    });
  }

  // ------------------------------------------------------------------
  // 3) GROUNDED ARCHITECTURAL OBSIDIAN REFLECTIVE STUDIO FLOOR (NO "vague space"!)
  // ------------------------------------------------------------------
  const floorGeo = new THREE.PlaneGeometry(26, 20);
  floorGeo.rotateX(-Math.PI / 2);
  geometries.push(floorGeo);

  const floorMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uGoldGlow: { value: 0.6 },
      uSweepX: { value: -99.0 },
      uSweepGlow: { value: 0 },
      uOnAirGlow: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      varying vec3 vWorld;
      uniform float uTime;
      uniform float uOpacity;
      uniform float uGoldGlow;
      uniform float uSweepX;
      uniform float uSweepGlow;
      uniform float uOnAirGlow;

      void main() {
        vec2 p = vWorld.xz;
        float r = length(p * vec2(0.85, 1.0));

        // Dark architectural slate-obsidian studio surface tapering cleanly into dark horizon
        float horizonFade = exp(-r * r * 0.045);

        // Precision engraved circular acoustic wave rings on studio floor (subtle architectural scale!)
        float ringDist1 = abs(length(p - vec2(0.0, -0.55)) - 2.30);
        float ringDist2 = abs(length(p - vec2(0.0, -0.55)) - 3.60);
        float ringDist3 = abs(length(p - vec2(0.0, -0.55)) - 5.10);
        float line1 = exp(-ringDist1 * ringDist1 * 1800.0);
        float line2 = exp(-ringDist2 * ringDist2 * 1400.0);
        float line3 = exp(-ringDist3 * ringDist3 * 1200.0);
        float hairline = (line1 * 0.65 + line2 * 0.38 + line3 * 0.22);

        // Specular reflection shimmer cast downward onto dark studio floor beneath golden monument
        float coreSpec = exp(-(p.x * p.x * 0.35 + (p.y + 0.1) * (p.y + 0.1) * 0.65));
        float sweepRefl = exp(-pow(p.x - uSweepX * 0.55, 2.0) * 1.1) * exp(-(p.y + 0.1) * (p.y + 0.1) * 0.7) * uSweepGlow;
        float redRefl = exp(-(p.x * p.x * 2.2 + (p.y + 0.55) * (p.y + 0.55) * 1.4)) * uOnAirGlow;

        vec3 baseSlate = vec3(0.0022, 0.0020, 0.0028) * horizonFade;
        vec3 goldBounce = vec3(0.18, 0.105, 0.024) * coreSpec * uGoldGlow;
        goldBounce += vec3(0.32, 0.21, 0.06) * sweepRefl;
        goldBounce += vec3(0.14, 0.09, 0.025) * hairline * (0.45 + 0.55 * coreSpec);
        vec3 redBounce = vec3(0.22, 0.032, 0.022) * redRefl;

        vec3 col = baseSlate + goldBounce + redBounce;
        gl_FragColor = vec4(col * uOpacity, horizonFade * uOpacity * 0.92);
      }
    `,
  });
  materials.push(floorMat);
  const studioFloor = new THREE.Mesh(floorGeo, floorMat);
  studioFloor.position.set(0, -2.55, -0.45);
  studioFloor.renderOrder = -5;
  root.add(studioFloor);

  // ------------------------------------------------------------------
  // 4) PHYSICALLY ANCHORED "ON AIR" JEWEL COLLAR ON 6-O'CLOCK RING CROWN (10.50s)
  // ------------------------------------------------------------------
  const onAirGroup = new THREE.Group();
  const collarMountGeo = new THREE.CylinderGeometry(0.088, 0.102, 0.045, 36);
  collarMountGeo.rotateX(Math.PI / 2);
  const housingGeo = new THREE.CylinderGeometry(0.056, 0.068, 0.032, 36);
  housingGeo.rotateX(Math.PI / 2);
  const jewelGeo = new THREE.SphereGeometry(0.038, 24, 24);
  jewelGeo.scale(1, 1, 0.55);
  geometries.push(collarMountGeo, housingGeo, jewelGeo);

  const housingMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#181B22"),
    metalness: 0.95,
    roughness: 0.24,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 0,
  });
  const collarTrimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#B07A1C"),
    metalness: 1.0,
    roughness: 0.22,
    envMapIntensity: 1.45,
    transparent: true,
    opacity: 0,
  });
  const jewelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#1E0707"),
    metalness: 0.1,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    emissive: new THREE.Color("#E03A2F"),
    emissiveIntensity: 0.0,
    transparent: true,
    opacity: 0,
  });
  materials.push(housingMat, collarTrimMat, jewelMat);

  const mountMesh = new THREE.Mesh(collarMountGeo, collarTrimMat);
  const housingMesh = new THREE.Mesh(housingGeo, housingMat);
  housingMesh.position.z = 0.016;
  const jewelMesh = new THREE.Mesh(jewelGeo, jewelMat);
  jewelMesh.position.z = 0.030;
  onAirGroup.add(mountMesh, housingMesh, jewelMesh);

  const onAirLight = new THREE.PointLight("#E03A2F", 0, 1.8, 2.0);
  onAirLight.position.set(0, 0, 0.22);
  onAirGroup.add(onAirLight);

  // Seated RIGHT AT bottom 6-o'clock crown of heroRing (y = -0.05 - 2.28 = -2.33, z = -0.82)!
  onAirGroup.position.set(0, -2.33, -0.82);
  root.add(onAirGroup);

  // ------------------------------------------------------------------
  // 5) FINE PINPOINT STUDIO LIGHT FLECKS (ZERO blurry outer-space balls!)
  // ------------------------------------------------------------------
  const DUST_COUNT = 58;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustSizes = new Float32Array(DUST_COUNT);
  const dustSeeds = new Float32Array(DUST_COUNT);

  for (let i = 0; i < DUST_COUNT; i++) {
    const depthBand = i % 3;
    const zBase =
      depthBand === 0
        ? 0.9 + hash1(i * 3.1) * 1.3
        : depthBand === 1
          ? -0.5 + hash1(i * 3.1) * 1.0
          : -2.8 + hash1(i * 3.1) * 1.8;
    dustPositions[i * 3 + 0] = (hash1(i * 7.3) - 0.5) * 6.8;
    dustPositions[i * 3 + 1] = (hash1(i * 11.7) - 0.5) * 3.8;
    dustPositions[i * 3 + 2] = zBase;
    // Ultra-fine crisp optical pinpoints (no large 100px blurry orbs!)
    dustSizes[i] = depthBand === 0 ? 7.5 + hash1(i * 5.9) * 8.0 : depthBand === 1 ? 3.5 + hash1(i * 5.9) * 4.5 : 5.0 + hash1(i * 5.9) * 6.0;
    dustSeeds[i] = hash1(i * 19.3) * 100.0;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute("aSize", new THREE.BufferAttribute(dustSizes, 1));
  dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(dustSeeds, 1));
  geometries.push(dustGeo);

  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCamZ: { value: 3.0 },
      uBurst: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aSeed;
      uniform float uTime;
      uniform float uCamZ;
      uniform float uBurst;
      varying float vBlur;
      varying float vAlpha;
      varying float vWarmth;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.55 + aSeed) * 0.18;
        p.y += mod(uTime * (0.12 + 0.06 * fract(aSeed * 3.1)), 4.0) - 2.0;
        p.z += cos(uTime * 0.40 + aSeed * 1.7) * 0.14;

        if (uBurst > 0.001) {
          vec2 dir = normalize(p.xy + vec2(0.001));
          p.xy += dir * uBurst * (0.45 + fract(aSeed) * 0.85);
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(0.35, -mv.z);
        float focusDist = max(1.2, uCamZ + 0.2);
        vBlur = clamp(abs(dist - focusDist) / 3.0, 0.0, 1.0);
        vAlpha = smoothstep(0.35, 1.0, dist) * (0.28 + 0.45 * (sin(uTime * 2.2 + aSeed * 5.0) * 0.5 + 0.5));
        vWarmth = fract(aSeed * 7.13);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * (3.2 / dist);
      }
    `,
    fragmentShader: `
      varying float vBlur;
      varying float vAlpha;
      varying float vWarmth;
      uniform float uOpacity;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float pinpoint = exp(-d * d * mix(5.2, 2.2, vBlur));
        vec3 col = mix(vec3(0.92, 0.72, 0.34), vec3(1.0, 0.95, 0.78), vWarmth);
        gl_FragColor = vec4(col * 1.15, pinpoint * vAlpha * uOpacity);
      }
    `,
  });
  materials.push(dustMat);
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  root.add(dustPoints);

  const pCenter = new THREE.Vector3();
  const pNext = new THREE.Vector3();
  const tang = new THREE.Vector3();
  const side = new THREE.Vector3();

  return {
    root,
    update: (t: number, cameraZ: number, cameraX: number) => {
      ringShaderUniforms.uTime.value = t;
      const isConvergePhase = t >= 3.45 && t < TIME.flash;
      const inLockup = t >= TIME.flash;

      // 1) Hero Aperture Ring & Outer Precision Calibration Ring
      if (isConvergePhase) {
        const matchIn = smoothstep(3.55, 4.22, t);
        const collapseT = spanT(t, TIME.diveEnd, TIME.convergeEnd);
        const collapseEase = easeInQuart(collapseT) * 0.72 + easeInCubic(collapseT) * 0.28;
        const ringR = 1.18 * (1.0 - 0.978 * collapseEase);

        heroRing.visible = true;
        heroRing.position.set(0, 0, -3.8);
        heroRing.scale.setScalar(ringR);
        heroRing.rotation.set(0.06 * (1 - collapseEase), Math.sin(t * 1.8) * 0.04, t * 0.35);
        ringMat.opacity = matchIn;
        ringMat.emissiveIntensity = 0.55 + collapseEase * 3.8;
        ringShaderUniforms.uPulseAmt.value = 0.4;

        outerRing.visible = false;
        ringTicksGroup.visible = false;
      } else if (t >= TIME.decorFollow) {
        const followP = easeOutExpo(spanT(t, TIME.decorFollow, 6.65));
        const sweepP = smoothstep(TIME.sweepStart, TIME.sweepEnd, t);
        const sweepBoost = Math.sin(Math.PI * sweepP) * 0.52;
        const echoBoost = t >= TIME.echoSwell ? Math.sin(Math.PI * spanT(t, TIME.echoSwell, 13.4)) * 0.32 : 0;
        const flareP = t >= TIME.finalHit ? Math.exp(-(t - TIME.finalHit) * 3.2) : 0;
        const finalRadius = 2.28;

        heroRing.visible = true;
        heroRing.position.set(0, -0.05, -0.82);
        heroRing.scale.setScalar((0.65 + 0.35 * followP) * finalRadius);
        heroRing.rotation.set(0, 0, (1 - followP) * -0.45 + (t - TIME.decorFollow) * 0.018);
        ringMat.opacity = followP * 0.92;
        ringMat.emissiveIntensity = 0.18 + sweepBoost + echoBoost + flareP * 0.85;
        ringShaderUniforms.uPulseAmt.value = followP * (0.75 + flareP * 0.65);

        outerRing.visible = true;
        outerRing.position.set(0, -0.05, -0.87);
        outerRing.scale.setScalar((0.72 + 0.28 * followP) * 2.38);
        outerRing.rotation.set(0, 0, -(t - TIME.decorFollow) * 0.012);
        outerRingMat.opacity = followP * 0.85;

        ringTicksGroup.visible = true;
        ringTicksGroup.position.set(0, -0.05, -0.86);
        ringTicksGroup.scale.setScalar(0.72 + 0.28 * followP);
        ringTicksGroup.rotation.z = -(t - TIME.decorFollow) * 0.012;
        tickMat.opacity = followP * 0.72;
      } else {
        heroRing.visible = false;
        outerRing.visible = false;
        ringTicksGroup.visible = false;
      }

      // 2) Point Singularity holds across 8-frame vacuum anticipation (5.367s - 5.500s)
      if (t >= 5.22 && t <= 5.66) {
        const build = smoothstep(5.22, TIME.convergeEnd, t);
        const holdBreath = t >= TIME.convergeEnd && t < TIME.flash ? 1.0 + Math.sin(t * 95.0) * 0.06 : 1.0;
        const burstFade = t >= TIME.flash ? Math.exp(-(t - TIME.flash) * 22.0) : 1.0;
        const sc = (0.45 + 0.72 * build) * holdBreath * (t >= TIME.flash ? 1.0 + (t - TIME.flash) * 12.0 : 1.0);
        pointCore.visible = true;
        pointCore.position.set(0, 0, inLockup ? 0.0 : -3.8);
        pointCore.scale.setScalar(sc);
        coreMat.uniforms.uOpacity.value = clamp01(build * 1.15 * burstFade);
      } else {
        pointCore.visible = false;
      }

      // 3) Detonation Aperture Shockwave (5.50s)
      if (t >= TIME.flash && t < 6.45) {
        const sp = spanT(t, TIME.flash, 6.40);
        const se = easeOutExpo(sp);
        shockRing.visible = true;
        shockRing.position.set(0, -0.05, -0.25);
        shockRing.scale.setScalar(0.18 + se * 5.2);
        shockMat.opacity = (1.0 - smoothstep(0.05, 0.92, sp)) * 0.75;
      } else {
        shockRing.visible = false;
      }

      // 4) 16 Helical 3D Gold Waveform Ribbons converging tightly into singularity by 5.367s
      const wfActive = t >= 4.18 && t < 5.385;
      ribbonGroup.visible = wfActive;
      if (wfActive) {
        const arriveP = smoothstep(4.18, 4.46, t);
        const collapseT = spanT(t, TIME.diveEnd, TIME.convergeEnd);
        const collapseEase = easeInQuart(collapseT) * 0.72 + easeInCubic(collapseT) * 0.28;
        const targetR = 1.18 * (1.0 - 0.985 * collapseEase);
        const ribbonTailPull = 1.0 - smoothstep(5.05, TIME.convergeEnd, t);

        for (let i = 0; i < RIBBON_COUNT; i++) {
          const rb = ribbons[i];
          const posAttr = rb.geo.getAttribute("position") as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          rb.mat.uniforms.uAlpha.value = arriveP * smoothstep(5.385, 5.34, t);
          rb.mat.uniforms.uIntensity.value = 1.65 + collapseEase * 1.85;

          const evalPoint = (u: number, out: THREE.Vector3) => {
            const inv = 1.0 - u;
            const radius = targetR + inv * inv * (rb.radiusScale * ribbonTailPull);
            // Preserve full 235-deg tangential logarithmic spiral wrap right into final singularity collapse!
            const theta = rb.azOffset + t * rb.speedMul + inv * 4.10;
            const harmonic = Math.sin(u * Math.PI * rb.freqMul - t * 11.5 + rb.phase) * 0.24 * inv * ribbonTailPull;
            const x = Math.cos(theta) * (radius + harmonic);
            const y = Math.sin(theta) * (radius + harmonic * 0.85);
            const z =
              -3.8 +
              inv * 1.8 * ribbonTailPull * Math.sin(rb.azOffset + u * Math.PI * 0.8) +
              Math.cos(u * 9.0 - t * 8.5 + rb.phase) * 0.12 * inv * ribbonTailPull;
            out.set(x, y, z);
          };

          for (let s = 0; s <= SEGMENTS; s++) {
            const u = s / SEGMENTS;
            evalPoint(u, pCenter);
            evalPoint(Math.min(1.0, u + 0.015), pNext);
            tang.subVectors(pNext, pCenter).normalize();
            side.set(-tang.y, tang.x, 0).normalize();
            const halfW = (0.011 + 0.022 * Math.sin(u * Math.PI)) * (1.0 - 0.55 * collapseEase);

            const base = s * 6;
            arr[base + 0] = pCenter.x - side.x * halfW;
            arr[base + 1] = pCenter.y - side.y * halfW;
            arr[base + 2] = pCenter.z;
            arr[base + 3] = pCenter.x + side.x * halfW;
            arr[base + 4] = pCenter.y + side.y * halfW;
            arr[base + 5] = pCenter.z;
          }
          posAttr.needsUpdate = true;
        }
      }

      // 5) Grounded Architectural Obsidian Studio Floor (wakes smoothly after glyphs begin)
      if (t >= TIME.decorFollow) {
        studioFloor.visible = true;
        const fp = easeOutCubic(spanT(t, TIME.decorFollow, 6.75));
        const swP = spanT(t, TIME.sweepStart, TIME.sweepEnd);
        const swEnv = t >= TIME.sweepStart && t <= TIME.sweepEnd ? Math.sin(Math.PI * swP) : 0;
        const onAirFloor = t >= TIME.onAir ? easeOutExpo(spanT(t, TIME.onAir, TIME.onAir + 0.28)) : 0;
        const finalFloor = t >= TIME.finalHit ? Math.exp(-(t - TIME.finalHit) * 3.0) * 0.45 : 0;

        floorMat.uniforms.uTime.value = t;
        floorMat.uniforms.uOpacity.value = fp;
        floorMat.uniforms.uGoldGlow.value = 0.65 + finalFloor;
        floorMat.uniforms.uSweepX.value = -4.2 + swP * 8.4 - cameraX * 0.25;
        floorMat.uniforms.uSweepGlow.value = swEnv;
        floorMat.uniforms.uOnAirGlow.value = onAirFloor;
      } else {
        studioFloor.visible = false;
      }

      // 6) Anchored Crimson "ON AIR" Jewel Bezel on 6-o'clock Ring Crown (switches on at 10.500s!)
      if (t >= TIME.decorFollow) {
        onAirGroup.visible = true;
        const housingIn = easeOutCubic(spanT(t, TIME.decorFollow, 6.65));
        const onP = easeOutExpo(spanT(t, TIME.onAir, TIME.onAir + 0.24));
        const breathe = t >= TIME.onAir ? 0.92 + 0.08 * Math.sin((t - TIME.onAir) * 5.2) : 0;
        const finalBoost = t >= TIME.finalHit ? 1.0 + 0.30 * Math.exp(-(t - TIME.finalHit) * 3.2) : 1.0;

        housingMat.opacity = housingIn;
        collarTrimMat.opacity = housingIn;
        jewelMat.opacity = housingIn;
        jewelMat.emissiveIntensity = onP * 3.8 * breathe * finalBoost;
        jewelMat.color.set(onP > 0.1 ? "#E03A2F" : "#1E0707");
        onAirLight.intensity = onP * 0.72 * breathe * finalBoost;
      } else {
        onAirGroup.visible = false;
      }

      // 7) Fine Optical Pinpoint Studio Dust Flecks
      dustMat.uniforms.uTime.value = t;
      dustMat.uniforms.uCamZ.value = cameraZ;
      const shot1Vis = 1.0 - smoothstep(TIME.diveStart, TIME.diveEnd - 0.12, t);
      const lockupDustVis = easeOutCubic(spanT(t, 5.78, 6.45));
      dustMat.uniforms.uBurst.value = t >= TIME.flash ? easeOutExpo(spanT(t, TIME.flash, 6.95)) : 0;
      dustMat.uniforms.uOpacity.value = Math.max(shot1Vis * 0.85, lockupDustVis * 0.92);
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
};
