// 6-DOF aerodynamic flight physics, energy management, fuel burn, airframe damage, and runway/carrier touchdown evaluation.

import * as THREE from 'three';
import { AIRCRAFT_SPEC, AIRFRAMES, FLAP_MODES, RUNWAYS, UNITS, WORLD } from './config.js';
import { sampleTerrainHeight } from './terrain.js';

const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();
const _velLocal = new THREE.Vector3();
const _forceWorld = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _dq = new THREE.Quaternion();
const _qYaw = new THREE.Quaternion();
const _qPitch = new THREE.Quaternion();
const _qRoll = new THREE.Quaternion();

/**
 * Checks whether world point (x, z) lies on a paved runway or the CVN-42 carrier flight deck.
 */
export function findRunwayUnderAircraft(x, z, margin = 8) {
  for (const rwy of RUNWAYS) {
    const rad = (rwy.headingDeg - 90) * UNITS.DEG_TO_RAD;
    // Standard compass heading: 000 = -Z, 090 = +X
    const dirX = Math.sin(rwy.headingDeg * UNITS.DEG_TO_RAD);
    const dirZ = -Math.cos(rwy.headingDeg * UNITS.DEG_TO_RAD);
    const rightX = -dirZ;
    const rightZ = dirX;

    const relX = x - rwy.centerX;
    const relZ = z - rwy.centerZ;
    const along = relX * dirX + relZ * dirZ;
    const across = relX * rightX + relZ * rightZ;

    if (Math.abs(along) <= rwy.length * 0.5 + margin && Math.abs(across) <= rwy.width * 0.5 + margin) {
      return {
        runway: rwy,
        along,
        across,
        centerlineRatio: Math.max(0, 1 - Math.abs(across) / (rwy.width * 0.5)),
        headingRad: rad,
      };
    }
  }
  return null;
}

/**
 * Creates a clean initial flight state for a given sortie spawn configuration.
 */
export function createAircraftState(sortie, airframe = AIRFRAMES[0]) {
  const sp = sortie.spawn;
  const headingRad = sp.headingDeg * UNITS.DEG_TO_RAD;
  const dirX = Math.sin(headingRad);
  const dirZ = -Math.cos(headingRad);

  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -headingRad);
  const speed = sp.speedMps ?? 0;

  return {
    airframe,
    position: new THREE.Vector3(sp.x, sp.y, sp.z),
    velocity: new THREE.Vector3(dirX * speed, 0, dirZ * speed),
    quaternion: q,
    angularVel: new THREE.Vector3(0, 0, 0),
    throttle: sp.onGround ? 0.0 : 0.72,
    flapIndex: sp.onGround ? 1 : 0,
    gearDown: sp.gearDown ?? false,
    gearDeploy: sp.gearDown ? 1.0 : 0.0,
    airbrake: 0.0,
    wheelBrake: 0.0,

    // Live flight telemetry
    airspeedMps: speed,
    groundSpeedMps: speed,
    altitudeM: sp.y,
    aglM: Math.max(0, sp.y - sampleTerrainHeight(sp.x, sp.z)),
    verticalSpeedMps: 0,
    headingDeg: ((sp.headingDeg % 360) + 360) % 360,
    pitchDeg: 0,
    rollDeg: 0,
    aoaRad: 0,
    aoaDeg: 0,
    gForce: 1.0,
    propAngle: 0,

    // Resource & airframe integrity state
    fuelKg: airframe.fuelCapacityKg * (sortie.fuelStartRatio ?? 0.9),
    fuelRatio: sortie.fuelStartRatio ?? 0.9,
    hull: 100,
    engineAlive: true,
    stalling: false,
    overspeed: false,
    lowFuel: false,
    bingoFuel: false,

    // Surface / landing / crash state
    onGround: Boolean(sp.onGround),
    activeRunway: sp.onGround ? findRunwayUnderAircraft(sp.x, sp.z) : null,
    crashed: false,
    crashReason: '',
    crashDetail: '',
    touchdownReport: null,
    arrestedWire: false,
    rolloutComplete: false,

    // Control surface visual deflections
    aileronDeflect: 0,
    elevatorDeflect: 0,
    rudderDeflect: 0,
  };
}

/**
 * Computes aerodynamic lift, parasitic & induced drag, and stall factor from current airspeed & AoA.
 */
