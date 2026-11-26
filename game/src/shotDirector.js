// Deterministic ?shot= showcase scene presets for real-browser verification and capture.
// Each preset initializes a genuine playable sortie state with synced telemetry and clean 3D framing.

import * as THREE from 'three';
import { AIRCRAFT_SPEC, RUNWAYS, SORTIES, UNITS } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

function setAttitudeAndSyncTelemetry(state, headingDeg, pitchDeg, rollDeg, surfaceOverride = null) {
  const euler = new THREE.Euler(
    pitchDeg * UNITS.DEG_TO_RAD,
    -headingDeg * UNITS.DEG_TO_RAD,
    -rollDeg * UNITS.DEG_TO_RAD,
    'YXZ',
  );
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

/**
 * Applies a deterministic real-engine preset when URL contains ?shot=<preset>.
 * Returns true if a shot preset was applied, false for normal interactive launch.
 */
export function applyShotPreset(shotName, engine) {
  if (!shotName) return false;

  if (shotName === 'chase-approach') {
    // Shot 1 (Hero Cover): Golden-hour 3/4 rear chase view framing Kestrel Mk-IV, Gate 8 ring, Solstice RWY 09, and Caldera Peak
    const sortie = SORTIES[0];
    engine.startSortie(sortie, { skipBriefing: true });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(7, 9450);

    st.position.set(-735, 92, 34);
    st.airspeedMps = 76;
    st.throttle = 0.78;
    st.gearDown = false;
    st.gearDeploy = 0;
    st.flapIndex = 1;
    st.fuelRatio = 0.78;
    st.fuelKg = AIRCRAFT_SPEC.FUEL_CAPACITY_KG * 0.78;
    st.hull = 96;
    st.aileronDeflect = -0.36;
    const fwd = setAttitudeAndSyncTelemetry(st, 83, -4.0, -16);

    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 4.2, false);
    engine.effects.seedWingtipTrails(engine.aircraftModel, fwd);

    // Slight elevated 3/4 rear-port chase angle so entire sculpted aircraft sits cleanly above the HUD instrument box
    engine.cameraRig.setStaticCinemaView(
      new THREE.Vector3(-757, 97.8, 42.4),
      new THREE.Vector3(-420, 42, -10),
      56,
    );
    return true;
  }

  if (shotName === 'cockpit-final') {
    // Shot 2: Inside the backlit 3D cockpit on final glideslope to Solstice Runway 09 with PAPI lights & 3-green gear
    const sortie = SORTIES[0];
    engine.startSortie(sortie, { skipBriefing: true });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(8, 11850);

    st.position.set(-465, 44, 0);
    st.airspeedMps = 45;
    st.throttle = 0.46;
    st.gearDown = true;
    st.gearDeploy = 1.0;
    st.flapIndex = 2;
    st.fuelRatio = 0.69;
    st.fuelKg = AIRCRAFT_SPEC.FUEL_CAPACITY_KG * 0.69;
    st.hull = 96;
    st.aoaDeg = 4.4;
    st.propAngle = 1.05;
    setAttitudeAndSyncTelemetry(st, 90, -3.5, 0, 14.0);

    engine.cameraRig.setMode('cockpit');
    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 8.6, true);
    engine.cameraRig.snapToAircraft(st, engine.aircraftModel);
    return true;
  }

  if (shotName === 'alpine-storm') {
    // Shot 3: Alpine Storm Relief — centered safely inside the carved snow-capped fjord canyon approaching Outpost Bravo flare
    const sortie = SORTIES[1];
    engine.startSortie(sortie, { skipBriefing: true });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(1, 3750);

    // Compute exact canyon floor height and fly cleanly 95m above valley floor with wide lateral mountain clearance
    const ax = -450;
    const az = -1580;
    const floorY = Math.max(0, sampleTerrainHeight(ax, az));
    st.position.set(ax, floorY + 95, az);
    st.airspeedMps = 62;
    st.throttle = 0.64;
    st.airbrake = 0.92;
    st.flapIndex = 1;
    st.gearDown = false;
    st.gearDeploy = 0;
    st.fuelRatio = 0.36;
    st.fuelKg = AIRCRAFT_SPEC.FUEL_CAPACITY_KG * 0.36;
    st.lowFuel = true;
    st.hull = 72;
    st.aileronDeflect = 0.44;
    const fwd = setAttitudeAndSyncTelemetry(st, 78, -3.5, 22, floorY);

    engine.cameraRig.setMode('chase');
    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 12.4, false);
    engine.effects.seedWingtipTrails(engine.aircraftModel, fwd);
    // Show an active parachuting supply crate descending cleanly into Outpost Bravo's flare zone
    engine.effects.spawnSupplyCrate(new THREE.Vector3(-235, floorY + 74, -1545), new THREE.Vector3(2, -4, 0));
    for (let i = 0; i < 8; i++) {
      engine.effects.updateWingtipTrails(st, engine.aircraftModel, 0.08);
    }
    engine.cameraRig.setStaticCinemaView(
      new THREE.Vector3(ax - 23.5, st.position.y + 6.4, az + 9.2),
      new THREE.Vector3(-160, floorY + 78, -1520),
      58,
    );
    return true;
  }

  if (shotName === 'carrier-touchdown') {
    // Shot 4: Dawn Patrol arrested carrier deck landing on CVN-42 Tidebreaker with wire sparks, tire smoke & debrief
    const sortie = SORTIES[2];
    engine.startSortie(sortie, { skipBriefing: true });
    const st = engine.getAircraftState();
    engine.mission.setProgressSnapshot(5, 14850);

    const carrier = RUNWAYS.find((r) => r.id === 'cvn-42');
    st.position.set(carrier.centerX - 6.5, carrier.elevation + AIRCRAFT_SPEC.WHEEL_HEIGHT_M, carrier.centerZ + 44);
    st.airspeedMps = 28;
    st.throttle = 0.14;
    st.gearDown = true;
    st.gearDeploy = 1.0;
    st.flapIndex = 2;
    st.airbrake = 1.0;
    st.onGround = true;
    st.arrestedWire = true;
    st.fuelRatio = 0.44;
    st.fuelKg = AIRCRAFT_SPEC.FUEL_CAPACITY_KG * 0.44;
    st.hull = 92;
    setAttitudeAndSyncTelemetry(st, 0, 2.0, 0, carrier.elevation);

    engine.aircraftModel.updateAircraftAnimations(st, 0.1, 18.0, false);
    engine.effects.emitTouchdownSmoke(st.position, 10, new THREE.Vector3(0, 0, 1));
    engine.effects.emitWireSparks(st.position, 12);

    // Port-quarter deck hero view: entire aircraft + wire sparks cleanly left of Debrief card, detailed CVN-42 island gleaming behind
    engine.cameraRig.setStaticCinemaView(
      new THREE.Vector3(carrier.centerX - 18.2, carrier.elevation + 6.8, carrier.centerZ + 62),
      new THREE.Vector3(carrier.centerX + 9.5, carrier.elevation + 6.2, carrier.centerZ + 12),
      54,
    );

    engine.ui.showDebriefPanel({
      won: true,
      grade: 'S',
      statusTag: 'SORTIE 03 · CVN-42 TIDEBREAKER',
      headline: 'ARRESTED LANDING',
      summary: 'Caught #2 arresting wire on CVN-42 Tidebreaker at 54 KT. Clean flare, full drone intercept sweep, and disciplined fuel reserve.',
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
