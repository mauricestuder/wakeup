// The places: models, materials, light, weather, people who watch.
import * as THREE from 'three'; import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
// sun: from where, key: colour and strength, sky: hemisphere [up, down, strength], rim: light from behind [colour, strength], fog: [colour, from, to], back: colours of the sky from the horizon up, wet: puddles 0 to 1
export const PLACE = {
  yard: { name: 'The Block', where: 'Backyard court', sun: [-7, 8, 7], key: ['#ffd9a8', 3.6], sky: ['#a9c4e8', '#8a6a52', 1.5], rim: ['#ff9a5a', 2.2, [6, 5, -6]], fog: ['#e2b48e', 26, 110], back: ['#f2c096', '#9db4cf', '#5f86b8'], env: .5, wet: .12, ground: 'asphalt', expo: 1.65, glow: .8, crowd: [[-6.1, -4.4], [-5.2, -4.9], [-3.9, -5.1], [-1.9, -4.9], [2.2, -5.0], [3.6, -4.8], [5.3, -5.0], [6.3, -4.4], [8.2, -4.2], [-8.4, -4.3], [-7.5, -5.3]], beat: 92 },
  market: { name: 'Night Market', where: 'Lantern Street', sun: [-4, 9, 6], key: ['#ffd8b0', 2.3], sky: ['#5a6aa8', '#7a4a38', .75], rim: ['#ff4a8a', 3.4, [6, 4, -5]], rim2: ['#30d0ff', 2.6, [-6, 4, -4]], fog: ['#1a1c34', 14, 80], back: ['#3a2a4a', '#181a36', '#090a18'], env: .55, wet: .85, ground: 'slab', expo: 1.45, glow: 1, crowd: [[-6.4, -3.9], [-5.6, -4.4], [-4.4, -4.1], [-2.2, -4.5], [-.6, -4.8], [.9, -4.4], [2.0, -4.7], [4.9, -4.2], [6.2, -4.0], [7.2, -4.4], [-7.6, -4.2], [8.6, -4.0]], beat: 104, smoke: [[-7.6, 1.5, -5.0], [8.2, 1.5, -5.0]] },
  harbour: { name: 'Harbour', where: 'Pier 9', sun: [9, 5, 5], key: ['#ffdcc0', 2.5], sky: ['#a8c0d8', '#6a6660', 1.15], rim: ['#8ac0ff', 2.6, [-6, 5, -6]], fog: ['#a9b6c0', 24, 240], back: ['#e8cdb8', '#aebccb', '#7f9ab8'], env: .6, wet: .5, ground: 'concrete', expo: 1.15, glow: .9, crowd: [[-7.3, -3.2], [-6.5, -3.5], [-4.4, -6.2], [-2.3, -6.6], [2.0, -6.5], [5.6, -6.0], [7.2, -3.4], [8.0, -3.6], [-8.4, -3.4]], beat: 84 },
  metro: { name: 'Old Mill Station', where: 'Platform 2', sun: [-2, 9, 5], key: ['#eef6ff', 2.7], sky: ['#c8dcf0', '#6a6458', .95], rim: ['#ffb060', 2.4, [6, 4, -5]], fog: ['#20262a', 18, 60], back: ['#0c1012', '#0c1012', '#0c1012'], env: .5, wet: .3, ground: 'slab', expo: 1.4, glow: .9, crowd: [[-8.3, -2.6], [-7.0, -2.2], [-5.1, -2.7], [5.0, -2.6], [7.0, -2.3], [8.2, -2.7], [-10.4, -2.6], [10.6, -2.5]], beat: 112, train: true },
};
const LOOK = { asphalt: {}, concrete: {}, brick: {}, tile: { env: 1.3 }, slab: {}, metal: { metal: .3 }, corr: { metal: .15, two: 1 }, wood: {}, plaster: {} };
const T = new THREE.TextureLoader(), G = new GLTFLoader(), tex = {};
export const picture = (n, srgb = true, rep = true) => (tex[n] ||= new Promise((ok, no) => T.load('art/' + n + '.webp', (t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (n.startsWith('tex/')) t.flipY = false; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; ok(t); }, undefined, no)));
export const model = (n) => G.loadAsync('models/' + n + '.glb');
const wind = { value: 0 };

