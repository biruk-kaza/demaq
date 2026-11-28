import * as THREE from "three";

export type MicGrilleRig = {
  root: THREE.Group;
  update: (t: number) => void;
  dispose: () => void;
};

/**
 * Generates an indexed cylindrical tube segment mesh along a 3D point polyline
 * and appends it cleanly into flat vertex/normal/uv/index arrays (single drawcall!).
 */
const appendTube = (
  pts: THREE.Vector3[],
  radius: number,
  radialSegs: number,
  positions: number[],
  normals: number[],
  uvs: number[],
  indices: number[],
  wirePhase: number,
) => {
  const baseVert = positions.length / 3;
  const nPts = pts.length;
  const up = new THREE.Vector3(0, 0, 1);
  const tangent = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i < nPts; i++) {
    if (i === 0) tangent.subVectors(pts[1], pts[0]);
    else if (i === nPts - 1) tangent.subVectors(pts[nPts - 1], pts[nPts - 2]);
    else tangent.subVectors(pts[i + 1], pts[i - 1]);
    tangent.normalize();

    // Parallel frame relative to Z-axis dome normal for clean twist-free UV/normals
    binormal.crossVectors(tangent, up);
    if (binormal.lengthSq() < 1e-6) binormal.set(1, 0, 0);
    else binormal.normalize();
    normal.crossVectors(binormal, tangent).normalize();

    const u = (i / (nPts - 1)) * 4.0 + wirePhase;
    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const nx = binormal.x * ca + normal.x * sa;
      const ny = binormal.y * ca + normal.y * sa;
      const nz = binormal.z * ca + normal.z * sa;

      positions.push(pts[i].x + nx * radius, pts[i].y + ny * radius, pts[i].z + nz * radius);
      normals.push(nx, ny, nz);
      uvs.push(u, j / radialSegs);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < nPts - 1; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = baseVert + i * stride + j;
      const b = baseVert + (i + 1) * stride + j;
      const c = baseVert + (i + 1) * stride + (j + 1);
      const d = baseVert + i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
};

/**
 * Builds an authentic multi-depth 3D dynamic microphone capsule grille:
 *  - Interlaced sinusoidal warp & weft metallic wire lattice (true cylindrical 3D weave)
 *  - Central machined 24k-gold & dark-gunmetal beveled circular acoustic aperture bezel
 *  - Secondary recessed fine metallic gauze & dark acoustic baffle chamber for true parallax
 *  - Single physical voice-pressure ripple & radiant gold wave propagation in GPU vertex/fragment shaders
 *  - One tiny #E03A2F micro status LED flicker on the outer housing flange
 */
