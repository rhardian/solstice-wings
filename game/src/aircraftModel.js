// Procedural 3D Kestrel Mk-IV / Albatross C-12 / Shearwater F-9 aircraft builder:
// paired PBR livery & rivet bump map, flush swept airfoil control surfaces, wing-root fillets,
// retractable arresting tailhook, titanium exhaust petals, gear landing light, and 3D mechanical cockpit.

import * as THREE from 'three';
import { buildMechanicalCockpit } from './cockpitInterior.js';
import { FLAP_MODES } from './config.js';

export function createAirframeTextures(primaryHex = '#f2f0ea', accentHex = '#e64922', callsign = 'SW-04') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas'); cb.width = 512; cb.height = 512;
  const ctxB = cb.getContext('2d');

  ctx.fillStyle = primaryHex; ctx.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#888888'; ctxB.fillRect(0, 0, 512, 512);

  // Subtle brushed aluminum grain + aft exhaust weathering
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,30,40,0.035)';
    ctx.fillRect(0, y, 512, 2);
  }
  const soot = ctx.createLinearGradient(0, 340, 0, 512);
  soot.addColorStop(0, 'rgba(18,22,28,0)');
  soot.addColorStop(1, 'rgba(18,22,28,0.28)');
  ctx.fillStyle = soot; ctx.fillRect(0, 340, 512, 172);

  // Machined panel seams & rivet rows (synced in both albedo and bumpMap!)
  ctx.strokeStyle = 'rgba(28,38,50,0.32)'; ctx.lineWidth = 2;
  ctxB.strokeStyle = '#383838'; ctxB.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    ctxB.beginPath(); ctxB.moveTo(i, 0); ctxB.lineTo(i, 512); ctxB.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, i); ctxB.lineTo(512, i); ctxB.stroke();
  }
  ctx.fillStyle = 'rgba(24,32,42,0.42)';
  ctxB.fillStyle = '#c4c4c4';
  for (let x = 8; x < 512; x += 16) {
    for (let y = 64; y < 512; y += 64) {
      ctx.fillRect(x, y - 4, 2, 2); ctx.fillRect(x, y + 3, 2, 2);
      ctxB.fillRect(x, y - 4, 2, 2); ctxB.fillRect(x, y + 3, 2, 2);
    }
  }

  // Signature Solstice livery racing band + gold pinstripe + charcoal trim
  ctx.fillStyle = accentHex; ctx.fillRect(0, 198, 512, 58);
  ctx.fillStyle = '#1b2430'; ctx.fillRect(0, 256, 512, 16);
  ctx.fillStyle = '#ffb03b'; ctx.fillRect(0, 186, 512, 12);

  // Wing roundel + crisp upright callsign stencil
  ctx.beginPath(); ctx.arc(412, 114, 32, 0, Math.PI * 2); ctx.fillStyle = '#1d3247'; ctx.fill();
  ctx.beginPath(); ctx.arc(412, 114, 20, 0, Math.PI * 2); ctx.fillStyle = '#f4f2eb'; ctx.fill();
  ctx.beginPath(); ctx.arc(412, 114, 11, 0, Math.PI * 2); ctx.fillStyle = accentHex; ctx.fill();
  ctx.fillStyle = '#1b2430'; ctx.font = 'bold 28px monospace';
  ctx.fillText(callsign, 44, 150);

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(cb); bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

function buildSweptWingGeometry(span, rootChord, tipChord, sweepBack) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -rootChord * 0.5);
  shape.lineTo(span, -tipChord * 0.5 + sweepBack);
  shape.lineTo(span, tipChord * 0.5 + sweepBack);
  shape.lineTo(0, rootChord * 0.5);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.08, bevelSegments: 2 });
  geo.rotateX(Math.PI / 2);
  return geo;
}

function buildSweptTailFinGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(1.78, 0); shape.lineTo(1.98, 1.88); shape.lineTo(0.88, 1.98); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 2 });
  geo.rotateY(-Math.PI / 2); geo.translate(0.05, 0, -0.8);
  return geo;
}

