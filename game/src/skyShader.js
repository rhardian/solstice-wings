// Custom GLSL Rayleigh/Mie atmospheric sky dome with procedural volumetric cirrus/cumulus banks,
// soft painted-alpha 3D cloud billboards, 3-point cinematic lighting rig, and storm rain streaks.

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
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(11.4, 6.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    vec3 upperSky = mix(uMidSkyColor, uZenithColor, smoothstep(0.08, 0.60, h));
    vec3 sky = mix(uHorizonColor, upperSky, smoothstep(0.0, 0.27, h));

    vec3 sunDir = normalize(uSunDir);
    float sunDot = max(dot(dir, sunDir), 0.0);
    float mieWide = pow(sunDot, 4.5) * (0.48 - uStormFactor * 0.24);
    float mieTight = pow(sunDot, 26.0) * (0.55 - uStormFactor * 0.30);
    float sunDisk = smoothstep(0.9978, 0.9994, sunDot) * (1.45 - uStormFactor * 1.05);
    sky += uGlowColor * (mieWide + mieTight) + vec3(1.0, 0.97, 0.88) * sunDisk;

    // Layered volumetric sky clouds (high cirrus + sunlit mid-deck cumulus with silver lining)
    if (dir.y > 0.015) {
      vec2 uv = dir.xz / (dir.y + 0.22) * 1.15 + vec2(uTime * 0.005, -uTime * 0.0025);
      float base = fbm(uv);
      float detail = fbm(uv * 2.6 - vec2(uTime * 0.009, 0.0));
      float shape = base * 0.70 + detail * 0.30;
      float density = smoothstep(0.46 - uStormFactor * 0.17, 0.78, shape);
      float horizonFade = smoothstep(0.015, 0.16, dir.y);

      // Sun-facing edge thickness for realistic lit cloud undersides & silver-gold rims
      float sunOffset = fbm(uv + sunDir.xz * 0.16);
      float rim = clamp((base - sunOffset) * 2.4 + 0.5, 0.0, 1.0);

      vec3 cloudDark = mix(vec3(0.55, 0.52, 0.64), vec3(0.24, 0.31, 0.40), uStormFactor);
      vec3 cloudBright = mix(vec3(1.0, 0.94, 0.85), vec3(0.68, 0.77, 0.86), uStormFactor);
      vec3 cloudCol = mix(cloudDark, cloudBright, clamp(rim * 0.72 + pow(sunDot, 2.0) * 0.45, 0.0, 1.0));
      cloudCol += uGlowColor * pow(sunDot, 5.0) * (0.45 - uStormFactor * 0.25);

      sky = mix(sky, cloudCol, density * horizonFade * (0.68 + uStormFactor * 0.24));
    }

    // Warm atmospheric sea-level haze belt
    float haze = exp(-abs(dir.y) * 20.0);
    sky = mix(sky, uHorizonColor, haze * 0.48);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

/**
 * Generates a soft feathered volumetric cumulus puff canvas texture (zero geometric polygon edges!).
 */
function createCloudPuffTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const puffs = [
    { x: 128, y: 126, r: 84, a: 0.46, top: '#ffffff', bot: '#d4dce8' },
    { x: 86, y: 142, r: 64, a: 0.42, top: '#fffaf2', bot: '#c5cfe0' },
    { x: 174, y: 142, r: 62, a: 0.42, top: '#fffaf2', bot: '#c5cfe0' },
    { x: 108, y: 104, r: 66, a: 0.48, top: '#ffffff', bot: '#e0e6f0' },
    { x: 156, y: 112, r: 58, a: 0.44, top: '#ffffff', bot: '#d8e0ec' },
    { x: 128, y: 150, r: 70, a: 0.34, top: '#eef2f8', bot: '#a8b4c9' },
  ];

  for (const p of puffs) {
    const g = ctx.createRadialGradient(p.x, p.y - p.r * 0.25, p.r * 0.08, p.x, p.y, p.r);
    g.addColorStop(0, p.top);
    g.addColorStop(0.55, p.bot);
    g.addColorStop(1, 'rgba(210, 220, 235, 0)');
    ctx.globalAlpha = p.a;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds soft feathered 3D volumetric cloud sprite banks that drift gently across the archipelago sky.
 */
export function buildCloudDeck() {
  const group = new THREE.Group();
  group.name = 'VolumetricCloudDeck';

  const puffTex = createCloudPuffTexture();
  const spriteMat = new THREE.SpriteMaterial({
    map: puffTex,
    color: 0xffeedb,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    fog: true,
  });

  const clusters = [
    { x: 520, y: 315, z: -290, s: 1.55 },
    { x: 1180, y: 395, z: -610, s: 1.85 },
    { x: -340, y: 310, z: -580, s: 1.45 },
    { x: -860, y: 350, z: 360, s: 1.5 },
    { x: 760, y: 335, z: 640, s: 1.45 },
    { x: 1520, y: 365, z: 220, s: 1.65 },
    { x: -110, y: 405, z: -1240, s: 1.95 },
    { x: -640, y: 365, z: -1580, s: 1.85 },
    { x: 520, y: 380, z: -1620, s: 1.8 },
    { x: -1350, y: 360, z: -720, s: 1.6 },
    { x: 240, y: 375, z: 980, s: 1.5 },
    { x: -1150, y: 340, z: 1020, s: 1.5 },
    { x: 1180, y: 405, z: 1280, s: 1.65 },
    { x: -160, y: 445, z: 360, s: 1.35 },
  ];

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const c of clusters) {
    const bank = new THREE.Group();
    bank.position.set(c.x, c.y, c.z);
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Sprite(spriteMat);
      sp.position.set((i - 1.5) * 62 * c.s, (rand() - 0.35) * 18 * c.s, (rand() - 0.5) * 44 * c.s);
      sp.scale.set((175 + rand() * 85) * c.s, (82 + rand() * 34) * c.s, 1);
      bank.add(sp);
    }
    bank.userData.driftSpeed = 1.0 + rand() * 1.2;
    group.add(bank);
  }

  return { group, material: spriteMat };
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
  const mat = new THREE.LineBasicMaterial({ color: 0xd6ecff, transparent: true, opacity: 0.30, depthWrite: false });
  const lines = new THREE.LineSegments(geo, mat);
  lines.name = 'StormRainStreaks';
  lines.frustumCulled = false;
  lines.visible = false;
  return lines;
}

