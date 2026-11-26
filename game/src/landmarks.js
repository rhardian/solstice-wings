// Procedural 3D world landmarks: painted runways with PAPI & approach strobes, ATC towers, hangars,
// detailed CVN-42 Tidebreaker aircraft carrier, basalt sea arch, lighthouse, harbor village, and multi-tier pine forests.

import * as THREE from 'three';
import { RUNWAYS, UNITS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function createRunwayTexture(labelLeft, labelRight) {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#272d34';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect((i * 197) % w, (i * 89) % h, 4, 2);
  }
  ctx.fillStyle = 'rgba(10, 12, 15, 0.45)';
  ctx.fillRect(145, 76, 170, 104);
  ctx.fillRect(w - 315, 76, 170, 104);

  ctx.fillStyle = '#f2f5f8';
  ctx.fillRect(10, 14, w - 20, 6);
  ctx.fillRect(10, h - 20, w - 20, 6);
  for (let i = 0; i < 6; i++) {
    const y = 32 + i * 33;
    ctx.fillRect(24, y, 42, 16);
    ctx.fillRect(w - 66, y, 42, 16);
  }
  ctx.fillRect(160, 44, 58, 22);
  ctx.fillRect(160, h - 66, 58, 22);
  ctx.fillRect(w - 218, 44, 58, 22);
  ctx.fillRect(w - 218, h - 66, 58, 22);
  for (let x = 230; x < w - 230; x += 58) ctx.fillRect(x, h / 2 - 4, 34, 8);

  ctx.fillStyle = '#f7fafc';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save(); ctx.translate(108, h / 2); ctx.rotate(Math.PI / 2); ctx.fillText(labelLeft, 0, 0); ctx.restore();
  ctx.save(); ctx.translate(w - 108, h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(labelRight, 0, 0); ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createCarrierDeckTexture() {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Weathered naval steel non-skid flight deck
  ctx.fillStyle = '#3b444f';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect((i * 131) % w, (i * 211) % h, 5, 3);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  // Touchdown rubber streaks + catapult rail grooves
  ctx.fillStyle = 'rgba(15, 19, 24, 0.42)';
  ctx.fillRect(w * 0.28, h - 410, w * 0.34, 240);
  ctx.fillStyle = '#252c35';
  ctx.fillRect(w * 0.30, 80, 5, 380);
  ctx.fillRect(w * 0.56, 110, 5, 340);

  // Crisp gold/red foul lines + dashed landing centerline
  ctx.strokeStyle = '#f5be38';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, w - 44, h - 44);
  ctx.strokeStyle = '#e8523d';
  ctx.lineWidth = 5;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  ctx.fillStyle = '#f6f9fc';
  for (let y = 90; y < h - 80; y += 52) ctx.fillRect(w * 0.44 - 5, y, 10, 30);
  ctx.fillStyle = '#f05442';
  ctx.fillRect(w * 0.24, h - 180, w * 0.40, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(w * 0.24, h - 160, w * 0.40, 12);

  // 4 steel arresting wires across landing zone
  ctx.fillStyle = '#14191f';
  for (let i = 0; i < 4; i++) ctx.fillRect(54, h - 245 - i * 38, w - 130, 6);

  ctx.fillStyle = '#f6f9fc';
  ctx.font = 'bold 94px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('42', w * 0.45, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function buildParkedEscortJet() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xbac5d0, roughness: 0.4, metalness: 0.45 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xd94b27, roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x212c38, roughness: 0.3, metalness: 0.6 });
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 9.2, 10), body);
  fuse.rotation.x = Math.PI / 2; fuse.position.y = 1.65;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.2, 2.5), body);
  wing.position.set(0, 1.55, 0.4);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 1.8), accent);
  tail.position.set(0, 2.6, 3.8);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), dark);
  canopy.scale.set(0.85, 0.7, 2.1); canopy.position.set(0, 2.25, -1.2);
  g.add(fuse, wing, tail, canopy);
  return g;
}

