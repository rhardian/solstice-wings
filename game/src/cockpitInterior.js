// Tactile 3D Mechanical Cockpit Interior: matte stitched glareshield, machined titanium 3D dial bezels
// with specular glass sheen, live moving-map runway MFD, AoA indexer pod, physical switches, and animated controls.

import * as THREE from 'three';
import { FLAP_MODES, RUNWAYS, UNITS } from './config.js';

function createGlareshieldBumpTexture() {
  const s = 128; const c = document.createElement('canvas'); c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#787878'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#909090' : '#626262';
    ctx.fillRect((i * 53) % s, (i * 97) % s, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 3);
  return tex;
}

export function createLiveCockpitCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;

  function drawGlassGlare(cx, cy, r) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, Math.PI * 2); ctx.clip();
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.6, cy + r * 0.4);
    g.addColorStop(0, 'rgba(210, 238, 255, 0.16)');
    g.addColorStop(0.45, 'rgba(210, 238, 255, 0.03)');
    g.addColorStop(1, 'rgba(210, 238, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx - r * 0.22, cy - r * 0.36, r * 0.78, r * 0.44, -0.32, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawAnalogDial(cx, cy, r, label, unit, valueText, needleAngle, accent, greenArc, redArc, secondAngle = null) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.fillStyle = '#293442'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const faceG = ctx.createRadialGradient(cx - r * 0.22, cy - r * 0.22, 4, cx, cy, r);
    faceG.addColorStop(0, '#162433'); faceG.addColorStop(1, '#060c13');
    ctx.fillStyle = faceG; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#60768c'; ctx.stroke();

    if (greenArc) {
      ctx.beginPath(); ctx.arc(cx, cy, r - 8, greenArc[0], greenArc[1]);
      ctx.strokeStyle = '#3de085'; ctx.lineWidth = 5; ctx.stroke();
    }
    if (redArc) {
      ctx.beginPath(); ctx.arc(cx, cy, r - 8, redArc[0], redArc[1]);
      ctx.strokeStyle = '#ff4757'; ctx.lineWidth = 5; ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 - Math.PI / 2;
      const maj = i % 3 === 0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - (maj ? 16 : 9)), cy + Math.sin(a) * (r - (maj ? 16 : 9)));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.strokeStyle = maj ? '#edf6fc' : '#647b91'; ctx.lineWidth = maj ? 2.4 : 1.1; ctx.stroke();
    }
    if (secondAngle !== null) {
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(secondAngle) * (r - 34), cy + Math.sin(secondAngle) * (r - 34));
      ctx.strokeStyle = '#ffba42'; ctx.lineWidth = 6; ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(needleAngle) * 14, cy - Math.sin(needleAngle) * 14);
    ctx.lineTo(cx + Math.cos(needleAngle) * (r - 14), cy + Math.sin(needleAngle) * (r - 14));
    ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();

    ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fillStyle = '#dce8f2'; ctx.fill();
    ctx.fillStyle = '#a4c4d9'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy - r * 0.44);
    ctx.fillStyle = '#050c14'; ctx.fillRect(cx - 38, cy + r * 0.25, 76, 26);
    ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.strokeRect(cx - 38, cy + r * 0.25, 76, 26);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px monospace';
    ctx.fillText(valueText, cx, cy + r * 0.25 + 19);
    ctx.fillStyle = '#7ba1ba'; ctx.font = 'bold 11px monospace';
    ctx.fillText(unit, cx, cy + r * 0.72);
    drawGlassGlare(cx, cy, r);
    ctx.restore();
  }

  function redraw(state, mission = null) {
    const bg = ctx.createLinearGradient(0, 0, 0, 384);
    bg.addColorStop(0, '#232d3a'); bg.addColorStop(1, '#121922');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#3f5164'; ctx.lineWidth = 4; ctx.strokeRect(6, 6, 1012, 372);

    // Machined bulkhead bolts
    ctx.fillStyle = '#6c8094';
    for (const [rx, ry] of [[24, 24], [1000, 24], [24, 360], [1000, 360], [244, 68], [464, 68], [678, 68]]) {
      ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    const speedKt = Math.round(state.airspeedMps * UNITS.MPS_TO_KNOTS);
    const altFt = Math.round(state.altitudeM * UNITS.METERS_TO_FEET);
    const hdgDeg = Math.round(state.headingDeg);
    const vsiFpm = Math.round(state.verticalSpeedMps * UNITS.MPS_TO_FPM);

    // 1. Airspeed Indicator
    const spdAng = -Math.PI * 0.8 + Math.min(1, speedKt / 260) * Math.PI * 1.6;
    drawAnalogDial(134, 174, 84, 'AIRSPEED', 'KNOTS', String(speedKt), spdAng, '#52ebff', [-1.85, 0.52], [0.52, 0.92]);

    // 2. Shaded 3D Spherical Artificial Horizon
    const ahX = 354; const ahY = 174; const ahR = 94;
    ctx.save();
    ctx.beginPath(); ctx.arc(ahX, ahY, ahR, 0, Math.PI * 2); ctx.clip();
    ctx.translate(ahX, ahY); ctx.rotate(-state.rollDeg * UNITS.DEG_TO_RAD);
    const pitchPx = Math.max(-60, Math.min(60, state.pitchDeg * 2.5));
    const skyG = ctx.createLinearGradient(0, -140 + pitchPx, 0, pitchPx);
    skyG.addColorStop(0, '#0f4c8a'); skyG.addColorStop(1, '#3da5e6');
    ctx.fillStyle = skyG; ctx.fillRect(-130, -160 + pitchPx, 260, 160);
    const gndG = ctx.createLinearGradient(0, pitchPx, 0, 140 + pitchPx);
    gndG.addColorStop(0, '#9a5f2e'); gndG.addColorStop(1, '#472610');
    ctx.fillStyle = gndG; ctx.fillRect(-130, pitchPx, 260, 160);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-110, pitchPx); ctx.lineTo(110, pitchPx); ctx.stroke();
    ctx.lineWidth = 2;
    for (const deg of [-20, -10, 10, 20]) {
      const py = pitchPx - deg * 2.5;
      ctx.beginPath(); ctx.moveTo(-26, py); ctx.lineTo(26, py); ctx.stroke();
    }
    const vig = ctx.createRadialGradient(0, 0, ahR * 0.45, 0, 0, ahR);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = vig; ctx.fillRect(-ahR, -ahR, ahR * 2, ahR * 2);
    ctx.restore();
    ctx.strokeStyle = '#ffaa3b'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ahX - 44, ahY); ctx.lineTo(ahX - 14, ahY); ctx.lineTo(ahX - 14, ahY + 11);
    ctx.moveTo(ahX + 44, ahY); ctx.lineTo(ahX + 14, ahY); ctx.lineTo(ahX + 14, ahY + 11);
    ctx.stroke();
    drawGlassGlare(ahX, ahY, ahR);

    // 3. Dual-Needle Altimeter
    const altShort = -Math.PI / 2 + ((altFt % 10000) / 10000) * Math.PI * 2;
    const altLong = -Math.PI / 2 + ((altFt % 1000) / 1000) * Math.PI * 2;
    drawAnalogDial(572, 174, 84, 'ALTITUDE', '29.92 INHG', String(altFt), altLong, '#58ff9c', null, null, altShort);

    // 4. HSI Compass Rose
    const hsiX = 776; const hsiY = 174; const hsiR = 82;
    ctx.save();
    ctx.beginPath(); ctx.arc(hsiX, hsiY, hsiR, 0, Math.PI * 2); ctx.fillStyle = '#08111b'; ctx.fill();
    ctx.translate(hsiX, hsiY); ctx.rotate(-state.headingDeg * UNITS.DEG_TO_RAD);
    const dirs = ['N', 'E', 'S', 'W'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (hsiR - 14), Math.sin(a) * (hsiR - 14));
      ctx.lineTo(Math.cos(a) * (hsiR - 3), Math.sin(a) * (hsiR - 3));
      ctx.strokeStyle = i % 3 === 0 ? '#ffaa3b' : '#7391a8'; ctx.lineWidth = i % 3 === 0 ? 3 : 1.5; ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = i === 0 ? '#ff6240' : '#eef6fc'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(dirs[i / 3], Math.cos(a) * (hsiR - 28), Math.sin(a) * (hsiR - 28));
      }
    }
    ctx.restore();
    ctx.strokeStyle = '#ffaa3b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hsiX, hsiY - 18); ctx.lineTo(hsiX, hsiY + 18); ctx.moveTo(hsiX - 18, hsiY + 2); ctx.lineTo(hsiX + 18, hsiY + 2); ctx.stroke();
    ctx.fillStyle = '#58ff9c'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${String(hdgDeg).padStart(3, '0')}°`, hsiX, hsiY + 50);
    drawGlassGlare(hsiX, hsiY, hsiR);

    // 5. Right Glass MFD: Mini Moving-Map Runway Radar + Engine/Fuel/Hull + 3-Green Gear
    const mfdX = 880;
    ctx.fillStyle = '#07111a'; ctx.fillRect(mfdX, 50, 126, 242);
    ctx.strokeStyle = '#4e6f8c'; ctx.lineWidth = 2; ctx.strokeRect(mfdX, 50, 126, 242);

    // Live mini moving-map box at top of right MFD
    const mx = mfdX + 63; const my = 91; const mr = 34;
    ctx.save();
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fillStyle = '#0b1c2a'; ctx.fill();
    ctx.strokeStyle = 'rgba(77,230,255,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.clip();
    const hr = state.headingDeg * UNITS.DEG_TO_RAD;
    const ch = Math.cos(hr); const sh = Math.sin(hr);
    for (const rwy of RUNWAYS) {
      const dx = rwy.centerX - state.position.x; const dz = rwy.centerZ - state.position.z;
      const rx = (dx * ch + dz * sh) / 1400 * mr; const ry = (-dx * sh + dz * ch) / 1400 * mr;
      ctx.fillStyle = rwy.type === 'carrier' ? '#4de6ff' : '#58ff9c';
      ctx.fillRect(mx + rx - 4, my + ry - 2, 8, 4);
    }
    if (mission?.waypointPos) {
      const dx = mission.waypointPos.x - state.position.x; const dz = mission.waypointPos.z - state.position.z;
      const rx = Math.max(-mr + 5, Math.min(mr - 5, (dx * ch + dz * sh) / 1400 * mr));
      const ry = Math.max(-mr + 5, Math.min(mr - 5, (-dx * sh + dz * ch) / 1400 * mr));
      ctx.fillStyle = '#ffaa3b'; ctx.fillRect(mx + rx - 3, my + ry - 3, 6, 6);
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(mx, my - 5); ctx.lineTo(mx + 4, my + 4); ctx.lineTo(mx - 4, my + 4); ctx.closePath(); ctx.fill();
    ctx.restore();

    const drawBar = (lbl, pct, col, y) => {
      ctx.textAlign = 'left'; ctx.font = 'bold 12px monospace'; ctx.fillStyle = col;
      ctx.fillText(`${lbl} ${pct}%`, mfdX + 10, y);
      ctx.fillStyle = '#1b2c3b'; ctx.fillRect(mfdX + 10, y + 4, 106, 7);
      ctx.fillStyle = col; ctx.fillRect(mfdX + 10, y + 4, Math.max(0, Math.min(106, pct * 1.06)), 7);
    };
    drawBar('THR', Math.round(state.throttle * 100), state.throttle > 0.85 ? '#4de6ff' : '#ffaa3b', 142);
    drawBar('FUEL', Math.round(state.fuelRatio * 100), state.lowFuel ? '#ffaa3b' : '#4de6ff', 170);
    drawBar('HULL', Math.round(state.hull), state.hull < 65 ? '#ff555e' : '#52f29c', 198);

    ctx.fillStyle = '#a4c2d6'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left';
    ctx.fillText('GEAR 3-GRN', mfdX + 10, 226);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(mfdX + 24 + i * 32, 244, 8, 0, Math.PI * 2);
      ctx.fillStyle = state.gearDown ? '#3dff88' : '#263440'; ctx.fill();
      ctx.strokeStyle = state.gearDown ? '#c7ffdc' : '#4d6073'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = state.flapIndex > 0 ? '#4de6ff' : '#7b95ab'; ctx.font = 'bold 12px monospace';
    ctx.fillText(`FLP: ${FLAP_MODES[state.flapIndex].label}`, mfdX + 10, 270);

    // Top illuminated annunciator strip
    const ann = [
      { label: 'MASTER WARN', active: state.stalling || state.overspeed || state.bingoFuel, bg: '#d92b3a', fg: '#ffffff' },
      { label: 'ILS LOCK', active: state.gearDown, bg: '#1b6e47', fg: '#7dffb5' },
      { label: 'GEAR 3-GRN', active: state.gearDown, bg: '#1e7849', fg: '#7dffb5' },
      { label: `FLAP ${FLAP_MODES[state.flapIndex].label}`, active: state.flapIndex > 0, bg: '#1b5f7a', fg: '#80eeff' },
      { label: `VSI ${vsiFpm >= 0 ? '+' : ''}${vsiFpm}`, active: true, bg: '#152433', fg: '#58ff9c' },
    ];
    let ax = 48;
    for (const a of ann) {
      ctx.fillStyle = a.active ? a.bg : '#18222e'; ctx.fillRect(ax, 18, 162, 24);
      ctx.strokeStyle = a.active ? a.fg : '#334454'; ctx.lineWidth = 1.5; ctx.strokeRect(ax, 18, 162, 24);
      ctx.fillStyle = a.active ? a.fg : '#556a7d'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      ctx.fillText(a.label, ax + 81, 35); ax += 172;
    }

    // Bottom avionics COM/NAV & telemetry strip
    ctx.fillStyle = '#08111a'; ctx.fillRect(48, 304, 956, 56);
    ctx.strokeStyle = '#385269'; ctx.lineWidth = 2; ctx.strokeRect(48, 304, 956, 56);
    ctx.fillStyle = '#58ff9c'; ctx.font = 'bold 19px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`COM1 118.70 SOLSTICE TWR   NAV1 109.50 ILS-09   AOA ${state.aoaDeg.toFixed(1)}°   ${state.gForce.toFixed(1)}G`, 66, 338);
    texture.needsUpdate = true;
  }

  return { texture, redraw };
}

export function buildMechanicalCockpit(materials) {
  const cockpitCanvas = createLiveCockpitCanvas();
  const rig = new THREE.Group();
  rig.name = 'MechanicalCockpitInterior';

  const coamingBump = createGlareshieldBumpTexture();
  const coamingMat = new THREE.MeshStandardMaterial({ color: 0x1b222b, bumpMap: coamingBump, bumpScale: 0.015, roughness: 0.86, metalness: 0.14 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x4b5c6e, roughness: 0.34, metalness: 0.78 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x141b24, roughness: 0.58, metalness: 0.52 });

  // Matte anti-glare stitched glareshield hood + tapered lip
  const coaming = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.09, 0.56), coamingMat);
  coaming.position.set(0, 0.89, -2.14);
  const coamingLip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 2.16, 12), coamingMat);
  coamingLip.rotation.z = Math.PI / 2; coamingLip.position.set(0, 0.89, -1.86);

  // Backlit 3D instrument dashboard + 4 physical machined cylindrical bezels + toggle switches
  const dashGroup = new THREE.Group();
  dashGroup.position.set(0, 0.52, -2.02); dashGroup.rotation.x = -0.22;
  const dashBacking = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.80, 0.12), darkMetal); dashBacking.position.z = -0.07;
  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.90, 0.70), new THREE.MeshBasicMaterial({ map: cockpitCanvas.texture }));
  dashGroup.add(dashBacking, dashScreen);

  const dialSpecs = [
    { u: 134 / 1024, v: 174 / 384, r: 0.168 }, { u: 354 / 1024, v: 174 / 384, r: 0.186 },
    { u: 572 / 1024, v: 174 / 384, r: 0.168 }, { u: 776 / 1024, v: 174 / 384, r: 0.164 },
  ];
  for (const d of dialSpecs) {
    const bx = (d.u - 0.5) * 1.90; const by = (0.5 - d.v) * 0.70;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.015, 10, 32), bezelMat);
    ring.position.set(bx, by, 0.012); dashGroup.add(ring);
  }
  // Physical metallic toggle switches along lower panel rail
  for (let i = 0; i < 6; i++) {
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.045, 6), bezelMat);
    sw.rotation.x = 0.65; sw.position.set(-0.78 + i * 0.075, -0.31, 0.02);
    dashGroup.add(sw);
  }

  // Side consoles + raised left-hand throttle quadrant + visible flight stick grip
  const leftConsole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 1.35), coamingMat); leftConsole.position.set(-1.16, 0.36, -1.45);
  const rightConsole = leftConsole.clone(); rightConsole.position.x = 1.16;

  const throttlePivot = new THREE.Group(); throttlePivot.position.set(-0.98, 0.44, -1.56);
  const thrArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.24, 8), bezelMat); thrArm.position.y = 0.12;
  const thrGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.11, 10), materials.vermilionMat);
  thrGrip.rotation.z = Math.PI / 2; thrGrip.position.y = 0.24;
  throttlePivot.add(thrArm, thrGrip);

  const stickPivot = new THREE.Group(); stickPivot.position.set(0, 0.08, -1.58);
  const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.026, 0.34, 8), darkMetal); stickShaft.position.y = 0.17;
  const stickTop = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.085, 0.065), materials.charcoalMat); stickTop.position.y = 0.34;
  const triggerBtn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), materials.vermilionMat); triggerBtn.position.set(0, 0.36, 0.032);
  stickPivot.add(stickShaft, stickTop, triggerBtn);

  // Sleek 3-light AoA Indexer pod beside left HUD rail (replaces chunky box!)
  const aoaPod = new THREE.Group(); aoaPod.position.set(-0.42, 1.07, -2.06);
  const aoaHousing = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.145, 0.055), darkMetal);
  const aoaFast = new THREE.Mesh(new THREE.CircleGeometry(0.014, 10), new THREE.MeshBasicMaterial({ color: 0xffaa3b })); aoaFast.position.set(0, 0.042, 0.029);
  const aoaOn = new THREE.Mesh(new THREE.CircleGeometry(0.016, 10), new THREE.MeshBasicMaterial({ color: 0x3dff88 })); aoaOn.position.set(0, 0, 0.029);
  const aoaSlow = new THREE.Mesh(new THREE.CircleGeometry(0.014, 10), new THREE.MeshBasicMaterial({ color: 0xff4655 })); aoaSlow.position.set(0, -0.042, 0.029);
  aoaPod.add(aoaHousing, aoaFast, aoaOn, aoaSlow);

  // Low-slung nose cowling visible past the windshield
  const noseHood = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 2.5, 14), materials.creamMat);
  noseHood.rotation.x = Math.PI / 2; noseHood.position.set(0, 0.24, -3.75);
  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 2.2), materials.charcoalMat);
  noseStripe.position.set(0, 0.64, -3.55); noseStripe.rotation.x = 0.14;

  // Sleek matte anodized canopy frame bow + collimated HUD glass combiner
  const frontBow = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.024, 8, 36, Math.PI), coamingMat);
  frontBow.position.set(0, 0.85, -2.06);
  const hudBase = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.028, 0.055), darkMetal); hudBase.position.set(0, 0.94, -2.05);
  const hudRailL = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.42, 0.020), bezelMat); hudRailL.position.set(-0.33, 1.15, -2.08); hudRailL.rotation.x = -0.15;
  const hudRailR = hudRailL.clone(); hudRailR.position.x = 0.33;
  const hudGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.42), new THREE.MeshBasicMaterial({ color: 0x58ff9c, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }));
  hudGlass.position.set(0, 1.15, -2.08); hudGlass.rotation.x = -0.15;

  rig.add(coaming, coamingLip, dashGroup, leftConsole, rightConsole, throttlePivot, stickPivot, aoaPod, noseHood, noseStripe, frontBow, hudBase, hudRailL, hudRailR, hudGlass);
  rig.visible = false;

  return {
    rig,
    updateCockpit(state, forceRedraw = false, mission = null) {
      throttlePivot.rotation.x = -0.35 + state.throttle * 0.72;
      stickPivot.rotation.x = state.elevatorDeflect * 0.25;
      stickPivot.rotation.z = -state.aileronDeflect * 0.28;
      // Live AoA Indexer lighting (green on-speed 2°–8°, amber fast, red slow/stall)
      aoaFast.material.color.setHex(state.aoaDeg < 2.2 ? 0xffaa3b : 0x2a241a);
      aoaOn.material.color.setHex(state.aoaDeg >= 2.2 && state.aoaDeg <= 8.5 ? 0x3dff88 : 0x162b1f);
      aoaSlow.material.color.setHex(state.aoaDeg > 8.5 || state.stalling ? 0xff4655 : 0x2b161a);
      if (forceRedraw) cockpitCanvas.redraw(state, mission);
    },
    redrawPanel: cockpitCanvas.redraw,
  };
}
