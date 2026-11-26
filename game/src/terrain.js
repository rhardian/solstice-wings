// Deterministic procedural volcanic archipelago & alpine fjord terrain generator.
// Provides fast height/normal queries for physics collision and builds a richly shaded 3D mesh.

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
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

function ridgeNoise2D(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    sum += amp * n * n;
    freq *= 2.1;
    amp *= 0.5;
  }
  return sum;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function gaussianBump(x, z, cx, cz, rx, rz, height) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  const d2 = dx * dx + dz * dz;
  if (d2 > 9) return 0;
  return height * Math.exp(-d2);
}

/**
 * Computes deterministic terrain elevation (meters above sea level) at world coordinates (x, z).
 * Negative values represent ocean seabed beneath y = 0.
 */
export function sampleTerrainHeight(x, z) {
  let h = -22;

  // 1. Solstice Main Island (home airfield plateau + coastal hills)
  const mainIsland = gaussianBump(x, z, 20, -20, 480, 390, 56);
  const northRidge = gaussianBump(x, z, -120, -270, 220, 145, 78);
  const southBluff = gaussianBump(x, z, 210, 260, 190, 150, 52);
  h += mainIsland + northRidge + southBluff;

  // 2. Caldera Volcanic Island (east-northeast dramatic cone + crater basin)
  const calderaDist = Math.hypot((x - 940) / 480, (z + 480) / 450);
  if (calderaDist < 2.4) {
    const cone = 305 * Math.exp(-calderaDist * calderaDist * 1.45);
    const crater = 148 * Math.exp(-(calderaDist * calderaDist) * 14.5);
    h += Math.max(0, cone - crater);
  }
  h += gaussianBump(x, z, 1280, -760, 220, 190, 118);

  // 3. Cape Beacon Lighthouse & Harbor Peninsula (southwest)
  h += gaussianBump(x, z, -740, 560, 310, 250, 74);
  h += gaussianBump(x, z, -960, 720, 160, 140, 88);

  // 4. Northern Alpine Fjord Range (dramatic twin snow peaks flanking a deep navigable glacier fjord canyon)
  const alpineBand = gaussianBump(x, z, -120, -1620, 1550, 620, 315);
  if (alpineBand > 2) {
    const canyonCenterZ = -1480 + Math.sin(x * 0.0022) * 155;
    const canyonDist = Math.abs(z - canyonCenterZ);
    const canyonCarve = (1 - smoothstep(105, 295, canyonDist)) * 275;
    const ridgeDetail = ridgeNoise2D(x * 0.003 + 3.1, z * 0.003 - 1.7, 4) * 185;
    const valleyFloorMask = smoothstep(90, 230, canyonDist);
    h += Math.max(0, alpineBand + ridgeDetail * smoothstep(25, 140, alpineBand) * valleyFloorMask - canyonCarve);
  }

  // 5. Sea stacks & outer islets near sea arch channel
  h += gaussianBump(x, z, 650, 160, 95, 85, 58);
  h += gaussianBump(x, z, -440, -780, 140, 115, 76);
  h += gaussianBump(x, z, 1660, 140, 210, 180, 96);

  // Multi-octave organic coastline & cliff micro-relief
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

  // Flatten graded runway plateaus and clear approach valleys cleanly into terrain
  for (const rwy of RUNWAYS) {
    if (rwy.type === 'carrier') continue;
    const dx = Math.abs(x - rwy.centerX);
    const dz = Math.abs(z - rwy.centerZ);
    const halfLen = rwy.length * 0.5 + 75;
    const halfWid = rwy.width * 0.5 + 88;
    const fx = 1 - smoothstep(halfLen, halfLen + 145, dx);
    const fz = 1 - smoothstep(halfWid, halfWid + 120, dz);
    const blend = fx * fz;
    if (blend > 0.001) {
      h = h * (1 - blend) + rwy.elevation * blend;
    }

    // Carve an unobstructed approach valley on both ends of high-altitude mountain strips
    if (rwy.type === 'mountain') {
      const appFx = 1 - smoothstep(halfLen + 260, halfLen + 520, dx);
      const appFz = 1 - smoothstep(halfWid + 35, halfWid + 145, dz);
      const appMask = appFx * appFz;
      if (appMask > 0.001 && h > rwy.elevation) {
        h = h * (1 - appMask * 0.92) + (rwy.elevation - 18) * (appMask * 0.92);
      }
    }
  }

  return h;
}

