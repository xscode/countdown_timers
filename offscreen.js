let audioCtx = null;

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'PLAY_ALARM') {
    playAlarm();
  }
});

function playAlarm() {
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const melody = [
      { freq: 523.25, t: 0 },
      { freq: 659.25, t: 0.14 },
      { freq: 783.99, t: 0.28 },
      { freq: 1046.5, t: 0.42 },
      { freq: 1318.5, t: 0.58 },
      { freq: 1046.5, t: 0.72 },
      { freq: 1318.5, t: 0.86 },
    ];

    melody.forEach(({ freq, t }) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = audioCtx.currentTime + t;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.4, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  } catch (e) {
    console.error('Offscreen audio error:', e);
  }
}
