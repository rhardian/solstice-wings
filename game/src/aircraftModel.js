// Sculpted 3D Kestrel Mk-V / Shearwater F-9 / Albatross C-12 aircraft builder:
// lofted chined fuselage, swept LERX, caret air intakes, underwing missiles on pylons,
// volumetric shock-diamond afterburner plasma, retractable gear/tailhook, and contoured 3D cockpit.

import * as THREE from 'three';
import { buildMechanicalCockpit } from './cockpitInterior.js';
import { FLAP_MODES } from './config.js';

export function createAirframeTextures(primaryHex = '#f3f1eb', accentHex = '#e64820', callsign = 'SW-05') {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas'); cb.width = cb.height = 512;
  const ctxB = cb.getContext('2d');

  ctx.fillStyle = primaryHex; ctx.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#848484'; ctxB.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(18,28,38,0.035)';
    ctx.fillRect(0, y, 512, 2);
  }
  const soot = ctx.createLinearGradient(0, 350, 0, 512);
  soot.addColorStop(0, 'rgba(16,20,26,0)'); soot.addColorStop(1, 'rgba(16,20,26,0.30)');
  ctx.fillStyle = soot; ctx.fillRect(0, 350, 512, 162);

  ctx.strokeStyle = 'rgba(26,36,48,0.34)'; ctx.lineWidth = 2;
  ctxB.strokeStyle = '#363636'; ctxB.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    ctxB.beginPath(); ctxB.moveTo(i, 0); ctxB.lineTo(i, 512); ctxB.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, i); ctxB.lineTo(512, i); ctxB.stroke();
  }
  ctx.fillStyle = 'rgba(22,30,40,0.44)'; ctxB.fillStyle = '#c8c8c8';
  for (let x = 8; x < 512; x += 16) {
    for (let y = 64; y < 512; y += 64) {
      ctx.fillRect(x, y - 4, 2, 2); ctx.fillRect(x, y + 3, 2, 2);
      ctxB.fillRect(x, y - 4, 2, 2); ctxB.fillRect(x, y + 3, 2, 2);
    }
  }

  ctx.fillStyle = accentHex; ctx.fillRect(0, 198, 512, 56);
  ctx.fillStyle = '#192330'; ctx.fillRect(0, 254, 512, 16);
  ctx.fillStyle = '#ffb340'; ctx.fillRect(0, 186, 512, 12);

  ctx.beginPath(); ctx.arc(412, 114, 32, 0, Math.PI * 2); ctx.fillStyle = '#1b3147'; ctx.fill();
  ctx.beginPath(); ctx.arc(412, 114, 20, 0, Math.PI * 2); ctx.fillStyle = '#f5f3ec'; ctx.fill();
  ctx.beginPath(); ctx.arc(412, 114, 11, 0, Math.PI * 2); ctx.fillStyle = accentHex; ctx.fill();
  ctx.fillStyle = '#192330'; ctx.font = 'bold 28px monospace';
  ctx.fillText(callsign, 44, 150);

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(cb); bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

