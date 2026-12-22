// The lighthouse: the room, what stands in it and how repairs change it, the great lamp.
import * as THREE from 'three';
import { model, merge } from './assets.js';
import { halo, U } from './fog.js';
import { height, HOME } from './map.js';
import { S, lvl } from './state.js';
import { CALLS } from './story.js';

export const H0 = height(0, 0);
// name, x, z, height, collision radius. The back of everything points to the wall
const ROOM = [['bench', 0, -4.25, 0, .85], ['bed', -4.05, -.35, 0, .85], ['stove', -3.15, -2.95, 0, .5], ['table', 2.75, 2.6, 0, .66], ['chest', -2.9, 2.75, 0, .55], ['clock', 4.28, 1.98, 2, 0], ['hooks', -3.55, 3.1, 1.75, 0], ['ladder', -1.75, -4.15, 0, .25]];
const face = (x, z) => Math.atan2(-x, -z);
export class Home {
  constructor(scene, world) {
    this.scene = scene; const put = (n, x, z, y = 0) => { const o = model(n); o.position.set(x, H0 + .02 + y, z); o.rotation.y = face(x, z); return o; };
    const tower = model('lighthouse'); tower.position.y = H0; scene.add(tower);
    const g = new THREE.Group(); for (const [n, x, z, y, r] of ROOM) { g.add(put(n, x, z, y)); if (r) world.hit({ x, z, r }); } world.hit({ x: -.7, z: -4.3, r: .7 }); world.hit({ x: .7, z: -4.3, r: .7 }); world.hit({ x: -4.1, z: -1.1, r: .6 }); world.hit({ x: -4.1, z: .4, r: .6 }); scene.add(merge(g));
    this.sets = {}; for (const [k, x, z] of [['work', 3.05, -2.85], ['radio', 4.12, -.35]]) { const m = [put(k + 0, x, z), put(k + 1, x, z)]; m.forEach((o) => scene.add(o)); this.sets[k] = m; world.hit({ x, z, r: .72 }); }
    this.lamp = halo('#ffc070', 1.5); this.lamp.position.set(2.45, H0 + 1.02, 2.42); scene.add(this.lamp);                 // the lamp on the table
    this.call = halo('#ff5a3a', .6); this.call.position.set(3.75, H0 + 1.35, -.3); scene.add(this.call);
    this.top = halo('#ffb866', 12); this.top.position.set(0, H0 + 24.6, 0); scene.add(this.top); this.bulb = model('beacon', { glow: 2 }); this.bulb.position.y = H0; scene.add(this.bulb);
    // the turning beam
    this.beam = new THREE.Group(); this.beam.position.set(0, H0 + 24.6, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { ...U, uA: { value: 1 } }, vertexShader: 'varying float vL; varying vec3 vN,vV; void main(){ vL=uv.y; vec4 q=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float vL; varying vec3 vN,vV; uniform float uA; void main(){ float e=pow(abs(dot(vN,vV)),1.6); gl_FragColor=vec4(vec3(1.,.82,.5)*uA*.34*e*pow(vL,1.7),1.); }' }); this.bm = m;
    for (const s of [0, Math.PI]) { const c = new THREE.Mesh(new THREE.ConeGeometry(11, 150, 28, 1, true), m); c.geometry = c.geometry.clone().translate(0, -75, 0); c.rotation.z = Math.PI / 2; const h = new THREE.Group(); h.rotation.y = s; h.add(c); this.beam.add(h); } scene.add(this.beam);
    this.porch = halo('#ffb866', 1.6); this.porch.position.set(1.15, H0 + 2.3, 5.75); scene.add(this.porch); this.refresh();
  }
  refresh() { for (const k in this.sets) { this.sets[k][0].visible = !lvl(k); this.sets[k][1].visible = !!lvl(k); } this.lamp.visible = this.porch.visible = this.top.visible = S.lamp; this.bulb.visible = S.lamp; this.beam.visible = !!lvl('beam'); }
  waiting() { const c = CALLS[S.calls]; return !!lvl('radio') && !!c && !!c.when(S); }
  update(dt, t, p) {
    const d = Math.hypot(p.x, p.z), b = lvl('beam'); this.beam.rotation.y -= dt * .42; this.call.visible = this.waiting(); this.call.material.opacity = Math.sin(t * 5) > 0 ? 1 : .1;
    this.lamp.material.opacity = .75 + .06 * Math.sin(t * 9); this.porch.material.opacity = .8 * Math.max(0, 1 - d / 45); this.top.material.opacity = b ? 1 : Math.max(.16, .6 - d / 260) * (.85 + .15 * Math.sin(t * 1.7)); this.top.scale.setScalar(b ? 26 : 9 + d * .05);
  }
}
export { HOME };
