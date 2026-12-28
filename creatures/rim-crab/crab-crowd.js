// Draws many rim crabs at once. The clips are written into a small picture first, so the graphics card moves the legs itself
// and the processor has almost nothing to do. Every crab picks one of three models by its distance; each model is drawn in one go.
//   const crowd = await loadCrowd('', { max: 100, material: (m, vertex) => brush(m, { size: 3.2, ragged: .075, vertex }) });   (leave material out for normal lighting)
//   scene.add(crowd.group);
//   const crab = crowd.add(); crab.position.set(1, 0, 2); crab.turn = 1.5; crab.play('Walk');
//   every picture:  crowd.update(seconds, camera);
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
const MODELS = ['rim-crab.glb', 'rim-crab-medium.glb', 'rim-crab-far.glb'], RATE = 20;

function record(gltf) {                                    // one row for every moment, three points for every bone
  const root = gltf.scene, meshes = []; root.traverse(m => m.isSkinnedMesh && meshes.push(m)); const { bones, boneInverses } = meshes[0].skeleton, mixer = new THREE.AnimationMixer(root), clips = {}; let rows = 0;
  for (const a of gltf.animations) { const n = Math.round(a.duration * RATE); clips[a.name] = { at: rows, n, seconds: a.duration }; rows += n; }
  const w = bones.length * 3, data = new Float32Array(w * rows * 4), M = new THREE.Matrix4();
  for (const a of gltf.animations) { const c = clips[a.name], act = mixer.clipAction(a).play();
    for (let i = 0; i < c.n; i++) { mixer.setTime(i / c.n * a.duration); root.updateMatrixWorld(true); bones.forEach((b, k) => { M.multiplyMatrices(b.matrixWorld, boneInverses[k]); const e = M.elements; for (let r = 0; r < 3; r++) data.set([e[r], e[r + 4], e[r + 8], e[r + 12]], ((c.at + i) * w + k * 3 + r) * 4); }); }
    act.stop(); }
  const t = new THREE.DataTexture(data, w, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return { meshes, clips, t };
}
export const pose = t => function posed(s) {                      // puts the recorded bones into a shader
  s.uniforms.poses = { value: t };
  s.vertexShader = `uniform sampler2D poses; attribute vec4 skinIndex, skinWeight; attribute vec3 moment;
    mat4 bone(int row, int k) { return transpose(mat4(texelFetch(poses, ivec2(k, row), 0), texelFetch(poses, ivec2(k + 1, row), 0), texelFetch(poses, ivec2(k + 2, row), 0), vec4(0., 0., 0., 1.))); }
    mat4 posedBy() { mat4 m = mat4(0.); for (int i = 0; i < 4; i++) { if (skinWeight[i] < .01) continue; int k = int(skinIndex[i] + .5) * 3; m += skinWeight[i] * (bone(int(moment.x + .5), k) * (1. - moment.z) + bone(int(moment.y + .5), k) * moment.z); } return m / m[3][3]; }\n` + s.vertexShader
    .replace('#include <skinnormal_vertex>', 'objectNormal = mat3(posedBy()) * objectNormal;').replace('#include <skinning_vertex>', 'transformed = (posedBy() * vec4(transformed, 1.)).xyz;');
};

class Crab {
  constructor(clips) { this.clips = clips; this.position = new THREE.Vector3(); this.turn = 0; this.size = 1; this.speed = 1; this.clip = 'Idle'; this.time = Math.random() * 7; this.fade = 0; this.old = 0; this.level = 0; }
  row() { const c = this.clips[this.clip], f = (this.time / c.seconds % 1) * c.n; return [c.at + Math.floor(f) % c.n, c.at + (Math.floor(f) + 1) % c.n, f % 1]; }
  play(name) { if (name === this.clip) return; const [a, b, m] = this.row(); this.old = m < .5 ? a : b; this.fade = .3; this.time = this.time / this.clips[this.clip].seconds % 1 * this.clips[name].seconds; this.clip = name; }
}

const plain = (m, vertex) => { m.onBeforeCompile = vertex; m.customProgramCacheKey = () => 'crab'; return m; };
/** near: distances in metres where the medium and the far model take over; material(m, vertex): may restyle a material, vertex must run in its onBeforeCompile */
export async function loadCrowd(folder = '', { max = 100, near = [2.6, 6], material = plain } = {}) {
  const loader = new GLTFLoader(), group = new THREE.Group(), crabs = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), ball = new THREE.Sphere(), cone = new THREE.Frustum();
  const levels = (await Promise.all(MODELS.map(f => loader.loadAsync(folder + f)))).map(gltf => {
    const { meshes, clips, t } = record(gltf), place = new THREE.InstancedBufferAttribute(new Float32Array(max * 16), 16), moment = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); place.setUsage(THREE.DynamicDrawUsage); moment.setUsage(THREE.DynamicDrawUsage);
    const drawn = meshes.map(o => {
      const mat = material(o.material, pose(t)), m = new THREE.InstancedMesh(o.geometry, mat, max); m.instanceMatrix = place; o.geometry.setAttribute('moment', moment); m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
      m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.customDepthMaterial.onBeforeCompile = pose(t); m.customDepthMaterial.customProgramCacheKey = () => 'crab shadow'; group.add(m); return m;
    });
    return { drawn, clips, t, place, moment, triangles: drawn.reduce((s, m) => s + m.geometry.index.count / 3, 0) };
  });
  return {
    group, crabs, levels, counts: [0, 0, 0],
    add() { if (crabs.length >= max) throw new Error('This crowd holds ' + max + ' crabs'); const c = new Crab(levels[0].clips); crabs.push(c); return c; },
    remove(c) { const i = crabs.indexOf(c); if (i >= 0) crabs.splice(i, 1); },
    sees: ball => cone.intersectsSphere(ball),
    update(dt, cam, seenFrom = 1.6) {                      // crabs out of sight are left out; seenFrom leaves room for their shadows
      cam.updateMatrixWorld(); cone.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.counts.fill(0);
      for (const c of crabs) {
        c.time += dt * c.speed; c.fade = Math.max(0, c.fade - dt); ball.center.copy(c.position); ball.radius = seenFrom * c.size; if (!cone.intersectsSphere(ball)) continue;
        const d = cam.position.distanceTo(c.position) / c.size, edge = k => near[k] * (c.level > k ? .94 : 1.04); c.level = d < edge(0) ? 0 : d < edge(1) ? 1 : 2;      // a little slack, so nothing flickers at the border
        const l = levels[c.level], i = this.counts[c.level]++; M.compose(c.position, q.setFromAxisAngle(Y, c.turn), v.setScalar(c.size)); M.toArray(l.place.array, i * 16);
        const [a, b, m] = c.row(); if (c.fade > 0) l.moment.setXYZ(i, c.old, m < .5 ? a : b, 1 - c.fade / .3); else l.moment.setXYZ(i, a, b, m);
      }
      levels.forEach((l, k) => { l.place.needsUpdate = l.moment.needsUpdate = true; for (const m of l.drawn) { m.count = this.counts[k]; m.visible = m.count > 0; } });
    }
  };
}
