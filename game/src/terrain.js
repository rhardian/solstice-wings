// Eroded volcanic archipelago & alpine fjord terrain generator with 1024x1024 baked world-space
// albedo/cliff-strata shading + repeating micro-grain bump texture for crisp mountain & shoreline scale.

import * as THREE from 'three';
import { RUNWAYS, WORLD } from './config.js';

function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x); const iz = Math.floor(z);
  const fx = x - ix; const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx); const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz); const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1); const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x, z, octaves = 4) {
  let sum = 0; let amp = 0.5; let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.04; amp *= 0.5;
  }
  return sum;
}

function ridgeNoise2D(x, z, octaves = 4) {
  let sum = 0; let amp = 0.5; let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    sum += amp * n * n;
    freq *= 2.12; amp *= 0.5;
  }
  return sum;
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function gaussianBump(x, z, cx, cz, rx, rz, height) {
  const dx = (x - cx) / rx; const dz = (z - cz) / rz;
  const d2 = dx * dx + dz * dz;
  return d2 > 9 ? 0 : height * Math.exp(-d2);
}

export function sampleTerrainHeight(x, z) {
  let h = -22;

  // 1. Solstice Main Island with sculpted northern volcanic ridge & crescent bay bluffs
  const mainBase = gaussianBump(x, z, 25, -15, 490, 395, 52);
  const northPeak = gaussianBump(x, z, -95, -285, 240, 155, 108);
  const eastHeadland = gaussianBump(x, z, 365, -95, 195, 165, 68);
  const southBluff = gaussianBump(x, z, 205, 255, 195, 155, 54);
  const islandRidges = ridgeNoise2D(x * 0.0045 + 1.4, z * 0.0045 - 0.8, 3) * 48 * smoothstep(18, 68, northPeak + eastHeadland);
  h += mainBase + northPeak + eastHeadland + southBluff + islandRidges;

  // 2. Caldera Volcanic Island (steep eroded cone + glowing crater basin)
  const calderaDist = Math.hypot((x - 940) / 480, (z + 480) / 450);
  if (calderaDist < 2.4) {
    const cone = 315 * Math.exp(-calderaDist * calderaDist * 1.42);
    const flutes = ridgeNoise2D(x * 0.005, z * 0.005, 3) * 44 * smoothstep(0.25, 1.1, calderaDist) * (1 - smoothstep(1.1, 2.0, calderaDist));
    const crater = 158 * Math.exp(-calderaDist * calderaDist * 14.5);
    h += Math.max(0, cone + flutes - crater);
  }
  h += gaussianBump(x, z, 1280, -760, 230, 195, 126);

  // 3. Cape Beacon Lighthouse & Harbor Peninsula
  h += gaussianBump(x, z, -740, 560, 310, 250, 76) + gaussianBump(x, z, -960, 720, 165, 145, 92);

  // 4. Northern Alpine Fjord Range (razor snow peaks flanking navigable glacier fjord canyon)
  const alpineBand = gaussianBump(x, z, -120, -1620, 1560, 630, 325);
  if (alpineBand > 2) {
    const canyonCenterZ = -1480 + Math.sin(x * 0.0022) * 155;
    const canyonDist = Math.abs(z - canyonCenterZ);
    const canyonCarve = (1 - smoothstep(105, 295, canyonDist)) * 282;
    const ridgeDetail = ridgeNoise2D(x * 0.0032 + 3.1, z * 0.0032 - 1.7, 4) * 195;
    h += Math.max(0, alpineBand + ridgeDetail * smoothstep(22, 135, alpineBand) * smoothstep(90, 230, canyonDist) - canyonCarve);
  }

  // 5. Outer sea stacks
  h += gaussianBump(x, z, 650, 160, 95, 85, 62) + gaussianBump(x, z, -440, -780, 145, 120, 82) + gaussianBump(x, z, 1660, 140, 210, 180, 98);

  if (h > -18) {
    const landMask = smoothstep(-16, 24, h);
    h += (fbm2D(x * 0.0038, z * 0.0038, 4) * 22 + ridgeNoise2D(x * 0.009, z * 0.009, 2) * 9 - 3) * landMask;
  }

  // Deep ocean channel around CVN-42 carrier
  const carrierClear = Math.hypot((x - 1260) / 340, (z - 740) / 420);
  if (carrierClear < 1.35) {
    const sink = 1 - smoothstep(0.6, 1.35, carrierClear);
    h = h * (1 - sink) - 24 * sink;
  }

  // Flatten graded runway plateaus & carve unobstructed approach corridors
  for (const rwy of RUNWAYS) {
    if (rwy.type === 'carrier') continue;
    const dx = Math.abs(x - rwy.centerX); const dz = Math.abs(z - rwy.centerZ);
    const halfLen = rwy.length * 0.5 + 78; const halfWid = rwy.width * 0.5 + 90;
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
  const eps = 3.2;
  const hL = sampleTerrainHeight(x - eps, z); const hR = sampleTerrainHeight(x + eps, z);
  const hD = sampleTerrainHeight(x, z - eps); const hU = sampleTerrainHeight(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

function createMicroBumpTexture() {
  const s = 256;
  const c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const u = x / s; const v = y / s;
      const n = valueNoise2D(u * 16, v * 16) * 0.5 + valueNoise2D(u * 44 + 9.2, v * 44 + 4.7) * 0.35 + valueNoise2D(u * 92 + 3.1, v * 92 + 17.8) * 0.15;
      const b = Math.min(255, Math.max(0, Math.floor(n * 255)));
      const idx = (y * s + x) * 4;
      img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = b; img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(68, 68);
  return tex;
}

/**
 * Bakes a crisp 768x768 world-space albedo map (6.2m/px) so eroded cliff strata, beaches, roads,
 * volcanic crater magma fissures, and snow ridges render with per-pixel sharpness instead of vertex blur.
 */
function createWorldAlbedoTexture() {
  const size = 768;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const nrm = new THREE.Vector3();
  const col = new THREE.Color();

  const cSurf = new THREE.Color(0xeafbfd);
  const cReef = new THREE.Color(0x147b8c);
  const cSand = new THREE.Color(0xf0d8a8);
  const cLush = new THREE.Color(0x357542);
  const cMeadow = new THREE.Color(0x78a346);
  const cAlpine = new THREE.Color(0x234739);
  const cCliff = new THREE.Color(0x524c48);
  const cBasalt = new THREE.Color(0x3b3f4a);
  const cSlate = new THREE.Color(0x5c6a7d);
  const cSnow = new THREE.Color(0xf5f9ff);
  const cRoad = new THREE.Color(0x464c54);
  const cLava = new THREE.Color(0xff6422);

  for (let py = 0; py < size; py++) {
    const z = ((py / (size - 1)) - 0.5) * WORLD.EXTENT;
    const isAlpine = smoothstep(-740, -1180, z);
    for (let px = 0; px < size; px++) {
      const x = ((px / (size - 1)) - 0.5) * WORLD.EXTENT;
      const y = sampleTerrainHeight(x, z);
      sampleTerrainNormal(x, z, nrm);
      const slope = 1.0 - nrm.y;
      const patch = fbm2D(x * 0.008, z * 0.008, 3);
      const strata = Math.sin(y * 0.36 + patch * 4.2) * 0.07;
      const dCald = Math.hypot(x - 940, z + 480);

      if (y < -0.4) {
        col.copy(cReef).lerp(cSand, smoothstep(-6.5, -0.4, y));
      } else if (y < 1.8) {
        col.copy(cSurf).lerp(cSand, smoothstep(0.0, 1.8, y));
      } else if (y < 7.5 && isAlpine < 0.2) {
        col.copy(cSand).lerp(cLush, smoothstep(1.8, 7.5, y));
      } else {
        col.copy(cLush).lerp(cMeadow, smoothstep(14, 76, y) * 0.68 + Math.max(0, patch) * 0.38);
        if (isAlpine > 0.05) col.lerp(cAlpine, isAlpine * 0.86);

        const rockBlend = smoothstep(0.09, 0.27, slope) + smoothstep(115, 200, y) * 0.68 + smoothstep(480, 130, dCald) * 0.55;
        col.lerp(isAlpine > 0.4 ? cSlate : dCald < 460 ? cBasalt : cCliff, Math.min(1, rockBlend));

        const snowH = isAlpine > 0.3 ? 110 : 206;
        const snowBlend = smoothstep(snowH, snowH + 42, y) * (1 - smoothstep(0.30, 0.54, slope));
        col.lerp(cSnow, Math.max(0, Math.min(1, snowBlend)));

        // Glowing volcanic magma vents inside Caldera crater floor
        if (dCald < 115 && y > 135 && patch > 0.06) {
          col.lerp(cLava, smoothstep(0.06, 0.24, patch) * (1 - dCald / 115));
        }
      }

      if (x > -245 && x < -25 && z > 32 && z < 210 && y > 4) {
        const roadZ = 42 + ((x + 40) / -195) * 145;
        const dRoad = Math.abs(z - roadZ);
        if (dRoad < 8) col.lerp(cRoad, (1 - smoothstep(3.5, 8, dRoad)) * 0.86);
      }

      col.offsetHSL(0, 0, patch * 0.05 + strata * smoothstep(0.10, 0.34, slope));
      const idx = (py * size + px) * 4;
      img.data[idx] = Math.min(255, Math.round(col.r * 255));
      img.data[idx + 1] = Math.min(255, Math.round(col.g * 255));
      img.data[idx + 2] = Math.min(255, Math.round(col.b * 255));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function buildArchipelagoTerrain() {
  const segs = WORLD.TERRAIN_SEGMENTS;
  const geo = new THREE.PlaneGeometry(WORLD.EXTENT, WORLD.EXTENT, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, sampleTerrainHeight(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: createWorldAlbedoTexture(),
    bumpMap: createMicroBumpTexture(),
    bumpScale: 0.85,
    roughness: 0.86,
    metalness: 0.04,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ArchipelagoTerrain';
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
