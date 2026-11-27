// Volumetric flight VFX: tapered alpha-fading wingtip vapor ribbons, feathered radial-gradient smoke sprites,
// additive arresting-wire sparks, taut carrier arresting cable, parachuting supply crates, and crash fireballs.

import * as THREE from 'three';
import { sampleTerrainHeight } from './terrain.js';

const TRAIL_STEPS = 32;

function createSoftSpriteTexture(kind) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  const cx = s * 0.5;

  if (kind === 'smoke') {
    const puffs = [
      [cx, cx, 50, 0.42], [cx - 16, cx - 10, 36, 0.34], [cx + 18, cx - 8, 34, 0.32],
      [cx - 10, cx + 14, 34, 0.30], [cx + 12, cx + 14, 32, 0.28],
    ];
    for (const [x, y, r, a] of puffs) {
      const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.55, `rgba(235,240,248,${a * 0.55})`);
      g.addColorStop(1, 'rgba(220,228,238,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'spark') {
    const g = ctx.createRadialGradient(cx, cx, 2, cx, cx, 56);
    g.addColorStop(0, 'rgba(255,255,245,1)');
    g.addColorStop(0.22, 'rgba(255,210,95,0.92)');
    g.addColorStop(0.55, 'rgba(255,115,32,0.38)');
    g.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  } else {
    const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, 58);
    g.addColorStop(0, 'rgba(255,246,200,0.95)');
    g.addColorStop(0.38, 'rgba(255,140,42,0.75)');
    g.addColorStop(0.75, 'rgba(205,45,18,0.28)');
    g.addColorStop(1, 'rgba(120,20,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const RIBBON_VERT = /* glsl */ `
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIBBON_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    gl_FragColor = vec4(uColor, vAlpha * uOpacity);
  }
`;

function createVaporRibbon(scene) {
  const verts = new Float32Array(TRAIL_STEPS * 2 * 3);
  const alphas = new Float32Array(TRAIL_STEPS * 2);
  const indices = [];
  for (let i = 0; i < TRAIL_STEPS; i++) {
    const t = 1 - i / (TRAIL_STEPS - 1);
    const a = t * t * (1 - Math.exp(-i * 0.9));
    alphas[i * 2] = a;
    alphas[i * 2 + 1] = a;
    if (i < TRAIL_STEPS - 1) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.setIndex(indices);

  const uniforms = { uColor: { value: new THREE.Color(0xf2f8ff) }, uOpacity: { value: 0.45 } };
  const mat = new THREE.ShaderMaterial({
    vertexShader: RIBBON_VERT,
    fragmentShader: RIBBON_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const centers = Array.from({ length: TRAIL_STEPS }, () => new THREE.Vector3());
  const rights = Array.from({ length: TRAIL_STEPS }, () => new THREE.Vector3(1, 0, 0));
  return { mesh, verts, centers, rights, uniforms, initialized: false };
}

function syncRibbonGeometry(ribbon) {
  const v = ribbon.verts;
  for (let i = 0; i < TRAIL_STEPS; i++) {
    const t = 1 - i / (TRAIL_STEPS - 1);
    const halfW = 0.055 + (1 - t) * 0.14;
    const c = ribbon.centers[i];
    const r = ribbon.rights[i];
    const idx = i * 6;
    v[idx] = c.x - r.x * halfW;
    v[idx + 1] = c.y - r.y * halfW;
    v[idx + 2] = c.z - r.z * halfW;
    v[idx + 3] = c.x + r.x * halfW;
    v[idx + 4] = c.y + r.y * halfW;
    v[idx + 5] = c.z + r.z * halfW;
  }
  ribbon.mesh.geometry.attributes.position.needsUpdate = true;
}

function pushRibbonPoint(ribbon, pos, rightVec) {
  if (!ribbon.initialized) {
    for (let i = 0; i < TRAIL_STEPS; i++) {
      ribbon.centers[i].copy(pos);
      ribbon.rights[i].copy(rightVec);
    }
    ribbon.initialized = true;
  } else {
    for (let i = TRAIL_STEPS - 1; i > 0; i--) {
      ribbon.centers[i].copy(ribbon.centers[i - 1]);
      ribbon.rights[i].copy(ribbon.rights[i - 1]);
    }
    ribbon.centers[0].copy(pos);
    ribbon.rights[0].copy(rightVec);
  }
  syncRibbonGeometry(ribbon);
}

export function createFlightEffects(scene) {
  const leftTrail = createVaporRibbon(scene);
  const rightTrail = createVaporRibbon(scene);

  const smokeTex = createSoftSpriteTexture('smoke');
  const sparkTex = createSoftSpriteTexture('spark');
  const fireTex = createSoftSpriteTexture('fire');

  const particles = [];
  const crates = [];
  const group = new THREE.Group();
  group.name = 'FlightEffects';
  scene.add(group);

  // Taut carrier arresting V-cable visual (shown when hooked on CVN-42)
  const wirePositions = new Float32Array(9);
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.BufferAttribute(wirePositions, 3));
  const wireLine = new THREE.Line(wireGeo, new THREE.LineBasicMaterial({ color: 0xffe099, transparent: true, opacity: 0.92 }));
  wireLine.visible = false;
  wireLine.frustumCulled = false;
  group.add(wireLine);

  const _wLeft = new THREE.Vector3();
  const _wRight = new THREE.Vector3();
  const _rightAxis = new THREE.Vector3();
  let trailAccum = 0;
  let damageSmokeAccum = 0;

  function spawnSprite(pos, vel, colorHex, startScale, growRate, lifeSec, opacity = 0.55, kind = 'smoke', aspectX = 1) {
    if (particles.length > 210) {
      const oldest = particles.shift();
      group.remove(oldest.sprite);
      oldest.sprite.material.dispose();
    }
    const isAdditive = kind !== 'smoke';
    const mat = new THREE.SpriteMaterial({
      map: kind === 'spark' ? sparkTex : kind === 'fire' ? fireTex : smokeTex,
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: isAdditive ? THREE.AdditiveBlending : THREE.NormalBlending,
      rotation: Math.random() * Math.PI * 2,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    sprite.scale.set(startScale * aspectX, startScale, 1);
    group.add(sprite);
    particles.push({ sprite, vel: vel.clone(), age: 0, lifeSec, startScale, growRate, baseOpacity: opacity, aspectX, spin: (Math.random() - 0.5) * 0.7 });
  }

  function emitTouchdownSmoke(position, count = 16, trailDir = null) {
    const dir = trailDir ? trailDir.clone().normalize() : new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < count; i++) {
      const frac = i / Math.max(1, count - 1);
      const side = i % 2 === 0 ? -1.55 : 1.55;
      const back = 0.7 + frac * 11.5;
      const p = position
        .clone()
        .add(new THREE.Vector3(side + (Math.random() - 0.5) * 0.7, -1.35 + frac * 0.85, 0))
        .addScaledVector(dir, back);
      const v = new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.55 + Math.random() * 0.9, (Math.random() - 0.5) * 1.4);
      spawnSprite(p, v, 0xeef3f8, 1.45 + frac * 2.4, 1.35, 2.5 + Math.random() * 0.6, 0.34 - frac * 0.12, 'smoke');
    }
  }

  function emitWireSparks(position, count = 22) {
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 2.2;
      const back = 1.4 + Math.random() * 5.2;
      const p = position.clone().add(new THREE.Vector3(spread, -1.32 + Math.random() * 0.95, back));
      const v = new THREE.Vector3(spread * 1.6, 1.6 + Math.random() * 3.0, 5 + Math.random() * 6);
      const col = i % 3 === 0 ? 0xfff4c2 : i % 2 === 0 ? 0xffc64d : 0xff7b24;
      spawnSprite(p, v, col, 0.42 + Math.random() * 0.45, 0.25, 0.75 + Math.random() * 0.35, 0.95, 'spark', 1.45);
    }
  }

  function emitRingBurst(position, colorHex = 0xffc84d) {
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const v = new THREE.Vector3(Math.cos(ang) * 20, (Math.random() - 0.5) * 12, Math.sin(ang) * 20);
      spawnSprite(position, v, colorHex, 2.2, 1.8, 0.95, 0.9, 'spark');
    }
  }

  function emitCrashDebris(position) {
    for (let i = 0; i < 32; i++) {
      const isFire = i < 14;
      const v = new THREE.Vector3((Math.random() - 0.5) * 15, 4 + Math.random() * 13, (Math.random() - 0.5) * 15);
      const p = position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3.2, 0.6, (Math.random() - 0.5) * 3.2));
      spawnSprite(p, v, isFire ? 0xff9b38 : 0x2a3038, isFire ? 3.2 : 4.2, isFire ? 3.2 : 5.2, isFire ? 1.3 : 3.6, isFire ? 0.92 : 0.65, isFire ? 'fire' : 'smoke');
    }
  }

  function setArrestingWire(hookPos, deckLeft, deckRight) {
    wirePositions[0] = deckLeft.x; wirePositions[1] = deckLeft.y; wirePositions[2] = deckLeft.z;
    wirePositions[3] = hookPos.x; wirePositions[4] = hookPos.y; wirePositions[5] = hookPos.z;
    wirePositions[6] = deckRight.x; wirePositions[7] = deckRight.y; wirePositions[8] = deckRight.z;
    wireGeo.attributes.position.needsUpdate = true;
    wireLine.visible = true;
  }

  function spawnSupplyCrate(position, aircraftVel) {
    const crateGroup = new THREE.Group();
    crateGroup.position.copy(position).add(new THREE.Vector3(0, -1.6, 0));

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.0, 2.3),
      new THREE.MeshStandardMaterial({ color: 0xf27d24, roughness: 0.62 }),
    );
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 0.36, 2.42),
      new THREE.MeshStandardMaterial({ color: 0x202b36, roughness: 0.7 }),
    );
    const chute = new THREE.Mesh(
      new THREE.SphereGeometry(6.0, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.50),
      new THREE.MeshStandardMaterial({ color: 0xf7f4eb, side: THREE.DoubleSide, roughness: 0.78 }),
    );
    chute.position.y = 6.8;

    // Suspension shroud cords connecting parachute rim to crate corners
    const cords = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      cords.push(Math.cos(a) * 5.8, 6.9, Math.sin(a) * 5.8, Math.cos(a) * 0.9, 1.0, Math.sin(a) * 0.9);
    }
    const cordGeo = new THREE.BufferGeometry();
    cordGeo.setAttribute('position', new THREE.Float32BufferAttribute(cords, 3));
    const lines = new THREE.LineSegments(cordGeo, new THREE.LineBasicMaterial({ color: 0xd9e2ec, transparent: true, opacity: 0.75 }));

    crateGroup.add(box, band, chute, lines);
    group.add(crateGroup);

    crates.push({ mesh: crateGroup, vel: aircraftVel.clone().multiplyScalar(0.30), landed: false, age: 0 });
  }

  function seedWingtipTrails(aircraftModel, forwardDir) {
    aircraftModel.root.updateMatrixWorld(true);
    aircraftModel.getWingtipWorldPositions(_wLeft, _wRight);
    _rightAxis.set(1, 0, 0).applyQuaternion(aircraftModel.root.quaternion).normalize();
    for (let i = 0; i < TRAIL_STEPS; i++) {
      const offset = i * 0.72;
      const curve = i * i * 0.012;
      leftTrail.centers[i].copy(_wLeft).addScaledVector(forwardDir, -offset).addScaledVector(_rightAxis, curve);
      leftTrail.rights[i].copy(_rightAxis);
      rightTrail.centers[i].copy(_wRight).addScaledVector(forwardDir, -offset).addScaledVector(_rightAxis, curve);
      rightTrail.rights[i].copy(_rightAxis);
    }
    leftTrail.initialized = true;
    rightTrail.initialized = true;
    syncRibbonGeometry(leftTrail);
    syncRibbonGeometry(rightTrail);
    leftTrail.uniforms.uOpacity.value = 0.28;
    rightTrail.uniforms.uOpacity.value = 0.28;
  }

  function resetEffects() {
    leftTrail.initialized = false;
    rightTrail.initialized = false;
    wireLine.visible = false;
    for (const p of particles) {
      group.remove(p.sprite);
      p.sprite.material.dispose();
    }
    particles.length = 0;
    for (const c of crates) group.remove(c.mesh);
    crates.length = 0;
  }

  function updateWingtipTrails(state, aircraftModel, dt) {
    const showTrail = !state.onGround && !state.crashed && state.airspeedMps > 46;
    const intensity = showTrail ? Math.min(0.46, ((state.airspeedMps - 45) / 68) * 0.30 + Math.abs(state.gForce - 1) * 0.16) : 0;
    leftTrail.uniforms.uOpacity.value = intensity;
    rightTrail.uniforms.uOpacity.value = intensity;

    trailAccum += dt;
    if (trailAccum >= 0.025) {
      trailAccum = 0;
      aircraftModel.root.updateMatrixWorld(true);
      aircraftModel.getWingtipWorldPositions(_wLeft, _wRight);
      _rightAxis.set(1, 0, 0).applyQuaternion(aircraftModel.root.quaternion).normalize();
      pushRibbonPoint(leftTrail, _wLeft, _rightAxis);
      pushRibbonPoint(rightTrail, _wRight, _rightAxis);
    }

    // Feathered volumetric engine damage smoke ribbon when hull < 78% or crashed
    if ((state.hull < 78 || state.crashed) && (damageSmokeAccum += dt) >= (state.crashed ? 0.09 : 0.055)) {
      damageSmokeAccum = 0;
      const aft = new THREE.Vector3(0.55, 0.05, 3.6).applyQuaternion(state.quaternion);
      const smokePos = state.position.clone().add(aft);
      const smokeVel = state.crashed
        ? new THREE.Vector3((Math.random() - 0.5) * 2.4, 6.2, (Math.random() - 0.5) * 2.4)
        : new THREE.Vector3(0, 0.4, 0).addScaledVector(state.velocity, -0.22);
      spawnSprite(smokePos, smokeVel, state.crashed ? 0x262c34 : 0x7c8a99, state.crashed ? 2.6 : 1.4, state.crashed ? 3.5 : 2.1, state.crashed ? 2.6 : 1.15, state.crashed ? 0.65 : 0.32, 'smoke');
      if (state.crashed) {
        spawnSprite(smokePos, new THREE.Vector3(0, 4.2, 0), 0xff8229, 2.1, 1.8, 0.65, 0.85, 'fire');
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.lifeSec) {
        group.remove(p.sprite);
        p.sprite.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.sprite.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(Math.max(0, 1 - dt * 1.35));
      const s = p.startScale + p.age * p.growRate;
      p.sprite.scale.set(s * p.aspectX, s, 1);
      p.sprite.material.rotation += p.spin * dt;
      p.sprite.material.opacity = p.baseOpacity * (1 - p.age / p.lifeSec);
    }

    for (let i = crates.length - 1; i >= 0; i--) {
      const c = crates[i];
      c.age += dt;
      if (!c.landed) {
        c.vel.x *= Math.max(0, 1 - dt * 1.1);
        c.vel.z *= Math.max(0, 1 - dt * 1.1);
        c.vel.y = Math.max(-13, c.vel.y - 9.8 * dt * 0.45);
        c.mesh.position.addScaledVector(c.vel, dt);
        c.mesh.rotation.z = Math.sin(c.age * 2.4) * 0.08;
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
    setArrestingWire,
    resetEffects,
    updateWingtipTrails,
  };
}
