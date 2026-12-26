// The drawing style: flat colours in two or three tones with hard edges, black ink lines around everything, paper where nothing is coloured in.
// All colours are plain screen colours (no light calculation behind them), so they look exactly like in the picture.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

export const INK = '#1a1613', PAPER = '#f5eee3';
const hex = (c) => { const n = parseInt(c.slice(1), 16); return `vec3(${(n >> 16 & 255) / 255}, ${(n >> 8 & 255) / 255}, ${(n & 255) / 255})`.replace(/(\d+\.\d{4})\d*/g, '$1').replace(/([ (])([01])([,)])/g, '$1$2.$3'); };

// light comes from above, a little from the left and from the front
export const LIGHT = new THREE.Vector3(-.42, .72, .55).normalize();
// shared by everything that is drawn. tint: the light of the place, air: colour of the shadows there
export const world = { light: { value: LIGHT }, tint: { value: new THREE.Color(1, 1, 1) }, air: { value: new THREE.Color(0, 0, 0) }, airK: { value: 0 }, time: { value: 0 }, duo: { value: 0 } };

export const COMMON = `
  float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float ns(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // a hard edge without steps
  float band(float x, float e){ float w = max(fwidth(x) * .75, 1e-4); return smoothstep(e - w, e + w, x); }`;

// ---- figures ----
const SKIN = `
  uniform mat4 B[BONES]; uniform vec3 lo, hi; attribute vec4 bi, bw, a;
  mat4 bones(){ return B[int(bi.x)] * bw.x + B[int(bi.y)] * bw.y + B[int(bi.z)] * bw.z + B[int(bi.w)] * bw.w; }`;

const VERT = (skin, hull) => `
  varying vec3 vN, vR, vW; varying vec4 vA; varying float vT; uniform float line;
  #ifdef CUT
  uniform mat4 shift;
  #endif
  ${skin ? SKIN : 'attribute vec4 a; attribute vec3 rest;'}
  void main(){
    ${skin ? 'vec3 r = lo + position * (hi - lo); mat4 M = bones(); vec3 p = (M * vec4(r, 1.)).xyz, n = normalize(mat3(M) * normal);' : 'vec3 r = rest, p = position, n = normal;'}
    vR = r; vA = a;
    vec4 w = modelMatrix * vec4(p, 1.); vN = normalize(mat3(modelMatrix) * n);
    ${hull ? `float t = line * a.z * (.80 + .30 * smoothstep(.3, -.8, vN.y) + .16 * sin(r.x * 23. + r.y * 31. + r.z * 17.)); w.xyz += vN * t;` : ''}
    vW = w.xyz;
    #ifdef CUT
    w = shift * w;
    #endif
    gl_Position = projectionMatrix * viewMatrix * w; ${hull ? 'gl_Position.z += .0006 * gl_Position.w;' : ''}
  }`;

const HEAD = `
  varying vec3 vN, vR, vW; varying vec4 vA;
  uniform vec3 light, tint, air; uniform float airK, paint, flash, seed, time, duo; uniform vec2 sweep;
  ${COMMON}
  // not coloured in yet: only paper with a hint of shadow. paint 0 to 1 colours it in with a rough brush, from left to right
  vec3 finish(vec3 c, float tone){
    if (duo > .5) return tone > .52 ? vec3(1., .965, .875) : vec3(.10, .086, .075);        // the frozen picture of a knockout
    c = mix(c, c * tint, 1.); c = mix(c, air, airK);
    if (paint < .999) { vec3 pc = ${hex(PAPER)} * mix(.90, 1.02, band(tone, .42)); float e = (vW.x * .8 + vW.y * .6 - sweep.x) / sweep.y + (ns(vW * vec3(9., 34., 9.)) - .5) * .22; c = mix(pc, c, band(paint * 1.4 - .2, e)); }
    return mix(c, vec3(1., .98, .93), flash);
  }`;

