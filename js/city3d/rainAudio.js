/**
 * Soft, offline Web Audio API gentle rain sound generator (zero audio files).
 * Uses looped soft pink-filtered noise + gentle breeze LFO with smooth fade-in/out.
 * Automatically respects browser autoplay policies by starting inside a user click.
 */

let ctx = null;
let masterGain = null;
let noiseSource = null;
let isMuted = false;
let isPlaying = false;

function ensureGraph() {
  if (ctx) return true;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;

  try {
    ctx = new AudioCtx();

    // Build 3-second soft pink noise buffer (gentle rain pattering warmth)
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }

    noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    // Gentle low-pass + high-pass shaping so it sounds like cozy soft drizzle, never harsh static
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 260;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1150;

    // Subtle slow breeze modulation on the low-pass cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    noiseSource.connect(hp);
    hp.connect(lp);
    lp.connect(masterGain);
    masterGain.connect(ctx.destination);
    noiseSource.start();
    return true;
  } catch {
    return false;
  }
}

function applyGain() {
  if (!ctx || !masterGain) return;
  const target = isPlaying && !isMuted ? 0.42 : 0.0001;
  const now = ctx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setTargetAtTime(target, now, isPlaying && !isMuted ? 0.25 : 0.22);
}

export function setRainAudioPlaying(shouldPlay) {
  isPlaying = Boolean(shouldPlay);
  if (isPlaying && !isMuted) {
    if (!ensureGraph()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }
  applyGain();
}

export function setRainAudioMuted(muted) {
  isMuted = Boolean(muted);
  if (!isMuted && isPlaying) {
    if (!ensureGraph()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }
  applyGain();
}

export function isRainAudioMuted() {
  return isMuted;
}
