// Unified keyboard + optional mouse-yoke + scroll-wheel flight input manager.
// Keeps pilot authority crisp at every airspeed with zero browser scroll interference.

export function createFlightControls(canvas, callbacks) {
  const keys = new Set();
  const state = {
    mouseYokeEnabled: false,
    invertPitch: false,
    mouseNormX: 0,
    mouseNormY: 0,
    wheelThrottleImpulse: 0,
    mouseDown: false,
    pitch: 0,
    roll: 0,
    yaw: 0,
    throttleDelta: 0,
    airbrake: false,
    brake: false,
  };

  function handleKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    const fresh = !keys.has(e.code);
    keys.add(e.code);

    if (!fresh) return;
    if (e.code === 'KeyC') callbacks.onCycleCamera?.();
    else if (e.code === 'KeyG') callbacks.onToggleGear?.();
    else if (e.code === 'KeyF') callbacks.onCycleFlaps?.();
    else if (e.code === 'KeyV') {
      state.mouseYokeEnabled = !state.mouseYokeEnabled;
      callbacks.onToggleMouseYoke?.(state.mouseYokeEnabled);
    } else if (e.code === 'KeyI') {
      state.invertPitch = !state.invertPitch;
      callbacks.onToggleInvertPitch?.(state.invertPitch);
    } else if (e.code === 'KeyM') callbacks.onToggleMute?.();
    else if (e.code === 'KeyH') callbacks.onToggleHelp?.();
    else if (e.code === 'KeyT') callbacks.onCycleWeather?.();
    else if (e.code === 'KeyR') callbacks.onRestart?.();
    else if (e.code === 'KeyP' || e.code === 'Escape') callbacks.onTogglePause?.();
    else if (e.code === 'Space') callbacks.onPrimaryAction?.();
  }

  function handleKeyUp(e) {
    keys.delete(e.code);
  }

  function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    state.mouseNormX = Math.max(-1, Math.min(1, nx));
    state.mouseNormY = Math.max(-1, Math.min(1, ny));
  }

  function handleMouseDown(e) {
    if (e.button === 0) {
      state.mouseDown = true;
      callbacks.onPrimaryAction?.();
    }
  }

  function handleMouseUp(e) {
    if (e.button === 0) state.mouseDown = false;
  }

  function handleWheel(e) {
    e.preventDefault();
    state.wheelThrottleImpulse += e.deltaY < 0 ? 0.08 : -0.08;
  }

  function handleBlur() {
    keys.clear();
    state.mouseDown = false;
  }

  window.addEventListener('keydown', handleKeyDown, { passive: false });
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  canvas.addEventListener('mousemove', handleMouseMove);
  canvas.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('mouseup', handleMouseUp);
  canvas.addEventListener('wheel', handleWheel, { passive: false });

  function sampleControlInputs(dt) {
    const pitchUpKey = keys.has('KeyS') || keys.has('ArrowDown');
    const pitchDownKey = keys.has('KeyW') || keys.has('ArrowUp');
    const rollLeftKey = keys.has('KeyA') || keys.has('ArrowLeft');
    const rollRightKey = keys.has('KeyD') || keys.has('ArrowRight');
    const yawLeftKey = keys.has('KeyQ');
    const yawRightKey = keys.has('KeyE');
    const thrUpKey = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Equal');
    const thrDownKey = keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('Minus');

    let targetPitch = (pitchUpKey ? 1 : 0) - (pitchDownKey ? 1 : 0);
    let targetRoll = (rollRightKey ? 1 : 0) - (rollLeftKey ? 1 : 0);
    const targetYaw = (yawRightKey ? 1 : 0) - (yawLeftKey ? 1 : 0);

    if (state.mouseYokeEnabled && targetPitch === 0 && targetRoll === 0) {
      const deadzone = 0.06;
      const mx = Math.abs(state.mouseNormX) < deadzone ? 0 : (state.mouseNormX - Math.sign(state.mouseNormX) * deadzone) / (1 - deadzone);
      const my = Math.abs(state.mouseNormY) < deadzone ? 0 : (state.mouseNormY - Math.sign(state.mouseNormY) * deadzone) / (1 - deadzone);
      targetRoll = mx * Math.abs(mx) * 0.95 + mx * 0.15;
      targetPitch = my * Math.abs(my) * 0.9 + my * 0.15;
    }

    if (state.invertPitch) targetPitch = -targetPitch;

    const smooth = Math.min(1, dt * 11);
    state.pitch += (Math.max(-1, Math.min(1, targetPitch)) - state.pitch) * smooth;
    state.roll += (Math.max(-1, Math.min(1, targetRoll)) - state.roll) * smooth;
    state.yaw += (targetYaw - state.yaw) * smooth;

    const keyThr = ((thrUpKey ? 1 : 0) - (thrDownKey ? 1 : 0)) * 0.58;
    state.throttleDelta = keyThr + state.wheelThrottleImpulse / Math.max(0.016, dt);
    state.wheelThrottleImpulse = 0;

    state.airbrake = keys.has('KeyB');
    state.brake = keys.has('Space') || keys.has('KeyB') || state.mouseDown;
    return state;
  }

  return {
    state,
    sampleControlInputs,
    setMouseYoke(enabled) {
      state.mouseYokeEnabled = Boolean(enabled);
    },
    setInvertPitch(enabled) {
      state.invertPitch = Boolean(enabled);
    },
  };
}