export function buildKestrelAircraft(scene) {
  const root = new THREE.Group();
  root.name = 'KestrelMkIV';

  const texSet = createAirframeTextures('#f2f0ea', '#e64922', 'SW-04');
  const bodyMat = new THREE.MeshStandardMaterial({ map: texSet.map, bumpMap: texSet.bumpMap, bumpScale: 0.035, roughness: 0.30, metalness: 0.38 });
  const wingTexMat = new THREE.MeshStandardMaterial({ map: texSet.map, bumpMap: texSet.bumpMap, bumpScale: 0.03, roughness: 0.32, metalness: 0.32 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.32, metalness: 0.28 });
  const vermilionMat = new THREE.MeshStandardMaterial({ color: 0xe84b24, roughness: 0.34, metalness: 0.26 });
  const charcoalMat = new THREE.MeshStandardMaterial({ color: 0x222e3b, roughness: 0.44, metalness: 0.56 });
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x8a9cab, roughness: 0.24, metalness: 0.85 });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8be2ff, roughness: 0.06, metalness: 0.22, transparent: true, opacity: 0.36, side: THREE.DoubleSide,
  });

  const exteriorGroup = new THREE.Group();

  // Streamlined Lathe Fuselage
  const profile = [
    new THREE.Vector2(0.01, -5.25), new THREE.Vector2(0.32, -5.05), new THREE.Vector2(0.66, -3.95),
    new THREE.Vector2(0.88, -2.35), new THREE.Vector2(0.96, -0.65), new THREE.Vector2(0.94, 1.65),
    new THREE.Vector2(0.76, 3.85), new THREE.Vector2(0.56, 5.75), new THREE.Vector2(0.46, 6.85),
  ];
  const latheGeo = new THREE.LatheGeometry(profile, 24);
  latheGeo.rotateX(Math.PI / 2);
  const mainFuse = new THREE.Mesh(latheGeo, bodyMat);
  mainFuse.scale.set(1.0, 0.96, 1.0); mainFuse.castShadow = true; mainFuse.receiveShadow = true;

  // Sculpted intakes, wing-root fillets, walkway pads & ventral conformal fuel pod
  for (const side of [-1, 1]) {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 3.8), creamMat); intake.position.set(side * 0.96, -0.08, -0.35); intake.castShadow = true;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.60, 0.42), vermilionMat); lip.position.set(side * 0.96, -0.08, -2.25);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.14), charcoalMat); vent.position.set(side * 0.96, -0.08, -2.45);
    const fillet = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 2.7), creamMat); fillet.position.set(side * 1.15, -0.02, -0.2); fillet.rotation.z = -side * 0.16;
    const walkPad = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 1.65), charcoalMat); walkPad.position.set(side * 1.48, 0.13, -0.15);
    exteriorGroup.add(intake, lip, vent, fillet, walkPad);
  }

  const dropTank = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 2.35, 6, 12), titaniumMat);
  dropTank.rotation.x = Math.PI / 2; dropTank.position.set(0, -1.04, -0.4);
  const tankPylon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 1.4), charcoalMat); tankPylon.position.set(0, -0.82, -0.4);
  const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 4.1), vermilionMat); dorsalSpine.position.set(0, 0.84, 2.35); dorsalSpine.rotation.x = -0.08;
  const vhfBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.32), charcoalMat); vhfBlade.position.set(0, 1.24, 2.65); vhfBlade.rotation.x = -0.32;
  const antiGlare = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 2.1), charcoalMat); antiGlare.position.set(0, 0.68, -3.1); antiGlare.rotation.x = 0.16;

  // Exterior bubble canopy with interior HUD glow & pilot helmet silhouette
  const canopyBubble = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), canopyGlassMat);
  canopyBubble.scale.set(0.96, 0.98, 2.35); canopyBubble.position.set(0, 0.78, -0.95);
  const extArch = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.045, 8, 20, Math.PI), charcoalMat); extArch.position.set(0, 0.86, -1.55);
  const extHudGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.24), new THREE.MeshBasicMaterial({ color: 0x58ff9c, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
  extHudGlow.position.set(0, 0.98, -1.78);
  const pilotHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), creamMat); pilotHead.position.set(0, 1.08, -0.82);
  const pilotVisor = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), charcoalMat); pilotVisor.position.set(0, 1.08, -0.92);
  exteriorGroup.add(mainFuse, dropTank, tankPylon, dorsalSpine, vhfBlade, antiGlare, canopyBubble, extArch, extHudGlow, pilotHead, pilotVisor);
  root.add(exteriorGroup);

  // Front Propeller Hub + 3 Blades + Motion Blur Disc
  const propGroup = new THREE.Group(); propGroup.position.set(0, -0.02, -5.28);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.86, 14), vermilionMat);
  spinner.rotation.x = -Math.PI / 2; spinner.position.z = -0.35; propGroup.add(spinner);
  const bladeGeo = new THREE.BoxGeometry(0.16, 1.38, 0.05);
  for (let i = 0; i < 3; i++) {
    const pv = new THREE.Group(); pv.rotation.z = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(bladeGeo, charcoalMat); blade.position.y = 0.72; blade.rotation.y = 0.28;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.055), new THREE.MeshBasicMaterial({ color: 0xffd046 })); tip.position.y = 1.35;
    pv.add(blade, tip); propGroup.add(pv);
  }
  const propDisc = new THREE.Mesh(new THREE.CircleGeometry(1.42, 24), new THREE.MeshBasicMaterial({ color: 0xdde8f2, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  propGroup.add(propDisc); root.add(propGroup);

  // Titanium Exhaust Nozzle + Afterburner Core + Retractable Carrier Arresting Tailhook
  const nozzleOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.37, 1.02, 14, 1, true), titaniumMat); nozzleOuter.rotation.x = Math.PI / 2; nozzleOuter.position.set(0, 0.02, 7.12);
  const nozzleCollar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 16), charcoalMat); nozzleCollar.position.set(0, 0.02, 6.72);
  const nozzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), new THREE.MeshBasicMaterial({ color: 0xff9b38 })); nozzleRing.position.set(0, 0.02, 7.56);
  const glowCoreMat = new THREE.MeshBasicMaterial({ color: 0xff8a2b, transparent: true, opacity: 0.80 });
  const glowCore = new THREE.Mesh(new THREE.ConeGeometry(0.29, 1.8, 12), glowCoreMat); glowCore.rotation.x = Math.PI / 2; glowCore.position.set(0, 0.02, 8.25);
  const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.25, 10), new THREE.MeshBasicMaterial({ color: 0x8cf4ff, transparent: true, opacity: 0.90 })); innerFlame.rotation.x = Math.PI / 2; innerFlame.position.set(0, 0.02, 7.92);

  const tailhookPivot = new THREE.Group(); tailhookPivot.position.set(0, -0.45, 4.9);
  const hookArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 8), charcoalMat);
  hookArm.rotation.x = Math.PI / 2; hookArm.position.z = 1.3;
  const hookTip = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 10, Math.PI * 1.35), new THREE.MeshStandardMaterial({ color: 0xffc842, metalness: 0.6 }));
  hookTip.rotation.y = Math.PI / 2; hookTip.position.set(0, -0.08, 2.62);
  tailhookPivot.add(hookArm, hookTip);
  root.add(nozzleOuter, nozzleCollar, nozzleRing, glowCore, innerFlame, tailhookPivot);

  // Swept Tapered Wings with flush hinged flaps, ailerons, canoe fairings & nav strobes
  const rightWingGeo = buildSweptWingGeometry(6.1, 2.55, 1.15, 1.05);
  const leftWingGeo = rightWingGeo.clone(); leftWingGeo.scale(-1, 1, 1);

  const buildWingSide = (side) => {
    const wSide = new THREE.Group();
    const wingMesh = new THREE.Mesh(side > 0 ? rightWingGeo : leftWingGeo, wingTexMat);
    wingMesh.position.set(side * 0.65, 0.02, -0.35); wingMesh.rotation.z = side * 0.045;
    wingMesh.castShadow = true; wingMesh.receiveShadow = true;

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.21, 0.52), vermilionMat);
    stripe.position.set(side * 4.55, 0.14, 0.25); stripe.rotation.z = side * 0.045; stripe.rotation.y = -side * 0.16;

    for (const fx of [2.4, 4.1]) {
      const fairing = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.90, 4, 8), charcoalMat);
      fairing.rotation.x = Math.PI / 2; fairing.position.set(side * fx, -0.15, 0.52); wSide.add(fairing);
    }

    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 2.0, 6, 10), vermilionMat);
    pod.rotation.x = Math.PI / 2; pod.position.set(side * 6.82, 0.28, 0.68);
    const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.72, 6), titaniumMat);
    pitot.rotation.x = Math.PI / 2; pitot.position.set(side * 6.82, 0.28, -0.68);

    const navColor = side < 0 ? 0xff3b3b : 0x3bff7a;
    const navBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: navColor }));
    navBulb.position.set(side * 6.96, 0.30, -0.32);
    const navHalo = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 10), new THREE.MeshBasicMaterial({ color: navColor, transparent: true, opacity: 0.42, depthWrite: false }));
    navHalo.position.copy(navBulb.position);

    // Flush-hinged trailing-edge flaps & ailerons angled tightly along the wing trailing edge
    const flapPivot = new THREE.Group();
    flapPivot.position.set(side * 2.25, 0.02, 0.78);
    flapPivot.rotation.set(0, -side * 0.06, side * 0.045);
    const flapMesh = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 0.44), vermilionMat);
    flapMesh.position.z = 0.22; flapPivot.add(flapMesh);

    const aileronPivot = new THREE.Group();
    aileronPivot.position.set(side * 4.85, 0.14, 0.98);
    aileronPivot.rotation.set(0, -side * 0.06, side * 0.045);
    const aileronMesh = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.38), vermilionMat);
    aileronMesh.position.z = 0.19; aileronPivot.add(aileronMesh);

    wSide.add(wingMesh, stripe, pod, pitot, navBulb, navHalo, flapPivot, aileronPivot);
    return { group: wSide, flapPivot, aileronPivot, navHalo };
  };
  const portWing = buildWingSide(-1); const stbdWing = buildWingSide(1);
  root.add(portWing.group, stbdWing.group);

  // Dorsal Airbrake + Tailplane + Twin Canted Shark-Fin Stabilizers
  const airbrakePivot = new THREE.Group(); airbrakePivot.position.set(0, 0.92, 1.8);
  const airbrakePlate = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 1.15), charcoalMat); airbrakePlate.position.z = 0.56;
  airbrakePivot.add(airbrakePlate); root.add(airbrakePivot);

  const hStabRGeo = buildSweptWingGeometry(2.45, 1.25, 0.62, 0.48);
  const hStabLGeo = hStabRGeo.clone(); hStabLGeo.scale(-1, 1, 1);
  const hStabR = new THREE.Mesh(hStabRGeo, creamMat); hStabR.position.set(0.3, 0.28, 5.45); hStabR.castShadow = true;
  const hStabL = new THREE.Mesh(hStabLGeo, creamMat); hStabL.position.set(-0.3, 0.28, 5.45); hStabL.castShadow = true;
  const elevatorPivot = new THREE.Group(); elevatorPivot.position.set(0, 0.28, 6.26);
  const elevatorMesh = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.09, 0.4), vermilionMat); elevatorMesh.position.z = 0.2;
  elevatorPivot.add(elevatorMesh);

  const tailFinGeo = buildSweptTailFinGeometry();
  const rudders = [];
  for (const side of [-1, 1]) {
    const fin = new THREE.Group(); fin.position.set(side * 1.18, 0.36, 5.35); fin.rotation.z = -side * 0.24;
    const finMesh = new THREE.Mesh(tailFinGeo, vermilionMat); finMesh.castShadow = true;
    const rudderPivot = new THREE.Group(); rudderPivot.position.set(0, 0.95, 1.02);
    const rudderBlade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.62, 0.42), creamMat); rudderBlade.position.z = 0.21;
    rudderPivot.add(rudderBlade); fin.add(finMesh, rudderPivot); root.add(fin); rudders.push(rudderPivot);
  }
  root.add(hStabR, hStabL, elevatorPivot);

  // Tactile 3D Mechanical Cockpit Interior
  const cockpit = buildMechanicalCockpit({ creamMat, vermilionMat, charcoalMat, titaniumMat });
  root.add(cockpit.rig);

  // Retractable Tricycle Landing Gear with bay doors & nose taxi headlight
  const gearGroup = new THREE.Group();
  const buildGearLeg = (x, z, height, hasLamp = false) => {
    const pv = new THREE.Group(); pv.position.set(x, -0.52, z);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, height, 8), titaniumMat); strut.position.y = -height * 0.5;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.48), creamMat); door.position.set(x >= 0 ? 0.16 : -0.16, -0.3, 0);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 14), charcoalMat); wheel.rotation.z = Math.PI / 2; wheel.position.y = -height;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 10), creamMat); hub.rotation.z = Math.PI / 2; hub.position.y = -height;
    pv.add(strut, door, wheel, hub);
    if (hasLamp) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3cc }));
      lamp.position.set(0, -height * 0.45, -0.16);
      pv.add(lamp);
    }
    return pv;
  };
  const noseGear = buildGearLeg(0, -3.25, 1.2, true);
  const leftGear = buildGearLeg(-1.6, 0.25, 1.2);
  const rightGear = buildGearLeg(1.6, 0.25, 1.2);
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
    propDisc.material.opacity = state.engineAlive ? 0.1 + state.throttle * 0.18 : 0.03;

    const burn = state.engineAlive ? state.throttle : 0;
    const flicker = 0.88 + Math.sin(timeSec * 42) * 0.12;
    glowCore.visible = burn > 0.15;
    innerFlame.visible = burn > 0.72;
    glowCore.scale.set(0.65 + burn * 0.5, (0.4 + burn * 1.25) * flicker, 0.65 + burn * 0.5);
    innerFlame.scale.set(0.75 + burn * 0.4, (0.6 + burn * 1.05) * flicker, 0.75 + burn * 0.4);
    glowCoreMat.color.setHex(burn > 0.85 ? 0x6cecff : 0xff8a2b);

    const flapAngle = FLAP_MODES[state.flapIndex].angleRad;
    portWing.flapPivot.rotation.x = -flapAngle;
    stbdWing.flapPivot.rotation.x = -flapAngle;
    portWing.aileronPivot.rotation.x = state.aileronDeflect * 0.45;
    stbdWing.aileronPivot.rotation.x = -state.aileronDeflect * 0.45;
    elevatorPivot.rotation.x = -state.elevatorDeflect * 0.42;
    for (const r of rudders) r.rotation.y = state.rudderDeflect * 0.42;
    airbrakePivot.rotation.x = state.airbrake * 0.95;

    const retract = 1 - state.gearDeploy;
    noseGear.rotation.x = retract * 1.48;
    leftGear.rotation.z = -retract * 1.48;
    rightGear.rotation.z = retract * 1.48;
    gearGroup.visible = state.gearDeploy > 0.04;

    // Lower arresting tailhook when on carrier approach or trapped on deck
    const hookTarget = state.arrestedWire ? 0.48 : state.gearDown ? 0.38 : 0.0;
    tailhookPivot.rotation.x = hookTarget;

    const strobe = Math.sin(timeSec * 8.5) > 0.65 ? 0.78 : 0.34;
    portWing.navHalo.material.opacity = strobe;
    stbdWing.navHalo.material.opacity = strobe;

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
      leftOut.set(-6.85, 0.28, 1.35).applyMatrix4(root.matrixWorld);
      rightOut.set(6.85, 0.28, 1.35).applyMatrix4(root.matrixWorld);
    },
    getTailhookWorldPosition(out) {
      return out.set(0, -1.48, 7.25).applyMatrix4(root.matrixWorld);
    },
    getCockpitEyeWorld(posOut, lookOut, upOut) {
      posOut.set(0, 1.18, -0.78).applyMatrix4(root.matrixWorld);
      lookOut.set(0, 0.92, -16.0).applyMatrix4(root.matrixWorld);
      upOut.set(0, 1, 0).applyQuaternion(root.quaternion);
    },
  };
}