export function buildRunwayComplex(rwy, animatedList) {
  const group = new THREE.Group();
  group.name = `Runway_${rwy.id}`;
  group.position.set(rwy.centerX, rwy.elevation, rwy.centerZ);

  const tex = createRunwayTexture('09', '27');
  const stripMesh = new THREE.Mesh(new THREE.BoxGeometry(rwy.length, 0.35, rwy.width), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.06 }));
  stripMesh.position.y = 0.05;
  stripMesh.receiveShadow = true;
  group.add(stripMesh);

  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x4b545e, roughness: 0.9 });
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(rwy.length + 18, 0.22, rwy.width + 14), shoulderMat);
  shoulder.position.y = -0.02;
  shoulder.receiveShadow = true;
  group.add(shoulder);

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

  // Sequential approach strobe lead-in bars west of RWY 09
  const rabbitLamps = [];
  if (rwy.type === 'airfield') {
    for (let i = 1; i <= 5; i++) {
      const m = new THREE.MeshBasicMaterial({ color: 0xffe49e });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 6.2), m);
      bar.position.set(-halfL - i * 16, 0.7, 0);
      group.add(bar);
      rabbitLamps.push(m);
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
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.82, 10, 10), lampMat);
    lamp.position.set(-0.9, 0.1, i * 3.1);
    papiBar.add(housing, lamp);
    papiLamps.push(lampMat);
  }
  group.add(papiBar);

  // Apron, hangars, fuel tanks, parked escort aircraft, and ATC tower
  const apron = new THREE.Mesh(new THREE.BoxGeometry(165, 0.25, 62), shoulderMat);
  apron.position.set(-8, 0.0, -halfW - 34);
  apron.receiveShadow = true;
  group.add(apron);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e5e8, roughness: 0.62, metalness: 0.2 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xcf5430, roughness: 0.52, metalness: 0.32 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x263442, roughness: 0.8 });

  const hangarCount = rwy.type === 'airfield' ? 3 : 1;
  for (let i = 0; i < hangarCount; i++) {
    const hGroup = new THREE.Group();
    hGroup.position.set(-62 + i * 44, 0, -halfW - 46);
    const body = new THREE.Mesh(new THREE.BoxGeometry(30, 11, 22), wallMat);
    body.position.y = 5.5; body.castShadow = true; body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 11.4, 30.8, 12, 1, false, 0, Math.PI), roofMat);
    roof.rotation.z = Math.PI / 2; roof.position.y = 11; roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(22, 8.2, 0.8), doorMat);
    door.position.set(0, 4.1, 11.1);
    hGroup.add(body, roof, door);
    group.add(hGroup);
  }

  if (rwy.type === 'airfield') {
    const parked = buildParkedEscortJet();
    parked.position.set(-18, 0.1, -halfW - 18);
    parked.rotation.y = 0.45;
    group.add(parked);
  }

  // ATC Control Tower
  const tower = new THREE.Group();
  tower.position.set(78, 0, -halfW - 30);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(9, 24, 9), wallMat);
  shaft.position.y = 12; shaft.castShadow = true;
  const cab = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 6.2, 6.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x3da0c4, roughness: 0.15, metalness: 0.6, emissive: 0x1a5b75, emissiveIntensity: 0.55 }),
  );
  cab.position.y = 26.8;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 8.8, 1.4, 8), roofMat);
  cap.position.y = 30.6;
  const radarMast = new THREE.Group();
  radarMast.position.y = 32.8;
  const radarDish = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.3, 0.9), new THREE.MeshStandardMaterial({ color: 0xf4f7fa, metalness: 0.5 }));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff9f38 }));
  beacon.position.y = 2.1;
  radarMast.add(radarDish, beacon);
  tower.add(shaft, cab, cap, radarMast);
  group.add(tower);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9, 8), wallMat);
  pole.position.set(-halfL + 95, 4.5, -halfW - 10);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.2, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xff6229, side: THREE.DoubleSide, roughness: 0.75 }));
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(-halfL + 97.6, 8.6, -halfW - 10);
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

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x798999, roughness: 0.52, metalness: 0.35 });
  const lightSteel = new THREE.MeshStandardMaterial({ color: 0x9aaaba, roughness: 0.46, metalness: 0.32 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.65, metalness: 0.4 });
  const redBootMat = new THREE.MeshStandardMaterial({ color: 0x94362e, roughness: 0.72 });
  const deckMat = new THREE.MeshStandardMaterial({ map: createCarrierDeckTexture(), roughness: 0.72, metalness: 0.16 });

  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(36, 15, 224), hullMat);
  lowerHull.position.y = 7.5; lowerHull.castShadow = true; lowerHull.receiveShadow = true;
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(36.8, 3.2, 225), redBootMat);
  redStripe.position.y = 1.6;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(24, 34, 4), hullMat);
  bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(0.95, 1, 0.62); bow.position.set(0, 8.2, -124);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(rwy.width, 2.2, rwy.length), deckMat);
  deck.position.y = rwy.elevation - 1.1; deck.receiveShadow = true; deck.castShadow = true;
  group.add(lowerHull, redStripe, bow, deck);

  // Sculpted Multi-Tier Starboard Island Superstructure with bridge balconies, window mullions, radar domes & "42" plaque
  const island = new THREE.Group();
  island.position.set(rwy.width * 0.5 - 6.0, rwy.elevation, -28);

  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(10.8, 9.5, 42), hullMat);
  tier1.position.y = 4.75; tier1.castShadow = true;
  const balcony1 = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.1, 43.5), darkSteel);
  balcony1.position.y = 9.8;
  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(9.4, 7.2, 30), lightSteel);
  tier2.position.set(0.2, 13.8, -3); tier2.castShadow = true;
  const balcony2 = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.9, 31), darkSteel);
  balcony2.position.set(0.2, 17.6, -3);
  const tier3 = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.6, 18), lightSteel);
  tier3.position.set(0.4, 20.2, -5); tier3.castShadow = true;

  // Lit Primary Flight Control & Navigation Bridge windows with structural frame mullions
  const priFlyGlass = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.2, 12), new THREE.MeshBasicMaterial({ color: 0xffd782 }));
  priFlyGlass.position.set(0.1, 20.4, -6);
  const navBridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.0, 14), new THREE.MeshBasicMaterial({ color: 0x7de0ff }));
  navBridgeGlass.position.set(-0.1, 14.5, -7);
  for (let m = -4; m <= 4; m += 4) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(10.3, 2.2, 0.45), darkSteel);
    mullion.position.set(-0.1, 14.5, -7 + m);
    island.add(mullion);
  }

  // Phased-array octagonal SPY radar plates + twin white satellite radomes
  const spyMat = new THREE.MeshStandardMaterial({ color: 0x4f6173, roughness: 0.35, metalness: 0.65 });
  const spyPlate = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.6, 4.2), spyMat);
  spyPlate.position.set(-4.85, 13.5, 4);
  const radome1 = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf0f4f8, roughness: 0.3 }));
  radome1.position.set(-1.5, 24.2, -9);
  const radome2 = radome1.clone();
  radome2.scale.setScalar(0.8); radome2.position.set(1.6, 23.8, 3);

  // Illuminated "42" hull number plaque facing flight deck
  const numCanvas = document.createElement('canvas');
  numCanvas.width = 128; numCanvas.height = 128;
  const nCtx = numCanvas.getContext('2d');
  nCtx.fillStyle = '#2d3b4a'; nCtx.fillRect(0, 0, 128, 128);
  nCtx.strokeStyle = '#ffba42'; nCtx.lineWidth = 6; nCtx.strokeRect(6, 6, 116, 116);
  nCtx.fillStyle = '#ffffff'; nCtx.font = 'bold 74px sans-serif'; nCtx.textAlign = 'center'; nCtx.textBaseline = 'middle';
  nCtx.fillText('42', 64, 68);
  const numTex = new THREE.CanvasTexture(numCanvas); numTex.colorSpace = THREE.SRGBColorSpace;
  const numBoard = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), new THREE.MeshBasicMaterial({ map: numTex }));
  numBoard.rotation.y = -Math.PI / 2;
  numBoard.position.set(-5.5, 5.2, 8);

  const funnel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 6.2, 9.5), darkSteel);
  funnel.position.set(0.5, 20.6, 8);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.35, 19, 8), lightSteel);
  mast.position.set(0, 31.5, -5);
  const yard1 = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.6, 0.6), lightSteel);
  yard1.position.set(0, 33.5, -5);
  const yard2 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.5, 0.5), lightSteel);
  yard2.position.set(0, 37.2, -5);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.4, 1.1), new THREE.MeshStandardMaterial({ color: 0xf4f8fc }));
  radarBar.position.set(0, 39.2, -5);
  const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff5240 }));
  topBeacon.position.set(0, 41.8, -5);

  island.add(tier1, balcony1, tier2, balcony2, tier3, priFlyGlass, navBridgeGlass, spyPlate, radome1, radome2, numBoard, funnel, mast, yard1, yard2, radarBar, topBeacon);
  group.add(island);

  // Parked escort jet + yellow deck tow tractor + jet blast deflectors for realistic carrier scale
  const bowJet = buildParkedEscortJet();
  bowJet.position.set(9.5, rwy.elevation, -78);
  bowJet.rotation.y = -0.35;
  const tractor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 4.4), new THREE.MeshStandardMaterial({ color: 0xf2ba2e, roughness: 0.45 }));
  tractor.position.set(11.5, rwy.elevation + 0.7, 14);
  group.add(bowJet, tractor);

  // Deck edge lighting & Optical Landing System
  const lampGeo = new THREE.SphereGeometry(0.55, 8, 8);
  const deckWhite = new THREE.MeshBasicMaterial({ color: 0xffe8b0 });
  const deckAmber = new THREE.MeshBasicMaterial({ color: 0xff9a2e });
  const deckGreen = new THREE.MeshBasicMaterial({ color: 0x45ff90 });
  for (let z = -118; z <= 118; z += 26) {
    const portL = new THREE.Mesh(lampGeo, deckWhite); portL.position.set(-rwy.width * 0.5 + 1.2, rwy.elevation + 0.5, z);
    const stbdL = new THREE.Mesh(lampGeo, deckAmber); stbdL.position.set(rwy.width * 0.5 - 1.2, rwy.elevation + 0.5, z);
    group.add(portL, stbdL);
  }
  const meatball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), deckAmber);
  meatball.position.set(-rwy.width * 0.5 - 1.2, rwy.elevation + 2.8, 38);
  const datumLeft = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.55), deckGreen);
  datumLeft.position.set(-rwy.width * 0.5 - 3.6, rwy.elevation + 2.8, 38);
  group.add(meatball, datumLeft);

  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.44, depthWrite: false });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(34, 175), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.45, 205);
  group.add(wake);

  animatedList.push((dt, t) => {
    radarBar.rotation.y += dt * 1.9;
    wakeMat.opacity = 0.36 + Math.sin(t * 2.4) * 0.08;
  });

  return group;
}

