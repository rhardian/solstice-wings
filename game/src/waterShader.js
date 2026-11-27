// Custom GLSL animated ocean shader with silky multi-octave Gerstner ripples,
// turquoise coastal reefs, sparkling golden sun-path reflections, and subtle whitecaps.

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
    w += sin((p.x * 1.35 + p.y * 0.95) * 0.58 + t * 2.90) * 0.09;
    return w;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float distCam = length(cameraPosition - vWorldPos);
    // Smoothly attenuate high-frequency ripple slope at distance to eliminate moire aliasing
    float detailFade = 1.0 - smoothstep(260.0, 2200.0, distCam);
    float eps = 0.72;
    float h0 = waveHeight(p, uTime);
    float hx = waveHeight(p + vec2(eps, 0.0), uTime);
    float hz = waveHeight(p + vec2(0.0, eps), uTime);
    float slopeScale = mix(0.06, 0.145, detailFade);
    vec3 normal = normalize(vec3((h0 - hx) * slopeScale, 1.0, (h0 - hz) * slopeScale));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 sunDir = normalize(uSunDir);

    // Coastal turquoise reef glow around Solstice, Caldera, and Cape Beacon shorelines
    float reefMain = exp(-dot(p * vec2(0.0014, 0.0017), p * vec2(0.0014, 0.0017))) * 0.88;
    float reefCald = exp(-dot((p - vec2(940.0, -480.0)) * 0.0016, (p - vec2(940.0, -480.0)) * 0.0016)) * 0.74;
    float reefCape = exp(-dot((p - vec2(-740.0, 560.0)) * 0.0022, (p - vec2(-740.0, 560.0)) * 0.0022)) * 0.65;
    float shallow = clamp(reefMain + reefCald + reefCape + smoothstep(-0.45, 0.55, vWaveHeight) * 0.12, 0.0, 0.94);

    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.6);
    vec3 waterBase = mix(uDeepColor, uShallowColor, shallow);

    vec3 halfVec = normalize(sunDir + viewDir);
    float specSparkle = pow(max(dot(normal, halfVec), 0.0), 210.0) * 2.2;
    float specRibbon = pow(max(dot(normal, halfVec), 0.0), 32.0) * 0.42;
    vec3 color = mix(waterBase, uHorizonColor * 0.94, fresnel * 0.60);
    color += uSunColor * (specSparkle + specRibbon);

    // Subtle organic wave crests
    float crest = smoothstep(1.38, 1.72, h0) * detailFade;
    color = mix(color, vec3(0.92, 0.97, 1.0), crest * 0.22);

    float fogFactor = 1.0 - exp(-pow(distCam * uFogDensity, 2.0));
    color = mix(color, uHorizonColor, clamp(fogFactor, 0.0, 0.95));
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createOceanSurface(scene) {
  const uniforms = {
    uDeepColor: { value: new THREE.Color('#093757') },
    uShallowColor: { value: new THREE.Color('#1ea0a6') },
    uHorizonColor: { value: new THREE.Color('#e0b287') },
    uSunColor: { value: new THREE.Color(0xffd7a3) },
    uSunDir: { value: new THREE.Vector3(0.76, 0.24, -0.60).normalize() },
    uTime: { value: 0 },
    uFogDensity: { value: 0.00018 },
  };

  const geo = new THREE.PlaneGeometry(WORLD.OCEAN_EXTENT, WORLD.OCEAN_EXTENT, 128, 128);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG, uniforms, fog: false }));
  mesh.name = 'ArchipelagoOcean';
  scene.add(mesh);

  return {
    mesh,
    applyBiome(biome) {
      const isGolden = biome.id === 'golden';
      const isStorm = biome.id === 'storm';
      uniforms.uDeepColor.value.set(biome.waterDeep);
      uniforms.uShallowColor.value.set(isGolden ? '#22a2a8' : biome.waterShallow);
      uniforms.uHorizonColor.value.setHex(isGolden ? 0xe0b287 : isStorm ? 0x6b8196 : 0xc7959e);
      uniforms.uSunColor.value.setHex(biome.sunColor);
      uniforms.uSunDir.value.set(...biome.sunDirection).normalize();
      uniforms.uFogDensity.value = isStorm ? 0.00035 : 0.00018;
    },
    updateOceanUniforms(timeSec) {
      uniforms.uTime.value = timeSec;
    },
  };
}
