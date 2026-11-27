// Custom GLSL Rayleigh/Mie atmospheric sky dome with HDR sun corona, backlit cumulus clouds,
// multi-lobe 3D cloud decks, 3-point sunlit shadow rig, and alpine storm rain.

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
    // Smooth HDR Mie halo + soft feathered sun corona (zero harsh flat white cutout!)
    float mieWide = pow(sunDot, 3.8) * (0.58 - uStormFactor * 0.26);
    float mieCorona = pow(sunDot, 38.0) * (0.95 - uStormFactor * 0.55);
    float sunCore = smoothstep(0.9965, 0.9996, sunDot) * (2.2 - uStormFactor * 1.6);
    sky += uGlowColor * (mieWide + mieCorona) + vec3(1.0, 0.95, 0.82) * sunCore;

    if (dir.y > 0.012) {
      vec2 uv = dir.xz / (dir.y + 0.20) * 1.18 + vec2(uTime * 0.0045, -uTime * 0.0022);
      float base = fbm(uv);
      float detail = fbm(uv * 2.8 - vec2(uTime * 0.008, 0.0));
      float density = smoothstep(0.45 - uStormFactor * 0.16, 0.76, base * 0.68 + detail * 0.32);
      float horizonFade = smoothstep(0.012, 0.14, dir.y);

      float rim = clamp((base - fbm(uv + sunDir.xz * 0.18)) * 2.8 + 0.52, 0.0, 1.0);
      vec3 cloudDark = mix(vec3(0.42, 0.42, 0.58), vec3(0.22, 0.31, 0.44), uStormFactor);
      vec3 cloudBright = mix(vec3(1.05, 0.96, 0.84), vec3(0.82, 0.90, 0.98), uStormFactor);
      vec3 cloudCol = mix(cloudDark, cloudBright, clamp(rim * 0.78 + pow(sunDot, 2.0) * 0.48, 0.0, 1.0));
      cloudCol += uGlowColor * pow(sunDot, 4.5) * (0.52 - uStormFactor * 0.22);
      sky = mix(sky, cloudCol, density * horizonFade * (0.76 + uStormFactor * 0.18));
    }

    sky = mix(sky, uHorizonColor, exp(-abs(dir.y) * 18.0) * 0.45);
    gl_FragColor = vec4(sky, 1.0);
  }
