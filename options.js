let timers = [];
let editingId = null;

function generateId() {
  return 'timer_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}

function formatDuration(minutes, seconds) {
  return `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
}

function humanDuration(minutes, seconds) {
  const parts = [];
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 || minutes === 0) parts.push(`${seconds}s`);
  return parts.join(' ');
}

async function loadTimers() {
  const result = await chrome.storage.sync.get('timers');
  timers = result.timers || [];
  renderList();
}

async function saveTimers() {
  await chrome.storage.sync.set({ timers });
}

async function toggleVisible(id) {
  const timer = timers.find(t => t.id === id);
  if (!timer) return;
  timer.visible = !timer.visible;
  await saveTimers();
  renderList();
}

function renderList() {
  const list = document.getElementById('timers-list');
  const empty = document.getElementById('empty-state');
  list.innerHTML = '';

  if (timers.length === 0) {
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  timers.forEach(timer => {
    const isVisible = timer.visible !== false; // default visible
    const row = document.createElement('div');
    row.className = 'timer-row';
    row.innerHTML = `
      <div class="row-icon">${formatDuration(timer.minutes, timer.seconds)}</div>
      <div class="row-info">
        <div class="row-name">${escapeHtml(timer.name)}</div>
        <div class="row-duration">${humanDuration(timer.minutes, timer.seconds)}</div>
      </div>
      <div class="row-actions">
        <label class="switch" title="${isVisible ? 'Hide from bar' : 'Show in bar'}">
          <input type="checkbox" class="vis-toggle" data-id="${timer.id}" ${isVisible ? 'checked' : ''}>
          <span class="slider"></span>
        </label>
        <button class="btn-row btn-edit" data-id="${timer.id}" title="Edit">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button class="btn-row btn-delete" data-id="${timer.id}" title="Delete">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </button>
      </div>
    `;

    row.querySelector('.vis-toggle').addEventListener('change', () => toggleVisible(timer.id));
    row.querySelector('.btn-edit').addEventListener('click', () => openModal(timer.id));
    row.querySelector('.btn-delete').addEventListener('click', () => deleteTimer(timer.id));
    list.appendChild(row);
  });
}

function openModal(editId = null) {
  editingId = editId;
  const modal = document.getElementById('modal-overlay');
  const nameInput = document.getElementById('input-name');
  const minInput = document.getElementById('input-minutes');
  const secInput = document.getElementById('input-seconds');
  const error = document.getElementById('form-error');

  error.classList.add('hidden');
  document.getElementById('modal-title').textContent = editId ? 'Edit Timer' : 'Add Timer';

  if (editId) {
    const timer = timers.find(t => t.id === editId);
    nameInput.value = timer.name;
    minInput.value = timer.minutes;
    secInput.value = timer.seconds;
  } else {
    nameInput.value = '';
    minInput.value = '5';
    secInput.value = '0';
  }

  modal.classList.remove('hidden');
  setTimeout(() => nameInput.focus(), 50);
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  editingId = null;
}

async function saveTimer() {
  const name = document.getElementById('input-name').value.trim();
  const minutes = parseInt(document.getElementById('input-minutes').value) || 0;
  const seconds = parseInt(document.getElementById('input-seconds').value) || 0;
  const error = document.getElementById('form-error');

  if (!name) {
    error.textContent = 'Please enter a timer name.';
    error.classList.remove('hidden');
    document.getElementById('input-name').focus();
    return;
  }
  if (minutes === 0 && seconds === 0) {
    error.textContent = 'Duration must be greater than 0.';
    error.classList.remove('hidden');
    return;
  }
  if (seconds > 59) {
    error.textContent = 'Seconds must be between 0 and 59.';
    error.classList.remove('hidden');
    return;
  }

  if (editingId) {
    const idx = timers.findIndex(t => t.id === editingId);
    if (idx >= 0) timers[idx] = { ...timers[idx], name, minutes, seconds };
  } else {
    timers.push({ id: generateId(), name, minutes, seconds, visible: true });
  }

  await saveTimers();
  closeModal();
  renderList();
}

async function deleteTimer(id) {
  if (!confirm('Delete this timer?')) return;
  const stateResult = await chrome.storage.local.get('timerStates');
  const states = stateResult.timerStates || {};
  delete states[id];
  await chrome.storage.local.set({ timerStates: states });
  timers = timers.filter(t => t.id !== id);
  await saveTimers();
  renderList();
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

document.getElementById('btn-add').addEventListener('click', () => openModal());
document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('btn-cancel').addEventListener('click', closeModal);
document.getElementById('btn-save').addEventListener('click', saveTimer);
document.getElementById('modal-overlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
['input-name','input-minutes','input-seconds'].forEach(id => {
  document.getElementById(id).addEventListener('keydown', e => { if (e.key === 'Enter') saveTimer(); });
});
document.getElementById('input-seconds').addEventListener('blur', e => {
  let v = parseInt(e.target.value) || 0;
  e.target.value = Math.min(59, Math.max(0, v));
});

loadTimers();