const QUIBBO = `
  uniform vec4 eyes; uniform float gape; uniform vec3 eyeC, eyeD, eyeS; uniform float eyeR;
  vec3 frog(vec3 r, float t0, float navy){ float t = t0 - navy * .13;
    float n1 = ns(r * 13. + seed), n2 = ns(r * vec3(31., 26., 31.) + 7.);
    vec3 c = mix(${hex('#37485a')}, ${hex('#446a64')}, band(t + n1 * .10, .36));
    vec3 lit = ${hex('#5d9156')}; lit = mix(lit, ${hex('#4a7660')}, band(n1 * .7 + n2 * .3 + smoothstep(-.02, -.12, r.z) * .18, .60)); lit = mix(lit, ${hex('#8cb263')}, band(n2 * .62 + t * .42 - n1 * .2, .67));
    return mix(c, lit, band(t + n1 * .08, .60)); }
  vec3 cream(vec3 r, float t){ float n = ns(r * 21.); vec3 c = mix(${hex('#8f8982')}, ${hex('#c0b092')}, band(t + n * .06, .40)); return mix(c, ${hex('#ead9ab')}, band(t + n * .06, .53)); }
  vec3 cloth(vec3 r, float t){ float n = ns(r * vec3(14., 9., 14.)), m = ns(r * 40.); vec3 c = mix(${hex('#4d2a28')}, ${hex('#73382f')}, band(t + n * .06, .30)); c = mix(c, ${hex('#bd4e28')}, band(t + n * .07, .57)); return mix(c, ${hex('#d9702f')}, band(t * .8 + n * .35, 1.0) * .9); }
  vec3 wrap(vec3 r, float t){ float n = ns(r * 30.); vec3 c = mix(${hex('#7d7674')}, ${hex('#b3a590')}, band(t + n * .06, .38)); return mix(c, ${hex('#ebdcb9')}, band(t + n * .06, .55)); }
  void main(){
    vec3 n = normalize(vN); float ao = vA.y, part = floor(vA.w + .5), a = vA.x, t = (dot(n, light) * .5 + .5) * mix(.42, 1., ao); vec3 r = vR, c;
    if (part < .5) { c = mix(frog(r, t, clamp(-a * 1.4 - .1, 0., 1.)), cream(r, t), band(a, 0.)); }
    else if (part < 1.5) c = cloth(r, t);
    else if (part < 2.5) c = wrap(r, t);
    else if (part < 3.5) c = wrap(r, t + .06);
    else if (part < 4.5) {
      // the eye: yellow, darker under the lid, a small black pupil that looks ahead, a white spark
      vec3 C = eyeC * vec3(a, 1., 1.), D = eyeD * vec3(a, 1., 1.), q = (r - C) / eyeR / eyeS, F = normalize(vec3(D.x, 0., D.z)), S = normalize(cross(vec3(0., 1., 0.), F)) * a; vec2 e = vec2(dot(q, S) * -1., q.y);
      c = mix(${hex('#c07a2e')}, ${hex('#f5bf33')}, band(.42 - e.y - e.x * .32, .12)); c = mix(c, ${hex('#ffd95a')}, band(-e.y - e.x * .3, .52));
      vec2 pu = (e - vec2(.36 + eyes.x * .3, .17 + eyes.y * .3)) / vec2(.23, .25); c = mix(${hex('#15120f')}, c, band(length(pu), 1.)); vec2 sp = (e - vec2(.20 + eyes.x * .3, .30 + eyes.y * .3)) / vec2(.085, .06); c = mix(vec3(1., .98, .9), c, band(length(sp), 1.));
      float lid = e.y + e.x * .42 - mix(.50, -1.1, eyes.z); c = mix(c, mix(frog(r, (dot(n, light) * .5 + .5) * .92, .5), ${hex(INK)}, band(.06, lid)), band(lid, 0.)); t = .9;
    }
    else if (part < 5.5) c = ${hex(INK)};
    else { vec3 inside = mix(${hex('#5a1f24')}, ${hex('#8e3330')}, band(t, .4)); c = mix(inside, part < 6.5 ? frog(r, t, smoothstep(.0, .012, dot(r - vec3(0., eyeC.y + .052, eyeC.z), vec3(0., .78, -.42)) ) * 1.1) : cream(r, t - .10), band(a + 1. - gape, 0.)); }
    if (part > 4.5 && part < 5.5) gl_FragColor = vec4(mix(c, air, airK * .5), 1.); else gl_FragColor = vec4(finish(c, t), 1.);
  }`;

const HULL = `varying vec3 vN, vR, vW; varying vec4 vA; uniform vec3 air; uniform float airK;
  #ifdef CUT
  uniform vec4 cut;
  #endif
  void main(){
    #ifdef CUT
    if (dot(vec4(vW, 1.), cut) < 0.) discard;
    #endif
    gl_FragColor = vec4(mix(${hex(INK)}, air, airK * .5), 1.); }`;

