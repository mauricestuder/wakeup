// A herd of one to a million rim crabs. They stand on a loose grid. Crabs near the camera are models (crab-crowd.js); all others
// are small animated pictures, taken from the far model in the light of the place. The graphics card puts the pictures on the grid.
import * as THREE from 'three';
import { pose } from './crab-crowd.js';
export const STEP = 1.2, JITTER = .24, REACH = 16;          // metres from crab to crab, how uneven (a crab needs .92 while it scuttles), and how far the models go
const SIDE = 32, CELL = 128, TURNS = 16, TILTS = [8, 28, 60], FRAMES = 8, SPAN = 1.45, MID = .22, CHUNKS = 1400, ROWS = 1200;

function chance(i, j) { let h = Math.imul(Math.imul(i, 73856093) ^ Math.imul(j, 19349663), 0x9E3779B1) >>> 0; return (h ^ h >>> 15) >>> 0; }     // the same sum stands in the shader
const spot = (i, j) => { const h = i || j ? chance(i, j) : 0x8080; return [i * STEP + ((h & 255) - 128) / 256 * JITTER, j * STEP + ((h >>> 8 & 255) - 128) / 256 * JITTER, (h >>> 16 & 255) / 256]; };

export class Herd {
  constructor(gl, crowd) {
    this.gl = gl; this.crowd = crowd; this.group = new THREE.Group(); this.near = new Map(); this.rows = new Int16Array(ROWS * 2); this.rowPic = new THREE.DataTexture(new Float32Array(ROWS * 4), ROWS, 1, THREE.RGBAFormat, THREE.FloatType);
    this.stale = true; this.cycle = 0; this.clip = 'Idle'; this.flat = 0; this.chunks = [];
    const w = TURNS * CELL, h = TILTS.length * FRAMES * CELL; this.sheet = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.sheet.texture.anisotropy = 4;
    const g = new THREE.InstancedBufferGeometry(), at = [], ix = []; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const n = at.length / 3; for (const c of [0, 1, 2, 3]) at.push(i, j, c); ix.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix); this.origin = new THREE.InstancedBufferAttribute(new Float32Array(CHUNKS * 2), 2); this.origin.setUsage(THREE.DynamicDrawUsage); g.setAttribute('origin', this.origin); g.instanceCount = 0;
    this.pictures = new THREE.Mesh(g, new THREE.ShaderMaterial({
      fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), sheet: { value: this.sheet.texture }, rows: { value: this.rowPic }, cycle: { value: 0 } },
      vertexShader: `attribute vec2 origin; uniform sampler2D rows; uniform float cycle; varying vec2 at; flat varying vec4 cell;
        #include <fog_pars_vertex>
        void main() {
          int i = int(origin.x + position.x), j = int(origin.y + position.y); vec2 row = texelFetch(rows, ivec2(clamp(j + ${ROWS / 2}, 0, ${ROWS - 1}), 0), 0).xy; gl_Position = vec4(2., 2., 2., 1.);
          if (i < int(row.x) || i > int(row.y)) return;                    // no crab in this place
          uint h = uint((i * 73856093) ^ (j * 19349663)) * 0x9E3779B1u; h ^= h >> 15; if (i == 0 && j == 0) h = 0x8080u;
          vec3 mid = vec3(float(i) * ${STEP} + (float(h & 255u) - 128.) / 256. * ${JITTER}, ${MID}, float(j) * ${STEP} + (float(h >> 8 & 255u) - 128.) / 256. * ${JITTER}), to = cameraPosition - mid;
          if (length(to + vec3(0., ${MID}, 0.)) < ${REACH.toFixed(1)}) return;       // a model stands here
          float moment = floor(fract(cycle + float(h >> 16 & 255u) / 256.) * ${FRAMES}.); to = normalize(to); float loose = float(h >> 24 & 255u) / 256. - .5;      // neighbours change to the next picture at different moments: no seams
          float turn = mod(floor(atan(to.x, to.z) / 6.2831853 * ${TURNS}. + .5 + loose * .9) + ${TURNS}., ${TURNS}.), tilt = degrees(asin(to.y)) + loose * 14.; tilt = tilt < ${(TILTS[0] + TILTS[1]) / 2}. ? 0. : tilt < ${(TILTS[1] + TILTS[2]) / 2}. ? 1. : 2.;
          vec2 c = vec2(mod(position.z, 2.), floor(position.z / 2.)); vec3 side = normalize(cross(vec3(0., 1., 0.), to)), up = cross(to, side);
          at = c; cell = vec4(turn, tilt * ${FRAMES}. + moment, 0., 0.); vec4 mvPosition = viewMatrix * vec4(mid + (side * (c.x - .5) + up * (c.y - .5)) * ${SPAN}, 1.); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D sheet; varying vec2 at; flat varying vec4 cell;
        #include <fog_pars_fragment>
        void main() {
          vec2 all = vec2(${TURNS}., ${TILTS.length * FRAMES}.); vec4 c = textureGrad(sheet, (cell.xy + clamp(at, .02, .98)) / all, dFdx(at) / all, dFdy(at) / all); if (c.a < .4) discard;
          gl_FragColor = vec4(c.rgb / c.a, 1.);
          #include <fog_fragment>
          gl_FragColor.a = 0.;
        }`
    })); this.pictures.frustumCulled = false; this.group.add(this.pictures);
  }
  /** puts n crabs into a round herd */
  gather(n) {
    this.n = n; let r = 0; const half = (q, j) => j * j > q ? -1 : Math.floor(Math.sqrt(q - j * j)), total = q => { let s = 0; for (let j = -Math.floor(Math.sqrt(q)); j * j <= q; j++) s += 2 * half(q, j) + 1; return s; };
    let lo = 0, hi = n + 2; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (total(m) <= n) lo = m; else hi = m; } r = lo;
    let left = n - total(r); const top = Math.floor(Math.sqrt(r)), rows = this.rows; rows.fill(0); for (let j = 0; j < ROWS; j++) { const w = half(r, j - ROWS / 2); rows[j * 2] = -w; rows[j * 2 + 1] = w; }
    for (let j = 1; left > 0; j++) for (const s of [j, -j]) { if (left > 0 && j > top) { const w = Math.min(left, 2 * j + 1); rows[(s + ROWS / 2) * 2] = -(w >> 1); rows[(s + ROWS / 2) * 2 + 1] = -(w >> 1) + w - 1; left -= w; } else if (left > 0 && r > 2) { rows[(s + ROWS / 2) * 2 + 1]++; left--; } }
    const d = this.rowPic.image.data; this.reach = 0; for (let j = 0; j < ROWS; j++) { d[j * 4] = rows[j * 2]; d[j * 4 + 1] = rows[j * 2 + 1]; if (rows[j * 2 + 1] >= rows[j * 2]) this.reach = Math.max(this.reach, Math.hypot(j - ROWS / 2, Math.max(-rows[j * 2], rows[j * 2 + 1])) * STEP); } this.rowPic.needsUpdate = true;
    this.chunks = []; const e = Math.ceil(this.reach / STEP / SIDE); for (let y = -e; y < e; y++) for (let x = -e; x < e; x++) { let k = 0; for (let j = y * SIDE; j < (y + 1) * SIDE; j++) { const q = (j + ROWS / 2) * 2; if (q < 0 || q >= ROWS * 2) continue; k += Math.max(0, Math.min(rows[q + 1], (x + 1) * SIDE - 1) - Math.max(rows[q], x * SIDE) + 1); } if (k) this.chunks.push({ x: x * SIDE, y: y * SIDE, k, ball: new THREE.Sphere(new THREE.Vector3((x + .5) * SIDE * STEP, 0, (y + .5) * SIDE * STEP), SIDE * STEP * .71 + 1) }); }
    for (const [k, c] of this.near) { this.crowd.remove(c); this.near.delete(k); }
  }
  has(i, j) { const q = (j + ROWS / 2) * 2; return q >= 0 && q < ROWS * 2 && i >= this.rows[q] && i <= this.rows[q + 1]; }
  play(name) { this.clip = name; for (const c of this.near.values()) c.play(name); this.stale = true; }
  /** new pictures, needed when the light or the clip changes */
  shoot(sun, shade) {
    const { gl, crowd } = this, far = crowd.levels[2], c = far.clips[this.clip], scene = new THREE.Scene(), light = new THREE.DirectionalLight(); light.position.copy(sun); scene.add(light);
    const mats = Array.from({ length: FRAMES }, () => new THREE.Matrix4()), flat = new THREE.Matrix4().set(1, -sun.x / sun.y, 0, 0, 0, 0, 0, .002, 0, -sun.z / sun.y, 1, 0, 0, 0, 0, 1), made = [], dark = new THREE.MeshBasicMaterial({ color: shade, side: THREE.DoubleSide }); dark.onBeforeCompile = pose(far.t); dark.customProgramCacheKey = () => 'crab shade';
    for (const m of far.drawn) for (const mat of [m.material, dark]) { const g = m.geometry.clone(); g.setAttribute('moment', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: FRAMES }, (_, f) => { const r = c.at + Math.floor((f + .5) / FRAMES * c.n); return [r, r, 0]; }).flat()), 3)); const o = new THREE.InstancedMesh(g, mat, FRAMES); o.frustumCulled = false; o.userData.flat = mat === dark; scene.add(o); made.push(o); }
    const H = SPAN * FRAMES, cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, H - SPAN / 2, -SPAN / 2, 1, 200), up = new THREE.Vector3(), mid = new THREE.Vector3(0, MID, 0), was = gl.getRenderTarget(), auto = gl.autoClear, col = gl.getClearColor(new THREE.Color()), al = gl.getClearAlpha();
    gl.setRenderTarget(this.sheet); gl.setClearColor(0, 0); this.sheet.viewport.set(0, 0, this.sheet.width, this.sheet.height); this.sheet.scissorTest = false; gl.setRenderTarget(this.sheet); gl.clear(); gl.autoClear = false; const mip = this.sheet.texture; mip.generateMipmaps = false;
    TILTS.forEach((deg, p) => { for (let t = 0; t < TURNS; t++) {
      const a = t / TURNS * Math.PI * 2, b = deg * Math.PI / 180; cam.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(100).add(mid); cam.lookAt(mid); cam.updateMatrixWorld(); up.setFromMatrixColumn(cam.matrixWorld, 1);
      for (const o of made) { mats.forEach((m, f) => { m.makeTranslation(up.x * f * SPAN, up.y * f * SPAN, up.z * f * SPAN); if (o.userData.flat) m.multiply(flat); o.setMatrixAt(f, m); }); o.instanceMatrix.needsUpdate = true; }
      if (t === TURNS - 1 && p === TILTS.length - 1) mip.generateMipmaps = true; this.sheet.viewport.set(t * CELL, p * FRAMES * CELL, CELL, FRAMES * CELL); gl.setRenderTarget(this.sheet); gl.render(scene, cam);
    } });
    gl.setRenderTarget(was); gl.autoClear = auto; gl.setClearColor(col, al); for (const o of made) { o.geometry.dispose(); o.dispose(); } dark.dispose(); this.stale = false;
  }
  update(dt, cam) {
    const { crowd, near } = this, clip = crowd.levels[0].clips[this.clip], p = cam.position, a = Math.round(p.x / STEP), b = Math.round(p.z / STEP), e = Math.ceil(REACH / STEP) + 1; this.cycle = (this.cycle + dt / clip.seconds) % 1; const stay = new Set();
    if (p.y < REACH) for (let j = b - e; j <= b + e; j++) for (let i = a - e; i <= a + e; i++) {
      if (!this.has(i, j)) continue; const [x, z, phase] = spot(i, j); if (Math.hypot(p.x - x, p.y, p.z - z) >= REACH) continue; const key = i * 4096 + j; stay.add(key);
      let c = near.get(key); if (!c) { c = crowd.add(); c.clip = this.clip; c.position.set(x, 0, z); near.set(key, c); } c.time = (this.cycle + phase) % 1 * clip.seconds;
    }
    for (const [k, c] of near) if (!stay.has(k)) { crowd.remove(c); near.delete(k); }
    crowd.update(0, cam); for (const c of near.values()) c.fade = Math.max(0, c.fade - dt);
    this.flat = 0; let n = 0; if (this.reach + Math.hypot(p.x, p.y, p.z) > REACH) for (const c of this.chunks) if (crowd.sees(c.ball) && n < CHUNKS) { this.origin.setXY(n++, c.x, c.y); this.flat += c.k; } this.flat = Math.max(0, this.flat - near.size);
    this.origin.needsUpdate = true; this.pictures.geometry.instanceCount = n; this.pictures.visible = n > 0; this.pictures.material.uniforms.cycle.value = this.cycle;
  }
}
