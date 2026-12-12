// Tiny synthesized sounds: footsteps on stone, a gem chime, the gate's bell.
// No audio files — everything is an oscillator and a short envelope.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone({ freq, endFreq, type = "sine", seconds = 0.15, gain = 0.08, delay = 0 }) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

let stepSide = 0;
export function playStep() {
  // Alternate feet: a soft left-right patter on the stone.
  stepSide = 1 - stepSide;
  tone({
    freq: (stepSide ? 96 : 84) + Math.random() * 10,
    endFreq: 56, type: "triangle", seconds: 0.07, gain: 0.032,
  });
}

export function playBump() {
  tone({ freq: 64, endFreq: 44, type: "square", seconds: 0.09, gain: 0.03 });
}

export function playGem() {
  tone({ freq: 1180, type: "sine", seconds: 0.22, gain: 0.06 });
  tone({ freq: 1760, type: "sine", seconds: 0.3, gain: 0.045, delay: 0.07 });
}

export function playGateBell() {
  for (const [freq, delay] of [[659, 0], [880, 0.14], [1318, 0.28]]) {
    tone({ freq, type: "sine", seconds: 0.7, gain: 0.07, delay });
  }
}

export function playOilWarning() {
  tone({ freq: 392, type: "triangle", seconds: 0.16, gain: 0.05 });
  tone({ freq: 392, type: "triangle", seconds: 0.16, gain: 0.05, delay: 0.2 });
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
