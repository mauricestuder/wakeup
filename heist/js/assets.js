// Loads the Blender models (heist/models/*.glb), gives them realistic materials,
// and hands out copies.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../vendor/utils/SkeletonUtils.js';

const NAMES = ['robber', 'guard', 'van', 'security', 'loot', 'props'];
export const lib = {};

// Shared uniforms for the see-through cutout: walls and props near the line from the camera
// to the robber are dithered away so they never hide the player.
export const cutU = { uCutCam: { value: new THREE.Vector3() }, uCutTarget: { value: new THREE.Vector3() }, uCutOn: { value: 0 } };

function addCutout(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, cutU);
    s.vertexShader = 'varying vec3 vCutW;\n' + s.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
  vec4 cutW = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  cutW = instanceMatrix * cutW;
  #endif
  vCutW = (modelMatrix * cutW).xyz;`);
    s.fragmentShader = 'uniform vec3 uCutCam; uniform vec3 uCutTarget; uniform float uCutOn; varying vec3 vCutW;\n'
      + s.fragmentShader.replace('void main() {', `void main() {
  if (uCutOn > 0.5) {
    vec3 seg = uCutTarget - uCutCam;
    float L = length(seg);
    float t = clamp(dot(vCutW - uCutCam, seg) / (L * L), 0.0, 1.0);
    float d = length(vCutW - (uCutCam + seg * t));
    float r = mix(2.4, 0.75, t);
    if (t < 0.93 && d < r) {
      float edge = smoothstep(r * 0.55, r, d);
      float dither = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
      if (dither > edge) discard;
    }
  }`);
  };
  m.customProgramCacheKey = () => 'cut';
  return m;
}

// Plain physically based material (the old flat toon look was too cartoony).
export function toonMat(color, opts = {}) {
  const { cut, ...rest } = opts;
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.0, ...rest });
  return cut ? addCutout(m) : m;
}

const matCache = new Map();
function toStd(m, cut) {
  const key = m.uuid + (cut ? 'c' : '');
  if (matCache.has(key)) return matCache.get(key);
  const c = m.color ? m.color.clone() : new THREE.Color(1, 1, 1);
  // gold, silver and glass get a bit of shine
  const hsl = {}; c.getHSL(hsl);
  const gold = /gold|crown|frame|brass/i.test(m.name) || (hsl.h > 0.1 && hsl.h < 0.17 && hsl.s > 0.6 && hsl.l > 0.4);
  const metal = gold || /metal|steel|chrome|silver|lens/i.test(m.name);
  const t = new THREE.MeshStandardMaterial({
    color: c,
    map: m.map || null,
    emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0, 0, 0),
    emissiveIntensity: m.emissiveIntensity ?? 1,
    roughness: m.transparent ? 0.08 : metal ? 0.32 : Math.max(0.45, m.roughness ?? 0.6),
    metalness: metal ? 0.75 : 0.0,
    transparent: m.transparent, opacity: m.opacity, depthWrite: m.transparent ? false : m.depthWrite,
    side: m.side,
  });
  t.name = m.name;
  if (cut && !m.transparent) addCutout(t);
  matCache.set(key, t);
  return t;
}

const outlineMats = {};
function outlineMat(th) {
  if (outlineMats[th]) return outlineMats[th];
  const m = new THREE.MeshBasicMaterial({ color: 0x2a2230, side: THREE.BackSide, transparent: true, opacity: 0.55 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\n  transformed += normalize(normal) * ${th.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'outline' + th;
  return (outlineMats[th] = m);
}

// Realistic materials and shadows. th > 0 adds a thin, soft outline (characters only).
// cut = true lets the mesh be see-through when it is between the camera and the robber.
export function stylize(root, th = 0, shadows = true, cut = false) {
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && !o.userData.outline) meshes.push(o); });
  for (const o of meshes) {
    o.material = Array.isArray(o.material) ? o.material.map((m) => toStd(m, cut)) : toStd(o.material, cut);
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
export function part(model, name, cut = false) {
  const src = lib[model].scene.getObjectByName(name);
  if (!src) throw new Error(`no ${name} in ${model}.glb`);
  const o = src.clone(true);
  o.position.set(0, 0, 0);
  const g = new THREE.Group();
  g.add(o);
  stylize(g, 0, true, cut);
  return g;
}

export function wholeModel(model, cut = false) {
  const g = lib[model].scene.clone(true);
  stylize(g, 0, true, cut);
  return g;
}

// Animated character (robber or guard).
export class Character {
  constructor(model) {
    this.root = new THREE.Group();
    this.model = SkeletonUtils.clone(lib[model].scene);
    stylize(this.model, 0.008);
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
