// audio.js — tiny WebAudio synth: engine putt, drift squeal, item chime, spin wobble,
// countdown beeps, crowd cheer on the finish. No files, all oscillators and noise.
let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) { ctx.resume && ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; }
export function isMuted() { return muted; }

export function engineSound(speedRatio, drifting) {
  if (!ctx || muted || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165 + (drifting ? 22 : 0), t, 0.05);
  engineGain.gain.setTargetAtTime(0.028 + speedRatio * 0.03, t, 0.08);
}
export function engineOff() { if (engineGain) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); }

function blip(freq, dur, type = 'square', vol = 0.08, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

let crowdGain = null;
export function crowdSound(on) {
  if (!ctx || muted) return;
  if (on && !crowdGain) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { last = last * 0.92 + (Math.random() * 2 - 1) * 0.08; data[i] = last * 2.4; }
    const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 700; filter.Q.value = 0.4;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0;
    src.connect(filter).connect(crowdGain).connect(ctx.destination);
    src.start();
  }
  if (crowdGain) crowdGain.gain.setTargetAtTime(on ? 0.05 : 0, ctx.currentTime, 0.6);
}

export const sfx = {
  tick() { blip(1560, 0.05, 'square', 0.035); },
  pickup() { blip(880, 0.12, 'square', 0.07); blip(1320, 0.16, 'square', 0.07, null, 0.08); },
  useItem() { blip(520, 0.14, 'triangle', 0.09, 980); },
  boost() { blip(300, 0.42, 'sawtooth', 0.06, 1150); },
  drift() { blip(1400, 0.2, 'sine', 0.035, 900); },
  bump() { blip(120, 0.12, 'triangle', 0.12, 60); },
  spin() { blip(900, 0.55, 'sine', 0.09, 240); },
  shieldPop() { blip(1500, 0.18, 'sine', 0.09, 500); },
  countBeep(final) { blip(final ? 1046 : 587, final ? 0.5 : 0.22, 'square', 0.09); },
  lap() { blip(784, 0.14, 'square', 0.07); blip(1046, 0.2, 'square', 0.07, null, 0.12); },
  cheer() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 1.4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin(i / data.length * Math.PI);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1100; filter.Q.value = 0.6;
    const gain = ctx.createGain(); gain.gain.value = 0.16;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.34, 'triangle', 0.09, null, i * 0.13));
  },
};
