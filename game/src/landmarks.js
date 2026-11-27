// Procedural 3D world landmarks: painted runways with PAPI & strobes, ATC towers, detailed CVN-42 carrier
// with textured steel flight deck, JBDs, IFLOLS & escort jets, sea arch, lighthouse, harbor pier & sailboats,
// Caldera volcanic steam plume, and RPZ-cleared color-varied pine forests.

import * as THREE from 'three';
import { RUNWAYS, UNITS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function createRunwayTexture(labelLeft, labelRight) {
  const w = 1024; const h = 256;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#272d34'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect((i * 197) % w, (i * 89) % h, 4, 2);
  }
  ctx.fillStyle = 'rgba(10,12,15,0.45)';
  ctx.fillRect(145, 76, 170, 104); ctx.fillRect(w - 315, 76, 170, 104);
  ctx.fillStyle = '#f2f5f8';
  ctx.fillRect(10, 14, w - 20, 6); ctx.fillRect(10, h - 20, w - 20, 6);
  for (let i = 0; i < 6; i++) {
    const y = 32 + i * 33;
    ctx.fillRect(24, y, 42, 16); ctx.fillRect(w - 66, y, 42, 16);
  }
  ctx.fillRect(160, 44, 58, 22); ctx.fillRect(160, h - 66, 58, 22);
  ctx.fillRect(w - 218, 44, 58, 22); ctx.fillRect(w - 218, h - 66, 58, 22);
  for (let x = 230; x < w - 230; x += 58) ctx.fillRect(x, h / 2 - 4, 34, 8);
  ctx.fillStyle = '#f7fafc'; ctx.font = 'bold 46px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.translate(108, h / 2); ctx.rotate(Math.PI / 2); ctx.fillText(labelLeft, 0, 0); ctx.restore();
  ctx.save(); ctx.translate(w - 108, h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(labelRight, 0, 0); ctx.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function createCarrierDeckTextures() {
  const w = 512; const h = 1024;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas'); cb.width = w; cb.height = h;
  const ctxB = cb.getContext('2d');

  ctx.fillStyle = '#38424d'; ctx.fillRect(0, 0, w, h);
  ctxB.fillStyle = '#808080'; ctxB.fillRect(0, 0, w, h);
  for (let i = 0; i < 2400; i++) {
    const rx = (i * 131) % w; const ry = (i * 211) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.075)';
    ctx.fillRect(rx, ry, 5, 3);
    ctxB.fillStyle = i % 2 === 0 ? '#9e9e9e' : '#646464';
    ctxB.fillRect(rx, ry, 5, 3);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 2;
  ctxB.strokeStyle = '#383838'; ctxB.lineWidth = 2;
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, y); ctxB.lineTo(w, y); ctxB.stroke();
  }

  // Rubber touchdown streaks & dual catapult rail grooves
  ctx.fillStyle = 'rgba(14,18,24,0.44)'; ctx.fillRect(w * 0.28, h - 420, w * 0.34, 250);
  ctx.fillStyle = '#202832'; ctx.fillRect(w * 0.30, 80, 6, 380); ctx.fillRect(w * 0.56, 110, 6, 340);

  // Foul lines, dashed centerline, stern warning stripe & 4 arresting wires
  ctx.strokeStyle = '#f5be38'; ctx.lineWidth = 8; ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.strokeStyle = '#e8523d'; ctx.lineWidth = 5; ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.fillStyle = '#f6f9fc';
  for (let y = 90; y < h - 80; y += 52) ctx.fillRect(w * 0.44 - 5, y, 10, 30);
  ctx.fillStyle = '#f05442'; ctx.fillRect(w * 0.24, h - 180, w * 0.40, 12);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(w * 0.24, h - 160, w * 0.40, 12);
  ctx.fillStyle = '#14191f';
  for (let i = 0; i < 4; i++) ctx.fillRect(54, h - 245 - i * 38, w - 130, 6);

  ctx.fillStyle = '#f6f9fc'; ctx.font = 'bold 94px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('42', w * 0.45, 132);

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(cb); bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

function createVolcanicPlumeTexture() {
  const s = 128; const c = document.createElement('canvas'); c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  g.addColorStop(0, 'rgba(235,230,224,0.46)');
  g.addColorStop(0.55, 'rgba(185,180,184,0.22)');
  g.addColorStop(1, 'rgba(160,165,175,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildParkedEscortJet(accentHex = 0xd94b27) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xc2ccd6, roughness: 0.36, metalness: 0.48 });
  const accent = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.38 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e2b38, roughness: 0.22, metalness: 0.65 });
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 9.4, 12), body);
  fuse.rotation.x = Math.PI / 2; fuse.position.y = 1.65;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.18, 2.6), body); wing.position.set(0, 1.55, 0.4);
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.0, 1.6), accent); tailL.position.set(-0.9, 2.5, 3.8); tailL.rotation.z = 0.22;
  const tailR = tailL.clone(); tailR.position.x = 0.9; tailR.rotation.z = -0.22;
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.54, 10, 8), dark); canopy.scale.set(0.85, 0.7, 2.2); canopy.position.set(0, 2.25, -1.2);
  g.add(fuse, wing, tailL, tailR, canopy);
  return g;
}

