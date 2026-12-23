// Smoke, steam, fire, sparks and dust as soft points, and the Dusk that follows the train.
import * as THREE from 'three';
import { pixel } from './look.js';
import { rng, noise3, clamp } from './noise.js';

export class Puffs {
  constructor(scene, max) {
    this.n = max; this.i = 0; this.P = new Float32Array(max * 3); this.C = new Float32Array(max * 4); this.Z = new Float32Array(max); this.p = Array.from({ length: max }, () => ({ l: 0 }));
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(35048)); g.setAttribute('aC', new THREE.BufferAttribute(this.C, 4).setUsage(35048)); g.setAttribute('aS', new THREE.BufferAttribute(this.Z, 1).setUsage(35048));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 1 }, uMin: { value: 2 }, uL: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'attribute vec4 aC; attribute float aS; varying vec4 vC; uniform float uPx, uMin; uniform vec2 uPix; void main(){ vC = aC; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float z = floor(max(uMin, min(400., aS * uPx / -p.z * min(1., aC.a * 1.7)) / uMin) * uMin + .5); gl_PointSize = aC.a <= 0. ? 0. : z; vec2 c = gl_Position.xy / gl_Position.w * uPix; gl_Position.xy = (floor(c) + .5) / uPix * gl_Position.w; }',
      fragmentShader: 'varying vec4 vC; uniform vec3 uL; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = max(vC.r, vC.g) > 1.01 && q.y < 0. ? pow(q.x / max(.02, 1. + q.y), 2.) : dot(q, q); if (r > 1.) discard; float a = (1. - r); a *= a; float hot = step(1.01, max(vC.r, vC.g)); vec3 n = vec3(q.x, -q.y, 1.); float s = .78 + .22 * clamp(dot(normalize(n), vec3(-.4, .8, .4)) , -1., 1.); s = dot(n, n) > 0. && dot(normalize(n), vec3(-.4, .8, .4)) > .5 ? 1. : dot(normalize(n), vec3(-.4, .8, .4)) > -.05 ? .84 : .66; gl_FragColor = vec4(vC.rgb * mix(uL * s, vec3(1.), hot), vC.a * a); #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }'.replace(' #include <tonemapping_fragment>', '\n#include <tonemapping_fragment>') });
    { this.mat.fragmentShader = this.mat.fragmentShader.replace('a *= a;', 'a = step(.3, a);').replace(', vC.a * a);', ', 1.); { float mx = max(vC.r, max(vC.g, vC.b)); if (hot > .5) gl_FragColor.rgb *= r > .3 ? vec3(.55, .3, .2) : vec3(1.); else if (mx - min(vC.r, vC.b) < .08) gl_FragColor.rgb = vec3(.86, .93, 1.08) * vC.r * s * max(uL.r, max(uL.g, uL.b)); }'); pixel(this.mat); }
    const o = new THREE.Points(g, this.mat); o.frustumCulled = false; o.renderOrder = 5; scene.add(o);
  }
  // how many there can be at once
  most(n) { this.n = n; this.i = 0; for (const q of this.p.slice(n)) q.l = 0; }
  // drift: how much of the train's speed carries it backwards
  add(x, y, z, o = {}) { const q = this.p[this.i]; this.i = (this.i + 1) % this.n; Object.assign(q, { x, y, z, vx: 0, vy: 0, vz: 0, s: .5, grow: .6, l: 1, T: 1, r: 1, g: 1, b: 1, a: .6, drift: 1, gy: 0, drag: .4 }, o); q.T = q.l; }
  step(dt, v) {
    const { P, C, Z } = this; this.p.forEach((q, i) => {
      if (q.l <= 0) { C[i * 4 + 3] = 0; return; } q.l -= dt; const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy = q.vy * k + q.gy * dt; q.vz *= k; q.x += (q.vx - v * q.drift) * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.s += q.grow * dt; const u = clamp(q.l / q.T);
      if (q.gy < 0 && q.y < -.2) { q.y = -.2; q.vy *= -.3; } P[i * 3] = q.x; P[i * 3 + 1] = q.y; P[i * 3 + 2] = q.z; Z[i] = q.s; C[i * 4] = q.r; C[i * 4 + 1] = q.g; C[i * 4 + 2] = q.b; C[i * 4 + 3] = q.a * Math.min(1, u * 2.2, (1 - u) * 9 + .15);
    }); for (const k of ['position', 'aC', 'aS']) this.g.attributes[k].needsUpdate = true;
  }
  smoke(x, y, z, dark = .5, o = {}) { const c = 1 - dark * .8; this.add(x, y, z, { vx: Math.random() * 2, vy: 3 + Math.random() * 2, vz: Math.random() - .5, s: .9, grow: 2.1, l: 3.2, r: c, g: c, b: c, a: .55, drift: .72, ...o }); }
  steam(x, y, z, o = {}) { this.add(x, y, z, { vx: Math.random() - .5, vy: 1 + Math.random(), vz: Math.random() * .8, s: .4, grow: 1.4, l: 1.1, a: .42, ...o }); }
  fire(x, y, z, o = {}) { const k = Math.random(); this.add(x, y, z, { vx: (Math.random() - .5) * .8, vy: 1.6 + k * 1.6, s: .55 + k * .3, grow: -.5, l: .5 + k * .25, r: 2.6, g: .9 + k * .8, b: .2, a: .8, drift: .1, ...o }); }
  sparks(x, y, z, n = 8, o = {}) { for (let i = 0; i < n; i++) this.add(x, y, z, { vx: (Math.random() - .5) * 7, vy: Math.random() * 5, vz: (Math.random() - .3) * 4, s: .1, grow: 0, l: .5 + Math.random() * .4, r: 2.8, g: 1.6, b: .5, a: 1, gy: -14, drift: .4, drag: .2, ...o }); }
  dust(x, y, z, c = [.75, .65, .5], o = {}) { this.add(x, y, z, { vx: Math.random() - .5, vy: .6 + Math.random(), vz: Math.random() - .5, s: .4, grow: 1.3, l: .9, r: c[0], g: c[1], b: c[2], a: .4, ...o }); }
  snow(x, y, z, n = 10, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.random() * 5; this.add(x, y, z, { vx: Math.cos(a) * q, vy: Math.sin(a) * q * .7 + 2.5, vz: Math.random() * 3, s: .25 + Math.random() * .5, grow: .9, l: .5 + Math.random() * .6, r: .93, g: .97, b: 1, a: .8, gy: -9, drift: .5, ...o }); } }
  // a shot: a flash forwards and a few small clouds
  shot(x, y, z, vx = 0, vy = 0, vz = 0) { for (let i = 0; i < 6; i++) { const k = i / 5; this.fire(x + vx * k * .12, y + vy * k * .12, z + vz * k * .12, { vx: vx * .5, vy: vy * .5, vz: vz * .5, s: 1 - k * .5, grow: -1.5, l: .12 + k * .1 }); this.smoke(x, y, z, .15 + Math.random() * .3, { vx: vx * (.3 + k * .5) + (Math.random() - .5) * 2, vy: vy * .5 + Math.random() * 2, vz: vz * (.3 + k * .5), s: .35 + Math.random() * .3, grow: 1, l: .5 + Math.random() * .5, drift: .4 }); } }
  boom(x, y, z) { for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, q = Math.random() * 4; this.add(x, y, z, { vx: Math.cos(a) * q, vy: Math.sin(a) * q + 2, vz: Math.random() * 2, s: 1.1, grow: 1.3, l: .5 + Math.random() * .3, r: 2.8, g: 1.2 + Math.random(), b: .3, a: .9, drift: .1 }); if (i % 2) this.smoke(x + Math.cos(a) * .6, y + Math.sin(a) * .6, z, .55 + Math.random() * .35, { vx: Math.cos(a) * q * 1.2, vy: Math.sin(a) * q + 2.5, s: .5 + Math.random() * .4, grow: .9, l: .7 + Math.random() * .6, drift: .3 }); } this.sparks(x, y, z, 14); }
}

