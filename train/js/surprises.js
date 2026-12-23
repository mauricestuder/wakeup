// Surprises on the way. You never know which one comes. Every one is a small game of its own and ends by itself.
import * as THREE from 'three';
import { pixel } from './look.js';
import { mat } from './mats.js';
import { made, model, merge, rig, dropRig } from './assets.js';
import { pose } from './pose.js';
import { S, give, stat, lvl, save } from './state.js';
import { UNITS, LANES } from './data.js';
import { FLOOR, centre, colX, lift, gapX } from './train.js';
import { flock } from './flyers.js';
import { clamp, damp, lerp } from './noise.js';
import { sfx } from './audio.js';

const R = (a, b) => a + Math.random() * (b - a), any = (a) => a[(Math.random() * a.length) | 0];
const take = (k, n) => { n = Math.min(n, S.mats[k] || 0); S.mats[k] -= n; S.fresh[k] = Math.min(S.fresh[k] || 0, S.mats[k]); return n; };
// the ghost train is drawn with every second pixel, in one cold colour
const ghosts = new Map();
const ghost = (m) => { if (!ghosts.has(m.name)) { const q = new THREE.MeshLambertMaterial({ vertexColors: true }); q.name = 'ghost'; q.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 c = floor(gl_FragCoord.xy * .5); if (mod(c.x + c.y, 2.) < .5) discard; float l = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(vec3(.02, .28, .34), vec3(.55, 1.2, 1.1), smoothstep(.0, .35, l)); }'); }; pixel(q, 'ghost', 'train'); ghosts.set(m.name, q); } return ghosts.get(m.name); };

export class Odds {
  constructor(G) { this.G = G; this.L = []; this.dark = 0; }
  clear() { for (const q of this.L) q.free?.(); this.L = []; this.want = 0; }
  // something is going on that needs you
  get busy() { return this.L.length > 0; }
  start(k) { const q = this[k](); q.k = k; q.t = 0; this.L.push(q); return q; }
  step(dt) { this.want = 0; for (const q of this.L) { q.t += dt; q.step(dt); if (q.gone) q.free?.(); } if (this.L.some((q) => q.gone)) this.L = this.L.filter((q) => !q.gone); }
  look(dt) { this.dark = damp(this.dark, this.G.state === 'title' ? 0 : this.want || 0, 1.6, dt); }
  near() { for (const q of this.L) { const n = q.near?.(); if (n) return n; } return null; }
  // ---- something that drives on the second track beside the train. Comes to the platform that is nearest to you
  ride(name, people, stay) {
    const G = this.G, T = G.train, o = made(name), g = T.gate(G.player.x), q = { o, x: T.tail - 32, to: clamp(g.x, gapX(T.m - 1), -6) + 2.6, r: people.map(([n, x, y, z]) => { const r = rig(n); r.o.position.set(x, y, z); o.add(r.o); return { r, x }; }), stay }; G.scene.add(o);
    q.roll = (dt, wave) => { if (G.crawl || G.halt) q.leave = q.leave || q.t; if (q.leave) q.x -= dt * (4 + (q.t - q.leave) * 3); else q.x += clamp((q.to - q.x) * 1.2, -7, 9) * dt; q.there = !q.leave && Math.abs(q.to - q.x) < 1.5; if (q.there && !q.at) q.at = q.t; if (q.at && !q.leave && q.t - q.at > q.stay) { q.leave = q.t; q.late?.(); } o.position.set(q.x, .02 + (Math.sin(q.t * 9) > .8 ? .03 : 0), 4.6); for (const p of q.r) pose(p.r, wave ? 'wave' : 'idle', dt, { face: G.player.x < q.x + p.x ? -1 : 1 }); if (q.x < T.tail - 45 && q.leave) q.gone = true; if (Math.random() < dt * 4) G.fx.sparks(q.x - 1.4, .3, 5.3, 2); };
    q.free = () => { o.removeFromParent(); for (const p of q.r) dropRig(p.r); }; q.by = () => { const P = G.player; return q.there && P.on === 'train' && P.y < 3 && Math.abs(P.x - q.x) < 4.4 && T.gate(P.x).d < 1.6; }; return q;
  }
  // a trader: three offers, each once
  trader() {
    const G = this.G, q = this.ride('tradecar', [['trader', -.6, .77, 0]], 34), all = [[{ iron: 6 }, { coal: 12 }], [{ wood: 8 }, { gears: 4 }], [{ gears: 5 }, { gold: 2 }], [{ wood: 6 }, { iron: 9 }], [{ iron: 8 }, { gears: 4 }], [{ gold: 1 }, { coal: 20 }], [{ gears: 3 }, { wood: 12 }]]; q.deals = []; while (q.deals.length < 3) q.deals.push(all.splice((Math.random() * all.length) | 0, 1)[0]);
    G.say('A trader! Go to a platform between two wagons.', 5); sfx.bell(); q.step = (dt) => { q.roll(dt, q.t < 9); if (q.leave && !q.bye) { q.bye = 1; G.say('The trader waves and falls back.', 3); } };
    q.near = () => (q.by() && q.deals.length ? { label: 'Trade', word: 'Trade', tap: () => { G.state = 'menu'; G.hud.trade(q.deals, () => { if (!q.deals.length) q.leave = q.leave || q.t; }); } } : null); return q;
  }
  // people whose fire has gone out
  family() {
    const G = this.G, q = this.ride('steamcar', [['woman', -.2, .77, .1], ['keeper', -1, .77, 0]], 30); G.say('Their fire is out! They need 5 coal, or the Dusk gets them.', 6); sfx.warn();
    q.late = () => { if (!q.ok) G.say('They fall back into the dark...', 4); };
    q.step = (dt) => { q.roll(dt, !q.ok || q.t - q.ok < 3); if (q.ok && Math.random() < dt * 16) G.fx.smoke(q.x + 1.2, 1.95, 4.6, .3, { s: .35, l: 1 }); if (q.ok && q.t - q.ok > 3 && !q.leave) { q.x += dt * (q.t - q.ok) * 4; q.to = q.x; if (q.x > 40) q.gone = true; } };
    q.near = () => (q.by() && !q.ok ? S.coal >= 5 ? { label: 'Throw them 5 coal', word: 'Give', hold: .7, act: 'work', done: () => { S.coal -= 5; q.ok = q.t; q.stay = 99; sfx.coal(); sfx.chest(); G.got(give({ gold: 2 + S.world, gears: 4 }), q.x, 3); G.say('“You saved us! Take this, we have to go on.”', 5); } } : { label: 'You need 5 coal', word: 'No coal', tap: () => sfx.no() } : null); return q;
  }
  // a wagon that rolls alone. You are a little faster: the slower you drive, the longer you are beside it
  runaway() {
    const G = this.G, T = G.train, o = made('flatcar'), L = [{ iron: 6 }, { wood: 8 }, { gears: 3 }, { gold: 1 + S.world, gears: 1 }], box = L.map((w, i) => { const b = made('load'); b.position.set(-2.25 + i * 1.5, .77, -.1 + (i % 2) * .25); b.scale.setScalar(.94); o.add(b); return b; }), q = { o, x: 34, v: Math.max(6, Math.min(G.v - 1.6, 11)), free: () => o.removeFromParent() }; G.scene.add(o); G.say('A runaway wagon full of cargo! Slow down a little and grab it from a platform.', 6); sfx.bell();
    q.step = (dt) => { q.v = Math.max(3.4, q.v - dt * .035); q.x = Math.min(38, q.x + (q.v - G.v) * dt); if (G.crawl) q.x -= dt * 9; o.position.set(q.x, .02 + (Math.sin(q.t * 11) > .75 ? .03 : 0), 4.6); if (Math.random() < dt * 5) G.fx.sparks(q.x - 2, .3, 5.3, 2); if (q.x < T.tail - 24 || (!L.length && q.x < -40) || q.t > 80) { q.gone = true; } if (!L.length && q.t < 78) q.t = 78; };
    q.near = () => { const P = G.player; return L.length && P.on === 'train' && P.y < 3 && T.gate(P.x).d < 1.6 && Math.abs(q.x - P.x) < 4.2 ? { label: `Grab the cargo (${L.length})`, word: 'Grab', hold: .55, act: 'work', done: () => { box.pop().removeFromParent(); G.got(give(L.pop()), P.x, P.y + 2); sfx.crate(); } } : null; }; return q;
  }
  // somebody at the track. Good or bad? You only find out later
  stranger() {
    const G = this.G, T = G.train, r = rig('stranger'), q = { r, s: S.D + 210, st: 'wait', good: Math.random() < .55, i: 1, free: () => dropRig(r) }; G.world.g.add(r.o); r.o.position.set(q.s, -.28, 3.3); G.say('Somebody waves! Slow down below 7 if you want to take them along.', 6);
    q.step = (dt) => {
      if (q.st === 'wait') { const x = q.s - S.D; pose(r, 'wave', dt, { face: 1 }); if (x < 2 && x > T.tail && G.v < 7) { q.st = 'jump'; q.t = 0; q.from = [x, -.28, 3.3]; q.i = T.gate(x + 1).i; q.to = gapX(q.i); G.scene.add(r.o); sfx.jump(); } else if (x < T.tail - 25) { q.gone = true; } else if (x < T.tail - 2 && !q.sad) { q.sad = 1; G.say('You leave them behind.', 3); } return; }
      if (q.st === 'jump') { const k = clamp(q.t / .8); q.x = lerp(q.from[0], q.to, k); pose(r, 'air', dt, { face: 1 }); r.o.position.set(q.x, lerp(-.28, FLOOR, k) + Math.sin(k * 3.1416) * 1.5, lerp(3.3, LANES.crew - .17, k)); if (k >= 1) { q.st = 'sit'; q.t = 0; sfx.land(); G.say('“Thank you! I will pay you at the next station.”', 5); } return; }
      q.i = Math.min(q.i, T.m - 1); const at = q.st === 'sit' ? gapX(q.i) - 1.6 : q.x; const d = at - q.x; q.x += clamp(d * 3, -3, 3) * dt; pose(r, Math.abs(d) > .2 ? 'run' : 'idle', dt, { face: Math.abs(d) > .2 ? Math.sign(d) : G.player.x < q.x ? -1 : 1, speed: 3 }); r.o.position.set(q.x, FLOOR, LANES.crew - .17);
      if (!q.good && q.t > 8 && !G.crawl) { const f = G.life.foe(G.leg.lvl > 7 ? 'bruiser' : 'raider', q.x, FLOOR, .3); f.st = 'walk'; G.life.target(f); f.loot = {}; for (const k of Object.keys(S.mats)) { const n = take(k, Math.ceil(S.mats[k] * .3)); if (n) f.loot[k] = n; } f.loot.gears = (f.loot.gears || 0) + 3; for (let i = 0; i < 8; i++) G.fx.smoke(q.x, 2, .3, .7, { s: .5, l: .7 }); G.say('A raider in disguise! He took a part of your cargo. Get it back!', 6); sfx.warn(); this.L.push(this.thief(f)); q.gone = true; }
      if (q.good && G.crawl) { G.got(give({ gears: 4, gold: 1 + S.world }), q.x, 3); G.say('“Here is my stop. This is for you!”', 4); sfx.chest(); q.gone = true; for (let i = 0; i < 6; i++) G.fx.dust(q.x, 1.3, .5); }
    }; return q;
  }
  thief(f) { const G = this.G, q = { k: 'thief', t: 0, step: () => { if (f.st === 'dead' || f.gone) q.gone = true; else if (q.t > 45 && f.st === 'walk') { f.loot = null; f.gone = true; q.gone = true; for (let i = 0; i < 8; i++) G.fx.smoke(f.x, f.y + 1, .3, .7, { s: .5, l: .7 }); G.say('The thief jumps off with your things.', 4); } } }; return q; }
  // a train on your own track, straight at you. It drives through you, and leaves lights behind
  ghost() {
    const G = this.G, o = new THREE.Group(), T = G.train, q = { o, x: 150, w: [], free: () => { o.traverse((m) => m.isMesh && m.geometry.dispose()); o.removeFromParent(); for (const w of q.w) w.o.removeFromParent(); } };
    ['engine', 'sleeper', 'lookout', 'sleeper'].forEach((k, i) => { const g = new THREE.Group(); g.add(model(k), model(k + '_front')); const m = merge(g); m.position.x = colX(i); o.add(m); }); o.traverse((m) => { if (m.isMesh) { m.material = ghost(m.material); m.castShadow = m.receiveShadow = false; } }); o.rotation.y = Math.PI; G.scene.add(o); G.say('A light ahead. On YOUR track!', 4); sfx.ghost();
    q.step = (dt) => {
      if (q.x > -95) { this.want = .95; q.x -= (G.v + 13) * dt; o.position.set(q.x, 0, 1.9); if (!q.hit && q.x < 6) { q.hit = 1; sfx.ghost(); S.fire *= .65; G.say('It drives right through you! It is so cold that your fire shrinks.', 4); } } else { o.visible = false; if (!q.said) { q.said = 1; G.say('It left lights over the roofs. Jump and catch them!', 5); } }
      if (q.hit && q.w.length < 6 && q.x < -12 - q.w.length * 6) { const c = centre(1 + (q.w.length % Math.max(1, T.n - 1))) + R(-3, 3), x = T.roof(c) === null ? centre(Math.min(2, T.n - 1)) + R(-3, 3) : c, w = made('wisp'); G.scene.add(w); q.w.push({ o: w, x, t: R(0, 6), n: q.w.length }); }
      const P = G.player; for (const w of q.w) if (!w.got) { w.t += dt; const y = T.sky(w.x) + 2.23 + Math.round(Math.sin(w.t * 2) * 3) * .07; w.o.position.set(w.x, y, LANES.hang); if (P.on !== 'ground' && Math.abs(P.x - w.x) < 1 && P.y + 1.6 > y - .3 && P.y < y) { w.got = 1; w.o.removeFromParent(); G.got(give(w.n % 2 ? { gold: 1 } : { gears: 2 }), w.x, 6.5); sfx.wisp(); } }
      if (q.x <= -95 && (q.t > 34 || G.crawl || (q.w.length > 5 && q.w.every((w) => w.got)))) q.gone = true;
    }; return q;
  }
  // stars fall on the roofs. Do not stand in a ring; what has landed is hot, but worth something
  // rain of embers on the Ash Coast: no treasure, but they burn. Run over them in time and you even get a bit of coal
  embers() { return this.stars(true); }
  stars(hot) {
    const G = this.G, T = G.train, q = { n: 0, L: [], next: 2, free: () => { for (const s of q.L) { s.o.removeFromParent(); s.ring.removeFromParent(); s.ring.material.dispose(); } } }; G.say(hot ? 'Embers rain down! Stay out of the rings, then kick them off the roofs before they burn!' : 'Falling stars! Stay out of the rings, then grab the pieces before they burn your roof.', 7); hot ? sfx.warn() : sfx.wisp();
    q.step = (dt) => {
      const N = hot ? 11 : 9; if (q.n < N && !hot) this.want = .5; if ((q.next -= dt) < 0 && q.n < N && !G.crawl) { q.next = hot ? 1.2 : 1.5; q.n++; const P = G.player; let x = Math.random() < .45 && P.y > 3 && !P.inside ? P.x + R(-2.5, 2.5) : R(T.tail + 2, -7); for (let i = 0; i < 9 && (T.roof(x) === null || x > -4); i++) x = R(T.tail + 2, -7); const y = T.sky(x) ?? FLOOR, o = made(hot ? 'ash_ember' : 'star'), ring = new THREE.Mesh(G.life.ringG, pixel(new THREE.MeshBasicMaterial({ color: '#fee761', transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }), 'ring')); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .08, .1); G.scene.add(o, ring); q.L.push({ o, ring, x, y, t: 0 }); sfx.fall(); }
      const P = G.player; for (const s of q.L) { s.t += dt; const k = clamp(s.t / 1.5), on = P.on !== 'ground' && Math.abs(P.y - s.y) < 1.7; s.o.position.set(s.x + (1 - k) * 9, s.y + .25 + (1 - k) * 17, LANES.front); if (k < 1) { s.o.rotation.z = s.t * 9; if (Math.random() < dt * 60) G.fx.fire(s.o.position.x, s.o.position.y, LANES.front, { s: .5, l: .4 }); continue; }
        if (!s.hit) { s.hit = 1; s.ring.visible = false; s.o.rotation.z = 0; G.fx.sparks(s.x, s.y + .3, .3, 16); sfx.clang(); G.shake = Math.max(G.shake, .3); if (on && Math.abs(P.x - s.x) < 1.9) P.hurt(16, Math.sign(P.x - s.x) || 1); }
        else if (on && Math.abs(P.x - s.x) < .95) { s.gone = 1; G.got(give(hot ? { coal: 1 } : any([{ iron: 4 }, { iron: 4 }, { gears: 2 }, { gold: 1 }])), s.x, s.y + 2); sfx.take(); } if (Math.random() < dt * 7) G.fx.fire(s.x, s.y + .4, .2, { s: .3, l: .4 });
        if (s.t > (hot ? 8 : 11) && !s.gone) { s.gone = 1; const u = S.train[T.unitAt(s.x, s.y)]; if (u && u.hp > 0 && u.fire <= 0 && Math.random() < (hot ? .65 : .4)) { u.fire = 1; sfx.ignite(); G.alarm('fire', T.unitAt(s.x, s.y)); } } }
      for (const s of q.L) if (s.gone) { s.o.removeFromParent(); s.ring.removeFromParent(); s.ring.material.dispose(); } q.L = q.L.filter((s) => !s.gone); if ((q.n >= N || G.crawl) && !q.L.length) q.gone = true;
    }; return q;
  }
  crows() { const G = this.G, L = flock(G.life, 'crow', Math.min(5, 2 + G.train.n - 2)); G.say('Crows! They steal your cargo from the roofs. Chase them away!', 6); return { step() { if (L.every((f) => f.gone || f.st === 'dead')) this.gone = true; } }; }
  // a bomb is hidden on the train
  bomb() {
    const G = this.G, T = G.train, i = 1 + ((Math.random() * (T.n - 1)) | 0), k = S.train[i].k, o = made('bomb'), q = { o, k, dx: any([-2.5, 2.5]), left: 38, tick: 0, free: () => o.removeFromParent() }; G.scene.add(o); G.say('Tick, tock... Somebody hid a bomb in one of your wagons! Find it!', 6); sfx.warn();
    q.step = (dt) => {
      const n = S.train.findIndex((u) => u.k === k), P = G.player; if (n < 0) { q.gone = true; return; } q.i = n; const x = centre(n) + q.dx, F = FLOOR + lift(n);
      if (q.out) { q.fly += dt; o.position.set(q.out - q.fly * (4 + G.v), F + 1 + q.fly * 5 - q.fly * q.fly * 9, .5 + q.fly * 5); o.rotation.z = q.fly * 9; if (q.fly > .95) { G.fx.boom(o.position.x, .4, o.position.z); sfx.boom(); G.shake = Math.max(G.shake, .4); q.gone = true; } return; }
      q.x = x; o.position.set(x, F + .25, LANES.front); q.left -= dt; if (Math.random() < dt * 14) G.fx.sparks(x + .12, F + .7, .4, 1, { s: .1 }); q.y = F; const d = Math.abs(P.x - x); if ((q.tick -= dt) < 0) { q.tick = clamp(q.left / 20, .22, 1); sfx.tick(clamp(1 - d / 34, .12, 1)); }
      if (q.left < 12 && !q.w) { q.w = 1; G.say(`It is ticking in the ${UNITS[k].name.toLowerCase()} wagon!`, 4); }
      if (q.left <= 0) { for (const a of [-2, 0, 2]) G.fx.boom(centre(n) + a, F + 1.2, .5); sfx.boom(); G.shake = 1; T.hurt(n, 60); if (S.train[n].hp > 0) { S.train[n].fire = 1; G.alarm('fire', n); } if (P.on !== 'ground' && d < 5 && Math.abs(P.y - F) < 3.2) P.hurt(28, Math.sign(P.x - x) || 1); q.gone = true; }
    };
    q.near = () => { const P = G.player; return !q.out && P.on === 'train' && Math.abs(P.y - (q.y ?? 99)) < 1.6 && Math.abs(P.x - (q.x ?? 99)) < 1.7 ? { label: 'Throw the bomb out!', word: 'Throw!', hold: .4, act: 'work', done: () => { q.out = q.x; q.fly = 0; sfx.throw(); G.got(give({ gears: 3 }), q.x, 3); G.say('That was close! At least its clockwork is useful.', 4); } } : null; }; return q;
  }
  // a balloon that has lost its people. Its crate hangs just above the roofs
  balloon() {
    const G = this.G, T = G.train, o = made('balloon'), box = made('load'), q = { o, x: 26, y: T.sack - .3, free: () => { o.removeFromParent(); box.removeFromParent(); } }; box.scale.setScalar(.72); G.scene.add(o, box); G.say('A lost balloon! Climb onto a roof and jump for the crate.', 6); sfx.wisp();
    q.step = (dt) => { q.x -= dt * (q.got ? 1 : T.roof(q.x) === null && q.x > 4 ? 5 : 2.4); if (q.got) q.y += dt * 4; const y = q.y + Math.sin(q.t * 1.3) * .12, P = G.player; o.position.set(q.x, y, LANES.hang - .1); box.position.set(q.x, y - .1, LANES.hang); if (!q.got && P.on !== 'ground' && Math.abs(P.x - q.x) < 1.2 && P.y > T.sack - 1.75) { q.got = 1; box.visible = false; G.got(give({ gold: 2 + S.world, gears: 4 }), q.x, P.y + 2); sfx.chest(); } if (q.x < T.tail - 26 || q.y > 22 || (G.crawl && q.t > 30)) q.gone = true; }; return q;
  }
}
