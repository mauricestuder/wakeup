// Shows the rim crab in two places: a sunny meadow and a cold shipyard. Everything around the crab is made in code.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const $ = id => document.getElementById(id), TAU = Math.PI * 2, TILE = 5;
const ask = new URLSearchParams(location.search);          // ?place=shipyard&clip=Walk&t=0.3&yaw=30&pitch=20&far=1.6 freezes a picture (for tests)
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, span = (a, b) => a + (b - a) * rnd();
const SPEED = { Idle: [0, 0], Walk: [0, .095 / (.58 * .9)], Scuttle: [.075 / (.56 * .6), 0] };       // metres a second (x, z), fits the steps of the clips

// the film curve of three.js is a little pale: more colour, like in the painting
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('color = AgXOutsetMatrix * color', 'color = mix(vec3(dot(color, vec3(.2126, .7152, .0722))), color, 1.3); color = AgXOutsetMatrix * color');
const gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.AgXToneMapping; gl.toneMappingExposure = 1.55;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .05, 60), clock = new THREE.Clock();
const pmrem = new THREE.PMREMGenerator(gl);

// ---- painted pictures ---------------------------------------------------------------------
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function dab(g, x, y, rx, ry, a, color, alpha) { g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); g.globalAlpha = 1; }
const pick = a => a[Math.floor(rnd() * a.length)];

