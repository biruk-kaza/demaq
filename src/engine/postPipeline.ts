import * as THREE from "three";

export type PostParams = {
  diveBlur: number; // 0..1 radial blur + chromatic aberration intensity during 1.20-1.70s dive
  flashPeak: number; // 0..1 peak at exact 2.500s flash detonation
  flareGlow: number; // 0..1 subtle flare at Frame 1 & 7.20s final hit
  anamorphic: number; // 0..1 breathing horizontal anamorphic streak intensity
  bloomStrength: number; // 0.15..0.25 screen-blended #E8A33D bloom intensity
  grainSeed: number;
  hardCutBlack: boolean;
};

const FULLSCREEN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export type HdrPostPipeline = {
  sceneRT: THREE.WebGLRenderTarget;
  beginAccum: () => void;
  accumulateSample: (sampleIdx: number, totalSamples: number) => void;
  compositeToScreen: (hasAccum: boolean, params: PostParams) => void;
  dispose: () => void;
};

/**
 * Memory-lean 4K HalfFloat HDR post-processing pipeline:
 *  - Ping-pong linear subframe temporal accumulation (true 180-deg shutter motion blur with zero float-blend extensions)
 *  - Half-res & quarter-res separable #E8A33D bloom + breathing horizontal anamorphic glint
 *  - Radial velocity blur + RGB chromatic aberration during 15-frame microphone aperture dive
 *  - Luminous filmic tone mapping preserving deep warm obsidian / indigo shadows + 100% flash peaks
 *  - Triangular-PDF dither + 1.0% monochromatic grain guaranteeing zero banding at 2x exposure lift
 */
