// The land that streams past. Everything lies on a line s (metres along the track); the group moves by -D, the train stays where it is.
import * as THREE from 'three';
import { pixel } from './look.js';
import { parts, model, merge, has } from './assets.js';
import { rng, noise3, clamp, lerp, smooth } from './noise.js';
import { hash, LOOT, HALL, MARK, NOSE } from './route.js';
import { mat, snow } from './mats.js';
import { LANES, WORLDS } from './data.js';
import { View } from './view.js';
import { signs, less, layer, count, stage, LAST } from './decay.js';

const C = (h) => new THREE.Color(h), CH = 48, WIDE = 26;      // a chunk is 48 m long; its things reach at most 26 m over its ends
// kinds of scenery: [name, how many per 48 m, nearest z, farthest z, size, random size, sink]
const LAND = {
  hills: {
    ground: ['#7c9c44', '#94b052', '#6a8a3a', '#b0a860'], bank: '#8a7a5c', far: ['#7ea08a', '#a4bcae'], water: '#4a90a8', dust: [.72, .66, .5], amp: 9, wave: .021,
    kinds: [['tree0', 1.7, -13, -60, .9, .6], ['tree1', 1.5, -12, -70, .9, .6], ['tree2', .6, -14, -50, .8, .5], ['pine0', 1.5, -20, -85, 1, .9], ['pine1', 1.2, -24, -85, 1, .9], ['bush', 3, -8, -30, .7, .7], ['bush', .7, 8, 11, .5, .3], ['grass', 52, 6.3, 13, .8, .8], ['grass', 24, -6.6, -14, .9, .8], ['flowers', 16, 6.4, 13, .8, .5], ['flowers', 8, -6.6, -16, .9, .6], ['rock0', .8, -8, -40, .6, 1], ['rock1', .4, 7.5, 11, .3, .3], ['fence', 0], ['hay', .7, -15, -36, 1, .4], ['sheep', 1.5, -12, -34, 1, .2], ['farm', .12, -26, -44, 1.1, .2], ['barn', .12, -26, -46, 1.1, .2], ['mill', .11, -30, -55, 1.4, .3], ['wheat', 0]],
  },
  canyon: {
    ground: ['#c98a55', '#d79a62', '#b97445', '#dfab74'], bank: '#a86a44', far: ['#b06a4a', '#cf9670'], water: '#7a9a86', dust: [.85, .6, .42], amp: 5, wave: .016,
    kinds: [['mesa0', .32, -52, -92, .9, .5], ['mesa1', .3, -46, -88, .9, .5], ['mesa2', .22, -54, -92, .9, .4], ['arch', .07, -34, -48, 1.2, .4], ['cactus0', 1.5, -9, -38, .9, .5], ['cactus1', 1.2, -9, -34, .9, .5], ['smallcactus', 2, -7.5, -24, .9, .8], ['smallcactus', .7, 7, 11, .8, .5], ['deadtree', .7, -10, -34, 1, .5], ['grass', 30, 6.3, 13, .8, .7], ['grass', 14, -6.6, -18, .9, .8], ['flowers', 5, 6.4, 12, .8, .6], ['rock0', 1.4, -9, -42, .6, 1.5], ['rock1', 1.2, -9, -40, .6, 1.6], ['rock2', .8, 7.5, 11, .25, .35], ['skull', .3, -8, -14, 1, .4], ['mine', .12, -24, -36, 1.2, .2]],
  },
};
LAND.north = {
  ground: ['#dde8f4', '#eef4fb', '#c2d6ea', '#cfdff0'], bank: '#aebdd0', rock: '#66748c', far: ['#7f9cc2', '#aec4de'], water: '#8fcbe4', dust: [.93, .97, 1], amp: 8, wave: .019, snow: 1, low: '#cfe4f6',
  kinds: [['pine0', 3.2, -11, -70, .9, .5], ['pine1', 3, -14, -85, .9, .6], ['pine2', 2.4, -9, -40, .7, .6], ['pine2', .5, 7.6, 11, .35, .2], ['bush', 1.6, -8, -28, .7, .7], ['bush', .8, 7, 11, .4, .3], ['deadtree', .6, -10, -34, .9, .5], ['rock0', 1, -8, -40, .6, 1], ['rock1', .5, 7.5, 11, .25, .3], ['ice0', .8, -8, -30, .7, .8], ['ice1', .5, -10, -36, .8, .8], ['ice0', .35, 7.4, 11, .3, .25], ['grass', 9, 6.3, 13, .8, .6], ['grass', 8, -6.6, -16, .9, .7], ['logs', .45, -9, -20, .9, .2], ['deer', .7, -11, -30, .95, .2], ['cabin', .3, -22, -44, 1.1, .2], ['snowman', .15, -8, -12, .9, .2], ['fence', 0]],
};
LAND.city = {
  ground: ['#6a8a4c', '#7f9c58', '#8c8f80', '#5c7c48'], bank: '#8a8674', rock: '#7d7f78', far: ['#6f8478', '#9aa894'], water: '#4f8a7a', dust: [.62, .64, .52], amp: 4, wave: .018, low: '#e6dca0', block: 'city_trunk',
  kinds: [['ruin0', .75, -26, -34, 1, .15], ['ruin2', .7, -40, -48, 1, .2], ['ruin3', .85, -56, -64, 1.05, .25], ['ruin1', .9, -74, -90, 1.2, .5], ['tree0', 1.8, -13, -52, .85, .6], ['tree1', 1.7, -12, -46, .85, .5], ['bush', 3, -8, -26, .8, .7], ['bush', .6, 8, 11, .45, .25], ['fern', 5, -6.9, -20, .9, .8], ['fern', 5, 6.8, 12, .6, .5], ['grass', 36, 6.3, 13, .8, .8], ['grass', 18, -6.6, -14, .9, .8], ['flowers', 9, 6.4, 13, .8, .5], ['flowers', 6, -6.6, -14, .9, .6], ['rock0', 1.1, -9, -34, .8, .8], ['rock1', .8, -10, -36, .8, .8], ['rock0', .4, 7.8, 11, .35, .2], ['car0', .7, -9, -18, 1, .05], ['car1', .6, -9, -20, 1, .05], ['bus', .35, -13, -22, 1, .05], ['streetlamp', .8, -8.6, -12, 1, .1], ['signal', .4, -8.4, -11, 1, .1], ['statue', .2, -12, -18, 1.1, .3], ['fence', 0]],
};
LAND.ash = {
  ground: ['#4a3034', '#5c3c38', '#3a262e', '#6e4840'], bank: '#4a3034', rock: '#3a3444', far: ['#2c2030', '#3c2430'], water: '#2c4668', dust: [.42, .38, .44], amp: 3, wave: .02, low: '#d8583a', top: '#5a2438', block: 'ash_slag', ash: 1, sea: 1,
  kinds: [['burnt0', 1.3, -9, -23, .8, .4], ['burnt1', 1.2, -8.5, -22, .8, .4], ['burnt2', .8, -11, -23, .75, .4], ['rock0', 1.4, -8, -24, .6, .9], ['rock1', 1.2, -9, -25, .7, 1], ['rock2', .7, 7.6, 11, .28, .3], ['basalt0', .8, -10, -23, .8, .5], ['basalt1', .5, -15, -24, .9, .5], ['vent', .7, -8.4, -17, .9, .5], ['whale', .16, -14, -21, 1, .2], ['ship', .15, -26, -31, 1.1, .3], ['hut', .3, -14, -20, 1, .1], ['anchor', .3, -8, -14, 1, .2], ['driftwood', .9, -8, -20, .8, .5], ['driftwood', .3, 7, 11, .5, .2], ['buoy', .3, -31, -44, 1.3, .3], ['grass', 14, 6.3, 13, .8, .6], ['grass', 9, -6.6, -16, .9, .7], ['fence', 0]],
};
LAND.north.block = 'north_drift';
const BIG = ['farm', 'barn', 'mill', 'mine', 'arch', 'cabin', 'ruin0', 'ruin1', 'ruin2', 'ruin3', 'mesa0', 'mesa1', 'mesa2', 'x_cottage_new', 'x_cottage_old', 'x_cottage_burnt', 'ship', 'hut', 'whale'], FRONT = ['x_cottage_new', 'x_cottage_old', 'x_cottage_burnt', 'x_stall', 'x_laundry', 'x_camp', 'x_wreck', 'x_graves', 'x_stakes', 'x_fence', 'farm', 'barn', 'mill', 'mine', 'cabin', 'ruin0', 'ruin1', 'ruin2', 'ruin3', 'bus', 'streetlamp', 'signal', 'statue', 'ship', 'hut', 'whale'];      // FRONT: the side with the door looks at the track
export const SKY = [   // time of day: top, horizon, sun, strength, sky light, ground light, sun height, exposure
  { top: '#2f7ccc', low: '#cfe6ee', sun: '#fff0cc', k: 3.1, a: '#bcd8f0', b: '#8a8a5c', h: .95, amb: 1.25 },
  { top: '#3a86d2', low: '#f0e4c8', sun: '#ffe2ae', k: 3.2, a: '#c4d8ec', b: '#947f5a', h: .7, amb: 1.15 },
  { top: '#39629e', low: '#ffb878', sun: '#ffae66', k: 3.1, a: '#b0a8c8', b: '#8a6048', h: .36, amb: 1.0 },
  { top: '#141c40', low: '#4a5a86', sun: '#a8c0f4', k: 2.1, a: '#7a90cc', b: '#4a4a68', h: .8, amb: 1.75, night: 1 },
  { top: '#6c8cb8', low: '#ffd8c0', sun: '#ffd0a0', k: 2.7, a: '#ccc4d8', b: '#8a7058', h: .5, amb: 1.15 },
];

