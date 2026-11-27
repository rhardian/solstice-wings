// Active aerial weapon & countermeasure suite: twin nose rotary cannon with HDR tracer bolts,
// proportional-navigation IR homing missiles with smoke trails, and decoy flare countermeasures.

import * as THREE from 'three';

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _toTarget = new THREE.Vector3();

export function createWeaponSystem(scene, effects, audio) {
  const group = new THREE.Group();
  group.name = 'WeaponOrdinance';
  scene.add(group);

  const boltGeo = new THREE.CylinderGeometry(0.11, 0.11, 5.4, 6);
  boltGeo.rotateX(Math.PI / 2);
  const boltMat = new THREE.MeshBasicMaterial({ color: 0xffe694, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95, depthWrite: false });

  const mslGeo = new THREE.CylinderGeometry(0.12, 0.12, 2.5, 8);
  mslGeo.rotateX(Math.PI / 2);
  const mslMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.3 });
  const motorMat = new THREE.MeshBasicMaterial({ color: 0xffb84d, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95 });

  const bolts = [];
  const missiles = [];
  let gunCooldown = 0;
  let mslCooldown = 0;
  let flareCooldown = 0;
  let barrelToggle = 1;

  const hudState = {
    ammo: 480,
    missilesLeft: 4,
    flaresLeft: 12,
    lockedTarget: null,
    lockProgress: 0,
  };

  function resetWeapons(airframe) {
    for (const b of bolts) group.remove(b.mesh);
    for (const m of missiles) group.remove(m.mesh);
    bolts.length = 0; missiles.length = 0;
    hudState.ammo = 480;
    hudState.missilesLeft = airframe?.missiles ?? 4;
    hudState.flaresLeft = 12;
    hudState.lockedTarget = null;
    hudState.lockProgress = 0;
  }

  function fireCannonRound(aircraftState) {
    if (hudState.ammo <= 0 || aircraftState.crashed) return false;
    hudState.ammo--;
    barrelToggle *= -1;
    _fwd.set(0, 0, -1).applyQuaternion(aircraftState.quaternion).normalize();
    _right.set(1, 0, 0).applyQuaternion(aircraftState.quaternion).normalize();
    _up.set(0, 1, 0).applyQuaternion(aircraftState.quaternion).normalize();

    const muzzle = aircraftState.position.clone()
      .addScaledVector(_fwd, 5.2)
      .addScaledVector(_right, barrelToggle * 0.52)
      .addScaledVector(_up, -0.06);

    const mesh = new THREE.Mesh(boltGeo, boltMat);
    mesh.position.copy(muzzle);
    mesh.quaternion.copy(aircraftState.quaternion);
    group.add(mesh);

    const vel = _fwd.clone().multiplyScalar(aircraftState.airspeedMps + 360);
    bolts.push({ mesh, vel, age: 0 });
    return true;
  }

  function launchMissile(aircraftState, target = null) {
    if (hudState.missilesLeft <= 0 || mslCooldown > 0 || aircraftState.crashed || aircraftState.onGround) return false;
    hudState.missilesLeft--;
    mslCooldown = 0.9;
    const side = hudState.missilesLeft % 2 === 0 ? 1 : -1;
    _fwd.set(0, 0, -1).applyQuaternion(aircraftState.quaternion).normalize();
    _right.set(1, 0, 0).applyQuaternion(aircraftState.quaternion).normalize();
    _up.set(0, 1, 0).applyQuaternion(aircraftState.quaternion).normalize();

    const mslGroup = new THREE.Group();
    mslGroup.add(new THREE.Mesh(mslGeo, mslMat));
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), motorMat);
    glow.position.z = 1.4;
    mslGroup.add(glow);

    mslGroup.position.copy(aircraftState.position).addScaledVector(_right, side * 3.45).addScaledVector(_up, -0.45);
    mslGroup.quaternion.copy(aircraftState.quaternion);
    group.add(mslGroup);

    missiles.push({
      mesh: mslGroup,
      vel: _fwd.clone().multiplyScalar(aircraftState.airspeedMps + 185),
      target: target ?? hudState.lockedTarget,
      age: 0,
      smokeAccum: 0,
    });
    audio?.playMissileLaunch?.();
    return true;
  }

  function deployFlares(aircraftState) {
    if (hudState.flaresLeft <= 0 || flareCooldown > 0 || aircraftState.crashed) return false;
    hudState.flaresLeft--;
    flareCooldown = 0.5;
    effects.emitWireSparks(aircraftState.position, 14);
    audio?.playGearClunk?.();
    return true;
  }

  function updateWeapons(aircraftState, input, targets, dt, callbacks) {
    gunCooldown = Math.max(0, gunCooldown - dt);
    mslCooldown = Math.max(0, mslCooldown - dt);
    flareCooldown = Math.max(0, flareCooldown - dt);

    // Nose-cone IR seeker target acquisition
    _fwd.set(0, 0, -1).applyQuaternion(aircraftState.quaternion).normalize();
    let bestTarget = null;
    let bestDot = 0.86;
    for (const t of targets) {
      if (t.tagged) continue;
      _toTarget.subVectors(t.position, aircraftState.position);
      const dist = _toTarget.length();
      if (dist > 1450 || dist < 15) continue;
      const dot = _toTarget.normalize().dot(_fwd);
      if (dot > bestDot) { bestDot = dot; bestTarget = t; }
    }

    if (bestTarget) {
      if (hudState.lockedTarget !== bestTarget) {
        hudState.lockedTarget = bestTarget;
        hudState.lockProgress = 0.15;
      } else {
        hudState.lockProgress = Math.min(1, hudState.lockProgress + dt * 1.15);
      }
    } else {
      hudState.lockedTarget = null;
      hudState.lockProgress = Math.max(0, hudState.lockProgress - dt * 1.6);
    }

    if (input.firingCannon && gunCooldown <= 0 && !aircraftState.onGround) {
      if (fireCannonRound(aircraftState)) {
        gunCooldown = 0.068;
        audio?.playCannonShot?.();
      }
    }

    // Step cannon tracer bolts & check target hits
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.age += dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      let hit = false;
      for (const t of targets) {
        if (!t.tagged && b.mesh.position.distanceTo(t.position) < 22) {
          callbacks?.onTargetDestroyed?.(t, 'CANNON KILL');
          effects.emitCrashDebris(t.position);
          hit = true; break;
        }
      }
      if (hit || b.age > 1.8) {
        group.remove(b.mesh);
        bolts.splice(i, 1);
      }
    }

    // Step IR homing missiles with smoke plumes
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      m.age += dt;
      if (m.target && !m.target.tagged) {
        const desired = _toTarget.subVectors(m.target.position, m.mesh.position).normalize().multiplyScalar(255);
        m.vel.lerp(desired, Math.min(1, dt * 5.2));
        const lookTarget = m.mesh.position.clone().add(m.vel);
        m.mesh.lookAt(lookTarget);
      }
      m.mesh.position.addScaledVector(m.vel, dt);
      m.smokeAccum += dt;
      if (m.smokeAccum >= 0.022) {
        m.smokeAccum = 0;
        effects.emitMissileSmoke(m.mesh.position);
      }

      let detonated = false;
      for (const t of targets) {
        if (!t.tagged && m.mesh.position.distanceTo(t.position) < 26) {
          callbacks?.onTargetDestroyed?.(t, 'MISSILE SPLASH');
          effects.emitCrashDebris(t.position);
          detonated = true; break;
        }
      }
      if (detonated || m.age > 5.5) {
        group.remove(m.mesh);
        missiles.splice(i, 1);
      }
    }
  }

  /**
   * Seeds deterministic live cannon tracers + an in-flight homing missile smoke ribbon for hero action capture.
   */
  function seedCombatShowcase(aircraftState, target) {
    hudState.lockedTarget = target;
    hudState.lockProgress = 1.0;
    hudState.ammo = 412;
    hudState.missilesLeft = 3;

    _fwd.set(0, 0, -1).applyQuaternion(aircraftState.quaternion).normalize();
    _right.set(1, 0, 0).applyQuaternion(aircraftState.quaternion).normalize();
    const aimDir = target ? target.position.clone().sub(aircraftState.position).normalize() : _fwd.clone();

    for (let k = 0; k < 5; k++) {
      const side = k % 2 === 0 ? -0.55 : 0.55;
      const dist = 12 + k * 24;
      const mesh = new THREE.Mesh(boltGeo, boltMat);
      mesh.position.copy(aircraftState.position).addScaledVector(aimDir, dist).addScaledVector(_right, side);
      mesh.lookAt(mesh.position.clone().add(aimDir));
      group.add(mesh);
      bolts.push({ mesh, vel: aimDir.clone().multiplyScalar(380), age: 0.1 });
    }

    if (target) {
      const mPos = aircraftState.position.clone().lerp(target.position, 0.52);
      const mslGroup = new THREE.Group();
      mslGroup.add(new THREE.Mesh(mslGeo, mslMat));
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), motorMat);
      glow.position.z = 1.4; mslGroup.add(glow);
      mslGroup.position.copy(mPos);
      mslGroup.lookAt(target.position);
      group.add(mslGroup);
      missiles.push({ mesh: mslGroup, vel: aimDir.clone().multiplyScalar(240), target, age: 0.4, smokeAccum: 0 });

      const start = aircraftState.position.clone().addScaledVector(_right, 3.4);
      for (let s = 0; s <= 38; s++) {
        const u = s / 38;
        const arcPos = start.clone().lerp(mPos, u);
        arcPos.y -= Math.sin(u * Math.PI) * 1.8;
        effects.emitMissileSmoke(arcPos, 1.3 + (1 - u) * 2.1, 0.18 + u * 0.16);
      }
    }
  }

  return { hudState, resetWeapons, launchMissile, deployFlares, updateWeapons, seedCombatShowcase };
}
