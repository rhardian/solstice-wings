// Procedural 3D Kestrel Mk-IV aircraft model: sculpted lathe fuselage, airfoil swept wings, swept shark-fin twin tails,
// procedural PBR livery, animated control surfaces, retractable gear, lit nav strobes, and an authentic lit 3D cockpit interior.

import * as THREE from 'three';
import { FLAP_MODES, UNITS } from './config.js';

/**
 * Generates procedural brushed-metal livery textures with rivet lines, vermilion rescue stripes, and SW-04 stencils.
 */
export function createAirframeTextures() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f2f0ea';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(35, 45, 58, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.fillStyle = '#e64922';
  ctx.fillRect(0, 198, 512, 62);
  ctx.fillStyle = '#1b2430';
  ctx.fillRect(0, 260, 512, 18);
  ctx.fillStyle = '#ffb03b';
  ctx.fillRect(0, 184, 512, 14);

  ctx.fillStyle = 'rgba(26, 34, 44, 0.32)';
  for (let x = 8; x < 512; x += 16) {
    for (let y = 64; y < 512; y += 64) {
      ctx.fillRect(x, y - 4, 2, 2);
      ctx.fillRect(x, y + 3, 2, 2);
    }
  }

  ctx.fillStyle = '#1d2633';
  ctx.font = 'bold 36px monospace';
  ctx.fillText('SW-04', 42, 156);
  ctx.fillText('KESTREL', 284, 156);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/**
 * Creates a crisp 1024x384 live-updating canvas texture mapped onto the 3D cockpit's physical backlit instrument panel.
 */