export const createMicGrilleRig = (
  metalMaps: { roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture },
): MicGrilleRig => {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const domeRadius = 3.45;
  const portInnerR = 0.62;
  const portOuterR = 0.80;
  const maxSpan = 3.10;

  const domeZ = (x: number, y: number): number => {
    const r2 = x * x + y * y;
    const inside = Math.max(0.05, domeRadius * domeRadius - r2);
    return Math.sqrt(inside) - domeRadius + 0.14;
  };

  // 1) Woven 3D cylindrical metal wire dome geometry (warp + weft strands ending cleanly at circular bezel collar)
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pitch = 0.165;
  const lineCount = 18; // -lineCount..+lineCount fills full 4K macro frame cleanly!
  const sampleStep = 0.045;
  const wireRadius = 0.024;
  const weaveAmp = 0.020;

  const buildDirection = (isWarp: boolean) => {
    for (let idx = -lineCount; idx <= lineCount; idx++) {
      const fixed = idx * pitch;
      if (Math.abs(fixed) > maxSpan - 0.1) continue;

      let segment: THREE.Vector3[] = [];
      const flushSeg = () => {
        if (segment.length >= 4) {
          appendTube(segment, wireRadius, 8, positions, normals, uvs, indices, idx * 0.37);
        }
        segment = [];
      };

      const maxVar = Math.sqrt(Math.max(0, maxSpan * maxSpan - fixed * fixed));
      const steps = Math.max(8, Math.floor((maxVar * 2) / sampleStep));

      for (let s = 0; s <= steps; s++) {
        const v = -maxVar + (s / steps) * (maxVar * 2);
        const x = isWarp ? v : fixed;
        const y = isWarp ? fixed : v;
        const r = Math.hypot(x, y);

        if (r < portOuterR - 0.05) {
          flushSeg();
          continue;
        }

        // Sinusoidal over/under alternating interlock phase!
        const phaseAlong = (v / pitch) * Math.PI;
        const sign = idx % 2 === 0 ? 1 : -1;
        const offset = (isWarp ? 1 : -1) * sign * Math.cos(phaseAlong) * weaveAmp;
        const z = domeZ(x, y) + offset;
        segment.push(new THREE.Vector3(x, y, z));
      }
      flushSeg();
    }
  };

  buildDirection(true);
  buildDirection(false);

  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  wireGeo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  wireGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  wireGeo.setIndex(indices);
  geometries.push(wireGeo);

  const rippleUniforms = {
    uTime: { value: 0 },
    uPulse1: { value: 1.0 },
    uPulse2: { value: 0.0 },
  };

  const wireMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#131722"),
    metalness: 0.96,
    roughness: 0.22,
    roughnessMap: metalMaps.roughnessMap,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.0028,
    envMapIntensity: 1.45,
    clearcoat: 0.30,
    clearcoatRoughness: 0.16,
  });

  wireMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = rippleUniforms.uTime;
    shader.uniforms.uPulse1 = rippleUniforms.uPulse1;
    shader.uniforms.uPulse2 = rippleUniforms.uPulse2;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        varying float vPulseWave;
        varying float vRadial;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float rDist = length(transformed.xy);
        vRadial = rDist;
        // Tight focused acoustic pulse wave crest visible on Frame 1 (r ~ 1.15) + Beat 1 (0.50s)
        float w1Center = 1.15 + uTime * 2.25;
        float w1 = exp(-pow((rDist - w1Center) / 0.11, 2.0)) * cos((rDist - w1Center) * 18.0) * (1.0 - smoothstep(0.60, 1.30, uTime));
        float w2Center = 0.78 + max(0.0, uTime - 0.48) * 2.40;
        float w2 = exp(-pow((rDist - w2Center) / 0.10, 2.0)) * cos((rDist - w2Center) * 20.0) * smoothstep(0.42, 0.52, uTime) * (1.0 - smoothstep(1.05, 1.55, uTime));
        float waveDisp = (w1 * 0.056 + w2 * 0.044);
        transformed.z += waveDisp;
        vPulseWave = max(0.0, exp(-pow((rDist - w1Center) / 0.095, 2.0)) * (1.0 - smoothstep(0.60, 1.35, uTime)) * 1.05
                      + exp(-pow((rDist - w2Center) / 0.09, 2.0)) * smoothstep(0.42, 0.52, uTime) * (1.0 - smoothstep(1.05, 1.55, uTime)) * 0.85);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying float vPulseWave;
        varying float vRadial;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        // Razor-narrow molten gold voice wave crest leaving woven gunmetal steel dark & tactile!
        vec3 pulseCol = mix(vec3(0.72, 0.38, 0.05), vec3(1.0, 0.88, 0.50), clamp(vPulseWave, 0.0, 1.0));
        totalEmissiveRadiance += pulseCol * pow(vPulseWave, 1.8) * 0.88;`,
      );
  };
  materials.push(wireMat);

  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  root.add(wireMesh);

  // 2) Precision CNC-Machined Central Gold & Gunmetal Circular Aperture Collar (Match-Cut Element!)
  const collarProfile: THREE.Vector2[] = [
    new THREE.Vector2(portInnerR - 0.005, -0.52), // deep inner acoustic barrel wall
    new THREE.Vector2(portInnerR, -0.02),
    new THREE.Vector2(portInnerR + 0.032, 0.145), // crisp bright inner gold bevel edge!
    new THREE.Vector2(portOuterR - 0.045, 0.155), // brushed face land
    new THREE.Vector2(portOuterR, 0.095), // outer step chamfer
    new THREE.Vector2(portOuterR, -0.22),
  ];
  const collarGeo = new THREE.LatheGeometry(collarProfile, 96);
  collarGeo.rotateX(Math.PI / 2); // Lathe revolves around Y -> align axis to +Z
  geometries.push(collarGeo);

  const collarMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#E2AF48"),
    metalness: 1.0,
    roughness: 0.17,
    roughnessMap: metalMaps.roughnessMap,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.0018,
    envMapIntensity: 1.65,
    clearcoat: 0.35,
    clearcoatRoughness: 0.12,
    emissive: new THREE.Color("#F0C766"),
    emissiveIntensity: 0.18,
  });
  materials.push(collarMat);
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  root.add(collarMesh);

  // Inner ultra-bright chamfer ring accent facing the dive camera (matches the floating gold ring!)
  const innerRimGeo = new THREE.TorusGeometry(portInnerR + 0.015, 0.014, 20, 96);
  geometries.push(innerRimGeo);
  const innerRimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#FFF1C2"),
    metalness: 1.0,
    roughness: 0.14,
    envMapIntensity: 1.65,
    emissive: new THREE.Color("#E8A33D"),
    emissiveIntensity: 0.25,
  });
  materials.push(innerRimMat);
  const innerRimMesh = new THREE.Mesh(innerRimGeo, innerRimMat);
  innerRimMesh.position.set(0, 0, 0.13);
  root.add(innerRimMesh);

  // Dark anodized gunmetal secondary retaining bezel framing the gold collar
  const outerHousingGeo = new THREE.TorusGeometry(portOuterR + 0.04, 0.042, 20, 96);
  geometries.push(outerHousingGeo);
  const darkMetalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#181B24"),
    metalness: 0.92,
    roughness: 0.32,
    roughnessMap: metalMaps.roughnessMap,
    envMapIntensity: 1.15,
  });
  materials.push(darkMetalMat);
  const outerHousingMesh = new THREE.Mesh(outerHousingGeo, darkMetalMat);
  outerHousingMesh.position.set(0, 0, 0.07);
  root.add(outerHousingMesh);

  // 3) Deep Inner Parallax Layers (recessed fine dark capsule transducer throat + staggered acoustic mesh — NO bicycle spokes!)
  const baffleGroup = new THREE.Group();
  const innerBackingMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#0B0C10"),
    metalness: 0.78,
    roughness: 0.48,
    roughnessMap: metalMaps.roughnessMap,
    envMapIntensity: 0.7,
    side: THREE.DoubleSide,
  });
  materials.push(innerBackingMat);

  // Outer recessed dark acoustic chamber cone behind outer mesh
  const coneGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.55, -1.25),
      new THREE.Vector2(0.74, -0.55),
      new THREE.Vector2(1.45, -0.32),
      new THREE.Vector2(2.65, -0.82),
    ],
    72,
  );
  coneGeo.rotateX(Math.PI / 2);
  geometries.push(coneGeo);
  const coneMesh = new THREE.Mesh(coneGeo, innerBackingMat);
  baffleGroup.add(coneMesh);

  // Recessed precision rings & dark capsule diaphragm collar inside throat (strong Z-parallax!)
  const baffleRadii = [
    { r: 1.55, z: -0.26, tube: 0.022, mat: darkMetalMat },
    { r: 0.96, z: -0.42, tube: 0.018, mat: darkMetalMat },
    { r: 0.56, z: -0.68, tube: 0.015, mat: collarMat },
    { r: 0.36, z: -0.96, tube: 0.011, mat: innerRimMat },
  ];
  baffleRadii.forEach((b) => {
    const g = new THREE.TorusGeometry(b.r, b.tube, 16, 84);
    geometries.push(g);
    const m = new THREE.Mesh(g, b.mat);
    m.position.z = b.z;
    baffleGroup.add(m);
  });
  root.add(baffleGroup);

  // Focused luminous gold voice-pulse ring & deep warm capsule diaphragm glow (dark surround, hot gold pulse!)
  const coreGlowGeo = new THREE.CircleGeometry(0.62, 64);
  geometries.push(coreGlowGeo);
  const coreGlowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uEnergy: { value: 1.0 },
      uTime: { value: 0.0 },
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
      uniform float uEnergy;
      uniform float uTime;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        // Thin luminous golden acoustic core ring inside a deep dark transducer throat!
        float pulseRing = exp(-pow((d - 0.40) / 0.045, 2.0));
        float tinyCore = exp(-d * d * 24.0);
        float ripple = 0.76 + 0.24 * sin(d * 22.0 - uTime * 16.0);
        vec3 col = mix(vec3(0.84, 0.48, 0.10), vec3(1.0, 0.93, 0.72), clamp(tinyCore + pulseRing * 0.75, 0.0, 1.0));
        float alpha = (tinyCore * 0.68 + pulseRing * 0.72 * ripple) * uEnergy * (1.0 - smoothstep(0.68, 0.95, d));
        gl_FragColor = vec4(col * 0.95, alpha);
      }
    `,
  });
  materials.push(coreGlowMat);
  const coreGlowMesh = new THREE.Mesh(coreGlowGeo, coreGlowMat);
  coreGlowMesh.position.set(0, 0, -0.68);
  root.add(coreGlowMesh);

  // 4) Single Miniature Crimson #E03A2F Status LED Flicker inside Shot 1 (ONLY Shot 1 accent!)
  const ledBezelGeo = new THREE.TorusGeometry(0.036, 0.011, 12, 32);
  const ledCoreGeo = new THREE.SphereGeometry(0.025, 16, 16);
  geometries.push(ledBezelGeo, ledCoreGeo);
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#E03A2F") });
  materials.push(ledMat);

  const ledGroup = new THREE.Group();
  const ledBezel = new THREE.Mesh(ledBezelGeo, darkMetalMat);
  const ledCore = new THREE.Mesh(ledCoreGeo, ledMat);
  ledGroup.add(ledBezel, ledCore);
  ledGroup.position.set(0.62, -0.58, 0.10);
  ledGroup.lookAt(0.75, -0.70, 1.20);
  root.add(ledGroup);

  const ledPoint = new THREE.PointLight("#E03A2F", 0, 0.8, 2.0);
  ledPoint.position.set(0.62, -0.58, 0.16);
  root.add(ledPoint);

  return {
    root,
    update: (t: number) => {
      rippleUniforms.uTime.value = t;
      coreGlowMat.uniforms.uTime.value = t;

      // Strong luminous hook pulse on Frame 1 (t=0.0), intensifying smoothly as camera dives
      const f1Hook = Math.exp(-t * 2.2);
      const diveGlow = Math.max(0, Math.min(1, (t - 1.15) / 0.52));
      const energy = 0.42 + f1Hook * 0.62 + diveGlow * 0.95;
      coreGlowMat.uniforms.uEnergy.value = energy;

      // Inner collar rim brightens smoothly cleanly into the match-cut thin gold ring at t=1.70s!
      innerRimMat.emissiveIntensity = 0.20 + f1Hook * 0.35 + diveGlow * 1.10;
      collarMat.emissiveIntensity = 0.04 + f1Hook * 0.12 + diveGlow * 0.35;

      // Single crisp brief crimson #E03A2F flicker around 0.40s .. 0.66s inside Shot 1
      const flkEnv =
        Math.exp(-Math.pow((t - 0.44) / 0.035, 2)) +
        0.75 * Math.exp(-Math.pow((t - 0.56) / 0.045, 2));
      const ledOn = t < 1.35 ? Math.min(1.0, flkEnv) : 0;
      ledMat.color.set("#E03A2F").multiplyScalar(0.18 + ledOn * 2.8);
      ledPoint.intensity = ledOn * 0.42;

      // Disappear cleanly behind camera plane after Dive completes (t > 1.72s)
      root.visible = t < 1.78;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
};
