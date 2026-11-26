// Custom GLSL animated ocean shader with layered Gerstner-inspired normals, crisp sun reflection ribbon,
// coastal turquoise shallows, and animated wave whitecaps.

import * as THREE from 'three';
import { WORLD } from './config.js';

const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWaveHeight;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.018 + uTime * 1.15) * 0.34;
    float w2 = cos(wp.z * 0.023 - uTime * 0.94) * 0.28;
    wp.y += w1 + w2;
    vWaveHeight = w1 + w2;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uFogDensity;

  varying vec3 vWorldPos;
  varying float vWaveHeight;

  float wavePattern(vec2 p, float t) {
    float a = sin(p.x * 0.08 + t * 1.35 + sin(p.y * 0.04));
    float b = cos(p.y * 0.11 - t * 1.05 + cos(p.x * 0.055));
    float c = sin((p.x + p.y) * 0.21 + t * 2.15) * 0.52;
    float d = cos((p.x - p.y * 1.35) * 0.39 - t * 2.75) * 0.28;
    float e = sin((p.x * 1.7 + p.y * 0.8) * 0.62 + t * 3.1) * 0.14;
    return a + b + c + d + e;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float eps = 0.55;
    float h0 = wavePattern(p, uTime);
    float hx = wavePattern(p + vec2(eps, 0.0), uTime);
    float hz = wavePattern(p + vec2(0.0, eps), uTime);

    vec3 normal = normalize(vec3((h0 - hx) * 0.15, 1.0, (h0 - hz) * 0.15));
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 sunDir = normalize(uSunDir);

    // Coastal turquoise reef glow around main archipelago islands
    float islandGlow = exp(-dot(p * vec2(0.0014, 0.0017), p * vec2(0.0014, 0.0017))) * 0.85
                     + exp(-dot((p - vec2(940.0, -480.0)) * 0.0016, (p - vec2(940.0, -480.0)) * 0.0016)) * 0.72;
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.4);
    vec3 waterBase = mix(uDeepColor, uShallowColor, clamp(islandGlow + smoothstep(-0.5, 0.6, vWaveHeight) * 0.14, 0.0, 0.92));

    vec3 halfVec = normalize(sunDir + viewDir);
    float specTight = pow(max(dot(normal, halfVec), 0.0), 170.0) * 1.9;
    float specMid = pow(max(dot(normal, halfVec), 0.0), 26.0) * 0.38;
    vec3 color = mix(waterBase, uHorizonColor * 0.92, fresnel * 0.58);
    color += uSunColor * (specTight + specMid);

    float crest = smoothstep(2.0, 2.65, h0);
    color = mix(color, vec3(0.95, 0.98, 1.0), crest * 0.28);

    float distCam = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(distCam * uFogDensity, 2.0));
    color = mix(color, uHorizonColor, clamp(fogFactor, 0.0, 0.95));

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createOceanSurface(scene) {
  const uniforms = {
    uDeepColor: { value: new THREE.Color('#093757') },
    uShallowColor: { value: new THREE.Color('#1d969c') },
    uHorizonColor: { value: new THREE.Color('#e0b287') },
    uSunColor: { value: new THREE.Color(0xffd7a3) },
    uSunDir: { value: new THREE.Vector3(0.76, 0.24, -0.60).normalize() },
    uTime: { value: 0 },
    uFogDensity: { value: 0.00019 },
  };

  const geo = new THREE.PlaneGeometry(WORLD.OCEAN_EXTENT, WORLD.OCEAN_EXTENT, 128, 128);
  geo.rotateX(-Math.PI / 2);

  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({ vertexShader: OCEAN_VERTEX_SHADER, fragmentShader: OCEAN_FRAGMENT_SHADER, uniforms, fog: false }),
  );
  mesh.name = 'ArchipelagoOcean';
  scene.add(mesh);

  return {
    mesh,
    applyBiome(biome) {
      const isGolden = biome.id === 'golden';
      const isStorm = biome.id === 'storm';
      uniforms.uDeepColor.value.set(biome.waterDeep);
      uniforms.uShallowColor.value.set(isGolden ? '#2199a0' : biome.waterShallow);
      uniforms.uHorizonColor.value.setHex(isGolden ? 0xe0b287 : isStorm ? 0x6f869c : 0xc7959e);
      uniforms.uSunColor.value.setHex(biome.sunColor);
      uniforms.uSunDir.value.set(...biome.sunDirection).normalize();
      uniforms.uFogDensity.value = isStorm ? 0.00036 : 0.00019;
    },
    updateOceanUniforms(timeSec) {
      uniforms.uTime.value = timeSec;
    },
  };
}
