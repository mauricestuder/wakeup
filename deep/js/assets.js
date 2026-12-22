// Loads the Blender models (deep/models/*.glb) and gives out copies with the underwater materials.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { mat } from './water.js';

const NAMES = ['sub', 'base', 'wreck', 'plants', 'rocks', 'items', 'sealife', 'angler'];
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
export const has = (n) => !!src[n];
