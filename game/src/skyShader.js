// Custom GLSL Rayleigh/Mie atmospheric sky dome with sculpted backlit cumulus clouds,
// multi-lobe 3D cloud decks, volumetric sun glow, 3-point sunlit lighting, storm lightning, and rain.

import * as THREE from 'three';

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGlowColor;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uStormFactor;
  uniform float uLightning;
  varying vec3 vWorldDir;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5; mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = rot * p * 2.04 + vec2(11.4, 6.7); a *= 0.5; }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 sky = mix(uHorizonColor, mix(uMidSkyColor, uZenithColor, smoothstep(0.08, 0.62, h)), smoothstep(0.0, 0.28, h));

    vec3 sunDir = normalize(uSunDir);
    float sunDot = max(dot(dir, sunDir), 0.0);
    float mieWide = pow(sunDot, 4.0) * (0.55 - uStormFactor * 0.28);
    float mieTight = pow(sunDot, 24.0) * (0.68 - uStormFactor * 0.35);
    float sunDisk = smoothstep(0.9978, 0.9994, sunDot) * (1.5 - uStormFactor * 1.1);
    sky += uGlowColor * (mieWide + mieTight) + vec3(1.0, 0.97, 0.88) * sunDisk;

    // Volumetric backlit cirrus & mid-altitude cumulus layer
    if (dir.y > 0.012) {
      vec2 uv = dir.xz / (dir.y + 0.20) * 1.18 + vec2(uTime * 0.0045, -uTime * 0.0022);
      float base = fbm(uv);
      float detail = fbm(uv * 2.8 - vec2(uTime * 0.008, 0.0));
      float shape = base * 0.68 + detail * 0.32;
      float density = smoothstep(0.45 - uStormFactor * 0.19, 0.76, shape);
      float horizonFade = smoothstep(0.012, 0.14, dir.y);

      float sunOffset = fbm(uv + sunDir.xz * 0.18);
      float rim = clamp((base - sunOffset) * 2.8 + 0.52, 0.0, 1.0);
      vec3 cloudDark = mix(vec3(0.42, 0.42, 0.58), vec3(0.18, 0.25, 0.34), uStormFactor);
      vec3 cloudBright = mix(vec3(1.0, 0.93, 0.82), vec3(0.66, 0.76, 0.86), uStormFactor);
      vec3 cloudCol = mix(cloudDark, cloudBright, clamp(rim * 0.78 + pow(sunDot, 2.0) * 0.48, 0.0, 1.0));
      cloudCol += uGlowColor * pow(sunDot, 4.5) * (0.52 - uStormFactor * 0.28);
      cloudCol += vec3(0.65, 0.82, 1.0) * uLightning * smoothstep(0.55, 0.82, base);

      sky = mix(sky, cloudCol, density * horizonFade * (0.76 + uStormFactor * 0.22));
    }

    float haze = exp(-abs(dir.y) * 18.0);
    sky = mix(sky, uHorizonColor, haze * 0.45);
    gl_FragColor = vec4(sky, 1.0);
  }
