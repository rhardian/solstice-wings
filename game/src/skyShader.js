// Custom GLSL Rayleigh/Mie atmospheric sky dome, 3-point sunlit lighting rig, luminous stylized cloud deck, and storm rain.

import * as THREE from 'three';

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGlowColor;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uStormFactor;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(13.2, 7.8);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Three-band natural Rayleigh sky gradient: deep azure zenith -> warm mid sky -> glowing horizon
    vec3 upperSky = mix(uMidSkyColor, uZenithColor, smoothstep(0.08, 0.62, h));
    vec3 sky = mix(uHorizonColor, upperSky, smoothstep(0.0, 0.28, h));

    // Sun Mie scattering glow and crisp solar disk
    vec3 sunDir = normalize(uSunDir);
    float sunDot = max(dot(dir, sunDir), 0.0);
    float wideHalo = pow(sunDot, 5.0) * (0.42 - uStormFactor * 0.22);
    float tightHalo = pow(sunDot, 28.0) * (0.45 - uStormFactor * 0.25);
    float sunCore = smoothstep(0.9972, 0.9993, sunDot) * (1.35 - uStormFactor * 0.9);
    sky += uGlowColor * (wideHalo + tightHalo) + vec3(1.0, 0.97, 0.88) * sunCore;

    // Soft sunlit high-altitude cirrus veil
    if (dir.y > 0.02) {
      vec2 cloudUv = dir.xz / (dir.y + 0.28) * 1.35 + vec2(uTime * 0.006, -uTime * 0.003);
      float c1 = fbm(cloudUv);
      float c2 = fbm(cloudUv * 2.4 - vec2(uTime * 0.01, 0.0));
      float cloudMask = smoothstep(0.49 - uStormFactor * 0.16, 0.80, c1 * 0.68 + c2 * 0.32);
      float fadeHorizon = smoothstep(0.02, 0.20, dir.y);
      vec3 cloudBase = mix(vec3(1.0, 0.96, 0.91), vec3(0.68, 0.77, 0.86), uStormFactor);
      vec3 cloudLit = mix(cloudBase * 0.86, cloudBase + uGlowColor * 0.26, pow(sunDot, 2.2));
      sky = mix(sky, cloudLit, cloudMask * fadeHorizon * (0.44 + uStormFactor * 0.38));
    }

    // Soft atmospheric sea haze band
    float mistBand = exp(-abs(dir.y) * 22.0);
    sky = mix(sky, uHorizonColor, mistBand * 0.45);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

const CLOUD_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CLOUD_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uShadowColor;
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    float ndl = dot(normalize(vNormal), normalize(uSunDir)) * 0.5 + 0.5;
    float upBias = normalize(vNormal).y * 0.5 + 0.5;
    float light = clamp(ndl * 0.55 + upBias * 0.45, 0.0, 1.0);
    vec3 col = mix(uShadowColor, uTopColor, smoothstep(0.18, 0.88, light));

    float dist = length(cameraPosition - vWorldPos);
    float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fog, 0.0, 0.92));

    gl_FragColor = vec4(col, 0.92);
  }