// what one figure needs: the colours, and the line around it
export function figureMats(own, bones = 0, frag = QUIBBO) {
  const u = { ...world, line: { value: .0125 }, paint: { value: 1 }, flash: { value: 0 }, seed: { value: 0 }, sweep: { value: new THREE.Vector2(-1, 2.4) }, ...own }, defines = bones ? { BONES: bones } : {};
  const fill = new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: VERT(bones, false), fragmentShader: HEAD + frag, side: THREE.DoubleSide });
  const hull = new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: VERT(bones, true), fragmentShader: HULL, side: THREE.BackSide });
  return { fill, hull, u };
}
// the same figure cut in two: only the part on one side of a plane is drawn, and it can be moved on its own. Where he is open, the goo inside shows
export function cutMats(m) {
  const u = { ...m.u, cut: { value: new THREE.Vector4() }, shift: { value: new THREE.Matrix4() } }, c = (q) => new THREE.ShaderMaterial({ uniforms: u, defines: { ...q.defines, CUT: 1 }, vertexShader: q.vertexShader, fragmentShader: q.fragmentShader, side: q.side });
  return { fill: c(m.fill), hull: c(m.hull), u };
}
// the shadow on the floor: a few quick strokes of ink, thin at both ends
export class Streaks {
  constructor(parent, n) {
    this.o = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(STREAK, new THREE.ShaderMaterial({ uniforms: world, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying float k; attribute float a; void main(){ k = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 air; uniform float airK; varying float k; void main(){ gl_FragColor = vec4(mix(${hex('#2a2530')}, air, airK * .5), .90); }` })); m.renderOrder = -1; m.scale.x = i % 2 ? 1 : -1; parent.add(m); return m; });
  }
  // at: [[place, size]], up: how high the figure is in the air
  set(at, up) { this.o.forEach((m, i) => { const [p, s] = at[i] || [0, 0], h = up + (p ? Math.max(0, p.y - .2) : 0), k = s * Math.max(0, 1 - h * .45); m.visible = k > .05; if (!m.visible) return; m.position.set(p.x, .004 - up, p.z); m.scale.set(Math.sign(m.scale.x) * k, 1, k); }); }
}
const STREAK = (() => {
  const v = [], a = [], ix = [];
  for (const [x, z, l, w] of [[0, .01, .30, .055], [.12, .045, .36, .016], [-.16, -.03, .34, .018], [.05, .085, .26, .012], [-.05, -.075, .30, .010]]) {
    const n = 14, o = v.length / 3; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, k = Math.max(0, 1 - Math.abs(u) ** 1.5) * w; v.push(z + k, 0, x + u * l, z - k, 0, x + u * l); a.push(1, 1); if (i < n) { const q = o + i * 2; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(ix); return g;
})();
// flat goo on the floor around a melting foot, with pointed ends and an ink line
export class Splash {
  constructor(parent, u, seed) {
    this.o = [0, 1].map((ink) => { const m = new THREE.Mesh(splash(seed, ink), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: ink ? `uniform vec3 air; uniform float airK; void main(){ gl_FragColor = vec4(mix(${hex(INK)}, air, airK * .5), 1.); }` : HEAD.replace('varying vec3 vN, vR, vW; varying vec4 vA;', 'varying vec3 vW;') + `void main(){ gl_FragColor = vec4(finish(mix(${hex('#3f694c')}, ${hex('#5c8c4d')}, band(ns(vW * vec3(3., 1., 16.)), .56)), .4), 1.); }` })); m.renderOrder = 0; parent.add(m); return m; });
  }
  set(p, k, up) { this.o.forEach((m, i) => { m.visible = k > .05 && up < .05; m.position.set(p.x, i ? .005 : .008, p.z); m.scale.set(k, 1, k); }); }
}
function splash(seed, ink) {
  const R = (i) => { const x = Math.sin(i * 91.7 + seed * 37.3) * 43758.5; return x - Math.floor(x); }, n = 90, v = [0, 0, 0], ix = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; let r = .19; for (let j = 0; j < 7; j++) { const c = (j + R(j) * .7) / 7 * Math.PI * 2, d = Math.abs(((a - c + Math.PI * 3) % (Math.PI * 2)) - Math.PI), along = Math.abs(Math.cos(c)); r += (.05 + .24 * R(j + 9) * along) * Math.exp(-((d / (.10 + .10 * R(j + 20))) ** 1.3)); }
    r += ink ? .014 : 0; v.push(Math.sin(a) * r * .66, 0, Math.cos(a) * r * 1.55); ix.push(0, 1 + i, 1 + (i + 1) % n);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g;
}
export { hex };
