// Solstice Wings — Main WebGL engine orchestrator, fixed-timestep physics loop, and sortie lifecycle controller.

import * as THREE from 'three';
import { AIRFRAMES, BIOMES, FLAP_MODES, SORTIES } from './config.js';
import { createFlightControls } from './controls.js';
import { createCameraRig } from './cameraRig.js';
import { createFlightAudio } from './audioSynth.js';
import { createOceanSurface } from './waterShader.js';
import { createAtmosphericSky } from './skyShader.js';
import { buildArchipelagoTerrain } from './terrain.js';
import { createFlightEffects } from './effects.js';
import { createAircraftState, stepAerodynamics } from './aerodynamics.js';
import { createMissionController } from './missions.js';
import { buildKestrelAircraft } from './aircraftModel.js';
import { createHudRenderer } from './hudCanvas.js';
import { buildWorldLandmarks } from './landmarks.js';
import { createUiOverlay } from './uiOverlay.js';
import { applyShotPreset } from './shotDirector.js';

const sceneCanvas = document.getElementById('scene-canvas');
const hudCanvas = document.getElementById('hud-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas: sceneCanvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.25, 20000);

// Assemble 3D world layers
const sky = createAtmosphericSky(scene);
const ocean = createOceanSurface(scene);
const terrain = buildArchipelagoTerrain();
scene.add(terrain);
const landmarks = buildWorldLandmarks(scene);
const aircraftModel = buildKestrelAircraft(scene);
const effects = createFlightEffects(scene);
const mission = createMissionController(scene, effects);
const cameraRig = createCameraRig(camera);
const hud = createHudRenderer(hudCanvas);
const audio = createFlightAudio();

// Engine runtime state
const BIOME_KEYS = Object.keys(BIOMES);
let currentSortie = SORTIES[0];
let currentAirframe = AIRFRAMES[0];
let currentBiome = BIOMES[currentSortie.biome];
let aircraftState = createAircraftState(currentSortie, currentAirframe);
let gamePhase = 'briefing'; // 'briefing' | 'flying' | 'paused' | 'debrief'
let simFrozen = false;
let simTimeSec = 0;

function applyBiome(biomeKey) {
  currentBiome = BIOMES[biomeKey] ?? BIOMES.golden;
  sky.applyBiome(currentBiome);
  ocean.applyBiome(currentBiome);
}

function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  hud.resize(w, h);
}

function buildCrashDebrief(state) {
  return {
    won: false,
    grade: 'X',
    statusTag: `${currentSortie.code} · FLIGHT TERMINATED`,
    headline: state.crashReason || 'AIRCRAFT LOST',
    summary: state.crashDetail || 'Airframe lost during sortie. Inspect telemetry and retry immediately with R.',
    score: mission.progress.score,
    metrics: [
      { label: 'IMPACT SPEED', value: `${Math.round(state.airspeedMps * 1.94384)} KT`, tone: 'bad' },
      { label: 'VERTICAL RATE', value: `${state.verticalSpeedMps.toFixed(1)} m/s`, tone: 'bad' },
      { label: 'FUEL LEFT', value: `${Math.round(state.fuelRatio * 100)}%`, tone: state.lowFuel ? 'warn' : '' },
      { label: 'GEAR STATE', value: state.gearDown ? 'DOWN' : 'UP', tone: state.gearDown ? 'good' : 'warn' },
      { label: 'OBJECTIVES', value: `${mission.progress.completedObjectives}/${mission.progress.totalObjectives}`, tone: '' },
      { label: 'BANK ANGLE', value: `${Math.abs(Math.round(state.rollDeg))}°`, tone: '' },
    ],
  };
}

function startSortie(sortie, opts = {}) {
  currentSortie = sortie;
  if (opts.airframe) currentAirframe = opts.airframe;
  simFrozen = false;
  applyBiome(sortie.biome);
  effects.resetEffects();
  aircraftModel.applyAirframeVariant(currentAirframe);
  aircraftState = createAircraftState(sortie, currentAirframe);
  mission.loadSortie(sortie);
  cameraRig.setMode('chase');
  aircraftModel.updateAircraftAnimations(aircraftState, 0.016, simTimeSec, false);
  cameraRig.snapToAircraft(aircraftState, aircraftModel);

  ui.setSelectedSortieById(sortie.id);
  if (opts.skipBriefing) {
    gamePhase = 'flying';
    ui.hideAllScreens();
  } else {
    audio.unlock();
    gamePhase = 'flying';
    ui.hideAllScreens();
    ui.updateMissionToast(`${sortie.code}: ${sortie.title} — CLEARED FOR FLIGHT`, 'success');
  }
}