export function computeLiftAndDrag(state, relativeAirVel, forward, up) {
  const airspeed = relativeAirVel.length();
  const flap = FLAP_MODES[state.flapIndex];

  const fwdSpeed = Math.max(0.1, relativeAirVel.dot(forward));
  const upSpeed = relativeAirVel.dot(up);
  const aoa = Math.atan2(-upSpeed, fwdSpeed);

  const critAoa = AIRCRAFT_SPEC.CRITICAL_AOA_RAD + flap.id * 0.04;
  const effectiveAoa = aoa + 0.045; // slight positive wing incidence for level cruise
  let cl = 4.65 * effectiveAoa + flap.liftBonus;

  const af = state.airframe ?? AIRFRAMES[0];
  const stallLimit = flap.id > 0 ? af.stallCleanMps * 0.78 : af.stallCleanMps;
  const stalling = !state.onGround && airspeed > 10 && (Math.abs(aoa) > critAoa || airspeed < stallLimit * 0.96);

  if (Math.abs(aoa) > critAoa) {
    const excess = Math.min(1.0, (Math.abs(aoa) - critAoa) / 0.35);
    cl *= 1.0 - 0.58 * excess;
  }
  cl = Math.max(-1.1, Math.min(2.15, cl));

  const airDensity = 1.225 * Math.exp(-Math.max(0, state.position.y) / 8500);
  const qDyn = 0.5 * airDensity * airspeed * airspeed;

  const liftN = qDyn * af.wingAreaM2 * cl;

  const cd0 = 0.024 + flap.dragPenalty + state.gearDeploy * 0.028 + state.airbrake * 0.095 + (1 - state.hull / 100) * 0.018;
  const cdInduced = (cl * cl) / (Math.PI * 7.6 * 0.82);
  const cdStall = stalling ? 0.14 : 0;
  const dragN = qDyn * af.wingAreaM2 * (cd0 + cdInduced + cdStall);

  return { airspeed, aoa, liftN, dragN, stalling, qDyn };
}

/**
 * Updates fuel consumption and checks overspeed / over-G / damage conditions.
 */
export function updateFuelAndDamage(state, dt) {
  if (state.crashed) return;
  const af = state.airframe ?? AIRFRAMES[0];

  if (state.engineAlive && state.fuelKg > 0) {
    const t = state.throttle;
    const burnRate =
      t > 0.85
        ? AIRCRAFT_SPEC.FUEL_BURN_CRUISE_KGPS + (t - 0.85) / 0.15 * (AIRCRAFT_SPEC.FUEL_BURN_MAX_KGPS - AIRCRAFT_SPEC.FUEL_BURN_CRUISE_KGPS)
        : AIRCRAFT_SPEC.FUEL_BURN_IDLE_KGPS + (t / 0.85) * (AIRCRAFT_SPEC.FUEL_BURN_CRUISE_KGPS - AIRCRAFT_SPEC.FUEL_BURN_IDLE_KGPS);
    state.fuelKg = Math.max(0, state.fuelKg - burnRate * dt);
  }

  state.fuelRatio = state.fuelKg / af.fuelCapacityKg;
  state.lowFuel = state.fuelRatio < 0.25;
  state.bingoFuel = state.fuelRatio < 0.10;

  if (state.fuelKg <= 0.01) {
    state.engineAlive = false;
    state.throttle = 0;
  }

  state.overspeed = state.airspeedMps > af.redlineMps;
  if (state.overspeed) {
    const excess = state.airspeedMps - af.redlineMps;
    state.hull = Math.max(0, state.hull - excess * 0.45 * dt);
  }

  if (Math.abs(state.gForce) > AIRCRAFT_SPEC.OVER_G_LIMIT) {
    state.hull = Math.max(0, state.hull - (Math.abs(state.gForce) - AIRCRAFT_SPEC.OVER_G_LIMIT) * 4.2 * dt);
  }

  if (state.hull <= 0 && !state.crashed) {
    state.crashed = true;
    state.crashReason = state.overspeed ? 'AIRFRAME OVERSPEED BREAKUP' : 'STRUCTURAL OVER-G FAILURE';
    state.crashDetail = state.overspeed
      ? `Exceeded Vne redline (${Math.round(state.airspeedMps * UNITS.MPS_TO_KNOTS)} KT). Cut throttle or deploy airbrake in steep dives.`
      : `Pulled ${state.gForce.toFixed(1)}G beyond structural limit (${AIRCRAFT_SPEC.OVER_G_LIMIT}G). Ease pitch authority at high speed.`;
  }
}

