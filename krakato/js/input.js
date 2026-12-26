// The keyboard. read() gives what sim.js wants for one step: { x, y, press }.
// A controller can be added here later: fill x, y and push the same names (lp mp hp lk mk hk th sp su) into the queue. Nothing else needs to know.
const KEY = { KeyU: 'lp', KeyI: 'mp', KeyO: 'hp', KeyJ: 'lk', KeyK: 'mk', KeyL: 'hk', Space: 'sp', KeyE: 'su' }, down = new Set();
// every press and release waits here in its order until the fight has seen it, so that even the quickest tap on a slow computer counts
let queue = [];
const turn = ([c, on]) => { if (on) down.add(c); else down.delete(c); }, flush = () => { queue.forEach(turn); queue = []; };
export const letGo = () => { down.clear(); queue = []; };
export const is = (...c) => c.some((k) => down.has(k));
// key(code, event) is called for every press, for the menus. playing(): true while the keys belong to the fight
export function initInput(key, playing) {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.target.matches?.('input[type=range]') && ['ArrowLeft', 'ArrowRight'].includes(e.code)) return;
    const mine = KEY[e.code] || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code); if (playing() && mine) e.preventDefault(); else if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return; queue.push([e.code, true]); if (!playing()) flush(); key(e.code, e);
  });
  addEventListener('keyup', (e) => { queue.push([e.code, false]); if (!playing()) flush(); }); addEventListener('blur', letGo);
}
export function read() {
  const press = [], seen = new Set();
  // one step sees every key change only once: pressed now, let go in the next step
  while (queue.length && !seen.has(queue[0][0])) { const q = queue.shift(); seen.add(q[0]); turn(q); if (q[1] && KEY[q[0]]) press.push(KEY[q[0]]); }
  return { x: (is('KeyD', 'ArrowRight') ? 1 : 0) - (is('KeyA', 'ArrowLeft') ? 1 : 0), y: is('KeyS', 'ArrowDown') ? -1 : is('KeyW', 'ArrowUp') ? 1 : 0, press };
}