export function buildRunwayComplex(rwy, animatedList) {
  const group = new THREE.Group();
  group.name = `Runway_${rwy.id}`;
  group.position.set(rwy.centerX, rwy.elevation, rwy.centerZ);

  const stripMesh = new THREE.Mesh(
    new THREE.BoxGeometry(rwy.length, 0.35, rwy.width),
    new THREE.MeshStandardMaterial({ map: createRunwayTexture('09', '27'), roughness: 0.80, metalness: 0.08 }),
  );
  stripMesh.position.y = 0.05; stripMesh.receiveShadow = true;
  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x4b545e, roughness: 0.88 });
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(rwy.length + 18, 0.22, rwy.width + 14), shoulderMat);
  shoulder.position.y = -0.02; shoulder.receiveShadow = true;
  group.add(stripMesh, shoulder);

  const lightGeo = new THREE.SphereGeometry(0.65, 8, 8);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x42ff8c });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });
  const halfL = rwy.length * 0.5;
  const halfW = rwy.width * 0.5 + 1.8;

  for (let x = -halfL + 16; x <= halfL - 16; x += 34) {
    const l1 = new THREE.Mesh(lightGeo, edgeMat); l1.position.set(x, 0.9, -halfW);
    const l2 = new THREE.Mesh(lightGeo, edgeMat); l2.position.set(x, 0.9, halfW);
    group.add(l1, l2);
  }
  for (let z = -halfW + 4; z <= halfW - 4; z += 7.5) {
    const tW = new THREE.Mesh(lightGeo, greenMat); tW.position.set(-halfL - 1.5, 0.9, z);
    const tE = new THREE.Mesh(lightGeo, redMat); tE.position.set(halfL + 1.5, 0.9, z);
    group.add(tW, tE);
  }

  const rabbitLamps = [];
  if (rwy.type === 'airfield') {
    for (let i = 1; i <= 5; i++) {
      const m = new THREE.MeshBasicMaterial({ color: 0xffe49e });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 6.2), m);
      bar.position.set(-halfL - i * 16, 0.7, 0);
      group.add(bar); rabbitLamps.push(m);
    }
  }

  // 4-Lamp PAPI Precision Approach Path Indicator
  const papiLamps = [];
  const papiBar = new THREE.Group();
  papiBar.position.set(-halfL + 42, 1.35, halfW + 7.5);
  for (let i = 0; i < 4; i++) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.3, 1.6), new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.7 }));
    housing.position.z = i * 3.1;
    const lampMat = new THREE.MeshBasicMaterial({ color: i < 2 ? 0xffffff : 0xff3b3b });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 10), lampMat);
    lamp.position.set(-0.9, 0.1, i * 3.1);
    papiBar.add(housing, lamp); papiLamps.push(lampMat);
  }
  group.add(papiBar);

  // Apron + yellow taxiway lead-in line + arched hangars + parked jet + ATC tower
  const apron = new THREE.Mesh(new THREE.BoxGeometry(172, 0.25, 64), shoulderMat);
  apron.position.set(-8, 0.0, -halfW - 35); apron.receiveShadow = true;
  const taxiLine = new THREE.Mesh(new THREE.BoxGeometry(148, 0.28, 0.9), new THREE.MeshBasicMaterial({ color: 0xf5be38 }));
  taxiLine.position.set(-8, 0.04, -halfW - 16);
  group.add(apron, taxiLine);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe4e8ec, roughness: 0.58, metalness: 0.22 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd1522e, roughness: 0.48, metalness: 0.34 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x243342, roughness: 0.78 });

  const hangarCount = rwy.type === 'airfield' ? 3 : 1;
  for (let i = 0; i < hangarCount; i++) {
    const hG = new THREE.Group();
    hG.position.set(-62 + i * 44, 0, -halfW - 46);
    const body = new THREE.Mesh(new THREE.BoxGeometry(30, 11, 22), wallMat); body.position.y = 5.5; body.castShadow = true; body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 11.4, 30.8, 14, 1, false, 0, Math.PI), roofMat);
    roof.rotation.z = Math.PI / 2; roof.position.y = 11; roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(22, 8.2, 0.8), doorMat); door.position.set(0, 4.1, 11.1);
    hG.add(body, roof, door); group.add(hG);
  }

  if (rwy.type === 'airfield') {
    const parked = buildParkedEscortJet(0xe64922);
    parked.position.set(-18, 0.1, -halfW - 18); parked.rotation.y = 0.45;
    group.add(parked);
  }

  const tower = new THREE.Group();
  tower.position.set(78, 0, -halfW - 30);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(9, 24, 9), wallMat); shaft.position.y = 12; shaft.castShadow = true;
  const catwalk = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 1.1, 8), doorMat); catwalk.position.y = 23.8;
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 6.2, 6.5, 8), new THREE.MeshStandardMaterial({ color: 0x45add4, roughness: 0.14, metalness: 0.62, emissive: 0x1c6582, emissiveIntensity: 0.6 }));
  cab.position.y = 27.0;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 8.8, 1.4, 8), roofMat); cap.position.y = 30.8;
  const radarMast = new THREE.Group(); radarMast.position.y = 33.0;
  const radarDish = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.3, 0.9), new THREE.MeshStandardMaterial({ color: 0xf4f7fa, metalness: 0.5 }));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff9f38 })); beacon.position.y = 2.1;
  radarMast.add(radarDish, beacon);
  tower.add(shaft, catwalk, cab, cap, radarMast);
  group.add(tower);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9, 8), wallMat); pole.position.set(-halfL + 95, 4.5, -halfW - 10);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.2, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xff6229, side: THREE.DoubleSide, roughness: 0.75 }));
  sock.rotation.z = -Math.PI / 2; sock.position.set(-halfL + 97.6, 8.6, -halfW - 10);
  group.add(pole, sock);

  animatedList.push((dt, t, aircraftState) => {
    radarMast.rotation.y += dt * 1.45;
    sock.rotation.y = Math.sin(t * 2.5) * 0.22;
    const pulseIdx = Math.floor(t * 6) % Math.max(1, rabbitLamps.length);
    rabbitLamps.forEach((m, i) => m.color.setHex(i === rabbitLamps.length - 1 - pulseIdx ? 0xffffff : 0xffe49e));
    if (aircraftState && rwy.id === 'solstice-09') {
      const dist = Math.max(40, (rwy.centerX - halfL + 42) - aircraftState.position.x);
      const slopeDeg = Math.atan2(aircraftState.position.y - rwy.elevation, dist) * UNITS.RAD_TO_DEG;
      const thresholds = [2.8, 3.8, 4.9, 6.1];
      for (let i = 0; i < 4; i++) papiLamps[i].color.setHex(slopeDeg > thresholds[i] ? 0xffffff : 0xff3b3b);
    }
  });
  return group;
}

