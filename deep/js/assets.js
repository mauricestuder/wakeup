// Loads the Blender models (deep/models/*.glb) and gives out copies with the underwater materials.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { mat } from './water.js';

const NAMES = ['sub', 'base', 'wreck', 'plants', 'rocks', 'items', 'sealife', 'angler', 'ores', 'crew', 'rooms'];
const src = {};
export async function loadAll(onProgress) {
  const L = new GLTFLoader();
  let n = 0;
  await Promise.all(NAMES.map(async (f) => {
    const g = await L.loadAsync(`models/${f}.glb`);
    g.scene.updateMatrixWorld(true);
    for (const o of [...g.scene.children]) { o.position.set(0, 0, 0); src[o.name] = o; }
    onProgress(++n / NAMES.length);
  }));
}
const base = (m) => m.name.replace(/\.\d+$/, '');

// a copy; opt goes to the materials (movement). own: true gives it private materials (to change glow or phase)
let uid = 0;
export function model(name, opt = {}, own = false) {
  const g = src[name].clone(true), id = own ? ++uid : 0;
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.material = mat(base(o.material), own ? { ...opt, id } : opt);
    o.castShadow = !o.material.transparent && !['glow'].includes(o.material.name);
    o.receiveShadow = true;
  });
  return g;
}
// for instancing: list of [geometry in the model's space, material]
const pc = {};
export function parts(name) {
  if (pc[name]) return pc[name];
  const out = [];
  src[name].updateMatrixWorld(true);
  src[name].traverse((o) => { if (o.isMesh) out.push([o.geometry.clone().applyMatrix4(o.matrixWorld), mat(base(o.material)), base(o.material)]); });
  return (pc[name] = out);
}
// the same models for the dry inside of the base: no water, no fog, simple materials
const dry = new Map();
function dryMat(n, tint = '#ffffff') {
  const k = n + tint; if (dry.has(k)) return dry.get(k);
  const m = n === 'glow' || n === 'jelly' ? new THREE.MeshBasicMaterial({ vertexColors: true, color: tint })
    : n === 'glass' ? new THREE.MeshStandardMaterial({ color: '#c8f2ff', transparent: true, opacity: .15, roughness: .08, depthWrite: false })
      : new THREE.MeshStandardMaterial({ vertexColors: true, color: tint, roughness: { metal: .45, gold: .3, crystal: .2, skin: .6 }[n] ?? .72, metalness: { metal: .15, gold: .3 }[n] ?? 0, side: n === 'plant' ? THREE.DoubleSide : THREE.FrontSide });
  dry.set(k, m); return m;
}
export function dryModel(name, tint) {
  const g = src[name].clone(true);
  g.traverse((o) => { if (!o.isMesh) return; const n = base(o.material); o.material = dryMat(n, n === 'paint' ? tint : undefined); o.castShadow = !['glow', 'glass', 'jelly'].includes(n); o.receiveShadow = n !== 'glass'; });
  return g;
}
// everything that never moves becomes one mesh per material, so that a big base draws as fast as a small one
export function merge(group) {
  group.updateMatrixWorld(true); const by = new Map(), out = new THREE.Group(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  group.traverse((o) => { if (o.isMesh) { const k = o.material.uuid; by.has(k) ? by.get(k).push(o) : by.set(k, [o]); } });
  for (const L of by.values()) {
    let nv = 0, ni = 0; for (const o of L) { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni); let a = 0, b = 0;
    for (const o of L) {
      const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, ix = g.index, m = o.matrixWorld, flip = m.determinant() < 0; nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) { const j = (a + i) * 3; v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, j); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, j); C[j] = c.getX(i); C[j + 1] = c.getY(i); C[j + 2] = c.getZ(i); }
      for (let i = 0; i < ix.count; i += 3) { I[b + i] = a + ix.getX(i); I[b + i + 1] = a + ix.getX(i + (flip ? 2 : 1)); I[b + i + 2] = a + ix.getX(i + (flip ? 1 : 2)); } a += p.count; b += ix.count;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.Mesh(g, L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; out.add(m);
  }
  return out;
}
export const has = (n) => !!src[n];
