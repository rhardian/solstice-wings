// Custom GLSL animated ocean surface with multi-wave specular sun path, Fresnel sky reflection, and coastal foam.

import * as THREE from 'three';
import { WORLD } from './config.js';

const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWaveHeight;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float w1 = sin(wp.x * 0.018 + uTime * 1.15) * 0.35;
    float w2 = cos(wp.z * 0.022 - uTime * 0.92) * 0.30;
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
    float a = sin(p.x * 0.085 + t * 1.4 + sin(p.y * 0.045));
    float b = cos(p.y * 0.115 - t * 1.1 + cos(p.x * 0.055));
    float c = sin((p.x + p.y) * 0.19 + t * 2.1) * 0.5;
    float d = cos((p.x - p.y * 1.3) * 0.34 - t * 2.6) * 0.25;
    return a + b + c + d;
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float eps = 0.65;
    float h0 = wavePattern(p, uTime);
    float hx = wavePattern(p + vec2(eps, 0.0), uTime);
    float hz = wavePattern(p + vec2(0.0, eps), uTime);

    vec3 normal = normalize(vec3((h0 - hx) * 0.12, 1.0, (h0 - hz) * 0.12));
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 sunDir = normalize(uSunDir);

    // Fresnel sky blend
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.6);
    float distCenter = length(p * vec2(0.00055, 0.00055));
    float coastalTint = clamp(1.0 - distCenter * 0.52, 0.0, 1.0);
    vec3 waterBase = mix(uDeepColor, uShallowColor, coastalTint * 0.68 + smoothstep(-0.5, 0.7, vWaveHeight) * 0.15);

    // Crisp sun specular glitter path across waves
    vec3 halfVec = normalize(sunDir + viewDir);
    float specTight = pow(max(dot(normal, halfVec), 0.0), 140.0) * 1.65;
    float specBroad = pow(max(dot(normal, halfVec), 0.0), 22.0) * 0.34;
    vec3 color = mix(waterBase, uHorizonColor * 0.92, fresnel * 0.62);
    color += uSunColor * (specTight + specBroad);

    // Subtle sunlit whitecap glints on wave crests
    float crest = smoothstep(1.95, 2.55, h0);
    color = mix(color, vec3(0.92, 0.96, 1.0), crest * 0.24);

    // Exponential atmospheric perspective fog matching Three.js FogExp2
    float distCam = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(distCam * uFogDensity, 2.0));
    color = mix(color, uHorizonColor, clamp(fogFactor, 0.0, 0.96));

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * Creates the animated ocean plane covering the entire archipelago and horizon.
 */
export function createOceanSurface(scene) {
  const uniforms = {
    uDeepColor: { value: new THREE.Color('#09344f') },
    uShallowColor: { value: new THREE.Color('#1b858d') },
    uHorizonColor: { value: new THREE.Color('#d99e72') },
    uSunColor: { value: new THREE.Color(0xffd7a3) },
    uSunDir: { value: new THREE.Vector3(0.76, 0.24, -0.60).normalize() },
    uTime: { value: 0 },
    uFogDensity: { value: 0.00024 },
  };

  const geo = new THREE.PlaneGeometry(WORLD.OCEAN_EXTENT, WORLD.OCEAN_EXTENT, 128, 128);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    vertexShader: OCEAN_VERTEX_SHADER,
    fragmentShader: OCEAN_FRAGMENT_SHADER,
    uniforms,
    fog: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ArchipelagoOcean';
  mesh.position.y = 0;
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