export function buildAircraftCarrier(rwy, animatedList) {
  const group = new THREE.Group();
  group.name = 'Carrier_CVN42';
  group.position.set(rwy.centerX, 0, rwy.centerZ);

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x738496, roughness: 0.48, metalness: 0.38 });
  const lightSteel = new THREE.MeshStandardMaterial({ color: 0x9aaaba, roughness: 0.42, metalness: 0.36 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x33404e, roughness: 0.56, metalness: 0.48 });
  const redBootMat = new THREE.MeshStandardMaterial({ color: 0x94362e, roughness: 0.70 });
  const deckTex = createCarrierDeckTextures();
  const deckMat = new THREE.MeshStandardMaterial({ map: deckTex.map, bumpMap: deckTex.bumpMap, bumpScale: 0.22, roughness: 0.54, metalness: 0.28 });

  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(36, 15, 224), hullMat); lowerHull.position.y = 7.5; lowerHull.castShadow = true; lowerHull.receiveShadow = true;
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(36.8, 3.2, 225), redBootMat); redStripe.position.y = 1.6;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(24, 34, 4), hullMat);
  bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(0.95, 1, 0.62); bow.position.set(0, 8.2, -124);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(rwy.width, 2.2, rwy.length), deckMat); deck.position.y = rwy.elevation - 1.1; deck.receiveShadow = true; deck.castShadow = true;
  group.add(lowerHull, redStripe, bow, deck);

  // Deck-edge steel catwalk galleries & raised hydraulic Jet Blast Deflectors (JBDs)
  for (const side of [-1, 1]) {
    const catwalk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, rwy.length - 16), darkSteel);
    catwalk.position.set(side * (rwy.width * 0.5 + 0.9), rwy.elevation - 0.6, 0);
    group.add(catwalk);
  }
  const jbdMat = new THREE.MeshStandardMaterial({ color: 0x4b5866, roughness: 0.52, metalness: 0.52 });
  for (const [jx, jz] of [[-7.2, -32], [4.5, -24]]) {
    const jbd = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 0.55), jbdMat);
    jbd.position.set(jx, rwy.elevation + 0.9, jz); jbd.rotation.x = -0.58;
    group.add(jbd);
  }

  // Sculpted Multi-Tier Starboard Island with bridge wings, glowing Pri-Fly/Nav panes, SPY radar & lattice mast
  const island = new THREE.Group();
  island.position.set(rwy.width * 0.5 - 6.0, rwy.elevation, -24);

  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(10.8, 9.6, 42), hullMat); tier1.position.y = 4.8; tier1.castShadow = true;
  const balcony1 = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.1, 44), darkSteel); balcony1.position.y = 9.9;
  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(9.4, 7.2, 30), lightSteel); tier2.position.set(0.2, 13.8, -3); tier2.castShadow = true;
  const bridgeWing = new THREE.Mesh(new THREE.BoxGeometry(14.0, 2.2, 5.2), darkSteel); bridgeWing.position.set(-1.0, 14.2, -10);
  const balcony2 = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.9, 31.4), darkSteel); balcony2.position.set(0.2, 17.6, -3);
  const tier3 = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.8, 18), lightSteel); tier3.position.set(0.4, 20.3, -5); tier3.castShadow = true;

  const priFlyGlass = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.3, 12.6), new THREE.MeshBasicMaterial({ color: 0xffd77a })); priFlyGlass.position.set(0.1, 20.4, -6);
  const navBridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.1, 14.4), new THREE.MeshBasicMaterial({ color: 0x7de4ff })); navBridgeGlass.position.set(-0.1, 14.5, -7);
  for (let m = -4.5; m <= 4.5; m += 3) {
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(10.3, 2.3, 0.42), darkSteel); m1.position.set(-0.1, 14.5, -7 + m);
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.5, 0.42), darkSteel); m2.position.set(0.1, 20.4, -6 + m * 0.85);
    island.add(m1, m2);
  }

  const spyMat = new THREE.MeshStandardMaterial({ color: 0x4f6173, roughness: 0.34, metalness: 0.68 });
  const spyPlate = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 4.4), spyMat); spyPlate.position.set(-4.9, 13.5, 4);
  const radome1 = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 0.28 })); radome1.position.set(-1.5, 24.4, -9);
  const radome2 = radome1.clone(); radome2.scale.setScalar(0.82); radome2.position.set(1.6, 23.9, 3);

  // Illuminated "42" hull number plaque
  const nc = document.createElement('canvas'); nc.width = 128; nc.height = 128;
  const nCtx = nc.getContext('2d');
  nCtx.fillStyle = '#253342'; nCtx.fillRect(0, 0, 128, 128);
  nCtx.strokeStyle = '#ffbe42'; nCtx.lineWidth = 6; nCtx.strokeRect(6, 6, 116, 116);
  nCtx.fillStyle = '#ffffff'; nCtx.font = 'bold 74px sans-serif'; nCtx.textAlign = 'center'; nCtx.textBaseline = 'middle';
  nCtx.fillText('42', 64, 68);
  const numTex = new THREE.CanvasTexture(nc); numTex.colorSpace = THREE.SRGBColorSpace;
  const numBoard = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 7.8), new THREE.MeshBasicMaterial({ map: numTex }));
  numBoard.rotation.y = -Math.PI / 2; numBoard.position.set(-5.5, 5.2, 8);

  const funnel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 6.4, 9.6), darkSteel); funnel.position.set(0.5, 20.6, 8);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.4, 20, 8), lightSteel); mast.position.set(0, 32.0, -5);
  const yard1 = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.55, 0.55), lightSteel); yard1.position.set(0, 33.8, -5);
  const yard2 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.45, 0.45), lightSteel); yard2.position.set(0, 37.6, -5);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(11.0, 1.4, 1.1), new THREE.MeshStandardMaterial({ color: 0xf4f8fc })); radarBar.position.set(0, 39.8, -5);
  const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff5240 })); topBeacon.position.set(0, 42.4, -5);
  island.add(tier1, balcony1, tier2, bridgeWing, balcony2, tier3, priFlyGlass, navBridgeGlass, spyPlate, radome1, radome2, numBoard, funnel, mast, yard1, yard2, radarBar, topBeacon);
  group.add(island);

  // Two parked escort jets + detailed deck tow tractor with cab & flashing beacon
  const bowJet1 = buildParkedEscortJet(0x256bd6); bowJet1.position.set(11.5, rwy.elevation, -78); bowJet1.rotation.y = -0.38;
  const bowJet2 = buildParkedEscortJet(0xe64922); bowJet2.position.set(-13.5, rwy.elevation, -88); bowJet2.rotation.y = 0.42;
  const tractor = new THREE.Group(); tractor.position.set(11.5, rwy.elevation, 18);
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 4.6), new THREE.MeshStandardMaterial({ color: 0xf2ba2e, roughness: 0.42 })); tBody.position.y = 0.75;
  const tCab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.0, 1.8), darkSteel); tCab.position.set(0, 1.75, -0.5);
  const tLight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffb338 })); tLight.position.set(0, 2.45, -0.5);
  tractor.add(tBody, tCab, tLight);
  group.add(bowJet1, bowJet2, tractor);

  // Deck edge lighting & Fresnel IFLOLS "Meatball" Optical Landing System
  const lampGeo = new THREE.SphereGeometry(0.55, 8, 8);
  const deckWhite = new THREE.MeshBasicMaterial({ color: 0xffe8b0 });
  const deckAmber = new THREE.MeshBasicMaterial({ color: 0xff9a2e });
  const deckGreen = new THREE.MeshBasicMaterial({ color: 0x45ff90 });
  for (let z = -118; z <= 118; z += 26) {
    const portL = new THREE.Mesh(lampGeo, deckWhite); portL.position.set(-rwy.width * 0.5 + 1.2, rwy.elevation + 0.5, z);
    const stbdL = new THREE.Mesh(lampGeo, deckAmber); stbdL.position.set(rwy.width * 0.5 - 1.2, rwy.elevation + 0.5, z);
    group.add(portL, stbdL);
  }
  const olsStand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.6, 1.4), darkSteel); olsStand.position.set(-rwy.width * 0.5 - 1.2, rwy.elevation + 1.8, 38);
  const meatball = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), deckAmber); meatball.position.set(-rwy.width * 0.5 - 1.2, rwy.elevation + 2.8, 38.8);
  const datumL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.5), deckGreen); datumL.position.set(-rwy.width * 0.5 - 3.6, rwy.elevation + 2.8, 38.8);
  const datumR = datumL.clone(); datumR.position.x = -rwy.width * 0.5 + 1.2;
  group.add(olsStand, meatball, datumL, datumR);

  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.42, depthWrite: false });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(34, 175), wakeMat);
  wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.45, 205);
  group.add(wake);

  animatedList.push((dt, t) => {
    radarBar.rotation.y += dt * 1.9;
    wakeMat.opacity = 0.34 + Math.sin(t * 2.4) * 0.08;
  });
  return group;
}