export const createHdrPostPipeline = (
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
): HdrPostPipeline => {
  const halfOpts: THREE.RenderTargetOptions = {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
  };
  const blurOpts: THREE.RenderTargetOptions = {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
  };

  // Primary 4K scene RT with MSAA 4x samples when supported (crisp subpixel edges on woven mesh & bevels!)
  const sceneRT = new THREE.WebGLRenderTarget(width, height, {
    ...halfOpts,
    samples: renderer.capabilities.isWebGL2 ? 4 : 0,
  });

  // 4K ping-pong accumulation buffers (no depth needed)
  const accumA = new THREE.WebGLRenderTarget(width, height, blurOpts);
  const accumB = new THREE.WebGLRenderTarget(width, height, blurOpts);

  // Downsampled bloom pyramid (1/2 -> 1/4 -> 1/8 resolution -> completely eliminates coarse block bloom halos!)
  const w2 = Math.max(480, Math.floor(width / 2));
  const h2 = Math.max(270, Math.floor(height / 2));
  const w4 = Math.max(240, Math.floor(width / 4));
  const h4 = Math.max(135, Math.floor(height / 4));
  const w8 = Math.max(120, Math.floor(width / 8));
  const h8 = Math.max(68, Math.floor(height / 8));

  const brightRT = new THREE.WebGLRenderTarget(w2, h2, blurOpts);
  const blurH2 = new THREE.WebGLRenderTarget(w2, h2, blurOpts);
  const blurV2 = new THREE.WebGLRenderTarget(w2, h2, blurOpts);
  const blurH4 = new THREE.WebGLRenderTarget(w4, h4, blurOpts);
  const blurV4 = new THREE.WebGLRenderTarget(w4, h4, blurOpts);
  const blurH8 = new THREE.WebGLRenderTarget(w8, h8, blurOpts);
  const blurV8 = new THREE.WebGLRenderTarget(w8, h8, blurOpts);
  const anamRT = new THREE.WebGLRenderTarget(w4, Math.max(40, Math.floor(h4 / 2)), blurOpts);
  const anamBlurRT = new THREE.WebGLRenderTarget(w4, Math.max(40, Math.floor(h4 / 2)), blurOpts);

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);

  // 1) Linear accumulation blend shader
  const accumMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tPrev: { value: null },
      tSample: { value: sceneRT.texture },
      uWeight: { value: 1.0 },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tPrev;
      uniform sampler2D tSample;
      uniform float uWeight;
      void main() {
        vec4 s = texture2D(tSample, vUv);
        if (uWeight >= 0.999) {
          gl_FragColor = s;
        } else {
          vec4 p = texture2D(tPrev, vUv);
          gl_FragColor = mix(p, s, uWeight);
        }
      }
    `,
  });

  // 2) Bloom highlight extractor (HDR threshold biased toward #E8A33D gold energy)
  const extractMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tSource: { value: null },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tSource;
      void main() {
        vec3 c = texture2D(tSource, vUv).rgb;
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float knee = smoothstep(0.85, 1.95, lum);
        // Tint extracted bloom strictly toward luxury #E8A33D gold (never muddy brown!)
        vec3 goldTint = vec3(0.95, 0.68, 0.25);
        vec3 outC = c * knee * mix(vec3(1.0), goldTint, 0.55);
        gl_FragColor = vec4(outC, 1.0);
      }
    `,
  });

  // 3) Separable Gaussian Blur shader
  const blurMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tSource: { value: null },
      uDir: { value: new THREE.Vector2(1, 0) },
      uTexel: { value: new THREE.Vector2(1 / w4, 1 / h4) },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tSource;
      uniform vec2 uDir;
      uniform vec2 uTexel;
      void main() {
        vec2 stepUv = uDir * uTexel * 1.15;
        vec3 sum = texture2D(tSource, vUv).rgb * 0.227027;
        sum += texture2D(tSource, vUv + stepUv * 1.0).rgb * 0.1945946;
        sum += texture2D(tSource, vUv - stepUv * 1.0).rgb * 0.1945946;
        sum += texture2D(tSource, vUv + stepUv * 2.0).rgb * 0.1216216;
        sum += texture2D(tSource, vUv - stepUv * 2.0).rgb * 0.1216216;
        sum += texture2D(tSource, vUv + stepUv * 3.0).rgb * 0.054054;
        sum += texture2D(tSource, vUv - stepUv * 3.0).rgb * 0.054054;
        sum += texture2D(tSource, vUv + stepUv * 4.0).rgb * 0.016216;
        sum += texture2D(tSource, vUv - stepUv * 4.0).rgb * 0.016216;
        gl_FragColor = vec4(sum, 1.0);
      }
    `,
  });

  // 4) Wide horizontal anamorphic flare blur pass
  const anamBlurMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tSource: { value: null },
      uTexelX: { value: 1 / w4 },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tSource;
      uniform float uTexelX;
      void main() {
        vec3 sum = vec3(0.0);
        for (int i = -8; i <= 8; i++) {
          float fi = float(i);
          float w = exp(-fi * fi / 24.0);
          sum += texture2D(tSource, vec2(clamp(vUv.x + fi * uTexelX * 5.5, 0.0, 1.0), vUv.y)).rgb * w;
        }
        gl_FragColor = vec4(sum / 7.2, 1.0);
      }
    `,
  });

  // 5) Final Screen Composite: Radial Dive Blur + CA + Flash + #E8A33D Screen Bloom + Filmic Tone + Dither + 1% Grain
  const compositeMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tColor: { value: sceneRT.texture },
      tBloom1: { value: blurV4.texture },
      tBloom2: { value: blurV8.texture },
      tAnamorphic: { value: anamBlurRT.texture },
      uDiveBlur: { value: 0 },
      uFlashPeak: { value: 0 },
      uFlareGlow: { value: 0 },
      uAnamorphic: { value: 0 },
      uBloomStrength: { value: 0.2 },
      uGrainSeed: { value: 0 },
      uHardCutBlack: { value: 0 },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tColor;
      uniform sampler2D tBloom1;
      uniform sampler2D tBloom2;
      uniform sampler2D tAnamorphic;
      uniform float uDiveBlur;
      uniform float uFlashPeak;
      uniform float uFlareGlow;
      uniform float uAnamorphic;
      uniform float uBloomStrength;
      uniform float uGrainSeed;
      uniform float uHardCutBlack;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      // ACES-inspired filmic curve preserving gold saturation without clipping yellow->white prematurely
      vec3 filmicGoldTone(vec3 x) {
        x = max(x, vec3(0.0));
        float a = 2.51;
        float b = 0.03;
        float c = 2.43;
        float d = 0.59;
        float e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      void main() {
        if (uHardCutBlack > 0.5) {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
          return;
        }

        vec2 center = vec2(0.5);
        vec2 delta = vUv - center;
        float dist = length(delta);

        // Optical radial dive blur + subtle chromatic aberration (20 jittered taps = zero dashed edges!)
        vec3 col;
        if (uDiveBlur > 0.002) {
          vec3 acc = vec3(0.0);
          float blurSpan = uDiveBlur * 0.068 * dist;
          float caSpan = uDiveBlur * 0.0085 * dist * dist;
          float jitter = hash12(gl_FragCoord.xy + vec2(uGrainSeed * 7.3, 1.9)) - 0.5;
          for (int i = 0; i < 20; i++) {
            float fi = ((float(i) + jitter) / 19.0) - 0.35;
            vec2 dir = dist > 1e-4 ? delta / dist : vec2(0.0);
            vec2 sampleUv = clamp(vUv - delta * (fi * blurSpan * 1.85), 0.0, 1.0);
            float r = texture2D(tColor, clamp(sampleUv + dir * caSpan, 0.0, 1.0)).r;
            float g = texture2D(tColor, sampleUv).g;
            float b = texture2D(tColor, clamp(sampleUv - dir * caSpan, 0.0, 1.0)).b;
            acc += vec3(r, g, b);
          }
          col = acc / 20.0;
        } else {
          col = texture2D(tColor, vUv).rgb;
        }

        // Flash frame white-gold detonation (peaks 100% cleanly at core while keeping dramatic peripheral falloff & 'ደ' energy!)
        if (uFlashPeak > 0.001) {
          float radFlash = exp(-dist * dist * 8.5);
          vec3 flashCol = mix(vec3(0.92, 0.56, 0.14), vec3(1.0, 0.96, 0.85), clamp(radFlash * 1.4 + 0.1, 0.0, 1.0));
          col += flashCol * uFlashPeak * (0.045 + 3.8 * radFlash);
        }

        // Final 7.20s flare pulse & soft Frame 1 central rim halo
        if (uFlareGlow > 0.001) {
          float glowF = exp(-dist * dist * 2.6);
          col += vec3(0.95, 0.68, 0.24) * glowF * uFlareGlow * 0.26;
        }

        // Tone map base scene BEFORE screen-blending #E8A33D bloom (true optical screen blend!)
        vec3 baseMapped = filmicGoldTone(col);

        // #E8A33D Bloom (Screen blend at 15-24%, never muddy brown!)
        vec3 b1 = texture2D(tBloom1, vUv).rgb;
        vec3 b2 = texture2D(tBloom2, vUv).rgb;
        vec3 bloomRaw = b1 * 0.55 + b2 * 0.45;
        vec3 bloomScreen = clamp(bloomRaw * (uBloomStrength * 1.22) * vec3(0.91, 0.64, 0.24), 0.0, 0.85);

        // True Screen blend: 1 - (1 - A)(1 - B)
        vec3 outRgb = 1.0 - (1.0 - baseMapped) * (1.0 - bloomScreen);

        // Anamorphic horizontal streak (Screen blend subtle breathing streak in Shot 1 & post-flash flare)
        if (uAnamorphic > 0.001) {
          vec3 anam = texture2D(tAnamorphic, vUv).rgb;
          vec3 anamCol = clamp(anam * uAnamorphic * vec3(1.0, 0.78, 0.38) * 0.52, 0.0, 0.75);
          outRgb = 1.0 - (1.0 - outRgb) * (1.0 - anamCol);
        }

        // Preserve luminous obsidian/indigo floor (never crushed pure #000/#060606!)
        vec3 warmObsidian = vec3(11.0/255.0, 9.0/255.0, 7.0/255.0);
        vec3 coolIndigo = vec3(13.0/255.0, 18.0/255.0, 32.0/255.0);
        float cornerMask = smoothstep(0.25, 0.92, dist);
        vec3 floorMin = mix(warmObsidian, coolIndigo, cornerMask);
        // Smooth linear-to-sRGB encode first, then enforce luminous floor + 1% grain + TPDF dither
        vec3 srgb = pow(clamp(outRgb, 0.0, 1.0), vec3(1.0 / 2.2));
        srgb = max(srgb, floorMin);

        // ~1.0% monochromatic fine organic film grain + Triangular PDF 8-bit dither (zero banding at 2x lift!)
        float n1 = hash12(gl_FragCoord.xy + vec2(uGrainSeed * 17.31, uGrainSeed * 5.7));
        float n2 = hash12(gl_FragCoord.xy * 1.13 + vec2(uGrainSeed * 41.7, 11.9));
        float grain = (n1 - 0.5) * 0.014; // ~1% subtle monochromatic film grain
        float tpdfDither = (n1 + n2 - 1.0) / 255.0; // exact [-1/255 .. +1/255] anti-banding dither

        srgb = clamp(srgb + vec3(grain + tpdfDither), 0.0, 1.0);
        gl_FragColor = vec4(srgb, 1.0);
      }
    `,
  });

  const postMesh = new THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>(quadGeo, accumMat);
  postScene.add(postMesh);

  let currentAccumTarget = accumA;
  let prevAccumTarget = accumB;

  const renderPass = (mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => {
    postMesh.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(postScene, postCam);
  };

  return {
    sceneRT,
    beginAccum: () => {
      currentAccumTarget = accumA;
      prevAccumTarget = accumB;
    },
    accumulateSample: (sampleIdx: number, totalSamples: number) => {
      if (totalSamples <= 1) return;
      const weight = 1.0 / (sampleIdx + 1);
      accumMat.uniforms.tPrev.value = prevAccumTarget.texture;
      accumMat.uniforms.tSample.value = sceneRT.texture;
      accumMat.uniforms.uWeight.value = weight;
      renderPass(accumMat, currentAccumTarget);
      // Swap ping-pong
      const tmp = prevAccumTarget;
      prevAccumTarget = currentAccumTarget;
      currentAccumTarget = tmp;
    },
    compositeToScreen: (hasAccum: boolean, params: PostParams) => {
      const sourceTex = hasAccum ? prevAccumTarget.texture : sceneRT.texture;

      if (!params.hardCutBlack) {
        // 1) Extract bright highlights for bloom + anamorphic streak
        extractMat.uniforms.tSource.value = sourceTex;
        renderPass(extractMat, brightRT);

        // 2) Smooth cascading 1/2 -> 1/4 -> 1/8 bloom blur pyramid (zero quantization blocks!)
        blurMat.uniforms.tSource.value = brightRT.texture;
        blurMat.uniforms.uDir.value.set(1, 0);
        blurMat.uniforms.uTexel.value.set(1 / w2, 1 / h2);
        renderPass(blurMat, blurH2);

        blurMat.uniforms.tSource.value = blurH2.texture;
        blurMat.uniforms.uDir.value.set(0, 1);
        renderPass(blurMat, blurV2);

        blurMat.uniforms.tSource.value = blurV2.texture;
        blurMat.uniforms.uDir.value.set(1, 0);
        blurMat.uniforms.uTexel.value.set(1 / w4, 1 / h4);
        renderPass(blurMat, blurH4);

        blurMat.uniforms.tSource.value = blurH4.texture;
        blurMat.uniforms.uDir.value.set(0, 1);
        renderPass(blurMat, blurV4);

        blurMat.uniforms.tSource.value = blurV4.texture;
        blurMat.uniforms.uDir.value.set(1, 0);
        blurMat.uniforms.uTexel.value.set(1 / w8, 1 / h8);
        renderPass(blurMat, blurH8);

        blurMat.uniforms.tSource.value = blurH8.texture;
        blurMat.uniforms.uDir.value.set(0, 1);
        renderPass(blurMat, blurV8);

        // 3) Horizontal anamorphic streak
        blurMat.uniforms.tSource.value = blurV4.texture;
        blurMat.uniforms.uDir.value.set(1, 0);
        blurMat.uniforms.uTexel.value.set(1 / w4, 1 / h4);
        renderPass(blurMat, anamRT);
        anamBlurMat.uniforms.tSource.value = anamRT.texture;
        renderPass(anamBlurMat, anamBlurRT);
      }

      // 4) Final composite straight to default framebuffer (canvas)
      compositeMat.uniforms.tColor.value = sourceTex;
      compositeMat.uniforms.uDiveBlur.value = params.diveBlur;
      compositeMat.uniforms.uFlashPeak.value = params.flashPeak;
      compositeMat.uniforms.uFlareGlow.value = params.flareGlow;
      compositeMat.uniforms.uAnamorphic.value = params.anamorphic;
      compositeMat.uniforms.uBloomStrength.value = params.bloomStrength;
      compositeMat.uniforms.uGrainSeed.value = params.grainSeed;
      compositeMat.uniforms.uHardCutBlack.value = params.hardCutBlack ? 1.0 : 0.0;
      renderPass(compositeMat, null);
    },
    dispose: () => {
      [sceneRT, accumA, accumB, brightRT, blurH2, blurV2, blurH4, blurV4, blurH8, blurV8, anamRT, anamBlurRT].forEach(
        (rt) => rt.dispose(),
      );
      [accumMat, extractMat, blurMat, anamBlurMat, compositeMat].forEach((m) => m.dispose());
      quadGeo.dispose();
    },
  };
};
