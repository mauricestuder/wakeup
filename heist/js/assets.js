// Loads the Blender models (heist/models/*.glb), turns them into toon-shaded meshes with outlines,
// and hands out copies.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/utils/SkeletonUtils.js';

const NAMES = ['robber', 'guard', 'van', 'security', 'loot', 'props'];
export const lib = {};

export const gradientMap = (() => {
  const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

const toonCache = new Map();
export function toonMat(color, opts = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap, ...opts });
}
function toToon(m) {
  if (toonCache.has(m)) return toonCache.get(m);
  const t = new THREE.MeshToonMaterial({
    color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1),
    map: m.map || null,
    emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0, 0, 0),
    emissiveIntensity: m.emissiveIntensity ?? 1,
    transparent: m.transparent, opacity: m.opacity, depthWrite: m.transparent ? false : m.depthWrite,
    side: m.side, gradientMap,
  });
  t.name = m.name;
  toonCache.set(m, t);
  return t;
}

const outlineMats = {};
function outlineMat(th) {
  if (outlineMats[th]) return outlineMats[th];
  const m = new THREE.MeshBasicMaterial({ color: 0x15111c, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\n  transformed += normalize(normal) * ${th.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'outline' + th;
  return (outlineMats[th] = m);
}

// Toon materials, shadows, and an inverted-hull outline on every opaque mesh.
export function stylize(root, th = 0.022, shadows = true) {
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && !o.userData.outline) meshes.push(o); });
  for (const o of meshes) {
    o.material = Array.isArray(o.material) ? o.material.map(toToon) : toToon(o.material);
    o.castShadow = shadows && !o.material.transparent;
    o.receiveShadow = true;
    if (o.material.transparent || th <= 0) continue;
    let ol;
    if (o.isSkinnedMesh) {
      ol = new THREE.SkinnedMesh(o.geometry, outlineMat(th));
      ol.bind(o.skeleton, o.bindMatrix);
      ol.bindMode = o.bindMode;
      ol.frustumCulled = false;
      o.frustumCulled = false;
    } else {
      ol = new THREE.Mesh(o.geometry, outlineMat(th));
    }
    ol.userData.outline = true;
    o.add(ol);
  }
  return root;
}

export async function loadAll(onProgress) {
  const loader = new GLTFLoader();
  let done = 0;
  await Promise.all(NAMES.map(async (n) => {
    const g = await loader.loadAsync(`models/${n}.glb`);
    const lights = [];
    g.scene.traverse((o) => { if (o.isLight) lights.push(o); });
    lights.forEach((l) => l.parent.remove(l));
    lib[n] = g;
    onProgress && onProgress(++done / NAMES.length);
  }));
}

// A copy of one named object from a static model, wrapped in a group at the origin.
export function part(model, name, th = 0.022) {
  const src = lib[model].scene.getObjectByName(name);
  if (!src) throw new Error(`no ${name} in ${model}.glb`);
  const o = src.clone(true);
  o.position.set(0, 0, 0);
  const g = new THREE.Group();
  g.add(o);
  stylize(g, th);
  return g;
}

export function wholeModel(model, th = 0.022) {
  const g = lib[model].scene.clone(true);
  stylize(g, th);
  return g;
}

// Animated character (robber or guard).
export class Character {
  constructor(model) {
    this.root = new THREE.Group();
    this.model = SkeletonUtils.clone(lib[model].scene);
    stylize(this.model, 0.028);
    this.root.add(this.model);
    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const clip of lib[model].animations) this.actions[clip.name] = this.mixer.clipAction(clip);
    this.current = null;
    this.onceTimer = 0;
  }
  play(name, fade = 0.2, timeScale = 1) {
    const a = this.actions[name];
    if (!a) return;
    a.timeScale = timeScale;
    if (this.onceTimer > 0) return;
    if (this.current === a) return;
    a.setLoop(THREE.LoopRepeat, Infinity);
    a.reset().fadeIn(fade).play();
    if (this.current) this.current.fadeOut(fade);
    this.current = a;
  }
  // Play an animation once, blocking play() until it is done.
  once(name, fade = 0.12, timeScale = 1) {
    const a = this.actions[name];
    if (!a) return;
    a.setLoop(THREE.LoopOnce, 1);
    a.clampWhenFinished = true;
    a.timeScale = timeScale;
    a.reset().fadeIn(fade).play();
    if (this.current && this.current !== a) this.current.fadeOut(fade);
    this.current = a;
    this.onceTimer = a.getClip().duration / timeScale;
  }
  update(dt) {
    if (this.onceTimer > 0) this.onceTimer -= dt;
    this.mixer.update(dt);
  }
}
