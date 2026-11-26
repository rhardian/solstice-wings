// Procedural 3D world landmarks: painted runways with live PAPI approach lights, ATC towers, hangars,
// CVN-42 Tidebreaker aircraft carrier, basalt sea arch, lighthouse, harbor village, wind farm, and alpine forests.

import * as THREE from 'three';
import { RUNWAYS, UNITS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

/**
 * Paints a high-contrast asphalt runway texture with threshold piano keys, runway numbers, and dashed centerline.
 */
function createRunwayTexture(labelLeft, labelRight) {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Weathered dark slate asphalt base
  ctx.fillStyle = '#252a30';
  ctx.fillRect(0, 0, w, h);

  // Subtle tarmac grain and tire rubber marks near touchdown zones
  for (let i = 0; i < 1800; i++) {
    const gx = (i * 197) % w;
    const gy = (i * 89) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(gx, gy, 4, 2);
  }
  ctx.fillStyle = 'rgba(10, 12, 14, 0.45)';
  ctx.fillRect(145, 76, 170, 104);
  ctx.fillRect(w - 315, 76, 170, 104);

  // Crisp edge lines
  ctx.fillStyle = '#eef2f5';
  ctx.fillRect(10, 14, w - 20, 6);
  ctx.fillRect(10, h - 20, w - 20, 6);

  // Threshold piano keys (both ends)
  for (let i = 0; i < 6; i++) {
    const y = 32 + i * 33;
    ctx.fillRect(24, y, 42, 16);
    ctx.fillRect(w - 66, y, 42, 16);
  }

  // Aiming point blocks
  ctx.fillRect(160, 44, 58, 22);
  ctx.fillRect(160, h - 66, 58, 22);
  ctx.fillRect(w - 218, 44, 58, 22);
  ctx.fillRect(w - 218, h - 66, 58, 22);

  // Dashed centerline
  for (let x = 230; x < w - 230; x += 58) {
    ctx.fillRect(x, h / 2 - 4, 34, 8);
  }

  // Painted threshold numbers
  ctx.save();
  ctx.fillStyle = '#f5f8fa';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(108, h / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText(labelLeft, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#f5f8fa';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(w - 108, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(labelRight, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Paints the CVN-42 Tidebreaker flight deck texture with angled landing zone, yellow foul lines, and hull number 42.
 */
function createCarrierDeckTexture() {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d353e';
  ctx.fillRect(0, 0, w, h);

  // Deck plating seams
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Foul line perimeter (gold/red)
  ctx.strokeStyle = '#f2b830';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // White dashed landing centerline down the deck
  ctx.fillStyle = '#f4f7fa';
  for (let y = 90; y < h - 80; y += 54) {
    ctx.fillRect(w * 0.44 - 5, y, 10, 32);
  }

  // Red/white touchdown stripe box
  ctx.fillStyle = '#f05442';
  ctx.fillRect(w * 0.25, h - 180, w * 0.38, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(w * 0.25, h - 160, w * 0.38, 12);

  // Arresting wire cables
  ctx.fillStyle = '#111519';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(58, h - 240 - i * 36, w - 135, 5);
  }

  // Bow hull number 42
  ctx.fillStyle = '#f5f8fc';
  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('42', w * 0.45, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Builds an island or mountain runway complex with PAPI lights, ATC control tower, hangars, and animated windsock.
 */
export function buildRunwayComplex(rwy, animatedList) {
  const group = new THREE.Group();
  group.name = `Runway_${rwy.id}`;
  group.position.set(rwy.centerX, rwy.elevation, rwy.centerZ);

  const labels = rwy.id === 'solstice-09' ? ['09', '27'] : ['09', '27'];
  const tex = createRunwayTexture(labels[0], labels[1]);
  const stripMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.06 });
  const stripMesh = new THREE.Mesh(new THREE.BoxGeometry(rwy.length, 0.35, rwy.width), stripMat);
  stripMesh.position.y = 0.05;
  stripMesh.receiveShadow = true;
  group.add(stripMesh);

  // Concrete shoulder apron
  const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x454d56, roughness: 0.9 });
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(rwy.length + 18, 0.22, rwy.width + 14), shoulderMat);
  shoulder.position.y = -0.02;
  shoulder.receiveShadow = true;
  group.add(shoulder);

  // Glowing runway edge & green/red threshold lights
  const lightGeo = new THREE.SphereGeometry(0.65, 8, 8);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x42ff8c });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });
  const halfL = rwy.length * 0.5;
  const halfW = rwy.width * 0.5 + 1.8;

  for (let x = -halfL + 16; x <= halfL - 16; x += 34) {
    const l1 = new THREE.Mesh(lightGeo, edgeMat);
    l1.position.set(x, 0.9, -halfW);
    const l2 = new THREE.Mesh(lightGeo, edgeMat);
    l2.position.set(x, 0.9, halfW);
    group.add(l1, l2);
  }
  for (let z = -halfW + 4; z <= halfW - 4; z += 7.5) {
    const tW = new THREE.Mesh(lightGeo, greenMat);
    tW.position.set(-halfL - 1.5, 0.9, z);
    const tE = new THREE.Mesh(lightGeo, redMat);
    tE.position.set(halfL + 1.5, 0.9, z);
    group.add(tW, tE);
  }

  // 4-Lamp PAPI Precision Approach Path Indicator (west approach side)
  const papiLamps = [];
  const papiBar = new THREE.Group();
  papiBar.position.set(-halfL + 42, 1.35, halfW + 7.5);
  for (let i = 0; i < 4; i++) {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.3, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.7 }),
    );
    housing.position.z = i * 3.1;
    const lampMat = new THREE.MeshBasicMaterial({ color: i < 2 ? 0xffffff : 0xff3b3b });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.78, 10, 10), lampMat);
    lamp.position.set(-0.9, 0.1, i * 3.1);
    papiBar.add(housing, lamp);
    papiLamps.push(lampMat);
  }
  group.add(papiBar);

  // Taxiway + Hangars + ATC Control Tower on north side
  const apron = new THREE.Mesh(new THREE.BoxGeometry(150, 0.25, 58), shoulderMat);
  apron.position.set(-10, 0.0, -halfW - 32);
  apron.receiveShadow = true;
  group.add(apron);

  const hangarWallMat = new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.65, metalness: 0.2 });
  const hangarRoofMat = new THREE.MeshStandardMaterial({ color: 0xc95532, roughness: 0.55, metalness: 0.35 });
  const hangarDoorMat = new THREE.MeshStandardMaterial({ color: 0x24313d, roughness: 0.8 });

  const hangarCount = rwy.type === 'airfield' ? 3 : 1;
  for (let i = 0; i < hangarCount; i++) {
    const hGroup = new THREE.Group();
    hGroup.position.set(-60 + i * 44, 0, -halfW - 44);
    const body = new THREE.Mesh(new THREE.BoxGeometry(30, 11, 22), hangarWallMat);
    body.position.y = 5.5;
    body.castShadow = true;
    body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 11.4, 30.8, 12, 1, false, 0, Math.PI), hangarRoofMat);
    roof.rotation.z = Math.PI / 2;
    roof.position.y = 11;
    roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(22, 8.2, 0.8), hangarDoorMat);
    door.position.set(0, 4.1, 11.1);
    hGroup.add(body, roof, door);
    group.add(hGroup);
  }

  // ATC Control Tower with glass observation deck and spinning radar dish
  const tower = new THREE.Group();
  tower.position.set(78, 0, -halfW - 30);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(9, 24, 9), hangarWallMat);
  shaft.position.y = 12;
  shaft.castShadow = true;
  const cab = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 6.2, 6.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x3892b5, roughness: 0.15, metalness: 0.65, emissive: 0x164b63, emissiveIntensity: 0.45 }),
  );
  cab.position.y = 26.8;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 8.8, 1.4, 8), hangarRoofMat);
  cap.position.y = 30.6;
  const radarMast = new THREE.Group();
  radarMast.position.y = 32.8;
  const radarDish = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.3, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xf0f4f8, metalness: 0.5 }),
  );
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff9f38 }));
  beacon.position.y = 2.1;
  radarMast.add(radarDish, beacon);
  tower.add(shaft, cab, cap, radarMast);
  group.add(tower);

  // Orange-and-white animated windsock
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9, 8), hangarWallMat);
  pole.position.set(-halfL + 95, 4.5, -halfW - 10);
  const sock = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 5.2, 10, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xff6229, side: THREE.DoubleSide, roughness: 0.75 }),
  );
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(-halfL + 97.6, 8.6, -halfW - 10);
  group.add(pole, sock);

  animatedList.push((dt, t, aircraftState) => {
    radarMast.rotation.y += dt * 1.45;
    sock.rotation.y = Math.sin(t * 2.5) * 0.22;

    // Live PAPI approach color logic relative to runway glideslope
    if (aircraftState && rwy.id === 'solstice-09') {
      const dist = Math.max(40, (rwy.centerX - halfL + 42) - aircraftState.position.x);
      const altAbove = aircraftState.position.y - rwy.elevation;
      const slopeDeg = Math.atan2(altAbove, dist) * UNITS.RAD_TO_DEG;
      const thresholds = [2.8, 3.8, 4.9, 6.1];
      for (let i = 0; i < 4; i++) {
        papiLamps[i].color.setHex(slopeDeg > thresholds[i] ? 0xffffff : 0xff3b3b);
      }
    }
  });

  return group;
}

