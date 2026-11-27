// Multi-sortie mission controller supporting 6 sorties: Caldera sky rings, alpine glacier-camp supply drops
// with feathered flare smoke, recon intercept drones, volcanic thermal climb gates, dead-stick flameout glide, and sandbox.

import * as THREE from 'three';
import { RUNWAYS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function pointToSegmentDistance(point, segA, segB) {
  const abX = segB.x - segA.x; const abY = segB.y - segA.y; const abZ = segB.z - segA.z;
  const lenSq = abX * abX + abY * abY + abZ * abZ;
  if (lenSq < 1e-6) return point.distanceTo(segB);
  const t = Math.max(0, Math.min(1, ((point.x - segA.x) * abX + (point.y - segA.y) * abY + (point.z - segA.z) * abZ) / lenSq));
  return Math.hypot(point.x - (segA.x + abX * t), point.y - (segA.y + abY * t), point.z - (segA.z + abZ * t));
}

function createFlareSmokeTexture() {
  const s = 128; const c = document.createElement('canvas'); c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 56);
  g.addColorStop(0, 'rgba(255,155,72,0.75)');
  g.addColorStop(0.5, 'rgba(255,100,45,0.34)');
  g.addColorStop(1, 'rgba(255,70,20,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildSortieRings(customCoords = null) {
  const coords = customCoords ?? [
    { x: -620, y: 118, z: 32, yaw: Math.PI / 2, label: 'GATE 1 · BAY APPROACH' },
    { x: -120, y: 98, z: 4, yaw: Math.PI / 2, label: 'GATE 2 · RUNWAY FLYOVER' },
    { x: 350, y: 98, z: 165, yaw: 1.25, label: 'GATE 3 · COASTAL BANK' },
    { x: 810, y: 52, z: 250, yaw: 0.42, label: 'GATE 4 · BASALT SEA ARCH' },
    { x: 940, y: 295, z: -480, yaw: 0.12, label: 'GATE 5 · CALDERA CRATER RIM' },
    { x: 360, y: 205, z: -690, yaw: -1.35, label: 'GATE 6 · NORTH CHANNEL' },
    { x: -320, y: 118, z: -340, yaw: -2.35, label: 'GATE 7 · BASE TURN' },
    { x: -490, y: 58, z: 0, yaw: Math.PI / 2, label: 'GATE 8 · FINAL APPROACH RWY 09' },
  ];

  const group = new THREE.Group(); group.name = 'SortieRings';
  const items = [];
  const outerGeo = new THREE.TorusGeometry(25, 1.45, 12, 36);
  const innerGeo = new THREE.TorusGeometry(21.5, 0.45, 8, 36);
  const finGeo = new THREE.ConeGeometry(2.6, 5.4, 4);

  coords.forEach((c, idx) => {
    const safeY = Math.max(c.y, sampleTerrainHeight(c.x, c.z) + 46);
    const ringGroup = new THREE.Group();
    ringGroup.position.set(c.x, safeY, c.z); ringGroup.rotation.y = c.yaw;
    const outerMat = new THREE.MeshStandardMaterial({ color: 0xffb338, emissive: 0xff8c1a, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.5, transparent: true, opacity: 0.95 });
    const innerMat = new THREE.MeshBasicMaterial({ color: 0x52f2ff, transparent: true, opacity: 0.85 });
    ringGroup.add(new THREE.Mesh(outerGeo, outerMat), new THREE.Mesh(innerGeo, innerMat));
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2;
      const fin = new THREE.Mesh(finGeo, innerMat);
      fin.position.set(Math.cos(ang) * 29.5, Math.sin(ang) * 29.5, 0); fin.rotation.z = ang + Math.PI / 2;
      ringGroup.add(fin);
    }
    group.add(ringGroup);
    items.push({ id: idx, position: new THREE.Vector3(c.x, safeY, c.z), radius: 36, label: c.label, cleared: false, mesh: ringGroup, outerMat, innerMat });
  });
  return { group, items };
}

