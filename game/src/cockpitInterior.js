// Tactile 3D Mechanical Cockpit Interior: machined metallic 3D dial bezels, worn glareshield with standby compass,
// animated 3D flight stick & throttle lever, backlit incandescent instruments, 3-green gear LED domes, and HUD combiner.

import * as THREE from 'three';
import { FLAP_MODES, UNITS } from './config.js';

/**
 * Creates a live-updating 1024x384 high-contrast backlit cockpit avionics texture with shaded 3D attitude sphere,
 * dual-needle altimeter, operational speed arcs, HSI compass card, and moving-map nav MFD.
 */
export function createLiveCockpitCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  function drawAnalogDial(cx, cy, r, label, unit, valueText, needleAngle, accent, greenArc, redArc, secondAngle = null) {
    ctx.save();
    // Recessed brushed metal bezel + subtle inner glass glow
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fillStyle = '#2d3947';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const faceG = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 4, cx, cy, r);
    faceG.addColorStop(0, '#14212e');
    faceG.addColorStop(1, '#070d14');
    ctx.fillStyle = faceG;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#60768c';
    ctx.stroke();

    if (greenArc) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - 8, greenArc[0], greenArc[1]);
      ctx.strokeStyle = '#3de085';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    if (redArc) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - 8, redArc[0], redArc[1]);
      ctx.strokeStyle = '#ff4757';
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 - Math.PI / 2;
      const major = i % 3 === 0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - (major ? 16 : 9)), cy + Math.sin(a) * (r - (major ? 16 : 9)));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.strokeStyle = major ? '#edf6fc' : '#647b91';
      ctx.lineWidth = major ? 2.4 : 1.1;
      ctx.stroke();
    }

    if (secondAngle !== null) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(secondAngle) * (r - 34), cy + Math.sin(secondAngle) * (r - 34));
      ctx.strokeStyle = '#ffba42';
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(needleAngle) * 14, cy - Math.sin(needleAngle) * 14);
    ctx.lineTo(cx + Math.cos(needleAngle) * (r - 14), cy + Math.sin(needleAngle) * (r - 14));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = '#dce8f2';
    ctx.fill();

    ctx.fillStyle = '#a4c4d9';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy - r * 0.44);

    ctx.fillStyle = '#060d15';
    ctx.fillRect(cx - 38, cy + r * 0.25, 76, 26);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 38, cy + r * 0.25, 76, 26);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(valueText, cx, cy + r * 0.25 + 19);

    ctx.fillStyle = '#7ba1ba';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(unit, cx, cy + r * 0.72);
    ctx.restore();
  }

  function redraw(state) {
    // Weathered slate-aluminum instrument bulkhead with recessed screws
    const bg = ctx.createLinearGradient(0, 0, 0, 384);
    bg.addColorStop(0, '#242e3b');
    bg.addColorStop(1, '#141b24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 384);

    // Subtle brushed panel seam lines & metallic corner rivets
    ctx.strokeStyle = '#3f5164';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 1012, 372);
    ctx.fillStyle = '#627588';
    for (const [rx, ry] of [[24, 24], [1000, 24], [24, 360], [1000, 360], [246, 72], [468, 72], [682, 72]]) {
      ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    const speedKt = Math.round(state.airspeedMps * UNITS.MPS_TO_KNOTS);
    const altFt = Math.round(state.altitudeM * UNITS.METERS_TO_FEET);
    const hdgDeg = Math.round(state.headingDeg);
    const vsiFpm = Math.round(state.verticalSpeedMps * UNITS.MPS_TO_FPM);

    // 1. Airspeed Indicator
    const spdAng = -Math.PI * 0.8 + Math.min(1, speedKt / 260) * Math.PI * 1.6;
    drawAnalogDial(134, 174, 84, 'AIRSPEED', 'KNOTS', String(speedKt), spdAng, '#52ebff', [-1.85, 0.52], [0.52, 0.92]);

    // 2. Shaded 3D Spherical Artificial Horizon (Attitude Indicator)
    const ahX = 354;
    const ahY = 174;
    const ahR = 94;
    ctx.save();
    ctx.beginPath(); ctx.arc(ahX, ahY, ahR, 0, Math.PI * 2); ctx.clip();
    ctx.translate(ahX, ahY);
    ctx.rotate(-state.rollDeg * UNITS.DEG_TO_RAD);
    const pitchPx = Math.max(-60, Math.min(60, state.pitchDeg * 2.5));

    const skyGrad = ctx.createLinearGradient(0, -140 + pitchPx, 0, pitchPx);
    skyGrad.addColorStop(0, '#0f4c8a');
    skyGrad.addColorStop(1, '#3ca0e0');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-130, -160 + pitchPx, 260, 160);

    const gndGrad = ctx.createLinearGradient(0, pitchPx, 0, 140 + pitchPx);
    gndGrad.addColorStop(0, '#965c2c');
    gndGrad.addColorStop(1, '#4a2912');
    ctx.fillStyle = gndGrad;
    ctx.fillRect(-130, pitchPx, 260, 160);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-110, pitchPx); ctx.lineTo(110, pitchPx); ctx.stroke();
    ctx.lineWidth = 2;
    for (const deg of [-20, -10, 10, 20]) {
      const py = pitchPx - deg * 2.5;
      ctx.beginPath(); ctx.moveTo(-26, py); ctx.lineTo(26, py); ctx.stroke();
    }
    // Subtle spherical glass vignette
    const vig = ctx.createRadialGradient(0, 0, ahR * 0.45, 0, 0, ahR);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(-ahR, -ahR, ahR * 2, ahR * 2);
    ctx.restore();

    ctx.strokeStyle = '#ffaa3b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ahX - 44, ahY); ctx.lineTo(ahX - 14, ahY); ctx.lineTo(ahX - 14, ahY + 11);
    ctx.moveTo(ahX + 44, ahY); ctx.lineTo(ahX + 14, ahY); ctx.lineTo(ahX + 14, ahY + 11);
    ctx.stroke();

    // 3. Dual-Needle Altimeter (100ft long needle + 1000ft short amber needle)
    const altShort = -Math.PI / 2 + ((altFt % 10000) / 10000) * Math.PI * 2;
    const altLong = -Math.PI / 2 + ((altFt % 1000) / 1000) * Math.PI * 2;
    drawAnalogDial(572, 174, 84, 'ALTITUDE', '29.92 INHG', String(altFt), altLong, '#58ff9c', null, null, altShort);

    // 4. HSI Compass Rose
    const hsiX = 776;
    const hsiY = 174;
    const hsiR = 82;
    ctx.save();
    ctx.beginPath(); ctx.arc(hsiX, hsiY, hsiR, 0, Math.PI * 2);
    ctx.fillStyle = '#09111a'; ctx.fill();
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
    ctx.strokeStyle = '#ffaa3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hsiX, hsiY - 18); ctx.lineTo(hsiX, hsiY + 18);
    ctx.moveTo(hsiX - 18, hsiY + 2); ctx.lineTo(hsiX + 18, hsiY + 2);
    ctx.stroke();
    ctx.fillStyle = '#58ff9c';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${String(hdgDeg).padStart(3, '0')}°`, hsiX, hsiY + 50);

    // 5. Right Engine / Fuel / Hull / Gear MFD
    const mfdX = 884;
    ctx.fillStyle = '#08111a';
    ctx.fillRect(mfdX, 54, 120, 236);
    ctx.strokeStyle = '#48637d';
    ctx.lineWidth = 2;
    ctx.strokeRect(mfdX, 54, 120, 236);

    const drawBar = (lbl, pct, col, y) => {
      ctx.textAlign = 'left';
      ctx.font = 'bold 14px monospace';
      ctx.fillStyle = col;
      ctx.fillText(`${lbl} ${pct}%`, mfdX + 10, y);
      ctx.fillStyle = '#1b2c3b';
      ctx.fillRect(mfdX + 10, y + 7, 100, 11);
      ctx.fillStyle = col;
      ctx.fillRect(mfdX + 10, y + 7, Math.max(0, Math.min(100, pct)), 11);
    };
    drawBar('THR', Math.round(state.throttle * 100), state.throttle > 0.85 ? '#4de6ff' : '#ffaa3b', 80);
    drawBar('FUEL', Math.round(state.fuelRatio * 100), state.lowFuel ? '#ffaa3b' : '#4de6ff', 124);
    drawBar('HULL', Math.round(state.hull), state.hull < 65 ? '#ff555e' : '#52f29c', 168);

    ctx.fillStyle = '#a4c2d6';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('GEAR 3-GRN', mfdX + 10, 214);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(mfdX + 26 + i * 32, 236, 10, 0, Math.PI * 2);
      ctx.fillStyle = state.gearDown ? '#3dff88' : '#263440';
      ctx.fill();
      ctx.strokeStyle = state.gearDown ? '#c7ffdc' : '#4d6073';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = state.flapIndex > 0 ? '#4de6ff' : '#7b95ab';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`FLP: ${FLAP_MODES[state.flapIndex].label}`, mfdX + 10, 274);

    // Top illuminated annunciator strip
    const ann = [
      { label: 'MASTER WARN', active: state.stalling || state.overspeed, bg: '#d92b3a', fg: '#ffffff' },
      { label: 'ILS LOCK', active: state.gearDown, bg: '#1b6e47', fg: '#7dffb5' },
      { label: 'GEAR 3-GRN', active: state.gearDown, bg: '#1e7849', fg: '#7dffb5' },
      { label: `FLAP ${FLAP_MODES[state.flapIndex].label}`, active: state.flapIndex > 0, bg: '#1b5f7a', fg: '#80eeff' },
      { label: `VSI ${vsiFpm >= 0 ? '+' : ''}${vsiFpm}`, active: true, bg: '#152433', fg: '#58ff9c' },
    ];
    let ax = 48;
    for (const a of ann) {
      ctx.fillStyle = a.active ? a.bg : '#18222e';
      ctx.fillRect(ax, 18, 162, 24);
      ctx.strokeStyle = a.active ? a.fg : '#334454';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ax, 18, 162, 24);
      ctx.fillStyle = a.active ? a.fg : '#556a7d';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(a.label, ax + 81, 35);
      ax += 172;
    }

    // Bottom avionics COM/NAV & flight status strip
    ctx.fillStyle = '#08111a';
    ctx.fillRect(48, 304, 956, 56);
    ctx.strokeStyle = '#385269';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 304, 956, 56);
    ctx.fillStyle = '#58ff9c';
    ctx.font = 'bold 19px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`COM1 118.70 SOLSTICE TWR   NAV1 109.50 ILS-09   AOA ${state.aoaDeg.toFixed(1)}°   ${state.gForce.toFixed(1)}G`, 66, 338);

    texture.needsUpdate = true;
  }

  return { texture, redraw };
}

/**
 * Constructs the physical 3D mechanical cockpit assembly with sculpted 3D bezel rings, standby magnetic compass,
 * animated center flight stick, throttle quadrant lever, side consoles, and collimated HUD glass combiner.
 */
export function buildMechanicalCockpit(materials) {
  const cockpitCanvas = createLiveCockpitCanvas();
  const rig = new THREE.Group();
  rig.name = 'MechanicalCockpitInterior';

  const coamingMat = new THREE.MeshStandardMaterial({ color: 0x202833, roughness: 0.62, metalness: 0.35 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x526273, roughness: 0.32, metalness: 0.78 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x151c24, roughness: 0.55, metalness: 0.55 });

  // Sculpted angled glareshield coaming with metallic lip bevel
  const coaming = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.11, 0.58), coamingMat);
  coaming.position.set(0, 0.89, -2.16);
  const coamingLip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.14, 10), bezelMat);
  coamingLip.rotation.z = Math.PI / 2;
  coamingLip.position.set(0, 0.89, -1.87);

  // Backlit 3D instrument dashboard panel + physical protruding 3D cylindrical gauge bezels!
  const dashGroup = new THREE.Group();
  dashGroup.position.set(0, 0.52, -2.02);
  dashGroup.rotation.x = -0.22;

  const dashBacking = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.80, 0.12), darkMetal);
  dashBacking.position.z = -0.07;
  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.90, 0.70), new THREE.MeshBasicMaterial({ map: cockpitCanvas.texture }));
  dashGroup.add(dashBacking, dashScreen);

  // Physical 3D metallic bezel rings aligned directly over the 4 circular analog dials!
  const dialSpecs = [
    { u: 134 / 1024, v: 174 / 384, r: 0.168 },
    { u: 354 / 1024, v: 174 / 384, r: 0.186 },
    { u: 572 / 1024, v: 174 / 384, r: 0.168 },
    { u: 776 / 1024, v: 174 / 384, r: 0.164 },
  ];
  for (const d of dialSpecs) {
    const bx = (d.u - 0.5) * 1.90;
    const by = (0.5 - d.v) * 0.70;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.015, 8, 28), bezelMat);
    ring.position.set(bx, by, 0.012);
    dashGroup.add(ring);
  }
  // Physical metallic MFD border frame behind the glass so THR/FUEL/HULL/GEAR 3-GRN glows completely unobstructed
  const mfdBezel = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.46, 0.02), bezelMat);
  mfdBezel.position.set(0.78, 0.02, -0.022);
  dashGroup.add(mfdBezel);

  // Side consoles tucked cleanly outward + animated left-hand throttle quadrant + animated center control stick
  const leftConsole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 1.35), coamingMat);
  leftConsole.position.set(-1.16, 0.34, -1.45);
  const rightConsole = leftConsole.clone();
  rightConsole.position.x = 1.16;

  const throttlePivot = new THREE.Group();
  throttlePivot.position.set(-1.02, 0.48, -1.48);
  const thrArm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8), bezelMat);
  thrArm.position.y = 0.12;
  const thrGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.12, 10), materials.vermilionMat);
  thrGrip.rotation.z = Math.PI / 2;
  thrGrip.position.y = 0.24;
  throttlePivot.add(thrArm, thrGrip);

  const stickPivot = new THREE.Group();
  stickPivot.position.set(0, 0.10, -1.52);
  const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.36, 8), darkMetal);
  stickShaft.position.y = 0.18;
  const stickTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.07), materials.charcoalMat);
  stickTop.position.y = 0.36;
  const triggerBtn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), materials.vermilionMat);
  triggerBtn.position.set(0, 0.38, 0.035);
  stickPivot.add(stickShaft, stickTop, triggerBtn);

  // Standby magnetic compass housing mounted cleanly beside the left HUD rail (clear of speed/throttle tape)
  const compassBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.10), darkMetal);
  compassBox.position.set(-0.46, 0.99, -2.04);
  const compassFace = new THREE.Mesh(new THREE.CircleGeometry(0.034, 14), new THREE.MeshBasicMaterial({ color: 0xffe49e }));
  compassFace.position.set(-0.46, 0.99, -1.988);

  // Low-slung painted nose cowling visible past the windshield
  const noseHood = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 2.5, 14), materials.creamMat);
  noseHood.rotation.x = Math.PI / 2;
  noseHood.position.set(0, 0.24, -3.75);
  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 2.2), materials.charcoalMat);
  noseStripe.position.set(0, 0.64, -3.55);
  noseStripe.rotation.x = 0.14;

  // Metallic panoramic canopy windscreen bow + collimated glass HUD combiner with side titanium rails
  const frontBow = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.032, 8, 32, Math.PI), bezelMat);
  frontBow.position.set(0, 0.86, -2.06);

  const hudBase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.035, 0.06), bezelMat);
  hudBase.position.set(0, 0.96, -2.05);
  const hudRailL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.44, 0.025), bezelMat);
  hudRailL.position.set(-0.34, 1.18, -2.08);
  hudRailL.rotation.x = -0.16;
  const hudRailR = hudRailL.clone();
  hudRailR.position.x = 0.34;
  const hudGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.44),
    new THREE.MeshBasicMaterial({ color: 0x58ff9c, transparent: true, opacity: 0.085, side: THREE.DoubleSide, depthWrite: false }),
  );
  hudGlass.position.set(0, 1.18, -2.08);
  hudGlass.rotation.x = -0.16;

  rig.add(
    coaming, coamingLip, dashGroup, leftConsole, rightConsole, throttlePivot, stickPivot,
    compassBox, compassFace, noseHood, noseStripe, frontBow, hudBase, hudRailL, hudRailR, hudGlass,
  );
  rig.visible = false;

  return {
    rig,
    updateCockpit(state, forceRedraw = false) {
      throttlePivot.rotation.x = -0.35 + state.throttle * 0.72;
      stickPivot.rotation.x = state.elevatorDeflect * 0.25;
      stickPivot.rotation.z = -state.aileronDeflect * 0.28;
      if (forceRedraw) cockpitCanvas.redraw(state);
    },
    redrawPanel: cockpitCanvas.redraw,
  };
}