// at: where the house stands that the board hangs on, so that both are drawn from the same side
function board(text, w, h, x, y, z, at, yaw = 0) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = Math.round(512 * h / w); g.fillStyle = '#efe2c2'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#181425'; g.textAlign = 'center'; g.textBaseline = 'middle'; let k = Math.round(c.height * 1.05); do g.font = `${k}px "Jersey 15", sans-serif`; while (g.measureText(text).width > 490 && (k -= 4) > 20); g.fillText(text, 256, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pixel(new THREE.MeshLambertMaterial({ map: t }), 'text', 'prop')); m.geometry.rotateY(yaw).translate(x - at[0], y + .3, z - at[1]); m.position.set(at[0], -.3, at[1]); m.userData.text = true; return m;
}
const TALL = 1.45;                                         // tunnels and gates are that much higher when a wagon stands on another one
const OWN = { track: 'track', ballast: 'track', bridge: '', bridge2: '', tunnel: '', portal: '' };
// shadows would crawl over the houses while they move past, so only the ground and the track show them
class Field {   // instances of one model: first those that throw shadows into the picture, then the rest that is seen
  constructor(parent, name, shadow) {
    this.max = 32; this.casts = shadow; this.n = this.k = 0; const F = this, box = new THREE.Box3(), ps = parts(name); for (const [g] of ps) { g.boundingBox || g.computeBoundingBox(); box.union(g.boundingBox); } this.ball = box.getBoundingSphere(new THREE.Sphere());
    this.im = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 16), 16);
    this.m = ps.map(([g, m, n]) => { const q = new THREE.InstancedMesh(g, mat(n, OWN[name] ?? 'prop'), 1); q.instanceMatrix = this.im; q.count = 0; q.visible = false; q.frustumCulled = false; q.castShadow = shadow && n !== 'glow'; q.receiveShadow = n === 'solid' && name in OWN; q.onBeforeShadow = () => { q.count = F.k; }; q.onAfterShadow = () => { q.count = F.n; }; parent.add(q); return q; });
  }
  clear() { this.n = this.k = 0; this.rest = []; }
  room(n) { if (n <= this.max) return; while (this.max < n) this.max *= 2; const a = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 16), 16); a.array.set(this.im.array); for (const q of this.m) q.dispose(); this.im = a; for (const q of this.m) q.instanceMatrix = a; }
  copy(M, i) { this.room(this.n + 1); const a = this.im.array, o = this.n++ * 16; for (let q = 0, p = i * 16; q < 16; q++) a[o + q] = M[p + q]; }
  // what of this chunk is needed
  pick(M, B, view) { for (let i = 0, q = 0; q < B.length; i++, q += 4) { const v = view ? view.see(B[q], B[q + 1], B[q + 2], B[q + 3], this.casts) : 2; if (v === 2) this.copy(M, i); else if (v) this.rest.push(M, i); } }
  done() { this.k = this.n; const L = this.rest; for (let i = 0; i < L.length; i += 2) this.copy(L[i], L[i + 1]); this.rest = null; this.im.needsUpdate = true; for (const q of this.m) { q.count = this.n; q.visible = this.n > 0; } }
  free() { for (const q of this.m) { q.removeFromParent(); q.dispose(); } }
}

