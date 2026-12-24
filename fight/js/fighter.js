// A person in the picture: turns the state of the fight (sim.js) into a pose.
import * as THREE from 'three'; import { Rig } from './rig.js'; import { stance, act, state, show, CROUCH } from './moves.js'; import { AT, SIZE, sample, mix, put } from './pose.js'; import { RULE as R } from './data.js'; import { blowOf, throwOf } from './sim.js'; import { dye } from './outfits.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const HIP = AT.hip, CH = AT.ch, HD = AT.hd, LH = AT.lh, RH = AT.rh, LF = AT.lf, RF = AT.rf, ALL = AT.all, FACE = AT.face;
const POWER = { hip: [-.04, -.2, 0], ch: [-24, -8, 0], hd: [0, -4, 0], lh: [.2, .98, .36, 20, 30], rh: [.1, .98, -.38, 20, 30], fist: [1, 1], face: [0, 1, .8] };
const crouch = {};
// coloured light from behind, only on the people. The inside of clothes stays dark
export function rim(m, U) {
  const D = m.userData.dye = { dy: { value: 0 }, da: { value: new THREE.Color() }, db: { value: new THREE.Color() }, dc: { value: new THREE.Color() }, dd: { value: new THREE.Color() } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, D); s.fragmentShader = 'uniform vec3 rc1, rd1, rc2, rd2, da, db, dc, dd; uniform float dy;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (dy > .5) { vec3 c0 = diffuseColor.rgb, e = db - da; float t = smoothstep(.25, .75, dot(c0 - da, e) / dot(e, e)); vec3 L = vec3(.3, .5, .2); diffuseColor.rgb = mix(dc, dd, t) * clamp(dot(c0, L) / max(dot(mix(da, db, t), L), .002), .3, 2.); }`).replace('#include <opaque_fragment>', `vec3 vd = normalize(vViewPosition); float ed = pow(1. - clamp(dot(normal, vd), 0., 1.), 2.2); float inn = gl_FrontFacing ? 1. : .0;
      vec3 rl = rc1 * smoothstep(.0, .9, dot(normal, normalize((viewMatrix * vec4(rd1, 0.)).xyz))) + rc2 * smoothstep(.0, .9, dot(normal, normalize((viewMatrix * vec4(rd2, 0.)).xyz)));
      outgoingLight = outgoingLight * mix(.3, 1., inn) + rl * (.1 + .9 * ed) * (.12 + diffuseColor.rgb * .5) * inn;\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'rim';
}
export const wear = (root, who, n) => root.traverse((o) => { const D = o.isMesh && o.material.userData.dye; if (!D) return; const c = dye(who, n, o.material.name); D.dy.value = c ? 1 : 0; if (c) [D.da, D.db, D.dc, D.dd].forEach((u, i) => u.value.set(c[i])); });
export class Fighter {
  constructor(gltf, d, view) {
    this.d = d; this.rig = new Rig(gltf); this.o = new THREE.Group(); this.in = new THREE.Group(); this.in.rotation.y = Math.PI / 2; this.in.add(gltf.scene); this.o.add(this.in); this.P = new Float32Array(SIZE); this.from = new Float32Array(SIZE); this.out = new Float32Array(SIZE); this.k = 1; this.len = 1; this.key = ''; this.wp = 0; this.t = Math.random() * 9; this.bl = 2; this.face = 1; this.x = 0; this.hold = 0;
    gltf.scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = view.q > 0; const m = o.material; if (!m.isMeshStandardMaterial) return; m.envMapIntensity = m.name === 'skin' ? .55 : .5; if (m.name === 'skin') m.roughness = .55; rim(m, view.rim); });
    const s = this.blob = new THREE.Mesh(new THREE.CircleGeometry(.5, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .32, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = .008; this.v = new THREE.Vector3(); this.scale = 1; view.scene.add(this.o, s); this.view = view; this.off = [0, 0];
  }
  // puts on outfit number n, 0 is their own
  wear(who, n) { if (this.fit === who + n) return; this.fit = who + n; wear(this.o, who, n); }
  // changes to a new motion softly, in n steps
  to(key, n) { if (key === this.key) return; this.key = key; this.from.set(this.out); this.k = 0; this.len = n; }
  // the pose that belongs to the state of the fight
  think(p, f, o) {
    const P = this.P, s = this.d.stance, st = p.st; this.off[0] = this.off[1] = 0; const idle = () => { P.set(stance(s)); const t = this.t, w = { boxer: 5.6, thai: 5, wrestler: 2.4, karate: 2.1, capoeira: 3.4, brawl: 3.2, kungfu: 1.9, mayor: 1.5 }[s], k = Math.sin(t * w), tired = 1 - p.hp / p.max, b = Math.sin(t * (2.2 + tired * 2.4)); P[HIP + 1] += s === 'boxer' ? Math.abs(k) * .022 - .012 : s === 'thai' ? k * .012 : b * .006; P[LH + 1] += k * .012; P[RH + 1] += Math.sin(t * w + .7) * .01; P[LH] += Math.sin(t * w * .5) * .012; P[CH + 1] += b * (1.2 + tired * 3) + tired * 4; P[HD + 1] -= b * .8; P[FACE + 1] = .45; P[FACE] = tired > .7 ? .25 : 0; if (s === 'thai') { const l = Math.max(0, Math.sin(t * 2.5)) ** 6; P[LF + 3] += l * 14; } if (s === 'capoeira') { P[HIP + 2] += k * .07; P[HIP + 1] += Math.abs(k) * .05 - .02; P[AT.hr] += k * 12; P[CH] -= k * 14; P[LH + 2] += k * .1; P[RH] += k * .12; P[RH + 1] += k * .08; P[RF] += k * .06; P[LF + 3] += Math.max(0, -k) * 16; } if (s === 'kungfu') { P[LH + 1] += b * .02; P[RH] += b * .03; } };
    if (f.phase === 'ready' && f.round === 1 && !this.noShow) { this.to('intro', 6); sample(P, show(s, 'intro'), clamp(f.pt / 100)); return; }
    if (f.phase === 'over' && f.pt > 62 && (st === 'free' || st === 'dash')) { if (f.win === p.i) { this.to('win', 16); sample(P, show(s, 'win'), clamp((f.pt - 62) / 70)); const b = Math.sin(this.t * 2.2); P[CH + 1] += b; P[HIP + 1] += b * .003; } else { this.to('dizzy', 16); sample(P, state(s, 'dizzy'), 1); P[CH + 1] += Math.sin(this.t * 3) * 3; } return; }
    if (f.flash > 0 && p.mv?.super && p.t === 0) { this.to('power', 5); P.set(stance(s)); put(P, POWER); const q = 1 - f.flash / 46, j = Math.sin(this.t * 70) * .008 * q; P[HIP + 1] += j; P[LH + 1] += j * 2 + q * .1; P[RH + 1] += q * .1 - j; P[CH + 1] -= q * 10; return; }
    if (st === 'attack' || st === 'airhit') { const b = blowOf(p), t = p.t < b.s ? p.t / b.s - 1 : p.t < b.s + b.a ? (p.t - b.s) / b.a : 1 + (p.t - b.s - b.a) / b.r; this.to(p.mv.id + p.seg + '/' + p.hitN + f.t0, Math.min(4, b.s * .5)); sample(P, act(s, b.act), clamp(t, -1, 2)); if (p.mv.low && t > 1.2) { this.low(s); mix(P, P, crouch[s], sm(1.2, 2, t)); } return; }
    if (st === 'hit') { const hv = p.heavy > 1 ? 'H' : 'L'; this.to('hit' + p.hitN, 1.5); sample(P, state(s, p.low ? 'low' : p.at === 'legs' ? 'legs' : p.at + hv), clamp(p.t / p.stun)); return; }
    if (st === 'blocked') { this.to('bl' + p.t0 + (p.low ? 'L' : 'H'), 2); if (p.low) { sample(P, state(s, 'blockL'), 1); P[HIP] -= .07 * (1 - clamp(p.t / p.stun)); } else sample(P, state(s, 'blockHit'), clamp(p.t / p.stun)); return; }
    if (st === 'fly') { if (this.key !== 'fly' + p.hitN) this.v0 = Math.max(.05, p.vy); this.to('fly' + p.hitN, 2.5); const sl = p.juggle >= 9; sample(P, state(s, 'fly'), sl ? .97 : clamp((this.v0 - p.vy) / (2 * this.v0), 0, 1)); return; }
    if (st === 'lie' || st === 'ko') { this.to('lie', 2); sample(P, state(s, 'lie'), clamp(p.t / 34)); if (st === 'ko') P[FACE] = 1; return; }
    if (st === 'rise') { this.to('rise', 3); sample(P, state(s, 'rise'), clamp(p.t / R.rise)); return; }
    if (st === 'throw') { const T = throwOf(p); this.to('throw', 3); sample(P, state(s, T.len > 50 ? 'slam' : 'trip'), clamp(p.t / T.len)); return; }
    if (st === 'thrown') {
      const T = throwOf(o), u = clamp(o.t / T.at), slam = T.len > 50; this.to('thrown', 4); sample(P, state(s, 'thrown'), 1); const L = state(s, 'lie')[0][1];
      if (slam) { const up = sm(.22, .62, u), dn = clamp((u - .8) / .2) ** 1.6; const k = Math.max(up, dn); for (const i of [CH, CH + 1, HD, HD + 1, LF, LF + 1, LF + 3, RF, RF + 1, RF + 3]) P[i] += (L[i] - P[i]) * k * .8; P[ALL] = -88 * up; P[ALL + 3] = up * 1.0 * (o.d.size / 1.8) - dn * 1.62; this.off[0] = up * .5 * (1 - dn) * p.face; P[LH] = P[LH] * (1 - up) + up * .2; }
      else { const k = sm(.45, 1, u); P[ALL] = -86 * k; P[ALL + 2] = -14 * Math.sin(k * 3.1); P[ALL + 3] = -.66 * k * k; for (const i of [LF, LF + 1, RF, RF + 1]) P[i] += (L[i] - P[i]) * k; }
      return;
    }
    if (st === 'air') { this.to('air', 4); sample(P, state(s, 'jump'), clamp((R.jump - p.vy) / (2 * R.jump), .02, 1)); return; }
    if (st === 'land') { this.to('land', 2); sample(P, state(s, 'land'), clamp(p.t / 4)); return; }
    if (st === 'dash') { this.to('dash', 3); sample(P, state(s, p.walk > 0 ? 'dashF' : 'dashB'), clamp(p.t / R.dash)); return; }
    // free
    if (p.block) { this.to(p.low ? 'gL' : 'gH', 5); sample(P, state(s, p.low ? 'blockL' : 'blockH'), 1); return; }
    if (p.low) { this.to('low', 5); this.low(s); P.set(crouch[s]); P[CH + 1] += Math.sin(this.t * 3) * 1.2; return; }
    idle(); if (p.walk && f.phase === 'fight') { this.to('walk', 6); const A = .13, w = (q, F) => { q = ((q % 1) + 1) % 1; if (q < .5) P[F] += A * (1 - 4 * q); else { const e = sm(.5, 1, q); P[F] += -A + 2 * A * e; P[F + 1] += Math.sin((q - .5) * 2 * Math.PI) * .07; P[F + 3] *= 1 - Math.sin((q - .5) * 2 * Math.PI) * .7; } }; w(this.wp, LF); w(this.wp + .5, RF); P[HIP + 1] += Math.cos(this.wp * 4 * Math.PI) * .012; P[AT.hr] += Math.sin(this.wp * 2 * Math.PI) * 4; P[CH + 1] += p.walk > 0 ? 4 : -4; } else this.to('idle', 8);
  }
  low(s) { crouch[s] ||= put(stance(s).slice(), CROUCH); }
  // one step of the fight. draw() then shows a picture between two steps, so slow motion stays smooth
  update(p, f, o, dt, moving = true) {
    this.t += dt; if (p.st === 'blocked' && p.t <= 1) p.t0 = f.t; if (p.walk && moving && f.phase === 'fight') this.wp += p.vx * p.face / (.52 * this.rig.k); (this.old ||= this.out.slice()).set(this.out); this.think(p, f, o); this.k = Math.min(1, this.k + dt * 60 / this.len); const e = this.k * this.k * (3 - 2 * this.k); if (this.k < 1) mix(this.out, this.from, this.P, e); else this.out.set(this.P);
    this.bl -= dt; if (this.bl < 0) this.bl = 1.5 + Math.random() * 3; this.rig.blink = this.bl < .14 ? 1 - Math.abs(this.bl - .07) / .07 : 0; const shake = f.stop > 0 && ['hit', 'fly', 'blocked'].includes(p.st) ? Math.sin(f.stop * 2.6) * .018 : 0; this.x0 = this.x1 ?? p.x; this.y0 = this.y1 ?? p.y; this.x1 = p.x + this.off[0] + shake; this.y1 = p.y + this.off[1]; if (Math.abs(this.x1 - this.x0) > .8) this.x0 = this.x1; if (p.face !== this.face) this.old.set(this.out); this.face = p.face; this.long = ['lie', 'ko', 'fly'].includes(p.st) ? 1.7 : 1;
  }
  draw(al = 1) {
    const m = this.show ||= new Float32Array(SIZE); mix(m, this.old, this.out, al); this.rig.apply(m); this.x = this.x0 + (this.x1 - this.x0) * al; const y = this.y0 + (this.y1 - this.y0) * al; this.o.position.set(this.x, y, 0); this.o.scale.x = this.face; const b = this.blob, h = y + Math.max(0, m[ALL + 3]); b.position.x = this.x; b.scale.set(this.long * 1.1, .62, 1); b.material.opacity = .34 * clamp(1 - h * .5);
  }
  at(n, out = this.v) { this.o.updateMatrixWorld(true); return this.rig.b[n].getWorldPosition(out); }
  dispose() { this.o.removeFromParent(); this.blob.removeFromParent(); }
}