`;

function createSculptedCumulusTexture() {
  const s = 256; const c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d');
  const lobes = [
    [128, 134, 72, '#fff8ec', '#9ba3ba', 0.48], [82, 146, 52, '#fff4e3', '#8c96b0', 0.46],
    [176, 148, 50, '#fff4e3', '#8c96b0', 0.44], [104, 102, 54, '#ffffff', '#cfd6e5', 0.58],
    [148, 98, 48, '#ffffff', '#cfd6e5', 0.56], [126, 78, 38, '#ffffff', '#eaeef7', 0.52],
  ];
  for (const [x, y, r, top, bot, a] of lobes) {
    const g = ctx.createRadialGradient(x, y - r * 0.32, r * 0.08, x, y + r * 0.12, r);
    g.addColorStop(0, top); g.addColorStop(0.58, bot); g.addColorStop(1, 'rgba(140,150,175,0)');
    ctx.globalAlpha = a; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCloudDeck() {
  const group = new THREE.Group(); group.name = 'VolumetricCloudDeck';
  const spriteMat = new THREE.SpriteMaterial({
    map: createSculptedCumulusTexture(), color: 0xffeede, transparent: true, opacity: 0.78, depthWrite: false, fog: true,
  });
  const clusters = [
    { x: 460, y: 315, z: -320, s: 1.55 }, { x: 1180, y: 390, z: -610, s: 1.9 },
    { x: -340, y: 320, z: -610, s: 1.5 }, { x: -860, y: 345, z: 360, s: 1.5 },
    { x: 760, y: 335, z: 640, s: 1.45 }, { x: 1520, y: 365, z: 220, s: 1.65 },
    { x: -110, y: 410, z: -1240, s: 1.95 }, { x: -640, y: 375, z: -1580, s: 1.85 },
    { x: 520, y: 385, z: -1620, s: 1.8 }, { x: 240, y: 375, z: 980, s: 1.5 },
  ];
  let seed = 1337;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (const c of clusters) {
    const bank = new THREE.Group(); bank.position.set(c.x, c.y, c.z);
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Sprite(spriteMat);
      sp.position.set((i - 1.5) * 56 * c.s, (rand() - 0.35) * 20 * c.s, (rand() - 0.5) * 46 * c.s);
      sp.scale.set((170 + rand() * 85) * c.s, (92 + rand() * 36) * c.s, 1);
      bank.add(sp);
    }
    bank.userData.driftSpeed = 1.0 + rand() * 1.1;
    group.add(bank);
  }
  return { group, material: spriteMat };
}

function buildRainSystem() {
  const count = 480;
  const positions = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 140; const y = (Math.random() - 0.5) * 75; const z = (Math.random() - 0.5) * 140;
    positions[i * 6] = x; positions[i * 6 + 1] = y; positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x - 1.3; positions[i * 6 + 4] = y - 5.2; positions[i * 6 + 5] = z + 0.5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xe0f2ff, transparent: true, opacity: 0.28, depthWrite: false }));
  lines.frustumCulled = false; lines.visible = false;
  return lines;
}

export function createAtmosphericSky(scene) {
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color('#104487') },
    uMidSkyColor: { value: new THREE.Color('#4a8ec9') },
    uHorizonColor: { value: new THREE.Color('#f8b472') },
    uGlowColor: { value: new THREE.Color('#ff8438') },
    uSunDir: { value: new THREE.Vector3(0.74, 0.25, -0.62).normalize() },
    uTime: { value: 0 },
    uStormFactor: { value: 0 },
  };

  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(14000, 32, 20),
    new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false }),
  );
  scene.add(skyMesh);

  const sunLight = new THREE.DirectionalLight(0xffd296, 3.15);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20; sunLight.shadow.camera.far = 2600;
  const d = 540;
  sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight, sunLight.target);

  const fillLight = new THREE.DirectionalLight(0x9bcdf7, 1.12);
  const hemiLight = new THREE.HemisphereLight(0x98d0f7, 0x5c5c50, 1.38);
  const clouds = buildCloudDeck();
  const rain = buildRainSystem();
  scene.add(fillLight, hemiLight, clouds.group, rain);

  const fog = new THREE.FogExp2(0xe2b285, 0.00016);
  scene.fog = fog;
  let activeBiome = null;

  function applyBiome(biome) {
    activeBiome = biome;
    const isGolden = biome.id === 'golden';
    const isStorm = biome.id === 'storm';

    skyUniforms.uZenithColor.value.set(biome.zenithColor);
    skyUniforms.uMidSkyColor.value.set(isGolden ? '#4b8ec9' : isStorm ? '#446d91' : '#6d6aa8');
    skyUniforms.uHorizonColor.value.set(biome.horizonColor);
    skyUniforms.uGlowColor.value.set(biome.sunsetGlowColor);
    skyUniforms.uSunDir.value.set(...biome.sunDirection).normalize();
    skyUniforms.uStormFactor.value = biome.rainIntensity;

    sunLight.color.setHex(biome.sunColor);
    sunLight.intensity = biome.sunIntensity;
    fillLight.intensity = isStorm ? 1.15 : 1.18;
    hemiLight.color.setHex(biome.hemiSky);
    hemiLight.groundColor.setHex(biome.hemiGround);
    hemiLight.intensity = isStorm ? 1.42 : 1.45;

    fog.color.setHex(biome.fogColor);
    fog.density = biome.fogDensity;

    clouds.material.color.setHex(isGolden ? 0xfff0db : isStorm ? 0xc2d6e8 : 0xffd7bf);
    clouds.material.opacity = isStorm ? 0.82 : 0.74;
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
      if (dt > 0) {
        const attr = rain.geometry.attributes.position;
        const arr = attr.array;
        for (let i = 0; i < arr.length; i += 6) {
          arr[i + 1] -= 98 * dt; arr[i + 4] -= 98 * dt;
          arr[i] -= 18 * dt; arr[i + 3] -= 18 * dt;
          if (arr[i + 1] < -36) {
            const nx = (Math.random() - 0.5) * 140; const nz = (Math.random() - 0.5) * 140;
            arr[i] = nx; arr[i + 1] = 36; arr[i + 2] = nz;
            arr[i + 3] = nx - 1.3; arr[i + 4] = 30.8; arr[i + 5] = nz + 0.5;
          }
        }
        attr.needsUpdate = true;
      }
    }
  }

  return { skyMesh, sunLight, hemiLight, clouds: clouds.group, applyBiome, updateWeatherParticles, getSunDirection: () => skyUniforms.uSunDir.value };
}