// ---------- falling snow, all in the shader. None falls inside the train
export class Snow {
  constructor(scene, n) {
    const r = rng(8), P = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { P[i * 3] = r() * 60; P[i * 3 + 1] = r() * 22; P[i * 3 + 2] = i % 3 ? -2.2 - r() * 34 : 2 + r() * 8; } g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    this.u = { uT: { value: 0 }, uX: { value: 0 }, uC: { value: 0 }, uA: { value: 0 }, uPx: { value: 1 }, uL: { value: new THREE.Color(1, 1, 1) } };
    this.o = new THREE.Points(g, pixel(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'uniform float uT, uX, uC, uPx; void main(){ vec3 p = position; p.x = mod(p.x - uX - uT * 1.5 + sin(uT * .9 + p.z) * .8 - uC, 60.) - 30. + uC; p.y = mod(p.y - uT * (1.7 + fract(p.z * 7.3) * 1.3), 22.) - .3; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp(.13 * uPx / -q.z, 1.6, 9.); }', fragmentShader: 'uniform vec3 uL; uniform float uA; void main(){ vec2 q = gl_PointCoord - .5; if (dot(q, q) > .25) discard; gl_FragColor = vec4(uL, uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' }))); this.o.frustumCulled = false; this.o.renderOrder = 4; this.o.visible = false; scene.add(this.o);
  }
  most(n) { this.o.geometry.setDrawRange(0, n); }
  step(t, D, cx, on) { this.o.visible = on > .02; this.u.uT.value = t; this.u.uX.value = D; this.u.uC.value = cx; this.u.uA.value = on * .9; }
}

