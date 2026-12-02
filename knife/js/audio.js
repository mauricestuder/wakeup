// Knife Edge – small synthesised sound effects (WebAudio, no files).
(function () {
  'use strict';
  let ac = null, master = null;
  const A = { on: true };
  const last = {};

  A.unlock = function () {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      master = ac.createGain(); master.gain.value = 0.35; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  };

  function ok(name, gap) {
    if (!A.on || !ac) return false;
    const now = ac.currentTime;
    if (last[name] && now - last[name] < gap) return false;
    last[name] = now;
    return true;
  }

  function tone(type, f0, f1, dur, vol, delay) {
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq, delay) {
    const t = ac.currentTime + (delay || 0);
    const n = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  }

  A.spawn = type => {
    if (!ok('spawn-' + type, 0.09)) return;
    if (type === 'laser') tone('sawtooth', 220, 440, 0.25, 0.05);
    else if (type === 'blade') noise(0.25, 0.25, 2500);
    else if (type === 'wall') tone('square', 90, 60, 0.2, 0.06);
    else if (type === 'ring') tone('sine', 300, 900, 0.3, 0.08);
    else if (type === 'homing') tone('triangle', 600, 300, 0.2, 0.08);
    else noise(0.08, 0.15, 4000);
  };
  A.fire = () => { if (ok('fire', 0.08)) noise(0.18, 0.35, 900); };
  A.death = () => { if (!ok('death', 0.1)) return; noise(0.45, 0.9, 500); tone('sawtooth', 300, 40, 0.4, 0.15); };
  A.clear = () => {
    if (!ok('clear', 0.5)) return;
    [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.25, 0.15, i * 0.09));
  };
  A.medal = () => {
    if (!ok('medal', 0.5)) return;
    [784, 988, 1175, 1568].forEach((f, i) => tone('sine', f, f * 1.01, 0.35, 0.14, 0.45 + i * 0.08));
  };
  A.click = () => { if (ok('click', 0.03)) tone('sine', 900, 700, 0.05, 0.08); };

  window.KA = A;
})();
