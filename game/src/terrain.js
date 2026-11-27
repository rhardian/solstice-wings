// Deterministic procedural volcanic archipelago & alpine fjord terrain generator.
// Provides fast height/normal queries for physics and builds a paired albedo/bump-mapped 3D landscape.

import * as THREE from 'three';
import { RUNWAYS, WORLD } from './config.js';

function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x, z, octaves = 4) {
  let sum = 0; let amp = 0.5; let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.03; amp *= 0.5;
  }
  return sum;
}

function ridgeNoise2D(x, z, octaves = 4) {
  let sum = 0; let amp = 0.5; let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    sum += amp * n * n;
    freq *= 2.1; amp *= 0.5;
  }
  return sum;
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function gaussianBump(x, z, cx, cz, rx, rz, height) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  const d2 = dx * dx + dz * dz;
  return d2 > 9 ? 0 : height * Math.exp(-d2);
}

export function sampleTerrainHeight(x, z) {
  let h = -22;

  // 1. Solstice Main Island (airfield plateau + sculpted coastal hills)
  h += gaussianBump(x, z, 20, -20, 480, 390, 56);
  h += gaussianBump(x, z, -120, -270, 220, 145, 78);
  h += gaussianBump(x, z, 210, 260, 190, 150, 52);

  // 2. Caldera Volcanic Island (crater rim + thermal updraft basin)
  const calderaDist = Math.hypot((x - 940) / 480, (z + 480) / 450);
  if (calderaDist < 2.4) {
    const cone = 305 * Math.exp(-calderaDist * calderaDist * 1.45);
    const crater = 148 * Math.exp(-calderaDist * calderaDist * 14.5);
    h += Math.max(0, cone - crater);
  }
  h += gaussianBump(x, z, 1280, -760, 220, 190, 118);

  // 3. Cape Beacon Lighthouse & Harbor Peninsula (southwest)
  h += gaussianBump(x, z, -740, 560, 310, 250, 74);
  h += gaussianBump(x, z, -960, 720, 160, 140, 88);

  // 4. Northern Alpine Fjord Range (twin snow ridges flanking navigable glacier canyon)
  const alpineBand = gaussianBump(x, z, -120, -1620, 1550, 620, 315);
  if (alpineBand > 2) {
    const canyonCenterZ = -1480 + Math.sin(x * 0.0022) * 155;
    const canyonDist = Math.abs(z - canyonCenterZ);
    const canyonCarve = (1 - smoothstep(105, 295, canyonDist)) * 275;
    const ridgeDetail = ridgeNoise2D(x * 0.003 + 3.1, z * 0.003 - 1.7, 4) * 185;
    const valleyFloorMask = smoothstep(90, 230, canyonDist);
    h += Math.max(0, alpineBand + ridgeDetail * smoothstep(25, 140, alpineBand) * valleyFloorMask - canyonCarve);
  }

  // 5. Sea stacks & outer islets
  h += gaussianBump(x, z, 650, 160, 95, 85, 58);
  h += gaussianBump(x, z, -440, -780, 140, 115, 76);
  h += gaussianBump(x, z, 1660, 140, 210, 180, 96);

  // Multi-octave organic cliff & ridge relief
  if (h > -18) {
    const landMask = smoothstep(-16, 26, h);
    const detail = fbm2D(x * 0.0036, z * 0.0036, 4) * 24 + fbm2D(x * 0.011, z * 0.011, 2) * 6;
    h += detail * landMask;
  }

  // Clear deep ocean channel around CVN-42 aircraft carrier
  const carrierClear = Math.hypot((x - 1260) / 340, (z - 740) / 420);
  if (carrierClear < 1.35) {
    const sink = 1 - smoothstep(0.6, 1.35, carrierClear);
    h = h * (1 - sink) - 24 * sink;
  }

  // Flatten graded runway plateaus & carve unobstructed mountain approach valleys
  for (const rwy of RUNWAYS) {
    if (rwy.type === 'carrier') continue;
    const dx = Math.abs(x - rwy.centerX);
    const dz = Math.abs(z - rwy.centerZ);
    const halfLen = rwy.length * 0.5 + 75;
    const halfWid = rwy.width * 0.5 + 88;
    const blend = (1 - smoothstep(halfLen, halfLen + 145, dx)) * (1 - smoothstep(halfWid, halfWid + 120, dz));
    if (blend > 0.001) h = h * (1 - blend) + rwy.elevation * blend;

    if (rwy.type === 'mountain') {
      const appMask = (1 - smoothstep(halfLen + 260, halfLen + 520, dx)) * (1 - smoothstep(halfWid + 35, halfWid + 145, dz));
      if (appMask > 0.001 && h > rwy.elevation) {
        h = h * (1 - appMask * 0.92) + (rwy.elevation - 18) * (appMask * 0.92);
      }
    }
  }
  return h;
}

