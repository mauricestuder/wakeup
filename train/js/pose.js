// Moves the limbs of people and horses. Figures look towards +x, turning a joint around z swings it forwards.
import { damp, clamp } from './noise.js';
const J = ['body', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'];
// 24 pictures a second, like drawn figures. What is left over counts for the next picture, so it is 24 on every screen
export const FPS = 24;
export const beat = (r, dt) => { r.wait = (r.wait ?? 1) + dt; const n = Math.floor(r.wait * FPS + .01); r.wait -= n / FPS; return Math.min(n / FPS, .15); };
const to = (a, b, k, dt) => (Math.abs(a - b) < .012 ? b : damp(a, b, k, dt));      // arrives, and then stands still
export function pose(r, how, dt, o = {}) {
  if (!(dt = beat(r, dt))) return;
  const b = r.b, s = o.speed || 0; r.t = (r.t || 0) + dt; let k = 14; const T = {}; for (const j of J) T[j] = 0; let y = 0, tilt = 0;
  const t = r.t;
  if (how === 'run') { r.ph += dt * (3.2 + s * 1.55); const p = r.ph, A = clamp(s / 5, .35, 1), a = Math.sin(p); T.legL = a * .85 * A; T.legR = -a * .85 * A; T.shinL = -Math.max(0, Math.cos(p)) * 1.25 * A - .12; T.shinR = -Math.max(0, -Math.cos(p)) * 1.25 * A - .12; T.armL = -a * .75 * A; T.armR = a * .75 * A; T.foreL = T.foreR = .5 + .7 * A; T.body = -.16 * A; T.head = .1 * A; y = Math.abs(Math.cos(p)) * .06 * A; }
  else if (how === 'air') { T.legL = .7; T.legR = -.2; T.shinL = -1.0; T.shinR = -.7; T.armL = 1.6; T.armR = -.5; T.foreL = .5; T.foreR = .6; }
  else if (how === 'climb') { const a = Math.sin((o.y || 0) * 5.2); T.armL = 2.5 + a * .4; T.armR = 2.5 - a * .4; T.foreL = .3 - a * .2; T.foreR = .3 + a * .2; T.legL = .7 - a * .5; T.legR = .7 + a * .5; T.shinL = -1.1 + a * .4; T.shinR = -1.1 - a * .4; k = 22; }
  else if (how === 'shovel') { const p = (o.p || 0) * 6.283, a = Math.sin(p); T.body = -.45 - a * .35; T.head = .3; T.armL = 1.1 + a * .7; T.armR = .9 + a * .7; T.foreL = .5; T.foreR = .5 - a * .4; T.legL = .35; T.legR = -.35; T.shinL = -.3; T.shinR = -.1; k = 20; }
  else if (how === 'work') { const a = Math.sin(t * 12); T.body = -.3; T.head = .1; T.armR = 1.3 + a * .55; T.armL = .9; T.foreR = .7 - a * .3; T.foreL = .7; T.legL = .25; T.legR = -.25; T.shinL = -.3; k = 22; }
  else if (how === 'pump') { const a = Math.sin(o.p || 0); T.body = -.25 - a * .3; T.armL = T.armR = 1.2 + a * .4; T.foreL = T.foreR = .25; T.legL = .2; T.legR = -.2; k = 25; }
  else if (how === 'ride') { T.legL = T.legR = 1.0; T.shinL = T.shinR = -1.2; T.armL = T.armR = .8; T.foreL = T.foreR = .6; T.body = -.25; y = Math.sin(o.p || 0) * .08; }
  else if (how === 'down') { T.body = 0; T.legL = .3; T.legR = -.1; T.shinL = -.5; T.armL = 2.2; T.armR = 1.4; tilt = 1.5; k = 9; }
  else if (how === 'wave') { const a = Math.sin(t * 7); T.armL = 2.9 + a * .25; T.foreL = .2 + a * .5; T.armR = 2.9 - a * .25; T.foreR = .2 - a * .5; T.body = .03; T.head = .08; y = Math.max(0, Math.sin(t * 7)) * .05; }
  else if (how === 'hang') { T.armL = T.armR = 2.9; T.legL = .2; T.legR = -.2; }
  else { const a = Math.sin(t * 1.9 + r.ph) > 0 ? 1 : -1; T.armL = .06 + a * .04; T.armR = .1 - a * .04;       // only the arms: a head that moves less than a pixel gets another face every time
    T.foreL = .15; T.foreR = .3; T.legL = .06; T.legR = -.06; k = 14; if (o.sit) { T.legL = T.legR = 1.5; T.shinL = T.shinR = -1.5; } }
  if (o.dead && how !== 'down' && how !== 'air') { const p = r.ph, a = Math.sin(how === 'run' ? p : t * 1.4); T.armL = 1.35 + a * .16; T.armR = 1.15 - a * .2; T.foreL = .1; T.foreR = .35; T.body = -.2 + a * .07; T.head = .25 - a * .12; if (how === 'run') { T.legR *= .45; T.shinR = -.1; y = Math.max(0, a) * .07; } }      // stiff arms, and one leg drags
  if (r.swing > 0) { r.swing = Math.max(0, r.swing - dt / .3); const q = 1 - r.swing; T.armR = q < .35 ? 2.7 : 2.7 - (q - .35) * 3.6; T.foreR = q < .35 ? 1.0 : .15; T.body -= .25 * Math.sin(q * 3.1); k = 40; }
  if (o.aim) { T.armR = 1.45; T.armL = 1.35; T.foreR = .1; T.foreL = .2; k = 45; }
  if (b.xbow) { const q = o.aim || !b.tool; b.xbow.scale.setScalar(q ? 1 : .001); b.tool?.scale.setScalar(q ? .001 : 1); }      // the crossbow comes out instead of the wrench
  for (const j of J) if (b[j]) b[j].rotation.z = to(b[j].rotation.z, T[j], k, dt);
  r.up = to(r.up || 0, y, 20, dt); r.tl = to(r.tl || 0, tilt, 8, dt); b.body.position.y = r.rest[0].y + r.up;
  // facing, turned a little towards the camera
  const f = o.face || 1, yaw = how === 'climb' ? Math.PI / 2 : f > 0 ? -.38 : Math.PI + .38; r.o.rotation.order = 'YXZ'; r.o.rotation.y = to(r.o.rotation.y, yaw, 16, dt); r.o.rotation.z = r.tl;
  if (r.m.emissive) { r.flash = Math.max(0, (r.flash || 0) - dt * 5); r.m.emissive.setRGB(r.flash * .9, r.flash * .25, r.flash * .15); }
}
// wolves
export function beast(r, how, dt, o = {}) {
  if (!(dt = beat(r, dt))) return;
  const b = r.b, f = o.face || 1; r.t = (r.t || 0) + dt; r.swing = Math.max(0, (r.swing || 0) - dt / .3); if (how === 'run') legs(r, dt, (o.speed || 5) * 1.7);
  else { const a = how === 'air' ? .9 : how === 'down' ? .4 : 0, k = how === 'air' ? 18 : 10; for (const q of ['FL', 'FR', 'BL', 'BR']) { b['leg' + q].rotation.z = damp(b['leg' + q].rotation.z, q[0] === 'F' ? a : -a, k, dt); b['shin' + q].rotation.z = damp(b['shin' + q].rotation.z, o.low ? -.3 : 0, k, dt); } b.body.rotation.z = damp(b.body.rotation.z, o.low ? -.12 : 0, k, dt); b.body.position.y = damp(b.body.position.y, r.rest[0].y - (o.low ? .12 : 0), k, dt); b.head.rotation.z = damp(b.head.rotation.z, o.low ? -.25 : (Math.sin(r.t * 2 + r.ph) > 0 ? .07 : -.05), k, dt); b.tail.rotation.z = Math.sin(r.t * 5 + r.ph) * .12; }
  if (r.swing > 0) { b.head.rotation.z = Math.sin(r.swing * 3.1) * .7; b.body.rotation.z = Math.sin(r.swing * 3.1) * .3; }
  r.o.rotation.order = 'YXZ'; r.o.rotation.y = damp(r.o.rotation.y, f > 0 ? -.25 : Math.PI + .25, 16, dt); r.o.rotation.x = damp(r.o.rotation.x, how === 'down' ? 1.5 : 0, 9, dt);
  if (r.m.emissive) { r.flash = Math.max(0, (r.flash || 0) - dt * 5); r.m.emissive.setRGB(r.flash * .9, r.flash * .25, r.flash * .15); }
}
export function gallop(r, dt, v = 14) { if ((dt = beat(r, dt))) legs(r, dt, v); }
function legs(r, dt, v) {
  r.ph += dt * (6 + v * .42); const p = r.ph, b = r.b;
  for (const [n, o] of [['FL', 0], ['FR', .6], ['BL', 2.7], ['BR', 3.3]]) { b['leg' + n].rotation.z = Math.sin(p + o) * .85; b['shin' + n].rotation.z = -Math.max(0, Math.cos(p + o)) * 1.4; }
  b.body.position.y = r.rest[0].y + Math.sin(p * 1 + .6) * .1; b.body.rotation.z = Math.sin(p) * .07; b.head.rotation.z = -Math.sin(p) * .13; b.tail.rotation.z = -.6 + Math.sin(p * .9) * .2;
}