export function buildStoneArch() {
  const group = new THREE.Group();
  group.name = 'BasaltSeaArch';
  group.position.set(810, 0, 250);
  group.rotation.y = 0.42;
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x4d4b54, roughness: 0.92, flatShading: true });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4e7d47, roughness: 0.88, flatShading: true });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(66, 13, 9, 18, Math.PI), rockMat);
  arch.position.y = 6; arch.scale.set(1.08, 1.12, 1.32); arch.castShadow = true; arch.receiveShadow = true;
  const leftP = new THREE.Mesh(new THREE.CylinderGeometry(14, 24, 38, 8), rockMat); leftP.position.set(-70, 8, 0);
  const rightP = new THREE.Mesh(new THREE.CylinderGeometry(15, 25, 40, 8), rockMat); rightP.position.set(70, 8, 0);
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(18, 1), mossMat); crown.scale.set(2.2, 0.55, 1.1); crown.position.set(0, 82, 0);
  group.add(arch, leftP, rightP, crown);
  return group;
}

export function buildLighthouse(animatedList) {
  const x = -720; const z = 515;
  const group = new THREE.Group();
  group.name = 'CapeBeaconLighthouse';
  group.position.set(x, Math.max(8, sampleTerrainHeight(x, z)) - 1.5, z);
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.62 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.60 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2833, roughness: 0.5 });
  for (let i = 0; i < 5; i++) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(5.65 - i * 0.55, 6.2 - i * 0.55, 7.2, 14), i % 2 === 0 ? whiteMat : redMat);
    band.position.y = 3.6 + i * 7.2; band.castShadow = true; group.add(band);
  }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5.2, 12), new THREE.MeshBasicMaterial({ color: 0xffea99 })); lantern.position.y = 38.6;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.5, 12), darkMat); roof.position.y = 43.2;
  const beamPivot = new THREE.Group(); beamPivot.position.y = 38.6;
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe494, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const b1 = new THREE.Mesh(new THREE.ConeGeometry(16, 130, 12, 1, true), beamMat); b1.rotation.z = Math.PI / 2; b1.position.x = 65;
  const b2 = b1.clone(); b2.rotation.z = -Math.PI / 2; b2.position.x = -65;
  beamPivot.add(b1, b2); group.add(lantern, roof, beamPivot);
  animatedList.push((dt) => { beamPivot.rotation.y += dt * 0.72; });
  return group;
}