export function sampleTerrainNormal(x, z, out = new THREE.Vector3()) {
  const eps = 3.5;
  const hL = sampleTerrainHeight(x - eps, z);
  const hR = sampleTerrainHeight(x + eps, z);
  const hD = sampleTerrainHeight(x, z - eps);
  const hU = sampleTerrainHeight(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

/**
 * Generates paired procedural rock-strata/grass detail albedo & bump textures for tactile landscape depth.
 */
function createTerrainDetailTextures() {
  const size = 256;
  const cMap = document.createElement('canvas');
  const cBump = document.createElement('canvas');
  cMap.width = cBump.width = size;
  cMap.height = cBump.height = size;
  const ctxM = cMap.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const imgM = ctxM.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // Seamless isotropic periodic noise (eliminates corduroy UV striping on slopes!)
      const n1 = valueNoise2D(u * 14, v * 14);
      const n2 = valueNoise2D(u * 36 + 11.3, v * 36 + 7.7);
      const n3 = valueNoise2D(u * 78 + 29.1, v * 78 + 19.4);
      const comb = n1 * 0.45 + n2 * 0.35 + n3 * 0.20;

      const idx = (y * size + x) * 4;
      const r = Math.min(255, Math.max(168, Math.floor(214 + (comb - 0.5) * 62)));
      const g = Math.min(255, Math.max(170, Math.floor(216 + (comb - 0.5) * 58)));
      const b = Math.min(255, Math.max(164, Math.floor(208 + (comb - 0.5) * 56)));
      imgM.data[idx] = r; imgM.data[idx + 1] = g; imgM.data[idx + 2] = b; imgM.data[idx + 3] = 255;

      const bv = Math.min(255, Math.max(0, Math.floor(comb * 255)));
      imgB.data[idx] = imgB.data[idx + 1] = imgB.data[idx + 2] = bv; imgB.data[idx + 3] = 255;
    }
  }
  ctxM.putImageData(imgM, 0, 0);
  ctxB.putImageData(imgB, 0, 0);

  const map = new THREE.CanvasTexture(cMap);
  const bumpMap = new THREE.CanvasTexture(cBump);
  for (const t of [map, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(54, 54);
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap };
}

export function buildArchipelagoTerrain() {
  const segs = WORLD.TERRAIN_SEGMENTS;
  const geo = new THREE.PlaneGeometry(WORLD.EXTENT, WORLD.EXTENT, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpNormal = new THREE.Vector3();
  const color = new THREE.Color();

  const cSurf = new THREE.Color(0xe6f9fb);
  const cSeabed = new THREE.Color(0x126675);
  const cSand = new THREE.Color(0xecd4a4);
  const cGrassLow = new THREE.Color(0x3f7c46);
  const cGrassWarm = new THREE.Color(0x7aa04b);
  const cPine = new THREE.Color(0x244636);
  const cBasalt = new THREE.Color(0x4b4f5a);
  const cCliffWarm = new THREE.Color(0x6e6258);
  const cSlate = new THREE.Color(0x616d7e);
  const cSnow = new THREE.Color(0xf4f8ff);
  const cRoad = new THREE.Color(0x4a5058);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = sampleTerrainHeight(x, z);
    pos.setY(i, y);

    sampleTerrainNormal(x, z, tmpNormal);
    const slope = 1.0 - tmpNormal.y;
    const isAlpine = smoothstep(-760, -1180, z);
    const strata = Math.sin(y * 0.30 + fbm2D(x * 0.005, z * 0.005, 2) * 3.0) * 0.065;
    const patch = fbm2D(x * 0.007, z * 0.007, 3);
    const calderaRim = smoothstep(520, 120, Math.hypot(x - 940, z + 480));

    if (y < -0.5) {
      color.copy(cSeabed).lerp(cSand, smoothstep(-7, -0.5, y));
    } else if (y < 1.6) {
      color.copy(cSurf).lerp(cSand, smoothstep(-0.1, 1.6, y));
    } else if (y < 7.2 && !isAlpine) {
      color.copy(cSand).lerp(cGrassLow, smoothstep(1.6, 7.2, y));
    } else {
      color.copy(cGrassLow).lerp(cGrassWarm, smoothstep(14, 72, y) * 0.72 + Math.max(0, patch) * 0.35);
      if (isAlpine > 0.05) color.lerp(cPine, isAlpine * 0.88);

      const rockBlend = smoothstep(0.11, 0.31, slope) + smoothstep(118, 205, y) * 0.68 + calderaRim * 0.45;
      const rockCol = isAlpine > 0.4 ? cSlate : patch > 0.08 ? cCliffWarm : cBasalt;
      color.lerp(rockCol, Math.min(1, rockBlend));

      const snowHeight = isAlpine > 0.3 ? 116 : 212;
      const snowBlend = smoothstep(snowHeight, snowHeight + 48, y) * (1 - smoothstep(0.32, 0.56, slope));
      color.lerp(cSnow, Math.max(0, Math.min(1, snowBlend)));
    }

    // Coastal paved road strip linking Solstice Airfield apron toward Harbor Village
    if (x > -245 && x < -25 && z > 32 && z < 210 && y > 4) {
      const roadZ = 42 + ((x + 40) / -195) * 145;
      const dRoad = Math.abs(z - roadZ);
      if (dRoad < 9) color.lerp(cRoad, (1 - smoothstep(4, 9, dRoad)) * 0.82);
    }

    color.offsetHSL(0, 0, patch * 0.055 + strata * smoothstep(0.12, 0.38, slope));
    colors[i * 3] = color.r; colors[i * 3 + 1] = color.g; colors[i * 3 + 2] = color.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const { map, bumpMap } = createTerrainDetailTextures();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap,
    bumpScale: 0.95,
    roughness: 0.88,
    metalness: 0.04,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ArchipelagoTerrain';
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