/**
 * Evaluates ground / runway / carrier deck contact: clean touchdown, hard landing damage, or crash with clear telemetry.
 */
export function evaluateTouchdownOrCrash(state, groundHeight, runwayHit, events) {
  const sinkRate = -state.velocity.y;
  const speedKt = Math.round(state.airspeedMps * UNITS.MPS_TO_KNOTS);
  const rollAbs = Math.abs(state.rollDeg);

  // Water ditching check
  if (groundHeight <= 0.05 && !runwayHit) {
    state.crashed = true;
    state.position.y = 0.6;
    state.velocity.multiplyScalar(0.12);
    state.crashReason = !state.engineAlive ? 'BINGO FUEL DITCHING' : 'OCEAN IMPACT';
    state.crashDetail = !state.engineAlive
      ? 'Engine flamed out at 0% fuel over open ocean. Manage cruise throttle (~65%) to reach base.'
      : `Impacted open water at ${speedKt} KT (sink rate ${sinkRate.toFixed(1)} m/s).`;
    events.crashed = true;
    return;
  }

  // Terrain collision outside any runway
  if (!runwayHit) {
    if (sinkRate > 3.6 || state.airspeedMps > 48 || rollAbs > 26 || !state.gearDown) {
      state.crashed = true;
      state.position.y = groundHeight + 1.0;
      state.velocity.multiplyScalar(0.1);
      state.crashReason = state.stalling ? 'STALL IMPACT' : 'TERRAIN COLLISION';
      state.crashDetail = state.stalling
        ? `Stalled into terrain at ${speedKt} KT below safe flying speed. Lower nose and add throttle to recover.`
        : `Off-runway impact at ${speedKt} KT (sink -${sinkRate.toFixed(1)} m/s, bank ${rollAbs.toFixed(0)}°).`;
      events.crashed = true;
      return;
    }
    // Rough emergency bush touchdown on flat meadow
    state.hull = Math.max(5, state.hull - 18);
    state.onGround = true;
    state.position.y = groundHeight + AIRCRAFT_SPEC.WHEEL_HEIGHT_M;
    state.velocity.y = 0;
    events.hardTouchdown = true;
    return;
  }

  // Runway or Aircraft Carrier touchdown
  if (!state.gearDown) {
    state.crashed = true;
    state.position.y = runwayHit.runway.elevation + 1.1;
    state.velocity.multiplyScalar(0.25);
    state.crashReason = 'GEAR-UP BELLY IMPACT';
    state.crashDetail = `Contacted ${runwayHit.runway.shortName} with landing gear retracted! Press G before final approach.`;
    events.crashed = true;
    return;
  }

  if (sinkRate > AIRCRAFT_SPEC.MAX_SAFE_SINK_MPS || rollAbs > 24 || state.pitchDeg < -9) {
    state.crashed = true;
    state.position.y = runwayHit.runway.elevation + 1.1;
    state.velocity.multiplyScalar(0.2);
    state.crashReason = sinkRate > AIRCRAFT_SPEC.MAX_SAFE_SINK_MPS ? 'EXCESSIVE TOUCHDOWN SINK RATE' : 'UNSTABLE LANDING ATTITUDE';
    state.crashDetail = `Hit ${runwayHit.runway.shortName} at -${sinkRate.toFixed(1)} m/s (limit -${AIRCRAFT_SPEC.MAX_SAFE_SINK_MPS.toFixed(1)} m/s), bank ${rollAbs.toFixed(0)}°, pitch ${state.pitchDeg.toFixed(0)}°. Flare nose up at 65–85 KT.`;
    events.crashed = true;
    return;
  }

  // Successful landing touchdown!
  const damage = sinkRate > AIRCRAFT_SPEC.SOFT_TOUCHDOWN_SINK_MPS ? Math.round((sinkRate - AIRCRAFT_SPEC.SOFT_TOUCHDOWN_SINK_MPS) * 7.5) : 0;
  state.hull = Math.max(10, state.hull - damage);
  state.onGround = true;
  state.activeRunway = runwayHit;
  state.position.y = runwayHit.runway.elevation + AIRCRAFT_SPEC.WHEEL_HEIGHT_M;
  state.velocity.y = 0;

  const caughtWire = Boolean(runwayHit.runway.arrestingWires) && Math.abs(runwayHit.along) < 88;
  state.arrestedWire = caughtWire;

  if (!state.touchdownReport) {
    state.touchdownReport = {
      runwayId: runwayHit.runway.id,
      runwayName: runwayHit.runway.name,
      shortName: runwayHit.runway.shortName,
      sinkRateMps: Math.max(0.3, sinkRate),
      touchdownSpeedKt: speedKt,
      flarePitchDeg: state.pitchDeg,
      centerlinePct: Math.round(runwayHit.centerlineRatio * 100),
      arrestedWire: caughtWire,
      quality: sinkRate <= 2.2 ? 'BUTTER' : sinkRate <= 3.6 ? 'FIRM' : 'HARD',
    };
  }

  events.touchdown = true;
}