function ridge(g, w, base, height, rough, top, foot) {     // one layer of far land, meets itself at both ends
  const waves = Array.from({ length: 7 }, (_, i) => [Math.ceil((i + 1) * rough), rnd() * TAU, 1 / (i + 1)]);
  const y = x => base - height * (.5 + .32 * waves.reduce((s, [f, p, a]) => s + Math.sin(x / w * TAU * f + p) * a, 0));
  const f = g.createLinearGradient(0, base - height, 0, base + 30); f.addColorStop(0, top); f.addColorStop(1, foot); g.fillStyle = f;
  g.beginPath(); g.moveTo(0, base + 60); for (let x = 0; x <= w; x += 6) g.lineTo(x, y(x)); g.lineTo(w, base + 60); g.fill(); return y;
}
function cloud(g, x, y, s, light, shade) {
  for (let i = 0; i < 26; i++) { const a = span(-1, 1), r = s * span(.16, .34) * (1.15 - Math.abs(a)); dab(g, x + a * s, y + r * .25, r * 1.25, r * .8, 0, shade, .5); }
  for (let i = 0; i < 34; i++) { const a = span(-1, 1), r = s * span(.12, .3) * (1.15 - Math.abs(a)); dab(g, x + a * s * .95 - s * .03, y - r * span(.35, .9), r * 1.15, r * .8, 0, light, .62); }
}
function crane(g, x, y, s, color) {
  g.strokeStyle = g.fillStyle = color; g.lineWidth = s * .035; const l = (...p) => { g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * s, y - b * s)); g.stroke(); };
  l([-.16, 0], [-.06, .8]); l([.16, 0], [.06, .8]); for (let i = 0; i < 5; i++) { const a = .15 - i * .02, b = .13 - i * .02; l([-a, i * .16], [b, i * .16 + .16], [-b, i * .16 + .16], [a, i * .16]); }
  g.fillRect(x - s * .12, y - s * .95, s * .24, s * .16); l([-.4, .84], [.95, 1.2]); l([0, .95], [.04, 1.25], [.95, 1.2]); l([.04, 1.25], [-.4, .84]); g.lineWidth = s * .012; l([.82, 1.16], [.82, .5]);
}
const sky = {
  meadow: () => canvas(4096, 1024, (g, w, h) => {          // the lower edge is the horizon
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2f6fae'); f.addColorStop(.55, '#6ea9d3'); f.addColorStop(1, '#cfe2e2'); g.fillStyle = f; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 13; i++) { const s = span(130, 300); cloud(g, span(s, w - s), span(h * .42, h * .82), s, '#fffdf4', '#b9cfde'); }
    ridge(g, w, h - 20, 230, 2, '#8db4c9', '#b9d3d6'); ridge(g, w, h, 150, 4, '#7ba4a4', '#a7c6b8');
    for (const x of [500, 2300]) { g.fillStyle = '#7f9f98'; for (let i = 0; i < 6; i++) g.fillRect(x + i * 95, h - 170 + (i % 3) * 10, 20, 190); g.fillRect(x - 20, h - 178, 400, 22); dab(g, x + 120, h - 176, 80, 12, 0, '#6f9a62', .9); dab(g, x + 300, h - 176, 60, 10, 0, '#6f9a62', .9); }
    ridge(g, w, h + 20, 100, 7, '#6d9c5c', '#8fb765');
    for (let i = 0; i < 260; i++) { const x = rnd() * w, r = span(9, 26); dab(g, x, h - span(14, 34), r * 1.2, r, 0, pick(['#4f7f45', '#5d8f4c', '#6a9b4f']), .95); dab(g, x - r * .3, h - 28 - r * .4, r * .6, r * .4, 0, '#8fb95a', .7); }
  }),
  shipyard: () => canvas(4096, 1024, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#26323b'); f.addColorStop(.6, '#4a5b65'); f.addColorStop(1, '#8b9a9d'); g.fillStyle = f; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) dab(g, rnd() * w, span(0, h * .7), span(200, 620), span(18, 60), span(-.05, .05), pick(['#1f2a32', '#5b6c75', '#33424c']), .22);
    for (let i = 0; i < 9; i++) crane(g, 220 + i * 450 + span(-90, 90), h, span(300, 460), '#74858a');
    for (const [x, s] of [[900, 1], [2900, 1.25]]) {                                                    // hulls on the slip
      g.fillStyle = '#56656b'; g.beginPath(); g.moveTo(x, h); g.lineTo(x - 60 * s, h - 210 * s); g.lineTo(x + 560 * s, h - 170 * s); g.lineTo(x + 600 * s, h); g.fill();
      g.fillStyle = '#5f4a45'; g.beginPath(); g.moveTo(x, h); g.lineTo(x - 26 * s, h - 95 * s); g.lineTo(x + 584 * s, h - 75 * s); g.lineTo(x + 600 * s, h); g.fill(); g.fillStyle = '#5d6d73'; g.fillRect(x + 360 * s, h - 290 * s, 130 * s, 130 * s);
    }
    for (let i = 0; i < 5; i++) crane(g, 480 + i * 800 + span(-120, 120), h, span(420, 620), '#3d4b52');
    g.fillStyle = '#3c484d'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * w, h - span(26, 84), span(60, 210), 90);
    for (let i = 0; i < 9; i++) { const x = rnd() * w, y = h - span(60, 260); const l = g.createRadialGradient(x, y, 0, x, y, 46); l.addColorStop(0, '#ffd9a0'); l.addColorStop(.12, '#f0a04acc'); l.addColorStop(1, '#f0a04a00'); g.fillStyle = l; g.fillRect(x - 46, y - 46, 92, 92); }
  })
};
function wrapDabs(g, w, n, r0, r1, colors, alpha, flat = .6) { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * w, r = span(r0, r1), a = rnd() * TAU, c = pick(colors); for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) if (x + dx > -r && x + dx < w + r && y + dy > -r && y + dy < w + r) dab(g, x + dx, y + dy, r, r * flat, a, c, alpha); } }
const floor = {
  meadow: () => canvas(1024, 1024, (g, w) => { g.fillStyle = '#5f7d33'; g.fillRect(0, 0, w, w); wrapDabs(g, w, 500, 20, 90, ['#4f6e2c', '#6d8c38', '#59702f', '#7d9a41'], .5); wrapDabs(g, w, 60, 25, 80, ['#6b5636', '#77623d'], .5); wrapDabs(g, w, 1500, 4, 16, ['#86a647', '#44602a', '#93b04e'], .55, .3); }),
  shipyard: () => canvas(1024, 1024, (g, w) => {
    g.fillStyle = '#596064'; g.fillRect(0, 0, w, w); wrapDabs(g, w, 420, 20, 110, ['#4c5458', '#666d6e', '#565c5c', '#70746f'], .4); wrapDabs(g, w, 26, 20, 70, ['#6a4633', '#5a4238'], .35); wrapDabs(g, w, 500, 3, 12, ['#3e4548', '#7c8180'], .4);
    g.strokeStyle = '#31383b'; g.lineWidth = 7; g.strokeRect(0, 0, w, w); g.fillStyle = '#b08a3a'; g.globalAlpha = .55; for (let y = 0; y < w; y += 128) g.fillRect(700, y, 34, 84); g.globalAlpha = 1; wrapDabs(g, w, 160, 5, 26, ['#596064', '#4c5458'], .8);
  })
};
const puddles = canvas(512, 512, (g, w) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, w, w); g.filter = 'blur(4px)'; wrapDabs(g, w, 16, 24, 74, ['#1c1c1c'], .95, .5); }); puddles.colorSpace = THREE.NoColorSpace;