export function buildCoastalVillageAndTurbines(animatedList) {
  const group = new THREE.Group();
  group.name = 'CoastalVillageAndHarbor';

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.76 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd15d38, roughness: 0.70 });
  const roofAlt = new THREE.MeshStandardMaterial({ color: 0x3b7191, roughness: 0.70 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4d34, roughness: 0.88 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe399 });

  const houses = [
    [-210, 175], [-185, 195], [-160, 180], [-140, 205], [-235, 160],
    [-195, 222], [-152, 228], [-115, 192], [-255, 185], [-170, 152],
    [-640, 485], [-612, 508], [-585, 492], [-660, 522], [-625, 536],
  ];
  houses.forEach(([hx, hz], idx) => {
    const hy = sampleTerrainHeight(hx, hz);
    if (hy < 3.5) return;
    const h = new THREE.Group(); h.position.set(hx, hy - 0.5, hz); h.rotation.y = (idx * 0.7) % Math.PI;
    const w = 9 + (idx % 3) * 3; const d = 8 + (idx % 2) * 3;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 6.4, d), wallMat); b.position.y = 3.2; b.castShadow = true;
    const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 4.4, 4), idx % 3 === 0 ? roofAlt : roofMat);
    r.rotation.y = Math.PI / 4; r.position.y = 8.4;
    const wGlow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 1.5, d + 0.15), winMat); wGlow.position.y = 3.6;
    h.add(b, r, wGlow); group.add(h);
  });

  // Harbor wooden pier + moored sailboats with crisp white sails along Solstice Bay
  const pier = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.2, 66), woodMat);
  pier.position.set(-225, 2.2, 265);
  group.add(pier);
  const boatHullMat = new THREE.MeshStandardMaterial({ color: 0x26445e, roughness: 0.48 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f2, side: THREE.DoubleSide, roughness: 0.72 });
  const boats = [];
  for (const [bx, bz, rot] of [[-244, 282, 0.3], [-204, 294, -0.4], [-340, 215, 0.9], [-285, 345, -1.1], [290, 355, 0.5]]) {
    const boat = new THREE.Group(); boat.position.set(bx, 0.5, bz); boat.rotation.y = rot;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 10.5), boatHullMat);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 12, 6), woodMat); mast.position.y = 6.2;
    const sail = new THREE.Mesh(new THREE.ConeGeometry(3.8, 10.5, 3), sailMat); sail.scale.set(0.12, 1, 1); sail.position.set(0, 6.4, 1.2);
    boat.add(hull, mast, sail); group.add(boat); boats.push(boat);
  }

  // Caldera Volcanic Crater rising thermal steam/ash plume (marks natural updraft column!)
  const plumeTex = createVolcanicPlumeTexture();
  const plumeMat = new THREE.SpriteMaterial({ map: plumeTex, color: 0xeee4db, transparent: true, opacity: 0.52, depthWrite: false });
  const plumePuffs = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(plumeMat);
    sp.userData.phase = i / 8;
    group.add(sp); plumePuffs.push(sp);
  }

  // Offshore wind turbines
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.40, metalness: 0.16 });
  const rotorList = [];
  for (const [tx, tz] of [[-520, -180], [-610, -340], [-460, -470], [-740, -120]]) {
    const tG = new THREE.Group(); tG.position.set(tx, Math.max(0, sampleTerrainHeight(tx, tz)), tz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 62, 10), poleMat); mast.position.y = 31;
    const nac = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 8.5), poleMat); nac.position.y = 62;
    const hub = new THREE.Group(); hub.position.set(0, 62, 4.6);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.2, 24, 0.35), poleMat); blade.position.y = 12;
      const pv = new THREE.Group(); pv.rotation.z = (b * Math.PI * 2) / 3; pv.add(blade); hub.add(pv);
    }
    tG.add(mast, nac, hub); group.add(tG); rotorList.push(hub);
  }

  animatedList.push((dt, t) => {
    for (const hub of rotorList) hub.rotation.z -= dt * 1.1;
    boats.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.6 + i) * 0.06; });
    for (const sp of plumePuffs) {
      const cyc = (sp.userData.phase + t * 0.025) % 1;
      sp.position.set(940 + cyc * 95, 172 + cyc * 240, -480 - cyc * 45);
      const sc = 48 + cyc * 135;
      sp.scale.set(sc * 1.2, sc, 1);
    }
  });
  return group;
}