export function buildStoneArch() {
  const group = new THREE.Group();
  group.name = 'BasaltSeaArch';
  group.position.set(810, 0, 250);
  group.rotation.y = 0.42;

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x4d4b52, roughness: 0.92, flatShading: true });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4e7d47, roughness: 0.88, flatShading: true });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(66, 13, 9, 18, Math.PI), rockMat);
  arch.position.y = 6; arch.scale.set(1.08, 1.12, 1.32); arch.castShadow = true; arch.receiveShadow = true;
  const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(14, 24, 38, 8), rockMat);
  leftPillar.position.set(-70, 8, 0);
  const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(15, 25, 40, 8), rockMat);
  rightPillar.position.set(70, 8, 0);
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(18, 1), mossMat);
  crown.scale.set(2.2, 0.55, 1.1); crown.position.set(0, 82, 0);
  group.add(arch, leftPillar, rightPillar, crown);
  return group;
}

export function buildLighthouse(animatedList) {
  const x = -720;
  const z = 515;
  const y = Math.max(8, sampleTerrainHeight(x, z));
  const group = new THREE.Group();
  group.name = 'CapeBeaconLighthouse';
  group.position.set(x, y - 1.5, z);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.65 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.62 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2833, roughness: 0.5 });

  for (let i = 0; i < 5; i++) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(5.65 - i * 0.55, 6.2 - i * 0.55, 7.2, 14), i % 2 === 0 ? whiteMat : redMat);
    band.position.y = 3.6 + i * 7.2; band.castShadow = true;
    group.add(band);
  }
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5.2, 12), new THREE.MeshBasicMaterial({ color: 0xffea99 }));
  lantern.position.y = 38.6;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.5, 12), darkMat);
  roof.position.y = 43.2;

  const beamPivot = new THREE.Group();
  beamPivot.position.y = 38.6;
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe494, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const beam1 = new THREE.Mesh(new THREE.ConeGeometry(16, 130, 12, 1, true), beamMat);
  beam1.rotation.z = Math.PI / 2; beam1.position.x = 65;
  const beam2 = beam1.clone(); beam2.rotation.z = -Math.PI / 2; beam2.position.x = -65;
  beamPivot.add(beam1, beam2);
  group.add(lantern, roof, beamPivot);
  animatedList.push((dt) => { beamPivot.rotation.y += dt * 0.72; });
  return group;
}