export function createLiveCockpitPanel() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  function drawAnalogDial(cx, cy, r, label, unit, valueText, needleAngle, accent, greenArc, redArc) {
    ctx.save();
    // Recessed machined bezel
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = '#25313e';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#09111a';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#53687d';
    ctx.stroke();

    // Colored operational arcs
    if (greenArc) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - 7, greenArc[0], greenArc[1]);
      ctx.strokeStyle = '#3de085';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    if (redArc) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - 7, redArc[0], redArc[1]);
      ctx.strokeStyle = '#ff4757';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    // Perimeter tick marks
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
      const major = i % 3 === 0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - (major ? 16 : 10)), cy + Math.sin(a) * (r - (major ? 16 : 10)));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.strokeStyle = major ? '#e2f1fa' : '#637a8f';
      ctx.lineWidth = major ? 2.5 : 1.3;
      ctx.stroke();
    }

    // Illuminated needle
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(needleAngle) * 14, cy - Math.sin(needleAngle) * 14);
    ctx.lineTo(cx + Math.cos(needleAngle) * (r - 16), cy + Math.sin(needleAngle) * (r - 16));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#e8f4fc';
    ctx.fill();

    // Crisp backlit labels
    ctx.fillStyle = '#9ec1d8';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy - r * 0.42);

    ctx.fillStyle = '#07111a';
    ctx.fillRect(cx - 38, cy + r * 0.28, 76, 26);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 38, cy + r * 0.28, 76, 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(valueText, cx, cy + r * 0.28 + 20);

    ctx.fillStyle = '#7ba1ba';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(unit, cx, cy + r * 0.74);
    ctx.restore();
  }

  function redraw(state) {
    // Brushed slate-titanium cockpit instrument panel faceplate
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 384);
    bgGrad.addColorStop(0, '#1e2733');
    bgGrad.addColorStop(1, '#121821');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 384);

    // Panel perimeter bolts & highlight seam
    ctx.strokeStyle = '#3f5163';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 1012, 372);

    const speedKt = Math.round(state.airspeedMps * UNITS.MPS_TO_KNOTS);
    const altFt = Math.round(state.altitudeM * UNITS.METERS_TO_FEET);
    const hdgDeg = Math.round(state.headingDeg);
    const vsiFpm = Math.round(state.verticalSpeedMps * UNITS.MPS_TO_FPM);

    // 1. Far Left: Airspeed Indicator
    const spdAng = -Math.PI * 0.8 + Math.min(1, speedKt / 260) * Math.PI * 1.6;
    drawAnalogDial(135, 166, 86, 'AIRSPEED', 'KNOTS', String(speedKt), spdAng, '#4de6ff', [-1.8, 0.5], [0.5, 0.9]);

    // 2. Center-Left: Lit Artificial Horizon (Attitude Indicator)
    const ahX = 355;
    const ahY = 166;
    const ahR = 96;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ahX, ahY, ahR + 6, 0, Math.PI * 2);
    ctx.fillStyle = '#25313e';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ahX, ahY, ahR, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(ahX, ahY);
    ctx.rotate(-state.rollDeg * UNITS.DEG_TO_RAD);
    const pitchPx = Math.max(-62, Math.min(62, state.pitchDeg * 2.5));
    ctx.fillStyle = '#1b76c2';
    ctx.fillRect(-130, -160 + pitchPx, 260, 160);
    ctx.fillStyle = '#7d4a23';
    ctx.fillRect(-130, pitchPx, 260, 160);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-110, pitchPx);
    ctx.lineTo(110, pitchPx);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (const deg of [-20, -10, 10, 20]) {
      const py = pitchPx - deg * 2.5;
      ctx.beginPath();
      ctx.moveTo(-28, py);
      ctx.lineTo(28, py);
      ctx.stroke();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(ahX, ahY, ahR, 0, Math.PI * 2);
    ctx.strokeStyle = '#627990';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#ffaa3b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ahX - 44, ahY);
    ctx.lineTo(ahX - 14, ahY);
    ctx.lineTo(ahX - 14, ahY + 11);
    ctx.moveTo(ahX + 44, ahY);
    ctx.lineTo(ahX + 14, ahY);
    ctx.lineTo(ahX + 14, ahY + 11);
    ctx.stroke();

    // 3. Center-Right: Altimeter Dial
    const altAng = -Math.PI / 2 + ((altFt % 1000) / 1000) * Math.PI * 2;
    drawAnalogDial(575, 166, 86, 'ALTITUDE', 'FEET', String(altFt), altAng, '#58ff9c', null, null);

    // 4. Right: HSI Compass Rose + Heading
    const hsiX = 785;
    const hsiY = 166;
    const hsiR = 84;
    ctx.save();
    ctx.beginPath();
    ctx.arc(hsiX, hsiY, hsiR + 5, 0, Math.PI * 2);
    ctx.fillStyle = '#25313e';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hsiX, hsiY, hsiR, 0, Math.PI * 2);
    ctx.fillStyle = '#09111a';
    ctx.fill();
    ctx.strokeStyle = '#53687d';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.translate(hsiX, hsiY);
    ctx.rotate(-state.headingDeg * UNITS.DEG_TO_RAD);
    const dirs = ['N', 'E', 'S', 'W'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (hsiR - 14), Math.sin(a) * (hsiR - 14));
      ctx.lineTo(Math.cos(a) * (hsiR - 3), Math.sin(a) * (hsiR - 3));
      ctx.strokeStyle = i % 3 === 0 ? '#ffaa3b' : '#7391a8';
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = i === 0 ? '#ff6240' : '#eef6fc';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dirs[i / 3], Math.cos(a) * (hsiR - 28), Math.sin(a) * (hsiR - 28));
      }
    }
    ctx.restore();
    // Center orange aircraft glyph inside HSI
    ctx.strokeStyle = '#ffaa3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hsiX, hsiY - 18);
    ctx.lineTo(hsiX, hsiY + 18);
    ctx.moveTo(hsiX - 18, hsiY + 2);
    ctx.lineTo(hsiX + 18, hsiY + 2);
    ctx.stroke();
    ctx.fillStyle = '#58ff9c';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${String(hdgDeg).padStart(3, '0')}°`, hsiX, hsiY + 52);

    // 5. Far-Right Vertical MFD Engine / Fuel / Gear / Flaps Stack
    const mfdX = 890;
    ctx.fillStyle = '#08111a';
    ctx.fillRect(mfdX, 46, 114, 240);
    ctx.strokeStyle = '#385269';
    ctx.lineWidth = 2;
    ctx.strokeRect(mfdX, 46, 114, 240);

    ctx.textAlign = 'left';
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#ffaa3b';
    ctx.fillText(`THR ${Math.round(state.throttle * 100)}%`, mfdX + 10, 74);
    ctx.fillStyle = '#1b2c3b';
    ctx.fillRect(mfdX + 10, 82, 94, 12);
    ctx.fillStyle = state.throttle > 0.85 ? '#4de6ff' : '#ffaa3b';
    ctx.fillRect(mfdX + 10, 82, 94 * state.throttle, 12);

    ctx.fillStyle = state.lowFuel ? '#ffaa3b' : '#4de6ff';
    ctx.fillText(`FUEL ${Math.round(state.fuelRatio * 100)}%`, mfdX + 10, 122);
    ctx.fillStyle = '#1b2c3b';
    ctx.fillRect(mfdX + 10, 130, 94, 12);
    ctx.fillStyle = state.lowFuel ? '#ffaa3b' : '#4de6ff';
    ctx.fillRect(mfdX + 10, 130, 94 * state.fuelRatio, 12);

    ctx.fillStyle = '#52f29c';
    ctx.fillText(`HULL ${Math.round(state.hull)}%`, mfdX + 10, 170);
    ctx.fillStyle = '#1b2c3b';
    ctx.fillRect(mfdX + 10, 178, 94, 12);
    ctx.fillStyle = state.hull < 65 ? '#ff555e' : '#52f29c';
    ctx.fillRect(mfdX + 10, 178, 94 * (state.hull / 100), 12);

    // 3-Green Landing Gear LEDs
    ctx.fillStyle = '#a4c2d6';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('GEAR 3-GRN', mfdX + 10, 218);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(mfdX + 26 + i * 28, 240, 10, 0, Math.PI * 2);
      ctx.fillStyle = state.gearDown ? '#3dff88' : '#263440';
      ctx.fill();
      ctx.strokeStyle = state.gearDown ? '#b8ffd2' : '#4d6073';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = state.flapIndex > 0 ? '#4de6ff' : '#7b95ab';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`FLP: ${FLAP_MODES[state.flapIndex].label}`, mfdX + 10, 274);

    // Top Illuminated Annunciator Warning Strip
    const annStrip = [
      { label: 'MASTER WARN', active: state.stalling || state.overspeed, bg: '#d92b3a', fg: '#ffffff' },
      { label: 'STALL', active: state.stalling, bg: '#ff4252', fg: '#ffffff' },
      { label: 'GEAR LOCK', active: state.gearDown, bg: '#1e7849', fg: '#7dffb5' },
      { label: `FLAP ${FLAP_MODES[state.flapIndex].label}`, active: state.flapIndex > 0, bg: '#1b5f7a', fg: '#80eeff' },
      { label: `VSI ${vsiFpm >= 0 ? '+' : ''}${vsiFpm}`, active: true, bg: '#152433', fg: '#58ff9c' },
    ];
    let ax = 48;
    for (const a of annStrip) {
      ctx.fillStyle = a.active ? a.bg : '#18222e';
      ctx.fillRect(ax, 18, 162, 26);
      ctx.strokeStyle = a.active ? a.fg : '#334454';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ax, 18, 162, 26);
      ctx.fillStyle = a.active ? a.fg : '#556a7d';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(a.label, ax + 81, 36);
      ax += 172;
    }

    // Bottom illuminated avionics radio & flight status bar
    ctx.fillStyle = '#08111a';
    ctx.fillRect(48, 304, 956, 56);
    ctx.strokeStyle = '#385269';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 304, 956, 56);
    ctx.fillStyle = '#58ff9c';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`COM1 118.70 SOLSTICE TWR    NAV1 109.50 ILS-09    AOA ${state.aoaDeg.toFixed(1)}°    ${state.gForce.toFixed(1)}G`, 72, 339);

    texture.needsUpdate = true;
  }

  return { texture, redraw };
}

/**
 * Creates a swept tapered aerodynamic wing half using ExtrudeGeometry for a sculpted, built look.
 */
function buildSweptWingGeometry(span, rootChord, tipChord, sweepBack) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -rootChord * 0.5);
  shape.lineTo(span, -tipChord * 0.5 + sweepBack);
  shape.lineTo(span, tipChord * 0.5 + sweepBack);
  shape.lineTo(0, rootChord * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * Creates a swept shark-fin vertical tail stabilizer using ExtrudeGeometry.
 */
function buildSweptTailFinGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1.75, 0);
  shape.lineTo(1.95, 1.85);
  shape.lineTo(0.85, 1.95);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(0.05, 0, -0.8);
  return geo;
}

/**
 * Constructs the sculpted 3D Kestrel Mk-IV aircraft + dedicated lit 3D cockpit interior.
 */
export function buildKestrelAircraft(scene) {
  const root = new THREE.Group();
  root.name = 'KestrelMkIV';

  const liveryTex = createAirframeTextures();
  const bodyMat = new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.34, metalness: 0.30 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4f2eb, roughness: 0.32, metalness: 0.24 });
  const vermilionMat = new THREE.MeshStandardMaterial({ color: 0xe84b24, roughness: 0.34, metalness: 0.22 });
  const charcoalMat = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.48, metalness: 0.52 });
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x7e8f9e, roughness: 0.3, metalness: 0.78 });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8be0ff,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });

  // Exterior Hull Group (hidden smoothly only when looking out from the dedicated 3D cockpit rig)
  const exteriorGroup = new THREE.Group();

  // Streamlined Lathe Fuselage Profile (nose at -Z = -5.2 to exhaust at +Z = +6.9)
  const profile = [
    new THREE.Vector2(0.01, -5.25),
    new THREE.Vector2(0.32, -5.05),
    new THREE.Vector2(0.66, -3.95),
    new THREE.Vector2(0.86, -2.35),
    new THREE.Vector2(0.95, -0.65),
    new THREE.Vector2(0.93, 1.65),
    new THREE.Vector2(0.76, 3.85),
    new THREE.Vector2(0.56, 5.75),
    new THREE.Vector2(0.46, 6.85),
  ];
  const latheGeo = new THREE.LatheGeometry(profile, 20);
  latheGeo.rotateX(Math.PI / 2);
  const mainFuse = new THREE.Mesh(latheGeo, bodyMat);
  mainFuse.scale.set(1.0, 0.96, 1.0);
  mainFuse.castShadow = true;
  mainFuse.receiveShadow = true;

  // Sculpted side turbo-intake nacelles with dark intake lips
  for (const side of [-1, 1]) {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 3.6), creamMat);
    intake.position.set(side * 0.96, -0.1, -0.35);
    intake.castShadow = true;
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.38), vermilionMat);
    lip.position.set(side * 0.96, -0.1, -2.18);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.14), charcoalMat);
    vent.position.set(side * 0.96, -0.1, -2.38);
    exteriorGroup.add(intake, lip, vent);
  }

  // Dorsal aerodynamic spine + anti-glare nose strip
  const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 4.1), vermilionMat);
  dorsalSpine.position.set(0, 0.84, 2.35);
  dorsalSpine.rotation.x = -0.08;
  const antiGlare = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 2.1), charcoalMat);
  antiGlare.position.set(0, 0.68, -3.1);
  antiGlare.rotation.x = 0.16;

  // Exterior bubble canopy + pilot silhouette
  const canopyBubble = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), canopyGlassMat);
  canopyBubble.scale.set(0.96, 0.98, 2.35);
  canopyBubble.position.set(0, 0.78, -0.95);
  const extArch = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.045, 8, 20, Math.PI), charcoalMat);
  extArch.position.set(0, 0.86, -1.55);
  const pilotHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), creamMat);
  pilotHead.position.set(0, 1.08, -0.82);
  const pilotVisor = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), charcoalMat);
  pilotVisor.position.set(0, 1.08, -0.92);

  exteriorGroup.add(mainFuse, dorsalSpine, antiGlare, canopyBubble, extArch, pilotHead, pilotVisor);
  root.add(exteriorGroup);

  // Front Propeller Hub + 3 Blades + Translucent Motion Disc
  const propGroup = new THREE.Group();
  propGroup.position.set(0, -0.02, -5.28);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.86, 14), vermilionMat);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -0.35;
  propGroup.add(spinner);

  const bladeGeo = new THREE.BoxGeometry(0.16, 1.38, 0.05);
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(bladeGeo, charcoalMat);
    blade.position.y = 0.72;
    blade.rotation.y = 0.28;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.055), new THREE.MeshBasicMaterial({ color: 0xffd046 }));
    tip.position.y = 1.35;
    pivot.add(blade, tip);
    propGroup.add(pivot);
  }
  const propDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.42, 24),
    new THREE.MeshBasicMaterial({ color: 0xdde8f2, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
  );
  propGroup.add(propDisc);
  root.add(propGroup);

  // Rear Sculpted Turbine Exhaust Ring + Glowing Inner Afterburner Core
  const nozzleOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.38, 0.95, 16, 1, true), titaniumMat);
  nozzleOuter.rotation.x = Math.PI / 2;
  nozzleOuter.position.set(0, 0.02, 7.1);
  const nozzleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.37, 0.045, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xff9b38 }),
  );
  nozzleRing.position.set(0, 0.02, 7.52);
  const glowCoreMat = new THREE.MeshBasicMaterial({ color: 0xff8a2b, transparent: true, opacity: 0.82 });
  const glowCore = new THREE.Mesh(new THREE.ConeGeometry(0.30, 1.75, 12), glowCoreMat);
  glowCore.rotation.x = Math.PI / 2;
  glowCore.position.set(0, 0.02, 8.2);
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 1.15, 10),
    new THREE.MeshBasicMaterial({ color: 0x8cf4ff, transparent: true, opacity: 0.88 }),
  );
  innerFlame.rotation.x = Math.PI / 2;
  innerFlame.position.set(0, 0.02, 7.88);
  root.add(nozzleOuter, nozzleRing, glowCore, innerFlame);

  // Swept Tapered Main Wings + Wingtip Pods + Lit Navigation Strobes + Animated Flaps & Ailerons
  const rightWingGeo = buildSweptWingGeometry(6.1, 2.55, 1.15, 1.05);
  const leftWingGeo = rightWingGeo.clone();
  leftWingGeo.scale(-1, 1, 1);

  const buildWingSide = (side) => {
    const wSide = new THREE.Group();
    const wingMesh = new THREE.Mesh(side > 0 ? rightWingGeo : leftWingGeo, creamMat);
    wingMesh.position.set(side * 0.65, 0.02, -0.35);
    wingMesh.rotation.z = side * 0.045;
    wingMesh.castShadow = true;
    wingMesh.receiveShadow = true;

    // Vermilion accent stripe across outer wing
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 0.56), vermilionMat);
    stripe.position.set(side * 4.55, 0.16, 0.25);
    stripe.rotation.z = side * 0.045;
    stripe.rotation.y = -side * 0.16;

    // Sculpted wingtip pod + lit navigation bulb + halo
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.95, 6, 10), vermilionMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(side * 6.82, 0.28, 0.68);

    const navColor = side < 0 ? 0xff3b3b : 0x3bff7a;
    const navBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: navColor }));
    navBulb.position.set(side * 6.96, 0.30, -0.32);
    const navHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 10, 10),
      new THREE.MeshBasicMaterial({ color: navColor, transparent: true, opacity: 0.42, depthWrite: false }),
    );
    navHalo.position.copy(navBulb.position);

    const flapPivot = new THREE.Group();
    flapPivot.position.set(side * 2.2, -0.02, 0.92);
    const flapMesh = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.1, 0.52), vermilionMat);
    flapMesh.position.z = 0.26;
    flapPivot.add(flapMesh);

    const aileronPivot = new THREE.Group();
    aileronPivot.position.set(side * 4.9, 0.15, 1.12);
    const aileronMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.44), vermilionMat);
    aileronMesh.position.z = 0.22;
    aileronPivot.add(aileronMesh);

    wSide.add(wingMesh, stripe, pod, navBulb, navHalo, flapPivot, aileronPivot);
    return { group: wSide, flapPivot, aileronPivot, navHalo };
  };

  const portWing = buildWingSide(-1);
  const stbdWing = buildWingSide(1);
  root.add(portWing.group, stbdWing.group);

  // Dorsal Airbrake Speedboard
  const airbrakePivot = new THREE.Group();
  airbrakePivot.position.set(0, 0.92, 1.8);
  const airbrakePlate = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 1.15), charcoalMat);
  airbrakePlate.position.z = 0.56;
  airbrakePivot.add(airbrakePlate);
  root.add(airbrakePivot);

  // Swept Horizontal Tailplane + Twin Canted Shark-Fin Stabilizers + Moving Elevator & Rudders
  const hStabRightGeo = buildSweptWingGeometry(2.45, 1.25, 0.62, 0.48);
  const hStabLeftGeo = hStabRightGeo.clone();
  hStabLeftGeo.scale(-1, 1, 1);
  const hStabR = new THREE.Mesh(hStabRightGeo, creamMat);
  hStabR.position.set(0.3, 0.28, 5.45);
  hStabR.castShadow = true;
  const hStabL = new THREE.Mesh(hStabLeftGeo, creamMat);
  hStabL.position.set(-0.3, 0.28, 5.45);
  hStabL.castShadow = true;

  const elevatorPivot = new THREE.Group();
  elevatorPivot.position.set(0, 0.28, 6.26);
  const elevatorMesh = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.09, 0.4), vermilionMat);
  elevatorMesh.position.z = 0.2;
  elevatorPivot.add(elevatorMesh);

  const tailFinGeo = buildSweptTailFinGeometry();
  const rudders = [];
  for (const side of [-1, 1]) {
    const fin = new THREE.Group();
    fin.position.set(side * 1.18, 0.36, 5.35);
    fin.rotation.z = -side * 0.24;
    const finMesh = new THREE.Mesh(tailFinGeo, vermilionMat);
    finMesh.castShadow = true;
    const rudderPivot = new THREE.Group();
    rudderPivot.position.set(0, 0.95, 1.02);
    const rudderBlade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.62, 0.42), creamMat);
    rudderBlade.position.z = 0.21;
    rudderPivot.add(rudderBlade);
    fin.add(finMesh, rudderPivot);
    root.add(fin);
    rudders.push(rudderPivot);
  }
  root.add(hStabR, hStabL, elevatorPivot);

  // Dedicated High-Craft 3D Cockpit Interior Rig (shown cleanly in Cockpit Camera mode with ZERO exterior clipping!)
  const cockpitPanel = createLiveCockpitPanel();
  const cockpitRig = new THREE.Group();
  cockpitRig.name = 'CockpitInteriorRig';

  // Angled metallic-slate glareshield coaming below the pilot's horizon line
  const coaming = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.10, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x222c38, roughness: 0.45, metalness: 0.4 }),
  );
  coaming.position.set(0, 0.89, -2.18);

  // Sleek illuminated 3D instrument dashboard angled directly toward the pilot camera at (0, 1.24, -1.06)
  const dashMat = new THREE.MeshBasicMaterial({ map: cockpitPanel.texture });
  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.68), dashMat);
  dashScreen.position.set(0, 0.53, -2.02);
  dashScreen.rotation.x = -0.22;

  const dashBacking = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.78, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x161f29, roughness: 0.6, metalness: 0.5 }),
  );
  dashBacking.position.set(0, 0.52, -2.09);
  dashBacking.rotation.x = -0.22;

  // Slim metallic side consoles + low-slung nose cowling hood so runway threshold stays 100% unobstructed
  const noseHood = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 2.5, 14), creamMat);
  noseHood.rotation.x = Math.PI / 2;
  noseHood.position.set(0, 0.24, -3.75);
  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 2.2), charcoalMat);
  noseStripe.position.set(0, 0.64, -3.55);
  noseStripe.rotation.x = 0.14;

  // Panoramic bubble canopy windscreen bow meeting the glareshield coaming cleanly
  const strutMat = new THREE.MeshStandardMaterial({ color: 0x2e3b4a, roughness: 0.35, metalness: 0.68 });
  const frontBow = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.032, 8, 28, Math.PI), strutMat);
  frontBow.position.set(0, 0.86, -2.06);

  // Collimated emerald glass HUD combiner frame on top of the glareshield
  const hudFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.025, 0.035),
    titaniumMat,
  );
  hudFrame.position.set(0, 0.95, -2.06);
  const hudGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.44),
    new THREE.MeshBasicMaterial({ color: 0x58ff9c, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false }),
  );
  hudGlass.position.set(0, 1.18, -2.08);
  hudGlass.rotation.x = -0.18;

  cockpitRig.add(coaming, dashBacking, dashScreen, noseHood, noseStripe, frontBow, hudFrame, hudGlass);
  cockpitRig.visible = false;
  root.add(cockpitRig);

  // Retractable Tricycle Landing Gear
  const gearGroup = new THREE.Group();
  const buildGearLeg = (x, z, height) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, -0.52, z);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.058, height, 8), titaniumMat);
    strut.position.y = -height * 0.5;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), charcoalMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.y = -height;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 10), creamMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.y = -height;
    pivot.add(strut, wheel, hub);
    return pivot;
  };
  const noseGear = buildGearLeg(0, -3.25, 1.2);
  const leftGear = buildGearLeg(-1.6, 0.25, 1.2);
  const rightGear = buildGearLeg(1.6, 0.25, 1.2);
  gearGroup.add(noseGear, leftGear, rightGear);
  root.add(gearGroup);

  scene.add(root);

  let panelAccum = 0;

  function updateAircraftAnimations(state, dt, timeSec, isCockpitView) {
    root.position.copy(state.position);
    root.quaternion.copy(state.quaternion);

    exteriorGroup.visible = !isCockpitView;
    cockpitRig.visible = isCockpitView;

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

    const strobe = Math.sin(timeSec * 8.5) > 0.65 ? 0.75 : 0.32;
    portWing.navHalo.material.opacity = strobe;
    stbdWing.navHalo.material.opacity = strobe;

    panelAccum += dt;
    if (panelAccum >= 0.05 || isCockpitView) {
      panelAccum = 0;
      cockpitPanel.redraw(state);
    }
  }

  return {
    root,
    cockpitPanel,
    updateAircraftAnimations,
    getWingtipWorldPositions(leftOut, rightOut) {
      leftOut.set(-6.85, 0.28, 1.35).applyMatrix4(root.matrixWorld);
      rightOut.set(6.85, 0.28, 1.35).applyMatrix4(root.matrixWorld);
    },
    getCockpitEyeWorld(posOut, lookOut, upOut) {
      posOut.set(0, 1.18, -0.78).applyMatrix4(root.matrixWorld);
      lookOut.set(0, 0.92, -16.0).applyMatrix4(root.matrixWorld);
      upOut.set(0, 1, 0).applyQuaternion(root.quaternion);
    },
  };
}