// ---------- the Dusk: a wall of dark clouds behind the last wagon
export class Dusk {
  constructor(scene, n) {
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uF: { value: 0 } },
      vertexShader: 'varying vec2 vP; varying vec3 vO; void main(){ vP = position.xy; vO = instanceMatrix[3].xyz; float s = length(instanceMatrix[0].xyz); vec4 q = modelViewMatrix * vec4(vO, 1.); q.xy += position.xy * s * vec2(1.25, 1.); gl_Position = projectionMatrix * q; }',
      fragmentShader: `varying vec2 vP; varying vec3 vO; uniform float uT, uF; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec2 p = vP * 2.2 + vO.yz * 3.1; float a = uT * .22; float f = n(p + a) * .55 + n(p * 2.3 - a * 1.4) * .3 + n(p * 4.7 + a) * .15; float r = length(vP); float d = smoothstep(1., .35, r + (f - .5) * .75); if (d < .5) discard;
        float top = clamp(vP.y * .5 + .35 + (f - .5) * 1.5, 0., 1.); vec3 c = mix(vec3(.004, .003, .009), vec3(.05, .032, .085), top * top) + vec3(.5, .35, .95) * uF * pow(f, 2.5) * 1.5; gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }), n); this.m.renderOrder = 3; pixel(this.m.material);
    scene.add(this.m); this.m.frustumCulled = false; this.o = new THREE.Object3D(); this.flash = 0; this.next = 4; this.most(n);
  }
  most(n) {
    const r = rng(3); this.m.count = n; this.q = []; for (let i = 0; i < n; i++) { const z = 9 - Math.pow(1 - i / n, 1.4) * 97, s = 4.5 + (9 - z) * .1 + r() * 3.5; this.q.push({ x: -Math.pow(r(), .8) * 30 - s * .6, y: r() * r() * (15 + (9 - z) * .42), z, s, p: r() * 6 }); }
  }
  // px: where you stand. In the dark a small hole stays open around you, and the cloud reaches as far back as you can see
  step(dt, t, x, near, px = 99) {
    this.next -= dt; if (this.next < 0) { this.next = 2 + Math.random() * (near > .5 ? 3 : 9); this.flash = 1; } this.flash = Math.max(0, this.flash - dt * 3.2); this.m.material.uniforms.uT.value = t; this.m.material.uniforms.uF.value = this.flash * (Math.sin(t * 60) > 0 ? 1 : .4);
    this.q.forEach((q, i) => { const o = this.o, b = Math.sin(t * .7 + q.p); const inn = clamp((x - px) / 6), X = x + q.x * (1 + inn * .5) + b * 1.6; o.position.set(X, q.y + Math.sin(t * .5 + q.p * 2) * .8, q.z); o.scale.setScalar(q.s * (1 + b * .06) * (q.z > -2 ? 1 - inn * clamp(1.6 - Math.abs(X - px) / 9) : 1)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }); this.m.instanceMatrix.needsUpdate = true; this.x = x;
  }
}
