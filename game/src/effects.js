// Real-time flight VFX: wingtip contrail ribbons, tire touchdown smoke, damage engine smoke,
// ring-clear bursts, parachuting supply crates, and fiery crash plumes.

import * as THREE from 'three';
import { sampleTerrainHeight } from './terrain.js';

const TRAIL_POINTS = 44;

function createRibbon(scene, colorHex) {
  const positions = new Float32Array(TRAIL_POINTS * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  scene.add(line);
  return { line, positions, initialized: false };
}

function pushTrailPoint(trail, vec) {
  const arr = trail.positions;
  if (!trail.initialized) {
    for (let i = 0; i < TRAIL_POINTS; i++) {
      arr[i * 3] = vec.x;
      arr[i * 3 + 1] = vec.y;
      arr[i * 3 + 2] = vec.z;
    }
    trail.initialized = true;
  } else {
    for (let i = TRAIL_POINTS - 1; i > 0; i--) {
      arr[i * 3] = arr[(i - 1) * 3];
      arr[i * 3 + 1] = arr[(i - 1) * 3 + 1];
      arr[i * 3 + 2] = arr[(i - 1) * 3 + 2];
    }
    arr[0] = vec.x;
    arr[1] = vec.y;
    arr[2] = vec.z;
  }
  trail.line.geometry.attributes.position.needsUpdate = true;
}

export function createFlightEffects(scene) {
  const leftTrail = createRibbon(scene, 0xebf6ff);
  const rightTrail = createRibbon(scene, 0xebf6ff);

  const puffGeo = new THREE.DodecahedronGeometry(1, 0);
  const particles = [];
  const crates = [];
  const group = new THREE.Group();
  group.name = 'FlightEffects';
  scene.add(group);

  const _wLeft = new THREE.Vector3();
  const _wRight = new THREE.Vector3();
  let trailAccum = 0;
  let damageSmokeAccum = 0;

  function spawnPuff(pos, vel, colorHex, startScale, growRate, lifeSec, opacity = 0.72) {
    if (particles.length > 180) {
      const oldest = particles.shift();
      group.remove(oldest.mesh);
      oldest.mesh.material.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(puffGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(startScale);
    group.add(mesh);
    particles.push({ mesh, vel: vel.clone(), age: 0, lifeSec, startScale, growRate, baseOpacity: opacity });
  }

  function emitTouchdownSmoke(position, count = 10, trailDir = null) {
    const dir = trailDir ?? new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1.55 : 1.55;
      const back = 0.9 + i * 0.62;
      const p = position
        .clone()
        .add(new THREE.Vector3(side + (Math.random() - 0.5) * 0.45, -1.45 + (i / count) * 0.25, 0))
        .addScaledVector(dir, back);
      const v = new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.5 + Math.random() * 0.8, (Math.random() - 0.5) * 1.2);
      spawnPuff(p, v, 0xe8eff5, 0.34 + (i / count) * 0.38, 1.05, 2.2 + Math.random() * 0.5, 0.44);
    }
  }

  function emitRingBurst(position, colorHex = 0xffc84d) {
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const v = new THREE.Vector3(Math.cos(ang) * 18, (Math.random() - 0.5) * 12, Math.sin(ang) * 18);
      spawnPuff(position, v, colorHex, 1.1, 1.2, 0.9, 0.9);
    }
  }

  function emitWireSparks(position, count = 12) {
    for (let i = 0; i < count; i++) {
      const p = position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, -1.35, 2.2 + i * 0.25));
      const v = new THREE.Vector3((Math.random() - 0.5) * 3, 1.2 + Math.random() * 2.2, 4 + Math.random() * 4);
      spawnPuff(p, v, i % 2 === 0 ? 0xffc94d : 0xff7722, 0.16, 0.15, 0.9, 0.95);
    }
  }

  function emitCrashDebris(position) {
    for (let i = 0; i < 26; i++) {
      const isFire = i < 12;
      const v = new THREE.Vector3((Math.random() - 0.5) * 16, 4 + Math.random() * 14, (Math.random() - 0.5) * 16);
      spawnPuff(
        position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 0.5, (Math.random() - 0.5) * 3)),
        v,
        isFire ? (i % 2 === 0 ? 0xff6224 : 0xffbe3b) : 0x262a30,
        isFire ? 1.8 : 2.3,
        isFire ? 2.5 : 3.8,
        isFire ? 1.4 : 3.4,
        0.85,
      );
    }
  }

  function spawnSupplyCrate(position, aircraftVel) {
    const crateGroup = new THREE.Group();
    crateGroup.position.copy(position).add(new THREE.Vector3(0, -1.6, 0));

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.0, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xff8c2b, roughness: 0.7 }),
    );
    const chute = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: 0xf6f8fa, side: THREE.DoubleSide, roughness: 0.8 }),
    );
    chute.position.y = 6.2;
    crateGroup.add(box, chute);
    group.add(crateGroup);

    crates.push({
      mesh: crateGroup,
      vel: aircraftVel.clone().multiplyScalar(0.32),
      landed: false,
      age: 0,
    });
  }

  function seedWingtipTrails(aircraftModel, forwardDir) {
    aircraftModel.root.updateMatrixWorld(true);
    aircraftModel.getWingtipWorldPositions(_wLeft, _wRight);
    for (let i = 0; i < TRAIL_POINTS; i++) {
      const offset = i * 1.45;
      const lx = _wLeft.x - forwardDir.x * offset;
      const ly = _wLeft.y - forwardDir.y * offset;
      const lz = _wLeft.z - forwardDir.z * offset;
      leftTrail.positions[i * 3] = lx;
      leftTrail.positions[i * 3 + 1] = ly;
      leftTrail.positions[i * 3 + 2] = lz;

      const rx = _wRight.x - forwardDir.x * offset;
      const ry = _wRight.y - forwardDir.y * offset;
      const rz = _wRight.z - forwardDir.z * offset;
      rightTrail.positions[i * 3] = rx;
      rightTrail.positions[i * 3 + 1] = ry;
      rightTrail.positions[i * 3 + 2] = rz;
    }
    leftTrail.initialized = true;
    rightTrail.initialized = true;
    leftTrail.line.geometry.attributes.position.needsUpdate = true;
    rightTrail.line.geometry.attributes.position.needsUpdate = true;
    leftTrail.line.material.opacity = 0.52;
    rightTrail.line.material.opacity = 0.52;
  }

  function resetEffects() {
    leftTrail.initialized = false;
    rightTrail.initialized = false;
    for (const p of particles) {
      group.remove(p.mesh);
      p.mesh.material.dispose();
    }
    particles.length = 0;
    for (const c of crates) group.remove(c.mesh);
    crates.length = 0;
  }

  function updateWingtipTrails(state, aircraftModel, dt) {
    // Wingtip vapor trails appear strongly at cruise speed or during high-G banked turns
    const showTrail = !state.onGround && !state.crashed && state.airspeedMps > 46;
    const intensity = showTrail ? Math.min(0.65, ((state.airspeedMps - 45) / 60) * 0.45 + Math.abs(state.gForce - 1) * 0.22) : 0;
    leftTrail.line.material.opacity = intensity;
    rightTrail.line.material.opacity = intensity;

    trailAccum += dt;
    if (trailAccum >= 0.025) {
      trailAccum = 0;
      aircraftModel.root.updateMatrixWorld(true);
      aircraftModel.getWingtipWorldPositions(_wLeft, _wRight);
      pushTrailPoint(leftTrail, _wLeft);
      pushTrailPoint(rightTrail, _wRight);
    }

    // Airframe damage smoke trail streaming cleanly aft of the starboard cowling when hull < 78% or crashed
    if ((state.hull < 78 || state.crashed) && (damageSmokeAccum += dt) >= (state.crashed ? 0.1 : 0.06)) {
      damageSmokeAccum = 0;
      const aft = new THREE.Vector3(0.75, -0.05, 2.4).applyQuaternion(state.quaternion);
      const smokePos = state.position.clone().add(aft);
      const smokeVel = state.crashed
        ? new THREE.Vector3((Math.random() - 0.5) * 2.5, 6.5, (Math.random() - 0.5) * 2.5)
        : new THREE.Vector3(0, 0.35, 0).addScaledVector(state.velocity, -0.18);
      spawnPuff(
        smokePos,
        smokeVel,
        state.crashed ? 0x22252a : 0x56606b,
        state.crashed ? 1.6 : 0.42,
        state.crashed ? 2.8 : 1.15,
        state.crashed ? 2.5 : 1.1,
        state.crashed ? 0.7 : 0.45,
      );
      if (state.crashed) {
        spawnPuff(smokePos, new THREE.Vector3(0, 4, 0), 0xff6b26, 1.1, 1.4, 0.65, 0.8);
      }
    }

    // Update smoke/spark particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.lifeSec) {
        group.remove(p.mesh);
        p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(Math.max(0, 1 - dt * 1.4));
      const s = p.startScale + p.age * p.growRate;
      p.mesh.scale.setScalar(s);
      p.mesh.material.opacity = p.baseOpacity * (1 - p.age / p.lifeSec);
    }

    // Update parachuting supply crates
    for (let i = crates.length - 1; i >= 0; i--) {
      const c = crates[i];
      c.age += dt;
      if (!c.landed) {
        c.vel.x *= Math.max(0, 1 - dt * 1.1);
        c.vel.z *= Math.max(0, 1 - dt * 1.1);
        c.vel.y = Math.max(-13, c.vel.y - 9.8 * dt * 0.45);
        c.mesh.position.addScaledVector(c.vel, dt);
        const gh = Math.max(0, sampleTerrainHeight(c.mesh.position.x, c.mesh.position.z));
        if (c.mesh.position.y <= gh + 1.1) {
          c.mesh.position.y = gh + 1.1;
          c.landed = true;
        }
      }
      if (c.age > 30) {
        group.remove(c.mesh);
        crates.splice(i, 1);
      }
    }
  }

  return {
    emitTouchdownSmoke,
    emitRingBurst,
    emitWireSparks,
    emitCrashDebris,
    spawnSupplyCrate,
    seedWingtipTrails,
    resetEffects,
    updateWingtipTrails,
  };
}
