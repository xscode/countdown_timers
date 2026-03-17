const toggleVisible = document.getElementById('toggle-visible');
const toggleAutoRestart = document.getElementById('toggle-auto-restart');

// Load saved settings
chrome.storage.local.get(['barVisible', 'autoRestart'], (result) => {
  toggleVisible.checked = result.barVisible !== false; // default on
  toggleAutoRestart.checked = !!result.autoRestart;   // default off
});

toggleVisible.addEventListener('change', () => {
  chrome.storage.local.set({ barVisible: toggleVisible.checked });
});

toggleAutoRestart.addEventListener('change', () => {
  chrome.storage.local.set({ autoRestart: toggleAutoRestart.checked });
});

document.getElementById('open-settings').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});