/**
 * Builds the CVN-42 Tidebreaker aircraft carrier with angled flight deck, island superstructure, radar mast, optical meatball, and ocean wake.
 */
export function buildAircraftCarrier(rwy, animatedList) {
  const group = new THREE.Group();
  group.name = 'Carrier_CVN42';
  group.position.set(rwy.centerX, 0, rwy.centerZ);

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x6f7f8f, roughness: 0.55, metalness: 0.35 });
  const lightSteelMat = new THREE.MeshStandardMaterial({ color: 0x8d9dad, roughness: 0.5, metalness: 0.3 });
  const darkHullMat = new THREE.MeshStandardMaterial({ color: 0x8f332c, roughness: 0.72 });
  const deckTex = createCarrierDeckTexture();
  const deckMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.76, metalness: 0.14 });

  // Lower hull + waterline red stripe
  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(36, 15, 224), hullMat);
  lowerHull.position.y = 7.5;
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(36.8, 3.2, 225), darkHullMat);
  redStripe.position.y = 1.6;
  group.add(lowerHull, redStripe);

  // Tapered bow wedge
  const bow = new THREE.Mesh(new THREE.ConeGeometry(24, 34, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(0.95, 1, 0.62);
  bow.position.set(0, 8.2, -124);
  group.add(bow);

  // Flight deck overhang
  const deck = new THREE.Mesh(new THREE.BoxGeometry(rwy.width, 2.2, rwy.length), deckMat);
  deck.position.y = rwy.elevation - 1.1;
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  // Multi-tier Starboard Island Superstructure with glowing bridge windows, "42" billboard, radar mast, and safety railings
  const island = new THREE.Group();
  island.position.set(rwy.width * 0.5 - 6.2, rwy.elevation, -26);

  const lowerTier = new THREE.Mesh(new THREE.BoxGeometry(10.5, 11.5, 40), hullMat);
  lowerTier.position.y = 5.75;
  lowerTier.castShadow = true;
  const upperTier = new THREE.Mesh(new THREE.BoxGeometry(9.2, 9.5, 26), lightSteelMat);
  upperTier.position.set(0.2, 16.0, -3);
  upperTier.castShadow = true;

  // Warm backlit flight control & navigation bridge windows facing deck and bow
  const bridgeWindowMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const priFlyGlass = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.6, 14), bridgeWindowMat);
  priFlyGlass.position.set(-0.2, 17.8, -4);
  const lowerBridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.0, 12), new THREE.MeshBasicMaterial({ color: 0x72d6ff }));
  lowerBridgeGlass.position.set(-0.2, 10.2, -8);

  // Painted "42" illuminated hull number plaque facing the flight deck
  const numCanvas = document.createElement('canvas');
  numCanvas.width = 128;
  numCanvas.height = 128;
  const nCtx = numCanvas.getContext('2d');
  nCtx.fillStyle = '#334252';
  nCtx.fillRect(0, 0, 128, 128);
  nCtx.strokeStyle = '#ffaa3b';
  nCtx.lineWidth = 6;
  nCtx.strokeRect(6, 6, 116, 116);
  nCtx.fillStyle = '#ffffff';
  nCtx.font = 'bold 72px sans-serif';
  nCtx.textAlign = 'center';
  nCtx.textBaseline = 'middle';
  nCtx.fillText('42', 64, 68);
  const numTex = new THREE.CanvasTexture(numCanvas);
  numTex.colorSpace = THREE.SRGBColorSpace;
  const numBoard = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ map: numTex }));
  numBoard.rotation.y = -Math.PI / 2;
  numBoard.position.set(-5.35, 6.2, 7);

  const funnel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 6.0, 10), new THREE.MeshStandardMaterial({ color: 0x3b4754, roughness: 0.7 }));
  funnel.position.set(0.4, 23.0, 6);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.45, 18, 8), lightSteelMat);
  mast.position.set(0, 29.5, -5);
  const crossYard = new THREE.Mesh(new THREE.BoxGeometry(11, 0.7, 0.7), lightSteelMat);
  crossYard.position.set(0, 32, -5);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.5, 1.2), new THREE.MeshStandardMaterial({ color: 0xf0f4f8 }));
  radarBar.position.set(0, 36.2, -5);
  const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff5240 }));
  topBeacon.position.set(0, 39.2, -5);

  island.add(lowerTier, upperTier, priFlyGlass, lowerBridgeGlass, numBoard, funnel, mast, crossYard, radarBar, topBeacon);
  group.add(island);

  // Optical Landing System ("Meatball") + Glowing Deck Edge Lights
  const lampGeo = new THREE.SphereGeometry(0.6, 8, 8);
  const deckWhite = new THREE.MeshBasicMaterial({ color: 0xffe8b0 });
  const deckAmber = new THREE.MeshBasicMaterial({ color: 0xff9a2e });
  const deckGreen = new THREE.MeshBasicMaterial({ color: 0x45ff90 });

  for (let z = -118; z <= 118; z += 26) {
    const portL = new THREE.Mesh(lampGeo, deckWhite);
    portL.position.set(-rwy.width * 0.5 + 1.2, rwy.elevation + 0.5, z);
    const stbdL = new THREE.Mesh(lampGeo, deckAmber);
    stbdL.position.set(rwy.width * 0.5 - 1.2, rwy.elevation + 0.5, z);
    group.add(portL, stbdL);
  }
  const meatball = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 10), deckAmber);
  meatball.position.set(-rwy.width * 0.5 - 1.4, rwy.elevation + 3.2, 42);
  const datumLeft = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 0.7), deckGreen);
  datumLeft.position.set(-rwy.width * 0.5 - 4.4, rwy.elevation + 3.2, 42);
  const datumRight = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 0.7), deckGreen);
  datumRight.position.set(-rwy.width * 0.5 + 1.6, rwy.elevation + 3.2, 42);
  group.add(meatball, datumLeft, datumRight);

  // White foaming sea wake trailing astern
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.42, depthWrite: false });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(34, 175), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.45, 205);
  group.add(wake);

  animatedList.push((dt, t) => {
    radarBar.rotation.y += dt * 1.9;
    wakeMat.opacity = 0.34 + Math.sin(t * 2.4) * 0.08;
  });

  return group;
}

