// Lightweight WebGL2 MSAA post-processing composer: separable HDR bloom, ACES Filmic tonemapping, and subtle aerial vignette.

import * as THREE from 'three';

const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BRIGHT_BLUR_FRAG = /* glsl */ `
  uniform sampler2D tInput;
  uniform vec2 uStep;
  uniform float uThreshold;
  varying vec2 vUv;

  vec3 tap(vec2 uv) {
    vec3 c = texture2D(tInput, uv).rgb;
    if (uThreshold > 0.0) {
      float lum = max(c.r, max(c.g, c.b));
      float knee = smoothstep(uThreshold, uThreshold + 0.85, lum);
      return c * knee;
    }
    return c;
  }

  void main() {
    vec3 sum = tap(vUv) * 0.227027;
    sum += (tap(vUv + uStep * 1.384615) + tap(vUv - uStep * 1.384615)) * 0.316216;
    sum += (tap(vUv + uStep * 3.230769) + tap(vUv - uStep * 3.230769)) * 0.070270;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const COMPOSITE_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform float uExposure;
  uniform float uBloomStrength;
  varying vec2 vUv;

  vec3 acesFilm(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }

  void main() {
    vec3 hdr = texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloomStrength;
    vec3 mapped = acesFilm(hdr * uExposure);
    vec2 d = vUv - 0.5;
    float vig = 1.0 - dot(d, d) * 0.18;
    mapped *= vig;
    gl_FragColor = vec4(pow(mapped, vec3(1.0 / 2.2)), 1.0);
  }
`;

export function createPostProcessor(renderer) {
  const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const sceneRT = new THREE.WebGLRenderTarget(1280, 800, { ...rtOpts, samples: 4, depthBuffer: true });
  const bloomA = new THREE.WebGLRenderTarget(320, 200, rtOpts);
  const bloomB = new THREE.WebGLRenderTarget(320, 200, rtOpts);

  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);

  const blurMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: BRIGHT_BLUR_FRAG,
    uniforms: { tInput: { value: null }, uStep: { value: new THREE.Vector2() }, uThreshold: { value: 0.92 } },
    depthTest: false, depthWrite: false,
  });

  const compMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: COMPOSITE_FRAG,
    uniforms: {
      tScene: { value: sceneRT.texture },
      tBloom: { value: bloomB.texture },
      uExposure: { value: 1.08 },
      uBloomStrength: { value: 0.42 },
    },
    depthTest: false, depthWrite: false,
  });

  const passMesh = new THREE.Mesh(quadGeo, blurMat);
  const passScene = new THREE.Scene();
  passScene.add(passMesh);

  function resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(2, Math.round(w * dpr));
    const ph = Math.max(2, Math.round(h * dpr));
    const bw = Math.max(2, Math.round(pw * 0.28));
    const bh = Math.max(2, Math.round(ph * 0.28));
    sceneRT.setSize(pw, ph);
    bloomA.setSize(bw, bh);
    bloomB.setSize(bw, bh);
  }

  function render(scene, camera) {
    renderer.setRenderTarget(sceneRT);
    renderer.clear();
    renderer.render(scene, camera);

    passMesh.material = blurMat;
    blurMat.uniforms.tInput.value = sceneRT.texture;
    blurMat.uniforms.uThreshold.value = 0.88;
    blurMat.uniforms.uStep.value.set(1 / bloomA.width, 0);
    renderer.setRenderTarget(bloomA);
    renderer.render(passScene, orthoCam);

    blurMat.uniforms.tInput.value = bloomA.texture;
    blurMat.uniforms.uThreshold.value = 0.0;
    blurMat.uniforms.uStep.value.set(0, 1 / bloomB.height);
    renderer.setRenderTarget(bloomB);
    renderer.render(passScene, orthoCam);

    passMesh.material = compMat;
    renderer.setRenderTarget(null);
    renderer.render(passScene, orthoCam);
  }

  return { resize, render };
}
