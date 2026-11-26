// Procedural Web Audio synthesizer: dynamic turboprop/jet RPM engine drone, airflow rush,
// stall warning horn, ring chime harmonic arpeggios, gear clunk, touchdown tire chirp, and crash rumble.

export function createFlightAudio() {
  let ctx = null;
  let masterGain = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineGain = null;
  let windFilter = null;
  let windGain = null;
  let muted = false;
  let stallCooldown = 0;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.34;
      masterGain.connect(ctx.destination);

      // Dual-oscillator turboprop + turbine hum
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 480;
      engineGain.connect(engineFilter);
      engineFilter.connect(masterGain);

      engineOsc1 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc1.frequency.value = 68;
      engineOsc1.connect(engineGain);
      engineOsc1.start();

      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'triangle';
      engineOsc2.frequency.value = 136;
      engineOsc2.connect(engineGain);
      engineOsc2.start();

      // Filtered airflow noise buffer
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 500;
      windFilter.Q.value = 0.9;

      windGain = ctx.createGain();
      windGain.gain.value = 0.0;
      noiseSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);
      noiseSrc.start();
      return true;
    } catch {
      return false;
    }
  }

  function playTone(freq, duration, type = 'sine', volume = 0.25, delaySec = 0) {
    if (!ctx || muted) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function updateEngineAndWindAudio(state, dt, isPaused) {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (isPaused || state.crashed || muted) {
      engineGain.gain.setTargetAtTime(0, now, 0.08);
      windGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const rpm = state.engineAlive ? 0.22 + state.throttle * 0.78 : 0.05;
    engineOsc1.frequency.setTargetAtTime(48 + rpm * 105, now, 0.07);
    engineOsc2.frequency.setTargetAtTime(96 + rpm * 210 + state.airspeedMps * 0.5, now, 0.07);
    engineGain.gain.setTargetAtTime(state.engineAlive ? 0.14 + state.throttle * 0.18 : 0.02, now, 0.08);

    const speedRatio = Math.min(1, state.airspeedMps / 120);
    windFilter.frequency.setTargetAtTime(280 + speedRatio * 1450, now, 0.08);
    windGain.gain.setTargetAtTime(speedRatio * 0.22 + state.airbrake * 0.12, now, 0.08);

    // Periodic cockpit stall warning horn
    stallCooldown = Math.max(0, stallCooldown - dt);
    if (state.stalling && stallCooldown <= 0) {
      stallCooldown = 0.42;
      playTone(880, 0.14, 'square', 0.16, 0);
      playTone(660, 0.14, 'square', 0.14, 0.15);
    }
  }

  return {
    unlock: ensureContext,
    setMuted(flag) {
      muted = Boolean(flag);
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.34, ctx.currentTime, 0.05);
    },
    isMuted: () => muted,
    updateEngineAndWindAudio,
    playRingChime() {
      playTone(587.33, 0.14, 'triangle', 0.26, 0);
      playTone(880.0, 0.22, 'triangle', 0.28, 0.08);
      playTone(1174.66, 0.28, 'sine', 0.22, 0.16);
    },
    playGearClunk() {
      playTone(140, 0.14, 'sawtooth', 0.2, 0);
      playTone(105, 0.18, 'triangle', 0.18, 0.09);
    },
    playTouchdownSound() {
      playTone(210, 0.12, 'sawtooth', 0.24, 0);
      playTone(165, 0.22, 'sine', 0.2, 0.07);
    },
    playCrashSound() {
      playTone(95, 0.45, 'sawtooth', 0.35, 0);
      playTone(58, 0.65, 'square', 0.28, 0.05);
    },
  };
}
