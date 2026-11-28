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
 * equirectUv convention: u = atan(dir.z, dir.x)/(2*PI) + 0.5 -> +Z camera face is at u=0.75 (phi=+PI/2).
 *
 * Calibrated for true 6-stop sculpted 24k gold (#FFF1C2 / #F0C766 / #D9A23A / #B07A1C / #6E4A0F / #2E1E05)
 * with a razor-sharp diagonal reflection horizon mid-letter and crisp indigo negative fill (#0D1220).
 */
export const createStudioEnvMap = (renderer: THREE.WebGLRenderer): THREE.Texture => {
  const width = 512;
  const height = 256;
  const data = new Float32Array(width * height * 4);

  // Deep obsidian (#0B0907) & cool indigo shadow (#0D1220) base fill
  const baseWarm = [0.001, 0.0007, 0.00045];
  const coolIndigo = [0.0014, 0.003, 0.0105];

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    const theta = (v - 0.5) * Math.PI;
    const degEl = (theta * 180) / Math.PI;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);
      const phi = (u - 0.5) * Math.PI * 2;
      const dx = cosT * Math.cos(phi);
      const dy = sinT;
      const dz = cosT * Math.sin(phi);

      const azCam = (Math.atan2(dx, dz) * 180) / Math.PI;

      // Dark studio surround with indigo shadows in corners/lower zones
      const indigoMix = smoothstep(-2, -48, degEl) * (0.42 + 0.58 * Math.sin((azCam * Math.PI) / 180) ** 2);
      let r = baseWarm[0] * (1 - indigoMix) + coolIndigo[0] * indigoMix;
      let g = baseWarm[1] * (1 - indigoMix) + coolIndigo[1] * indigoMix;
      let b = baseWarm[2] * (1 - indigoMix) + coolIndigo[2] * indigoMix;

      // Cool indigo oblique shadow card (carves cold dark contrast along left bezel walls)
      const sideIndigo =
        smoothstep(-115, -80, azCam) *
        (1 - smoothstep(-35, -18, azCam)) *
        smoothstep(-45, -12, degEl) *
        (1 - smoothstep(14, 30, degEl));
      r += sideIndigo * 0.06;
      g += sideIndigo * 0.18;
      b += sideIndigo * 0.55;

      // 1) HERO HOROLOGY HARD-HORIZON FRONT SOFTBOX:
      // Positioned cleanly across degEl ≈ +0.4° (matches subtle crane arc angle!), slicing a crisp
      // diagonal horizon band RIGHT ACROSS mid-letter height: bright #FFF1C2/#F0C766 above, rich sculpted #6E4A0F/#2E1E05 bronze below!
      const cutLine = 0.6 + azCam * 0.095;
      const hardBand = smoothstep(cutLine - 0.25, cutLine + 0.25, degEl);
      const topFalloff = 1 - smoothstep(14, 28, degEl);
      const azWindow = 1 - smoothstep(34, 58, Math.abs(azCam));
      const frontBox = hardBand * topFalloff * azWindow;
      const edgeHot = 1 - smoothstep(cutLine, cutLine + 6.5, degEl);
      r += frontBox * (1.25 + 2.85 * edgeHot);
      g += frontBox * (0.76 + 2.25 * edgeHot);
      b += frontBox * (0.14 + 0.96 * edgeHot);

      // Deep sculpted bronze negative-fill below the horizon knife edge (#6E4A0F -> #2E1E05 tonal contrast)
      const lowerBronzeZone = (1 - hardBand) * smoothstep(-34, -1.5, degEl) * azWindow;
      r += lowerBronzeZone * 0.068;
      g += lowerBronzeZone * 0.030;
      b += lowerBronzeZone * 0.0045;

      // 2) UPPER-LEFT KEY RIM STRIP (gleaming catchlights on bevels & woven wires)
      const rimUL =
        smoothstep(-92, -74, azCam) *
        (1 - smoothstep(-28, -16, azCam)) *
        smoothstep(14, 24, degEl) *
        (1 - smoothstep(48, 64, degEl));
      r += rimUL * 8.2;
      g += rimUL * 5.4;
      b += rimUL * 1.65;

      // 3) UPPER-RIGHT GOLD KICKER STRIP
      const rimUR =
        smoothstep(28, 42, azCam) *
        (1 - smoothstep(82, 96, azCam)) *
        smoothstep(12, 22, degEl) *
        (1 - smoothstep(46, 62, degEl));
      r += rimUR * 5.2;
      g += rimUR * 3.1;
      b += rimUR * 0.85;

      // 4) SIDE-REAR RIM KICKERS (carve 3D extruded glyph side walls & turbine edges cleanly)
      const sideRim =
        smoothstep(94, 108, Math.abs(azCam)) *
        (1 - smoothstep(148, 165, Math.abs(azCam))) *
        smoothstep(-4, 10, degEl) *
        (1 - smoothstep(42, 58, degEl));
      r += sideRim * 9.0;
      g += sideRim * 5.8;
      b += sideRim * 1.7;

      // 5) NARROW LOWER BEVEL CATCH CARD (lights sharp bottom bevel chamfers only, leaving main faces rich dark bronze!)
      const lowerBounce =
        (1 - smoothstep(44, 72, Math.abs(azCam))) *
        smoothstep(-42, -32, degEl) *
        (1 - smoothstep(-26, -20, degEl));
      r += lowerBounce * 1.35;
      g += lowerBounce * 0.74;
      b += lowerBounce * 0.16;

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
      const roughVal = Math.max(0, Math.min(255, Math.round(140 + streak * 68)));
      const bumpVal = Math.max(0, Math.min(255, Math.round(128 + streak * 92)));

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