export function buildDropZones() {
  const spots = [
    { x: -700, z: -1480, label: 'OUTPOST ALPHA · WEST FJORD' },
    { x: -160, z: -1540, label: 'OUTPOST BRAVO · GLACIER CAMP' },
    { x: 180, z: -1540, label: 'OUTPOST CHARLIE · EAST RIDGE' },
  ];

  const group = new THREE.Group(); group.name = 'AlpineDropZones';
  const items = [];
  const flareTex = createFlareSmokeTexture();
  const tentMat = new THREE.MeshStandardMaterial({ color: 0xe66a2e, roughness: 0.72 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.6 });

  spots.forEach((s, idx) => {
    const groundY = Math.max(8, sampleTerrainHeight(s.x, s.z));
    const zG = new THREE.Group(); zG.position.set(s.x, groundY + 1.0, s.z);

    // Helipad + Alpine expedition tents + glowing flare pot + soft billowing signal smoke plume!
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 1.4, 18), new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.8 }));
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff6e30, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(17, 21, 24), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.85;

    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMat); dome.position.set(-16, 0.5, 10);
    const tent = new THREE.Mesh(new THREE.ConeGeometry(5.5, 5.2, 4), tentMat); tent.position.set(17, 2.8, -9); tent.rotation.y = 0.5;
    const flarePot = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd275 })); flarePot.position.y = 2.0;

    // Soft feathered rising flare signal smoke column (replaces harsh solid orange cylinder!)
    const smokeMat = new THREE.SpriteMaterial({ map: flareTex, color: 0xff9442, transparent: true, opacity: 0.68, depthWrite: false });
    const smokeSprites = [];
    for (let k = 0; k < 7; k++) {
      const sp = new THREE.Sprite(smokeMat);
      sp.position.set(-k * 5.2, 14 + k * 24, k * 2.1);
      const sc = 18 + k * 11;
      sp.scale.set(sc * 1.15, sc, 1);
      zG.add(sp); smokeSprites.push(sp);
    }

    const guideMat = new THREE.MeshBasicMaterial({ color: 0xffbe4d, transparent: true, opacity: 0.88 });
    const guideRing = new THREE.Mesh(new THREE.TorusGeometry(26, 1.15, 10, 28), guideMat);
    guideRing.position.y = 74; guideRing.rotation.y = Math.PI / 2;
    zG.add(pad, ring, dome, tent, flarePot, guideRing);
    group.add(zG);

    items.push({
      id: idx, position: new THREE.Vector3(s.x, groundY + 72, s.z), groundPos: new THREE.Vector3(s.x, groundY + 1.2, s.z),
      label: s.label, completed: false, mesh: zG, beaconMat: smokeMat, ringMat, guideMat, smokeSprites,
    });
  });
  return { group, items };
}

export function buildReconDrones() {
  const orbits = [
    { cx: 740, cy: 195, cz: 780, rx: 140, rz: 110, speed: 0.24, phase: 0.2, label: 'DRONE ECHO-1' },
    { cx: 1120, cy: 235, cz: 220, rx: 170, rz: 140, speed: -0.21, phase: 1.5, label: 'DRONE ECHO-2' },
    { cx: 880, cy: 270, cz: -180, rx: 155, rz: 130, speed: 0.22, phase: 2.8, label: 'DRONE ECHO-3' },
    { cx: 1460, cy: 220, cz: 160, rx: 160, rz: 120, speed: -0.25, phase: 4.1, label: 'DRONE ECHO-4' },
    { cx: 1280, cy: 175, cz: 1120, rx: 145, rz: 115, speed: 0.23, phase: 5.2, label: 'DRONE ECHO-5' },
  ];
  const group = new THREE.Group(); group.name = 'ReconDrones';
  const items = [];
  orbits.forEach((o, idx) => {
    const drone = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.OctahedronGeometry(5.5, 1), new THREE.MeshStandardMaterial({ color: 0xdbe3ec, metalness: 0.65, roughness: 0.28 }));
    hull.scale.set(1.4, 0.55, 1.8);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(19, 0.5, 3.2), new THREE.MeshStandardMaterial({ color: 0x293645, metalness: 0.5, roughness: 0.4 }));
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xff5a47, transparent: true, opacity: 0.85, wireframe: true });
    drone.add(hull, wing, new THREE.Mesh(new THREE.IcosahedronGeometry(14, 1), haloMat));
    group.add(drone);
    items.push({ id: idx, orbit: o, position: new THREE.Vector3(o.cx, o.cy, o.cz), label: o.label, tagged: false, lockProgress: 0, mesh: drone, haloMat });
  });
  return { group, items };
}