/**
 * Builds the iconic volcanic basalt Sea Arch in open turquoise ocean southeast of Solstice Island for fly-throughs.
 */
export function buildStoneArch() {
  const group = new THREE.Group();
  group.name = 'BasaltSeaArch';
  group.position.set(810, 0, 250);
  group.rotation.y = 0.42;

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x4d4b52, roughness: 0.92, flatShading: true });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4a7545, roughness: 0.88, flatShading: true });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(66, 13, 9, 18, Math.PI), rockMat);
  arch.position.y = 6;
  arch.scale.set(1.08, 1.12, 1.32);
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);

  const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(14, 24, 38, 8), rockMat);
  leftPillar.position.set(-70, 8, 0);
  const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(15, 25, 40, 8), rockMat);
  rightPillar.position.set(70, 8, 0);
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(18, 1), mossMat);
  crown.scale.set(2.2, 0.55, 1.1);
  crown.position.set(0, 82, 0);

  group.add(leftPillar, rightPillar, crown);
  return group;
}

/**
 * Builds the Cape Beacon striped coastal lighthouse with a rotating golden beacon beam.
 */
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
    const rBot = 6.2 - i * 0.55;
    const rTop = 5.65 - i * 0.55;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 7.2, 14), i % 2 === 0 ? whiteMat : redMat);
    band.position.y = 3.6 + i * 7.2;
    band.castShadow = true;
    group.add(band);
  }

  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 5.2, 12),
    new THREE.MeshBasicMaterial({ color: 0xffea99 }),
  );
  lantern.position.y = 38.6;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.5, 12), darkMat);
  roof.position.y = 43.2;

  const beamPivot = new THREE.Group();
  beamPivot.position.y = 38.6;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe494,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam1 = new THREE.Mesh(new THREE.ConeGeometry(16, 130, 12, 1, true), beamMat);
  beam1.rotation.z = Math.PI / 2;
  beam1.position.x = 65;
  const beam2 = beam1.clone();
  beam2.rotation.z = -Math.PI / 2;
  beam2.position.x = -65;
  beamPivot.add(beam1, beam2);

  group.add(lantern, roof, beamPivot);
  animatedList.push((dt) => {
    beamPivot.rotation.y += dt * 0.72;
  });

  return group;
}

