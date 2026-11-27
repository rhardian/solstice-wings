// Deterministic ?shot= showcase presets for real-browser verification and capture.
// Each preset initializes a genuine playable sortie state with synced telemetry and crisp 3D composition.

import * as THREE from 'three';
import { AIRCRAFT_SPEC, AIRFRAMES, RUNWAYS, SORTIES, UNITS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function setAttitudeAndSyncTelemetry(state, headingDeg, pitchDeg, rollDeg, surfaceOverride = null) {
  const euler = new THREE.Euler(pitchDeg * UNITS.DEG_TO_RAD, -headingDeg * UNITS.DEG_TO_RAD, -rollDeg * UNITS.DEG_TO_RAD, 'YXZ');
  state.quaternion.setFromEuler(euler);
  state.headingDeg = ((headingDeg % 360) + 360) % 360;
  state.pitchDeg = pitchDeg;
  state.rollDeg = rollDeg;
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quaternion).normalize();
  state.velocity.copy(fwd).multiplyScalar(state.airspeedMps);
  state.verticalSpeedMps = state.velocity.y;
  state.groundSpeedMps = Math.hypot(state.velocity.x, state.velocity.z);
  state.altitudeM = Math.max(0, state.position.y);
  const surfaceY = surfaceOverride ?? Math.max(0, sampleTerrainHeight(state.position.x, state.position.z));
  state.aglM = Math.max(0, state.position.y - surfaceY);
  return fwd;
}