export function createMissionController(scene, effects) {
  let activeSortie = null; let rootGroup = null;
  let rings = []; let dropZones = []; let drones = [];
  let currentRingIdx = 0; let prevAircraftPos = null;

  const progress = {
    completedObjectives: 0, totalObjectives: 0, objectivesDone: false, sortieComplete: false,
    score: 0, combo: 1, elapsedSec: 0, objectiveText: '', subObjectiveText: '',
    waypointPos: new THREE.Vector3(), waypointLabel: '', waypointType: 'ring',
    targetRunway: RUNWAYS[0], activeLockProgress: 0,
  };

  function clearSceneGroup() {
    if (rootGroup) { scene.remove(rootGroup); rootGroup = null; }
    rings = []; dropZones = []; drones = []; currentRingIdx = 0; prevAircraftPos = null;
  }

  function loadSortie(sortie) {
    clearSceneGroup();
    activeSortie = sortie;
    rootGroup = new THREE.Group(); rootGroup.name = `Mission_${sortie.id}`;
    progress.completedObjectives = 0; progress.objectivesDone = false; progress.sortieComplete = false;
    progress.score = 0; progress.combo = 1; progress.elapsedSec = 0; progress.activeLockProgress = 0;
    progress.targetRunway = RUNWAYS.find((r) => r.id === sortie.landingRunwayId) ?? RUNWAYS[0];

    if (sortie.goalType === 'rings-and-land' || sortie.goalType === 'sandbox') {
      const built = buildSortieRings(); rings = built.items; rootGroup.add(built.group); progress.totalObjectives = rings.length;
    } else if (sortie.goalType === 'thermal-climb') {
      const thermalCoords = [
        { x: 860, y: 265, z: -380, yaw: 0.4, label: 'THERMAL 1 · CRATER ENTRY' },
        { x: 960, y: 365, z: -490, yaw: 1.5, label: 'THERMAL 2 · PLUME SPIRAL' },
        { x: 890, y: 450, z: -550, yaw: 2.9, label: 'THERMAL 3 · APEX GATE' },
        { x: 420, y: 260, z: -420, yaw: -2.0, label: 'THERMAL 4 · GLIDE CORRIDOR' },
        { x: -480, y: 68, z: 0, yaw: Math.PI / 2, label: 'THERMAL 5 · RWY 09 FINAL' },
      ];
      const built = buildSortieRings(thermalCoords); rings = built.items; rootGroup.add(built.group); progress.totalObjectives = rings.length;
    } else if (sortie.goalType === 'flameout-glide') {
      const glideCoords = [
        { x: -1120, y: 360, z: 120, yaw: 1.4, label: 'GLIDE GATE 1 · HIGH KEY' },
        { x: -720, y: 175, z: 32, yaw: Math.PI / 2, label: 'GLIDE GATE 2 · LOW KEY' },
        { x: -450, y: 62, z: 0, yaw: Math.PI / 2, label: 'GLIDE GATE 3 · FINAL RWY 09' },
      ];
      const built = buildSortieRings(glideCoords); rings = built.items; rootGroup.add(built.group); progress.totalObjectives = rings.length;
    } else if (sortie.goalType === 'drops-and-land') {
      const built = buildDropZones(); dropZones = built.items; rootGroup.add(built.group); progress.totalObjectives = dropZones.length;
    } else if (sortie.goalType === 'drones-and-carrier') {
      const built = buildReconDrones(); drones = built.items; rootGroup.add(built.group); progress.totalObjectives = drones.length;
    }
    scene.add(rootGroup);
    refreshWaypoint();
  }

  function setRunwayWaypoint() {
    const rwy = progress.targetRunway;
    progress.objectivesDone = true;
    progress.waypointPos.set(rwy.centerX, rwy.elevation + 14, rwy.centerZ);
    progress.waypointLabel = `LAND · ${rwy.shortName}`;
    progress.waypointType = 'runway';
    progress.objectiveText = `LAND AT ${rwy.shortName}`;
    progress.subObjectiveText = 'GEAR DN (G) · FLAPS LAND (F)';
  }

  function refreshWaypoint() {
    if (!activeSortie) return;
    if (rings.length > 0) {
      if (currentRingIdx < rings.length) {
        const r = rings[currentRingIdx];
        progress.waypointPos.copy(r.position); progress.waypointLabel = r.label; progress.waypointType = 'ring';
        const verb = activeSortie.goalType === 'thermal-climb' ? 'RIDE THERMALS' : activeSortie.goalType === 'flameout-glide' ? 'DEAD-STICK GLIDE' : 'FLY THROUGH RINGS';
        progress.objectiveText = `${verb} (${progress.completedObjectives}/${progress.totalObjectives})`;
        progress.subObjectiveText = r.label;
      } else setRunwayWaypoint();
    } else if (dropZones.length > 0) {
      const next = dropZones.find((z) => !z.completed);
      if (next) {
        progress.waypointPos.copy(next.position); progress.waypointLabel = next.label; progress.waypointType = 'drop';
        progress.objectiveText = `DROP SUPPLIES (${progress.completedObjectives}/${progress.totalObjectives})`;
        progress.subObjectiveText = `${next.label} · SPACE OVER FLARE`;
      } else setRunwayWaypoint();
    } else if (drones.length > 0) {
      const next = drones.find((d) => !d.tagged);
      if (next) {
        progress.waypointPos.copy(next.position); progress.waypointLabel = next.label; progress.waypointType = 'drone';
        progress.objectiveText = `INTERCEPT DRONES (${progress.completedObjectives}/${progress.totalObjectives})`;
        progress.subObjectiveText = `${next.label} · CLOSE <115M OR SPACE`;
      } else setRunwayWaypoint();
    }
  }

  function triggerPrimaryAction(aircraftState, callbacks) {
    if (!activeSortie || aircraftState.crashed || aircraftState.onGround) return false;
    if (activeSortie.goalType === 'drops-and-land') {
      effects.spawnSupplyCrate(aircraftState.position, aircraftState.velocity);
      let hit = false;
      for (const z of dropZones) {
        if (z.completed) continue;
        if (Math.hypot(aircraftState.position.x - z.groundPos.x, aircraftState.position.z - z.groundPos.z) < 125 && aircraftState.position.y - z.groundPos.y < 210) {
          z.completed = true; z.beaconMat.color.setHex(0x45ff90); z.ringMat.color.setHex(0x45ff90); z.guideMat.color.setHex(0x45ff90);
          progress.completedObjectives++;
          const bonus = aircraftState.airspeedMps < 68 ? 500 : 200;
          progress.score += 1400 + bonus; hit = true;
          callbacks.onObjectiveHit?.(`SUPPLY DELIVERED · ${z.label} (+${1400 + bonus})`); break;
        }
      }
      if (!hit) callbacks.onToast?.('SUPPLY CRATE DROPPED — FLY CLOSER TO FLARE ZONE', 'warn');
      refreshWaypoint(); return true;
    }
    if (activeSortie.goalType === 'drones-and-carrier') {
      for (const d of drones) {
        if (!d.tagged && aircraftState.position.distanceTo(d.position) < 145) {
          d.tagged = true; d.lockProgress = 1; d.haloMat.color.setHex(0x45ff90);
          progress.completedObjectives++; progress.score += 1600;
          effects.emitRingBurst(d.position, 0x52f2ff);
          callbacks.onObjectiveHit?.(`${d.label} SCANNED & TAGGED (+1600)`);
          refreshWaypoint(); return true;
        }
      }
    }
    return false;
  }

  function updateMissionProgress(aircraftState, dt, timeSec, callbacks) {
    if (!activeSortie || progress.sortieComplete || aircraftState.crashed) return;
    progress.elapsedSec += dt;

    if (rings.length > 0) {
      rings.forEach((r, idx) => {
        r.mesh.rotation.z = timeSec * (idx === currentRingIdx ? 0.65 : 0.25);
        r.mesh.visible = !r.cleared && idx <= currentRingIdx + 2;
        if (idx === currentRingIdx) {
          r.outerMat.color.setHex(0xffb833); r.outerMat.emissive.setHex(0xff8c1a);
          r.outerMat.emissiveIntensity = 1.0 + Math.sin(timeSec * 6) * 0.25;
          r.outerMat.opacity = 0.96; r.innerMat.opacity = 0.92;
        } else {
          r.outerMat.color.setHex(0x52c7ff); r.outerMat.emissive.setHex(0x1f6c96);
          r.outerMat.emissiveIntensity = 0.45; r.outerMat.opacity = 0.48; r.innerMat.opacity = 0.35;
        }
      });
      if (currentRingIdx < rings.length) {
        const activeRing = rings[currentRingIdx];
        const dist = pointToSegmentDistance(activeRing.position, prevAircraftPos ?? aircraftState.position, aircraftState.position);
        if (dist < activeRing.radius) {
          activeRing.cleared = true; activeRing.mesh.visible = false; currentRingIdx++; progress.completedObjectives++;
          const pts = (1000 + (dist < 14 ? 400 : 150)) * progress.combo;
          progress.score += pts; progress.combo = Math.min(4, progress.combo + 1);
          effects.emitRingBurst(activeRing.position, 0xffc84d);
          callbacks.onObjectiveHit?.(`${activeRing.label} CLEARED (+${pts})`);
          refreshWaypoint();
        }
      }
    }

    if (dropZones.length > 0) {
      const segStart = prevAircraftPos ?? aircraftState.position;
      for (const z of dropZones) {
        z.smokeSprites.forEach((sp, k) => {
          const cyc = ((k / 7) + timeSec * 0.14) % 1;
          sp.position.set(-cyc * 42, 10 + cyc * 175, cyc * 16);
          const sc = 16 + cyc * 72; sp.scale.set(sc * 1.15, sc, 1);
        });
        if (!z.completed && pointToSegmentDistance(z.position, segStart, aircraftState.position) < 34) {
          effects.spawnSupplyCrate(aircraftState.position, aircraftState.velocity);
          z.completed = true; z.beaconMat.color.setHex(0x45ff90); z.ringMat.color.setHex(0x45ff90); z.guideMat.color.setHex(0x45ff90);
          progress.completedObjectives++;
          const bonus = aircraftState.airspeedMps < 72 ? 500 : 250;
          progress.score += 1400 + bonus;
          effects.emitRingBurst(z.position, 0x52f29c);
          callbacks.onObjectiveHit?.(`SUPPLY DELIVERED · ${z.label} (+${1400 + bonus})`);
          refreshWaypoint();
        }
      }
    }

    if (!prevAircraftPos) prevAircraftPos = aircraftState.position.clone();
    else prevAircraftPos.copy(aircraftState.position);

    progress.activeLockProgress = 0;
    if (drones.length > 0) {
      let nearest = null; let nearestDist = Infinity;
      for (const d of drones) {
        const ang = timeSec * d.orbit.speed + d.orbit.phase;
        d.position.set(d.orbit.cx + Math.cos(ang) * d.orbit.rx, d.orbit.cy + Math.sin(ang * 1.4) * 14, d.orbit.cz + Math.sin(ang) * d.orbit.rz);
        d.mesh.position.copy(d.position); d.mesh.rotation.y = -ang;
        if (d.tagged) continue;
        const dist = aircraftState.position.distanceTo(d.position);
        if (dist < nearestDist) { nearestDist = dist; nearest = d; }
        if (dist < 115) {
          d.lockProgress = Math.min(1, d.lockProgress + dt * 0.9);
          progress.activeLockProgress = Math.max(progress.activeLockProgress, d.lockProgress);
          if (d.lockProgress >= 1) {
            d.tagged = true; d.haloMat.color.setHex(0x45ff90); progress.completedObjectives++; progress.score += 1500;
            effects.emitRingBurst(d.position, 0x52f2ff);
            callbacks.onObjectiveHit?.(`${d.label} LOCKED & SCANNED (+1500)`);
            refreshWaypoint();
          }
        } else d.lockProgress = Math.max(0, d.lockProgress - dt * 0.35);
      }
      if (nearest && !progress.objectivesDone) { progress.waypointPos.copy(nearest.position); progress.waypointLabel = nearest.label; }
    }

    if (
      activeSortie.goalType !== 'sandbox' && aircraftState.onGround && aircraftState.touchdownReport &&
      (aircraftState.rolloutComplete || aircraftState.arrestedWire) &&
      (progress.objectivesDone || aircraftState.touchdownReport.runwayId === progress.targetRunway.id)
    ) {
      progress.sortieComplete = true;
      const td = aircraftState.touchdownReport;
      const objRatio = progress.totalObjectives > 0 ? progress.completedObjectives / progress.totalObjectives : 1;
      progress.score += Math.round((td.quality === 'BUTTER' ? 2800 : td.quality === 'FIRM' ? 1800 : 900) + td.centerlinePct * 12 + aircraftState.fuelRatio * 1500 + aircraftState.hull * 14);
      const grade = objRatio >= 1 && td.quality === 'BUTTER' && aircraftState.hull >= 85 ? 'S' : objRatio >= 0.8 && aircraftState.hull >= 65 ? 'A' : objRatio >= 0.5 ? 'B' : 'C';
      callbacks.onSortieComplete?.({
        won: true, grade,
        headline: td.arrestedWire ? `ARRESTED LANDING · WIRE #${td.wireNumber || 2}` : 'TOUCHDOWN CONFIRMED',
        statusTag: `${activeSortie.code} · ${td.shortName}`,
        summary: `Clean ${td.quality.toLowerCase()} touchdown on ${td.runwayName} at ${td.touchdownSpeedKt} KT (flare +${td.flarePitchDeg.toFixed(1)}°).`,
        score: progress.score,
        metrics: [
          { label: 'SINK RATE', value: `-${td.sinkRateMps.toFixed(1)} m/s (${td.quality})`, tone: td.quality === 'BUTTER' ? 'good' : 'warn' },
          { label: 'CENTERLINE', value: `${td.centerlinePct}%`, tone: td.centerlinePct >= 80 ? 'good' : 'warn' },
          { label: 'FUEL LEFT', value: `${Math.round(aircraftState.fuelRatio * 100)}%`, tone: aircraftState.fuelRatio >= 0.25 ? 'good' : 'warn' },
          { label: 'HULL INTEGRITY', value: `${Math.round(aircraftState.hull)}%`, tone: aircraftState.hull >= 80 ? 'good' : 'warn' },
          { label: 'OBJECTIVES', value: `${progress.completedObjectives}/${progress.totalObjectives}`, tone: objRatio >= 1 ? 'good' : 'warn' },
          { label: 'FLIGHT TIME', value: `${Math.floor(progress.elapsedSec / 60)}:${String(Math.floor(progress.elapsedSec % 60)).padStart(2, '0')}`, tone: '' },
        ],
      });
    }
  }

  function setProgressSnapshot(clearedCount, scoreOverride) {
    if (rings.length > 0) {
      currentRingIdx = Math.min(rings.length, clearedCount);
      rings.forEach((r, idx) => { r.cleared = idx < currentRingIdx; r.mesh.visible = !r.cleared; });
    } else if (dropZones.length > 0) {
      dropZones.forEach((z, idx) => {
        z.completed = idx < clearedCount;
        if (z.completed) { z.beaconMat.color.setHex(0x45ff90); z.ringMat.color.setHex(0x45ff90); z.guideMat.color.setHex(0x45ff90); }
      });
    } else if (drones.length > 0) {
      drones.forEach((d, idx) => { d.tagged = idx < clearedCount; if (d.tagged) d.haloMat.color.setHex(0x45ff90); });
    }
    progress.completedObjectives = clearedCount;
    if (typeof scoreOverride === 'number') progress.score = scoreOverride;
    refreshWaypoint();
  }

  return { progress, loadSortie, updateMissionProgress, triggerPrimaryAction, setProgressSnapshot, getActiveSortie: () => activeSortie, getRings: () => rings, getDropZones: () => dropZones, getDrones: () => drones };
}