// bumps in red and green, roughness in blue: one picture less
function packed(m, extra) {
  m.onBeforeCompile = (s) => { s.uniforms.time = wind;
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#ifdef USE_NORMALMAP\n vec4 pk = texture2D(normalMap, vNormalMapUv); float roughnessFactor = pk.b;\n#else\n float roughnessFactor = roughness;\n#endif').replace('#include <normal_fragment_maps>', '#ifdef USE_NORMALMAP_TANGENTSPACE\n vec3 mapN; mapN.xy = (pk.xy * 2. - 1.) * vec2(normalScale.x, -normalScale.y); mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);\n#endif\n//BUMPS\n');
    if (extra) extra(s); }; return m;
}
async function mats(L, q, mirror) {
  const M = {}, std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: L.env, ...o });
  await Promise.all(Object.entries(LOOK).map(async ([k, o]) => { const [map, normalMap] = await Promise.all([picture('tex/' + k), picture('tex/' + k + '_n', false)]); M[k] = packed(std({ map, normalMap, metalness: o.metal || 0, side: o.two ? THREE.DoubleSide : THREE.FrontSide, envMapIntensity: L.env * (o.env || 1) })); M[k].customProgramCacheKey = () => 'pk'; }));
  const [win, dec, fen] = await Promise.all([picture('tex/windows', true, false), picture('tex/decals', true, false), picture('tex/fence')]);
  M.plain = std({ roughness: .62 }); M.plain.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;\n#ifdef USE_COLOR_ALPHA\n metalnessFactor = vColor.a; roughnessFactor -= vColor.a * .2;\n#endif'); };
  M.glow = new THREE.MeshBasicMaterial({ vertexColors: true, color: C('#ffffff', 5 * L.glow * (q ? 1 : .45)), side: THREE.DoubleSide });
  M.window = std({ map: win, emissiveMap: win, emissive: '#ffffff', roughness: .14, envMapIntensity: L.env * 1.6 }); M.window.emissiveIntensity = L.glow * .9; M.window.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;').replace('#include <color_fragment>', 'diffuseColor.rgb *= .25;'); };
  M.decal = std({ map: dec, transparent: true, alphaTest: .12, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.fence = std({ map: fen, alphaTest: .4, transparent: true, side: THREE.DoubleSide, roughness: .5, metalness: .4 });
  const sway = (k) => (s) => { s.uniforms.time = wind; s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { float w = sin(time * 1.7 + position.x * 1.3 + position.y * .7) + .5 * sin(time * 3.1 + position.x * 3.); transformed.z += w * ${k}; transformed.x += w * ${k} * .5; }`); };
  M.leaf = std({ side: THREE.DoubleSide, roughness: .8 }); M.leaf.onBeforeCompile = sway('.03'); M.cloth = std({ side: THREE.DoubleSide, roughness: .85 }); M.cloth.onBeforeCompile = sway('.035'); M.leaf.customProgramCacheKey = () => 'leaf'; M.cloth.customProgramCacheKey = () => 'cloth';
  M.water = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, color: '#244250', roughness: .3, envMapIntensity: 1 }); M.water.onBeforeCompile = (s) => { s.uniforms.time = wind; s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wp = position;'); s.fragmentShader = 'uniform float time; varying vec3 wp;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', 'vec2 q = wp.xz; float f = 1. / (1. + length(vViewPosition) * .03); vec2 n = vec2(sin(q.x * 1.7 + time + sin(q.y * .9 + time * .6)) + .6 * sin(q.x * 4.3 - time * 1.6 + q.y * 2.), cos(q.y * 2.3 + time * .8 + sin(q.x * 1.1)) + .6 * cos(q.y * 5.1 + time * 1.4 - q.x)) * .11 * f; normal = normalize((viewMatrix * vec4(normalize(vec3(n.x, 1., n.y)), 0.)).xyz);').replace('#include <opaque_fragment>', 'float gl = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight = mix(outgoingLight / max(gl, .001), vec3(.62, .8, 1.), .6) * gl / (1. + gl * 2.4);\n#include <opaque_fragment>'); };
  // the ground: puddles that mirror the scene
  const [map, normalMap] = await Promise.all([picture('tex/' + L.ground), picture('tex/' + L.ground + '_n', false)]);
  M.ground = packed(std({ map, normalMap }), (s) => {
    s.uniforms.wet = { value: L.wet }; s.uniforms.mir = { value: mirror?.rt.texture || null }; s.uniforms.mm = { value: mirror?.m || new THREE.Matrix4() }; s.uniforms.fl = { value: mirror ? 1 : 0 };
    s.vertexShader = 'varying vec3 wp; varying vec4 mp; uniform mat4 mm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wp = position; mp = mm * modelMatrix * vec4(position, 1.);');
    s.fragmentShader = `uniform float wet, fl; uniform sampler2D mir; varying vec3 wp; varying vec4 mp;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }\n` + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n float pn = ns(wp.xz * vec2(.42, .8) + 3.) * .62 + ns(wp.xz * vec2(1.3, 2.1)) * .27 + ns(wp.xz * 5.) * .11; float pud = smoothstep(.02, .12, wet * .78 - .02 - (1. - pn) * .92 + .3 * wet), damp = clamp(wet * 1.1, 0., 1.) * (.55 + .45 * pud); diffuseColor.rgb *= 1. - damp * .48; diffuseColor.rgb *= .9 + .2 * ns(wp.xz * .35 + 9.);')
      .replace('//BUMPS', '\n vec3 flat_ = normalize(vNormal); normal = normalize(mix(normal, flat_, pud * .96)); roughnessFactor = mix(roughnessFactor * (1. - damp * .45), .05, pud);')
      .replace('#include <opaque_fragment>', `if (fl > .5) { vec2 u = mp.xy / mp.w; vec2 b = (normal - flat_).xy; float ro = mix(.62, .02, pud); vec3 r = vec3(0.); r += texture2D(mir, u + b * .05, ro * 5.5).rgb; r += texture2D(mir, u + b * .09 + vec2(0., ro * .05), ro * 6.).rgb; r += texture2D(mir, u + b * .07 - vec2(0., ro * .04), ro * 6.).rgb; r /= 3.; float fr = .04 + .96 * pow(1. - clamp(dot(normalize(vViewPosition), flat_), 0., 1.), 4.); outgoingLight += r * min(1., fr * 1.5 + .06) * mix(damp * .55, 1., pud); }\n#include <opaque_fragment>`);
  }); M.ground.customProgramCacheKey = () => 'ground'; M.ground.envMapIntensity = L.env * (mirror ? .35 : 1);
  return M;
}
// draws the scene upside down for the wet ground
class Mirror {
  constructor(q) { this.rt = new THREE.WebGLRenderTarget(q > 1 ? 768 : 448, q > 1 ? 432 : 252, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.PerspectiveCamera(); this.m = new THREE.Matrix4(); this.hide = []; this.clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)]; }
  draw(view) {
    const { r, scene, cam } = view, c = this.cam; cam.updateMatrixWorld(); const p = cam.position, d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); c.position.set(p.x, -p.y, p.z); c.up.set(0, -1, 0); c.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld();
    this.m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); const old = r.shadowMap.autoUpdate, tm = r.toneMapping; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; for (const o of this.hide) o.visible = false; const cp = r.clippingPlanes; r.clippingPlanes = this.clip; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(null); r.clippingPlanes = cp; for (const o of this.hide) o.visible = true; r.shadowMap.autoUpdate = old; r.toneMapping = tm;
  }
}
const dome = (c, k = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C(c[0], k) }, b: { value: C(c[1], k) }, c: { value: C(c[2], k) } }, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 a, b, c; varying vec3 v; void main(){ float y = v.y; vec3 k = mix(a, b, smoothstep(-.02, .16, y)); gl_FragColor = vec4(mix(k, c, smoothstep(.12, .6, y)), 1.); }' })); m.frustumCulled = false; m.renderOrder = -9; return m; };
function light(view, L) {                               // what shiny things mirror
  const s = new THREE.Scene(), card = (c, k, p, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c, k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 1, 0); s.add(m); }; s.add(dome(L.back, 1)); const f = new THREE.Mesh(new THREE.CircleGeometry(50, 20), new THREE.MeshBasicMaterial({ color: C(L.sky[1], .35) })); f.rotation.x = -Math.PI / 2; f.position.y = -.5; s.add(f); card(L.key[0], 6, L.sun, 5, 5); card(L.rim[0], 3, L.rim[2], 3, 6); if (L.rim2) card(L.rim2[0], 3, L.rim2[2], 3, 6); const g = new THREE.PMREMGenerator(view.r), t = g.fromScene(s, .03).texture; g.dispose(); return t;
}
export class Stage {
  constructor(id) { this.id = id; this.L = PLACE[id]; this.o = new THREE.Group(); this.t = 0; this.excite = 0; }
  async load(view, skip = []) {
    const { L, o, id } = this, q = view.q; if (q) { this.mirror = new Mirror(q); this.mirror.hide = []; } const [g, M] = await Promise.all([model('place_' + id), mats(L, q, this.mirror)]);
    g.scene.traverse((m) => { if (!m.isMesh) return; const n = m.material.name.split('.')[0]; m.material = M[n] || M.plain; m.receiveShadow = n !== 'glow'; if (n === 'ground') { this.mirror?.hide.push(m); m.frustumCulled = false; } if (/^train/.test(m.name) || /^train/.test(m.parent?.name || '')) (this.train ||= []).push(m); if (id === 'yard' && ['cloth', 'leaf', 'fence'].includes(n)) m.castShadow = q > 1; }); o.add(g.scene);
    if (this.train) for (const m of this.train) m.position.x = -90;
    o.add(dome(L.back)); view.scene.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]); view.scene.background = new THREE.Color(L.back[0]); view.scene.environment = light(view, L); view.exposure = L.expo; if (view.bloom) view.bloom.strength = id === 'market' ? .55 : .32;
    // light
    o.add(new THREE.HemisphereLight(L.sky[0], L.sky[1], L.sky[2])); const k = this.key = new THREE.DirectionalLight(L.key[0], L.key[1]); k.castShadow = true; const z = [1024, 1536, 2048][q]; k.shadow.mapSize.set(z, z); Object.assign(k.shadow.camera, { left: -5, right: 5, top: 4.2, bottom: -3, near: 1, far: 30 }); k.shadow.bias = -.0006; k.shadow.normalBias = .025; k.shadow.radius = 3; o.add(k, k.target);
    const u = view.rim; u.rc1.value.copy(C(L.rim[0], L.rim[1])); u.rd1.value.set(...L.rim[2]).normalize(); u.rc2.value.copy(L.rim2 ? C(L.rim2[0], L.rim2[1]) : C('#000000')); if (L.rim2) u.rd2.value.set(...L.rim2[2]).normalize();
    await this.watchers(skip); if (L.smoke) this.steam(L.smoke); view.scene.add(o); view.before = this.mirror ? () => { this.skipMirror ? 0 : this.mirror.draw(view); } : null; this.view = view; return this;
  }
  async watchers(skip) {
    const map = await picture('crowd', true, false), who = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !skip.includes(['dario', '', '', 'lena', '', '', 'otto', 'jun'][i])), tint = C('#ffffff').lerp(C(this.L.key[0]), .5).multiplyScalar(.95); this.crowd = [];
    this.L.crowd.forEach(([x, z], i) => { const w = who[(i * 5 + 2) % who.length], g = new THREE.PlaneGeometry(1.1, 2.2), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map, alphaTest: .45, color: tint, side: THREE.DoubleSide })); g.translate(0, 1.09, 0); m.position.set(x, 0, z); m.scale.x = i % 2 ? 1 : -1; const c = { m, w, f: -1, ph: i * 1.7, last: 0 }; this.crowd.push(c); this.frame(c, i % 2);
      const s = new THREE.Mesh(new THREE.CircleGeometry(.42, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .34, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.set(x, .012, z); s.scale.y = .5; this.o.add(m, s); this.mirror?.hide.push(s); });
  }
  frame(c, f) { if (c.f === f) return; c.f = f; const u = c.m.geometry.attributes.uv, x = c.w / 8, y = 1 - (f + 1) / 4; u.setXY(0, x, y + .25); u.setXY(1, x + .125, y + .25); u.setXY(2, x, y); u.setXY(3, x + .125, y); u.needsUpdate = true; }
  steam(at) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c); this.puffs = []; for (const p of at) for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, color: '#ffd8c0' })); this.puffs.push({ s, p, t: i / 6 }); this.o.add(s); } }
  // people get excited when something big happens
  cheer(k) { this.excite = Math.max(this.excite, k); }
  update(dt, cx = 0) {
    this.t += dt; wind.value = this.t; this.excite = Math.max(0, this.excite - dt * .45); const e = this.excite, L = this.L; this.key.position.set(L.sun[0] + cx, L.sun[1], L.sun[2]); this.key.target.position.set(cx, 1, 0);
    for (const c of this.crowd) { const beat = Math.floor(this.t * (e > .25 ? 4.4 : .5) + c.ph), up = e > .25 && (c.ph * 7.3) % 1 < e * 1.4; this.frame(c, up ? 2 + beat % 2 : beat % 2); c.m.position.y = up ? Math.abs(Math.sin(this.t * 9 + c.ph)) * .07 * e : 0; c.m.scale.y = 1 + Math.sin(this.t * 1.6 + c.ph) * .004; }
    if (this.puffs) for (const p of this.puffs) { p.t = (p.t + dt * .22) % 1; p.s.position.set(p.p[0] + Math.sin(p.t * 5 + p.p[0]) * .25, p.p[1] + p.t * 2.4, p.p[2]); p.s.scale.setScalar(.6 + p.t * 2.2); p.s.material.opacity = Math.sin(p.t * Math.PI) * .22; }
    if (this.train) { const T = 46, u = (this.t + 34) % T; let x; if (u < 7) x = -90 + 90 * (1 - (1 - u / 7) ** 2); else if (u < 17) x = 0; else x = Math.min(120, (u - 17) ** 2 * 1.3); this.arrive = u < 6 ? u / 6 : u > 17 && u < 25 ? 1 - (u - 17) / 8 : 0; for (const m of this.train) { m.position.x = x; m.visible = x < 110; } }
  }
  dispose() { this.o.removeFromParent(); this.o.traverse((m) => { m.geometry?.dispose(); if (m.material) m.material.dispose(); }); this.mirror?.rt.dispose(); this.view.scene.environment?.dispose(); this.view.before = null; }
}