/**
 * Builds coastal cottages, wooden harbor pier, and spinning offshore wind turbines for crisp visual scale.
 */
export function buildCoastalVillageAndTurbines(animatedList) {
  const group = new THREE.Group();
  group.name = 'CoastalVillageAndTurbines';

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf0e7d8, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc95a38, roughness: 0.72 });
  const roofAltMat = new THREE.MeshStandardMaterial({ color: 0x3b6c8c, roughness: 0.72 });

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
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 6.2, d), wallMat);
    b.position.y = 3.1;
    b.castShadow = true;
    const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 4.2, 4), idx % 3 === 0 ? roofAltMat : roofMat);
    r.rotation.y = Math.PI / 4;
    r.position.y = 8.2;
    h.add(b, r);
    group.add(h);
  });

  // Offshore wind farm along the western channel
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f5, roughness: 0.45, metalness: 0.15 });
  const rotorList = [];
  const turbineSpots = [
    [-520, -180], [-610, -340], [-460, -470], [-740, -120],
  ];
  for (const [tx, tz] of turbineSpots) {
    const tGroup = new THREE.Group();
    const ty = Math.max(0, sampleTerrainHeight(tx, tz));
    tGroup.position.set(tx, ty, tz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 62, 10), poleMat);
    mast.position.y = 31;
    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 8.5), poleMat);
    nacelle.position.set(0, 62, 0);
    const hub = new THREE.Group();
    hub.position.set(0, 62, 4.6);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.2, 24, 0.35), poleMat);
      blade.position.y = 12;
      const pivot = new THREE.Group();
      pivot.rotation.z = (b * Math.PI * 2) / 3;
      pivot.add(blade);
      hub.add(pivot);
    }
    tGroup.add(mast, nacelle, hub);
    group.add(tGroup);
    rotorList.push(hub);
  }

  animatedList.push((dt) => {
    for (const hub of rotorList) hub.rotation.z -= dt * 1.1;
  });

  return group;
}