`;

/**
 * Builds stylized sunlit volumetric 3D cloud banks with soft warm tops and lavender-slate undersides.
 */
export function buildCloudDeck() {
  const group = new THREE.Group();
  group.name = 'VolumetricCloudDeck';

  const puffGeo = new THREE.IcosahedronGeometry(1, 2);
  const uniforms = {
    uTopColor: { value: new THREE.Color(0xfff4e6) },
    uShadowColor: { value: new THREE.Color(0x9ca4bd) },
    uSunDir: { value: new THREE.Vector3(0.76, 0.24, -0.60).normalize() },
    uFogColor: { value: new THREE.Color(0xe5b78c) },
    uFogDensity: { value: 0.00022 },
  };
  const cloudMat = new THREE.ShaderMaterial({
    vertexShader: CLOUD_VERTEX_SHADER,
    fragmentShader: CLOUD_FRAGMENT_SHADER,
    uniforms,
    transparent: true,
    depthWrite: true,
  });

  const clusters = [
    { x: 540, y: 315, z: -280, s: 1.4 },
    { x: 1180, y: 390, z: -620, s: 1.75 },
    { x: -340, y: 325, z: -560, s: 1.35 },
    { x: -860, y: 350, z: 360, s: 1.45 },
    { x: 760, y: 330, z: 620, s: 1.4 },
    { x: 1520, y: 360, z: 220, s: 1.55 },
    { x: -120, y: 410, z: -1220, s: 1.85 },
    { x: -640, y: 370, z: -1580, s: 1.8 },
    { x: 520, y: 385, z: -1620, s: 1.75 },
    { x: -1350, y: 360, z: -720, s: 1.55 },
    { x: 240, y: 370, z: 980, s: 1.5 },
    { x: -1150, y: 340, z: 1020, s: 1.45 },
    { x: 1180, y: 410, z: 1280, s: 1.6 },
    { x: -180, y: 450, z: 360, s: 1.3 },
  ];

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const c of clusters) {
    const cluster = new THREE.Group();
    cluster.position.set(c.x, c.y, c.z);
    for (let i = 0; i < 7; i++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      const ang = (i / 7) * Math.PI * 2 + rand() * 0.4;
      const rad = i === 0 ? 0 : (40 + rand() * 42) * c.s;
      puff.position.set(
        Math.cos(ang) * rad,
        (i === 0 ? 12 : (rand() - 0.35) * 16) * c.s,
        Math.sin(ang) * rad * 0.68,
      );
      puff.scale.set((54 + rand() * 38) * c.s, (18 + rand() * 14) * c.s, (42 + rand() * 30) * c.s);
      cluster.add(puff);
    }
    cluster.userData.driftSpeed = 1.1 + rand() * 1.3;
    group.add(cluster);
  }

  return { group, uniforms };
}

function buildRainSystem() {
  const count = 480;
  const positions = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 130;
    const y = (Math.random() - 0.5) * 70;
    const z = (Math.random() - 0.5) * 130;
    positions[i * 6] = x;
    positions[i * 6 + 1] = y;
    positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x - 1.1;
    positions[i * 6 + 4] = y - 4.8;
    positions[i * 6 + 5] = z + 0.5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xd6ecff,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.name = 'StormRainStreaks';
  lines.frustumCulled = false;
  lines.visible = false;
  return lines;
}

/**
 * Creates the full atmospheric sky dome, sun + fill + hemisphere lighting, fog, sunlit cloud deck, and storm rain.
 */
export function createAtmosphericSky(scene) {
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color('#1a5fa8') },
    uMidSkyColor: { value: new THREE.Color('#4d94cf') },
    uHorizonColor: { value: new THREE.Color('#f7be7e') },
    uGlowColor: { value: new THREE.Color('#ff9248') },
    uSunDir: { value: new THREE.Vector3(0.76, 0.24, -0.60).normalize() },
    uTime: { value: 0 },
    uStormFactor: { value: 0 },
  };

  const skyGeo = new THREE.SphereGeometry(14000, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'AtmosphericSkyDome';
  scene.add(skyMesh);

  const sunLight = new THREE.DirectionalLight(0xffd296, 2.85);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 2600;
  const d = 520;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Crisp cool atmospheric rim/fill light so shaded aircraft & carrier surfaces stay sculptural and readable
  const fillLight = new THREE.DirectionalLight(0x98c9f5, 0.85);
  scene.add(fillLight);

  const hemiLight = new THREE.HemisphereLight(0x94ccf5, 0x5c5b4f, 1.25);
  scene.add(hemiLight);

  const clouds = buildCloudDeck();
  scene.add(clouds.group);

  const rain = buildRainSystem();
  scene.add(rain);

  const fog = new THREE.FogExp2(0xe2b184, 0.00022);
  scene.fog = fog;

  let activeBiome = null;

  function applyBiome(biome) {
    activeBiome = biome;
    const isGolden = biome.id === 'golden';
    const isStorm = biome.id === 'storm';

    skyUniforms.uZenithColor.value.set(isGolden ? '#195da3' : isStorm ? '#1b2f45' : '#1b2d61');
    skyUniforms.uMidSkyColor.value.set(isGolden ? '#5394cc' : isStorm ? '#3f5a75' : '#585c94');
    skyUniforms.uHorizonColor.value.set(isGolden ? '#f7bd81' : isStorm ? '#869fb5' : '#f29f85');
    skyUniforms.uGlowColor.value.set(isGolden ? '#ff8f42' : isStorm ? '#e8b684' : '#ff7b5c');
    skyUniforms.uSunDir.value.set(...biome.sunDirection).normalize();
    skyUniforms.uStormFactor.value = biome.rainIntensity;

    sunLight.color.setHex(biome.sunColor);
    sunLight.intensity = biome.sunIntensity;
    hemiLight.color.setHex(biome.hemiSky);
    hemiLight.groundColor.setHex(biome.hemiGround);
    hemiLight.intensity = isStorm ? 1.2 : 1.3;

    const fogHex = isGolden ? 0xe0b085 : isStorm ? 0x6f869c : 0xb88692;
    fog.color.setHex(fogHex);
    fog.density = isStorm ? 0.00038 : 0.00021;

    clouds.uniforms.uTopColor.value.setHex(isGolden ? 0xfff5e6 : isStorm ? 0xb5c9db : 0xffd9c4);
    clouds.uniforms.uShadowColor.value.setHex(isGolden ? 0x9ca4bd : isStorm ? 0x4b5f75 : 0x6d628a);
    clouds.uniforms.uSunDir.value.copy(skyUniforms.uSunDir.value);
    clouds.uniforms.uFogColor.value.setHex(fogHex);
    clouds.uniforms.uFogDensity.value = fog.density;

    rain.visible = biome.rainIntensity > 0.1;
  }

  function updateWeatherParticles(dt, timeSec, focusPos) {
    skyUniforms.uTime.value = timeSec;
    skyMesh.position.copy(focusPos);

    if (activeBiome) {
      sunLight.position.copy(focusPos).addScaledVector(skyUniforms.uSunDir.value, 900);
      sunLight.target.position.copy(focusPos);
      sunLight.target.updateMatrixWorld();

      fillLight.position.copy(focusPos).addScaledVector(skyUniforms.uSunDir.value, -700);
      fillLight.position.y += 450;
    }

    for (const cluster of clouds.group.children) {
      cluster.position.x += cluster.userData.driftSpeed * dt;
      if (cluster.position.x > 2600) cluster.position.x = -2600;
    }

    if (rain.visible) {
      rain.position.copy(focusPos);
      const attr = rain.geometry.attributes.position;
      const arr = attr.array;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= 95 * dt;
        arr[i + 4] -= 95 * dt;
        arr[i] -= 16 * dt;
        arr[i + 3] -= 16 * dt;
        if (arr[i + 1] < -35) {
          const nx = (Math.random() - 0.5) * 130;
          const ny = 35;
          const nz = (Math.random() - 0.5) * 130;
          arr[i] = nx;
          arr[i + 1] = ny;
          arr[i + 2] = nz;
          arr[i + 3] = nx - 1.1;
          arr[i + 4] = ny - 4.8;
          arr[i + 5] = nz + 0.5;
        }
      }
      attr.needsUpdate = true;
    }
  }

  return {
    skyMesh,
    sunLight,
    hemiLight,
    clouds: clouds.group,
    applyBiome,
    updateWeatherParticles,
    getSunDirection() {
      return skyUniforms.uSunDir.value;
    },
  };
}
