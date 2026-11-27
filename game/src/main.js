// Solstice Wings — Main WebGL2 engine orchestrator, HDR bloom post-processing, weapons, and sortie lifecycle.

import * as THREE from 'three';
import { AIRFRAMES, BIOMES, FLAP_MODES, RUNWAYS, SORTIES } from './config.js';
import { createPostProcessor } from './postProcess.js';
import { createFlightControls } from './controls.js';
import { createCameraRig } from './cameraRig.js';
import { createFlightAudio } from './audioSynth.js';
import { createOceanSurface } from './waterShader.js';
import { createAtmosphericSky } from './skyShader.js';
import { buildArchipelagoTerrain } from './terrain.js';
import { createFlightEffects } from './effects.js';
import { createWeaponSystem } from './weapons.js';
import { createAircraftState, stepAerodynamics } from './aerodynamics.js';
import { createMissionController } from './missions.js';
import { buildKestrelAircraft } from './aircraftModel.js';
import { buildWorldLandmarks } from './landmarks.js';
import { createHudRenderer } from './hudCanvas.js';
import { createUiOverlay } from './uiOverlay.js';
import { applyShotPreset } from './shotDirector.js';

const sceneCanvas = document.getElementById('scene-canvas');
const hudCanvas = document.getElementById('hud-canvas');