/**
 * Populates Solstice Island, Caldera foothills, and the Alpine Fjord slopes with instanced stylized pine trees.
 */
export function buildAlpineForest() {
  const maxTrees = 520;
  const matrices = [];
  const dummy = new THREE.Object3D();

  let seed = 9001;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };

  for (let i = 0; i < 2400 && matrices.length < maxTrees; i++) {
    const x = (rand() - 0.5) * 3800;
    const z = -2250 + rand() * 3200;
    const y = sampleTerrainHeight(x, z);
    if (y < 9 || y > 165) continue;

    // Keep runways clear of trees
    let nearRunway = false;
    for (const rwy of RUNWAYS) {
      if (rwy.type === 'carrier') continue;
      if (Math.abs(x - rwy.centerX) < rwy.length * 0.5 + 85 && Math.abs(z - rwy.centerZ) < rwy.width * 0.5 + 95) {
        nearRunway = true;
        break;
      }
    }
    if (nearRunway) continue;

    const scale = 0.8 + rand() * 0.95;
    dummy.position.set(x, y - 0.8, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale * (0.9 + rand() * 0.35), scale);
    dummy.updateMatrix();
    matrices.push(dummy.matrix.clone());
  }

  const coneGeo = new THREE.ConeGeometry(4.4, 15.5, 6);
  coneGeo.translate(0, 9.2, 0);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x264c34, roughness: 0.9, flatShading: true });
  const trees = new THREE.InstancedMesh(coneGeo, foliageMat, matrices.length);
  trees.name = 'ArchipelagoPineForest';
  trees.castShadow = true;
  trees.receiveShadow = true;
  matrices.forEach((m, idx) => trees.setMatrixAt(idx, m));
  trees.instanceMatrix.needsUpdate = true;

  return trees;
}

/**
 * Assembles every landmark in the archipelago and returns an update callback for animated beacons, radars, and PAPI lamps.
 */
export function buildWorldLandmarks(scene) {
  const root = new THREE.Group();
  root.name = 'WorldLandmarks';
  const animated = [];

  for (const rwy of RUNWAYS) {
    if (rwy.type === 'carrier') {
      root.add(buildAircraftCarrier(rwy, animated));
    } else {
      root.add(buildRunwayComplex(rwy, animated));
    }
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
