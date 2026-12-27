// Plays every sound and all music in a real browser, measures how loud they are and looks for errors.   node test/sound.cjs
// The sounds are shared out to three pages that play at the same time, the fourth one plays the music and the people.
const { chromium } = require('playwright'), { serve } = require('./shot.cjs');
(async () => {
  const [s, url] = await serve(), b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), PAGES = 3; let bad = 0;
  const page = async (part) => { const p = await b.newPage(); p.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); }); await p.goto(url + 'test/font.html'); return p.evaluate(async ([part, PAGES]) => {
    // everything that goes to the speakers also goes through a meter
    const C = window.AudioContext, A = AudioNode.prototype.connect; let an; window.AudioContext = class extends C { constructor() { super(); an = this.createAnalyser(); an.fftSize = 2048; } }; AudioNode.prototype.connect = function (to, ...a) { if (an && to === this.context.destination) A.call(this, an); return A.call(this, to, ...a); };
    const m = await import(new URL('../js/audio.js', location.href)), { sfx } = await import(new URL('../js/sounds.js', location.href)), { S } = await import(new URL('../js/state.js', location.href)), out = [], buf = new Float32Array(2048), wait = (t) => new Promise((q) => setTimeout(q, t)); m.initAudio(); await wait(300);
    const loud = async (t) => { let pk = 0, sum = 0, n = 0; const t0 = performance.now(); while (performance.now() - t0 < t) { an.getFloatTimeDomainData(buf); for (const v of buf) { pk = Math.max(pk, Math.abs(v)); sum += v * v; n++; } await wait(20); } return [pk, Math.sqrt(sum / n)]; };
    // every sound light and heavy, for the frog, the slime and the golem, fist and leg, ring and temple. Then wait until it is quiet again
    if (part < PAGES) { const all = Object.entries(sfx).flatMap(([k, f]) => (k === 'nail' ? [[0, false], [1, true], [2, true]] : f.length > 1 ? [[1, 0], [2, 1], [3, 0, true], [3, 1], [2, 2], [3, 2]] : f.length ? (['space', 'whistle', 'deflate'].includes(k) ? [[1], [2]] : [[0], [1], [2]]) : [[]]).map((a) => [k, a])).filter((_, i) => i % PAGES === part);
      for (const [k, a] of all) { try { sfx[k](...a); } catch (e) { out.push(['ERROR ' + k + ' ' + e.message, 9, 9]); continue; } out.push([k + (a.length ? ' ' + a : ''), ...await loud(420)]); for (let i = 0; i < 40 && (await loud(50))[0] > .002; i++); } return out; }
    S.opt.music = 0; m.mixer(); for (const pl of ['ring', 'temple']) { m.song(pl); await wait(1500); out.push(['people quiet, ' + pl, ...await loud(900)]); m.cheer(1); m.ooh(1); m.clap(1); out.push(['people loud, ' + pl, ...await loud(1100)]); await wait(1500); } S.opt.music = .5; S.opt.crowd = 0; m.mixer(); for (const n of ['menu', 'ring', 'temple']) { m.song(n); await wait(500); out.push(['music ' + n, ...await loud(3500)]); } m.song(null); await wait(1500); out.push(['silence', ...await loud(300)]); return out;
  }, [part, PAGES]); };
  const r = (await Promise.all([0, 1, 2, 3].map(page))).flat();
  for (const [n, pk, rms] of r) { let w = ''; if (n.startsWith('ERROR') || pk > .95) w = 'TOO LOUD OR ERROR'; if (n === 'silence' ? pk > .003 : pk < .0005 && !n.startsWith('people quiet')) w = n === 'silence' ? 'NOT SILENT' : 'NOT HEARD'; if (n.startsWith('people') && rms > .02) w = 'PEOPLE TOO LOUD'; if (w) bad++; console.log(n.padEnd(26), pk.toFixed(3), rms.toFixed(4), w); }
  await b.close(); s.close(); console.log(bad ? bad + ' problems' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
})();
