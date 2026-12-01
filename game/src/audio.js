// Synthesised sound, no audio files: WebAudio oscillators and filtered
// noise, so the game stays a handful of static files with no network.
let ctx = null;
let master = null;

function ensureAudio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensureAudio();
  if (c && c.state === 'suspended') c.resume();
}

function tone(freq, dur, type, vol, slideTo) {
  const c = ensureAudio();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, lowpass) {
  const c = ensureAudio();
  if (!c) return;
  const t = c.currentTime;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = lowpass;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t);
}

export function playGather() { tone(880, 0.12, 'sine', 0.5, 1320); }
export function playHit() { noiseBurst(0.09, 0.5, 2400); tone(220, 0.1, 'square', 0.25, 140); }
export function playHurt() { tone(180, 0.25, 'sawtooth', 0.4, 70); }
export function playCraft() { tone(523, 0.1, 'triangle', 0.4); setTimeout(() => tone(784, 0.14, 'triangle', 0.4), 90); }
export function playEat() { tone(660, 0.09, 'sine', 0.35, 990); }
export function playNight() { tone(110, 1.4, 'sine', 0.22, 82); tone(165, 1.2, 'sine', 0.12, 123); }
export function playKill() { tone(392, 0.12, 'triangle', 0.4, 196); noiseBurst(0.16, 0.3, 1200); }
export function playDash() { noiseBurst(0.14, 0.25, 3200); }
