import * as THREE from "three";

const hash2 = (x: number, y: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
};

const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Generates an HDR Float32 Studio Softbox Environment Map aligned EXACTLY to Three.js's
 * equirectUv convention: u = atan(dir.z, dir.x)/(2*PI) + 0.5 -> +Z camera face is at u=0.75 (phi=+PI/2)!
 *
 * Lighting design (ManvsMachine / horology product photography):
 *  - Warm obsidian base (#0B0907) + cool indigo (#0D1220) negative fill below horizon
 *  - Sharp lower-edge front-horizon gold softbox strip slicing cleanly mid-letter across +Z faces
 *  - Upper-left & upper-right high-contrast golden rim strips illuminating woven wires & bevels
 *  - Lower bronze kick card catching bottom bevel chamfers cleanly against dark backdrop
 */
export const createStudioEnvMap = (renderer: THREE.WebGLRenderer): THREE.Texture => {
  const width = 1024;
  const height = 512;
  const data = new Float32Array(width * height * 4);

  // Linear equivalents of #0B0907 (warm) and #0D1220 (cool indigo)
  const baseWarm = [0.0012, 0.0008, 0.0005];
  const coolIndigo = [0.0015, 0.0032, 0.0110];

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    const theta = (v - 0.5) * Math.PI;
    const degEl = (theta * 180) / Math.PI;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);
      // Match Three.js equirectUv: u = atan(dir.z, dir.x)/(2*PI) + 0.5
      const phi = (u - 0.5) * Math.PI * 2;
      const dx = cosT * Math.cos(phi);
      const dy = sinT;
      const dz = cosT * Math.sin(phi);

      // Camera-centered azimuth (0 deg = straight toward +Z camera!)
      const azCam = (Math.atan2(dx, dz) * 180) / Math.PI;

      // Dark studio cyclorama with indigo lower-corner shadows
      const indigoMix = smoothstep(-2, -45, degEl) * (0.45 + 0.55 * Math.sin((azCam * Math.PI) / 180) ** 2);
      let r = baseWarm[0] * (1 - indigoMix) + coolIndigo[0] * indigoMix;
      let g = baseWarm[1] * (1 - indigoMix) + coolIndigo[1] * indigoMix;
      let b = baseWarm[2] * (1 - indigoMix) + coolIndigo[2] * indigoMix;

      // Cool indigo oblique fill card (left-lower quadrant contrast against warm gold bevels!)
      const sideIndigo =
        smoothstep(-105, -75, azCam) *
        (1 - smoothstep(-32, -16, azCam)) *
        smoothstep(-42, -14, degEl) *
        (1 - smoothstep(12, 30, degEl));
      r += sideIndigo * 0.08;
      g += sideIndigo * 0.22;
      b += sideIndigo * 0.68;

      // 1) HERO HARD-HORIZON FRONT SOFTBOX (centered straight toward +Z camera faces!)
      // Positioned across front face elevation [ -2.2 .. +6.3 deg ]:
      // Crisp lower edge slices diagonally right across MID-LETTER (el ≈ +1.4 deg), leaving upper glyphs gleaming
      // #FFF1C2/#F0C766/#D9A23A and lower half rich #B07A1C/#6E4A0F/#2E1E05 bronze without overexposure clipping!
      const cutLine = 1.4 + azCam * 0.085;
      const hardBand = smoothstep(cutLine - 0.35, cutLine + 0.45, degEl); // razor 0.8-deg reflection horizon!
      const topFalloff = 1 - smoothstep(24, 44, degEl);
      const azWindow = 1 - smoothstep(42, 70, Math.abs(azCam));
      const frontBox = hardBand * topFalloff * azWindow;
      const edgeHot = 1 - smoothstep(cutLine, cutLine + 12, degEl);
      r += frontBox * (1.85 + 2.55 * edgeHot);
      g += frontBox * (1.18 + 2.05 * edgeHot);
      b += frontBox * (0.28 + 0.95 * edgeHot);

      // Warm dark bronze negative-fill below horizon cut (never muddy grey — sculpted #6E4A0F -> #2E1E05)
      const lowerBronzeZone = (1 - hardBand) * smoothstep(-28, -4, degEl) * azWindow;
      r += lowerBronzeZone * 0.24;
      g += lowerBronzeZone * 0.125;
      b += lowerBronzeZone * 0.024;

      // 2) UPPER-LEFT RIM KEY STRIP (blazing catchlights on macro woven mesh & left bevels)
      const rimUL =
        smoothstep(-88, -72, azCam) *
        (1 - smoothstep(-30, -18, azCam)) *
        smoothstep(14, 24, degEl) *
        (1 - smoothstep(52, 68, degEl));
      r += rimUL * 8.5;
      g += rimUL * 5.8;
      b += rimUL * 1.9;

      // 3) UPPER-RIGHT ACCENT KICKER STRIP (warm gold counter-highlight)
      const rimUR =
        smoothstep(30, 42, azCam) *
        (1 - smoothstep(78, 92, azCam)) *
        smoothstep(12, 22, degEl) *
        (1 - smoothstep(46, 62, degEl));
      r += rimUR * 5.4;
      g += rimUR * 3.4;
      b += rimUR * 0.95;

      // 4) SIDE-REAR RIM KICKERS (carve out 3D depth on curved mesh dome & extruded side walls)
      const sideRim =
        smoothstep(96, 108, Math.abs(azCam)) *
        (1 - smoothstep(148, 165, Math.abs(azCam))) *
        smoothstep(-4, 10, degEl) *
        (1 - smoothstep(42, 58, degEl));
      r += sideRim * 9.5;
      g += sideRim * 6.2;
      b += sideRim * 1.9;

      // 5) LOWER WARM BRONZE BOUNCE STRIP (illuminates bottom bevel chamfers smoothly without killing dark body)
      const lowerBounce =
        (1 - smoothstep(50, 82, Math.abs(azCam))) *
        smoothstep(-44, -30, degEl) *
        (1 - smoothstep(-16, -8, degEl));
      r += lowerBounce * 1.65;
      g += lowerBounce * 0.96;
      b += lowerBounce * 0.24;

      const gJitter = 0.985 + 0.03 * hash2(x * 0.13, y * 0.13);
      const idx = (y * width + x) * 4;
      data[idx] = r * gJitter;
      data[idx + 1] = g * gJitter;
      data[idx + 2] = b * gJitter;
      data[idx + 3] = 1.0;
    }
  }

  const hdrTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  hdrTex.mapping = THREE.EquirectangularReflectionMapping;
  hdrTex.colorSpace = THREE.LinearSRGBColorSpace;
  hdrTex.magFilter = THREE.LinearFilter;
  hdrTex.minFilter = THREE.LinearFilter;
  hdrTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(hdrTex);
  hdrTex.dispose();
  pmrem.dispose();
  return envRT.texture;
};