// ---- places -------------------------------------------------------------------------------
const roll = { value: new THREE.Vector2() };               // how far the ground has moved under the crab
function wrapped(mat) {                                    // instances repeat every TILE metres and grow small at the edge
  mat.onBeforeCompile = s => {
    s.uniforms.roll = roll; s.uniforms.time = time;
    s.vertexShader = 'uniform vec2 roll; uniform float time;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 at = instanceMatrix * vec4(0., 0., 0., 1.); vec2 to = mod(at.xz - roll + ${TILE / 2}, vec2(${TILE}.)) - ${TILE / 2};
      float grow = 1. - smoothstep(${TILE * .34}, ${TILE * .49}, length(to));
      vec3 part = mat3(instanceMatrix) * transformed * grow; part.x += sin(time * 1.7 + to.x * 3. + to.y * 2.) * part.y * .12;
      vec4 mvPosition = viewMatrix * vec4(part + vec3(to.x, at.y, to.y), 1.); gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(part + vec3(to.x, at.y, to.y), 1.);').replace('#include <shadowmap_vertex>', '#include <shadowmap_vertex>');
  }; return mat;
}
const time = { value: 0 };
function grass() {
  const g = new THREE.BufferGeometry(), v = [], c = [], n = [];
  for (let k = 0; k < 5; k++) { const a = k * 2.4, x = Math.cos(a) * .012, z = Math.sin(a) * .012, dx = Math.cos(a + 1.3) * .0042, dz = Math.sin(a + 1.3) * .0042, h = .6 + .4 * Math.sin(k * 5 + 1), bx = Math.cos(a) * .022, bz = Math.sin(a) * .022;
    const P = [[x - dx, 0, z - dz], [x + dx, 0, z + dz], [x + bx * .4 + dx * .8, h * .055, z + bz * .4 + dz * .8], [x + bx * .4 - dx * .8, h * .055, z + bz * .4 - dz * .8], [x + bx * 1.3, h * .1, z + bz * 1.3]];
    for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4]) { v.push(...P[i]); n.push(0, 1, 0); const t = P[i][1] / .1; c.push(.95 + t * .9, .95 + t * .85, .9 + t * .4); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const N = 7000, m = new THREE.InstancedMesh(g, wrapped(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) { let x, z, d; do { x = span(0, TILE); z = span(0, TILE); d = Math.sin(x * TAU / TILE * 2) + Math.sin(z * TAU / TILE * 2 + 1) + Math.sin((x + z) * TAU / TILE * 3); } while (d < span(-3, 1.6)); const s = span(.35, .8); M.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, rnd() * TAU), new THREE.Vector3(s, s * span(.6, 1.1), s)); m.setMatrixAt(i, M); m.setColorAt(i, new THREE.Color(pick(['#56752a', '#66862f', '#789638', '#4b6a2b']))); }
  m.frustumCulled = false; m.receiveShadow = true; return m;
}
function rock(r) { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, o = [span(0, 9), span(0, 9)]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .22 * Math.sin(x / r * 2.3 + o[0]) * Math.cos(z / r * 2.9 + y / r * 2 + o[1]); p.setXYZ(i, x * k * 1.2, Math.max(y * k * .62, -r * .3), z * k); } g.computeVertexNormals(); return g; }
const solid = (g, color, rough = .85, metal = 0) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: g.type === 'IcosahedronGeometry' })); m.castShadow = m.receiveShadow = true; return m; };
function tin() {                                           // a food tin, 7.5 x 11 cm: shows the size, and what the openers are for
  const o = new THREE.Group(), label = canvas(512, 256, (g, w, h) => { g.fillStyle = '#d8c79c'; g.fillRect(0, 0, w, h); g.fillStyle = '#a63d25'; g.fillRect(0, 60, w, 130); g.fillStyle = '#e8d9b0'; for (const x of [130, 386]) { g.beginPath(); g.ellipse(x, 125, 62, 34, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + 48, 125); g.lineTo(x + 92, 96); g.lineTo(x + 92, 154); g.fill(); dab(g, x - 32, 118, 6, 6, 0, '#5a2a1a', 1); } wrapDabs(g, w, 26, 4, 18, ['#6a4430', '#c9b88f'], .5); });
  const body = solid(new THREE.CylinderGeometry(.0375, .0375, .096, 28, 1, true), '#fff', .7); body.material.map = label; body.position.y = .055; const tube = solid(new THREE.CylinderGeometry(.0368, .0368, .108, 28), '#8f9290', .4, .7); tube.position.y = .055;
  for (const y of [.002, .108]) { const r = solid(new THREE.TorusGeometry(.0375, .002, 8, 32), '#a5a8a5', .35, .7); r.rotation.x = Math.PI / 2; r.position.y = y; o.add(r); } o.add(body, tube); return o;
}
function place(kind) {
  const o = new THREE.Group(), meadow = kind === 'meadow'; o.things = [];
  const dome = new THREE.Group(), pic = sky[kind](); pic.wrapS = THREE.RepeatWrapping; pic.repeat.x = 2; pic.colorSpace = THREE.SRGBColorSpace;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 15, 64, 1, true), new THREE.MeshBasicMaterial({ map: pic, side: THREE.BackSide, fog: false, toneMapped: false })); wall.position.y = 7.2;
  const lid = new THREE.Mesh(new THREE.CircleGeometry(24.2, 48), new THREE.MeshBasicMaterial({ color: meadow ? '#2f6fae' : '#26323b', side: THREE.BackSide, fog: false, toneMapped: false })); lid.rotation.x = -Math.PI / 2; lid.position.y = 14.6; dome.add(wall, lid); o.add(dome);
  const map = floor[kind](); map.wrapS = map.wrapT = THREE.RepeatWrapping; const size = 60, per = TILE / 2; map.repeat.set(size / per, size / per);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 1 }); if (!meadow) { const p = puddles.clone(); p.wrapS = p.wrapT = THREE.RepeatWrapping; p.repeat.set(size / TILE, size / TILE); mat.roughnessMap = p; o.wet = p; }
  const ground = new THREE.Mesh(new THREE.CircleGeometry(size / 2, 64), mat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; o.add(ground); o.map = map; o.per = per;
  const put = (m, x, z, turn = rnd() * TAU, y = 0) => { m.rotation.y = turn; m.position.set(x, y, z); m.userData.home = [x, z]; o.things.push(m); o.add(m); return m; };
  put(tin(), -.56, .33, 2.4);
  if (meadow) { o.add(grass()); for (const [r, x, z] of [[.2, -1.25, -.7], [.11, -.95, -.95], [.3, 1.5, -1.3], [.07, 1.1, .75], [.05, -.9, .8], [.14, -1.7, .9], [.09, 1.75, -.7]]) { put(solid(rock(r), pick(['#77786d', '#82806f', '#6c7069'])), x, z); } }
  else {
    const plate = solid(new THREE.BoxGeometry(.8, .012, .5), '#6b3a28', .8, .2); put(plate, -1.3, -1, .5, .008);
    for (const [x, z, a] of [[1.45, -1.1, .3], [1.62, -1.02, .36]]) { const p = solid(new THREE.CylinderGeometry(.07, .07, 1.3, 20, 1, true), '#5f3a2c', .75, .3); p.material.side = THREE.DoubleSide; p.geometry.rotateZ(Math.PI / 2); put(p, x, z, a, .07); }
    const box = solid(new THREE.BoxGeometry(.42, .34, .34), '#3f5a5e', .7, .2); put(box, -1.65, .4, .4, .17); const drum = solid(new THREE.CylinderGeometry(.15, .15, .46, 28), '#a86a24', .6, .3); put(drum, -1.45, -1.55, 0, .23);
    for (const y of [-.08, .08]) { const r = solid(new THREE.TorusGeometry(.151, .006, 6, 32), '#8a531c', .6, .3); r.rotation.x = Math.PI / 2; r.position.y = y; drum.add(r); }
  }
  const sun = new THREE.DirectionalLight(meadow ? '#fff0cf' : '#a9cbe6', meadow ? 3.3 : 1.7); sun.position.set(...(meadow ? [-1.7, 2.7, 1.6] : [1.6, 2.6, -1.2])); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .004; sun.shadow.radius = meadow ? 2 : 5;
  Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: .5, far: 7 }); o.add(sun);
  if (!meadow) { const lamp = new THREE.SpotLight('#ffb061', 9, 9, .5, .8, 1.6); lamp.position.set(-2.4, 1.7, 1.9); lamp.target.position.set(0, .2, 0); o.add(lamp, lamp.target); }
  if (meadow) o.add(new THREE.HemisphereLight('#fff1dc', '#a9a06a', .75));
  o.fog = new THREE.Fog(meadow ? '#b4cfae' : '#7e8e93', 4, meadow ? 22 : 17);
  // light from all sides comes from the painted sky and the colour of the ground
  const s = new THREE.Scene(), d2 = dome.clone(); s.add(d2); const low = new THREE.Mesh(new THREE.CircleGeometry(24, 32), new THREE.MeshBasicMaterial({ color: meadow ? '#6f8a40' : '#4a5356' })); low.rotation.x = -Math.PI / 2; s.add(low);
  const from = new THREE.CubeCamera(.1, 60, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType })); from.position.y = 1; from.update(gl, s); o.env = pmrem.fromCubemap(from.renderTarget.texture).texture; o.power = meadow ? .85 : .8;
  return o;
}

