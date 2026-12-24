// Procedural arena sound, one world: mechanical locks, a reveal sweep,
// win/lose stingers and a soft filtered crowd bed. Starts only after a
// user gesture; mute is always one click away. No audio files.
let ctx = null;
let master = null;
let crowdGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startCrowdBed();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

function startCrowdBed() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.05;
  src.connect(filter).connect(crowdGain).connect(master);
  src.start();
}

export const sfx = {
  click() { tone(660, 0.06, "square", 0.06); },
  lock() { tone(190, 0.09, "square", 0.16, 120); noiseBurst(0.05, 0.12, 2400); },
  tick() { tone(980, 0.05, "sine", 0.1); },
  reveal() {
    tone(240, 0.42, "sawtooth", 0.1, 1180);
    noiseBurst(0.3, 0.16, 900);
    tone(82, 0.35, "sine", 0.34, 48, 0.05);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.18, null, i * 0.09));
    if (crowdGain && ctx) {
      crowdGain.gain.cancelScheduledValues(ctx.currentTime);
      crowdGain.gain.setValueAtTime(0.16, ctx.currentTime);
      crowdGain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 1.4);
    }
  },
  lose() { tone(330, 0.3, "triangle", 0.14, 196); tone(196, 0.42, "triangle", 0.12, 147, 0.16); },
  pass() { tone(440, 0.12, "sine", 0.07, 330); },
  fanfare() {
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, "triangle", 0.2, null, i * 0.13));
    noiseBurst(0.8, 0.1, 1600, 0.2);
  },
};
