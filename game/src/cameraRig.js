// Critically-damped horizon-aware chase camera, rigid 3D cockpit camera, and touchdown/crash cinema rig.
// Designed so the camera leads turns gracefully and never fights the pilot or clips through terrain.

import * as THREE from 'three';
import { sampleTerrainHeight } from './terrain.js';

export const CAMERA_MODES = ['chase', 'cockpit', 'orbit'];

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _targetUp = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

export function createCameraRig(camera) {
  let modeIndex = 0;
  const smoothPos = new THREE.Vector3();
  const smoothLook = new THREE.Vector3();
  const smoothUp = new THREE.Vector3(0, 1, 0);
  let initialized = false;
  let customOverride = null;

  function cycleMode() {
    modeIndex = (modeIndex + 1) % CAMERA_MODES.length;
    customOverride = null;
    return CAMERA_MODES[modeIndex];
  }

  function setMode(name) {
    const idx = CAMERA_MODES.indexOf(name);
    if (idx !== -1) modeIndex = idx;
    customOverride = null;
  }

  function snapToAircraft(state, aircraftModel) {
    initialized = false;
    updateCameraRig(state, aircraftModel, 1.0, 0);
  }

  function setStaticCinemaView(pos, lookAt, fov = 56) {
    customOverride = { pos: pos.clone(), lookAt: lookAt.clone(), fov };
  }

  function updateCameraRig(state, aircraftModel, dt, timeSec) {
    const mode = CAMERA_MODES[modeIndex];

    if (customOverride) {
      camera.fov = customOverride.fov;
      camera.updateProjectionMatrix();
      camera.position.copy(customOverride.pos);
      camera.up.set(0, 1, 0);
      camera.lookAt(customOverride.lookAt);
      return;
    }

    _fwd.set(0, 0, -1).applyQuaternion(state.quaternion).normalize();
    _up.set(0, 1, 0).applyQuaternion(state.quaternion).normalize();
    _right.set(1, 0, 0).applyQuaternion(state.quaternion).normalize();

    if (state.crashed) {
      const ang = timeSec * 0.48 + 0.6;
      _targetPos.set(
        state.position.x + Math.cos(ang) * 26,
        state.position.y + 11,
        state.position.z + Math.sin(ang) * 26,
      );
      _targetLook.copy(state.position).add(new THREE.Vector3(0, 2, 0));
      _targetUp.copy(_worldUp);
      const t = initialized ? Math.min(1, dt * 3.5) : 1;
      smoothPos.lerp(_targetPos, t);
      smoothLook.lerp(_targetLook, t);
      smoothUp.lerp(_targetUp, t).normalize();
      camera.position.copy(smoothPos);
      camera.up.copy(smoothUp);
      camera.lookAt(smoothLook);
      initialized = true;
      return;
    }

    if (mode === 'cockpit') {
      aircraftModel.root.updateMatrixWorld(true);
      aircraftModel.getCockpitEyeWorld(_targetPos, _targetLook, _targetUp);

      // Subtle aerodynamic buffet shake during stall or high speed
      const shakeAmt = state.stalling ? 0.045 : state.overspeed ? 0.025 : 0.004;
      _targetPos.x += Math.sin(timeSec * 37) * shakeAmt;
      _targetPos.y += Math.cos(timeSec * 43) * shakeAmt;

      camera.fov += (66 - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
      camera.position.copy(_targetPos);
      camera.up.copy(_targetUp);
      camera.lookAt(_targetLook);
      smoothPos.copy(_targetPos);
      smoothLook.copy(_targetLook);
      smoothUp.copy(_targetUp);
      initialized = true;
      return;
    }

    if (mode === 'orbit') {
      const ang = timeSec * 0.35 + 0.9;
      _targetPos.copy(state.position)
        .addScaledVector(_fwd, Math.sin(ang) * 19)
        .addScaledVector(_right, Math.cos(ang) * 19)
        .addScaledVector(_worldUp, 5.5);
      _targetLook.copy(state.position).addScaledVector(_fwd, 6);
      _targetUp.copy(_worldUp);
    } else {
      // Responsive horizon-aware Chase Cam with subtle bank lead & speed FOV stretch
      const speedNorm = Math.min(1, state.airspeedMps / 125);
      const targetFov = 58 + speedNorm * 13;
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
      camera.updateProjectionMatrix();

      const followDist = 17.5 + speedNorm * 3.5;
      const followHeight = state.onGround ? 5.0 : 4.4;
      const bankLead = THREE.MathUtils.clamp(-state.rollDeg * 0.04, -2.8, 2.8);

      _targetPos.copy(state.position)
        .addScaledVector(_fwd, -followDist)
        .addScaledVector(_up, followHeight * 0.58)
        .addScaledVector(_worldUp, followHeight * 0.42)
        .addScaledVector(_right, bankLead);

      // Never clip camera underneath terrain or ocean
      const groundH = Math.max(0, sampleTerrainHeight(_targetPos.x, _targetPos.z));
      if (_targetPos.y < groundH + 2.4) _targetPos.y = groundH + 2.4;

      _targetLook.copy(state.position)
        .addScaledVector(_fwd, 28)
        .addScaledVector(_worldUp, 1.2);

      // Blend aircraft up with world up so inverted maneuvers stay readable and gentle banks feel grounded
      _targetUp.copy(_worldUp).lerp(_up, 0.28).normalize();
    }

    const posAlpha = initialized ? 1 - Math.exp(-dt * 8.5) : 1;
    const lookAlpha = initialized ? 1 - Math.exp(-dt * 11.5) : 1;
    smoothPos.lerp(_targetPos, posAlpha);
    smoothLook.lerp(_targetLook, lookAlpha);
    smoothUp.lerp(_targetUp, Math.min(1, dt * 7)).normalize();

    camera.position.copy(smoothPos);
    camera.up.copy(smoothUp);
    camera.lookAt(smoothLook);
    initialized = true;
  }

  return {
    cycleMode,
    setMode,
    snapToAircraft,
    setStaticCinemaView,
    getMode: () => CAMERA_MODES[modeIndex],
    updateCameraRig,
  };
}