const M4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3();
// the last Haven: where the bowl for the fire and the lighthouse stand
export const BOWL = 82, TOWER = 92;
export class World {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.g = new THREE.Group(); scene.add(this.g); this.fields = {}; this.chunks = new Map(); this.view = new View(); this.all = false; this.o = new THREE.Object3D();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uA: { value: C('#4a8fd0') }, uB: { value: C('#ffffff') }, uS: { value: C('#ffffff') }, uD: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 0 }, uN: { value: 0 }, uDusk: { value: 0 }, uNear: { value: 0 }, uAur: { value: 0 }, uFair: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vP; uniform vec3 uA, uB, uS, uD; uniform float uT, uN, uDusk, uNear, uAur, uFair; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec3 d = normalize(vP); float y = max(0., d.y); vec3 c = mix(uB, uA, pow(clamp(y * 2.6, 0., 1.), .55)); float s = max(0., dot(d, normalize(uD))); c += uS * (pow(s, 7.) * .16 + pow(s, 420.) * 2.);
        vec2 q = d.xz / (y + .16) * 1.5 + vec2(uT * .012, 0.); float f = n(q) * .5 + n(q * 2.1 + 3.) * .27 + n(q * 4.3) * .15 + n(q * 8.7) * .08; float k = (1. - uAur) * smoothstep(.56, .8, f) * smoothstep(.0, .12, y); c = mix(c, mix(uB, vec3(1.), .5 - uN * .5) * (1. - uN * .55), k * .72);
        if (uN > .5) { vec2 g = floor(d.xz / (y + .3) * 90.); float a = h(g); c += step(.9965, a) * smoothstep(.08, .4, y) * (1. - k) * .8; }
        if (uAur > 0.) for (int i = 0; i < 3; i++) { float j = float(i), b = .07 + j * .06 + .035 * sin(d.x * (3.1 + j) + uT * .07 + j * 2.) + .03 * n(vec2(d.x * 5. + j * 9., uT * .05)), u = y - b, ray = .35 + .65 * n(vec2(d.x * (34. + j * 9.) + uT * .12, j * 5. + uT * .1)); float v = smoothstep(0., .012, u) * exp(-u * 10.) * ray * smoothstep(.15, .5, n(vec2(d.x * 2.2 + j * 4., uT * .03 + j))); c += uAur * v * mix(vec3(.12, .62, .16), vec3(.3, .1, .42), clamp(u * 7. - .1, 0., 1.)); }
        c = mix(c, vec3(.03, .015, .05), clamp(smoothstep(.25 + uNear * 2.2, -1. + uNear * 1.5, d.x) * max(uDusk, uNear), 0., .92)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky); this.far = new THREE.Group(); scene.add(this.far);
    this.sun = new THREE.DirectionalLight('#fff', 3); const c = this.sun.shadow; Object.assign(c.camera, { left: -34, right: 34, top: 24, bottom: -18, near: 1, far: 130 }); c.normalBias = .05; c.bias = -.0006; this.hemi = new THREE.HemisphereLight('#fff', '#888', 1); scene.add(this.sun, this.sun.target, this.hemi); this.setQuality(quality);
    this.gm = pixel(new THREE.MeshLambertMaterial({ vertexColors: true }), 'ground'); { const m = this.sky.material; m.fragmentShader = m.fragmentShader.replace('smoothstep(.56, .8, f)', 'smoothstep(.58 + uFair * .09, .61 + uFair * .09, f)').replace('* .72);', '* .85);').replace('y * 2.6', 'y * 4.2').replace('.5 - uN * .5', '.8 - uN * .8 + uFair * .5'); pixel(m, 'sky'); }
  }
  // a new leg: which world, what time of day, where bridges and tunnels are
  // more or less to draw, at any moment: the land is made anew
  setQuality(q) { this.q = q; this.sun.castShadow = q > 0; const c = this.sun.shadow; c.mapSize.setScalar(q > 1 ? 2048 : 1024); c.map?.dispose(); c.map = null; this.drop(); }
  start(leg, trainLen, from) {
    this.leg = leg; this.from = from; this.id = WORLDS[leg.world].id; this.L = LAND[this.id]; snow.value = this.L.snow || 0; this.rails = leg.events.some((e) => e.boss && !['chief', 'ape', 'dusk'].includes(e.boss)); this.r0 = hash(leg.seed, 'land') % 4000; this.shift = 0;
    for (const k in this.fields) this.fields[k].free(); this.fields = {}; this.drop(); if (this.fix) this.fix.removeFromParent(); this.g.add(this.fix = new THREE.Group()); this.things = [];
    this.pits = leg.events.filter((e) => e.t === 'bridge').map((e) => [e.s, e.s + e.len]); this.holes = leg.events.filter((e) => e.t === 'tunnel').map((e) => [e.s, e.s + e.len]); this.trainLen = trainLen;
    const n = this.n = count(leg), b = this.bad = clamp(n / (LAST - 1)), S = this.S = { ...SKY[leg.time % SKY.length] }, u = this.sky.material.uniforms, low = C(S.low); if (this.id === 'canyon' && !S.night) low.lerp(C('#ffc890'), .35); if (this.L.low && !S.night) low.lerp(C(this.L.low), .45); const aur = this.id === 'north' && S.night; u.uAur.value = aur ? 1 : 0; if (aur) low.set('#2f3f6e'); { low.lerp(C(S.night ? '#33283c' : '#8c8062'), b * .55); S.top = '#' + C(S.top).lerp(C(S.night ? '#0e0a1e' : '#4c4658'), b * .7).getHexString(); S.k *= 1 - .24 * b; S.amb *= 1 - .12 * b; mat('plant', 'prop').color.set('#ffffff').lerp(C('#a88a64'), clamp(b * 1.15)); } if (!S.night && !this.L.snow) { const q = stage(n).live; S.top = '#' + C(S.top).lerp(C('#0a90e0'), q * .85).getHexString(); this.blue = q; } else this.blue = 0; if (this.L.top && !S.night) { S.top = '#' + C(S.top).lerp(C(this.L.top), .8).getHexString(); low.lerp(C(this.L.low), .6); } else if (this.L.top) low.lerp(C('#8a3040'), .5); this.dawn = 0; this.lit = false; this.day = [C(S.top), low.clone()]; u.uA.value.set(S.top); u.uFair.value = this.blue; u.uB.value.copy(low).lerp(C('#1ea4ea'), this.blue * .9); u.uS.value.set(S.sun); u.uN.value = S.night ? 1 : 0; this.dir = new THREE.Vector3(.55, S.h, .62).normalize(); u.uD.value.set(.5, S.h * .55, -1).normalize();
    this.scene.fog = new THREE.Fog(low.clone().lerp(C(S.top), .12), 60 - 22 * b, 300 - 110 * b); this.sun.color.set(S.sun); this.sun.intensity = S.k; this.hemi.color.set(S.a); this.hemi.groundColor.set(S.b); this.hemi.intensity = S.amb;
    const field = (k, n, shadow) => { this.fields[k] ||= new Field(this.g, n, shadow); }; this.kinds = [...this.L.kinds.map((q) => [q[0], q[1] * less(n, q[0]), ...q.slice(2)]), ...signs(n, this.id)]; for (const [name] of this.kinds) field(name, name.startsWith('x_') ? name : this.id + '_' + name, !['grass', 'flowers', 'wheat'].includes(name));
    for (const n of ['track', 'ballast', 'tunnel', 'bridge', ...(this.rails ? ['bridge2'] : []), 'lamp', 'portal']) field(n, n, n !== 'ballast' && n !== 'track'); field('pole', this.id + '_pole', true);
    this.wm ||= pixel(new THREE.MeshLambertMaterial(), 'water'); this.wg ||= new THREE.PlaneGeometry(1, 260); this.wm.color.set(this.L.water); for (const w of this.waters || []) w.removeFromParent();
    this.waters = this.pits.map(([p, q]) => { const w = new THREE.Mesh(this.wg, this.wm); w.rotation.x = -Math.PI / 2; w.scale.x = q - p + 10; w.position.set((p + q) / 2, -13.4, -40); this.g.add(w); return w; });
    this.sea ||= (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 170), pixel(new THREE.MeshLambertMaterial(), 'water')); m.rotation.x = -Math.PI / 2; m.position.set(0, -4.6, -108); this.scene.add(m); return m; })(); this.sea.visible = !!this.L.sea; if (this.L.sea) this.sea.material.color.set(this.L.water);
    this.ridges(); this.station(leg.len);
  }
  // height of the ground
  h(s, z) {
    const n = (x, y, q) => noise3(x, y, q + this.r0 * .13), L = this.L; let y = -.32;
    if (z < -7) { const d = -z - 7, k = smooth(0, 26, d); y += k * (n(s * L.wave, z * L.wave, 1) * L.amp * (1 + d * .012) + d * .055) + smooth(0, 5, d) * n(s * .11, z * .11, 5) * .5; } else if (z > 6.4) y -= (Math.min(z, 20) - 6.4) * .13 - n(s * .13, z * .13, 5) * .3 * smooth(6.4, 9, z);
    if (L.sea) y = lerp(y, -8, smooth(-25, -36, z));
    for (const [a, b] of this.pits) { const k = smooth(a + 2, a + 11, s) * smooth(b - 2, b - 11, s); if (k > 0) y = lerp(y, -15 + n(s * .1, z * .1, 2) * 1.2, k) ; }
    for (const [a, b] of this.holes) { if (s < a - 14 || s > b + 14 || z > -2.4) continue; const k = smooth(a - 14, a + 1, s) * smooth(b + 14, b - 1, s); y += k * (z < -3.4 ? 1 : 0) * (9 * (this.tall ? TALL : 1) + n(s * .08, z * .08, 4) * 3.5 + Math.min(5, -z * .16)) * smooth(-70, -14, z); }
    if (z < -6) for (const [a, b] of this.flats) if (s > a - 12 && s < b + 12) y = lerp(y, -.32, smooth(a - 12, a, s) * smooth(b + 12, b, s) * smooth(-40, -20, z));
    return y;
  }
  chunk(i) {
    const Z = [44, 26, 16, 11, 8.4, 6.6, 3.2, 0, -2.4, -3.5, -5, -6.8, -8.6, -11, -14, -18, -23, -30, -38, -48, -60, -76, -96, -120], N = 16, L = this.L, P = [], Q = [], K = [], I = [], e = .6, cs = L.ground.map((q) => C(q).lerp(C(L.snow ? '#9a97a4' : '#6a5c48'), this.bad * (this.id === 'city' ? .85 : .6))), bank = C(L.bank), t = new THREE.Color(), rock = C(L.rock || (this.id === 'hills' ? '#8a8070' : '#b0623a'));
    for (let a = 0; a <= N; a++) for (const z of Z) {
      const s = (i + a / N) * CH, y = this.h(s, z); P.push(s, y, z); const dx = this.h(s + e, z) - y, dz = this.h(s, z + (z > -3.5 || z < -5 ? e : -e)) - y, l = Math.hypot(dx, e, dz); Q.push(-dx / l, e / l, -dz / l);
      const m = noise3(s * .05, z * .07, 9) + .5, m2 = noise3(s * .21, z * .21, 3); t.copy(cs[0]).lerp(cs[1], clamp(m * 1.3)).lerp(cs[2], clamp(m2 * 1.4)).lerp(cs[3], clamp(noise3(s * .03, z * .03, 21) * 1.6)); const st = clamp((Math.hypot(dx, dz) / e - .55) * 1.8); t.lerp(rock, st); if (Math.abs(z) < 6.7 && z > -6.9) t.lerp(bank, .62); if (y < -10) t.lerp(rock, .7); K.push(t.r, t.g, t.b);
    }
    const w = Z.length; for (let a = 0; a < N; a++) for (let b = 0; b < w - 1; b++) { const p = a * w + b, q = p + w; I.push(p, q, p + 1, q, q + 1, p + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const m = new THREE.Mesh(g, this.gm); m.receiveShadow = true; this.g.add(m);
    // scenery of this piece
    const r = rng(hash(this.r0, i)), put = [], near = (s, z, d) => this.holes.concat(this.pits).some(([a, b]) => s > a - d && s < b + d) || (z < -4 && this.flats.some(([a, b]) => s > a - 4 && s < b + 4));
    for (const [name, n, z0, z1, k0, k1] of this.kinds) { if (!n) continue; let c = Math.floor(n * (this.q ? 1 : .6) + r()); while (c-- > 0) { const s = (i + r()) * CH, u = r(), z = z0 + (z1 - z0) * (z0 < -10 ? u : u * u), k = k0 + r() * k1, yaw = FRONT.includes(name) ? (r() - .5) * .8 : r() * 6.28, big = BIG.includes(name); if (near(s, z, big ? 22 : z > 0 ? 3 : 10)) continue; const y = this.h(s, z); put.push([name, s, y - (big ? .7 * k : .06), z, yaw, k]); if (name === 'mill') put.push(['sail', s, y, z, yaw, k]); } }
    if ((this.id === 'hills' || this.id === 'city') && r() < .6) { const z = -9.5 - r() * 3, s0 = i * CH + r() * 14; for (let q = 0; q < 7; q++) if (!near(s0 + q * 3, z, 8)) put.push(['fence', s0 + q * 3, this.h(s0 + q * 3, z), z, 0, 1]); }
    if (this.id === 'hills' && r() < .3 * less(this.n, 'wheat')) { const s0 = i * CH + r() * 20, z0 = -16 - r() * 8; for (let q = 0; q < 90; q++) { const s = s0 + r() * 22, z = z0 - r() * 9; if (!near(s, z, 6)) put.push(['wheat', s, this.h(s, z), z, r() * 6, 1 + r() * .3]); } }
    for (let q = 0; q < 2; q++) { const s = (i + q / 2) * CH; if (!near(s, -7.6, 3)) put.push(['pole', s, this.h(s, -7.6), -7.6, 0, 1]); }
    // the track, bridges, tunnels, lamps
    const s0 = i * CH, s1 = s0 + CH, here = (s) => s >= s0 && s < s1; for (let s = Math.ceil(s0 / 10) * 10; s < s1; s += 10) { put.push(['track', s, 0, 0, 0, 1], ['track', s, -.06, 4.6, 0, 1]); if (!this.pits.some(([p, q]) => s + 5 > p && s - 5 < q)) put.push(['ballast', s, 0, 0, 0, 1]); if (this.rails) put.push(['track', s, -.03, -5.4, 0, 1]); }
    for (const [p, q] of this.pits) { for (let s = p; s < q; s += 10) if (here(s + 5)) { put.push(['bridge', s + 5, 0, 0, 0, 1]); if (this.rails) put.push(['bridge2', s + 5, 0, -5.4, 0, 1]); } for (const s of [p - 5, q + 5]) if (here(s)) put.push(['ballast', s, -.01, 0, 0, 1]); }
    const H = this.tall ? TALL : 1; for (const [p, q] of this.holes) { for (let s = p; s < q; s += 10) if (here(s + 5)) put.push(['tunnel', s + 5, 0, 0, 0, 1, H]); if (here(p)) put.push(['portal', p, 0, 0, 0, 1, H]); if (here(q)) put.push(['portal', q, 0, 0, Math.PI, 1, H]); }
    for (const [a, b, h] of this.flats) for (let s = a + 6; s < b; s += 19) if (here(s) && !(h !== undefined && s > h - 8 && s < h + HALL - 4)) put.push(['lamp', s, -.3, -4.6, 0, 1]);
    return this.pack(m, put);
  }
  // places and balls of all things of a chunk, sorted by kind
  pack(m, put) {
    const by = {}, o = this.o, k = { m, by: [], mills: [] }; for (const p of put) if (p[0] === 'sail') k.mills.push(this.sails(p)); else if (this.fields[p[0]]) (by[p[0]] ||= []).push(p);
    for (const n in by) { const L = by[n], b = this.fields[n].ball, M = new Float32Array(L.length * 16), B = new Float32Array(L.length * 4), c = new THREE.Vector3(); L.forEach(([, x, y, z, yaw, s, h = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.set(s, s * h, s); o.updateMatrix(); o.matrix.toArray(M, i * 16); c.copy(b.center).applyMatrix4(o.matrix).toArray(B, i * 4); B[i * 4 + 3] = b.radius * s * h; }); k.by.push([n, M, B]); } return k;
  }
  sails(p) { const m = model(this.id + '_sails', 'prop'); m.userData.at = [p[1], p[3]]; m.scale.setScalar(p[5]); m.position.set(p[1] - Math.sin(p[4]) * -2.3 * p[5], p[2] - .7 * p[5] + 6.9 * p[5], p[3] + Math.cos(p[4]) * 2.3 * p[5]); m.userData.off = m.position.x - p[1]; m.rotation.y = p[4]; m.rotation.order = 'YXZ'; this.g.add(m); return m; }
  // throws a chunk away, or all
  drop(i) { if (i === undefined) { for (const q of [...this.chunks.keys()]) this.drop(q); this.view.on = false; return; } const k = this.chunks.get(i); k.m.geometry.dispose(); k.m.removeFromParent(); for (const m of k.mills) m.removeFromParent(); this.chunks.delete(i); }
  // chooses what is drawn. Runs before every picture; the choice is kept as long as the picture stays inside its edge
  update(D, cam) {
    this.g.position.x = -D; const V = this.view, F = this.fields; if (V.holds(cam, D)) { const n = this.last + 1; if (!this.chunks.has(n)) this.chunks.set(n, this.chunk(n)); return; }     // the next chunk is ready long before it is seen
    V.take(cam, this.dir, this.pits.length ? -17 : -7); const more = this.all ? 3 : 0, a = Math.floor((V.min - WIDE) / CH) - more, b = this.last = Math.floor((V.max + WIDE) / CH) + more; for (let i = a; i <= b; i++) if (!this.chunks.has(i)) this.chunks.set(i, this.chunk(i));
    for (const i of [...this.chunks.keys()]) if (i < a - 1 || i > b + 2) this.drop(i);
    for (const k in F) F[k].clear(); for (const [i, k] of this.chunks) if (i >= a && i <= b) for (const [n, M, B] of k.by) F[n].pick(M, B, this.all ? null : V); for (const k in F) F[k].done();
  }
  // far hills that hardly move
  ridges() {
    for (const m of [...this.far.children]) { m.geometry.dispose(); m.removeFromParent(); }
    const cy = this.id === 'canyon', no = this.id === 'north', as = this.id === 'ash', ci = this.id === 'city'; [[-150, .16, 20], [-205, .08, 32]].forEach(([z, k, H], j) => {
      const P = [], I = [], per = 640, n = 160; for (let i = 0; i <= n * 2; i++) { const x = i / n * per, a = (x % per) / per * 6.283, w = noise3(Math.cos(a) * 3 + j * 9, Math.sin(a) * 3, j + this.r0) + .5, w2 = noise3(Math.cos(a) * 11, Math.sin(a) * 11, j + 7); let y = ci ? H * (.12 + ((hash(this.r0, j, (i % n) >> 2) % 100) / 100) ** 1.6 * (.75 + j * .1) + ((i % n) % 4 === 1 ? .06 : 0)) : cy ? H * (smooth(.42, .5, w) * .8 + smooth(.62, .66, w) * .5 + .15 + w2 * .08) : no ? H * (.1 + Math.max(0, w) ** 1.6 * 1.7 + (.5 - Math.abs(w2)) * .5 * w + noise3(Math.cos(a) * 30, Math.sin(a) * 30, j) * .12) : as ? (j ? H * 1.2 * Math.max(0, 1 - Math.abs((x % per) - 330) / 95) ** 1.3 : H * Math.max(0, w - .5) * .9 - 6) : H * (w * 1.1 + w2 * .3); if (as && j) y = Math.min(y, H + w2 * 2) - 5; P.push(x - per, y, 0, x - per, -30, 0); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const c = C(this.L.far[j]).lerp(C(j ? '#7cc48c' : '#4f9a58'), this.blue * .8).lerp(this.scene.fog.color, as ? .05 : (.35 + j * .25) * .3); if (this.S.night) c.multiplyScalar(.5); const m = new THREE.Mesh(g, pixel(new THREE.MeshBasicMaterial({ color: c, fog: false }), 'far')); m.position.z = z; m.userData = { k, per }; m.frustumCulled = false; this.far.add(m);
      if (as && j) this.lava(H, k, per);
    });
  }
  // the glowing streams on the volcano
  lava(H, k, per) {
    const P = [], I = [], strip = (L) => L.forEach(([x, y, w], i) => { const n = P.length / 3; P.push(x - w, y, 0, x + w, y, 0); if (i) I.push(n - 2, n - 1, n, n, n - 1, n + 1); }), top = H - 5;
    for (const o of [330 - per, 330]) { strip([[o, top + 1.5, 9], [o, top - .6, 9.5]]); strip([[o - 3, top, 1.5], [o - 6, top - 6, 1.1], [o - 5, top - 10, .9], [o - 11, top - 17, .5]]); strip([[o + 4, top, 1.4], [o + 6, top - 5, 1], [o + 12, top - 11, .8], [o + 13, top - 16, .5]]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, pixel(new THREE.MeshBasicMaterial({ color: '#ff7a2a', fog: false, side: THREE.DoubleSide }), 'far')); m.position.z = -203; m.userData = { k, per }; m.frustumCulled = false; this.far.add(m);
  }
  // the lamp of the lighthouse
  shine(on) { this.lit = on; if (this.lamp) this.lamp.visible = this.ray.visible = on; }
  beam(t) { if (!this.ray) return; const a = t * .9; const c = Math.cos(a); this.ray.scale.set(Math.sign(c) * 1.3, 1.2 - .7 * Math.abs(c), 1); this.ray.material.opacity = .4 * clamp(Math.abs(c) * 2.2 - .5); }
  // the station at s (or the Haven)
  station(s) {
    this.fix.traverse((o) => { if (o.isMesh) o.geometry.dispose(); if (o.userData.text) { o.material.map.dispose(); o.material.dispose(); } }); this.fix.clear(); this.lamp = this.ray = null; this.fires = []; this.flats = [[s - 26, s + LOOT + 38, s]]; this.st = s; this.sig = null; const g = new THREE.Group(), put = (n, x, z, y = -.3, yaw = 0, k = 1) => { const m = model(n, n === 'gate' || n === 'wall' || n === 'paving' || n === 'mark' || /_(a|b|end)$/.test(n) ? '' : 'prop'); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(k); if (n === 'gate' && this.tall) m.scale.y *= TALL; g.add(m); return m; };
    if (this.leg.haven) { this.flats = [[s - 30, s + 130]]; for (let x = 0; x < 11; x++) put('paving', s + 5 + x * 10, 0); put('gate', s - 10, 0); for (let i = 0; i < (this.L.sea ? 2 : 12); i++) put('wall', s - 12 - (i % 2) * .2, -8.6 - i * 10.7, -.3, Math.PI / 2 * 1); put('hall', s + 34, -13.5); put('watertower', s + 60, -8.4); put('coalshed', s + 73, -9); if (this.L.sea) this.coast(put, s); else put('station', s + 98, -14); for (const x of this.L.sea ? [] : [4, 16, 52]) put(this.id + '_' + ({ hills: 'farm', canyon: 'saloon', north: 'cabin', city: 'shop' })[this.id], s + x, -27 - x % 7, -.4, (x % 3 - 1) * .2, 1.1); if (this.id === 'hills') put('hills_mill', s + 78, -30, -.4, 0, 1.6); else if (this.id === 'north') { put('north_cabin', s + 80, -26, -.4, .2, 1.3); put('north_snowman', s + 55, -5.4); put('north_logs', s + 24, -6.4); } else if (this.id === 'city') { put('city_glasshouse', s + 80, -25, -.4, 0, 1.25); put('city_statue', s + 24, -7.4); put('city_bush', s + 50, -6); } else if (this.id === 'canyon') put('canyon_mine', s + 80, -26, -.4, 0, 1.3); }
    else {
      const n = this.n + 1; this.hall(put, s, n); put('sign', s - 14, -6.4); put('watertower', s + 94, -8.6); put('coalshed', s + 104, -9.4);
      if (n > 5) { put(n > 9 || n % 2 ? 'x_cottage_burnt' : 'x_cottage_old', s - 21, -16, -.3, .15, 1.1); put(n > 12 ? 'x_wreck' : 'x_cart', s + 100, -14, -.3, .1); if (n > 9) put('x_stakes', s - 12, -9); if (n > 12) put('x_graves', s - 27, -9); }
      else if (this.id === 'canyon') put('canyon_saloon', s - 22, -16, -.3, .15); else if (this.id === 'north') { put('north_cabin', s - 21, -17, -.3, .2, 1.1); put('north_logs', s + 100, -15); } else if (this.id === 'city') { put('city_shop', s - 21, -17, -.3, .15, 1.05); put('city_bus', s + 100, -16, -.3, .1); } else if (this.id === 'ash') { put('ash_hut', s - 21, -15, -.3, .15); put('ash_whale', s + 102, -15, -.3, .1); } else put('hills_barn', s - 21, -19, -.3, .2);
    }
    if (this.from) { const f = this.from.s - this.shift; this.flats.push([f - 26, f + LOOT + 24, f]); this.hall(put, f, this.n); put('sign', f - 14, -6.4); }
    if (this.id === 'north') for (const x of this.leg.haven ? [30, 62, 96] : [20, 50]) { put('north_brazier', s + x, 1.98); this.fires.push(s + x); }
    // every house on its own, drawn from its own front; walls and gates in one piece
    const w0 = {}; for (const c of [...g.children]) { let own = 0; c.traverse((q) => { if (q.isMesh && q.material.defines?.SPRITE !== undefined) own = 1; }); if (!own) { (w0[Math.floor(c.position.x / 30)] ||= new THREE.Group()).add(c); continue; } const p = c.position.clone(); c.position.set(0, 0, 0); c.removeFromParent(); const m = merge(c); m.traverse((q) => { q.receiveShadow = false; }); m.position.copy(p); this.fix.add(m); } for (const q in w0) this.fix.add(merge(w0[q]));      // in pieces, so that only what is in the picture is drawn
    // the name of the place on its boards
    if (this.leg.haven) { if (!this.L.sea) this.fix.add(board(this.leg.name, 3.5, .74, s + 98, 4, -10.72, [s + 98, -14])); } else this.names(this.leg.name, s); if (this.from) this.names(this.from.name, this.from.s - this.shift);
    if (!this.leg.haven && this.id === 'canyon') this.n < 5 && this.fix.add(board('SALOON', 4.9, 1, s - 21.5, 5.1, -12.7, [s - 22, -16], .15));
  }
  coast(put, s) {
    put('ash_lighthouse', s + TOWER, -9); put('ash_bowl', s + BOWL, LANES.spot); put('ash_hut', s + 14, -15, -.3, .1, 1.1); put('ash_basalt1', s + 101, -14, -.3, 0, 1.2); put('ash_lifeboat', s + 22, -6.4, -.3, .2, 1.3); put('ash_anchor', s + 107, -7);
    const l = this.lamp = merge(model('ash_lamp', 'prop')); l.position.set(s + TOWER, -.3, -9); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .7, 0, 0, -.7, 0, 75, -11, 0, 75, 13, 0, 0, .7, 0, 0, -.7, 0, -75, -11, 0, -75, 13, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
    const r = this.ray = new THREE.Mesh(g, pixel(new THREE.MeshBasicMaterial({ color: '#fee7a0', transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false, fog: false }), 'ring')); r.position.set(s + TOWER, 17.9, -9.5); r.frustumCulled = false; this.fix.add(l, r); this.shine(this.lit);
  }
  // the hall that the train drives through: nine pieces and an arch at both ends
  hall(put, s, n) { const id = this.id, r = rng(hash(this.leg.seed >>> 3, 'layers', n)); for (let i = 0; i < HALL / 10; i++) { const q = layer(n, r()); if (q) put(`x_${q}_${i % 4 === 2 ? 'b' : 'a'}`, s - 1 + i * 10, 0); } for (let i = 0; i < HALL / 10; i++) { put(`${id}_${i % 4 === 2 ? 'b' : 'a'}`, s - 1 + i * 10, 0); put('paving', s - 1 + i * 10, 0); } put(id + '_end', s - 6.4, 0); put(id + '_end', s + HALL - 5.6, 0); put('mark', s + MARK + NOSE, 0); }
  names(N, s) { for (const x of [19, 59]) this.fix.add(board(N, 5, 1.1, s + x, 6.0, -6.7, [s + x, -6.7])); this.fix.add(board(N, 3.5, .8, s - 14, 1.9, -6.25, [s - 14, -6.4])); }
  // the signal at the end mark: red while the train rolls through, green when it goes fast
  signal(go) { if (!this.sig) { const s = this.st + MARK + NOSE; this.sig = ['sigred', 'siggreen'].map((n) => { const m = merge(model(n, 'prop')); m.position.set(s, -.3, -2.3); this.fix.add(m); return m; }); } this.sig[0].visible = !go; this.sig[1].visible = go; }
  // the sun comes up after the lamp is lit
  rise(k) { const u = this.sky.material.uniforms, a = C('#4a7ac0'), b = C('#ffb45a'); u.uA.value.copy(this.day[0]).lerp(a, k); u.uB.value.copy(this.day[1]).lerp(b, k); u.uN.value = this.S.night ? 1 - k : 0; u.uS.value.set('#ffd890'); this.scene.fog.color.copy(u.uB.value); this.sun.color.set(this.S.sun).lerp(C('#ffd8a0'), k); this.hemi.color.set(this.S.a).lerp(C('#e8c8c0'), k); this.S.k = Math.max(this.S.k, 3 * k); this.sea?.material.color.set(this.L.water).lerp(C('#5a88b0'), k); }
  // moves the station further away (while a boss fight lasts)
  push(d) { this.shift += d; this.fix.position.x = this.shift; }
  settle() { if (!this.shift) return; const s = this.st + this.shift; this.shift = 0; this.fix.position.x = 0; this.station(s); this.drop(); }
  // the shadow picture moves in whole steps of its own grid, or the edges of all shadows would crawl when the camera moves
  lock() {
    const { sun } = this, c = sun.shadow.camera, n = sun.shadow.mapSize.x; M4.lookAt(sun.position, sun.target.position, sun.up); X.setFromMatrixColumn(M4, 0); Y.setFromMatrixColumn(M4, 1); const p = sun.target.position, tx = (c.right - c.left) / n, ty = (c.top - c.bottom) / n, a = p.dot(X), b = p.dot(Y);
    X.multiplyScalar(Math.round(a / tx) * tx - a).add(Y.multiplyScalar(Math.round(b / ty) * ty - b)); p.add(X); sun.position.add(X);
  }
  frame(dt, t, D, cam, camX, gap, inTunnel, near = 0, lit = 0) {
    this.update(D, cam); this.sky.position.set(camX, 0, 0); this.sky.material.uniforms.uT.value = t; this.sky.material.uniforms.uDusk.value = clamp(1.15 - gap / 330, .1, 1) * (1 - (this.dawn || 0)); if (this.sea) this.sea.position.x = camX; if (this.dawn) this.rise(this.dawn); this.sky.material.uniforms.uNear.value = near * (1 - lit * .6); for (const k of this.chunks.values()) for (const m of k.mills) { m.rotation.z = -Math.floor(t * 12) / 24; const [s, z] = m.userData.at, c = cam.position, q = (c.z - m.position.z) / (c.z - z); m.position.x = c.x + D + (s - D - c.x) * q + m.userData.off; }
    for (const m of this.far.children) m.position.x = camX - ((D + camX) * m.userData.k) % m.userData.per + m.userData.per * .5 - 60; this.dark = lerp(this.dark || 0, inTunnel, 1 - Math.exp(-dt * 4)); const w = 1 - this.dark * .72 + lit * .6; this.sun.intensity = this.S.k * w; this.hemi.intensity = this.S.amb * (1 - this.dark * .5) + lit * .3; this.storm = Math.round(near * (1 - lit) * 8) / 8 * 1.45;
    this.sun.target.position.set(camX, 2, 0); this.sun.position.copy(this.dir).multiplyScalar(60).add(this.sun.target.position); this.lock(); this.sun.target.updateMatrixWorld();
  }
}
