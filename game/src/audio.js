// Ember Clash — all sound is synthesised live with WebAudio: no audio files, no
// network. A short noise burst plus a pitched thump makes a punch; a filtered
// sweep makes a whoosh; a bell is two detuned sines. The context is created on the
// first user gesture, so autoplay rules never block it, and everything is silent
// until then.
let ctx = null;
let muted = false;
let noiseBuffer = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContextClass();
    const length = Math.floor(ctx.sampleRate * 0.25);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted || !noiseBuffer) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(now);
  src.stop(now + dur + 0.02);
}

/** Play one named game sound. Unknown names are ignored. */
export function playSound(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'jab':
      noise(0.07, 0.5, 1400);
      tone(190, 0.08, 'sine', 0.5, 90);
      break;
    case 'kick':
      noise(0.11, 0.6, 800);
      tone(140, 0.13, 'sine', 0.6, 55);
      break;
    case 'hit':
      noise(0.09, 0.7, 1000);
      tone(220, 0.1, 'triangle', 0.5, 70);
      break;
    case 'block':
      tone(620, 0.07, 'square', 0.18, 420);
      noise(0.05, 0.35, 2600);
      break;
    case 'whoosh':
      noise(0.16, 0.3, 500);
      break;
    case 'jump':
      tone(280, 0.12, 'sine', 0.25, 520);
      break;
    case 'special':
      tone(880, 0.22, 'sawtooth', 0.22, 220);
      noise(0.2, 0.35, 1800);
      break;
    case 'ko':
      tone(160, 0.7, 'sawtooth', 0.5, 40);
      noise(0.5, 0.5, 300);
      tone(90, 0.8, 'sine', 0.6, 35);
      break;
    case 'bell':
      tone(1180, 0.5, 'sine', 0.4);
      tone(1760, 0.4, 'sine', 0.22);
      break;
    case 'select':
      tone(660, 0.08, 'square', 0.2);
      tone(990, 0.1, 'square', 0.2);
      break;
    case 'round':
      tone(523, 0.12, 'square', 0.25);
      tone(784, 0.2, 'square', 0.25);
      break;
    default:
      break;
  }
}