/**
 * Generates seamless brushed metallic bump & roughness maps for luxury micro-surface texture.
 */
export const createBrushedMetalMaps = (
  size = 512,
): { roughnessMap: THREE.DataTexture; bumpMap: THREE.DataTexture } => {
  const rData = new Uint8Array(size * size * 4);
  const bData = new Uint8Array(size * size * 4);

  const rowBias = new Float32Array(size);
  for (let y = 0; y < size; y++) {
    rowBias[y] = (hash2(y * 0.71, 13.7) - 0.5) * 0.6 + (hash2(y * 3.17, 91.3) - 0.5) * 0.4;
  }

  for (let y = 0; y < size; y++) {
    const rb = rowBias[y];
    for (let x = 0; x < size; x++) {
      const streak =
        rb * 0.72 +
        (hash2(Math.floor(x / 20), y * 1.13) - 0.5) * 0.18 +
        (hash2(x * 0.25, y * 1.7) - 0.5) * 0.1;
      const roughVal = Math.max(0, Math.min(255, Math.round(135 + streak * 65)));
      const bumpVal = Math.max(0, Math.min(255, Math.round(128 + streak * 88)));

      const idx = (y * size + x) * 4;
      rData[idx] = roughVal;
      rData[idx + 1] = roughVal;
      rData[idx + 2] = roughVal;
      rData[idx + 3] = 255;

      bData[idx] = bumpVal;
      bData[idx + 1] = bumpVal;
      bData[idx + 2] = bumpVal;
      bData[idx + 3] = 255;
    }
  }

  const roughnessMap = new THREE.DataTexture(rData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.DataTexture(bData, size, size, THREE.RGBAFormat);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.needsUpdate = true;

  return { roughnessMap, bumpMap };
};
