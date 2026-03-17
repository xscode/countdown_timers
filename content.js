(function () {
  if (document.getElementById('ct-bar-root')) return;

  let timers = [];
  let timerStates = {};
  let settings = { barVisible: true, autoRestart: false };
  let tickInterval = null;
  let audioCtx = null;

  // ── DOM ────────────────────────────────────────────────────────────────────
  const root = document.createElement('div');
  root.id = 'ct-bar-root';
  const bar = document.createElement('div');
  bar.id = 'ct-bar';
  root.appendChild(bar);
  document.body.appendChild(root);

  // ── Helpers ────────────────────────────────────────────────────────────────
  function getDurationMs(t) { return (t.minutes * 60 + t.seconds) * 1000; }
  function getState(id) { return timerStates[id] || { status: 'idle' }; }
  function getRemainingMs(timer) {
    const state = getState(timer.id);
    if (state.status === 'running') return Math.max(0, state.endTime - Date.now());
    return getDurationMs(timer);
  }
  function formatMs(ms) {
    const s = Math.ceil(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`;
  }
  function visibleTimers() {
    return [...timers]
      .filter(t => t.visible !== false)
      .sort((a, b) => getDurationMs(b) - getDurationMs(a));
  }
  function escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  function render() {
    bar.innerHTML = '';
    const shown = visibleTimers();
    if (shown.length === 0) { bar.classList.add('ct-hidden'); return; }
    bar.classList.remove('ct-hidden');

    shown.forEach(timer => {
      const isRunning = getState(timer.id).status === 'running';
      const remaining = getRemainingMs(timer);
      const progress = getDurationMs(timer) > 0 ? (remaining / getDurationMs(timer)) * 100 : 100;

      const chip = document.createElement('div');
      chip.className = `ct-timer ${isRunning ? 'ct-running' : 'ct-idle'}`;
      chip.dataset.id = timer.id;
      chip.innerHTML = `
        <span class="ct-play-hint">${isRunning ? '■' : '▶'}</span>
        <span class="ct-digits">${formatMs(remaining)}</span>
        <span class="ct-name">${escHtml(timer.name)}</span>
        <div class="ct-timer-bar" style="width:${isRunning ? progress : 100}%"></div>
      `;
      chip.addEventListener('click', () => {
        const live = getState(timer.id).status === 'running';
        live ? stopTimer(timer.id) : startTimer(timer.id);
      });
      bar.appendChild(chip);
    });
  }

  function updateChip(timer) {
    const chip = bar.querySelector(`[data-id="${timer.id}"]`);
    if (!chip) return;
    const isRunning = getState(timer.id).status === 'running';
    const remaining = getRemainingMs(timer);
    const progress = getDurationMs(timer) > 0 ? (remaining / getDurationMs(timer)) * 100 : 100;
    chip.className = `ct-timer ${isRunning ? 'ct-running' : 'ct-idle'}`;
    chip.querySelector('.ct-digits').textContent = formatMs(remaining);
    chip.querySelector('.ct-timer-bar').style.width = `${isRunning ? progress : 100}%`;
    chip.querySelector('.ct-play-hint').textContent = isRunning ? '■' : '▶';
  }

  // ── Timer control ──────────────────────────────────────────────────────────
  async function startTimer(id) {
    const timer = timers.find(t => t.id === id);
    if (!timer || getDurationMs(timer) <= 0) return;
    const endTime = Date.now() + getDurationMs(timer);
    timerStates[id] = { status: 'running', endTime };
    await chrome.storage.local.set({ timerStates });
    try { chrome.runtime.sendMessage({ type: 'START_TIMER', timerId: id, endTime, timerName: timer.name }); } catch(e) {}
    updateChip(timer);
    ensureTick();
  }

  async function stopTimer(id) {
    timerStates[id] = { status: 'idle', manuallyStopped: true };
    await chrome.storage.local.set({ timerStates });
    try { chrome.runtime.sendMessage({ type: 'STOP_TIMER', timerId: id }); } catch(e) {}
    const timer = timers.find(t => t.id === id);
    if (timer) updateChip(timer);
  }

  // ── Tick ───────────────────────────────────────────────────────────────────
  function ensureTick() {
    if (tickInterval) return;
    tickInterval = setInterval(tick, 100);
  }

  function tick() {
    const finished = [];

    for (const timer of timers) {
      if (getState(timer.id).status !== 'running') continue;
      if (getRemainingMs(timer) <= 0) {
        finished.push(timer);
      } else {
        updateChip(timer);
      }
    }

    if (finished.length > 0) {
      finished.forEach(timer => {
        playAlarm();
        try { chrome.runtime.sendMessage({ type: 'TIMER_FINISHED_IN_POPUP', timerId: timer.id }); } catch(e) {}

        if (settings.autoRestart && !timerStates[timer.id]?.manuallyStopped) {
          const endTime = Date.now() + getDurationMs(timer);
          timerStates[timer.id] = { status: 'running', endTime };
          try { chrome.runtime.sendMessage({ type: 'START_TIMER', timerId: timer.id, endTime, timerName: timer.name }); } catch(e) {}
        } else {
          timerStates[timer.id] = { status: 'idle' };
        }
        updateChip(timer);
      });
      chrome.storage.local.set({ timerStates });
    }

    // Stop ticking only if nothing is running
    if (!timers.some(t => getState(t.id).status === 'running')) {
      clearInterval(tickInterval);
      tickInterval = null;
    }
  }

  // ── Audio ──────────────────────────────────────────────────────────────────
  function playAlarm() {
    try {
      if (!audioCtx) audioCtx = new AudioContext();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      [{ f:523.25,t:0 },{ f:659.25,t:.14 },{ f:783.99,t:.28 },{ f:1046.5,t:.42 },{ f:1318.5,t:.58 },{ f:1046.5,t:.72 },{ f:1318.5,t:.86 }]
        .forEach(({ f, t }) => {
          const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.frequency.value = f;
          const s = audioCtx.currentTime + t;
          gain.gain.setValueAtTime(0, s);
          gain.gain.linearRampToValueAtTime(0.35, s + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, s + 0.25);
          osc.start(s); osc.stop(s + 0.3);
        });
    } catch(e) {}
  }

  // ── Visibility ─────────────────────────────────────────────────────────────
  function applyVisibility() {
    root.style.display = settings.barVisible ? '' : 'none';
  }

  // ── Storage listeners ──────────────────────────────────────────────────────
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.timers) {
      timers = changes.timers.newValue || [];
      render();
      if (timers.some(t => getState(t.id).status === 'running')) ensureTick();
    }
    if (area === 'local') {
      if (changes.timerStates) {
        // Only update from storage if we didn't just write it ourselves
        // (avoid overwriting auto-restart state)
        const newStates = changes.timerStates.newValue || {};
        // Merge: prefer in-memory running states over stored idle ones
        // to avoid background.js race conditions
        Object.keys(newStates).forEach(id => {
          if (!timerStates[id] || timerStates[id].status !== 'running') {
            timerStates[id] = newStates[id];
          }
        });
        timers.forEach(t => updateChip(t));
        if (timers.some(t => getState(t.id).status === 'running')) ensureTick();
      }
      if (changes.barVisible !== undefined) {
        settings.barVisible = changes.barVisible.newValue !== false;
        applyVisibility();
      }
      if (changes.autoRestart !== undefined) {
        settings.autoRestart = !!changes.autoRestart.newValue;
      }
    }
  });

  // ── Init ───────────────────────────────────────────────────────────────────
  async function init() {
    const [sync, local] = await Promise.all([
      chrome.storage.sync.get('timers'),
      chrome.storage.local.get(['timerStates', 'barVisible', 'autoRestart'])
    ]);
    timers = sync.timers || [];
    timerStates = local.timerStates || {};
    settings.barVisible = local.barVisible !== false;
    settings.autoRestart = !!local.autoRestart;
    applyVisibility();
    render();
    if (timers.some(t => getState(t.id).status === 'running')) ensureTick();
  }

  init();
})();