export function buildCoastalVillageAndTurbines(animatedList) {
  const group = new THREE.Group();
  group.name = 'CoastalVillageAndTurbines';

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd15d38, roughness: 0.72 });
  const roofAlt = new THREE.MeshStandardMaterial({ color: 0x3b7191, roughness: 0.72 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe399 });

  const houseCoords = [
    [-210, 175], [-185, 195], [-160, 180], [-140, 205], [-235, 160],
    [-195, 222], [-152, 228], [-115, 192], [-255, 185], [-170, 152],
    [-640, 485], [-612, 508], [-585, 492], [-660, 522], [-625, 536],
  ];

  houseCoords.forEach(([hx, hz], idx) => {
    const hy = sampleTerrainHeight(hx, hz);
    if (hy < 3.5) return;
    const h = new THREE.Group();
    h.position.set(hx, hy - 0.5, hz);
    h.rotation.y = (idx * 0.7) % Math.PI;
    const w = 9 + (idx % 3) * 3;
    const d = 8 + (idx % 2) * 3;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 6.4, d), wallMat);
    b.position.y = 3.2; b.castShadow = true;
    const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 4.2, 4), idx % 3 === 0 ? roofAlt : roofMat);
    r.rotation.y = Math.PI / 4; r.position.y = 8.4;
    const wGlow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 1.5, d + 0.15), winMat);
    wGlow.position.y = 3.6;
    h.add(b, r, wGlow);
    group.add(h);
  });

  // Offshore wind turbines
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.42, metalness: 0.15 });
  const rotorList = [];
  for (const [tx, tz] of [[-520, -180], [-610, -340], [-460, -470], [-740, -120]]) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, Math.max(0, sampleTerrainHeight(tx, tz)), tz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 62, 10), poleMat); mast.position.y = 31;
    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 8.5), poleMat); nacelle.position.y = 62;
    const hub = new THREE.Group(); hub.position.set(0, 62, 4.6);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.2, 24, 0.35), poleMat); blade.position.y = 12;
      const pivot = new THREE.Group(); pivot.rotation.z = (b * Math.PI * 2) / 3; pivot.add(blade); hub.add(pivot);
    }
    tGroup.add(mast, nacelle, hub);
    group.add(tGroup);
    rotorList.push(hub);
  }
  animatedList.push((dt) => { for (const hub of rotorList) hub.rotation.z -= dt * 1.1; });
  return group;
}

