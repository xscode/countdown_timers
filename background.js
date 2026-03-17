chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'START_TIMER') {
    chrome.alarms.create(`timer_${msg.timerId}`, { when: msg.endTime });
  } else if (msg.type === 'STOP_TIMER' || msg.type === 'TIMER_FINISHED_IN_POPUP') {
    chrome.alarms.clear(`timer_${msg.timerId}`);
  }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith('timer_')) return;
  // Only fires when no content script was running to catch it
  await triggerAlarmSound();
});

async function triggerAlarmSound() {
  const offscreenUrl = chrome.runtime.getURL('offscreen.html');
  try {
    const existing = await chrome.offscreen.hasDocument();
    if (!existing) {
      await chrome.offscreen.createDocument({
        url: offscreenUrl,
        reasons: ['AUDIO_PLAYBACK'],
        justification: 'Play timer completion alarm'
      });
    }
  } catch (e) {}
  chrome.runtime.sendMessage({ type: 'PLAY_ALARM' }).catch(() => {});
  setTimeout(async () => { try { await chrome.offscreen.closeDocument(); } catch (e) {} }, 4000);
}