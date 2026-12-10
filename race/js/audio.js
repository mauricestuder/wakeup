// All sound is synthesised with Web Audio: engine, tyres, wind, hits, beeps.
let ctx = null, master = null;
let eng = null, bot = null, tyre = null, wind = null, rough = null;
let volume = 0.7;

function noiseBuffer(c) {
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function engineVoice(c, out) {
  const a = c.createOscillator(), b = c.createOscillator(), sub = c.createOscillator();
  a.type = 'sawtooth'; b.type = 'square'; sub.type = 'triangle';
  b.detune.value = 8;
  const shaper = c.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.2); }
  shaper.curve = curve;
  const mixA = c.createGain(), mixB = c.createGain(), mixS = c.createGain();
  mixA.gain.value = 0.5; mixB.gain.value = 0.22; mixS.gain.value = 0.5;
  const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.Q.value = 3;
  const g = c.createGain(); g.gain.value = 0;
  a.connect(mixA); b.connect(mixB); sub.connect(mixS);
  mixA.connect(shaper); mixB.connect(shaper); mixS.connect(shaper);
  shaper.connect(filt); filt.connect(g); g.connect(out);
  a.start(); b.start(); sub.start();
  return { a, b, sub, filt, g };
}

function noiseVoice(c, out, type, freq, q) {
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c); src.loop = true;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.value = 0;
  src.connect(f); f.connect(g); g.connect(out); src.start();
  return { f, g };
}

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
  eng = engineVoice(ctx, master);
  bot = engineVoice(ctx, master);
  tyre = noiseVoice(ctx, master, 'bandpass', 1100, 2.5);
  wind = noiseVoice(ctx, master, 'lowpass', 500, 0.5);
  rough = noiseVoice(ctx, master, 'lowpass', 140, 1);
}

export function setVolume(v) { volume = v; if (master) master.gain.value = v; }
export function suspend(on) { if (!ctx) return; if (on) ctx.suspend(); else ctx.resume(); }

const set = (p, v, t = 0.04) => p.setTargetAtTime(v, ctx.currentTime, t);

function drive(voice, rpm, load, level) {
  const f = rpm / 60 * 3; // V6 firing frequency: a high race-engine wail
  set(voice.a.frequency, f, 0.02); set(voice.b.frequency, f * 2, 0.02); set(voice.sub.frequency, f * 0.5, 0.02);
  set(voice.filt.frequency, 300 + rpm * 0.22 + load * 1600, 0.03);
  set(voice.g.gain, level * (0.1 + 0.2 * load + rpm / 12000 * 0.08), 0.03);
}

// Called every frame while racing.
export function updateAudio(player, nearestBot, botDist) {
  if (!ctx) return;
  drive(eng, player.rpm, player.input.throttle, 1);
  if (nearestBot) drive(bot, nearestBot.rpm, nearestBot.input.throttle, 0.6 * Math.max(0, 1 - botDist / 45));
  else set(bot.g.gain, 0);
  const sp = Math.abs(player.u);
  const slip = Math.max(0, Math.max(player.slipF, player.slipR) - 0.09) * 3 + player.lock * 0.6 + player.spin * 0.5;
  set(tyre.g.gain, player.offroad ? 0 : Math.min(0.35, slip * 0.5) * Math.min(1, sp / 6));
  set(tyre.f.frequency, 900 + Math.min(1, slip) * 600);
  set(wind.g.gain, Math.min(0.22, sp * sp / 9000));
  set(rough.g.gain, player.offroad ? Math.min(0.5, sp / 25) : 0);
}

export function quiet() {
  if (!ctx) return;
  for (const v of [eng, bot, tyre, wind, rough]) set(v.g.gain, 0, 0.1);
}

export function hit(strength) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + strength * 80;
  const g = ctx.createGain();
  g.gain.setValueAtTime(Math.min(0.9, 0.15 + strength * 0.06), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t); src.stop(t + 0.4);
}

export function beep(high) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = high ? 880 : 440;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + (high ? 0.6 : 0.25));
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.7);
}