/**
 * Populates islands and alpine slopes with multi-tiered pine trees (wooden trunk + dual layered foliage crowns).
 */
export function buildAlpineForest() {
  const maxTrees = 460;
  const trunkMatrices = [];
  const lowerMatrices = [];
  const upperMatrices = [];
  const dummy = new THREE.Object3D();

  let seed = 9001;
  const rand = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

  for (let i = 0; i < 2400 && trunkMatrices.length < maxTrees; i++) {
    const x = (rand() - 0.5) * 3800;
    const z = -2250 + rand() * 3200;
    const y = sampleTerrainHeight(x, z);
    if (y < 9 || y > 165) continue;

    let nearRunway = false;
    for (const rwy of RUNWAYS) {
      if (rwy.type === 'carrier') continue;
      if (Math.abs(x - rwy.centerX) < rwy.length * 0.5 + 88 && Math.abs(z - rwy.centerZ) < rwy.width * 0.5 + 95) {
        nearRunway = true; break;
      }
    }
    if (nearRunway) continue;

    const s = 0.78 + rand() * 0.92;
    const rotY = rand() * Math.PI * 2;
    dummy.position.set(x, y + 2.0 * s, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunkMatrices.push(dummy.matrix.clone());

    dummy.position.set(x, y + 7.2 * s, z);
    dummy.scale.set(s * 1.05, s * 1.0, s * 1.05);
    dummy.updateMatrix();
    lowerMatrices.push(dummy.matrix.clone());

    dummy.position.set(x, y + 12.8 * s, z);
    dummy.rotation.set(0, rotY + 0.5, 0);
    dummy.scale.set(s * 0.74, s * 0.92, s * 0.74);
    dummy.updateMatrix();
    upperMatrices.push(dummy.matrix.clone());
  }

  const group = new THREE.Group();
  group.name = 'ArchipelagoPineForest';

  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.65, 1.0, 4.8, 6), new THREE.MeshStandardMaterial({ color: 0x5c3e2a, roughness: 0.92 }), trunkMatrices.length);
  const lowerCrowns = new THREE.InstancedMesh(new THREE.ConeGeometry(4.8, 10.5, 7), new THREE.MeshStandardMaterial({ color: 0x2c593a, roughness: 0.88, flatShading: true }), lowerMatrices.length);
  const upperCrowns = new THREE.InstancedMesh(new THREE.ConeGeometry(4.2, 9.8, 7), new THREE.MeshStandardMaterial({ color: 0x3b6e44, roughness: 0.86, flatShading: true }), upperMatrices.length);

  for (let i = 0; i < trunkMatrices.length; i++) {
    trunks.setMatrixAt(i, trunkMatrices[i]);
    lowerCrowns.setMatrixAt(i, lowerMatrices[i]);
    upperCrowns.setMatrixAt(i, upperMatrices[i]);
  }
  lowerCrowns.castShadow = true; upperCrowns.castShadow = true;
  group.add(trunks, lowerCrowns, upperCrowns);
  return group;
}

export function buildWorldLandmarks(scene) {
  const root = new THREE.Group();
  root.name = 'WorldLandmarks';
  const animated = [];

  for (const rwy of RUNWAYS) {
    root.add(rwy.type === 'carrier' ? buildAircraftCarrier(rwy, animated) : buildRunwayComplex(rwy, animated));
  }
  root.add(buildStoneArch());
  root.add(buildLighthouse(animated));
  root.add(buildCoastalVillageAndTurbines(animated));
  root.add(buildAlpineForest());
  scene.add(root);

  return {
    root,
    updateLandmarks(dt, timeSec, aircraftState) {
      for (const fn of animated) fn(dt, timeSec, aircraftState);
    },
  };
}