export function buildAlpineForest() {
  const maxTrees = 560;
  const trunkM = []; const lowM = []; const midM = []; const topM = []; const tints = [];
  const dummy = new THREE.Object3D();
  const c1 = new THREE.Color();
  let seed = 9001;
  const rand = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

  for (let i = 0; i < 3200 && trunkM.length < maxTrees; i++) {
    const x = (rand() - 0.5) * 3800;
    const z = -2250 + rand() * 3200;
    const y = sampleTerrainHeight(x, z);
    if (y < 9 || y > 168) continue;

    // Generous Runway Protection Zone (RPZ) clears all approach/departure ends of trees!
    let clearZone = false;
    for (const rwy of RUNWAYS) {
      if (rwy.type === 'carrier') continue;
      if (Math.abs(x - rwy.centerX) < rwy.length * 0.5 + 310 && Math.abs(z - rwy.centerZ) < rwy.width * 0.5 + 110) {
        clearZone = true; break;
      }
    }
    if (clearZone) continue;

    const s = 0.78 + rand() * 0.92;
    const rotY = rand() * Math.PI * 2;
    dummy.position.set(x, y + 2.0 * s, z); dummy.rotation.set(0, rotY, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
    trunkM.push(dummy.matrix.clone());
    dummy.position.set(x, y + 6.8 * s, z); dummy.scale.set(s * 1.1, s * 0.95, s * 1.1); dummy.updateMatrix();
    lowM.push(dummy.matrix.clone());
    dummy.position.set(x, y + 11.4 * s, z); dummy.rotation.set(0, rotY + 0.5, 0); dummy.scale.set(s * 0.85, s * 0.9, s * 0.85); dummy.updateMatrix();
    midM.push(dummy.matrix.clone());
    dummy.position.set(x, y + 15.2 * s, z); dummy.rotation.set(0, rotY + 1.0, 0); dummy.scale.set(s * 0.58, s * 0.82, s * 0.58); dummy.updateMatrix();
    topM.push(dummy.matrix.clone());

    const isAlpine = z < -1000;
    c1.setHex(isAlpine ? (y > 105 ? 0x4c6e68 : 0x264d3e) : (rand() > 0.5 ? 0x2d613b : 0x3f7844));
    c1.offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.08);
    tints.push(c1.clone());
  }

  const group = new THREE.Group(); group.name = 'ArchipelagoPineForest';
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.95, 4.6, 6), new THREE.MeshStandardMaterial({ color: 0x5c3e2a, roughness: 0.92 }), trunkM.length);
  const lowC = new THREE.InstancedMesh(new THREE.ConeGeometry(4.8, 9.6, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, flatShading: true }), lowM.length);
  const midC = new THREE.InstancedMesh(new THREE.ConeGeometry(4.4, 8.8, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, flatShading: true }), midM.length);
  const topC = new THREE.InstancedMesh(new THREE.ConeGeometry(3.8, 7.8, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), topM.length);

  for (let i = 0; i < trunkM.length; i++) {
    trunks.setMatrixAt(i, trunkM[i]);
    lowC.setMatrixAt(i, lowM[i]); lowC.setColorAt(i, tints[i]);
    midC.setMatrixAt(i, midM[i]); midC.setColorAt(i, tints[i]);
    topC.setMatrixAt(i, topM[i]); topC.setColorAt(i, tints[i]);
  }
  lowC.castShadow = true; midC.castShadow = true; topC.castShadow = true;
  group.add(trunks, lowC, midC, topC);
  return group;
}

export function buildWorldLandmarks(scene) {
  const root = new THREE.Group();
  root.name = 'WorldLandmarks';
  const animated = [];
  for (const rwy of RUNWAYS) {
    root.add(rwy.type === 'carrier' ? buildAircraftCarrier(rwy, animated) : buildRunwayComplex(rwy, animated));
  }
  root.add(buildStoneArch(), buildLighthouse(animated), buildCoastalVillageAndTurbines(animated), buildAlpineForest());
  scene.add(root);
  return { root, updateLandmarks(dt, t, st) { for (const fn of animated) fn(dt, t, st); } };
}
