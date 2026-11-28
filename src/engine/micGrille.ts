import * as THREE from "three";

export type MicGrilleRig = {
  root: THREE.Group;
  update: (t: number) => void;
  dispose: () => void;
};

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
 * Photoreal multi-depth 3D dynamic microphone capsule grille:
 *  - Dark matte charcoal acoustic scrim liner behind woven metal wires (blocks background bleed!)
 *  - Precision socketed woven metallic mesh dome with 120 BPM acoustic pulse displacement shader
 *  - Machined CNC 24k-gold & dark anodized gunmetal circular aperture collar (match-cut source!)
 *  - 12-blade recessed dark titanium phase-plug turbine throat for unmistakable Z-parallax
 *  - Sharp luminous golden voice pulse wave ring inside the dark transducer cavity
 *  - One micro crimson #E03A2F status LED pocket inside Shot 1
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
  const maxSpan = 3.12;

  const domeZ = (x: number, y: number): number => {
    const r2 = x * x + y * y;
    const inside = Math.max(0.05, domeRadius * domeRadius - r2);
    return Math.sqrt(inside) - domeRadius + 0.14;
  };

  // 1) Woven 3D cylindrical metal mesh ending cleanly INSIDE portOuterR collar seat
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pitch = 0.175;
  const lineCount = 16;
  const sampleStep = 0.058;
  const wireRadius = 0.025;
  const weaveAmp = 0.020;

  const buildDirection = (isWarp: boolean) => {
    for (let idx = -lineCount; idx <= lineCount; idx++) {
      const fixed = idx * pitch;
      if (Math.abs(fixed) > maxSpan - 0.1) continue;

      let segment: THREE.Vector3[] = [];
      const flushSeg = () => {
        if (segment.length >= 4) {
          appendTube(segment, wireRadius, 6, positions, normals, uvs, indices, idx * 0.37);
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

        // Terminate cleanly inside outer bezel seat (r = portOuterR - 0.04 -> hidden under collar rim!)
        if (r < portOuterR - 0.04) {
          flushSeg();
          continue;
        }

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
  };

  const wireMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#141926"),
    metalness: 0.96,
    roughness: 0.24,
    roughnessMap: metalMaps.roughnessMap,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.0028,
    envMapIntensity: 1.38,
    clearcoat: 0.32,
    clearcoatRoughness: 0.16,
  });

  wireMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = rippleUniforms.uTime;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        varying float vPulseWave;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float rDist = length(transformed.xy);
        // Repeating 120 BPM acoustic pulse waves radiating across woven mesh from F0 -> F210 (0..3.50s)
        float waveDisp = 0.0;
        float glowAcc = 0.0;
        // Pulse 0 active RIGHT on Frame 1 (t=0.0 -> r=1.18), plus beats at 0.5, 1.0, 2.0, 3.0s
        for (int k = 0; k < 5; k++) {
          float tBeat = k == 0 ? -0.14 : (k == 1 ? 0.50 : (k == 2 ? 1.00 : (k == 3 ? 2.00 : 3.00)));
          float dt = uTime - tBeat;
          if (dt >= 0.0 && dt < 1.35) {
            float cR = 0.78 + dt * 2.25;
            float env = smoothstep(0.0, 0.05, dt) * (1.0 - smoothstep(0.45, 1.30, dt));
            float w = exp(-pow((rDist - cR) / 0.11, 2.0));
            waveDisp += w * cos((rDist - cR) * 18.0) * env * 0.048;
            glowAcc += exp(-pow((rDist - cR) / 0.09, 2.0)) * env * 0.92;
          }
        }
        transformed.z += waveDisp;
        vPulseWave = glowAcc;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying float vPulseWave;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        vec3 pulseCol = mix(vec3(0.75, 0.42, 0.08), vec3(1.0, 0.90, 0.56), clamp(vPulseWave, 0.0, 1.0));
        totalEmissiveRadiance += pulseCol * pow(clamp(vPulseWave, 0.0, 1.4), 1.65) * 0.92;`,
      );
  };
  materials.push(wireMat);
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  root.add(wireMesh);

  // 1b) Dark Acoustic Charcoal Scrim Backing Dome + Outer Anodized Microphone Shroud Ring
  // Prevents background fog from leaking between wires and gives authentic studio hardware silhouette!
  const scrimProfile: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const r = portOuterR - 0.02 + (i / 20) * (maxSpan - portOuterR + 0.06);
    scrimProfile.push(new THREE.Vector2(r, domeZ(r, 0) - 0.09));
  }
  scrimProfile.push(new THREE.Vector2(3.85, domeZ(maxSpan, 0) - 0.42));
  const scrimGeo = new THREE.LatheGeometry(scrimProfile, 72);
  scrimGeo.rotateX(Math.PI / 2);
  geometries.push(scrimGeo);

  const scrimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#07080C"),
    metalness: 0.15,
    roughness: 0.92,
    envMapIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  materials.push(scrimMat);
  const scrimMesh = new THREE.Mesh(scrimGeo, scrimMat);
  root.add(scrimMesh);

  // Outer machined gunmetal body shroud framing edge of dome
  const bodyRingGeo = new THREE.TorusGeometry(3.05, 0.18, 16, 96);
  geometries.push(bodyRingGeo);
  const darkMetalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#161922"),
    metalness: 0.92,
    roughness: 0.32,
    roughnessMap: metalMaps.roughnessMap,
    envMapIntensity: 1.15,
  });
  materials.push(darkMetalMat);
  const bodyRing = new THREE.Mesh(bodyRingGeo, darkMetalMat);
  bodyRing.position.z = domeZ(3.05, 0) - 0.02;
  root.add(bodyRing);

  // 2) Precision CNC-Machined Central 24k Gold Circular Aperture Collar (Match-Cut Element!)
  const collarProfile: THREE.Vector2[] = [
    new THREE.Vector2(portInnerR - 0.004, -0.58),
    new THREE.Vector2(portInnerR, -0.02),
    new THREE.Vector2(portInnerR + 0.032, 0.145),
    new THREE.Vector2(portOuterR - 0.042, 0.155),
    new THREE.Vector2(portOuterR + 0.02, 0.095),
    new THREE.Vector2(portOuterR + 0.02, -0.18),
  ];
  const collarGeo = new THREE.LatheGeometry(collarProfile, 96);
  collarGeo.rotateX(Math.PI / 2);
  geometries.push(collarGeo);

  const collarMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#D9A23A"),
    metalness: 1.0,
    roughness: 0.17,
    roughnessMap: metalMaps.roughnessMap,
    bumpMap: metalMaps.bumpMap,
    bumpScale: 0.0018,
    envMapIntensity: 1.55,
    clearcoat: 0.35,
    clearcoatRoughness: 0.12,
    emissive: new THREE.Color("#F0C766"),
    emissiveIntensity: 0.12,
  });
  materials.push(collarMat);
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  root.add(collarMesh);

  const innerRimGeo = new THREE.TorusGeometry(portInnerR + 0.015, 0.014, 18, 96);
  geometries.push(innerRimGeo);
  const innerRimMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#FFF1C2"),
    metalness: 1.0,
    roughness: 0.14,
    envMapIntensity: 1.65,
    emissive: new THREE.Color("#E8A33D"),
    emissiveIntensity: 0.22,
  });
  materials.push(innerRimMat);
  const innerRimMesh = new THREE.Mesh(innerRimGeo, innerRimMat);
  innerRimMesh.position.set(0, 0, 0.13);
  root.add(innerRimMesh);

  const outerHousingGeo = new THREE.TorusGeometry(portOuterR + 0.04, 0.044, 18, 96);
  geometries.push(outerHousingGeo);
  const outerHousingMesh = new THREE.Mesh(outerHousingGeo, darkMetalMat);
  outerHousingMesh.position.set(0, 0, 0.07);
  root.add(outerHousingMesh);

  // 3) Deep Inner Parallax Chamber + 12 Full-Span Precision Acoustic Turbine Louvers (seated wall-to-boss!)
  const throatGroup = new THREE.Group();
  const throatWallGeo = new THREE.CylinderGeometry(portInnerR + 0.01, 0.56, 1.35, 64, 1, true);
  throatWallGeo.rotateX(Math.PI / 2);
  geometries.push(throatWallGeo);
  const throatWallMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#07080D"),
    metalness: 0.45,
    roughness: 0.72,
    roughnessMap: metalMaps.roughnessMap,
    envMapIntensity: 0.25,
    side: THREE.BackSide,
  });
  materials.push(throatWallMat);
  const throatWall = new THREE.Mesh(throatWallGeo, throatWallMat);
  throatWall.position.z = -0.68;
  throatGroup.add(throatWall);

  // Dark matte backplane disc behind turbine louvers (deep velvet capsule cavity, blocks yellow wash!)
  const baffleBackGeo = new THREE.CircleGeometry(0.62, 64);
  geometries.push(baffleBackGeo);
  const baffleBack = new THREE.Mesh(baffleBackGeo, scrimMat);
  baffleBack.position.set(0, 0, -0.88);
  throatGroup.add(baffleBack);

  // 12 symmetrical machined dark-gunmetal turbine louvers spanning cleanly hub (r=0.20) -> wall (r=0.62)
  const bladeGeo = new THREE.BoxGeometry(0.43, 0.014, 0.22);
  geometries.push(bladeGeo);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const pivot = new THREE.Group();
    const blade = new THREE.Mesh(bladeGeo, darkMetalMat);
    blade.position.set(0.415, 0, -0.46);
    blade.rotation.x = 0.56;
    pivot.add(blade);
    pivot.rotation.z = ang;
    throatGroup.add(pivot);
  }

  // Deep machined dark-gold acoustic phase-plug dome & precision collar (z = -0.82)
  const capDomeGeo = new THREE.SphereGeometry(0.20, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.5);
  capDomeGeo.rotateX(Math.PI / 2);
  geometries.push(capDomeGeo);
  const capDome = new THREE.Mesh(capDomeGeo, collarMat);
  capDome.position.set(0, 0, -0.84);
  throatGroup.add(capDome);

  const deepRimGeo = new THREE.TorusGeometry(0.23, 0.015, 16, 72);
  geometries.push(deepRimGeo);
  const deepRim = new THREE.Mesh(deepRimGeo, innerRimMat);
  deepRim.position.set(0, 0, -0.78);
  throatGroup.add(deepRim);

  root.add(throatGroup);

  // Focused razor-clean luminous acoustic diaphragm shock ring (dark center cap, crisp hot gold resonance!)
  const coreGlowGeo = new THREE.CircleGeometry(0.58, 64);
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
        // Tight focused diaphragm ring around central dome cap (NO murky fog disk!)
        float pulsePos = 0.44 + 0.16 * fract(uTime * 2.0);
        float ring1 = exp(-pow((d - 0.46) / 0.036, 2.0));
        float ringWave = exp(-pow((d - pulsePos) / 0.032, 2.0)) * (1.0 - fract(uTime * 2.0));
        float coreGlint = exp(-d * d * 42.0);
        vec3 col = mix(vec3(0.86, 0.52, 0.12), vec3(1.0, 0.94, 0.72), clamp(ring1 + coreGlint, 0.0, 1.0));
        float alpha = (coreGlint * 0.55 + ring1 * 0.78 + ringWave * 0.62) * uEnergy * (1.0 - smoothstep(0.75, 0.96, d));
        gl_FragColor = vec4(col * 0.95, alpha);
      }
    `,
  });
  materials.push(coreGlowMat);
  const coreGlowMesh = new THREE.Mesh(coreGlowGeo, coreGlowMat);
  coreGlowMesh.position.set(0, 0, -0.78);
  root.add(coreGlowMesh);

  // 4) Single Miniature Crimson #E03A2F Status LED Flicker inside Shot 1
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

  const ledPoint = new THREE.PointLight("#E03A2F", 0, 0.85, 2.0);
  ledPoint.position.set(0.62, -0.58, 0.16);
  root.add(ledPoint);

  return {
    root,
    update: (t: number) => {
      rippleUniforms.uTime.value = t;
      coreGlowMat.uniforms.uTime.value = t;

      const f1Hook = Math.exp(-t * 2.2);
      const beatGlow = Math.exp(-Math.max(0, (t % 0.5)) * 5.0) * 0.35;
      const diveGlow = Math.max(0, Math.min(1, (t - 3.45) / 0.78));
      coreGlowMat.uniforms.uEnergy.value = 0.48 + f1Hook * 0.58 + beatGlow + diveGlow * 1.1;

      innerRimMat.emissiveIntensity = 0.20 + f1Hook * 0.32 + diveGlow * 1.25;
      collarMat.emissiveIntensity = 0.04 + f1Hook * 0.10 + diveGlow * 0.35;

      // Single crisp brief crimson #E03A2F flicker around 1.45s .. 1.72s in Shot 1
      const flkEnv =
        Math.exp(-Math.pow((t - 1.48) / 0.035, 2)) +
        0.75 * Math.exp(-Math.pow((t - 1.62) / 0.045, 2));
      const ledOn = t < 3.6 ? Math.min(1.0, flkEnv) : 0;
      ledMat.color.set("#E03A2F").multiplyScalar(0.14 + ledOn * 2.9);
      ledPoint.intensity = ledOn * 0.48;

      // Disappear cleanly behind camera once Dive completes (t > 4.28s)
      root.visible = t < 4.30;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
};
