// Unified keyboard + mouse-yoke + scroll-wheel flight & weapon input controller.

export function createFlightControls(canvas, callbacks) {
  const keys = new Set();
  const state = {
    mouseYokeEnabled: false, invertPitch: false,
    mouseNormX: 0, mouseNormY: 0, wheelThrottleImpulse: 0, mouseDown: false,
    pitch: 0, roll: 0, yaw: 0, throttleDelta: 0, airbrake: false, brake: false, firingCannon: false,
  };

  function handleKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    const fresh = !keys.has(e.code);
    keys.add(e.code);
    if (!fresh) return;
    if (e.code === 'KeyC') callbacks.onCycleCamera?.();
    else if (e.code === 'KeyG') callbacks.onToggleGear?.();
    else if (e.code === 'KeyF') callbacks.onCycleFlaps?.();
    else if (e.code === 'KeyX') callbacks.onLaunchMissile?.();
    else if (e.code === 'KeyZ') callbacks.onDeployFlares?.();
    else if (e.code === 'KeyV') { state.mouseYokeEnabled = !state.mouseYokeEnabled; callbacks.onToggleMouseYoke?.(state.mouseYokeEnabled); }
    else if (e.code === 'KeyI') { state.invertPitch = !state.invertPitch; callbacks.onToggleInvertPitch?.(state.invertPitch); }
    else if (e.code === 'KeyM') callbacks.onToggleMute?.();
    else if (e.code === 'KeyH') callbacks.onToggleHelp?.();
    else if (e.code === 'KeyT') callbacks.onCycleWeather?.();
    else if (e.code === 'KeyR') callbacks.onRestart?.();
    else if (e.code === 'KeyP' || e.code === 'Escape') callbacks.onTogglePause?.();
    else if (e.code === 'Space') callbacks.onPrimaryAction?.();
  }

  window.addEventListener('keydown', handleKeyDown, { passive: false });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); state.mouseDown = false; });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    state.mouseNormX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    state.mouseNormY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
  });
  canvas.addEventListener('mousedown', (e) => { if (e.button === 0) { state.mouseDown = true; callbacks.onPrimaryAction?.(); } });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) state.mouseDown = false; });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); state.wheelThrottleImpulse += e.deltaY < 0 ? 0.08 : -0.08; }, { passive: false });

  function sampleControlInputs(dt) {
    const pitchUp = keys.has('KeyS') || keys.has('ArrowDown');
    const pitchDown = keys.has('KeyW') || keys.has('ArrowUp');
    const rollLeft = keys.has('KeyA') || keys.has('ArrowLeft');
    const rollRight = keys.has('KeyD') || keys.has('ArrowRight');
    const thrUp = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Equal');
    const thrDown = keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('Minus');

    let targetPitch = (pitchUp ? 1 : 0) - (pitchDown ? 1 : 0);
    let targetRoll = (rollRight ? 1 : 0) - (rollLeft ? 1 : 0);
    const targetYaw = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);

    if (state.mouseYokeEnabled && targetPitch === 0 && targetRoll === 0) {
      const dz = 0.06;
      const mx = Math.abs(state.mouseNormX) < dz ? 0 : (state.mouseNormX - Math.sign(state.mouseNormX) * dz) / (1 - dz);
      const my = Math.abs(state.mouseNormY) < dz ? 0 : (state.mouseNormY - Math.sign(state.mouseNormY) * dz) / (1 - dz);
      targetRoll = mx * Math.abs(mx) * 0.95 + mx * 0.15;
      targetPitch = my * Math.abs(my) * 0.9 + my * 0.15;
    }
    if (state.invertPitch) targetPitch = -targetPitch;

    const sm = Math.min(1, dt * 11);
    state.pitch += (Math.max(-1, Math.min(1, targetPitch)) - state.pitch) * sm;
    state.roll += (Math.max(-1, Math.min(1, targetRoll)) - state.roll) * sm;
    state.yaw += (targetYaw - state.yaw) * sm;
    state.throttleDelta = ((thrUp ? 1 : 0) - (thrDown ? 1 : 0)) * 0.58 + state.wheelThrottleImpulse / Math.max(0.016, dt);
    state.wheelThrottleImpulse = 0;

    state.airbrake = keys.has('KeyB');
    state.brake = keys.has('Space') || keys.has('KeyB') || state.mouseDown;
    state.firingCannon = keys.has('Space') || state.mouseDown;
    return state;
  }

  return {
    state,
    sampleControlInputs,
    setMouseYoke(v) { state.mouseYokeEnabled = Boolean(v); },
    setInvertPitch(v) { state.invertPitch = Boolean(v); },
  };
}