const ui = createUiOverlay({
  onSelectAirframe(af) {
    currentAirframe = af;
    aircraftModel.applyAirframeVariant(af);
  },
  onPreviewSortie(sortie) {
    currentSortie = sortie;
    applyBiome(sortie.biome);
    aircraftState = createAircraftState(sortie, currentAirframe);
    mission.loadSortie(sortie);
  },
  onLaunchSortie(sortie, af) {
    startSortie(sortie, { airframe: af ?? currentAirframe });
  },
  onResume() {
    if (gamePhase === 'paused') {
      gamePhase = 'flying';
      ui.setPauseVisible(false, currentSortie, {});
    }
  },
  onRestart() {
    startSortie(currentSortie);
  },
  onOpenHangar() {
    gamePhase = 'briefing';
    simFrozen = false;
    ui.showBriefingScreen();
  },
  onToggleMouseYoke(val) {
    controls.setMouseYoke(val);
    ui.updateMissionToast(val ? 'MOUSE YOKE ENABLED' : 'KEYBOARD FLIGHT MODE');
  },
  onToggleInvertPitch(val) {
    controls.setInvertPitch(val);
    ui.updateMissionToast(val ? 'PITCH AXIS INVERTED' : 'PITCH AXIS NORMAL');
  },
  onToggleMute(val) {
    audio.setMuted(val);
  },
});

const controls = createFlightControls(sceneCanvas, {
  onCycleCamera() {
    if (gamePhase !== 'flying') return;
    const mode = cameraRig.cycleMode();
    ui.updateMissionToast(`CAMERA · ${mode.toUpperCase()}`);
  },
  onToggleGear() {
    if (gamePhase !== 'flying' || aircraftState.onGround) return;
    aircraftState.gearDown = !aircraftState.gearDown;
    audio.playGearClunk();
    ui.updateMissionToast(aircraftState.gearDown ? 'LANDING GEAR EXTENDING' : 'LANDING GEAR RETRACTING');
  },
  onCycleFlaps() {
    if (gamePhase !== 'flying') return;
    aircraftState.flapIndex = (aircraftState.flapIndex + 1) % FLAP_MODES.length;
    audio.playGearClunk();
    ui.updateMissionToast(`FLAPS · ${FLAP_MODES[aircraftState.flapIndex].label}`);
  },
  onToggleMouseYoke(enabled) {
    ui.updateMissionToast(enabled ? 'MOUSE YOKE ENABLED' : 'MOUSE YOKE OFF');
  },
  onToggleInvertPitch(enabled) {
    ui.updateMissionToast(enabled ? 'PITCH INVERTED' : 'PITCH NORMAL');
  },
  onToggleMute() {
    audio.setMuted(!audio.isMuted());
    ui.updateMissionToast(audio.isMuted() ? 'AUDIO MUTED' : 'AUDIO UNMUTED');
  },
  onToggleHelp() {
    ui.toggleHelpPanel();
  },
  onCycleWeather() {
    if (gamePhase !== 'flying') return;
    const nextIdx = (BIOME_KEYS.indexOf(currentBiome.id) + 1) % BIOME_KEYS.length;
    applyBiome(BIOME_KEYS[nextIdx]);
    ui.updateMissionToast(`WEATHER · ${currentBiome.label}`);
  },
  onRestart() {
    if (gamePhase === 'flying' || gamePhase === 'paused' || gamePhase === 'debrief') {
      startSortie(currentSortie);
    }
  },
  onTogglePause() {
    if (gamePhase === 'flying') {
      gamePhase = 'paused';
      ui.setPauseVisible(true, currentSortie, {
        mouseYoke: controls.state.mouseYokeEnabled,
        invertPitch: controls.state.invertPitch,
        muted: audio.isMuted(),
      });
    } else if (gamePhase === 'paused') {
      gamePhase = 'flying';
      ui.setPauseVisible(false, currentSortie, {});
    }
  },
  onPrimaryAction() {
    if (gamePhase !== 'flying') return;
    audio.unlock();
    mission.triggerPrimaryAction(aircraftState, {
      onObjectiveHit(msg) {
        audio.playRingChime();
        ui.updateMissionToast(msg, 'success');
      },
      onToast(msg, tone) {
        ui.updateMissionToast(msg, tone);
      },
    });
  },
});

handleResize();
window.addEventListener('resize', handleResize);

// Check URL query for deterministic ?shot= capture mode
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const engineHandle = {
  startSortie,
  mission,
  cameraRig,
  aircraftModel,
  effects,
  ui,
  getAircraftState: () => aircraftState,
  freezeSimulation() {
    simFrozen = true;
    gamePhase = 'debrief';
  },
};