export function applyShotPreset(shotName, engine) {
  if (!shotName) return false;

  if (shotName === 'chase-approach') {
    // Shot 1 (Hero Cover): Golden-hour 3/4 rear chase framing Kestrel Mk-IV cleanly left of Gate 8,
    // with Runway 09, PAPI lights, Basalt Sea Arch, Caldera smoke plume, Harbor sailboats & CVN-42 ahead
    engine.startSortie(SORTIES[0], { skipBriefing: true, airframe: AIRFRAMES[0] });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(7, 9450);

    st.position.set(-768, 91, 44);
    st.airspeedMps = 76; st.throttle = 0.78;
    st.gearDown = false; st.gearDeploy = 0; st.flapIndex = 1;
    st.fuelRatio = 0.78; st.fuelKg = AIRCRAFT_SPEC.FUEL_CAPACITY_KG * 0.78;
    st.hull = 96; st.aileronDeflect = -0.34;
    const fwd = setAttitudeAndSyncTelemetry(st, 82, -3.6, -15);

    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 4.2, false, engine.mission.progress);
    engine.effects.seedWingtipTrails(engine.aircraftModel, fwd);
    // Clean separation: aircraft sits lower-left while Gate 8 frames Runway 09, PAPI, Sea Arch, Caldera & CVN-42 cleanly above the starboard wing
    engine.cameraRig.setStaticCinemaView(new THREE.Vector3(-791.5, 98.8, 53.5), new THREE.Vector3(-410, 48, -14), 56);
    return true;
  }

  if (shotName === 'cockpit-final') {
    // Shot 2: Inside the backlit 3D mechanical cockpit on final glideslope to tree-free Solstice RWY 09
    engine.startSortie(SORTIES[0], { skipBriefing: true, airframe: AIRFRAMES[0] });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(8, 11850);

    st.position.set(-465, 44, 0);
    st.airspeedMps = 45; st.throttle = 0.46;
    st.gearDown = true; st.gearDeploy = 1.0; st.flapIndex = 2;
    st.fuelRatio = 0.69; st.fuelKg = AIRCRAFT_SPEC.FUEL_CAPACITY_KG * 0.69;
    st.hull = 96; st.aoaDeg = 4.6; st.propAngle = 1.05;
    setAttitudeAndSyncTelemetry(st, 90, -3.5, 0, 14.0);

    engine.cameraRig.setMode('cockpit');
    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 8.6, true, engine.mission.progress);
    engine.cameraRig.snapToAircraft(st, engine.aircraftModel);
    return true;
  }

  if (shotName === 'alpine-storm') {
    // Shot 3: Alpine Storm Relief — Albatross C-12 banking through striated fjord toward Outpost Bravo flare smoke & descending crate
    engine.startSortie(SORTIES[1], { skipBriefing: true, airframe: AIRFRAMES[1] });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(1, 3750);

    const ax = -450; const az = -1580;
    const floorY = Math.max(0, sampleTerrainHeight(ax, az));
    st.position.set(ax, floorY + 96, az);
    st.airspeedMps = 62; st.throttle = 0.64; st.airbrake = 0.92; st.flapIndex = 1;
    st.gearDown = false; st.gearDeploy = 0;
    st.fuelRatio = 0.36; st.fuelKg = AIRFRAMES[1].fuelCapacityKg * 0.36;
    st.lowFuel = true; st.hull = 72; st.aileronDeflect = 0.44;
    const fwd = setAttitudeAndSyncTelemetry(st, 78, -3.5, 22, floorY);

    engine.cameraRig.setMode('chase');
    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 12.4, false, engine.mission.progress);
    engine.effects.seedWingtipTrails(engine.aircraftModel, fwd);
    engine.effects.spawnSupplyCrate(new THREE.Vector3(-230, floorY + 76, -1542), new THREE.Vector3(2, -4, 0));
    for (let i = 0; i < 8; i++) engine.effects.updateWingtipTrails(st, engine.aircraftModel, 0.08);
    engine.cameraRig.setStaticCinemaView(new THREE.Vector3(ax - 24.5, st.position.y + 6.6, az + 9.5), new THREE.Vector3(-160, floorY + 76, -1520), 58);
    return true;
  }

  if (shotName === 'carrier-touchdown') {
    // Shot 4: Dawn Patrol arrested touchdown on CVN-42 Tidebreaker with feathered tire smoke, additive wire sparks, taut wire & debrief
    engine.startSortie(SORTIES[2], { skipBriefing: true, airframe: AIRFRAMES[0] });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(5, 14850);

    const carrier = RUNWAYS.find((r) => r.id === 'cvn-42');
    st.position.set(carrier.centerX - 6.5, carrier.elevation + AIRCRAFT_SPEC.WHEEL_HEIGHT_M, carrier.centerZ + 44);
    st.airspeedMps = 28; st.throttle = 0.14;
    st.gearDown = true; st.gearDeploy = 1.0; st.flapIndex = 2; st.airbrake = 1.0;
    st.onGround = true; st.arrestedWire = true;
    st.fuelRatio = 0.44; st.fuelKg = AIRCRAFT_SPEC.FUEL_CAPACITY_KG * 0.44; st.hull = 92;
    setAttitudeAndSyncTelemetry(st, 0, 2.0, 0, carrier.elevation);

    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 18.0, false, engine.mission.progress);
    engine.aircraftModel.root.updateMatrixWorld(true);
    const hookPos = engine.aircraftModel.getTailhookWorldPosition(new THREE.Vector3());
    engine.effects.setArrestingWire(
      hookPos,
      new THREE.Vector3(carrier.centerX - 18.5, carrier.elevation + 0.16, carrier.centerZ + 52),
      new THREE.Vector3(carrier.centerX + 12.0, carrier.elevation + 0.16, carrier.centerZ + 52),
    );
    engine.effects.emitTouchdownSmoke(st.position, 16, new THREE.Vector3(0, 0, 1));
    engine.effects.emitWireSparks(st.position, 24);

    engine.cameraRig.setStaticCinemaView(
      new THREE.Vector3(carrier.centerX - 18.2, carrier.elevation + 7.2, carrier.centerZ + 65.5),
      new THREE.Vector3(carrier.centerX + 9.8, carrier.elevation + 6.4, carrier.centerZ + 12),
      54,
    );

    engine.ui.showDebriefPanel({
      won: true, grade: 'S', statusTag: 'SORTIE 03 · CVN-42 TIDEBREAKER',
      headline: 'ARRESTED LANDING',
      summary: 'Caught #2 arresting wire on CVN-42 Tidebreaker at 54 KT (flare +2.0°). Full drone intercept sweep & disciplined fuel reserve.',
      score: 14850,
      metrics: [
        { label: 'SINK RATE', value: '-1.9 m/s (BUTTER)', tone: 'good' },
        { label: 'CENTERLINE', value: '97%', tone: 'good' },
        { label: 'FUEL LEFT', value: '44%', tone: 'good' },
        { label: 'HULL INTEGRITY', value: '92%', tone: 'good' },
        { label: 'DRONES TAGGED', value: '5/5', tone: 'good' },
        { label: 'FLIGHT TIME', value: '2:48', tone: '' },
      ],
    });
    engine.freezeSimulation();
    return true;
  }
  return false;
}