// ---- the crab, the buttons, the camera ------------------------------------------------------
const places = {}; let here, crab, mixer, actions = {}, clip = ask.get('clip') || 'Idle', speed = new THREE.Vector2();
const mark = (box, v) => { for (const b of $(box).children) b.setAttribute('aria-pressed', b.dataset.v === v); };
function go(kind) { if (here) scene.remove(here); here = places[kind] ??= place(kind); scene.add(here); scene.fog = here.fog; scene.environment = here.env; shine(); mark('places', kind); }
function shine() { scene.traverse(m => { if (m.material?.isMeshStandardMaterial) m.material.envMapIntensity = here.power; }); }
function play(name) { const old = actions[clip]; clip = name; mark('clips', name); const a = actions[name]; if (!a || old === a && a.isRunning()) return; a.reset().play(); if (old && old !== a) { a.crossFadeFrom(old, .3, false); } }
$('places').onclick = e => e.target.dataset.v && go(e.target.dataset.v); $('clips').onclick = e => e.target.dataset.v && play(e.target.dataset.v);

const num = (k, d) => ask.has(k) ? +ask.get(k) : d, look = { yaw: num('yaw', 28) * Math.PI / 180, pitch: num('pitch', 13) * Math.PI / 180, far: num('far', 1.95), touched: ask.has('yaw') || matchMedia('(prefers-reduced-motion: reduce)').matches };
const fingers = new Map(); const el = $('view');
el.onpointerdown = e => { el.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); look.touched = true; };
el.onpointerup = el.onpointercancel = e => fingers.delete(e.pointerId);
const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, zoom = k => { look.far = Math.min(3.4, Math.max(.75, look.far * k)); };
el.onpointermove = e => { const f = fingers.get(e.pointerId); if (!f) return; const two = fingers.size === 2 && gap(), dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; if (two) zoom(two / gap()); else if (fingers.size === 1) { look.yaw -= dx * .007; look.pitch = Math.min(1.35, Math.max(.03, look.pitch + dy * .006)); } };
el.addEventListener('wheel', e => { e.preventDefault(); look.touched = true; zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
function size() { gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

function frame(dt) {
  time.value += dt; mixer?.update(dt); if (!look.touched) look.yaw = .49 + Math.sin(time.value * .16) * .75;
  const want = SPEED[clip]; const k = 1 - Math.exp(-dt * 9); speed.x += (want[0] - speed.x) * k; speed.y += (want[1] - speed.y) * k; roll.value.addScaledVector(speed, dt);
  here.map.offset.set(roll.value.x / here.per, -roll.value.y / here.per); here.wet?.offset.set(roll.value.x / TILE, -roll.value.y / TILE);
  for (const m of here.things) { const w = v => ((v + TILE / 2) % TILE + TILE) % TILE - TILE / 2; m.position.x = w(m.userData.home[0] - roll.value.x); m.position.z = w(m.userData.home[1] - roll.value.y); const d = Math.hypot(m.position.x, m.position.z), s = 1 - Math.min(1, Math.max(0, (d - TILE * .42) / (TILE * .08))); m.scale.setScalar(Math.max(.001, s)); }
  const far = look.far * Math.max(1, .95 / cam.aspect); cam.position.set(Math.sin(look.yaw) * Math.cos(look.pitch) * far, .24 + Math.sin(look.pitch) * far, Math.cos(look.yaw) * Math.cos(look.pitch) * far); cam.position.y = Math.max(.05, cam.position.y); cam.lookAt(0, .23, 0);
  gl.render(scene, cam);
}
go(ask.get('place') === 'shipyard' ? 'shipyard' : 'meadow'); mark('clips', clip); frame(0);
new GLTFLoader().loadAsync('rim-crab.glb').then(g => {
  crab = g.scene; crab.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (m.material.map) m.material.map.anisotropy = 8; } }); scene.add(crab); shine();
  mixer = new THREE.AnimationMixer(crab); for (const c of g.animations) actions[c.name] = mixer.clipAction(c); play(clip); $('wait').remove();
  if (ask.has('t')) { frame(0); frame(+ask.get('t')); } else gl.setAnimationLoop(() => frame(Math.min(.05, clock.getDelta()))); document.body.dataset.ready = 1;
}, e => { $('wait').textContent = 'The crab could not be loaded. Please reload the page.'; console.error(e); });