if (!applyShotPreset(shotParam, engineHandle)) {
  applyBiome(currentSortie.biome);
  mission.loadSortie(currentSortie);
  ui.showBriefingScreen();
} else if (shotParam !== 'carrier-touchdown') {
  // Keep non-debrief shots alive visually while paused from drifting off-composition until player presses a key
  simFrozen = true;
  window.addEventListener(
    'keydown',
    () => {
      simFrozen = false;
      if (shotParam !== 'cockpit-final') cameraRig.setMode('chase');
    },
    { once: true },
  );
}

let lastFrameMs = performance.now();

function animate(nowMs) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
  lastFrameMs = nowMs;

  if (gamePhase === 'briefing') {
    simTimeSec += rawDt;
    // Live sweeping golden-hour aerial preview behind the Hangar briefing card
    const orbitAng = simTimeSec * 0.14;
    const focusX = 0;
    const focusZ = 0;
    camera.position.set(
      focusX + Math.cos(orbitAng) * 340 - 160,
      118 + Math.sin(simTimeSec * 0.28) * 18,
      focusZ + Math.sin(orbitAng) * 260,
    );
    camera.up.set(0, 1, 0);
    camera.lookAt(140, 26, -40);
    sky.updateWeatherParticles(rawDt, simTimeSec, camera.position);
    ocean.updateOceanUniforms(simTimeSec);
    landmarks.updateLandmarks(rawDt, simTimeSec, aircraftState);
    aircraftModel.updateAircraftAnimations(aircraftState, rawDt, simTimeSec, false);
    renderer.render(scene, camera);
    hud.renderHud(aircraftState, mission.progress, currentSortie, currentBiome, camera, 'chase', controls.state, true);
    return;
  }

  if (gamePhase === 'flying' && !simFrozen) {
    simTimeSec += rawDt;
    const input = controls.sampleControlInputs(rawDt);

    // Sub-step aerodynamics for rock-solid integration
    const subSteps = 2;
    const subDt = rawDt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const ev = stepAerodynamics(aircraftState, input, currentBiome, subDt, simTimeSec);
      if (ev.touchdown || ev.hardTouchdown) {
        audio.playTouchdownSound();
        effects.emitTouchdownSmoke(aircraftState.position, ev.hardTouchdown ? 20 : 14);
        if (aircraftState.touchdownReport) {
          const td = aircraftState.touchdownReport;
          ui.updateMissionToast(
            `${td.arrestedWire ? 'WIRE CAUGHT!' : 'TOUCHDOWN'} · ${td.quality} (-${td.sinkRateMps.toFixed(1)} M/S)`,
            td.quality === 'HARD' ? 'warn' : 'success',
          );
        }
      }
      if (ev.crashed) {
        audio.playCrashSound();
        effects.emitCrashDebris(aircraftState.position);
        gamePhase = 'debrief';
        ui.showDebriefPanel(buildCrashDebrief(aircraftState));
      }
    }

    mission.updateMissionProgress(aircraftState, rawDt, simTimeSec, {
      onObjectiveHit(msg) {
        audio.playRingChime();
        ui.updateMissionToast(msg, 'success');
      },
      onSortieComplete(report) {
        audio.playRingChime();
        gamePhase = 'debrief';
        ui.showDebriefPanel(report);
      },
    });
  } else if (gamePhase === 'debrief' && !simFrozen) {
    simTimeSec += rawDt;
    stepAerodynamics(aircraftState, { pitch: 0, roll: 0, yaw: 0, throttleDelta: 0, airbrake: true, brake: true }, currentBiome, rawDt, simTimeSec);
  }

  const isCockpit = cameraRig.getMode() === 'cockpit';
  aircraftModel.updateAircraftAnimations(aircraftState, rawDt, simTimeSec, isCockpit);
  if (!simFrozen) {
    effects.updateWingtipTrails(aircraftState, aircraftModel, rawDt);
    sky.updateWeatherParticles(rawDt, simTimeSec, aircraftState.position);
    ocean.updateOceanUniforms(simTimeSec);
    landmarks.updateLandmarks(rawDt, simTimeSec, aircraftState);
  } else {
    sky.updateWeatherParticles(0, simTimeSec, aircraftState.position);
    ocean.updateOceanUniforms(simTimeSec);
    landmarks.updateLandmarks(0, simTimeSec, aircraftState);
  }

  cameraRig.updateCameraRig(aircraftState, aircraftModel, rawDt, simTimeSec);
  audio.updateEngineAndWindAudio(aircraftState, rawDt, gamePhase !== 'flying' || simFrozen);

  renderer.render(scene, camera);
  hud.renderHud(
    aircraftState,
    mission.progress,
    currentSortie,
    currentBiome,
    camera,
    cameraRig.getMode(),
    controls.state,
    gamePhase === 'debrief',
  );
}

requestAnimationFrame(animate);