/**
 * Advances aircraft physics by dt seconds given pilot control inputs and active biome wind/turbulence.
 */
export function stepAerodynamics(state, input, biome, dt, timeSec) {
  const events = {
    touchdown: false,
    hardTouchdown: false,
    crashed: false,
    refueled: false,
  };

  if (state.crashed) {
    state.velocity.multiplyScalar(Math.max(0, 1 - dt * 2.2));
    state.position.addScaledVector(state.velocity, dt);
    return events;
  }

  // Smooth gear deployment and throttle adjustments
  const targetGear = state.gearDown ? 1 : 0;
  state.gearDeploy += (targetGear - state.gearDeploy) * Math.min(1, dt * 4.5);

  if (state.engineAlive) {
    state.throttle = Math.max(0, Math.min(1, state.throttle + input.throttleDelta * dt));
  } else {
    state.throttle = 0;
  }
  state.airbrake += ((input.airbrake ? 1 : 0) - state.airbrake) * Math.min(1, dt * 7);
  state.wheelBrake = input.brake || input.airbrake ? 1 : 0;

  // Visual control surface deflections
  state.aileronDeflect += (input.roll - state.aileronDeflect) * Math.min(1, dt * 12);
  state.elevatorDeflect += (input.pitch - state.elevatorDeflect) * Math.min(1, dt * 12);
  state.rudderDeflect += (input.yaw - state.rudderDeflect) * Math.min(1, dt * 12);

  // Basis vectors from current orientation
  _fwd.set(0, 0, -1).applyQuaternion(state.quaternion).normalize();
  _up.set(0, 1, 0).applyQuaternion(state.quaternion).normalize();
  _right.set(1, 0, 0).applyQuaternion(state.quaternion).normalize();

  // Ambient wind & gentle atmospheric turbulence
  const turb = biome.turbulence * (state.onGround ? 0.05 : 1.0);
  const gustX = biome.windX + Math.sin(timeSec * 1.7 + state.position.z * 0.01) * 4.2 * turb;
  const gustZ = biome.windZ + Math.cos(timeSec * 1.3 + state.position.x * 0.01) * 4.2 * turb;
  const gustY = Math.sin(timeSec * 2.4 + state.position.x * 0.008) * 1.6 * turb;

  const relAirVel = _velLocal.copy(state.velocity);
  relAirVel.x -= gustX;
  relAirVel.y -= gustY;
  relAirVel.z -= gustZ;

  const aero = computeLiftAndDrag(state, relAirVel, _fwd, _up);
  state.airspeedMps = aero.airspeed;
  state.aoaRad = aero.aoa;
  state.aoaDeg = aero.aoa * UNITS.RAD_TO_DEG;
  state.stalling = aero.stalling;

  // Control authority scales smoothly with airspeed (responsive at low speed, crisp at cruise)
  const authority = state.onGround
    ? Math.min(1, state.airspeedMps / 24)
    : Math.max(0.32, Math.min(1.15, state.airspeedMps / 56));
  const damageFactor = 0.65 + 0.35 * (state.hull / 100);

  const pitchRateTarget = input.pitch * 1.55 * authority * damageFactor;
  const rollRateTarget = -input.roll * 2.35 * authority * damageFactor;

  // Auto-coordinated gentle yaw when banking, plus direct rudder authority
  _euler.setFromQuaternion(state.quaternion, 'YXZ');
  const bankSin = Math.sin(-_euler.z);
  const coordYaw = state.onGround ? 0 : -bankSin * 0.42 * Math.min(1, state.airspeedMps / 50);
  const yawRateTarget = (state.onGround ? -input.roll * 0.75 - input.yaw * 0.9 : -input.yaw * 0.85 + coordYaw) * damageFactor;

  // Stall buffet & nose-drop pitch recovery cue
  const stallNoseDrop = aero.stalling ? -0.35 : 0;
  const stallRollBuffet = aero.stalling ? Math.sin(timeSec * 13) * 0.42 : 0;

  const angLerp = Math.min(1, dt * 7.5);
  state.angularVel.x += (pitchRateTarget + stallNoseDrop - state.angularVel.x) * angLerp;
  state.angularVel.z += (rollRateTarget + stallRollBuffet - state.angularVel.z) * angLerp;
  state.angularVel.y += (yawRateTarget - state.angularVel.y) * angLerp;

  // Apply incremental local rotations
  _qPitch.setFromAxisAngle(new THREE.Vector3(1, 0, 0), state.angularVel.x * dt);
  _qRoll.setFromAxisAngle(new THREE.Vector3(0, 0, 1), state.angularVel.z * dt);
  _qYaw.setFromAxisAngle(new THREE.Vector3(0, 1, 0), state.angularVel.y * dt);

  if (state.onGround) {
    // Keep wings level on ground while allowing nose rotation for takeoff flare
    state.quaternion.premultiply(_qYaw);
    _euler.setFromQuaternion(state.quaternion, 'YXZ');
    _euler.z *= Math.max(0, 1 - dt * 8);
    const maxGroundPitch = state.airspeedMps > 24 ? 0.24 : 0.04;
    _euler.x = Math.max(-0.02, Math.min(maxGroundPitch, _euler.x + state.angularVel.x * dt * 0.5));
    state.quaternion.setFromEuler(_euler);
  } else {
    _dq.copy(_qYaw).multiply(_qPitch).multiply(_qRoll);
    state.quaternion.multiply(_dq).normalize();
  }

  // Recompute forward/up after rotation
  _fwd.set(0, 0, -1).applyQuaternion(state.quaternion).normalize();
  _up.set(0, 1, 0).applyQuaternion(state.quaternion).normalize();
  _right.set(1, 0, 0).applyQuaternion(state.quaternion).normalize();

  // Thrust force (scales per selectable airframe, with afterburner boost above 85% throttle)
  const af = state.airframe ?? AIRFRAMES[0];
  const thrustN = state.engineAlive
    ? state.throttle > 0.85
      ? af.maxThrustN + ((state.throttle - 0.85) / 0.15) * (af.afterburnerThrustN - af.maxThrustN)
      : state.throttle * af.maxThrustN
    : 0;

  // Assemble forces in world space
  _forceWorld.set(0, -af.massKg * WORLD.GRAVITY, 0);
  _forceWorld.addScaledVector(_fwd, thrustN);
  _forceWorld.addScaledVector(_up, aero.liftN);

  if (aero.airspeed > 0.5) {
    const dragDir = relAirVel.clone().normalize();
    _forceWorld.addScaledVector(dragDir, -aero.dragN);
  }

  // Weathervane lateral alignment (keeps velocity cleanly tracking the nose with realistic slip)
  const sideSlip = relAirVel.dot(_right);
  _forceWorld.addScaledVector(_right, -sideSlip * af.massKg * (state.onGround ? 5.5 : 1.85));

  // Integrate velocity
  const prevVy = state.velocity.y;
  state.velocity.addScaledVector(_forceWorld, dt / af.massKg);

  // Subtle velocity alignment toward nose for crisp, joyful flight feel without rails
  if (!state.onGround && aero.airspeed > 18) {
    const speedMag = state.velocity.length();
    const targetVel = _fwd.clone().multiplyScalar(speedMag);
    const alignRate = aero.stalling ? 0.45 : 1.95;
    state.velocity.lerp(targetVel, Math.min(0.45, dt * alignRate));
  }

  // Ground rolling friction, wheel braking, and carrier arresting wire deceleration
  if (state.onGround) {
    const runwayHit = findRunwayUnderAircraft(state.position.x, state.position.z, 6);
    state.activeRunway = runwayHit;
    const decel = state.arrestedWire ? 24.0 : (state.wheelBrake ? 14.5 : 1.65) + (runwayHit ? 0 : 4.5);
    const horizSpeed = Math.hypot(state.velocity.x, state.velocity.z);
    if (horizSpeed > 0.2) {
      const nextSpeed = Math.max(0, horizSpeed - decel * dt);
      const scale = nextSpeed / horizSpeed;
      state.velocity.x *= scale;
      state.velocity.z *= scale;
    } else if (state.throttle < 0.08) {
      state.velocity.x = 0;
      state.velocity.z = 0;
    }

    // Lift off smoothly once aerodynamic lift exceeds weight and nose pitches up
    const takeoffLift = aero.liftN > AIRCRAFT_SPEC.MASS_KG * WORLD.GRAVITY * 1.03 && _fwd.y > 0.04;
    if (takeoffLift && !state.arrestedWire) {
      state.onGround = false;
      state.touchdownReport = null;
      state.rolloutComplete = false;
      state.velocity.y = Math.max(2.5, state.velocity.y);
    }

    // Refuel & repair slowly when stopped on a friendly runway
    if (runwayHit && horizSpeed < 3.5 && (state.fuelRatio < 0.99 || state.hull < 100)) {
      state.fuelKg = Math.min(AIRCRAFT_SPEC.FUEL_CAPACITY_KG, state.fuelKg + 36 * dt);
      state.hull = Math.min(100, state.hull + 12 * dt);
      state.engineAlive = true;
      events.refueled = true;
    }

    if (state.touchdownReport && horizSpeed < 5.0) {
      state.rolloutComplete = true;
    }
  }

  // Integrate world position and gently turn back if near far ocean boundary
  state.position.addScaledVector(state.velocity, dt);
  const maxRadius = WORLD.HALF_EXTENT - 220;
  const distFromOrigin = Math.hypot(state.position.x, state.position.z);
  if (distFromOrigin > maxRadius) {
    const scale = maxRadius / distFromOrigin;
    state.position.x *= scale;
    state.position.z *= scale;
  }
  state.position.y = Math.min(1450, state.position.y);

  // Surface / runway / ocean collision check
  const runwayHit = findRunwayUnderAircraft(state.position.x, state.position.z, 5);
  const terrainH = sampleTerrainHeight(state.position.x, state.position.z);
  const surfaceY = runwayHit ? runwayHit.runway.elevation : Math.max(0, terrainH);
  const wheelFloor = surfaceY + AIRCRAFT_SPEC.WHEEL_HEIGHT_M;

  if (state.position.y <= wheelFloor) {
    if (state.onGround) {
      state.position.y = wheelFloor;
      state.velocity.y = Math.max(0, state.velocity.y);
      if (runwayHit && state.position.y < runwayHit.runway.elevation + 1.0) {
        state.position.y = runwayHit.runway.elevation + AIRCRAFT_SPEC.WHEEL_HEIGHT_M;
      }
      // Dropped off carrier deck edge into water
      if (!runwayHit && terrainH < -2) {
        state.onGround = false;
      }
    } else {
      evaluateTouchdownOrCrash(state, surfaceY, runwayHit, events);
    }
  } else if (state.onGround && state.position.y > wheelFloor + 1.2) {
    state.onGround = false;
  }

  // Compute G-force, Euler attitude, heading, AGL, and prop animation
  const accelY = (state.velocity.y - prevVy) / Math.max(0.001, dt);
  const targetG = (aero.liftN / (AIRCRAFT_SPEC.MASS_KG * WORLD.GRAVITY)) + (state.onGround ? 1.0 : accelY * 0.03);
  state.gForce += (Math.max(-2.5, Math.min(9.0, state.onGround ? 1.0 : targetG)) - state.gForce) * Math.min(1, dt * 6);

  _euler.setFromQuaternion(state.quaternion, 'YXZ');
  state.pitchDeg = _euler.x * UNITS.RAD_TO_DEG;
  state.rollDeg = -_euler.z * UNITS.RAD_TO_DEG;
  const hdg = Math.atan2(_fwd.x, -_fwd.z) * UNITS.RAD_TO_DEG;
  state.headingDeg = ((hdg % 360) + 360) % 360;

  state.groundSpeedMps = Math.hypot(state.velocity.x, state.velocity.z);
  state.altitudeM = Math.max(0, state.position.y);
  state.aglM = Math.max(0, state.position.y - surfaceY);
  state.verticalSpeedMps = state.velocity.y;
  state.propAngle += (16 + state.throttle * 58) * dt;

  updateFuelAndDamage(state, dt);
  return events;
}
