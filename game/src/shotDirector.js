// Deterministic ?shot= showcase presets for real-browser verification and capture.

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
    // Shot 1 (Hero Cover): Golden-hour chase view framing chined Kestrel Mk-V, Gate 8, Solstice RWY 09, Sea Arch, Caldera & CVN-42
    engine.startSortie(SORTIES[0], { skipBriefing: true, airframe: AIRFRAMES[0] });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(7, 9450);

    st.position.set(-768, 91, 44);
    st.airspeedMps = 78; st.throttle = 0.84;
    st.gearDown = false; st.gearDeploy = 0; st.flapIndex = 1;
    st.fuelRatio = 0.78; st.fuelKg = AIRCRAFT_SPEC.FUEL_CAPACITY_KG * 0.78;
    st.hull = 96; st.aileronDeflect = -0.34; st.gForce = 1.6;
    const fwd = setAttitudeAndSyncTelemetry(st, 82, -3.6, -15);

    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 4.2, false, engine.mission.progress);
    engine.effects.seedWingtipTrails(engine.aircraftModel, fwd);
    engine.cameraRig.setStaticCinemaView(new THREE.Vector3(-791.5, 98.8, 53.5), new THREE.Vector3(-410, 48, -14), 56);
    return true;
  }

  if (shotName === 'cockpit-final') {
    // Shot 2: Contoured 3D fighter cockpit on short final to Solstice RWY 09 with ALS lead-in lights, PAPI & Moving-Map MFD
    engine.startSortie(SORTIES[0], { skipBriefing: true, airframe: AIRFRAMES[0] });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(8, 11850);

    st.position.set(-430, 42.5, 0);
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
    // Shot 3: High-G Fjord Rogue Intercept — Shearwater F-9 firing HDR cannon tracers & IR missile at locked drone in sunlit snow fjord!
    engine.startSortie(SORTIES[1], { skipBriefing: true, airframe: AIRFRAMES[1] });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(1, 5400);

    const ax = -450; const az = -1575;
    const floorY = Math.max(0, sampleTerrainHeight(ax, az));
    st.position.set(ax, floorY + 98, az);
    st.airspeedMps = 96; st.throttle = 0.90; st.flapIndex = 0;
    st.gearDown = false; st.gearDeploy = 0;
    st.fuelRatio = 0.42; st.fuelKg = AIRFRAMES[1].fuelCapacityKg * 0.42;
    st.hull = 76; st.aileronDeflect = 0.52; st.gForce = 3.4;
    const fwd = setAttitudeAndSyncTelemetry(st, 79, -2.5, 25, floorY);

    // Position Viper-2 drone cleanly ahead in the glacier fjord corridor for crisp HUD lock-on & missile trail
    const drones = engine.mission.getDrones();
    const targetDrone = drones.find((d) => !d.tagged);
    if (targetDrone) {
      targetDrone.position.set(-225, floorY + 86, -1532);
      targetDrone.mesh.position.copy(targetDrone.position);
      engine.mission.progress.waypointPos.copy(targetDrone.position);
      engine.mission.progress.waypointLabel = targetDrone.label;
    }

    engine.cameraRig.setMode('chase');
    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 12.4, false, engine.mission.progress);
    engine.effects.seedWingtipTrails(engine.aircraftModel, fwd);
    engine.weapons.seedCombatShowcase(st, targetDrone);
    engine.cameraRig.setStaticCinemaView(new THREE.Vector3(ax - 23.5, st.position.y + 5.8, az + 9.2), new THREE.Vector3(-190, floorY + 82, -1525), 58);
    return true;
  }

  if (shotName === 'carrier-touchdown') {
    // Shot 4: Sunlit Dawn Carrier Arrested Touchdown on CVN-42 Tidebreaker with taut wire, feathered tire smoke, HDR sparks & Grade S debrief
    engine.startSortie(SORTIES[2], { skipBriefing: true, airframe: AIRFRAMES[0] });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(5, 16250);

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
      summary: 'Caught #2 arresting wire on CVN-42 Tidebreaker at 54 KT (flare +2.0°). All 5 sea drones splashed with disciplined fuel reserve.',
      score: 16250,
      metrics: [
        { label: 'SINK RATE', value: '-1.9 m/s (BUTTER)', tone: 'good' },
        { label: 'CENTERLINE', value: '97%', tone: 'good' },
        { label: 'FUEL LEFT', value: '44%', tone: 'good' },
        { label: 'HULL INTEGRITY', value: '92%', tone: 'good' },
        { label: 'DRONES SPLASHED', value: '5/5', tone: 'good' },
        { label: 'FLIGHT TIME', value: '2:42', tone: '' },
      ],
    });
    engine.freezeSimulation();
    return true;
  }
  return false;
}
