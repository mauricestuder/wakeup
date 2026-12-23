// The settings: how loud things are, and how the picture looks. Used in the pause menu and on the title.
import { VOL, setVol, isMuted, toggleMute, sfx } from './audio.js';
import { look, STYLES } from './look.js';

const ROWS = [['all', 'Everything'], ['music', 'Music'], ['sfx', 'Sounds'], ['amb', 'Train and wind']];
export function settings(G, box, back) {
  const q = G.quality, draw = () => settings(G, box, back);
  box.innerHTML = `<h2>Settings</h2><div class="vol">${ROWS.map(([k, t]) => `<label><span>${t}</span><input type="range" min="0" max="100" step="5" value="${Math.round(VOL[k] * 100)}" data-v="${k}" aria-label="${t}"><b></b></label>`).join('')}</div>
    <div class="col duo"><button data-s="mute">Sound: ${isMuted() ? 'off' : 'on'}</button><button data-s="look">Pixels: ${{ clean: 'clean', big: 'big', dots: 'with dots' }[look.style]}</button><button data-s="q">Graphics: ${['low', 'medium', 'high'][q]}</button><button class="big" data-s="back" data-go>Back</button></div>`;
  let t = 0; const show = (e) => { const off = isMuted(); e.style.setProperty('--v', e.value + '%'); e.nextSibling.textContent = off ? 'off' : e.value; e.closest('label').classList.toggle('off', off || +e.value === 0); };
  const all = [...box.querySelectorAll('[data-v]')]; all.forEach((e) => { show(e); e.addEventListener('input', () => { setVol(e.dataset.v, e.value / 100); all.forEach(show); box.querySelector('[data-s=mute]').textContent = `Sound: ${isMuted() ? 'off' : 'on'}`; if (e.dataset.v !== 'music' && performance.now() - t > 160) { t = performance.now(); e.dataset.v === 'amb' ? sfx.wheel() : sfx.take(); } }); });
  const A = { mute: () => { toggleMute(); draw(); }, look: () => { G.setLook(STYLES[(STYLES.indexOf(look.style) + 1) % STYLES.length]); draw(); }, q: () => { G.setQuality((q + 1) % 3); draw(); }, back };
  box.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); sfx.ui(); A[b.dataset.s](); }));
}
