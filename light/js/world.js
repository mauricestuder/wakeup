// Builds the shore: ground, sea, sky, plants, things people left behind, materials to pick up, and what you bump into.
import * as THREE from 'three';
import { height, steep, roadX, SIZE, HOME, POSTS, PLACES, NODES, CRATES } from './map.js';
import { model, parts, merge } from './assets.js';
import { mat, halo, makeSky, makeSea, makeMotes } from './fog.js';
import { rng, noise3, clamp, lerp, smooth } from './noise.js';
import { FINDS } from './story.js';
import { S } from './state.js';
import { REGROW } from './data.js';

const CH = 64, ST = 2, CELL = 48;
const V = new THREE.Vector3();
export const gone = (n) => n.k ? S.trips - (S.taken[n.id] ?? -99) < REGROW : !!S.crates[n.id];

export class World {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.chunks = []; this.cells = []; this.grid = new Map(); this.big = []; this.jetty = [];
    this.sky = makeSky(scene); this.sea = makeSea(scene, height, SIZE); this.motes = makeMotes(scene, quality ? 260 : 110);
    this.ground(); this.places(); this.plants(); this.things();
  }
  // ---- ground
  ground() {
    const m = mat('terrain'), n = CH / ST, c = [new THREE.Color('#8a7c62'), new THREE.Color('#6b6a48'), new THREE.Color('#4c5038'), new THREE.Color('#55575a'), new THREE.Color('#6e5c44')], t = new THREE.Color(), nm = V;
    for (let z = SIZE.z0; z < SIZE.z1; z += CH) for (let x = SIZE.x0; x < SIZE.x1; x += CH) {
      const P = [], N = [], C = [], I = []; let top = -9, low = 99;
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const X = x + i * ST, Z = z + j * ST, h = height(X, Z); top = Math.max(top, h); low = Math.min(low, h); P.push(X, h, Z);
        nm.set(height(X - .8, Z) - height(X + .8, Z), 1.6, height(X, Z - .8) - height(X, Z + .8)).normalize(); N.push(nm.x, nm.y, nm.z);
        const a = noise3(X * .07, Z * .07, 6), b = noise3(X * .23, Z * .23, 3); t.copy(c[0]).lerp(c[1], smooth(1.1, 2.2, h + a)).lerp(c[2], smooth(1.8, 3.6, h + a * 2 + b)).lerp(c[4], smooth(.12, .4, b) * .6);
        let path = 1; for (const q of PATH) path = Math.min(path, seg(X, Z, q) / 1.7); t.lerp(c[4], (1 - smooth(.35, 1, path + b * .5)) * .85); t.lerp(c[3], smooth(.8, .6, nm.y)); C.push(t.r, t.g, t.b);
      }
      if (top < -4.5) continue;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; I.push(a, d, b, b, d, e); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
      const o = new THREE.Mesh(g, m); o.receiveShadow = true; this.scene.add(o); this.chunks.push({ o, x: x + CH / 2, z: z + CH / 2 });
    }
  }
  // ---- walls and round things. y: only for people below that height
  hit(c) { const R = c.r ?? Math.hypot(c.hw, c.hd); for (let i = Math.floor((c.x - R - 1) / 16); i <= Math.floor((c.x + R + 1) / 16); i++) for (let j = Math.floor((c.z - R - 1) / 16); j <= Math.floor((c.z + R + 1) / 16); j++) { const k = i + ',' + j; this.grid.has(k) ? this.grid.get(k).push(c) : this.grid.set(k, [c]); } return c; }
  box(p, dx, dz, hw, hd) { const c = Math.cos(p.r), s = Math.sin(p.r); return this.hit({ x: p.x + dx * c + dz * s, z: p.z - dx * s + dz * c, hw, hd, a: p.r }); }
  put(name, x, z, r = 0, y = 0, s = 1, opt) { const o = model(name, opt); o.position.set(x, height(x, z) + y, z); o.rotation.y = r; o.scale.setScalar(s); return o; }
  add(o, x, z, small) { this.scene.add(o); this.big.push({ o, x, z, small }); return o; }
  places() {
    const P = PLACES, st = (n, k, y, rx = 0, rz = 0) => { const p = P[k], o = this.put(n, p.x, p.z, p.r, y); o.rotation.order = 'YXZ'; o.rotation.x = rx; o.rotation.z = rz; const g = new THREE.Group(); g.add(o); return this.add(merge(g), p.x, p.z); };
    st('wreck_bow', 'bow', -1.2, .07, .34); st('wreck_stern', 'stern', -1.4, -.1, -.3); st('rowboat', 'rowboat', -.05, .03, .08); st('hut', 'hut', .06); st('shed', 'shed', .06); st('seat', 'seat', 0);
    for (const [k, l] of [['bow', [-3, -5.5, -8, -10.5]], ['stern', [3, 5.5, 8, 10.5]]]) for (const d of l) { const p = P[k]; this.hit({ x: p.x + d * Math.sin(p.r), z: p.z + d * Math.cos(p.r), r: 2.5 - Math.abs(d) * .1 }); }
    this.hit({ x: P.rowboat.x, z: P.rowboat.z, r: 1.15 }); this.box(P.seat, 0, 0, .95, .35); this.box(P.seat, 1.5, 0, .12, .12);
    this.doors = [];
    for (const [k, L, W] of [['hut', 5.6, 4.4], ['shed', 3.8, 3]]) {
      const p = P[k], w = (L - 1.1) / 4; this.box(p, 0, -W / 2, L / 2, .12); for (const s of [-1, 1]) { this.box(p, s * L / 2, 0, .12, W / 2); this.box(p, s * (.55 + w), W / 2, w, .12); }
      const c = Math.cos(p.r), s = Math.sin(p.r), dx = -.52, dz = W / 2, o = new THREE.Group(), d = model('door'); d.position.x = .52; o.add(d); o.position.set(p.x + dx * c + dz * s, height(p.x, p.z) + .08, p.z - dx * s + dz * c); o.rotation.y = p.r; this.add(o, p.x, p.z);
      this.doors.push({ id: k, o, r: p.r, x: p.x + dz * s, z: p.z + dz * c, y: o.position.y + 1.1, wall: this.box(p, 0, W / 2, .55, .12), open: 0 });
    }
    this.box(P.hut, .9, -.5, .8, .5); this.box(P.hut, -1.7, -1.5, .95, .45); this.box(P.shed, -.7, -1.2, .75, .25);
    const J = new THREE.Group(); for (let i = 0; i < 4; i++) { const o = model('jetty'); o.position.set(P.jetty.x, -.2, P.jetty.z + i * 5); J.add(o); } this.add(merge(J), P.jetty.x, P.jetty.z + 8); this.jetty = [P.jetty.x - 1.05, P.jetty.x + 1.05, P.jetty.z - 2.6, P.jetty.z + 17.4, .84];
    const misc = new THREE.Group(), M = (n, x, z, r, y = 0, s = 1) => misc.add(this.put(n, x, z, r, y, s));
    const nx = P.jetty.x - 4.5, nz = P.jetty.z - 11.5; M('nets', nx, nz, .3); this.hit({ x: nx, z: nz, hw: 1.7, hd: .3, a: .3 }); M('nets', nx - 5, nz + 1.5, -.2); this.hit({ x: nx - 5, z: nz + 1.5, hw: 1.7, hd: .3, a: -.2 });
    M('sign', 152, -44, .5); M('sign', 9, 13, -.3); M('trunk', -34, 40, .4); M('trunk', 34, 41, -.5); M('trunk', -120, 38, 1.1); M('trunk', 128, 40, .2); M('buoy', -20, 47, 0, .1); M('buoy', 120, 47, 1, 0); M('buoy', 172, 40, 2, .1);
    for (const [x, z, r] of [[13, 8, .5], [16.5, 5.6, .7], [-12, 9, -.6], [142, 0, .9], [145, -4, .3], [-94, -40, -.8], [-108, -40, .5], [153, -60, 1.5], [176, -60, 1.5], [153, -65, 1.5]]) { M('fence', x, z, r); this.hit({ x, z, hw: 2.05, hd: .12, a: r }); }
    const parts_ = {}; for (const c of misc.children) { const k = Math.round(c.position.x / 60); (parts_[k] ||= new THREE.Group()).attach(c.clone()); } for (const k in parts_) this.add(merge(parts_[k]), k * 60, 0);
    // the village, only a shadow behind the flooded road
    const v = new THREE.Group(), H = (n, x, z, r, y = -1) => { const o = model(n); o.position.set(x, y, z); o.rotation.y = r; v.add(o); };
    H('church', 172, -203, .1); H('house0', 150, -182, .5); H('house1', 185, -184, -.4); H('house0', 194, -199, -.9); H('house1', 142, -199, .8); H('house0', 160, -214, .1); H('house1', 180, -224, 0); this.village = merge(v); this.scene.add(this.village);
    for (const [x, z, s] of [[30, 96, 1], [-128, 88, .8], [60, 118, 1.3]]) { const o = model('stack'); o.position.set(x, -2, z); o.scale.setScalar(s); o.rotation.y = x; this.scene.add(o); this.big.push({ o, x, z }); }
  }
  // ---- plants and stones, many copies in one draw
  plants() {
    const r = rng(5), by = new Map(), D = new THREE.Object3D(); D.rotation.order = 'YXZ'; const no = [...Object.values(PLACES).map((p) => [p.x, p.z, p.flat || 3]), ...CRATES.map((c) => [c.x, c.z, 1.6]), ...NODES.map((n) => [n.x, n.z, 1.1]), ...POSTS.map((p) => [p.x, p.z, 1.2]), ...FINDS.filter((f) => !f.home).map((f) => [f.x, f.z, 1.2])];
    const free = (x, z, m) => Math.hypot(x, z) > 7.5 + m && !no.some((n) => Math.abs(n[0] - x) < 8 && Math.hypot(n[0] - x, n[1] - z) < n[2] + m) && Math.min(...PATH.map((q) => seg(x, z, q))) > .9 + m && Math.abs(x - roadX(z)) > (z < -60 ? 5 + m : 0);
    const put = (n, x, z, y, s, small, ry = r() * 6.28) => { const C = small ? CELL : CELL * 2, k = [n, Math.floor(x / C), Math.floor(z / C)].join(); if (!by.has(k)) by.set(k, { n, small, x: (Math.floor(x / C) + .5) * C, z: (Math.floor(z / C) + .5) * C, R: C * .71, m: [] }); D.position.set(x, y, z); D.rotation.set(0, ry, 0); D.scale.setScalar(s); D.updateMatrix(); by.get(k).m.push(D.matrix.clone()); };
    const N = this.q ? 1 : .55, kind = (x, z, n) => Math.abs(Math.floor(x / CELL / 2) + Math.floor(z / CELL / 2) * 2) % n; // one shape per area: fewer draw calls
    for (let i = 0; i < 9500 * N; i++) { const x = -212 + r() * 426, z = -112 + r() * 160, h = height(x, z); if (h < 1.1 || h > 9 || noise3(x * .06, z * .06, 11) < -.12 + r() * .25 || steep(x, z) > .9 || !free(x, z, 0)) continue; put(noise3(x * .05, z * .05, 21) > .2 && h < 3 ? 'reeds' : 'grass', x, z, h - .03, .8 + r() * .9, 1); }
    for (let i = 0; i < 500 * N; i++) { const x = -212 + r() * 426, z = 30 + r() * 30, h = height(x, z); if (h < -.15 || h > 1) continue; put(r() < .5 ? 'pebbles' : 'kelp', x, z, h, .7 + r() * .8, 1); }
    for (let i = 0; i < 420; i++) { const x = -210 + r() * 422, z = -104 + r() * 138, h = height(x, z); if (h < 1.3 || h > 8 || steep(x, z) > .7 || !free(x, z, .4)) continue; put('bush', x, z, h - .02, .8 + r() * .8, 1); }
    for (let i = 0; i < 210; i++) { const x = -212 + r() * 426, z = -106 + r() * 158, h = height(x, z), s = .35 + r() * r() * 1.7; if (h < -.6 || !free(x, z, s + .4)) continue; r(); put('rock' + (s < .7 ? 0 : kind(x, z, 4)), x, z, h - s * .25, s, s < .7 ? 1 : 0); if (s > .45) this.hit({ x, z, r: s * .95 }); }
    for (let i = 0; i < 46; i++) { const x = -205 + r() * 412, z = -100 + r() * 112, h = height(x, z); if (h < 1.6 || h > 8 || steep(x, z) > .6 || !free(x, z, 1.4)) continue; put('tree' + kind(x, z, 2), x, z, h - .1, .8 + r() * .5, 0); this.hit({ x, z, r: .32 }); }
    for (const c of by.values()) for (const [g, m] of parts(c.n)) { const o = new THREE.InstancedMesh(g, m, c.m.length); c.m.forEach((q, i) => o.setMatrixAt(i, q)); o.computeBoundingSphere(); o.castShadow = !c.small; o.receiveShadow = true; this.scene.add(o); this.cells.push({ o, x: c.x, z: c.z, R: c.R, small: c.small }); }
  }
  // ---- what you can use
  things() {
    this.nodes = NODES.map((n) => { const o = model(n.k, { glow: 1 }); o.position.set(n.x, n.y - .02, n.z); o.rotation.y = n.a; o.scale.setScalar(1.15); const h = halo('#ffdca0', .5); h.position.y = .25; o.add(h); this.scene.add(o); return { ...n, o, h }; });
    this.crates = CRATES.map((c) => { const g = new THREE.Group(), a = model('crate0'), b = model('crate1'); g.add(a, b); const y = height(c.x, c.z); g.position.set(c.x, y, c.z); g.rotation.y = c.x; this.scene.add(g); this.hit({ x: c.x, z: c.z, r: .55 }); return { ...c, y, o: g, a, b }; });
    this.posts = POSTS.map((p) => { const o = this.put('post', p.x, p.z, Math.atan2(-p.x, -p.z)), g = model('postglow', { glow: 2.4 }), h = halo('#ffb45a', 5); h.position.set(0, 2.32, .6); g.add(h); o.add(g); this.scene.add(o); this.hit({ x: p.x, z: p.z, r: .25 }); return { ...p, y: o.position.y, o, g, h }; });
    this.papers = FINDS.filter((f) => f.paper).map((f) => { const o = this.put('paper', f.x, f.z, .4); this.scene.add(o); return o; });
    const w = FINDS.find((f) => f.id === 'dress'), G = new THREE.Group(); for (let i = 0; i < 40; i++) { const o = model('stone'); const x = w.x + (i % 7) * .22 - .7, z = w.z + ((i / 7) | 0) * .26 - .7; o.position.set(x, height(x, z) + .03, z); o.rotation.y = i; o.scale.setScalar(.8); G.add(o); } this.add(merge(G), w.x, w.z, 1);
    this.under = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.MeshBasicMaterial({ color: '#0b1518', transparent: true, opacity: .85 })); this.under.scale.set(34, 7, 9); this.under.position.set(20, -12, 178); this.under.visible = false; this.scene.add(this.under);
  }
  floor(x, z) { const j = this.jetty; if (x > j[0] && x < j[1] && z > j[2] && z < j[3]) return j[4]; return height(x, z); }
  // pushes a round body out of walls. Returns true if it touched something
  push(p, R) {
    let t = false; const L = this.grid.get(Math.floor(p.x / 16) + ',' + Math.floor(p.z / 16));
    if (L) for (const c of L) {
      if (c.off) continue; let dx = p.x - c.x, dz = p.z - c.z;
      if (c.r !== undefined) { const d = Math.hypot(dx, dz), m = c.r + R; if (d < m) { const k = d > 1e-4 ? m / d : 0; p.x = c.x + dx * k; p.z = c.z + dz * k; t = true; } continue; }
      const C = Math.cos(c.a), Q = Math.sin(c.a), u = dx * C - dz * Q, v = dx * Q + dz * C, a = clamp(u, -c.hw, c.hw), b = clamp(v, -c.hd, c.hd); let ex = u - a, ez = v - b, d = Math.hypot(ex, ez); if (d >= R) continue;
      let nu, nv; if (d < 1e-5) { if (c.hw - Math.abs(u) < c.hd - Math.abs(v)) { nu = Math.sign(u || 1) * (c.hw + R); nv = v; } else { nu = u; nv = Math.sign(v || 1) * (c.hd + R); } } else { nu = a + ex / d * R; nv = b + ez / d * R; }
      p.x = c.x + nu * C + nv * Q; p.z = c.z - nu * Q + nv * C; t = true;
    }
    // the round wall of the lighthouse, with a door in the south
    const d = Math.hypot(p.x, p.z); if (d < HOME.out + R) { if (p.z > 0 && Math.abs(p.x) < 1 && d > HOME.wall - R - .25) p.x = clamp(p.x, -HOME.door + R, HOME.door - R); else if (d > HOME.wall - R) { const k = (d < 5.27 ? HOME.wall - R : HOME.out + R) / d; p.x *= k; p.z *= k; t = true; } }
    return t;
  }
  update(dt, t, p, open, cleared) {
    const far = cleared > .5 ? 260 : open + 34;
    for (const c of this.chunks) c.o.visible = Math.hypot(c.x - p.x, c.z - p.z) < far + 46;
    for (const c of this.cells) c.o.visible = Math.hypot(c.x - p.x, c.z - p.z) < (c.small ? Math.min(far, this.q ? 40 : 26) : Math.min(far, this.q ? 170 : 110)) + c.R;
    for (const b of this.big) b.o.visible = Math.hypot(b.x - p.x, b.z - p.z) < (b.small ? 30 : far + 40);
    this.village.visible = p.z < -60;
    for (const n of this.nodes) { const d = Math.hypot(n.x - p.x, n.z - p.z); n.o.visible = d < open + 16 && !gone(n); if (n.o.visible) n.h.material.opacity = smooth(open + 14, open * .7, d) * (.35 + .2 * Math.sin(t * 2.4 + n.x)) * smooth(.8, 2.5, d); }
    for (const c of this.crates) { const g = !!S.crates[c.id]; c.o.visible = Math.hypot(c.x - p.x, c.z - p.z) < far; c.a.visible = !g; c.b.visible = g; }
    for (const q of this.posts) { const d = Math.hypot(q.x - p.x, q.z - p.z), on = !!S.posts[q.id]; q.o.visible = d < far || (on && d < 95); q.g.visible = on; q.h.material.opacity = lerp(.85, .12, clamp(d / 95)) * (.94 + .06 * Math.sin(t * 7 + q.x)); }
    for (const d of this.doors) { const on = !!S.crates[d.id]; d.wall.off = on; d.open += ((on ? 1 : 0) - d.open) * Math.min(1, dt * 3); d.o.rotation.y = d.r + d.open * 1.9; }
  }
}
// footpaths between the places
export const PATH = [[0, 7, -20, 13], [-20, 13, -46, 13], [-46, 13, -108, 10], [-108, 10, -150, 20], [0, 7, 22, 13], [22, 13, 50, 10], [50, 10, 82, 38], [50, 10, 112, 0], [112, 0, 148, 11], [112, 0, 156, -46], [156, -46, 165, -92], [-46, 13, -62, -40], [-62, -40, -98, -43], [-62, -40, -14, -75]];
function seg(x, z, [a, b, c, d]) { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a - dx * t, z - b - dz * t); }
