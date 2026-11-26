// Briefing hangar screen, pause dialog, flight manual panel, toast notifications, and touchdown/crash telemetry debrief.

import { AIRFRAMES, SORTIES } from './config.js';

export function createUiOverlay(callbacks) {
  const briefingScreen = document.getElementById('briefing-screen');
  const airframeList = document.getElementById('airframe-list');
  const sortieList = document.getElementById('sortie-list');
  const launchBtn = document.getElementById('launch-sortie-btn');
  const toggleHelpBtn = document.getElementById('toggle-help-btn');
  const controlsPanel = document.getElementById('controls-panel');
  const closeHelpBtn = document.getElementById('close-help-btn');

  const pauseScreen = document.getElementById('pause-screen');
  const pauseTitle = document.getElementById('pause-sortie-title');
  const resumeBtn = document.getElementById('resume-btn');
  const restartBtn = document.getElementById('restart-btn');
  const hangarBtn = document.getElementById('hangar-btn');

  const optMouseYoke = document.getElementById('opt-mouse-yoke');
  const optInvertPitch = document.getElementById('opt-invert-pitch');
  const optMuteAudio = document.getElementById('opt-mute-audio');

  const debriefScreen = document.getElementById('debrief-screen');
  const debriefCard = debriefScreen.querySelector('.debrief-card');
  const debriefTag = document.getElementById('debrief-status-tag');
  const debriefHeadline = document.getElementById('debrief-headline');
  const debriefGrade = document.getElementById('debrief-grade');
  const debriefSummary = document.getElementById('debrief-summary');
  const debriefMetrics = document.getElementById('debrief-metrics');
  const debriefScore = document.getElementById('debrief-score');
  const debriefNextBtn = document.getElementById('debrief-next-btn');
  const debriefRetryBtn = document.getElementById('debrief-retry-btn');
  const debriefHangarBtn = document.getElementById('debrief-hangar-btn');

  const toastStack = document.getElementById('toast-stack');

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
      btn.addEventListener('click', () => {
        selectedAirframeIndex = idx;
        renderAirframePills();
        callbacks.onSelectAirframe?.(af);
      });
      airframeList.appendChild(btn);
    });
  }

  function renderSortieCards() {
    sortieList.innerHTML = '';
    SORTIES.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sortie-card${idx === selectedSortieIndex ? ' selected' : ''}`;
      btn.innerHTML = `
        <div class="sortie-card-head">
          <span class="sortie-code">${s.code}</span>
          <span class="sortie-weather">${s.weatherLabel}</span>
        </div>
        <h3 class="sortie-name">${s.title}</h3>
        <p class="sortie-desc">${s.description}</p>
      `;
      btn.addEventListener('click', () => {
        selectedSortieIndex = idx;
        renderSortieCards();
        callbacks.onPreviewSortie?.(s);
      });
      sortieList.appendChild(btn);
    });
  }

  renderAirframePills();
  renderSortieCards();

  launchBtn.addEventListener('click', () => callbacks.onLaunchSortie?.(SORTIES[selectedSortieIndex], AIRFRAMES[selectedAirframeIndex]));
  toggleHelpBtn.addEventListener('click', () => controlsPanel.classList.toggle('hidden'));
  closeHelpBtn.addEventListener('click', () => controlsPanel.classList.add('hidden'));

  resumeBtn.addEventListener('click', () => callbacks.onResume?.());
  restartBtn.addEventListener('click', () => callbacks.onRestart?.());
  hangarBtn.addEventListener('click', () => callbacks.onOpenHangar?.());

  optMouseYoke.addEventListener('change', () => callbacks.onToggleMouseYoke?.(optMouseYoke.checked));
  optInvertPitch.addEventListener('change', () => callbacks.onToggleInvertPitch?.(optInvertPitch.checked));
  optMuteAudio.addEventListener('change', () => callbacks.onToggleMute?.(optMuteAudio.checked));

  debriefNextBtn.addEventListener('click', () => {
    selectedSortieIndex = (selectedSortieIndex + 1) % SORTIES.length;
    renderSortieCards();
    callbacks.onLaunchSortie?.(SORTIES[selectedSortieIndex]);
  });
  debriefRetryBtn.addEventListener('click', () => callbacks.onRestart?.());
  debriefHangarBtn.addEventListener('click', () => callbacks.onOpenHangar?.());

  function showBriefingScreen() {
    briefingScreen.classList.remove('hidden');
    pauseScreen.classList.add('hidden');
    debriefScreen.classList.add('hidden');
  }

  function hideAllScreens() {
    briefingScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    debriefScreen.classList.add('hidden');
  }

  function setPauseVisible(visible, sortie, options) {
    if (visible) {
      pauseTitle.textContent = `${sortie.code} — ${sortie.title.toUpperCase()}`;
      optMouseYoke.checked = options.mouseYoke;
      optInvertPitch.checked = options.invertPitch;
      optMuteAudio.checked = options.muted;
      pauseScreen.classList.remove('hidden');
    } else {
      pauseScreen.classList.add('hidden');
    }
  }

  function showDebriefPanel(report) {
    briefingScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    debriefScreen.classList.remove('hidden');

    debriefCard.classList.toggle('crash-mode', !report.won);
    debriefTag.textContent = report.statusTag;
    debriefHeadline.textContent = report.headline;
    debriefGrade.textContent = report.grade;
    debriefGrade.classList.toggle('fail', !report.won);
    debriefSummary.textContent = report.summary;
    debriefScore.textContent = report.score.toLocaleString();
    debriefNextBtn.classList.toggle('hidden', !report.won);

    debriefMetrics.innerHTML = '';
    for (const m of report.metrics) {
      const cell = document.createElement('div');
      cell.className = 'metric-cell';
      cell.innerHTML = `
        <div class="metric-label">${m.label}</div>
        <div class="metric-value ${m.tone || ''}">${m.value}</div>
      `;
      debriefMetrics.appendChild(cell);
    }
  }

  function updateMissionToast(text, tone = '') {
    const el = document.createElement('div');
    el.className = `toast-item ${tone}`;
    el.textContent = text;
    toastStack.appendChild(el);
    window.setTimeout(() => el.remove(), 3400);
  }

  function toggleHelpPanel() {
    controlsPanel.classList.toggle('hidden');
  }

  function setSelectedSortieById(id) {
    const idx = SORTIES.findIndex((s) => s.id === id);
    if (idx !== -1) {
      selectedSortieIndex = idx;
      renderSortieCards();
    }
  }

  return {
    showBriefingScreen,
    hideAllScreens,
    setPauseVisible,
    showDebriefPanel,
    updateMissionToast,
    toggleHelpPanel,
    setSelectedSortieById,
  };
}
