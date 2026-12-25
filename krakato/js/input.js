// The keyboard. read() gives what sim.js wants for one step: { x, y, press }.
// A controller can be added here later: fill x, y and push the same names (lp mp hp lk mk hk th sp) into the queue. Nothing else needs to know.
const KEY = { KeyU: 'lp', KeyI: 'mp', KeyO: 'hp', KeyJ: 'lk', KeyK: 'mk', KeyL: 'hk', Space: 'sp' }, down = new Set(); let queue = [], last = 0;
export const letGo = () => { down.clear(); queue = []; };
export const is = (...c) => c.some((k) => down.has(k));
// key(code, event) is called for every press, for the menus. playing(): true while the keys belong to the fight
export function initInput(key, playing) {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.target.matches?.('input[type=range]') && ['ArrowLeft', 'ArrowRight'].includes(e.code)) return;
    const mine = KEY[e.code] || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code); if (playing() && mine) e.preventDefault(); else if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return; down.add(e.code); last = performance.now(); if (playing() && KEY[e.code]) queue.push(KEY[e.code]); key(e.code, e);
  });
  addEventListener('keyup', (e) => down.delete(e.code)); addEventListener('blur', letGo);
}
export function read() { const x = (is('KeyD', 'ArrowRight') ? 1 : 0) - (is('KeyA', 'ArrowLeft') ? 1 : 0), y = is('KeyS', 'ArrowDown') ? -1 : is('KeyW', 'ArrowUp') ? 1 : 0, press = queue; queue = []; return { x, y, press }; }