function createAfterburnerGlowTexture() {
  const s = 128; const c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 3, 64, 64, 60);
  g.addColorStop(0, 'rgba(220,250,255,1)');
  g.addColorStop(0.28, 'rgba(255,185,75,0.92)');
  g.addColorStop(0.62, 'rgba(255,95,28,0.40)');
  g.addColorStop(1, 'rgba(255,60,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Builds a sleek lofted chined aerospace fuselage (sharp lateral chines, flattened belly, raised spine).
 */
function buildChinedFuselageGeometry() {
  const stations = [
    { z: -5.65, rx: 0.02, ry: 0.02, y: -0.08, chine: 0.0 },
    { z: -5.15, rx: 0.28, ry: 0.22, y: -0.05, chine: 0.16 },
    { z: -4.15, rx: 0.64, ry: 0.48, y: 0.00, chine: 0.24 },
    { z: -2.65, rx: 0.90, ry: 0.68, y: 0.05, chine: 0.28 },
    { z: -0.85, rx: 1.04, ry: 0.78, y: 0.06, chine: 0.22 },
    { z: 1.35, rx: 1.02, ry: 0.76, y: 0.06, chine: 0.18 },
    { z: 3.65, rx: 0.84, ry: 0.66, y: 0.05, chine: 0.14 },
    { z: 5.55, rx: 0.64, ry: 0.54, y: 0.04, chine: 0.08 },
    { z: 6.95, rx: 0.50, ry: 0.48, y: 0.02, chine: 0.02 },
  ];
  const radial = 24;
  const verts = []; const uvs = []; const indices = [];

  stations.forEach((st, si) => {
    const v = si / (stations.length - 1);
    for (let ri = 0; ri <= radial; ri++) {
      const u = ri / radial;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a); const sa = Math.sin(a);
      // Lateral chine pinch + flattened ventral belly
      const chineBoost = 1 + st.chine * Math.pow(Math.abs(ca), 3);
      const bellyFlat = sa < 0 ? 0.78 : 1.04;
      verts.push(ca * st.rx * chineBoost, st.y + sa * st.ry * bellyFlat, st.z);
      uvs.push(u, v);
    }
  });

  const row = radial + 1;
  for (let si = 0; si < stations.length - 1; si++) {
    for (let ri = 0; ri < radial; ri++) {
      const a = si * row + ri; const b = a + 1;
      const c = a + row; const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSweptWingGeometry(span, rootChord, tipChord, sweepBack) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -rootChord * 0.5);
  shape.lineTo(span, -tipChord * 0.5 + sweepBack);
  shape.lineTo(span, tipChord * 0.5 + sweepBack);
  shape.lineTo(0, rootChord * 0.5);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.08, bevelSegments: 2 });
  geo.rotateX(Math.PI / 2);
  return geo;
}

function buildSweptTailFinGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(1.88, 0); shape.lineTo(2.12, 1.96); shape.lineTo(0.96, 2.04); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.038, bevelSegments: 2 });
  geo.rotateY(-Math.PI / 2); geo.translate(0.045, 0, -0.85);
  return geo;
}

