// The lantern: how much is left, how bright it is, and how far the fog opens.
import * as THREE from 'three';
import { S, stat, lvl } from './state.js';
import { burnRate, DARK, CRANK, POST_FUEL } from './data.js';
import { U } from './fog.js';
import { inShore } from './map.js';
import { damp, clamp } from './noise.js';
import { sfx } from './audio.js';

export class Lantern {
  constructor(scene, quality) { this.l = new THREE.PointLight('#ffab58', 0, 30, 1.45); if (quality > 1) { this.l.castShadow = true; this.l.shadow.mapSize.set(512, 512); this.l.shadow.bias = -.004; this.l.shadow.normalBias = .05; this.l.shadow.camera.near = .7; } scene.add(this.l); this.open = 6; this.lit = 1; this.crank = 0; this.dark = 0; this.v = new THREE.Vector3(); }
  get left() { return S.fuel; }
  refill(part = 1) { S.fuel = Math.min(1, S.fuel + part); this.dark = 0; this.crank = 0; }
  startCrank() { if (S.crank || !lvl('crank')) return false; S.crank = true; this.crank = CRANK; this.dark = 0; return true; }
  // out: you are outside. clear: 0..1, how much the great lamp helps here
  update(dt, t, p, out, playing, indoors, look) {
    const clear = lvl('beam') ? inShore(p.z) : 0;
    if (playing && out) {
      if (this.crank > 0) { this.crank -= dt; if (this.crank <= 0) sfx.out(); } else if (S.fuel > 0) { const was = S.fuel; S.fuel = Math.max(0, S.fuel - dt * burnRate(Math.hypot(p.x, p.z), clear > .5) / stat.fuel()); if (was > .25 && S.fuel <= .25) this.warn = 1; if (S.fuel <= 0) { sfx.out(); this.just = 1; } } else this.dark += dt;
    }
    const low = clamp((.25 - S.fuel) / .25), fl = 1 + .035 * Math.sin(t * 11) + .03 * Math.sin(t * 17.3) - (low > 0 && Math.sin(t * 3.1) * Math.sin(t * 7.7) > .55 - low * .4 ? .35 : 0);
    const lit = this.crank > 0 ? .62 + .1 * Math.sin(t * 6) : S.fuel > 0 ? (1 - low * .32) * fl : 0; this.lit = damp(this.lit, lit, lit > this.lit ? 14 : 9, dt);
    const R = stat.light(), want = indoors ? 13 : this.lit > .05 ? R * (.35 + .65 * Math.min(1, this.lit)) : 1.4; this.open = damp(this.open, want, 3, dt);
    this.v.set(.28, -.12, -.5).applyQuaternion(look.quaternion).add(look.position); this.l.position.copy(this.v); this.l.intensity = this.lit * (7 + R * 1.5); this.l.distance = R * 3.4 + 6;
    U.uOpen.value = this.open; U.uLit.value = this.lit; U.uFlame.value.set(look.aspect < 1 ? .15 : .3, -.42, -.62);
    return clear;
  }
  // 0..1 while you stand in the dark
  get fear() { return clamp(this.dark / DARK); }
  post(id) { if (S.used[id]) return false; S.used[id] = 1; this.refill(POST_FUEL); return true; }
}
