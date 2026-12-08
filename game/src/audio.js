// PETIR SENJA — audio.js
// One job: procedural WebAudio sounds — no audio files, no network.
// Whistle, kick thump, crowd cheer swell, goal jingle. Everything guarded:
// if the AudioContext cannot start (headless, no gesture), sounds are skipped
// silently and the game never errors.

let actx = null;
let crowdGain = null;

export function ensureAudio() {
  try {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = new AC();
      // Looping crowd bed: filtered noise, quiet until a goal.
      const len = actx.sampleRate * 2;
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = actx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filt = actx.createBiquadFilter();
      filt.type = 'bandpass'; filt.frequency.value = 900; filt.Q.value = 0.6;
      crowdGain = actx.createGain();
      crowdGain.gain.value = 0.015;
      src.connect(filt); filt.connect(crowdGain); crowdGain.connect(actx.destination);
      src.start();
    }
    if (actx.state === 'suspended') actx.resume();
  } catch { /* audio is optional */ }
}

function tone(freq, dur, type, vol, when) {
  if (!actx) return;
  try {
    const t0 = actx.currentTime + (when || 0);
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch { /* ignore */ }
}

function noiseBurst(dur, vol, freq) {
  if (!actx) return;
  try {
    const len = Math.floor(actx.sampleRate * dur);
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = actx.createBufferSource();
    src.buffer = buf;
    const filt = actx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = freq || 800;
    const g = actx.createGain();
    g.gain.value = vol || 0.2;
    src.connect(filt); filt.connect(g); g.connect(actx.destination);
    src.start();
  } catch { /* ignore */ }
}

export function sfxKick(power) {
  noiseBurst(0.09, 0.16 + power * 0.12, 500);
  tone(90, 0.12, 'sine', 0.2);
}

// The referee blast that starts play: loud, trilled, unmistakable
// over the crowd bed even on a phone speaker. ensureAudio first so
// a context unlocked by the start tap is resumed, never silent.
export function sfxWhistle(long) {
  ensureAudio();
  const dur = long ? 0.7 : 0.45;
  tone(2350, dur, 'square', 0.16);
  tone(2520, dur, 'square', 0.12);
  tone(2350, dur * 0.6, 'square', 0.14, dur * 0.45);
  if (long) { tone(2350, 0.5, 'square', 0.16, 0.75); tone(2520, 0.5, 'square', 0.12, 0.75); }
}

// Half time: two short blasts, the referee's "that's the break".
export function sfxHalfWhistle() {
  ensureAudio();
  tone(2350, 0.22, 'square', 0.15);
  tone(2520, 0.22, 'square', 0.11);
  tone(2350, 0.36, 'square', 0.15, 0.3);
  tone(2520, 0.36, 'square', 0.11, 0.3);
}

export function sfxCheer() {
  if (!actx || !crowdGain) return;
  try {
    crowdGain.gain.cancelScheduledValues(actx.currentTime);
    crowdGain.gain.setValueAtTime(0.22, actx.currentTime);
    crowdGain.gain.exponentialRampToValueAtTime(0.015, actx.currentTime + 2.4);
  } catch { /* ignore */ }
  tone(523, 0.14, 'triangle', 0.1);
  tone(659, 0.14, 'triangle', 0.1, 0.12);
  tone(784, 0.22, 'triangle', 0.12, 0.24);
}

export function sfxSpecial() {
  tone(180, 0.5, 'sawtooth', 0.08);
  tone(360, 0.4, 'sawtooth', 0.06, 0.1);
  tone(720, 0.3, 'square', 0.05, 0.2);
  noiseBurst(0.35, 0.2, 2400);
}

// The denied buzz: PETIR pressed before the meter is full (or without
// the ball). Two falling square tones — clearly "not yet", never
// confused with the special's rising charge.
export function sfxDenied() {
  tone(196, 0.16, 'square', 0.06);
  tone(147, 0.24, 'square', 0.06, 0.14);
}
