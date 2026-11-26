// Collimated aviation HUD & flown-looking cockpit/chase instruments rendered on a crisp high-DPI 2D canvas.
// Displays pitch ladder, velocity vector, airspeed/altitude/heading tapes, ILS glideslope, attitude ball,
// fuel/hull/throttle gauges, sortie objectives, and tactical navigation radar.

import { AIRCRAFT_SPEC, FLAP_MODES, RUNWAYS, UNITS } from './config.js';

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function headingCardinal(deg) {
  return CARDINALS[Math.round(((deg % 360) / 45)) % 8];
}

function normalizeAngleDeg(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  return d;
}

export function createHudRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let cssW = 1280;
  let cssH = 800;

  function resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = w;
    cssH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawRoundedBox(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  /**
   * Draws center collimated HUD: artificial pitch ladder, bank angle arc, bore-sight reticle, and ILS glideslope bars.
   */
  function drawCollimatedHud(state, mission, isCockpit) {
    const cx = cssW * 0.5;
    const cy = isCockpit ? cssH * 0.36 : cssH * 0.44;
    const hudColor = state.stalling || state.overspeed ? '#ff555e' : '#58ff9c';
    const hudDim = state.stalling || state.overspeed ? 'rgba(255, 85, 94, 0.52)' : 'rgba(88, 255, 156, 0.52)';

    ctx.save();
    ctx.strokeStyle = hudColor;
    ctx.fillStyle = hudColor;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 4;

    // Clipped center pitch ladder
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - 170, cy - 135, 340, 270);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(-state.rollDeg * UNITS.DEG_TO_RAD);

    const pxPerDeg = 6.2;
    for (let deg = -40; deg <= 40; deg += 10) {
      const y = (state.pitchDeg - deg) * pxPerDeg;
      if (Math.abs(y) > 150) continue;
      const isHorizon = deg === 0;
      const halfSpan = isHorizon ? 120 : 58;
      const gap = isHorizon ? 26 : 22;

      ctx.lineWidth = isHorizon ? 2.2 : 1.5;
      ctx.setLineDash(deg < 0 ? [7, 5] : []);
      ctx.beginPath();
      ctx.moveTo(-halfSpan, y);
      ctx.lineTo(-gap, y);
      ctx.moveTo(gap, y);
      ctx.lineTo(halfSpan, y);
      ctx.stroke();

      if (!isHorizon) {
        const tickDir = deg > 0 ? 7 : -7;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(-halfSpan, y);
        ctx.lineTo(-halfSpan, y + tickDir);
        ctx.moveTo(halfSpan, y);
        ctx.lineTo(halfSpan, y + tickDir);
        ctx.stroke();

        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(String(deg), -halfSpan - 6, y + 4);
        ctx.textAlign = 'left';
        ctx.fillText(String(deg), halfSpan + 6, y + 4);
      }
    }
    ctx.restore();

    // Bank angle top arc
    const arcR = 132;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = hudDim;
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.stroke();

    const bankMarks = [-45, -30, -15, 0, 15, 30, 45];
    for (const m of bankMarks) {
      const a = -Math.PI / 2 + m * UNITS.DEG_TO_RAD;
      const len = m === 0 ? 10 : 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * arcR, cy + Math.sin(a) * arcR);
      ctx.lineTo(cx + Math.cos(a) * (arcR + len), cy + Math.sin(a) * (arcR + len));
      ctx.stroke();
    }

    // Active roll pointer triangle
    const rollClamp = Math.max(-45, Math.min(45, state.rollDeg));
    const ra = -Math.PI / 2 - rollClamp * UNITS.DEG_TO_RAD;
    ctx.fillStyle = '#ffaa3b';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ra) * (arcR - 4), cy + Math.sin(ra) * (arcR - 4), 4, 0, Math.PI * 2);
    ctx.fill();

    // Fixed bore-sight aircraft datum wings + flight path velocity vector
    ctx.strokeStyle = '#ffaa3b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx - 8, cy);
    ctx.lineTo(cx - 8, cy + 7);
    ctx.moveTo(cx + 24, cy);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx + 8, cy + 7);
    ctx.stroke();

    const vvOffsetY = Math.max(-55, Math.min(55, state.aoaDeg * 3.2));
    ctx.strokeStyle = hudColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + vvOffsetY, 6, 0, Math.PI * 2);
    ctx.moveTo(cx - 16, cy + vvOffsetY);
    ctx.lineTo(cx - 6, cy + vvOffsetY);
    ctx.moveTo(cx + 6, cy + vvOffsetY);
    ctx.lineTo(cx + 16, cy + vvOffsetY);
    ctx.moveTo(cx, cy + vvOffsetY - 6);
    ctx.lineTo(cx, cy + vvOffsetY - 12);
    ctx.stroke();

    // ILS glideslope / localizer diamond indicator when approaching a runway
    const rwy = mission.targetRunway;
    const distRwy = Math.hypot(rwy.centerX - state.position.x, rwy.centerZ - state.position.z);
    if (distRwy < 1350 && !state.onGround && (mission.objectivesDone || state.gearDown)) {
      const idealAlt = rwy.elevation + Math.tan(rwy.glideslopeDeg * UNITS.DEG_TO_RAD) * distRwy;
      const altErr = Math.max(-1, Math.min(1, (state.position.y - idealAlt) / 55));
      const gsX = cx + 166;
      ctx.strokeStyle = 'rgba(77, 230, 255, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gsX, cy - 54);
      ctx.lineTo(gsX, cy + 54);
      ctx.stroke();
      ctx.fillStyle = Math.abs(altErr) < 0.28 ? '#58ff9c' : '#ffaa3b';
      const dy = cy + altErr * 48;
      ctx.beginPath();
      ctx.moveTo(gsX, dy - 6);
      ctx.lineTo(gsX + 6, dy);
      ctx.lineTo(gsX, dy + 6);
      ctx.lineTo(gsX - 6, dy);
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4de6ff';
      ctx.fillText('ILS GS', gsX, cy - 62);
    }

    // Center warning flash banner (STALL / OVERSPEED / BINGO FUEL / PULL UP)
    let warnText = '';
    if (state.stalling) warnText = 'STALL — NOSE DOWN · ADD THROTTLE';
    else if (state.overspeed) warnText = 'OVERSPEED Vne — CUT THROTTLE / AIRBRAKE (B)';
    else if (state.bingoFuel) warnText = 'BINGO FUEL — DIVERT TO NEAREST RUNWAY';
    else if (!state.onGround && state.aglM < 32 && state.verticalSpeedMps < -6.5) warnText = 'TERRAIN PULL UP';

    if (warnText) {
      drawRoundedBox(cx - 185, cy + 148, 370, 28, 7, 'rgba(170, 22, 34, 0.85)', '#ff6b78');
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(warnText, cx, cy + 167);
    }

    ctx.restore();
  }

  /**
   * Draws top compass heading tape, left airspeed & throttle tape, and right altitude & VSI tape.
   */
  function drawPrimaryFlightTapes(state, mission) {
    const cx = cssW * 0.5;
    const cy = cssH * 0.44;
    const speedKt = Math.round(state.airspeedMps * UNITS.MPS_TO_KNOTS);
    const altFt = Math.round(state.altitudeM * UNITS.METERS_TO_FEET);
    const aglFt = Math.round(state.aglM * UNITS.METERS_TO_FEET);
    const vsiFpm = Math.round(state.verticalSpeedMps * UNITS.MPS_TO_FPM);
    const hdg = Math.round(state.headingDeg);

    // 1. TOP HEADING COMPASS TAPE
    const compW = 360;
    const compX = cx - compW * 0.5;
    const compY = 18;
    drawRoundedBox(compX, compY, compW, 44, 10, 'rgba(8, 17, 29, 0.72)', 'rgba(128, 198, 226, 0.35)');

    ctx.save();
    ctx.beginPath();
    ctx.rect(compX + 8, compY + 2, compW - 16, 40);
    ctx.clip();

    const pxPerDegH = 3.2;
    const startDeg = Math.floor((state.headingDeg - 65) / 5) * 5;
    const endDeg = startDeg + 135;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';

    for (let d = startDeg; d <= endDeg; d += 5) {
      const diff = d - state.headingDeg;
      const x = cx + diff * pxPerDegH;
      const wrapped = ((d % 360) + 360) % 360;
      const major = wrapped % 15 === 0;
      ctx.strokeStyle = major ? '#d7edf9' : 'rgba(154, 194, 214, 0.45)';
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(x, compY + 42);
      ctx.lineTo(x, compY + (major ? 28 : 34));
      ctx.stroke();

      if (wrapped % 30 === 0) {
        const lbl = wrapped === 0 ? 'N' : wrapped === 90 ? 'E' : wrapped === 180 ? 'S' : wrapped === 270 ? 'W' : String(wrapped / 10).padStart(2, '0');
        ctx.fillStyle = wrapped % 90 === 0 ? '#ffaa3b' : '#b8d7e8';
        ctx.fillText(lbl, x, compY + 22);
      }
    }

    // Waypoint heading diamond bug on compass tape
    const dxW = mission.waypointPos.x - state.position.x;
    const dzW = mission.waypointPos.z - state.position.z;
    const wpBearing = ((Math.atan2(dxW, -dzW) * UNITS.RAD_TO_DEG) % 360 + 360) % 360;
    const relBearing = normalizeAngleDeg(wpBearing - state.headingDeg);
    const bugX = Math.max(compX + 16, Math.min(compX + compW - 16, cx + relBearing * pxPerDegH));
    ctx.fillStyle = mission.waypointType === 'runway' ? '#52f29c' : '#ffaa3b';
    ctx.beginPath();
    ctx.moveTo(bugX, compY + 4);
    ctx.lineTo(bugX + 6, compY + 11);
    ctx.lineTo(bugX, compY + 18);
    ctx.lineTo(bugX - 6, compY + 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Digital Heading Box centered below tape
    drawRoundedBox(cx - 56, compY + 46, 112, 24, 6, 'rgba(8, 18, 31, 0.88)', '#58ff9c');
    ctx.fillStyle = '#58ff9c';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`HDG ${String(hdg).padStart(3, '0')}° ${headingCardinal(hdg)}`, cx, compY + 63);

    // 2. LEFT AIRSPEED TAPE + THROTTLE BAR
    const spdX = Math.max(24, cx - 320);
    const tapeY = cy - 110;
    const tapeH = 220;
    drawRoundedBox(spdX, tapeY, 82, tapeH, 10, 'rgba(8, 17, 29, 0.68)', 'rgba(128, 198, 226, 0.32)');

    ctx.save();
    ctx.beginPath();
    ctx.rect(spdX + 2, tapeY + 4, 78, tapeH - 8);
    ctx.clip();
    const pxPerKt = 2.4;
    const minKt = Math.max(0, Math.floor((speedKt - 55) / 10) * 10);
    const maxKt = minKt + 120;
    const stallKt = Math.round((state.flapIndex > 0 ? AIRCRAFT_SPEC.STALL_SPEED_FLAPS_MPS : AIRCRAFT_SPEC.STALL_SPEED_CLEAN_MPS) * UNITS.MPS_TO_KNOTS);
    const redlineKt = Math.round(AIRCRAFT_SPEC.REDLINE_SPEED_MPS * UNITS.MPS_TO_KNOTS);

    for (let k = minKt; k <= maxKt; k += 10) {
      const y = cy - (k - speedKt) * pxPerKt;
      if (y < tapeY || y > tapeY + tapeH) continue;
      const major = k % 20 === 0;
      ctx.strokeStyle = k <= stallKt || k >= redlineKt ? '#ff555e' : '#b7d6e6';
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(spdX + 80, y);
      ctx.lineTo(spdX + (major ? 64 : 71), y);
      ctx.stroke();
      if (major) {
        ctx.fillStyle = k <= stallKt || k >= redlineKt ? '#ff6b74' : '#d2e8f5';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(String(k), spdX + 58, y + 4);
      }
    }
    ctx.restore();

    // Airspeed Digital Readout Callout
    drawRoundedBox(spdX - 8, cy - 18, 92, 36, 7, 'rgba(7, 17, 29, 0.92)', state.stalling ? '#ff555e' : '#4de6ff');
    ctx.fillStyle = '#9ac6db';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SPD KT', spdX, cy - 5);
    ctx.fillStyle = state.stalling ? '#ff636e' : '#ffffff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(String(speedKt).padStart(3, ' '), spdX + 2, cy + 13);

    // Throttle Vertical Bar beside airspeed tape
    const thrX = spdX - 24;
    drawRoundedBox(thrX, tapeY + 14, 14, tapeH - 28, 6, 'rgba(8, 17, 29, 0.78)', 'rgba(154, 210, 232, 0.3)');
    const thrFillH = (tapeH - 32) * state.throttle;
    ctx.fillStyle = state.throttle > 0.85 ? '#4de6ff' : '#ff9c3b';
    ctx.fillRect(thrX + 2, tapeY + tapeH - 16 - thrFillH, 10, thrFillH);
    ctx.fillStyle = '#d4e9f5';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('THR', thrX + 7, tapeY + 8);
    ctx.fillStyle = state.throttle > 0.85 ? '#4de6ff' : '#ffaa3b';
    ctx.fillText(`${Math.round(state.throttle * 100)}%`, thrX + 7, tapeY + tapeH + 10);

    // 3. RIGHT ALTITUDE TAPE + VSI
    const altX = Math.min(cssW - 106, cx + 238);
    drawRoundedBox(altX, tapeY, 84, tapeH, 10, 'rgba(8, 17, 29, 0.68)', 'rgba(128, 198, 226, 0.32)');

    ctx.save();
    ctx.beginPath();
    ctx.rect(altX + 2, tapeY + 4, 80, tapeH - 8);
    ctx.clip();
    const pxPerFt = 0.24;
    const minFt = Math.max(0, Math.floor((altFt - 500) / 100) * 100);
    const maxFt = minFt + 1100;
    for (let f = minFt; f <= maxFt; f += 100) {
      const y = cy - (f - altFt) * pxPerFt;
      if (y < tapeY || y > tapeY + tapeH) continue;
      const major = f % 200 === 0;
      ctx.strokeStyle = '#b7d6e6';
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(altX + 2, y);
      ctx.lineTo(altX + (major ? 18 : 11), y);
      ctx.stroke();
      if (major) {
        ctx.fillStyle = '#d2e8f5';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(String(f), altX + 24, y + 4);
      }
    }
    ctx.restore();

    // Altitude Digital Readout Callout
    drawRoundedBox(altX - 2, cy - 18, 94, 36, 7, 'rgba(7, 17, 29, 0.92)', '#58ff9c');
    ctx.fillStyle = '#9ac6db';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ALT FT', altX + 8, cy - 5);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(String(altFt).padStart(4, ' '), altX + 8, cy + 13);

    // AGL & VSI pill beneath altitude tape
    drawRoundedBox(altX - 2, tapeY + tapeH + 6, 94, 34, 7, 'rgba(8, 17, 29, 0.78)', 'rgba(154, 210, 232, 0.28)');
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = '#9ac6db';
    ctx.fillText(`AGL ${aglFt} FT`, altX + 7, tapeY + tapeH + 20);
    ctx.fillStyle = vsiFpm < -800 ? '#ff6b74' : '#58ff9c';
    ctx.fillText(`VSI ${vsiFpm >= 0 ? '+' : ''}${vsiFpm}`, altX + 7, tapeY + tapeH + 34);
  }

  /**
   * Draws bottom-left flown status instruments (artificial horizon mini-ball, fuel/hull bars, flaps/gear/G/wind)
   * and top-left sortie objective card.
   */
  function drawStatusInstruments(state, mission, sortie, biome, isCockpit, controlsState) {
    // TOP-LEFT SORTIE OBJECTIVE PANEL
    const distKm = (state.position.distanceTo(mission.waypointPos) / 1000).toFixed(2);
    drawRoundedBox(20, 18, 305, 86, 11, 'rgba(8, 18, 30, 0.78)', 'rgba(255, 164, 71, 0.42)');
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#ffaa3b';
    ctx.fillText(`${sortie.code} · ${sortie.title.toUpperCase()}`, 32, 37);

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(mission.objectiveText, 32, 57);

    ctx.font = '11px monospace';
    ctx.fillStyle = '#7de6ff';
    const subTrim = mission.subObjectiveText.length > 32 ? `${mission.subObjectiveText.slice(0, 30)}..` : mission.subObjectiveText;
    ctx.fillText(`${subTrim} · ${distKm} KM`, 32, 76);

    ctx.fillStyle = '#9ec4d8';
    ctx.fillText(`SCORE ${mission.score.toLocaleString()}   COMBO x${mission.combo}   ${biome.label}`, 32, 93);

    // Drone Lock Progress Bar (Sortie 3)
    if (mission.activeLockProgress > 0.02) {
      const bx = cssW * 0.5 - 90;
      const by = cssH * 0.62;
      drawRoundedBox(bx, by, 180, 22, 6, 'rgba(8, 18, 30, 0.85)', '#4de6ff');
      ctx.fillStyle = '#4de6ff';
      ctx.fillRect(bx + 4, by + 4, 172 * mission.activeLockProgress, 14);
      ctx.fillStyle = '#08111c';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING DRONE ${Math.round(mission.activeLockProgress * 100)}%`, cssW * 0.5, by + 15);
    }

    // Top-right compact flight telemetry strip (Camera, Wind, Controls hint)
    const windKt = Math.round(Math.hypot(biome.windX, biome.windZ) * UNITS.MPS_TO_KNOTS);
    const topRightText = `WIND ${windKt} KT · ${isCockpit ? 'COCKPIT' : 'CHASE'} (C) · ${controlsState.mouseYokeEnabled ? 'MOUSE YOKE ON' : 'KEYS/WHEEL'} (V) · HELP (H)`;
    drawRoundedBox(cssW - 392, 18, 372, 28, 8, 'rgba(8, 17, 29, 0.70)', 'rgba(148, 206, 232, 0.25)');
    ctx.fillStyle = '#c4dfed';
    ctx.font = 'bold 10.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(topRightText, cssW - 206, 36);

    // In Cockpit View, the physical backlit 3D cockpit dashboard already displays all gauges unobstructed
    if (isCockpit) return;

    // BOTTOM-LEFT INSTRUMENT CLUSTER (Chase / Orbit Views)
    const panelH = 112;
    const panelY = cssH - panelH - 18;
    const panelW = 352;
    drawRoundedBox(20, panelY, panelW, panelH, 12, 'rgba(8, 17, 29, 0.80)', 'rgba(148, 206, 232, 0.34)');

    // Backlit Artificial Horizon Ball
    const ahX = 76;
    const ahY = panelY + 56;
    const ahR = 40;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ahX, ahY, ahR, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(ahX, ahY);
    ctx.rotate(-state.rollDeg * UNITS.DEG_TO_RAD);
    const pShift = Math.max(-28, Math.min(28, state.pitchDeg * 1.1));
    ctx.fillStyle = '#1b6eb0';
    ctx.fillRect(-55, -70 + pShift, 110, 70);
    ctx.fillStyle = '#754624';
    ctx.fillRect(-55, pShift, 110, 70);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-45, pShift);
    ctx.lineTo(45, pShift);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(ahX, ahY, ahR, 0, Math.PI * 2);
    ctx.strokeStyle = '#627c94';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#ff9c3b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ahX - 18, ahY);
    ctx.lineTo(ahX - 6, ahY);
    ctx.lineTo(ahX - 6, ahY + 5);
    ctx.moveTo(ahX + 18, ahY);
    ctx.lineTo(ahX + 6, ahY);
    ctx.lineTo(ahX + 6, ahY + 5);
    ctx.stroke();

    const barX = 132;
    const barW = panelW - (barX - 20) - 16;

    // FUEL BAR
    const fuelPct = Math.round(state.fuelRatio * 100);
    const fuelColor = state.bingoFuel ? '#ff4757' : state.lowFuel ? '#ffaa3b' : '#4de6ff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#a7c5d8';
    ctx.fillText('FUEL', barX, panelY + 24);
    ctx.textAlign = 'right';
    ctx.fillStyle = fuelColor;
    ctx.fillText(`${fuelPct}%`, barX + barW, panelY + 24);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(barX, panelY + 30, barW, 8);
    ctx.fillStyle = fuelColor;
    ctx.fillRect(barX, panelY + 30, barW * state.fuelRatio, 8);

    // HULL BAR
    const hullPct = Math.round(state.hull);
    const hullColor = hullPct < 55 ? '#ff4757' : hullPct < 80 ? '#ffaa3b' : '#52f29c';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a7c5d8';
    ctx.fillText('HULL', barX, panelY + 56);
    ctx.textAlign = 'right';
    ctx.fillStyle = hullColor;
    ctx.fillText(`${hullPct}%`, barX + barW, panelY + 56);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(barX, panelY + 62, barW, 8);
    ctx.fillStyle = hullColor;
    ctx.fillRect(barX, panelY + 62, barW * (state.hull / 100), 8);

    // ANNUNCIATOR PILLS: GEAR · FLAPS · G-LOAD
    const pillsY = panelY + 82;
    const pills = [
      { text: state.gearDown ? 'GEAR DN' : 'GEAR UP', active: state.gearDown, color: '#52f29c' },
      { text: `FLP ${FLAP_MODES[state.flapIndex].label}`, active: state.flapIndex > 0, color: '#4de6ff' },
      { text: `${state.gForce.toFixed(1)}G`, active: Math.abs(state.gForce) > 4.5, color: '#ffaa3b' },
    ];
    let px = barX;
    for (const p of pills) {
      const pw = 66;
      drawRoundedBox(px, pillsY, pw, 20, 5, p.active ? 'rgba(82, 242, 156, 0.16)' : 'rgba(255,255,255,0.06)', p.active ? p.color : 'rgba(255,255,255,0.16)');
      ctx.fillStyle = p.active ? p.color : '#a4bece';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, px + pw * 0.5, pillsY + 13.5);
      px += pw + 6;
    }
  }

  /**
   * Draws bottom-right rotating heading-up Tactical Navigation Radar showing runways, carrier, and active objective.
   */
  function drawNavigationRadar(state, mission) {
    const r = 64;
    const cx = cssW - r - 22;
    const cy = cssH - r - 22;
    const rangeM = 2100;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7, 16, 27, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(77, 230, 255, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Range rings
    ctx.strokeStyle = 'rgba(77, 230, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    // Heading-up rotation helper
    const hdgRad = state.headingDeg * UNITS.DEG_TO_RAD;
    const cosH = Math.cos(hdgRad);
    const sinH = Math.sin(hdgRad);

    function project(wx, wz) {
      const dx = wx - state.position.x;
      const dz = wz - state.position.z;
      const rx = dx * cosH + dz * sinH;
      const ry = -dx * sinH + dz * cosH;
      const dist = Math.hypot(rx, ry);
      const clamped = Math.min(1, dist / rangeM);
      const ang = Math.atan2(ry, rx);
      return {
        x: cx + Math.cos(ang) * clamped * (r - 8),
        y: cy + Math.sin(ang) * clamped * (r - 8),
      };
    }

    // North marker around radar rim
    const nAng = -Math.PI / 2 - hdgRad;
    ctx.fillStyle = '#ffaa3b';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx + Math.cos(nAng) * (r - 7), cy + Math.sin(nAng) * (r - 7) + 3);

    // Runways & Carrier icons
    for (const rwy of RUNWAYS) {
      const p = project(rwy.centerX, rwy.centerZ);
      ctx.fillStyle = rwy.type === 'carrier' ? '#4de6ff' : '#52f29c';
      ctx.fillRect(p.x - 4, p.y - 2, 8, 4);
    }

    // Active waypoint diamond
    const wp = project(mission.waypointPos.x, mission.waypointPos.z);
    ctx.fillStyle = '#ffaa3b';
    ctx.beginPath();
    ctx.moveTo(wp.x, wp.y - 5.5);
    ctx.lineTo(wp.x + 5.5, wp.y);
    ctx.lineTo(wp.x, wp.y + 5.5);
    ctx.lineTo(wp.x - 5.5, wp.y);
    ctx.closePath();
    ctx.fill();

    // Center aircraft chevron
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx + 5, cy + 5);
    ctx.lineTo(cx, cy + 2);
    ctx.lineTo(cx - 5, cy + 5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Projects a subtle 3D screen-space waypoint diamond over the next ring, drop zone, drone, or runway threshold.
   */
  function drawScreenWaypoint(camera, mission) {
    const wp = mission.waypointPos.clone();
    wp.project(camera);
    if (wp.z > 1) return; // behind camera

    const sx = (wp.x * 0.5 + 0.5) * cssW;
    const sy = (-wp.y * 0.5 + 0.5) * cssH;
    if (sx < 40 || sx > cssW - 40 || sy < 60 || sy > cssH - 60) return;

    const col = mission.waypointType === 'runway' ? '#52f29c' : mission.waypointType === 'drone' ? '#4de6ff' : '#ffba42';
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 11);
    ctx.lineTo(sx + 11, sy);
    ctx.lineTo(sx, sy + 11);
    ctx.lineTo(sx - 11, sy);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.font = 'bold 10.5px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillText(mission.waypointLabel, sx, sy - 26);
    ctx.restore();
  }

  function renderHud(state, mission, sortie, biome, camera, cameraMode, controlsState, hideHud = false) {
    ctx.clearRect(0, 0, cssW, cssH);
    if (hideHud) return;

    const isCockpit = cameraMode === 'cockpit';
    drawScreenWaypoint(camera, mission);
    drawCollimatedHud(state, mission, isCockpit);
    drawPrimaryFlightTapes(state, mission);
    drawStatusInstruments(state, mission, sortie, biome, isCockpit, controlsState);
    if (!isCockpit) {
      drawNavigationRadar(state, mission);
    }

    // Mouse yoke cursor reticle when mouse-yoke mode is active
    if (controlsState.mouseYokeEnabled && !state.crashed) {
      const mx = (controlsState.mouseNormX * 0.5 + 0.5) * cssW;
      const my = (controlsState.mouseNormY * 0.5 + 0.5) * cssH;
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 230, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  return {
    resize,
    renderHud,
  };
}
