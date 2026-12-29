// Synthesized rink sounds — no audio files, everything is WebAudio.
// Granite rumble while sliding, a clack on contact, brush swishes while
// sweeping, and a little arena chime when points go on the board.
let ctx = null, master = null, rumble = null, rumbleGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Looping filtered noise = stone on pebbled ice.
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3.2; }
    rumble = ctx.createBufferSource(); rumble.buffer = buf; rumble.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
    rumble.connect(filt).connect(rumbleGain).connect(master);
    rumble.start();
  } catch { ctx = null; }
}

export function setRumble(speed, sweeping) {
  if (!ctx || !rumbleGain) return;
  const target = muted ? 0 : Math.min(0.5, speed / 700) * (sweeping ? 1.25 : 1);
  rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + dur);
}

export function clack(power) {
  // Granite knock: short bright ping over a woody thock.
  tone(1900 + Math.random() * 500, 0.09, 'triangle', Math.min(0.5, power / 420));
  tone(240, 0.12, 'sine', Math.min(0.4, power / 520), 120);
}
export function sweepSwish() {
  if (!ctx || muted) return;
  const len = ctx.sampleRate * 0.16, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = 0.16;
  src.connect(f).connect(g).connect(master); src.start();
}
export const releaseWhoosh = () => tone(320, 0.35, 'sine', 0.1, 90);
export const hogBuzz = () => tone(150, 0.4, 'square', 0.12, 110);
export function scoreChime(points) {
  [523, 659, 784, 1047].slice(0, 2 + points).forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.22), i * 130));
}
export const toggleMute = () => { muted = !muted; if (muted) setRumble(0, false); return muted; };
export const isMuted = () => muted;
