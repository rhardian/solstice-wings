// Sculpted 3D Mechanical & Glass Cockpit: contoured glareshield brow with illuminated pushbuttons,
// riveted 3-piece canopy framing with rear-view mirrors, AoA indexer, 4 machined 3D dials,
// live Moving-Map Radar MFD, illuminated console switches, and animated 3D HOTAS stick & throttle.

import * as THREE from 'three';
import { FLAP_MODES, RUNWAYS, UNITS } from './config.js';

function createGlareshieldBumpTexture() {
  const s = 128; const c = document.createElement('canvas'); c.width = c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#787878'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#929292' : '#5e5e5e';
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
    g.addColorStop(0, 'rgba(215,240,255,0.18)');
    g.addColorStop(0.45, 'rgba(215,240,255,0.03)');
    g.addColorStop(1, 'rgba(215,240,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx - r * 0.22, cy - r * 0.36, r * 0.78, r * 0.44, -0.32, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawAnalogDial(cx, cy, r, label, unit, valueText, needleAngle, accent, greenArc, redArc, secondAngle = null) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.fillStyle = '#2a3644'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const faceG = ctx.createRadialGradient(cx - r * 0.22, cy - r * 0.22, 4, cx, cy, r);
    faceG.addColorStop(0, '#172636'); faceG.addColorStop(1, '#060c14');
    ctx.fillStyle = faceG; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#627a91'; ctx.stroke();

    if (greenArc) { ctx.beginPath(); ctx.arc(cx, cy, r - 8, greenArc[0], greenArc[1]); ctx.strokeStyle = '#3de085'; ctx.lineWidth = 5; ctx.stroke(); }
    if (redArc) { ctx.beginPath(); ctx.arc(cx, cy, r - 8, redArc[0], redArc[1]); ctx.strokeStyle = '#ff4757'; ctx.lineWidth = 5; ctx.stroke(); }

    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 - Math.PI / 2; const maj = i % 3 === 0;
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
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px monospace'; ctx.fillText(valueText, cx, cy + r * 0.25 + 19);
    ctx.fillStyle = '#7ba1ba'; ctx.font = 'bold 11px monospace'; ctx.fillText(unit, cx, cy + r * 0.72);
    drawGlassGlare(cx, cy, r);
    ctx.restore();
  }

  function redraw(state, mission = null) {
    const bg = ctx.createLinearGradient(0, 0, 0, 384);
    bg.addColorStop(0, '#25303e'); bg.addColorStop(1, '#121922');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = '#42566b'; ctx.lineWidth = 4; ctx.strokeRect(6, 6, 1012, 372);

    ctx.fillStyle = '#708499';
    for (const [rx, ry] of [[24, 24], [1000, 24], [24, 360], [1000, 360], [244, 68], [464, 68], [678, 68]]) {
      ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    const speedKt = Math.round(state.airspeedMps * UNITS.MPS_TO_KNOTS);
    const altFt = Math.round(state.altitudeM * UNITS.METERS_TO_FEET);
    const hdgDeg = Math.round(state.headingDeg);
    const vsiFpm = Math.round(state.verticalSpeedMps * UNITS.MPS_TO_FPM);

    drawAnalogDial(134, 174, 84, 'AIRSPEED', 'KNOTS', String(speedKt), -Math.PI * 0.8 + Math.min(1, speedKt / 260) * Math.PI * 1.6, '#52ebff', [-1.85, 0.52], [0.52, 0.92]);

    // Shaded 3D Spherical Artificial Horizon
    const ahX = 354; const ahY = 174; const ahR = 94;
    ctx.save();
    ctx.beginPath(); ctx.arc(ahX, ahY, ahR, 0, Math.PI * 2); ctx.clip();
    ctx.translate(ahX, ahY); ctx.rotate(-state.rollDeg * UNITS.DEG_TO_RAD);
    const pitchPx = Math.max(-60, Math.min(60, state.pitchDeg * 2.5));
    const skyG = ctx.createLinearGradient(0, -140 + pitchPx, 0, pitchPx);
    skyG.addColorStop(0, '#0f4c8a'); skyG.addColorStop(1, '#3fa8eb');
    ctx.fillStyle = skyG; ctx.fillRect(-130, -160 + pitchPx, 260, 160);
    const gndG = ctx.createLinearGradient(0, pitchPx, 0, 140 + pitchPx);
    gndG.addColorStop(0, '#9e6230'); gndG.addColorStop(1, '#472610');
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

    drawAnalogDial(572, 174, 84, 'ALTITUDE', '29.92 INHG', String(altFt), -Math.PI / 2 + ((altFt % 1000) / 1000) * Math.PI * 2, '#58ff9c', null, null, -Math.PI / 2 + ((altFt % 10000) / 10000) * Math.PI * 2);

    // HSI Compass Rose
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

    // Right Glass MFD: Moving-Map Runway Radar + THR/FUEL/HULL + 3-Green Gear
    const mfdX = 880;
    ctx.fillStyle = '#07111a'; ctx.fillRect(mfdX, 50, 126, 232);
    ctx.strokeStyle = '#4e6f8c'; ctx.lineWidth = 2; ctx.strokeRect(mfdX, 50, 126, 232);

    const mx = mfdX + 63; const my = 90; const mr = 33;
    ctx.save();
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fillStyle = '#0b1d2c'; ctx.fill();
    ctx.strokeStyle = 'rgba(77,230,255,0.48)'; ctx.lineWidth = 1.4; ctx.stroke();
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
    drawBar('THR', Math.round(state.throttle * 100), state.throttle > 0.85 ? '#4de6ff' : '#ffaa3b', 140);
    drawBar('FUEL', Math.round(state.fuelRatio * 100), state.lowFuel ? '#ffaa3b' : '#4de6ff', 168);
    drawBar('HULL', Math.round(state.hull), state.hull < 65 ? '#ff555e' : '#52f29c', 196);

    ctx.fillStyle = '#a4c2d6'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left';
    ctx.fillText('GEAR 3-GRN', mfdX + 10, 224);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(mfdX + 24 + i * 32, 241, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = state.gearDown ? '#3dff88' : '#263440'; ctx.fill();
      ctx.strokeStyle = state.gearDown ? '#c7ffdc' : '#4d6073'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = state.flapIndex > 0 ? '#4de6ff' : '#7b95ab'; ctx.font = 'bold 12px monospace';
    ctx.fillText(`FLP: ${FLAP_MODES[state.flapIndex].label}`, mfdX + 10, 266);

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

    ctx.fillStyle = '#08111a'; ctx.fillRect(48, 302, 956, 56);
    ctx.strokeStyle = '#385269'; ctx.lineWidth = 2; ctx.strokeRect(48, 302, 956, 56);
    ctx.fillStyle = '#58ff9c'; ctx.font = 'bold 19px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`COM1 118.70 SOLSTICE TWR   NAV1 109.50 ILS-09   AOA ${state.aoaDeg.toFixed(1)}°   ${state.gForce.toFixed(1)}G`, 66, 336);
    texture.needsUpdate = true;
  }

  return { texture, redraw };
}

export function buildMechanicalCockpit(materials) {
  const cockpitCanvas = createLiveCockpitCanvas();
  const rig = new THREE.Group();
  rig.name = 'MechanicalCockpitInterior';

  const coamingBump = createGlareshieldBumpTexture();
  const coamingMat = new THREE.MeshStandardMaterial({ color: 0x222b36, bumpMap: coamingBump, bumpScale: 0.016, roughness: 0.80, metalness: 0.22 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x384656, roughness: 0.44, metalness: 0.68 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x56687c, roughness: 0.30, metalness: 0.82 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x151d26, roughness: 0.56, metalness: 0.54 });

  // Contoured fighter glareshield brow: raised center HUD visor + sloped side wings for wider scenic visibility!
  const centerHood = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.56), coamingMat);
  centerHood.position.set(0, 0.89, -2.12);
  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.52), coamingMat);
  leftBrow.position.set(-0.74, 0.82, -2.10); leftBrow.rotation.z = 0.19;
  const rightBrow = leftBrow.clone(); rightBrow.position.x = 0.74; rightBrow.rotation.z = -0.19;

  // Illuminated Master Caution & Autopilot pushbuttons embedded along the glareshield lip
  for (const [bx, by, col] of [[-0.54, 0.86, 0xffaa3b], [-0.46, 0.88, 0x3dff88], [0.46, 0.88, 0x4de6ff], [0.54, 0.86, 0x3dff88]]) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.026, 0.03), new THREE.MeshBasicMaterial({ color: col }));
    btn.position.set(bx, by, -1.84); rig.add(btn);
  }

  // Backlit 3D instrument dashboard + 4 physical machined cylindrical bezels + toggle switches
  const dashGroup = new THREE.Group();
  dashGroup.position.set(0, 0.51, -2.02); dashGroup.rotation.x = -0.22;
  const dashBacking = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.80, 0.12), darkMetal); dashBacking.position.z = -0.07;
  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.90, 0.70), new THREE.MeshBasicMaterial({ map: cockpitCanvas.texture }));
  dashGroup.add(dashBacking, dashScreen);

  for (const d of [
    { u: 134 / 1024, v: 174 / 384, r: 0.168 }, { u: 354 / 1024, v: 174 / 384, r: 0.186 },
    { u: 572 / 1024, v: 174 / 384, r: 0.168 }, { u: 776 / 1024, v: 174 / 384, r: 0.164 },
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.015, 10, 32), bezelMat);
    ring.position.set((d.u - 0.5) * 1.90, (0.5 - d.v) * 0.70, 0.012);
    dashGroup.add(ring);
  }
  for (let i = 0; i < 6; i++) {
    const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.045, 6), bezelMat);
    sw.rotation.x = 0.65; sw.position.set(-0.78 + i * 0.075, -0.31, 0.02); dashGroup.add(sw);
  }

  // Side consoles + visible left throttle grip + center HOTAS stick grip
  const leftConsole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 1.35), coamingMat); leftConsole.position.set(-1.12, 0.38, -1.45);
  const rightConsole = leftConsole.clone(); rightConsole.position.x = 1.12;

  const throttlePivot = new THREE.Group(); throttlePivot.position.set(-0.92, 0.48, -1.56);
  const thrArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.24, 8), bezelMat); thrArm.position.y = 0.12;
  const thrGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.12, 10), materials.vermilionMat);
  thrGrip.rotation.z = Math.PI / 2; thrGrip.position.y = 0.24;
  throttlePivot.add(thrArm, thrGrip);

  const stickPivot = new THREE.Group(); stickPivot.position.set(0, 0.14, -1.54);
  const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.026, 0.36, 8), darkMetal); stickShaft.position.y = 0.18;
  const stickTop = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.095, 0.072), materials.charcoalMat); stickTop.position.y = 0.36;
  const triggerBtn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), materials.vermilionMat); triggerBtn.position.set(0, 0.39, 0.034);
  stickPivot.add(stickShaft, stickTop, triggerBtn);

  // 3-light AoA Indexer pod beside left HUD rail
  const aoaPod = new THREE.Group(); aoaPod.position.set(-0.41, 1.07, -2.06);
  const aoaHousing = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.14, 0.052), darkMetal);
  const aoaFast = new THREE.Mesh(new THREE.CircleGeometry(0.014, 10), new THREE.MeshBasicMaterial({ color: 0xffaa3b })); aoaFast.position.set(0, 0.04, 0.028);
  const aoaOn = new THREE.Mesh(new THREE.CircleGeometry(0.016, 10), new THREE.MeshBasicMaterial({ color: 0x3dff88 })); aoaOn.position.set(0, 0, 0.028);
  const aoaSlow = new THREE.Mesh(new THREE.CircleGeometry(0.014, 10), new THREE.MeshBasicMaterial({ color: 0xff4655 })); aoaSlow.position.set(0, -0.04, 0.028);
  aoaPod.add(aoaHousing, aoaFast, aoaOn, aoaSlow);

  const noseHood = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 2.5, 14), materials.creamMat);
  noseHood.rotation.x = Math.PI / 2; noseHood.position.set(0, 0.22, -3.75);
  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 2.2), materials.charcoalMat);
  noseStripe.position.set(0, 0.62, -3.55); noseStripe.rotation.x = 0.14;

  // Metallic 3-piece fighter windscreen frame + twin rear-view mirrors positioned cleanly outside HUD tapes
  const frontBow = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.026, 8, 36, Math.PI), frameMat);
  frontBow.position.set(0, 0.84, -2.04);
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.78, 0.036), frameMat);
    strut.position.set(side * 0.92, 1.18, -2.02); strut.rotation.z = side * 0.36;
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.025), bezelMat);
    mirror.position.set(side * 0.78, 1.52, -1.98); mirror.rotation.z = -side * 0.16;
    rig.add(strut, mirror);
  }

  const hudBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.026, 0.055), bezelMat); hudBase.position.set(0, 0.94, -2.05);
  const hudRailL = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.42, 0.020), bezelMat); hudRailL.position.set(-0.32, 1.15, -2.08); hudRailL.rotation.x = -0.15;
  const hudRailR = hudRailL.clone(); hudRailR.position.x = 0.32;
  const hudGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshBasicMaterial({ color: 0x58ff9c, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }));
  hudGlass.position.set(0, 1.15, -2.08); hudGlass.rotation.x = -0.15;

  rig.add(centerHood, leftBrow, rightBrow, dashGroup, leftConsole, rightConsole, throttlePivot, stickPivot, aoaPod, noseHood, noseStripe, frontBow, hudBase, hudRailL, hudRailR, hudGlass);
  rig.visible = false;

  return {
    rig,
    updateCockpit(state, forceRedraw = false, mission = null) {
      throttlePivot.rotation.x = -0.35 + state.throttle * 0.72;
      stickPivot.rotation.x = state.elevatorDeflect * 0.25;
      stickPivot.rotation.z = -state.aileronDeflect * 0.28;
      aoaFast.material.color.setHex(state.aoaDeg < 2.2 ? 0xffaa3b : 0x2a241a);
      aoaOn.material.color.setHex(state.aoaDeg >= 2.2 && state.aoaDeg <= 8.5 ? 0x3dff88 : 0x162b1f);
      aoaSlow.material.color.setHex(state.aoaDeg > 8.5 || state.stalling ? 0xff4655 : 0x2b161a);
      if (forceRedraw) cockpitCanvas.redraw(state, mission);
    },
    redrawPanel: cockpitCanvas.redraw,
  };
}
