import * as THREE from "three";
import { clamp01, easeInCubic, easeInQuart, easeOutCubic, easeOutExpo, smoothstep, spanT } from "../styles/theme";
import { TIME } from "../timing";

export type LightStageRig = {
  root: THREE.Group;
  update: (t: number, cameraZ: number) => void;
  dispose: () => void;
};

const hash1 = (n: number): number => {
  const x = Math.sin(n * 127.1 + 31.7) * 43758.5453123;
  return x - Math.floor(x);
};

/**
 * Unified circular aperture + gold waveform ribbons + post-glyph minimalist brackets +
 * 3-depth bokeh dust + ON AIR machined crimson studio jewel.
 * Everything speaks ONE cohesive visual grammar: circle/aperture -> waveforms -> golden light -> metal script.
 */
export const createLightStageRig = (
  metalMaps: { roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture },
): LightStageRig => {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // ------------------------------------------------------------------
  // 1) HERO APERTURE GOLD RING (Match-cut from mic circular collar -> collapses -> returns AFTER glyphs begin!)
  // ------------------------------------------------------------------
  const ringGeo = new THREE.TorusGeometry(1.0, 0.017, 28, 160);
  geometries.push(ringGeo);
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#F0C766"),
    metalness: 1.0,
    roughness: 0.14,
    roughnessMap: metalMaps.roughnessMap,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.0014,
    envMapIntensity: 1.7,
    clearcoat: 0.4,
    clearcoatRoughness: 0.1,
    emissive: new THREE.Color("#E8A33D"),
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 1,
  });
  materials.push(ringMat);
  const heroRing = new THREE.Mesh(ringGeo, ringMat);
  root.add(heroRing);

  // Collapsed point singularity: soft volumetric exponential radial flare (NO flat circle disc edge!)
  const coreGeo = new THREE.PlaneGeometry(0.95, 0.95);
  geometries.push(coreGeo);
  const coreMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0 },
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
      uniform float uOpacity;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        float core = exp(-d * d * 28.0);
        float halo = exp(-d * d * 4.8);
        float crossStreak = exp(-abs(p.y) * 22.0) * exp(-abs(p.x) * 3.8);
        vec3 col = mix(vec3(0.91, 0.64, 0.24), vec3(1.0, 0.96, 0.82), clamp(core * 1.2, 0.0, 1.0));
        float intensity = (core * 2.4 + halo * 0.65 + crossStreak * 0.85) * smoothstep(1.0, 0.25, d) * uOpacity;
        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });
  materials.push(coreMat);
  const pointCore = new THREE.Mesh(coreGeo, coreMat);
  root.add(pointCore);

  // Expanding thin golden aperture shock ring right on Frame 75 (2.50s)
  const shockGeo = new THREE.RingGeometry(0.96, 1.0, 128);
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
  // 2) 8 SCULPTED 3D GOLD WAVEFORM RIBBONS (1.70s - 2.37s: Audio -> Light)
  // ------------------------------------------------------------------
  const RIBBON_COUNT = 8;
  const SEGMENTS = 72;
  type RibbonData = {
    mesh: THREE.Mesh;
    geo: THREE.BufferGeometry;
    mat: THREE.ShaderMaterial;
    azOffset: number;
    pitchAmp: number;
    freqMul: number;
    speedMul: number;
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
          // Cross-section glowing filament core -> warm amber edge
          float v = abs(vUv.y - 0.5) * 2.0;
          float core = exp(-v * v * 5.2);
          float edge = smoothstep(1.0, 0.0, v);
          float along = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
          vec3 col = mix(vec3(0.88, 0.52, 0.10), vec3(1.0, 0.94, 0.72), core);
          float a = (edge * 0.45 + core * 0.95) * along * uAlpha;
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
      azOffset: (i / RIBBON_COUNT) * Math.PI * 2 + (i % 2 ? 0.22 : -0.14),
      pitchAmp: 0.42 + (i % 3) * 0.24,
      freqMul: 2.2 + (i % 4) * 0.75,
      speedMul: (i % 2 === 0 ? 1 : -1) * (0.9 + (i % 3) * 0.22),
    });
  }

  // ------------------------------------------------------------------
  // 3) MINIMAL ARCHITECTURAL BRACKETS (FOLLOW AFTER GLYPHS BEGIN — no full frame box, no ornament rows!)
  // ------------------------------------------------------------------
  const bracketGroup = new THREE.Group();
  root.add(bracketGroup);
  const bracketMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#D9A23A"),
    metalness: 1.0,
    roughness: 0.22,
    envMapIntensity: 1.4,
    transparent: true,
    opacity: 0,
  });
  materials.push(bracketMat);

  const bLen = 0.26;
  const bThick = 0.013;
  const bDepth = 0.015;
  const armH = new THREE.BoxGeometry(bLen, bThick, bDepth);
  const armV = new THREE.BoxGeometry(bThick, bLen, bDepth);
  geometries.push(armH, armV);

  const cornerCoords: Array<[number, number, number, number]> = [
    [-2.75, 1.48, 1, -1],
    [2.75, 1.48, -1, -1],
    [-2.75, -1.48, 1, 1],
    [2.75, -1.48, -1, 1],
  ];
  const cornerGroups = cornerCoords.map(([cx, cy, sx, sy]) => {
    const cg = new THREE.Group();
    const mh = new THREE.Mesh(armH, bracketMat);
    mh.position.set(sx * (bLen * 0.5 - bThick * 0.5), 0, 0);
    const mv = new THREE.Mesh(armV, bracketMat);
    mv.position.set(0, sy * (bLen * 0.5 - bThick * 0.5), 0);
    cg.add(mh, mv);
    cg.position.set(cx, cy, -0.35);
    bracketGroup.add(cg);
    return { cg, cx, cy, sx, sy };
  });

  // ------------------------------------------------------------------
  // 4) MACHINED CRIMSON "ON AIR" STUDIO INDICATOR JEWEL (6.00s)
  // ------------------------------------------------------------------
  const onAirGroup = new THREE.Group();
  const housingGeo = new THREE.CylinderGeometry(0.052, 0.062, 0.04, 36);
  housingGeo.rotateX(Math.PI / 2);
  const jewelGeo = new THREE.SphereGeometry(0.036, 24, 24);
  jewelGeo.scale(1, 1, 0.55);
  geometries.push(housingGeo, jewelGeo);

  const housingMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#1E2028"),
    metalness: 0.94,
    roughness: 0.26,
    envMapIntensity: 1.3,
    transparent: true,
    opacity: 0,
  });
  const jewelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#2A0808"),
    metalness: 0.1,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    emissive: new THREE.Color("#E03A2F"),
    emissiveIntensity: 0.0,
    transparent: true,
    opacity: 0,
  });
  materials.push(housingMat, jewelMat);

  const housingMesh = new THREE.Mesh(housingGeo, housingMat);
  const jewelMesh = new THREE.Mesh(jewelGeo, jewelMat);
  jewelMesh.position.z = 0.015;
  onAirGroup.add(housingMesh, jewelMesh);

  const onAirLight = new THREE.PointLight("#E03A2F", 0, 1.4, 2.0);
  onAirLight.position.set(0, 0, 0.15);
  onAirGroup.add(onAirLight);

  onAirGroup.position.set(0, -1.26, -0.05);
  root.add(onAirGroup);

  // ------------------------------------------------------------------
  // 5) 3-DEPTH OPTICAL BOKEH DUST MOTES (Shot 1 Macro + Lockup Atmosphere)
  // ------------------------------------------------------------------
  const DUST_COUNT = 110;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustSizes = new Float32Array(DUST_COUNT);
  const dustSeeds = new Float32Array(DUST_COUNT);

  for (let i = 0; i < DUST_COUNT; i++) {
    // Spread across 3 real Z strata: foreground near camera, mid hero plane, deep background
    const depthBand = i % 3; // 0: near (+0.8..+2.2), 1: mid (-0.6..+0.6), 2: far (-3.2..-1.0)
    const zBase = depthBand === 0 ? 0.8 + hash1(i * 3.1) * 1.4 : depthBand === 1 ? -0.6 + hash1(i * 3.1) * 1.2 : -3.2 + hash1(i * 3.1) * 2.2;
    dustPositions[i * 3 + 0] = (hash1(i * 7.3) - 0.5) * 7.5;
    dustPositions[i * 3 + 1] = (hash1(i * 11.7) - 0.5) * 4.4;
    dustPositions[i * 3 + 2] = zBase;
    dustSizes[i] = depthBand === 0 ? 48 + hash1(i * 5.9) * 52 : depthBand === 1 ? 14 + hash1(i * 5.9) * 14 : 26 + hash1(i * 5.9) * 32;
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
      uCamZ: { value: 3.1 },
      uBurst: { value: 0 },
      uOpacity: { value: 1 },
      uScale: { value: 1.0 },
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
        // Organic slow studio convection curl + upward float
        p.x += sin(uTime * 0.65 + aSeed) * 0.22;
        p.y += mod(uTime * (0.14 + 0.08 * fract(aSeed * 3.1)), 4.6) - 2.3;
        p.z += cos(uTime * 0.45 + aSeed * 1.7) * 0.16;

        // Post-flash radial expansion wave after 2.50s
        if (uBurst > 0.001) {
          vec2 dir = normalize(p.xy + vec2(0.001));
          p.xy += dir * uBurst * (0.65 + fract(aSeed) * 1.15);
        }

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(0.35, -mv.z);
        // True circle-of-confusion blur factor away from focal distance
        float focusDist = max(1.2, uCamZ + 0.2);
        vBlur = clamp(abs(dist - focusDist) / 2.6, 0.0, 1.0);
        vAlpha = smoothstep(0.35, 0.95, dist) * (0.35 + 0.55 * sin(uTime * 1.9 + aSeed * 5.0) * 0.5 + 0.25);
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
        // Sharp bright pinpoint in focus; creamy radial optical bokeh disc out of focus!
        float edgeSoft = mix(0.28, 0.72, vBlur);
        float disc = smoothstep(1.0, 1.0 - edgeSoft, d);
        float bokehRim = mix(1.0, 0.72 + 0.45 * smoothstep(0.45, 0.85, d), vBlur);
        vec3 col = mix(vec3(0.94, 0.76, 0.36), vec3(1.0, 0.95, 0.78), vWarmth);
        gl_FragColor = vec4(col * 1.15, disc * bokehRim * vAlpha * uOpacity * (1.0 - 0.52 * vBlur));
      }
    `,
  });
  materials.push(dustMat);
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  root.add(dustPoints);

  // Reusable scratch vectors for zero-GC per-frame ribbon calculation
  const pCenter = new THREE.Vector3();
  const pNext = new THREE.Vector3();
  const tang = new THREE.Vector3();
  const side = new THREE.Vector3();

  return {
    root,
    update: (t: number, cameraZ: number) => {
      // Stage positions & modes:
      // 1.20-1.70: Match-cut ring sits smoothly centered behind mic port around Z = -3.8
      // 1.70-2.37: Ring & ribbons converge & collapse around Z = -3.8 -> point!
      // 2.50+:     Detonation shockwave + post-glyph framing ring & brackets around Z = -0.55!
      const isConvergePhase = t >= 1.15 && t < TIME.flash;
      const inLockup = t >= TIME.flash;

      // 1) Hero Ring behavior across phases
      if (isConvergePhase) {
        const matchIn = smoothstep(1.22, 1.66, t);
        const collapseT = spanT(t, TIME.diveEnd, TIME.convergeEnd);
        const collapseEase = easeInQuart(collapseT) * 0.72 + easeInCubic(collapseT) * 0.28;
        const ringR = 1.18 * (1.0 - 0.978 * collapseEase); // 1.18 -> 0.026 exact singularity!

        heroRing.visible = true;
        heroRing.position.set(0, 0, -3.8);
        heroRing.scale.setScalar(ringR);
        heroRing.rotation.set(0.06 * (1 - collapseEase), Math.sin(t * 1.8) * 0.04, t * 0.35);
        ringMat.opacity = matchIn;
        ringMat.emissiveIntensity = 0.55 + collapseEase * 3.8;
      } else if (t >= TIME.decorFollow) {
        // Aperture ring returns AFTER glyphs begin (2.78s -> 3.45s) as crisp framing architecture!
        const followP = easeOutExpo(spanT(t, TIME.decorFollow, 3.50));
        const sweepP = smoothstep(TIME.sweepStart, TIME.sweepEnd, t);
        const sweepBoost = Math.sin(Math.PI * sweepP) * 0.45;
        const flareP = Math.exp(-Math.max(0, t - TIME.finalHit) * 3.2) * (t >= TIME.finalHit ? 1 : 0);

        heroRing.visible = true;
        heroRing.position.set(0, -0.15, -0.64);
        heroRing.scale.setScalar(0.85 + 0.96 * followP); // blooms cleanly to r = 1.81 leaving generous breathing room around 'ፖድካስት'!
        heroRing.rotation.set(0, 0, (1 - followP) * -0.45 + (t - 2.78) * 0.015);
        ringMat.opacity = followP * 0.88;
        ringMat.emissiveIntensity = 0.22 + sweepBoost + flareP * 0.75;
      } else {
        heroRing.visible = false;
      }

      // 2) Collapsed Point Singularity holds tightly for 4 frames (2.37-2.50s) as a blazing pinpoint star!
      if (t >= 2.24 && t <= 2.66) {
        const build = smoothstep(2.24, TIME.convergeEnd, t);
        const holdBreath = t >= TIME.convergeEnd && t < TIME.flash ? 1.0 + Math.sin(t * 95.0) * 0.06 : 1.0;
        const burstFade = t >= TIME.flash ? Math.exp(-(t - TIME.flash) * 20.0) : 1.0;
        const sc = (0.45 + 0.72 * build) * holdBreath * (t >= TIME.flash ? 1.0 + (t - TIME.flash) * 12.0 : 1.0);
        pointCore.visible = true;
        pointCore.position.set(0, 0, inLockup ? 0.0 : -3.8);
        pointCore.scale.setScalar(sc);
        coreMat.uniforms.uOpacity.value = clamp01(build * 1.15 * burstFade);
      } else {
        pointCore.visible = false;
      }

      // 3) Detonation Circular Aperture Shockwave at t = 2.50s (expanding smoothly behind glyphs!)
      if (t >= TIME.flash && t < 3.45) {
        const sp = spanT(t, TIME.flash, 3.40);
        const se = easeOutExpo(sp);
        shockRing.visible = true;
        shockRing.position.set(0, -0.10, -0.25);
        shockRing.scale.setScalar(0.18 + se * 5.2);
        shockMat.opacity = (1.0 - smoothstep(0.05, 0.95, sp)) * 0.85;
      } else {
        shockRing.visible = false;
      }

      // 4) 8 Gold Light Waveform Ribbons finish converging cleanly INTO the point by 2.367s!
      const wfActive = t >= 1.62 && t < 2.385;
      ribbonGroup.visible = wfActive;
      if (wfActive) {
        const arriveP = smoothstep(1.62, 1.88, t);
        const collapseT = spanT(t, TIME.diveEnd, TIME.convergeEnd);
        const collapseEase = easeInQuart(collapseT) * 0.72 + easeInCubic(collapseT) * 0.28;
        const targetR = 1.18 * (1.0 - 0.985 * collapseEase);
        const ribbonTailPull = 1.0 - smoothstep(2.12, TIME.convergeEnd, t); // entire outer span pulls tightly INTO center point by 2.367s!

        for (let i = 0; i < RIBBON_COUNT; i++) {
          const rb = ribbons[i];
          const posAttr = rb.geo.getAttribute("position") as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          rb.mat.uniforms.uAlpha.value = arriveP * smoothstep(2.385, 2.34, t);
          rb.mat.uniforms.uIntensity.value = 1.65 + collapseEase * 1.8;

          const evalPoint = (u: number, out: THREE.Vector3) => {
            const inv = 1.0 - u;
            const radius = targetR + inv * inv * (3.1 * ribbonTailPull);
            const theta = rb.azOffset + t * rb.speedMul + inv * 2.25 * ribbonTailPull;
            const harmonic = Math.sin(u * Math.PI * rb.freqMul - t * 11.0) * 0.34 * inv * ribbonTailPull;
            const x = Math.cos(theta) * (radius + harmonic);
            const y = Math.sin(theta) * (radius + harmonic * 0.85);
            const z = -3.8 + inv * 1.5 * ribbonTailPull * Math.sin(rb.azOffset + u * Math.PI * 0.8) + Math.cos(u * 9.0 - t * 8.0) * 0.14 * inv * ribbonTailPull;
            out.set(x, y, z);
          };

          for (let s = 0; s <= SEGMENTS; s++) {
            const u = s / SEGMENTS;
            evalPoint(u, pCenter);
            evalPoint(Math.min(1.0, u + 0.015), pNext);
            tang.subVectors(pNext, pCenter).normalize();
            // Ribbon faces camera (+Z) cleanly
            side.set(-tang.y, tang.x, 0).normalize();
            const halfW = (0.016 + 0.032 * Math.sin(u * Math.PI)) * (1.0 - 0.55 * collapseEase);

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

      // 5) Minimal Corner Architectural Brackets (follow AFTER glyphs begin @ 2.86s)
      if (t >= 2.84) {
        const bp = easeOutCubic(spanT(t, 2.84, 3.45));
        bracketGroup.visible = true;
        bracketMat.opacity = bp * 0.58;
        cornerGroups.forEach(({ cg, cx, cy, sx, sy }) => {
          const offset = (1 - bp) * 0.22;
          cg.position.set(cx - sx * offset, cy - sy * offset, -0.35);
          cg.scale.setScalar(0.85 + 0.15 * bp);
        });
      } else {
        bracketGroup.visible = false;
      }

      // 6) Small Crimson ON AIR Light switches on at 6.000s (F180) with warm glow
      if (t >= 2.86) {
        onAirGroup.visible = true;
        const housingIn = easeOutCubic(spanT(t, 2.86, 3.42));
        const onP = easeOutExpo(spanT(t, TIME.onAir, TIME.onAir + 0.22));
        const breathe = t >= TIME.onAir ? 0.92 + 0.08 * Math.sin((t - TIME.onAir) * 5.2) : 0;
        const finalBoost = t >= TIME.finalHit ? 1.0 + 0.28 * Math.exp(-(t - TIME.finalHit) * 3.5) : 1.0;

        housingMat.opacity = housingIn;
        jewelMat.opacity = housingIn;
        jewelMat.emissiveIntensity = onP * 3.6 * breathe * finalBoost;
        jewelMat.color.set(onP > 0.1 ? "#E03A2F" : "#240808");
        onAirLight.intensity = onP * 0.55 * breathe * finalBoost;
      } else {
        onAirGroup.visible = false;
      }

      // 7) 3-Depth Optical Dust Motes (present throughout Shot 1 & post-flash atmosphere)
      dustMat.uniforms.uTime.value = t;
      dustMat.uniforms.uCamZ.value = cameraZ;
      const shot1Vis = 1.0 - smoothstep(TIME.diveStart, TIME.diveEnd - 0.08, t);
      const lockupDustVis = easeOutCubic(spanT(t, 2.68, 3.25)); // dust bloom follows glyphs smoothly after ignition!
      dustMat.uniforms.uBurst.value = t >= TIME.flash ? easeOutExpo(spanT(t, TIME.flash, 3.8)) : 0;
      dustMat.uniforms.uOpacity.value = Math.max(shot1Vis * 0.85, lockupDustVis * 0.95);
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
};
