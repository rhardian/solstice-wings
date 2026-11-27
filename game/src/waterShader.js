// Custom GLSL animated ocean shader with distance-antialiased Gerstner ripples,
// turquoise coastal reefs, sparkling HDR golden sun-path reflections, and subtle whitecaps.

import * as THREE from 'three';
import { WORLD } from './config.js';

const OCEAN_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWaveHeight;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.016 + uTime * 1.12) * 0.30;
    float w2 = cos(wp.z * 0.021 - uTime * 0.90) * 0.25;
    wp.y += w1 + w2;
    vWaveHeight = w1 + w2;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uFogDensity;
  varying vec3 vWorldPos;
  varying float vWaveHeight;

  float waveHeight(vec2 p, float t) {
    float w = sin(p.x * 0.055 + p.y * 0.022 + t * 1.15) * 0.65;
    w += cos(p.y * 0.072 - p.x * 0.031 - t * 0.95) * 0.55;
    w += sin((p.x * 0.85 + p.y * 0.55) * 0.17 + t * 1.85) * 0.32;
    w += cos((p.x * 0.62 - p.y * 0.92) * 0.31 - t * 2.35) * 0.18;
    return w;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float distCam = length(cameraPosition - vWorldPos);
    float detailFade = 1.0 - smoothstep(260.0, 2200.0, distCam);
    float eps = 0.72;
    float h0 = waveHeight(p, uTime);
    float hx = waveHeight(p + vec2(eps, 0.0), uTime);
    float hz = waveHeight(p + vec2(0.0, eps), uTime);
    float slopeScale = mix(0.055, 0.145, detailFade);
    vec3 normal = normalize(vec3((h0 - hx) * slopeScale, 1.0, (h0 - hz) * slopeScale));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 sunDir = normalize(uSunDir);

    float reefMain = exp(-dot(p * vec2(0.0014, 0.0017), p * vec2(0.0014, 0.0017))) * 0.88;
    float reefCald = exp(-dot((p - vec2(940.0, -480.0)) * 0.0016, (p - vec2(940.0, -480.0)) * 0.0016)) * 0.74;
    float reefFjord = smoothstep(-1050.0, -1480.0, p.y) * 0.55;
    float shallow = clamp(reefMain + reefCald + reefFjord + smoothstep(-0.45, 0.55, vWaveHeight) * 0.12, 0.0, 0.94);

    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.6);
    vec3 waterBase = mix(uDeepColor, uShallowColor, shallow);

    vec3 halfVec = normalize(sunDir + viewDir);
    float specSparkle = pow(max(dot(normal, halfVec), 0.0), 220.0) * 2.4;
    float specRibbon = pow(max(dot(normal, halfVec), 0.0), 32.0) * 0.45;
    vec3 color = mix(waterBase, uHorizonColor * 0.94, fresnel * 0.58);
    color += uSunColor * (specSparkle + specRibbon);

    float crest = smoothstep(1.25, 1.60, h0) * detailFade;
    color = mix(color, vec3(0.92, 0.97, 1.0), crest * 0.20);

    float fogFactor = 1.0 - exp(-pow(distCam * uFogDensity, 2.0));
    color = mix(color, uHorizonColor, clamp(fogFactor, 0.0, 0.95));
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createOceanSurface(scene) {
  const uniforms = {
    uDeepColor: { value: new THREE.Color('#083656') },
    uShallowColor: { value: new THREE.Color('#1ca6ad') },
    uHorizonColor: { value: new THREE.Color('#e2b285') },
    uSunColor: { value: new THREE.Color(0xffd7a3) },
    uSunDir: { value: new THREE.Vector3(0.74, 0.25, -0.62).normalize() },
    uTime: { value: 0 },
    uFogDensity: { value: 0.00016 },
  };

  const geo = new THREE.PlaneGeometry(WORLD.OCEAN_EXTENT, WORLD.OCEAN_EXTENT, 128, 128);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG, uniforms, fog: false }));
  scene.add(mesh);

  return {
    mesh,
    applyBiome(biome) {
      uniforms.uDeepColor.value.set(biome.waterDeep);
      uniforms.uShallowColor.value.set(biome.waterShallow);
      uniforms.uHorizonColor.value.setHex(biome.fogColor);
      uniforms.uSunColor.value.setHex(biome.sunColor);
      uniforms.uSunDir.value.set(...biome.sunDirection).normalize();
      uniforms.uFogDensity.value = biome.fogDensity;
    },
    updateOceanUniforms(timeSec) {
      uniforms.uTime.value = timeSec;
    },
  };
}