export function buildKestrelAircraft(scene) {
  const root = new THREE.Group();
  root.name = 'KestrelMkV';

  const texSet = createAirframeTextures('#f3f1eb', '#e64820', 'SW-05');
  const bodyMat = new THREE.MeshStandardMaterial({ map: texSet.map, bumpMap: texSet.bumpMap, bumpScale: 0.035, roughness: 0.28, metalness: 0.42 });
  const wingTexMat = new THREE.MeshStandardMaterial({ map: texSet.map, bumpMap: texSet.bumpMap, bumpScale: 0.03, roughness: 0.30, metalness: 0.35 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf3f1eb, roughness: 0.30, metalness: 0.30 });
  const vermilionMat = new THREE.MeshStandardMaterial({ color: 0xe64820, roughness: 0.32, metalness: 0.28 });
  const charcoalMat = new THREE.MeshStandardMaterial({ color: 0x1e2a38, roughness: 0.42, metalness: 0.58 });
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x8d9fae, roughness: 0.22, metalness: 0.86 });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x92e5ff, roughness: 0.06, metalness: 0.24, transparent: true, opacity: 0.38, side: THREE.DoubleSide,
  });

  const exteriorGroup = new THREE.Group();
  const mainFuse = new THREE.Mesh(buildChinedFuselageGeometry(), bodyMat);
  mainFuse.castShadow = true; mainFuse.receiveShadow = true;

  // Swept LERX strakes + angled Caret Air Intakes with splitter plates & recessed fan faces
  const lerxShape = new THREE.Shape();
  lerxShape.moveTo(0, -2.85); lerxShape.lineTo(0.85, -0.85); lerxShape.lineTo(0.85, 0.45); lerxShape.lineTo(0, 0.45); lerxShape.closePath();
  const lerxRGeo = new THREE.ExtrudeGeometry(lerxShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 1 });
  lerxRGeo.rotateX(Math.PI / 2);
  const lerxLGeo = lerxRGeo.clone(); lerxLGeo.scale(-1, 1, 1);

  for (const side of [-1, 1]) {
    const lerx = new THREE.Mesh(side > 0 ? lerxRGeo : lerxLGeo, creamMat);
    lerx.position.set(side * 0.78, 0.14, 0); lerx.castShadow = true;
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 3.85), creamMat);
    intake.position.set(side * 1.02, -0.10, -0.15); intake.rotation.z = side * 0.14; intake.castShadow = true;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.36), vermilionMat);
    lip.position.set(side * 1.02, -0.10, -2.08); lip.rotation.z = side * 0.14;
    const fan = new THREE.Mesh(new THREE.CircleGeometry(0.24, 12), charcoalMat);
    fan.position.set(side * 1.02, -0.10, -2.27); fan.rotation.y = Math.PI;
    // Twin nose cannon barrels embedded in forward chines
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 6), titaniumMat);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(side * 0.44, -0.06, -4.45);
    exteriorGroup.add(lerx, intake, lip, fan, barrel);
  }

  const dropTank = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 2.45, 6, 12), titaniumMat);
  dropTank.rotation.x = Math.PI / 2; dropTank.position.set(0, -0.92, -0.25);
  const tankPylon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.30, 1.35), charcoalMat); tankPylon.position.set(0, -0.70, -0.25);
  const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 4.25), vermilionMat); dorsalSpine.position.set(0, 0.80, 2.45); dorsalSpine.rotation.x = -0.07;
  const vhfBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.32), charcoalMat); vhfBlade.position.set(0, 1.18, 2.75); vhfBlade.rotation.x = -0.32;
  const antiGlare = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.10, 2.25), charcoalMat); antiGlare.position.set(0, 0.60, -3.25); antiGlare.rotation.x = 0.14;

  // Framed two-piece bubble canopy + ejection seat headrest + glowing HUD lens + pilot helmet
  const canopyBubble = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), canopyGlassMat);
  canopyBubble.scale.set(0.94, 0.96, 2.42); canopyBubble.position.set(0, 0.74, -0.98);
  const canopyFrame = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.042, 8, 20, Math.PI), charcoalMat); canopyFrame.position.set(0, 0.82, -1.58);
  const seatHead = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.22), charcoalMat); seatHead.position.set(0, 1.02, -0.52);
  const extHudGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.24), new THREE.MeshBasicMaterial({ color: 0x62ffad, transparent: true, opacity: 0.82, side: THREE.DoubleSide }));
  extHudGlow.position.set(0, 0.96, -1.82);
  const pilotHead = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), creamMat); pilotHead.position.set(0, 1.06, -0.84);
  const pilotVisor = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), charcoalMat); pilotVisor.position.set(0, 1.06, -0.94);
  exteriorGroup.add(mainFuse, dropTank, tankPylon, dorsalSpine, vhfBlade, antiGlare, canopyBubble, canopyFrame, seatHead, extHudGlow, pilotHead, pilotVisor);
  root.add(exteriorGroup);

  // Front Turboprop Spinner + 3 Scimitar Blades + Motion Blur Disc
  const propGroup = new THREE.Group(); propGroup.position.set(0, -0.08, -5.66);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.84, 14), vermilionMat);
  spinner.rotation.x = -Math.PI / 2; spinner.position.z = -0.34; propGroup.add(spinner);
  const bladeGeo = new THREE.BoxGeometry(0.16, 1.38, 0.045);
  for (let i = 0; i < 3; i++) {
    const pv = new THREE.Group(); pv.rotation.z = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(bladeGeo, charcoalMat); blade.position.y = 0.72; blade.rotation.y = 0.28;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd24d })); tip.position.y = 1.34;
    pv.add(blade, tip); propGroup.add(pv);
  }
  const propDisc = new THREE.Mesh(new THREE.CircleGeometry(1.42, 24), new THREE.MeshBasicMaterial({ color: 0xdde8f2, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false }));
  propGroup.add(propDisc); root.add(propGroup);

  // Segmented Multi-Petal Titanium Nozzle + Volumetric Shock-Diamond Afterburner Plume (NO flat solid cone!)
  const nozzleOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.39, 1.08, 12, 1, true), titaniumMat);
  nozzleOuter.rotation.x = Math.PI / 2; nozzleOuter.position.set(0, 0.02, 7.22);
  const nozzleCollar = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.05, 8, 16), charcoalMat); nozzleCollar.position.set(0, 0.02, 6.82);
  const turbineGlow = new THREE.Mesh(new THREE.CircleGeometry(0.35, 16), new THREE.MeshBasicMaterial({ color: 0xffb85c }));
  turbineGlow.position.set(0, 0.02, 7.52);

  const abGroup = new THREE.Group(); abGroup.position.set(0, 0.02, 7.68);
  const abTex = createAfterburnerGlowTexture();
  const abHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: abTex, color: 0xffa84c, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false }));
  abHalo.scale.set(1.65, 1.65, 1); abHalo.position.z = 0.35;
  const shockDiscs = [];
  for (let d = 0; d < 3; d++) {
    const sd = new THREE.Sprite(new THREE.SpriteMaterial({ map: abTex, color: d === 0 ? 0xa8f4ff : 0xff9a38, transparent: true, opacity: 0.85 - d * 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    sd.position.z = 0.25 + d * 0.62;
    const sc = 0.95 - d * 0.22; sd.scale.set(sc, sc, 1);
    abGroup.add(sd); shockDiscs.push(sd);
  }
  abGroup.add(abHalo);

  // Retractable Carrier Arresting Tailhook
  const tailhookPivot = new THREE.Group(); tailhookPivot.position.set(0, -0.42, 4.95);
  const hookArm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.55, 8), charcoalMat);
  hookArm.rotation.x = Math.PI / 2; hookArm.position.z = 1.28;
  const hookTip = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 10, Math.PI * 1.35), new THREE.MeshStandardMaterial({ color: 0xffc842, metalness: 0.65 }));
  hookTip.rotation.y = Math.PI / 2; hookTip.position.set(0, -0.08, 2.58);
  tailhookPivot.add(hookArm, hookTip);
  root.add(nozzleOuter, nozzleCollar, turbineGlow, abGroup, tailhookPivot);

  // Swept Tapered Wings + Underwing Pylons & Air-to-Air Missiles + Wingtip Rails & Nav Strobes
  const rightWingGeo = buildSweptWingGeometry(6.1, 2.58, 1.12, 1.12);
  const leftWingGeo = rightWingGeo.clone(); leftWingGeo.scale(-1, 1, 1);

  const buildWingSide = (side) => {
    const wSide = new THREE.Group();
    const wingMesh = new THREE.Mesh(side > 0 ? rightWingGeo : leftWingGeo, wingTexMat);
    wingMesh.position.set(side * 0.68, 0.04, -0.30); wingMesh.rotation.z = side * 0.04;
    wingMesh.castShadow = true; wingMesh.receiveShadow = true;

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.18, 0.50), vermilionMat);
    stripe.position.set(side * 4.55, 0.14, 0.28); stripe.rotation.z = side * 0.04; stripe.rotation.y = -side * 0.17;

    // Underwing hardpoint pylon + sleek AIM missile
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.34, 1.25), charcoalMat); pylon.position.set(side * 3.45, -0.18, 0.28);
    const mslBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.35, 10), creamMat);
    mslBody.rotation.x = Math.PI / 2; mslBody.position.set(side * 3.45, -0.40, 0.15);
    const mslNose = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.38, 10), charcoalMat);
    mslNose.rotation.x = -Math.PI / 2; mslNose.position.set(side * 3.45, -0.40, -1.21);
    const mslFin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.34), vermilionMat); mslFin.position.set(side * 3.45, -0.40, 1.05);

    // Wingtip launcher rail + pitot + nav strobe
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 2.35), charcoalMat); rail.position.set(side * 6.84, 0.27, 0.65);
    const railTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 8), vermilionMat);
    railTip.rotation.x = -Math.PI / 2; railTip.position.set(side * 6.84, 0.27, -0.74);

    const navColor = side < 0 ? 0xff3b3b : 0x3bff7a;
    const navBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: navColor }));
    navBulb.position.set(side * 6.96, 0.29, -0.32);
    const navHalo = new THREE.Mesh(new THREE.SphereGeometry(0.44, 10, 10), new THREE.MeshBasicMaterial({ color: navColor, transparent: true, opacity: 0.45, depthWrite: false }));
    navHalo.position.copy(navBulb.position);

    const flapPivot = new THREE.Group(); flapPivot.position.set(side * 2.25, 0.03, 0.80); flapPivot.rotation.set(0, -side * 0.06, side * 0.04);
    const flapMesh = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.075, 0.42), vermilionMat); flapMesh.position.z = 0.21; flapPivot.add(flapMesh);

    const aileronPivot = new THREE.Group(); aileronPivot.position.set(side * 4.85, 0.14, 1.02); aileronPivot.rotation.set(0, -side * 0.06, side * 0.04);
    const aileronMesh = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.075, 0.36), vermilionMat); aileronMesh.position.z = 0.18; aileronPivot.add(aileronMesh);

    wSide.add(wingMesh, stripe, pylon, mslBody, mslNose, mslFin, rail, railTip, navBulb, navHalo, flapPivot, aileronPivot);
    return { group: wSide, flapPivot, aileronPivot, navHalo };
  };
  const portWing = buildWingSide(-1); const stbdWing = buildWingSide(1);
  root.add(portWing.group, stbdWing.group);

  // Dorsal Airbrake + Tailplane + Twin Canted Stabilizers
  const airbrakePivot = new THREE.Group(); airbrakePivot.position.set(0, 0.88, 1.85);
  const airbrakePlate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.075, 1.15), charcoalMat); airbrakePlate.position.z = 0.56;
  airbrakePivot.add(airbrakePlate); root.add(airbrakePivot);

  const hStabRGeo = buildSweptWingGeometry(2.45, 1.28, 0.60, 0.52);
  const hStabLGeo = hStabRGeo.clone(); hStabLGeo.scale(-1, 1, 1);
  const hStabR = new THREE.Mesh(hStabRGeo, creamMat); hStabR.position.set(0.32, 0.26, 5.50); hStabR.castShadow = true;
  const hStabL = new THREE.Mesh(hStabLGeo, creamMat); hStabL.position.set(-0.32, 0.26, 5.50); hStabL.castShadow = true;
  const elevatorPivot = new THREE.Group(); elevatorPivot.position.set(0, 0.26, 6.32);
  const elevatorMesh = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 0.38), vermilionMat); elevatorMesh.position.z = 0.19;
  elevatorPivot.add(elevatorMesh);

  const tailFinGeo = buildSweptTailFinGeometry();
  const rudders = [];
  for (const side of [-1, 1]) {
    const fin = new THREE.Group(); fin.position.set(side * 1.16, 0.34, 5.38); fin.rotation.z = -side * 0.26;
    const finMesh = new THREE.Mesh(tailFinGeo, vermilionMat); finMesh.castShadow = true;
    const rudderPivot = new THREE.Group(); rudderPivot.position.set(0, 0.96, 1.06);
    const rudderBlade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.64, 0.40), creamMat); rudderBlade.position.z = 0.20;
    rudderPivot.add(rudderBlade); fin.add(finMesh, rudderPivot); root.add(fin); rudders.push(rudderPivot);
  }
  root.add(hStabR, hStabL, elevatorPivot);

  const cockpit = buildMechanicalCockpit({ creamMat, vermilionMat, charcoalMat, titaniumMat });
  root.add(cockpit.rig);

  // Retractable Tricycle Landing Gear with bay doors & nose taxi headlight
  const gearGroup = new THREE.Group();
  const buildGearLeg = (x, z, height, hasLamp = false) => {
    const pv = new THREE.Group(); pv.position.set(x, -0.50, z);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, height, 8), titaniumMat); strut.position.y = -height * 0.5;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.48), creamMat); door.position.set(x >= 0 ? 0.16 : -0.16, -0.3, 0);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14), charcoalMat); wheel.rotation.z = Math.PI / 2; wheel.position.y = -height;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 10), creamMat); hub.rotation.z = Math.PI / 2; hub.position.y = -height;
    pv.add(strut, door, wheel, hub);
    if (hasLamp) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff5d4 }));
      lamp.position.set(0, -height * 0.45, -0.16); pv.add(lamp);
    }
    return pv;
  };
  const noseGear = buildGearLeg(0, -3.28, 1.22, true);
  const leftGear = buildGearLeg(-1.62, 0.25, 1.22);
  const rightGear = buildGearLeg(1.62, 0.25, 1.22);
  gearGroup.add(noseGear, leftGear, rightGear);
  root.add(gearGroup);
  scene.add(root);

  let panelAccum = 0;

  function applyAirframeVariant(variant) {
    const t = createAirframeTextures(variant.primaryHex, variant.accentHex, variant.callsign);
    bodyMat.map = t.map; bodyMat.bumpMap = t.bumpMap; bodyMat.needsUpdate = true;
    wingTexMat.map = t.map; wingTexMat.bumpMap = t.bumpMap; wingTexMat.needsUpdate = true;
    creamMat.color.set(variant.primaryHex);
    vermilionMat.color.set(variant.accentHex);
    propGroup.visible = variant.hasPropeller;
    portWing.group.scale.x = variant.wingSpanScale;
    stbdWing.group.scale.x = variant.wingSpanScale;
  }

  function updateAircraftAnimations(state, dt, timeSec, isCockpitView, missionProgress = null) {
    root.position.copy(state.position);
    root.quaternion.copy(state.quaternion);
    exteriorGroup.visible = !isCockpitView;
    cockpit.rig.visible = isCockpitView;

    propGroup.rotation.z = state.propAngle;
    propDisc.material.opacity = state.engineAlive ? 0.1 + state.throttle * 0.16 : 0.03;

    const burn = state.engineAlive ? state.throttle : 0;
    const flicker = 0.90 + Math.sin(timeSec * 46) * 0.10;
    abGroup.visible = burn > 0.16 && !isCockpitView;
    turbineGlow.visible = burn > 0.05;
    abHalo.scale.setScalar((0.95 + burn * 1.15) * flicker);
    abHalo.material.opacity = Math.min(0.95, 0.25 + burn * 0.72);
    shockDiscs.forEach((sd, i) => {
      sd.visible = burn > 0.35 + i * 0.18;
      sd.position.z = (0.20 + i * (0.42 + burn * 0.38)) * flicker;
    });

    const flapAngle = FLAP_MODES[state.flapIndex].angleRad;
    portWing.flapPivot.rotation.x = -flapAngle; stbdWing.flapPivot.rotation.x = -flapAngle;
    portWing.aileronPivot.rotation.x = state.aileronDeflect * 0.45; stbdWing.aileronPivot.rotation.x = -state.aileronDeflect * 0.45;
    elevatorPivot.rotation.x = -state.elevatorDeflect * 0.42;
    for (const r of rudders) r.rotation.y = state.rudderDeflect * 0.42;
    airbrakePivot.rotation.x = state.airbrake * 0.95;

    const retract = 1 - state.gearDeploy;
    noseGear.rotation.x = retract * 1.48; leftGear.rotation.z = -retract * 1.48; rightGear.rotation.z = retract * 1.48;
    gearGroup.visible = state.gearDeploy > 0.04;
    tailhookPivot.rotation.x = state.arrestedWire ? 0.48 : state.gearDown ? 0.38 : 0.0;

    const strobe = Math.sin(timeSec * 8.5) > 0.65 ? 0.85 : 0.36;
    portWing.navHalo.material.opacity = strobe; stbdWing.navHalo.material.opacity = strobe;

    panelAccum += dt;
    const shouldRedraw = panelAccum >= 0.05 || isCockpitView;
    if (shouldRedraw) panelAccum = 0;
    cockpit.updateCockpit(state, shouldRedraw, missionProgress);
  }

  return {
    root,
    applyAirframeVariant,
    updateAircraftAnimations,
    getWingtipWorldPositions(leftOut, rightOut) {
      leftOut.set(-6.86, 0.28, 1.38).applyMatrix4(root.matrixWorld);
      rightOut.set(6.86, 0.28, 1.38).applyMatrix4(root.matrixWorld);
    },
    getTailhookWorldPosition(out) {
      return out.set(0, -1.46, 7.22).applyMatrix4(root.matrixWorld);
    },
    getCockpitEyeWorld(posOut, lookOut, upOut) {
      posOut.set(0, 1.19, -0.76).applyMatrix4(root.matrixWorld);
      lookOut.set(0, 0.94, -16.0).applyMatrix4(root.matrixWorld);
      upOut.set(0, 1, 0).applyQuaternion(root.quaternion);
    },
  };
}