/**
 * Creates the full atmospheric sky dome, 3-point sunlit lighting rig, fog, volumetric cloud banks, and storm rain.
 */
export function createAtmosphericSky(scene) {
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color('#16549c') },
    uMidSkyColor: { value: new THREE.Color('#4a8ec9') },
    uHorizonColor: { value: new THREE.Color('#f7be7e') },
    uGlowColor: { value: new THREE.Color('#ff8e40') },
    uSunDir: { value: new THREE.Vector3(0.76, 0.24, -0.60).normalize() },
    uTime: { value: 0 },
    uStormFactor: { value: 0 },
  };

  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(14000, 32, 20),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  skyMesh.name = 'AtmosphericSkyDome';
  scene.add(skyMesh);

  const sunLight = new THREE.DirectionalLight(0xffd296, 2.9);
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

  const fillLight = new THREE.DirectionalLight(0x98c9f5, 0.95);
  scene.add(fillLight);

  const hemiLight = new THREE.HemisphereLight(0x98d0f7, 0x5c5c50, 1.3);
  scene.add(hemiLight);

  const clouds = buildCloudDeck();
  scene.add(clouds.group);

  const rain = buildRainSystem();
  scene.add(rain);

  const fog = new THREE.FogExp2(0xe2b388, 0.00020);
  scene.fog = fog;

  let activeBiome = null;

  function applyBiome(biome) {
    activeBiome = biome;
    const isGolden = biome.id === 'golden';
    const isStorm = biome.id === 'storm';

    skyUniforms.uZenithColor.value.set(isGolden ? '#16559c' : isStorm ? '#182b40' : '#1e356e');
    skyUniforms.uMidSkyColor.value.set(isGolden ? '#4c90cc' : isStorm ? '#3c5873' : '#6b6da8');
    skyUniforms.uHorizonColor.value.set(isGolden ? '#f7bd81' : isStorm ? '#869fb5' : '#ffab88');
    skyUniforms.uGlowColor.value.set(isGolden ? '#ff8f42' : isStorm ? '#e8b684' : '#ff8c5a');
    skyUniforms.uSunDir.value.set(...biome.sunDirection).normalize();
    skyUniforms.uStormFactor.value = biome.rainIntensity;

    sunLight.color.setHex(biome.sunColor);
    sunLight.intensity = isGolden ? 2.95 : isStorm ? 1.85 : 2.85;
    fillLight.intensity = isStorm ? 0.9 : 1.05;
    hemiLight.color.setHex(biome.hemiSky);
    hemiLight.groundColor.setHex(biome.hemiGround);
    hemiLight.intensity = isStorm ? 1.25 : 1.38;

    const fogHex = isGolden ? 0xe0b287 : isStorm ? 0x6f869c : 0xc7959e;
    fog.color.setHex(fogHex);
    fog.density = isStorm ? 0.00036 : 0.00019;

    clouds.material.color.setHex(isGolden ? 0xfff0db : isStorm ? 0xa3b7c9 : 0xffd5bd);
    clouds.material.opacity = isStorm ? 0.84 : 0.72;
    rain.visible = biome.rainIntensity > 0.1;
  }

  function updateWeatherParticles(dt, timeSec, focusPos) {
    skyUniforms.uTime.value = timeSec;
    skyMesh.position.copy(focusPos);

    if (activeBiome) {
      sunLight.position.copy(focusPos).addScaledVector(skyUniforms.uSunDir.value, 900);
      sunLight.target.position.copy(focusPos);
      sunLight.target.updateMatrixWorld();

      fillLight.position.copy(focusPos).addScaledVector(skyUniforms.uSunDir.value, -650);
      fillLight.position.y += 460;
    }

    for (const bank of clouds.group.children) {
      bank.position.x += bank.userData.driftSpeed * dt;
      if (bank.position.x > 2600) bank.position.x = -2600;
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
    getSunDirection: () => skyUniforms.uSunDir.value,
  };
}