const renderer = new THREE.WebGLRenderer({ canvas: sceneCanvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;

const postProcessor = createPostProcessor(renderer);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.25, 20000);

const sky = createAtmosphericSky(scene);
const ocean = createOceanSurface(scene);
scene.add(buildArchipelagoTerrain());
const landmarks = buildWorldLandmarks(scene);
const aircraftModel = buildKestrelAircraft(scene);
const effects = createFlightEffects(scene);
const audio = createFlightAudio();
const weapons = createWeaponSystem(scene, effects, audio);
const mission = createMissionController(scene, effects);
const cameraRig = createCameraRig(camera);
const hud = createHudRenderer(hudCanvas);

const BIOME_KEYS = Object.keys(BIOMES);
let currentSortie = SORTIES[0];
let currentAirframe = AIRFRAMES[0];
let currentBiome = BIOMES[currentSortie.biome];
let aircraftState = createAircraftState(currentSortie, currentAirframe);
let gamePhase = 'briefing';
let simFrozen = false;
let simTimeSec = 0;

function applyBiome(biomeKey) {
  currentBiome = BIOMES[biomeKey] ?? BIOMES.golden;
  sky.applyBiome(currentBiome);
  ocean.applyBiome(currentBiome);
}

function handleResize() {
  const w = window.innerWidth; const h = window.innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  postProcessor.resize(w, h);
  hud.resize(w, h);
}

function buildCrashDebrief(state) {
  return {
    won: false, grade: 'X', statusTag: `${currentSortie.code} · FLIGHT TERMINATED`,
    headline: state.crashReason || 'AIRCRAFT LOST',
    summary: state.crashDetail || 'Airframe lost during sortie. Inspect telemetry and retry with R.',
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
  weapons.resetWeapons(currentAirframe);
  aircraftModel.applyAirframeVariant(currentAirframe);
  aircraftState = createAircraftState(sortie, currentAirframe);
  mission.loadSortie(sortie);
  cameraRig.setMode('chase');
  aircraftModel.updateAircraftAnimations(aircraftState, 0.016, simTimeSec, false, mission.progress);
  cameraRig.snapToAircraft(aircraftState, aircraftModel);
  ui.setSelectedSortieById(sortie.id);
  gamePhase = 'flying';
  ui.hideAllScreens();
  if (!opts.skipBriefing) {
    audio.unlock();
    ui.updateMissionToast(`${sortie.code}: ${sortie.title} — CLEARED FOR FLIGHT`, 'success');
  }
}

const ui = createUiOverlay({
  onSelectAirframe(af) { currentAirframe = af; aircraftModel.applyAirframeVariant(af); weapons.resetWeapons(af); },
  onPreviewSortie(sortie) { currentSortie = sortie; applyBiome(sortie.biome); aircraftState = createAircraftState(sortie, currentAirframe); mission.loadSortie(sortie); },
  onLaunchSortie(sortie, af) { startSortie(sortie, { airframe: af ?? currentAirframe }); },
  onResume() { if (gamePhase === 'paused') { gamePhase = 'flying'; ui.setPauseVisible(false, currentSortie, {}); } },
  onRestart() { startSortie(currentSortie); },
  onOpenHangar() { gamePhase = 'briefing'; simFrozen = false; ui.showBriefingScreen(); },
  onToggleMouseYoke(val) { controls.setMouseYoke(val); ui.updateMissionToast(val ? 'MOUSE YOKE ENABLED' : 'KEYBOARD FLIGHT MODE'); },
  onToggleInvertPitch(val) { controls.setInvertPitch(val); ui.updateMissionToast(val ? 'PITCH AXIS INVERTED' : 'PITCH AXIS NORMAL'); },
  onToggleMute(val) { audio.setMuted(val); },
});

const controls = createFlightControls(sceneCanvas, {
  onCycleCamera() { if (gamePhase === 'flying') ui.updateMissionToast(`CAMERA · ${cameraRig.cycleMode().toUpperCase()}`); },
  onToggleGear() {
    if (gamePhase !== 'flying' || aircraftState.onGround) return;
    aircraftState.gearDown = !aircraftState.gearDown; audio.playGearClunk();
    ui.updateMissionToast(aircraftState.gearDown ? 'LANDING GEAR EXTENDING' : 'LANDING GEAR RETRACTING');
  },
  onCycleFlaps() {
    if (gamePhase !== 'flying') return;
    aircraftState.flapIndex = (aircraftState.flapIndex + 1) % FLAP_MODES.length; audio.playGearClunk();
    ui.updateMissionToast(`FLAPS · ${FLAP_MODES[aircraftState.flapIndex].label}`);
  },
  onLaunchMissile() {
    if (gamePhase !== 'flying') return;
    audio.unlock();
    if (weapons.launchMissile(aircraftState)) ui.updateMissionToast('FOX TWO — IR MISSILE AWAY');
  },
  onDeployFlares() {
    if (gamePhase !== 'flying') return;
    if (weapons.deployFlares(aircraftState)) ui.updateMissionToast('COUNTERMEASURE FLARES DEPLOYED');
  },
  onToggleMouseYoke(on) { ui.updateMissionToast(on ? 'MOUSE YOKE ENABLED' : 'MOUSE YOKE OFF'); },
  onToggleInvertPitch(on) { ui.updateMissionToast(on ? 'PITCH INVERTED' : 'PITCH NORMAL'); },
  onToggleMute() { audio.setMuted(!audio.isMuted()); ui.updateMissionToast(audio.isMuted() ? 'AUDIO MUTED' : 'AUDIO UNMUTED'); },
  onToggleHelp() { ui.toggleHelpPanel(); },
  onCycleWeather() {
    if (gamePhase !== 'flying') return;
    applyBiome(BIOME_KEYS[(BIOME_KEYS.indexOf(currentBiome.id) + 1) % BIOME_KEYS.length]);
    ui.updateMissionToast(`WEATHER · ${currentBiome.label}`);
  },
  onRestart() { if (gamePhase !== 'briefing') startSortie(currentSortie); },
  onTogglePause() {
    if (gamePhase === 'flying') {
      gamePhase = 'paused';
      ui.setPauseVisible(true, currentSortie, { mouseYoke: controls.state.mouseYokeEnabled, invertPitch: controls.state.invertPitch, muted: audio.isMuted() });
    } else if (gamePhase === 'paused') { gamePhase = 'flying'; ui.setPauseVisible(false, currentSortie, {}); }
  },
  onPrimaryAction() {
    if (gamePhase !== 'flying') return;
    audio.unlock();
    mission.triggerPrimaryAction(aircraftState, {
      onObjectiveHit(msg) { audio.playRingChime(); ui.updateMissionToast(msg, 'success'); },
      onToast(msg, tone) { ui.updateMissionToast(msg, tone); },
    });
  },
});

handleResize();
window.addEventListener('resize', handleResize);

const shotParam = new URLSearchParams(window.location.search).get('shot');
const engineHandle = {
  startSortie, mission, cameraRig, aircraftModel, effects, weapons, ui,
  getAircraftState: () => aircraftState,
  freezeSimulation() { simFrozen = true; gamePhase = 'debrief'; },
};

if (!applyShotPreset(shotParam, engineHandle)) {
  applyBiome(currentSortie.biome);
  mission.loadSortie(currentSortie);
  ui.showBriefingScreen();
} else if (shotParam !== 'carrier-touchdown') {
  simFrozen = true;
  window.addEventListener('keydown', () => { simFrozen = false; if (shotParam !== 'cockpit-final') cameraRig.setMode('chase'); }, { once: true });
}

let lastFrameMs = performance.now();
const _hookPos = new THREE.Vector3();

function animate(nowMs) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
  lastFrameMs = nowMs;

  if (gamePhase === 'briefing') {
    simTimeSec += rawDt;
    const ang = simTimeSec * 0.14;
    camera.position.set(Math.cos(ang) * 340 - 160, 118 + Math.sin(simTimeSec * 0.28) * 18, Math.sin(ang) * 260);
    camera.up.set(0, 1, 0); camera.lookAt(140, 26, -40);
    sky.updateWeatherParticles(rawDt, simTimeSec, camera.position);
    ocean.updateOceanUniforms(simTimeSec);
    landmarks.updateLandmarks(rawDt, simTimeSec, aircraftState);
    aircraftModel.updateAircraftAnimations(aircraftState, rawDt, simTimeSec, false, mission.progress);
    postProcessor.render(scene, camera);
    hud.renderHud(aircraftState, mission.progress, currentSortie, currentBiome, camera, 'chase', controls.state, weapons.hudState, [], true);
    return;
  }

  if (gamePhase === 'flying' && !simFrozen) {
    simTimeSec += rawDt;
    const input = controls.sampleControlInputs(rawDt);
    const subDt = rawDt * 0.5;
    for (let s = 0; s < 2; s++) {
      const ev = stepAerodynamics(aircraftState, input, currentBiome, subDt, simTimeSec);
      if (ev.touchdown || ev.hardTouchdown) {
        audio.playTouchdownSound();
        effects.emitTouchdownSmoke(aircraftState.position, ev.hardTouchdown ? 22 : 16);
        if (aircraftState.arrestedWire) {
          effects.emitWireSparks(aircraftState.position, 24);
          const cvn = RUNWAYS.find((r) => r.id === 'cvn-42');
          aircraftModel.root.updateMatrixWorld(true);
          aircraftModel.getTailhookWorldPosition(_hookPos);
          effects.setArrestingWire(_hookPos, new THREE.Vector3(cvn.centerX - 18.5, cvn.elevation + 0.18, cvn.centerZ + 52), new THREE.Vector3(cvn.centerX + 12, cvn.elevation + 0.18, cvn.centerZ + 52));
        }
        if (aircraftState.touchdownReport) {
          const td = aircraftState.touchdownReport;
          ui.updateMissionToast(`${td.arrestedWire ? `WIRE #${td.wireNumber} CAUGHT!` : 'TOUCHDOWN'} · ${td.quality} (-${td.sinkRateMps.toFixed(1)} M/S)`, td.quality === 'HARD' ? 'warn' : 'success');
        }
      }
      if (ev.crashed) {
        audio.playCrashSound(); effects.emitCrashDebris(aircraftState.position);
        gamePhase = 'debrief'; ui.showDebriefPanel(buildCrashDebrief(aircraftState));
      }
    }
    weapons.updateWeapons(aircraftState, input, mission.getDrones(), rawDt, {
      onTargetDestroyed(drone, method) {
        audio.playCrashSound(); audio.playRingChime();
        mission.destroyTarget(drone, method, { onObjectiveHit(msg) { ui.updateMissionToast(msg, 'success'); } });
      },
    });
    mission.updateMissionProgress(aircraftState, rawDt, simTimeSec, {
      onObjectiveHit(msg) { audio.playRingChime(); ui.updateMissionToast(msg, 'success'); },
      onSortieComplete(report) { audio.playRingChime(); gamePhase = 'debrief'; ui.showDebriefPanel(report); },
    });
  } else if (gamePhase === 'debrief' && !simFrozen) {
    simTimeSec += rawDt;
    stepAerodynamics(aircraftState, { pitch: 0, roll: 0, yaw: 0, throttleDelta: 0, airbrake: true, brake: true }, currentBiome, rawDt, simTimeSec);
  }

  const isCockpit = cameraRig.getMode() === 'cockpit';
  aircraftModel.updateAircraftAnimations(aircraftState, rawDt, simTimeSec, isCockpit, mission.progress);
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
  postProcessor.render(scene, camera);
  hud.renderHud(aircraftState, mission.progress, currentSortie, currentBiome, camera, cameraRig.getMode(), controls.state, weapons.hudState, mission.getDrones(), gamePhase === 'debrief');
}

requestAnimationFrame(animate);
