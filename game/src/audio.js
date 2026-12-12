// Small synthesised sounds — no audio files, no network. The context is
// created on the first user gesture, as browsers require.

let context = null;

export function ensureAudio() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) context = new AudioCtor();
  }
  if (context && context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, type = 'sine', gain = 0.12) {
  if (!context) return;
  const osc = context.createOscillator();
  const amp = context.createGain();
  const at = context.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(amp).connect(context.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

export function playSound(name, muted) {
  if (muted || !context) return;
  if (name === 'step') tone(190, 0, 0.05, 'triangle', 0.03);
  else if (name === 'bump') tone(95, 0, 0.09, 'square', 0.05);
  else if (name === 'firefly') { tone(880, 0, 0.14); tone(1318, 0.08, 0.2); }
  else if (name === 'key') { tone(659, 0, 0.12); tone(988, 0.09, 0.22); }
  else if (name === 'gate') { tone(392, 0, 0.16, 'triangle', 0.1); tone(587, 0.12, 0.26, 'triangle', 0.1); }
  else if (name === 'locked') { tone(220, 0, 0.1, 'square', 0.05); tone(185, 0.1, 0.14, 'square', 0.05); }
  else if (name === 'exit') [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.11, 0.32, 'triangle', 0.12));
}
