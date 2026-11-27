// Briefing hangar screen, pause dialog, flight manual panel, toast notifications, and touchdown/crash telemetry debrief.

import { AIRFRAMES, SORTIES } from './config.js';

export function createUiOverlay(callbacks) {
  const $ = (id) => document.getElementById(id);
  const briefingScreen = $('briefing-screen');
  const airframeList = $('airframe-list');
  const sortieList = $('sortie-list');
  const controlsPanel = $('controls-panel');
  const pauseScreen = $('pause-screen');
  const pauseTitle = $('pause-sortie-title');
  const optMouseYoke = $('opt-mouse-yoke');
  const optInvertPitch = $('opt-invert-pitch');
  const optMuteAudio = $('opt-mute-audio');
  const debriefScreen = $('debrief-screen');
  const debriefCard = debriefScreen.querySelector('.debrief-card');
  const debriefTag = $('debrief-status-tag');
  const debriefHeadline = $('debrief-headline');
  const debriefGrade = $('debrief-grade');
  const debriefSummary = $('debrief-summary');
  const debriefMetrics = $('debrief-metrics');
  const debriefScore = $('debrief-score');
  const debriefNextBtn = $('debrief-next-btn');
  const toastStack = $('toast-stack');

  let selectedSortieIndex = 0;
  let selectedAirframeIndex = 0;

  function renderAirframePills() {
    if (!airframeList) return;
    airframeList.innerHTML = '';
    AIRFRAMES.forEach((af, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `airframe-pill${idx === selectedAirframeIndex ? ' selected' : ''}`;
      btn.innerHTML = `<strong>${af.name} (${af.callsign})</strong><span>${af.role} · FUEL ${af.fuelCapacityKg}KG</span>`;
      btn.addEventListener('click', () => { selectedAirframeIndex = idx; renderAirframePills(); callbacks.onSelectAirframe?.(af); });
      airframeList.appendChild(btn);
    });
  }

  function renderSortieCards() {
    sortieList.innerHTML = '';
    SORTIES.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sortie-card${idx === selectedSortieIndex ? ' selected' : ''}`;
      btn.innerHTML = `<div class="sortie-card-head"><span class="sortie-code">${s.code}</span><span class="sortie-weather">${s.weatherLabel}</span></div><h3 class="sortie-name">${s.title}</h3><p class="sortie-desc">${s.description}</p>`;
      btn.addEventListener('click', () => { selectedSortieIndex = idx; renderSortieCards(); callbacks.onPreviewSortie?.(s); });
      sortieList.appendChild(btn);
    });
  }

  renderAirframePills();
  renderSortieCards();

  $('launch-sortie-btn').addEventListener('click', () => callbacks.onLaunchSortie?.(SORTIES[selectedSortieIndex], AIRFRAMES[selectedAirframeIndex]));
  $('toggle-help-btn').addEventListener('click', () => controlsPanel.classList.toggle('hidden'));
  $('close-help-btn').addEventListener('click', () => controlsPanel.classList.add('hidden'));
  $('resume-btn').addEventListener('click', () => callbacks.onResume?.());
  $('restart-btn').addEventListener('click', () => callbacks.onRestart?.());
  $('hangar-btn').addEventListener('click', () => callbacks.onOpenHangar?.());
  optMouseYoke.addEventListener('change', () => callbacks.onToggleMouseYoke?.(optMouseYoke.checked));
  optInvertPitch.addEventListener('change', () => callbacks.onToggleInvertPitch?.(optInvertPitch.checked));
  optMuteAudio.addEventListener('change', () => callbacks.onToggleMute?.(optMuteAudio.checked));
  debriefNextBtn.addEventListener('click', () => {
    selectedSortieIndex = (selectedSortieIndex + 1) % SORTIES.length;
    renderSortieCards();
    callbacks.onLaunchSortie?.(SORTIES[selectedSortieIndex]);
  });
  $('debrief-retry-btn').addEventListener('click', () => callbacks.onRestart?.());
  $('debrief-hangar-btn').addEventListener('click', () => callbacks.onOpenHangar?.());

  return {
    showBriefingScreen() { briefingScreen.classList.remove('hidden'); pauseScreen.classList.add('hidden'); debriefScreen.classList.add('hidden'); },
    hideAllScreens() { briefingScreen.classList.add('hidden'); pauseScreen.classList.add('hidden'); debriefScreen.classList.add('hidden'); },
    setPauseVisible(visible, sortie, opts) {
      if (visible) {
        pauseTitle.textContent = `${sortie.code} — ${sortie.title.toUpperCase()}`;
        optMouseYoke.checked = opts.mouseYoke; optInvertPitch.checked = opts.invertPitch; optMuteAudio.checked = opts.muted;
        pauseScreen.classList.remove('hidden');
      } else pauseScreen.classList.add('hidden');
    },
    showDebriefPanel(report) {
      briefingScreen.classList.add('hidden'); pauseScreen.classList.add('hidden'); debriefScreen.classList.remove('hidden');
      debriefCard.classList.toggle('crash-mode', !report.won);
      debriefTag.textContent = report.statusTag; debriefHeadline.textContent = report.headline;
      debriefGrade.textContent = report.grade; debriefGrade.classList.toggle('fail', !report.won);
      debriefSummary.textContent = report.summary; debriefScore.textContent = report.score.toLocaleString();
      debriefNextBtn.classList.toggle('hidden', !report.won);
      debriefMetrics.innerHTML = '';
      for (const m of report.metrics) {
        const cell = document.createElement('div'); cell.className = 'metric-cell';
        cell.innerHTML = `<div class="metric-label">${m.label}</div><div class="metric-value ${m.tone || ''}">${m.value}</div>`;
        debriefMetrics.appendChild(cell);
      }
    },
    updateMissionToast(text, tone = '') {
      const el = document.createElement('div'); el.className = `toast-item ${tone}`; el.textContent = text;
      toastStack.appendChild(el); window.setTimeout(() => el.remove(), 3400);
    },
    toggleHelpPanel() { controlsPanel.classList.toggle('hidden'); },
    setSelectedSortieById(id) {
      const idx = SORTIES.findIndex((s) => s.id === id);
      if (idx !== -1) { selectedSortieIndex = idx; renderSortieCards(); }
    },
  };
}
