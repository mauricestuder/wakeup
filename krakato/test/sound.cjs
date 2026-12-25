// Plays every sound and all music in a real browser, measures how loud they are and looks for errors.   node test/sound.cjs
const { chromium } = require('playwright'), { serve } = require('./shot.cjs');
(async () => {
  const [s, url] = await serve(), b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(url + 'test/font.html');
  const r = await p.evaluate(async () => {
    // everything that goes to the speakers also goes through a meter
    const C = window.AudioContext, A = AudioNode.prototype.connect; let an; window.AudioContext = class extends C { constructor() { super(); an = this.createAnalyser(); an.fftSize = 2048; } }; AudioNode.prototype.connect = function (to, ...a) { if (an && to === this.context.destination) A.call(this, an); return A.call(this, to, ...a); };
    localStorage.clear(); const m = await import(new URL('../js/audio.js', location.href)), { S } = await import(new URL('../js/state.js', location.href)), out = [], buf = new Float32Array(2048), wait = (t) => new Promise((q) => setTimeout(q, t)); m.initAudio(); await wait(300);
    const loud = async (t) => { let pk = 0, sum = 0, n = 0; const t0 = performance.now(); while (performance.now() - t0 < t) { an.getFloatTimeDomainData(buf); for (const v of buf) { pk = Math.max(pk, Math.abs(v)); sum += v * v; n++; } await wait(20); } return [pk, Math.sqrt(sum / n)]; };
    for (const [k, f] of Object.entries(m.sfx)) for (const a of f.length ? [[1], [3, true]] : [[]]) { try { f.apply(m.sfx, a); } catch (e) { out.push(['ERROR ' + k + ' ' + e.message, 9, 9]); continue; } const v = await loud(380); out.push([k + (a.length ? ' ' + a : ''), ...v]); }
    await wait(2500); S.opt.music = 0; m.mixer(); for (const pl of ['ring', 'temple']) { m.song(pl); await wait(1500); out.push(['people quiet, ' + pl, ...await loud(900)]); m.cheer(1); out.push(['people loud, ' + pl, ...await loud(1100)]); await wait(1500); } S.opt.music = .5; S.opt.crowd = 0; m.mixer(); for (const n of ['menu', 'ring', 'temple']) { m.song(n); await wait(500); out.push(['music ' + n, ...await loud(3500)]); } m.song(null); await wait(1500); out.push(['silence', ...await loud(300)]); return out;
  });
  for (const [n, pk, rms] of r) { let w = ''; if (n.startsWith('ERROR') || pk > .95) w = 'TOO LOUD OR ERROR'; if (n === 'silence' ? pk > .003 : pk < .0005 && !n.startsWith('people quiet')) w = n === 'silence' ? 'NOT SILENT' : 'NOT HEARD'; if (n.startsWith('people') && rms > .02) w = 'PEOPLE TOO LOUD'; if (w) bad++; console.log(n.padEnd(26), pk.toFixed(3), rms.toFixed(4), w); }
  await b.close(); s.close(); console.log(bad ? bad + ' problems' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
})();