/**
 * Computes surface normal vector at (x, z) via central finite differences.
 */
export function sampleTerrainNormal(x, z, out = new THREE.Vector3()) {
  const eps = 4.0;
  const hL = sampleTerrainHeight(x - eps, z);
  const hR = sampleTerrainHeight(x + eps, z);
  const hD = sampleTerrainHeight(x, z - eps);
  const hU = sampleTerrainHeight(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

/**
 * Generates a seamless procedural terrain surface grain texture to give rock/grass crisp scale cues.
 */
function createTerrainDetailTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n1 = valueNoise2D((x / size) * 24, (y / size) * 24);
      const n2 = valueNoise2D((x / size) * 64 + 17, (y / size) * 64 + 9);
      const shade = Math.floor(218 + (n1 * 0.65 + n2 * 0.35 - 0.5) * 48);
      const idx = (y * size + x) * 4;
      img.data[idx] = shade;
      img.data[idx + 1] = shade;
      img.data[idx + 2] = shade;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the 3D archipelago + alpine fjord terrain mesh with slope & biome vertex coloring.
 */
export function buildArchipelagoTerrain() {
  const segs = WORLD.TERRAIN_SEGMENTS;
  const geo = new THREE.PlaneGeometry(WORLD.EXTENT, WORLD.EXTENT, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpNormal = new THREE.Vector3();
  const color = new THREE.Color();

  const cSurf = new THREE.Color(0xdcf4f7);
  const cSeabed = new THREE.Color(0x165a66);
  const cSand = new THREE.Color(0xe5cd9d);
  const cGrassLow = new THREE.Color(0x4d874b);
  const cGrassHigh = new THREE.Color(0x6c964c);
  const cPine = new THREE.Color(0x2c4e38);
  const cBasalt = new THREE.Color(0x52555e);
  const cSlate = new THREE.Color(0x6e7885);
  const cSnow = new THREE.Color(0xf2f7fd);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = sampleTerrainHeight(x, z);
    pos.setY(i, y);

    sampleTerrainNormal(x, z, tmpNormal);
    const slope = 1.0 - tmpNormal.y;
    const isAlpine = smoothstep(-780, -1180, z);
    const strata = Math.sin(y * 0.24) * 0.04;
    const noiseTint = fbm2D(x * 0.008, z * 0.008, 2) * 0.06 + strata * smoothstep(0.18, 0.42, slope);

    if (y < -0.6) {
      color.copy(cSeabed).lerp(cSand, smoothstep(-8, -0.6, y));
    } else if (y < 1.35) {
      // Bright shoreline surf foam band right at sea level
      color.copy(cSurf).lerp(cSand, smoothstep(-0.2, 1.35, y));
    } else if (y < 7.0 && !isAlpine) {
      color.copy(cSand).lerp(cGrassLow, smoothstep(1.5, 7.0, y));
    } else {
      const grassBase = color.copy(cGrassLow).lerp(cGrassHigh, smoothstep(16, 78, y));
      if (isAlpine > 0.05) {
        grassBase.lerp(cPine, isAlpine * 0.85);
      }
      const rockBlend = smoothstep(0.14, 0.36, slope) + smoothstep(130, 215, y) * 0.65;
      color.lerp(isAlpine > 0.4 ? cSlate : cBasalt, Math.min(1, rockBlend));

      const snowHeight = isAlpine > 0.3 ? 128 : 220;
      const snowBlend = smoothstep(snowHeight, snowHeight + 52, y) * (1 - smoothstep(0.34, 0.58, slope));
      color.lerp(cSnow, Math.max(0, Math.min(1, snowBlend)));
    }

    color.offsetHSL(0, 0, noiseTint);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const detailMap = createTerrainDetailTexture();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: detailMap,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ArchipelagoTerrain';
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