`;

function createSculptedCumulusTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d');

  // Sculpted billowing cumulus dome with warm sunlit crown & cooler shaded belly
  const lobes = [
    [128, 134, 72, '#fff8ec', '#9ba3ba', 0.48],
    [82, 146, 52, '#fff4e3', '#8c96b0', 0.46],
    [176, 148, 50, '#fff4e3', '#8c96b0', 0.44],
    [104, 102, 54, '#ffffff', '#cfd6e5', 0.58],
    [148, 98, 48, '#ffffff', '#cfd6e5', 0.56],
    [126, 78, 38, '#ffffff', '#eaeef7', 0.52],
    [54, 156, 36, '#fcebd5', '#8791ab', 0.38],
    [202, 158, 34, '#fcebd5', '#8791ab', 0.36],
  ];

  for (const [x, y, r, top, bot, a] of lobes) {
    const g = ctx.createRadialGradient(x, y - r * 0.32, r * 0.08, x, y + r * 0.12, r);
    g.addColorStop(0, top);
    g.addColorStop(0.58, bot);
    g.addColorStop(1, 'rgba(140, 150, 175, 0)');
    ctx.globalAlpha = a;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCloudDeck() {
  const group = new THREE.Group();
  group.name = 'VolumetricCloudDeck';
  const puffTex = createSculptedCumulusTexture();
  const spriteMat = new THREE.SpriteMaterial({
    map: puffTex,
    color: 0xffeede,
    transparent: true,
    opacity: 0.80,
    depthWrite: false,
    fog: true,
  });

  const clusters = [
    { x: 460, y: 310, z: -320, s: 1.55 }, { x: 1180, y: 390, z: -610, s: 1.9 },
    { x: -340, y: 315, z: -610, s: 1.5 }, { x: -860, y: 345, z: 360, s: 1.5 },
    { x: 760, y: 335, z: 640, s: 1.45 }, { x: 1520, y: 365, z: 220, s: 1.65 },
    { x: -110, y: 400, z: -1240, s: 1.95 }, { x: -640, y: 365, z: -1580, s: 1.85 },
    { x: 520, y: 380, z: -1620, s: 1.8 }, { x: -1350, y: 360, z: -720, s: 1.6 },
    { x: 240, y: 375, z: 980, s: 1.5 }, { x: 1180, y: 405, z: 1280, s: 1.65 },
  ];

  let seed = 1337;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  for (const c of clusters) {
    const bank = new THREE.Group();
    bank.position.set(c.x, c.y, c.z);
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(spriteMat);
      sp.position.set((i - 2) * 52 * c.s, (rand() - 0.35) * 20 * c.s, (rand() - 0.5) * 48 * c.s);
      sp.scale.set((170 + rand() * 85) * c.s, (95 + rand() * 38) * c.s, 1);
      bank.add(sp);
    }
    bank.userData.driftSpeed = 1.0 + rand() * 1.1;
    group.add(bank);
  }
  return { group, material: spriteMat };
}

function buildRainSystem() {
  const count = 620;
  const positions = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 135;
    const y = (Math.random() - 0.5) * 72;
    const z = (Math.random() - 0.5) * 135;
    positions[i * 6] = x; positions[i * 6 + 1] = y; positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x - 1.4; positions[i * 6 + 4] = y - 5.4; positions[i * 6 + 5] = z + 0.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xd9eeff, transparent: true, opacity: 0.32, depthWrite: false }));
  lines.name = 'StormRainStreaks';
  lines.frustumCulled = false;
  lines.visible = false;
  return lines;
}

export function createAtmosphericSky(scene) {
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color('#134c91') },
    uMidSkyColor: { value: new THREE.Color('#4a8ec9') },
    uHorizonColor: { value: new THREE.Color('#f7bc7c') },
    uGlowColor: { value: new THREE.Color('#ff8b3d') },
    uSunDir: { value: new THREE.Vector3(0.76, 0.24, -0.60).normalize() },
    uTime: { value: 0 },
    uStormFactor: { value: 0 },
    uLightning: { value: 0 },
  };

  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(14000, 32, 20),
    new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false }),
  );
  skyMesh.name = 'AtmosphericSkyDome';
  scene.add(skyMesh);

  const sunLight = new THREE.DirectionalLight(0xffd296, 3.0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 2600;
  const d = 540;
  sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight, sunLight.target);

  const fillLight = new THREE.DirectionalLight(0x98c9f5, 1.0);
  scene.add(fillLight);

  const hemiLight = new THREE.HemisphereLight(0x98d0f7, 0x5c5c50, 1.32);
  scene.add(hemiLight);

  const clouds = buildCloudDeck();
  const rain = buildRainSystem();
  scene.add(clouds.group, rain);

  const fog = new THREE.FogExp2(0xe2b388, 0.00019);
  scene.fog = fog;
  let activeBiome = null;

  function applyBiome(biome) {
    activeBiome = biome;
    const isGolden = biome.id === 'golden';
    const isStorm = biome.id === 'storm';

    skyUniforms.uZenithColor.value.set(isGolden ? '#134e94' : isStorm ? '#152538' : '#1b3169');
    skyUniforms.uMidSkyColor.value.set(isGolden ? '#4b8ec9' : isStorm ? '#36506b' : '#6f6aa8');
    skyUniforms.uHorizonColor.value.set(isGolden ? '#f7bb7d' : isStorm ? '#7d95ab' : '#ffab85');
    skyUniforms.uGlowColor.value.set(isGolden ? '#ff8b3d' : isStorm ? '#dfb284' : '#ff8954');
    skyUniforms.uSunDir.value.set(...biome.sunDirection).normalize();
    skyUniforms.uStormFactor.value = biome.rainIntensity;

    sunLight.color.setHex(biome.sunColor);
    sunLight.intensity = isGolden ? 3.05 : isStorm ? 1.95 : 3.1;
    fillLight.intensity = isStorm ? 0.92 : 1.1;
    hemiLight.color.setHex(biome.hemiSky);
    hemiLight.groundColor.setHex(biome.hemiGround);
    hemiLight.intensity = isStorm ? 1.25 : 1.42;

    fog.color.setHex(isGolden ? 0xe0b287 : isStorm ? 0x6b8196 : 0xc7959e);
    fog.density = isStorm ? 0.00035 : 0.00018;

    clouds.material.color.setHex(isGolden ? 0xfff0db : isStorm ? 0x9eb2c4 : 0xffd7bf);
    clouds.material.opacity = isStorm ? 0.84 : 0.74;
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
      const flash = activeBiome.rainIntensity > 0.5 ? Math.pow(Math.max(0, Math.sin(timeSec * 0.85) * Math.sin(timeSec * 7.3)), 14) : 0;
      skyUniforms.uLightning.value = flash * 1.1;
    }

    for (const bank of clouds.group.children) {
      bank.position.x += bank.userData.driftSpeed * dt;
      if (bank.position.x > 2600) bank.position.x = -2600;
    }

    if (rain.visible) {
      rain.position.copy(focusPos);
      if (dt > 0) {
        const attr = rain.geometry.attributes.position;
        const arr = attr.array;
        for (let i = 0; i < arr.length; i += 6) {
          arr[i + 1] -= 98 * dt; arr[i + 4] -= 98 * dt;
          arr[i] -= 18 * dt; arr[i + 3] -= 18 * dt;
          if (arr[i + 1] < -36) {
            const nx = (Math.random() - 0.5) * 135;
            const nz = (Math.random() - 0.5) * 135;
            arr[i] = nx; arr[i + 1] = 36; arr[i + 2] = nz;
            arr[i + 3] = nx - 1.4; arr[i + 4] = 30.6; arr[i + 5] = nz + 0.6;
          }
        }
        attr.needsUpdate = true;
      }
    }
  }

  return { skyMesh, sunLight, hemiLight, clouds: clouds.group, applyBiome, updateWeatherParticles, getSunDirection: () => skyUniforms.uSunDir.value };
}
