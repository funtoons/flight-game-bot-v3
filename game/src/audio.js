// Synthesised sound for Langit Biru: no recordings, no files, just an
// oscillator for the engine, short tones for the chimes, and a low thump
// for a crash. Everything starts only after the pilot's first gesture,
// so a browser never complains about autoplay.

export function makeSoundBoard() {
  return {
    context: null,
    engineOscillator: null,
    engineGain: null,
    muted: false,
    started: false,
  };
}

export function startAudio(board) {
  if (board.started) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    board.context = new AudioContext();
    board.engineOscillator = board.context.createOscillator();
    board.engineOscillator.type = 'sawtooth';
    board.engineOscillator.frequency.value = 62;
    const filter = board.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    board.engineGain = board.context.createGain();
    board.engineGain.gain.value = 0;
    board.engineOscillator.connect(filter);
    filter.connect(board.engineGain);
    board.engineGain.connect(board.context.destination);
    board.engineOscillator.start();
    board.started = true;
  } catch (error) {
    board.started = false;
  }
}

export function updateEngineHum(board, throttle, flying) {
  if (!board.started || !board.context) return;
  const target = board.muted || !flying ? 0 : 0.028 + throttle * 0.05;
  board.engineGain.gain.setTargetAtTime(target, board.context.currentTime, 0.12);
  board.engineOscillator.frequency.setTargetAtTime(52 + throttle * 68, board.context.currentTime, 0.1);
}

function playTone(board, frequency, startAt, length, volume, type) {
  if (!board.started || !board.context || board.muted) return;
  const now = board.context.currentTime + startAt;
  const oscillator = board.context.createOscillator();
  oscillator.type = type || 'sine';
  oscillator.frequency.value = frequency;
  const gain = board.context.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  oscillator.connect(gain);
  gain.connect(board.context.destination);
  oscillator.start(now);
  oscillator.stop(now + length + 0.05);
}

export function playRingChime(board) {
  playTone(board, 880, 0, 0.35, 0.16, 'sine');
  playTone(board, 1318, 0.08, 0.45, 0.14, 'sine');
}

export function playDropWhistle(board) {
  playTone(board, 660, 0, 0.5, 0.1, 'triangle');
  playTone(board, 440, 0.15, 0.5, 0.1, 'triangle');
}

export function playLandingFanfare(board) {
  const notes = [523, 659, 784, 1046];
  notes.forEach((frequency, index) => {
    playTone(board, frequency, index * 0.14, 0.5, 0.16, 'triangle');
  });
}

export function playCrashThud(board) {
  if (!board.started || !board.context || board.muted) return;
  const now = board.context.currentTime;
  const oscillator = board.context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(120, now);
  oscillator.frequency.exponentialRampToValueAtTime(34, now + 0.4);
  const gain = board.context.createGain();
  gain.gain.setValueAtTime(0.5, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  oscillator.connect(gain);
  gain.connect(board.context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.55);
}

export function playClick(board) {
  playTone(board, 740, 0, 0.12, 0.08, 'square');
}
