// Loads the Blender models (train/models/*.glb) and gives out copies.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { mat } from './mats.js';
import { pixel } from './look.js';

const src = {}, base = (m) => m.name.replace(/[._]?\d+$/, '');
const L = new GLTFLoader(), loaded = {};
const file = (f) => (loaded[f] ||= L.loadAsync(`models/${f}.glb`).then((g) => { g.scene.updateMatrixWorld(true); const pre = ['hills', 'canyon', 'north', 'city', 'ash'].includes(f) ? f + '_' : ''; for (const o of [...g.scene.children]) { o.position.set(0, 0, 0); src[pre + o.name] = o; } }));
export async function loadAll(names, onProgress = () => {}) { let n = 0; await Promise.all(names.map(async (f) => { await file(f); onProgress(++n / names.length); })); }
export const has = (n) => !!src[n];
export function model(name, own = 'thing') {
  if (!src[name]) throw new Error('no model ' + name);
  const g = src[name].clone(true); g.traverse((o) => { if (!o.isMesh) return; const n = base(o.material); o.material = mat(n, own); o.castShadow = n === 'solid' || n === 'plant'; o.receiveShadow = o.castShadow; }); return g;
}
// for instancing: list of [geometry in the model's space, material, name]
const pc = {};
export function parts(name) {
  if (pc[name]) return pc[name]; if (!src[name]) throw new Error('no model ' + name); const out = []; src[name].updateMatrixWorld(true); const inv = src[name].matrixWorld.clone().invert();
  src[name].traverse((o) => { if (o.isMesh) out.push([o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv), mat(base(o.material)), base(o.material)]); }); return (pc[name] = out);
}
// puts geometries (with matrices) together into one. rows: [geometry, matrix, bone]
function join(rows, skin) {
  let nv = 0, ni = 0; for (const [g] of rows) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 4), I = new Uint32Array(ni), SI = skin && new Uint16Array(nv * 4), SW = skin && new Float32Array(nv * 4), nm = new THREE.Matrix3(), v = new THREE.Vector3(); let a = 0, b = 0;
  for (const [g, m, bone] of rows) {
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, ix = g.index, flip = m.determinant() < 0; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { const j = (a + i) * 3, q = (a + i) * 4; v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, j); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, j); C[q] = c.getX(i); C[q + 1] = c.getY(i); C[q + 2] = c.getZ(i); C[q + 3] = c.itemSize > 3 ? c.getW(i) : 0; if (skin) { SI[q] = bone; SW[q] = 1; } }
    const cnt = ix ? ix.count : p.count, at = (i) => (ix ? ix.getX(i) : i); for (let i = 0; i < cnt; i += 3) { I[b + i] = a + at(i); I[b + i + 1] = a + at(i + (flip ? 2 : 1)); I[b + i + 2] = a + at(i + (flip ? 1 : 2)); } a += p.count; b += cnt;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
  if (skin) { g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4)); } return g;
}
// everything that never moves becomes one mesh per material
export function merge(group) {
  group.updateMatrixWorld(true); const by = new Map(), out = new THREE.Group();
  group.traverse((o) => { if (o.isMesh) { const k = o.material.uuid; by.has(k) ? by.get(k).push(o) : by.set(k, [o]); } });
  for (const L of by.values()) { const m = new THREE.Mesh(join(L.map((o) => [o.geometry, o.matrixWorld])), L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; out.add(m); } return out;
}
// the same, but made once: every copy shares the geometry. Small things are flat layers, so that nobody is ever half inside of them
export const FLAT = new Set('coal wood iron gears gold crate chest load bomb tnt keg rubble snowball ball bolt star wisp balloon claw pump hay ore fruitcactus icebox fishing drinks cart apples bucket warmlamp bananas ash_lifeboat ash_stove ash_oil ash_bowl ash_ember ash_duskhand'.split(' '));
const once = {}; export const made = (name) => (once[name] ||= merge(model(name, FLAT.has(name) ? 'flat' : 'thing'))).clone();
// a figure as one skinned mesh: every limb is a bone. rig.b.armL etc. are the joints
const rigs = {};
export function rig(name) {
  const R = rigs[name] ||= (() => {
    const s = src[name].clone(true); s.position.set(0, 0, 0); s.updateMatrixWorld(true); const bones = [], rows = [];
    const walk = (o, parent) => { for (const c of o.children) { if (c.isMesh) { if (parent >= 0) rows.push([c.geometry, c.matrixWorld, parent]); continue; } const id = bones.length; bones.push({ n: c.name.replace(/[._]?\d+$/, ''), p: c.position.clone(), parent }); walk(c, id); } };
    walk(s, -1); return { bones, geo: join(rows, true) };
  })();
  const bs = R.bones.map((q) => { const x = new THREE.Bone(); x.name = q.n; x.position.copy(q.p); return x; }), root = new THREE.Group(), b = {}; R.bones.forEach((q, i) => { (q.parent < 0 ? root : bs[q.parent]).add(bs[i]); b[q.n] = bs[i]; });
  const m = pixel(new THREE.MeshLambertMaterial({ vertexColors: true }), 'actor'); m.name = 'solid'; if (m.emissive) m.emissive.set('#000');
  const mesh = new THREE.SkinnedMesh(R.geo, m); root.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bs)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
  const rest = R.bones.map((q) => q.p); return { o: root, b, mesh, m, ph: Math.random() * 6, rest, bs };
}
export function dropRig(r) { r.o.removeFromParent(); r.m.dispose(); r.mesh.skeleton.dispose(); }
