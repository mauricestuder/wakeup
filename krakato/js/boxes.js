// Shows where a blow hits and where a body can be hit, with the same boxes that sim.js uses.
// Practice has "Show hitboxes" for everybody, and the key H switches it too. In real fights and in the main menu only for developers: put ?dev at the end of the address.
import { Vector3 } from 'three';
import { blowBox, bodyBox } from './sim.js';
import { S } from './state.js';
export const dev = new URLSearchParams(location.search).has('dev');
const LOOK = { body: ['#2fa8ff', 'Body'], low: ['#19d8c4', 'Only low kicks hit'], safe: ['#ffffff', 'Cannot be hit', 1], blow: ['#ff2d2d', 'Attack'], soon: ['#ff2d2d', 'Attack is coming', 1], grab: ['#c74bff', 'Throw'] };
const v = new Vector3();
export class Boxes {
  constructor(game) {
    this.o = document.createElement('div'); this.o.id = 'boxes'; this.o.hidden = true; this.o.setAttribute('aria-hidden', 'true');
    this.o.innerHTML = `<canvas></canvas><ul>${Object.values(LOOK).map(([c, t, dash]) => `<li><i class="${dash ? 'dash' : ''}" style="--c:${c}"></i>${t}</li>`).join('')}<li class="off"><kbd>H</kbd>Hide</li></ul>`; game.after(this.o); this.c = this.o.firstChild; this.x = this.c.getContext('2d');
  }
  draw(G, view) {
    const f = G.f, show = S.boxes && !!f && (dev || !!f.opt.train) && G.state === 'fight' && !(f.phase === 'over' && f.pt > 20); this.o.hidden = !show; if (!show) return;
    const k = Math.min(2, devicePixelRatio || 1), w = Math.round(view.w * k), h = Math.round(view.vh * k); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } this.x.clearRect(0, 0, w, h);
    // the picture shows a moment between two steps, the boxes move with it
    const at = f.p.map((p, i) => [G.F[i].x - G.F[i].x1, G.F[i].y - G.F[i].y1]);
    f.p.forEach((p, i) => { const b = bodyBox(p); this.box(b, b.safe ? 'safe' : b.flat ? 'low' : 'body', at[i], view, k); });
    if (f.phase === 'fight' || f.phase === 'over') f.p.forEach((p, i) => { const b = blowBox(p, f.p[1 - i]); if (b && (b.soon || b.on)) this.box(b, b.grab ? 'grab' : b.on ? 'blow' : 'soon', at[i], view, k, b.soon); });
  }
  box(b, look, [dx, dy], view, k, soon) {
    const X = this.x, [c, , dash] = LOOK[look], P = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map(([x, y]) => { v.set(x + dx, y + dy, 0).project(view.cam); return [(v.x + 1) / 2 * this.c.width, (1 - v.y) / 2 * this.c.height]; });
    X.beginPath(); P.forEach(([x, y], i) => (i ? X.lineTo(x, y) : X.moveTo(x, y))); X.closePath(); const d = dash || soon; if (!d) { X.globalAlpha = look === 'blow' || look === 'grab' ? .45 : .28; X.fillStyle = c; X.fill(); X.globalAlpha = 1; }
    X.lineJoin = 'round'; X.setLineDash([]); X.lineWidth = 5 * k; X.strokeStyle = '#1a1613'; X.globalAlpha = d ? .75 : 1; X.stroke(); X.globalAlpha = 1; if (d) X.setLineDash([9 * k, 6 * k]); X.lineWidth = 2.5 * k; X.strokeStyle = c; X.stroke(); X.setLineDash([]);
  }
}
