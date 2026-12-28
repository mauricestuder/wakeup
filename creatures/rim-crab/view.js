// Shows the rim crab in two places: a sunny meadow and a cold shipyard. Everything around the crab is made in code.
import * as THREE from 'three';
import { loadCrowd } from './crab-crowd.js';
import { Herd } from './crab-herd.js';
import { brush, painter, setMood, mood } from './painterly.js';

const $ = id => document.getElementById(id), TAU = Math.PI * 2, TILE = 6;
const ask = new URLSearchParams(location.search);          // ?place=shipyard&clip=Walk&t=0.3&yaw=30&pitch=20&far=1.6 freezes a picture (for tests)
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, span = (a, b) => a + (b - a) * rnd();
const SPEED = { Idle: [0, 0], Walk: [0, .095 / (.58 * .9)], Scuttle: [.075 / (.56 * .6), 0] };       // metres a second (x, z), fits the steps of the clips

const gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false });
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .05, 60), clock = new THREE.Clock();
const paint = painter(gl);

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
    ridge(g, w, h - 20, 230, 2, '#9fc2d6', '#c3dbdf'); ridge(g, w, h, 150, 4, '#8fb3bd', '#b4d0cc');
    for (const x of [500, 2300]) { g.fillStyle = '#94b3b6'; for (let i = 0; i < 6; i++) g.fillRect(x + i * 95, h - 170 + (i % 3) * 10, 20, 190); g.fillRect(x - 20, h - 178, 400, 22); dab(g, x + 120, h - 176, 80, 12, 0, '#6f9a62', .9); dab(g, x + 300, h - 176, 60, 10, 0, '#6f9a62', .9); }
    ridge(g, w, h + 20, 100, 7, '#8db09a', '#a9c6a4');
    for (let i = 0; i < 260; i++) { const x = rnd() * w, r = span(9, 26); dab(g, x, h - span(14, 34), r * 1.2, r, 0, pick(['#6d9382', '#7a9f86', '#86a98a']), .95); dab(g, x - r * .3, h - 28 - r * .4, r * .6, r * .4, 0, '#a3bf90', .7); }
    const mist = g.createLinearGradient(0, h - 90, 0, h); mist.addColorStop(0, '#d3e2dc00'); mist.addColorStop(1, '#d3e2dc'); g.fillStyle = mist; g.fillRect(0, h - 90, w, 90);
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
  meadow: () => canvas(2048, 2048, (g, w) => {              // broad strokes: sunny yellow green, some olive, bare earth
    g.fillStyle = '#a4ae4c'; g.fillRect(0, 0, w, w); wrapDabs(g, w, 170, 90, 260, ['#98a447', '#b1b956', '#a0ab4b', '#8f9c44'], .6, .34); wrapStrokes(g, w, 800, 60, 260, ['#98a446', '#b3bb58', '#aab350', '#8d9a43', '#babf60'], .5);
    for (let i = 0; i < 9; i++) { const x = rnd() * w, y = rnd() * w; for (let k = 0; k < 16; k++) wrapStrokes(g, w, 1, 60, 200, ['#a08a55', '#94794a', '#b39c66'], .75, [x + span(-120, 120), y + span(-60, 60)]); }
    wrapStrokes(g, w, 420, 14, 60, ['#c6c96c', '#84934a', '#b5bb5a'], .6);
  }),
  shipyard: () => canvas(1024, 1024, (g, w) => {
    g.fillStyle = '#596064'; g.fillRect(0, 0, w, w); wrapStrokes(g, w, 420, 50, 200, ['#4f575b', '#656c6d', '#585f60', '#6e726e'], .5); wrapStrokes(g, w, 34, 30, 110, ['#6a4633', '#5f473c'], .5); wrapStrokes(g, w, 160, 8, 34, ['#454c4f', '#787d7b'], .5);
    g.strokeStyle = '#31383b'; g.lineWidth = 7; g.strokeRect(0, 0, w, w); g.fillStyle = '#b08a3a'; g.globalAlpha = .55; for (let y = 0; y < w; y += 128) g.fillRect(700, y, 34, 84); g.globalAlpha = 1; wrapStrokes(g, w, 130, 10, 46, ['#596064', '#4f575b'], .85);
  })
};
function wrapStrokes(g, w, n, l0, l1, colors, alpha, at) {  // flat brush strokes with cut ends, mostly one way
  for (let i = 0; i < n; i++) { const x = at ? at[0] : rnd() * w, y = at ? at[1] : rnd() * w, l = span(l0, l1), h = l * span(.1, .3), a = span(-.35, .35), k = [rnd(), rnd()]; g.fillStyle = pick(colors); g.globalAlpha = alpha;
    for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) { if (x + dx < -l || x + dx > w + l || y + dy < -l || y + dy > w + l) continue; g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.beginPath(); g.moveTo(-l / 2, -h * k[0]); g.lineTo(l * .4, -h * .6); g.lineTo(l / 2, h * k[1] * .5); g.lineTo(-l * .38, h * .5); g.fill(); g.restore(); } } g.globalAlpha = 1;
}

// ---- places -------------------------------------------------------------------------------
const roll = { value: new THREE.Vector2() };               // how far the ground has moved under the crab
function wrap(s) {                                         // instances repeat every TILE metres and grow small at the edge
  s.uniforms.roll = roll;
  s.vertexShader = 'uniform vec2 roll; uniform float time;\n' + s.vertexShader.replace('#include <project_vertex>', `
    vec4 at = instanceMatrix * vec4(0., 0., 0., 1.); vec2 to = mod(at.xz - roll + ${(TILE / 2).toFixed(2)}, vec2(${TILE}.)) - ${(TILE / 2).toFixed(2)};
    float grow = 1. - smoothstep(${TILE * .36}, ${TILE * .49}, length(to));
    vec3 part = mat3(instanceMatrix) * transformed * grow; part.x += sin(time * 1.7 + to.x * 3. + to.y * 2.) * part.y * .12;
    vec4 mvPosition = viewMatrix * vec4(part + vec3(to.x, at.y, to.y), 1.); gl_Position = projectionMatrix * mvPosition;`)
    .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(part + vec3(to.x, at.y, to.y), 1.);');
}
const turnY = a => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), S = Math.sin, C = Math.cos;
function blades(list) {                                    // each blade: [angle, foot, length, width, height, colour at the foot, colour at the tip]
  const v = [], c = [], n = [], col = new THREE.Color();
  for (const [a, foot, len, wide, high, low, top] of list) {
    const rows = [0, .35, .7, 1].map(t => { const r = foot + len * t * t * .9 + len * t * .1, w = wide * [.55, 1, .7, 0][Math.round(t * 3)] / 2; return [C(a) * r, high * (t * 1.35 - t * t * .35), S(a) * r, -S(a) * w, C(a) * w, t]; });
    for (let i = 0; i < 3; i++) { const [x, y, z, dx, dz, t] = rows[i], [X, Y, Z, DX, DZ, U] = rows[i + 1], A = [x - dx, y, z - dz, t], B = [x + dx, y, z + dz, t], D = [X + DX, Y, Z + DZ, U], E = [X - DX, Y, Z - DZ, U];
      for (const p of i < 2 ? [A, B, D, A, D, E] : [A, B, D]) { v.push(p[0], p[1], p[2]); n.push(0, 1, 0); col.set(low).lerp(new THREE.Color(top), p[3]); c.push(col.r, col.g, col.b); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
function field(g, spots, tints) {
  const m = new THREE.InstancedMesh(g, brush(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), { flat: 1, ragged: .1, ink: false, vertex: wrap }), spots.length), M = new THREE.Matrix4();
  spots.forEach(([x, z, s, h = 1], i) => { M.compose(new THREE.Vector3(((x % TILE) + TILE) % TILE, 0, ((z % TILE) + TILE) % TILE), turnY(rnd() * TAU), new THREE.Vector3(s, s * h, s)); m.setMatrixAt(i, M); m.setColorAt(i, new THREE.Color(pick(tints))); });
  m.frustumCulled = false; m.receiveShadow = true; return m;
}
function plants(stones) {
  const o = new THREE.Group(), fan = (n, len, wide, high, low, top) => blades(Array.from({ length: n }, (_, i) => [i * 2.4 + span(-.3, .3), .008, len * span(.5, 1.1), wide * span(.7, 1.2), high * span(.55, 1.1), low, top]));
  const lawn = [], q = TAU / TILE; for (let i = 0; i < 5200; i++) { let x, z, d; do { x = span(0, TILE); z = span(0, TILE); d = S(x * q * 2) + S(z * q * 3 + 1) + S((x + z) * q * 4) + S((x - z) * q * 5 + 2) * .7; } while (d < span(.2, 1.9)); lawn.push([x, z, span(.4, .95), span(.7, 1.15)]); }
  o.add(field(fan(6, .035, .011, .075, '#9ca749', '#c2c866'), lawn, ['#fff', '#f1f4e0', '#dfe8c4', '#cfdcb0']));
  const by = (n, r0, r1, s0, s1) => stones.flatMap(([r, x, z]) => Array.from({ length: Math.ceil(n * (r + .06) * 5) }, () => { const a = rnd() * TAU, d = r * span(r0, r1); return [x + C(a) * d * 1.2, z + S(a) * d, span(s0, s1) * (.55 + r * 1.7)]; }));
  o.add(field(fan(9, .07, .017, .15, '#46592f', '#859848'), [...by(16, .85, 1.35, .6, 1.2), ...lawn.filter((_, i) => i % 52 === 0).map(([x, z]) => [x, z, span(.4, .75)])], ['#fff', '#d6e2c0', '#b9cfa6']));   // dark tufts
  o.add(field(fan(7, .13, .034, .13, '#4a642f', '#9caf50'), by(4, .95, 1.4, .6, 1.1), ['#fff', '#d9e6c0']));                                                                                               // broad leaves
  const petals = []; for (let k = 0; k < 5; k++) petals.push([k * TAU / 5, .002, .021, .021, .006, '#a82a2c', '#ee5a4a']);
  const bloom = blades(petals), stem = blades([[0, 0, .012, .005, .118, '#486a2c', '#7f9a3a'], [2, 0, .05, .012, .07, '#486a2c', '#8ca83e'], [4, 0, .05, .011, .05, '#486a2c', '#8ca83e']]); bloom.rotateZ(.35); bloom.translate(.012, .118, 0);
  for (const k of ['position', 'normal', 'color']) { const a = stem.attributes[k].array, b = bloom.attributes[k].array, c = new Float32Array(a.length + b.length); c.set(a); c.set(b, a.length); stem.setAttribute(k, new THREE.BufferAttribute(c, 3)); }
  o.add(field(stem, [...by(3.5, 1.1, 1.9, .8, 1.4), ...Array.from({ length: 26 }, () => [span(0, TILE), span(0, TILE), span(.55, .95)])], ['#fff', '#ffe9dc'])); return o;
}
function rock(r, tones) {                                  // a block cut by some planes: big flat faces, moss on top
  const g = new THREE.IcosahedronGeometry(1, 14), p = g.attributes.position, cuts = [[new THREE.Vector3(span(-.12, .12), 1, span(-.12, .12)).normalize(), span(.5, .62)]], v = new THREE.Vector3(), c = [];
  for (let i = 0; i < 13; i++) { const a = i * 2.4 + span(-.4, .4), y = i % 3 === 0 ? span(.45, .8) : span(-.1, .4), k = Math.sqrt(1 - y * y); cuts.push([new THREE.Vector3(C(a) * k, y, S(a) * k), span(.72, .98)]); }
  const hit = d => { let best = 9, n = 0; cuts.forEach(([m, q], i) => { const t = m.dot(d); if (t > .01 && q / t < best) { best = q / t; n = i; } }); return [best, n]; };
  const shades = cuts.map(() => new THREE.Color(pick(tones))), moss = new THREE.Color('#7f9438'), N = [];
  for (let i = 0; i < p.count; i += 3) {
    v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(new THREE.Vector3().fromBufferAttribute(p, i + k)); v.normalize(); const [b, f] = hit(v), n = cuts[f][0], green = n.y > .4 && S(v.x * b * 7 + r * 90) + S(v.z * b * 9 + r * 50) > 1.05;
    for (let k = 0; k < 3; k++) { N.push(n.x, n.y, n.z); const s = green ? moss : shades[f]; c.push(s.r, s.g, s.b); }
  }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); v.multiplyScalar(Math.min(1.5, hit(v)[0]) * r); p.setXYZ(i, v.x * 1.25, Math.max(v.y, -r * .3), v.z); }
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const m = solid(g, '#fff', .9); m.material.vertexColors = true; return m;
}
const solid = (g, color, rough = .85, metal = 0) => { const m = new THREE.Mesh(g, brush(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }), { size: 2.2, ragged: .22 })); m.castShadow = m.receiveShadow = true; return m; };
function pool(w, d, tint = '#fff') {                                      // still water with the painted sky in it
  const t = canvas(1024, 512, (g, W, H) => {
    g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, k = .84 + .09 * S(a * 3 + 1) + .05 * S(a * 7); g.lineTo(W / 2 + C(a) * W / 2 * k, H / 2 + S(a) * H / 2 * k); } g.closePath(); g.fillStyle = '#6d6a45'; g.fill(); g.clip();
    g.translate(W / 2, H / 2); g.scale(.93, .9); g.translate(-W / 2, -H / 2); g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, k = .84 + .09 * S(a * 3 + 1) + .05 * S(a * 7); g.lineTo(W / 2 + C(a) * W / 2 * k, H / 2 + S(a) * H / 2 * k); } g.closePath(); g.clip();
    const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#5d7f86'); f.addColorStop(.4, '#8db4cf'); f.addColorStop(1, '#a9c8dc'); g.fillStyle = f; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const y = rnd() * H, l = span(60, 260), x = rnd() * W; g.globalAlpha = .6; g.fillStyle = pick(y < H * .4 ? ['#4c6b66', '#6c8f8c', '#7fa5ae'] : ['#e8eef0', '#7ea7c6', '#b9d3e2', '#6f97b3']); g.fillRect(x - l / 2, y, l, span(3, 10)); } g.globalAlpha = 1;
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, color: tint, transparent: true, depthWrite: false })); return m;
}
function tin() {                                           // a food tin, 7.5 x 11 cm: shows the size, and what the openers are for
  const o = new THREE.Group(), label = canvas(512, 256, (g, w, h) => { g.fillStyle = '#d8c79c'; g.fillRect(0, 0, w, h); g.fillStyle = '#a63d25'; g.fillRect(0, 60, w, 130); g.fillStyle = '#e8d9b0'; for (const x of [130, 386]) { g.beginPath(); g.ellipse(x, 125, 62, 34, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + 48, 125); g.lineTo(x + 92, 96); g.lineTo(x + 92, 154); g.fill(); dab(g, x - 32, 118, 6, 6, 0, '#5a2a1a', 1); } wrapDabs(g, w, 26, 4, 18, ['#6a4430', '#c9b88f'], .5); });
  const body = solid(new THREE.CylinderGeometry(.0375, .0375, .096, 28, 1, true), '#fff', .7); body.material.map = label; body.position.y = .055; const tube = solid(new THREE.CylinderGeometry(.0368, .0368, .108, 28), '#8f9290', .4, .7); tube.position.y = .055;
  for (const y of [.002, .108]) { const r = solid(new THREE.TorusGeometry(.0375, .002, 8, 32), '#a5a8a5', .35, .7); r.rotation.x = Math.PI / 2; r.position.y = y; o.add(r); } o.add(body, tube); return o;
}
function place(kind) {
  const o = new THREE.Group(), meadow = kind === 'meadow'; o.things = [];
  const dome = new THREE.Group(), pic = sky[kind](); pic.wrapS = THREE.RepeatWrapping; pic.repeat.x = 2; pic.colorSpace = THREE.SRGBColorSpace;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 15, 64, 1, true), new THREE.MeshBasicMaterial({ map: pic, side: THREE.BackSide, fog: false, toneMapped: false })); wall.position.y = 7.2;
  const lid = new THREE.Mesh(new THREE.CircleGeometry(24.2, 48), new THREE.MeshBasicMaterial({ color: meadow ? '#2f6fae' : '#26323b', side: THREE.BackSide, fog: false, toneMapped: false })); lid.rotation.x = -Math.PI / 2; lid.position.y = 14.6; dome.add(wall, lid); o.add(dome); o.dome = dome;
  const map = floor[kind](); map.wrapS = map.wrapT = THREE.RepeatWrapping; const size = 60, per = TILE / 2; map.repeat.set(size / per, size / per);
  const mat = brush(new THREE.MeshStandardMaterial({ map, roughness: 1 }), { size: 1.4, ragged: .12, flat: 1, ink: false });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(size / 2, 64), mat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; o.add(ground); o.ground = ground; o.map = map; o.per = per;
  const put = (m, x, z, turn = rnd() * TAU, y = 0) => { m.rotation.y = turn; m.position.set(x, y, z); m.userData.home = [x, z]; o.things.push(m); o.add(m); return m; };
  put(tin(), -.56, .33, 2.4);
  if (meadow) {
    const warm = ['#a88a6c', '#b4967a', '#97795f'], grey = ['#6d6a68', '#7b7672', '#625f61'], stones = [[.27, -1.0, -.72, grey], [.13, -.62, -1.02, warm], [.34, 1.15, -1.15, grey], [.16, .72, -1.32, warm], [.075, .86, .62, warm], [.05, -.78, .72, grey], [.24, -1.75, .55, warm], [.11, 1.5, -.55, warm], [.2, 1.7, 1.5, grey], [.3, -.5, 2.4, grey], [.15, .3, -2.1, warm]];
    o.plants = plants(stones); o.add(o.plants); for (const [r, x, z, t] of stones) put(rock(r, t), x, z); put(pool(1.7, .95), -.35, -1.75, .25, .004); put(pool(.9, .5), 1.25, .15, -.4, .004);
  }
  else {
    put(pool(1.5, .8, '#7d8c96'), .75, -1.7, .2, .004); put(pool(.8, .45, '#7d8c96'), -1, .95, -.5, .004);
    const plate = solid(new THREE.BoxGeometry(.8, .012, .5), '#6b3a28', .8, .2); put(plate, -1.3, -1, .5, .008);
    for (const [x, z, a] of [[1.45, -1.1, .3], [1.62, -1.02, .36]]) { const p = solid(new THREE.CylinderGeometry(.07, .07, 1.3, 20, 1, true), '#5f3a2c', .75, .3); p.material.side = THREE.DoubleSide; p.geometry.rotateZ(Math.PI / 2); put(p, x, z, a, .07); }
    const box = solid(new THREE.BoxGeometry(.42, .34, .34), '#3f5a5e', .7, .2); put(box, -1.65, .4, .4, .17); const drum = solid(new THREE.CylinderGeometry(.15, .15, .46, 28), '#a86a24', .6, .3); put(drum, -1.45, -1.55, 0, .23);
    for (const y of [-.08, .08]) { const r = solid(new THREE.TorusGeometry(.151, .006, 6, 32), '#8a531c', .6, .3); r.rotation.x = Math.PI / 2; r.position.y = y; drum.add(r); }
  }
  const sun = new THREE.DirectionalLight(meadow ? '#fff0cf' : '#a9cbe6', meadow ? 3.3 : 1.7); sun.position.set(...(meadow ? [-1.7, 2.7, 1.6] : [1.6, 2.6, -1.2])); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .004; sun.shadow.radius = meadow ? 2 : 5;
  Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: .5, far: 7 }); o.add(sun, sun.target); o.sun = sun; o.rays = sun.position.clone();
  if (!meadow) { const lamp = new THREE.SpotLight('#ffa860', 4.2, 0, .5, .8, 0); lamp.position.set(-2.4, 1.7, 1.9); lamp.target.position.set(0, .2, 0); o.add(lamp, lamp.target); }
  o.fog = new THREE.Fog(meadow ? '#cfdcc9' : '#7e8e93', 3.5, meadow ? 20 : 17);
  o.shade = new THREE.Color(meadow ? '#a4ae4c' : '#596064').multiply(new THREE.Color().setRGB(...(meadow ? [.30, .41, .56] : [.19, .26, .33])));
  o.mood = meadow ? { sunHi: [1.24, 1.14, .93], sunLo: [.80, .66, .54], shadeUp: [.30, .41, .56], shadeDown: [.27, .29, .20], glint: [1.0, 1.06, 1.05] } : { sunHi: [.72, .88, 1.0], sunLo: [.50, .63, .74], shadeUp: [.19, .26, .33], shadeDown: [.13, .16, .19], glint: [.62, .76, .84] };
  return o;
}

// ---- the crab, the buttons, the camera ------------------------------------------------------
const places = {}; let here, crowd, herd, many = 1, clip = ask.get('clip') || 'Idle', speed = new THREE.Vector2();
const mark = (box, v) => { for (const b of $(box).children) b.setAttribute('aria-pressed', b.dataset.v === v); };
function go(kind) { if (here) scene.remove(here); here = places[kind] ??= place(kind); scene.add(here); scene.fog = here.fog; setMood(here.mood); if (herd) herd.stale = true; stage(); mark('places', kind); }
function play(name) { clip = name; mark('clips', name); herd?.play(name); }
function gather(n) {                                       // one crab in the middle, or a herd around it
  many = n; herd.gather(n); $('many').value = Math.log10(n) * 100; $('many').setAttribute('aria-valuetext', n + (n === 1 ? ' crab' : ' crabs')); $('amount').textContent = n.toLocaleString('en') + (n === 1 ? ' crab' : ' crabs');
  if (!ask.has('far')) look.far = n === 1 ? 1.95 : herd.reach < 17 ? Math.min(12, 2.9 + herd.reach * 1.5) : 12 + (herd.reach - 17) * .12; stage();
}
function stage() {                                         // a big herd needs a wide land and a far sky
  if (!herd || !here) return; const k = Math.max(1, (herd.reach + 12) * 1.25 / 24); cam.near = Math.min(.5, .05 * k); cam.far = 60 * k * 1.4; cam.updateProjectionMatrix(); here.dome.scale.setScalar(k); for (const t of here.things) t.visible = many === 1; if (here.plants) here.plants.visible = k === 1;
  if (here.k !== k) { here.k = k; here.ground.geometry.dispose(); here.ground.geometry = new THREE.CircleGeometry(30 * k, 64); here.map.repeat.setScalar(60 * k / here.per); }
}
const from = new THREE.Vector3();
function light() {                                         // the shadow picture follows the camera in big herds
  const s = here.sun, c = s.shadow.camera, all = herd.reach + 1.2, big = all > 14, r = many === 1 ? 1.2 : Math.min(all, 14); from.set(0, 0, 0); if (big) { from.set(-Math.sin(look.yaw), 0, -Math.cos(look.yaw)).multiplyScalar(8).add(cam.position); from.set(Math.round(from.x), 0, Math.round(from.z)); }
  s.position.copy(here.rays).add(from); s.target.position.copy(from); s.target.updateMatrixWorld(); if (c.right !== r) { Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: many === 1 ? .5 : -r, far: many === 1 ? 7 : r + 8 }); c.updateProjectionMatrix(); }
}
$('places').onclick = e => e.target.dataset.v && go(e.target.dataset.v); $('many').oninput = e => { if (!herd) return; const n = 10 ** (e.target.value / 100), k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); gather(Math.round(n / k) * k); }; $('clips').onclick = e => e.target.dataset.v && play(e.target.dataset.v);

const num = (k, d) => ask.has(k) ? +ask.get(k) : d, look = { yaw: num('yaw', 28) * Math.PI / 180, pitch: num('pitch', 13) * Math.PI / 180, far: num('far', 1.95), touched: ask.has('yaw') || matchMedia('(prefers-reduced-motion: reduce)').matches };
const fingers = new Map(); const el = $('view');
el.onpointerdown = e => { el.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); look.touched = true; };
el.onpointerup = el.onpointercancel = e => fingers.delete(e.pointerId);
const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, zoom = k => { look.far = Math.min(many === 1 ? 3.4 : Math.max(13, herd.reach * .9), Math.max(.75, look.far * k)); };
el.onpointermove = e => { const f = fingers.get(e.pointerId); if (!f) return; const two = fingers.size === 2 && gap(), dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; if (two) zoom(two / gap()); else if (fingers.size === 1) { look.yaw -= dx * .007; look.pitch = Math.min(1.35, Math.max(.03, look.pitch + dy * .006)); } };
el.addEventListener('wheel', e => { e.preventDefault(); look.touched = true; zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
function size() { paint.size(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

let slow = 0;                                              // slow device: fewer pixels
function ease(dt) { slow = slow * .95 + dt * .05; if (slow > .03 && mood.time.value > 2 && gl.getPixelRatio() > 1) { gl.setPixelRatio(Math.max(1, gl.getPixelRatio() * .8)); slow = 0; size(); } }
function frame(dt) {
  mood.time.value += dt; if (!look.touched) look.yaw = .49 + Math.sin(mood.time.value * .16) * .75;
  const want = SPEED[clip]; const k = 1 - Math.exp(-dt * 9); speed.x += (want[0] - speed.x) * k; speed.y += (want[1] - speed.y) * k; roll.value.addScaledVector(speed, dt);
  here.map.offset.set(roll.value.x / here.per, -roll.value.y / here.per);
  for (const m of here.things) { const w = v => ((v + TILE / 2) % TILE + TILE) % TILE - TILE / 2; m.position.x = w(m.userData.home[0] - roll.value.x); m.position.z = w(m.userData.home[1] - roll.value.y); const d = Math.hypot(m.position.x, m.position.z), s = 1 - Math.min(1, Math.max(0, (d - TILE * .42) / (TILE * .08))); m.scale.setScalar(Math.max(.001, s)); }
  const far = look.far * Math.max(1, .95 / cam.aspect); here.fog.near = Math.max(3.5, far * 1.15); here.fog.far = here.fog.near + 17 * (here.k ?? 1); cam.position.set(Math.sin(look.yaw) * Math.cos(look.pitch) * far, .24 + Math.sin(look.pitch) * far, Math.cos(look.yaw) * Math.cos(look.pitch) * far); cam.position.y = Math.max(.05, cam.position.y); cam.lookAt(0, .23, 0);
  if (herd) { light(); if (herd.stale && many > 1) herd.shoot(here.rays, here.shade); herd.update(dt, cam); } gl.info.reset(); paint.render(scene, cam);
}
go(ask.get('place') === 'shipyard' ? 'shipyard' : 'meadow'); mark('clips', clip); frame(0);
gl.info.autoReset = false; let pictures = 0, since = performance.now();
function count() {                                         // pictures a second, and what is really drawn
  pictures++; const now = performance.now(); if (now - since < 700) return; const n = crowd.counts, tris = n.reduce((s, k, i) => s + k * crowd.levels[i].triangles, 0) + herd.flat * 2;
  $('numbers').textContent = `${Math.round(pictures * 1000 / (now - since))} fps, ${tris.toLocaleString('en')} crab triangles` + (many > 1 ? `, ${(n[0] + n[1] + n[2]).toLocaleString('en')} models and ${herd.flat.toLocaleString('en')} pictures in view` : ''); pictures = 0; since = now;
}
loadCrowd('', { max: 1000, near: ask.has('level') ? [[99, 99], [0, 99], [0, 0]][+ask.get('level')] : undefined, material: (m, vertex) => { if (m.map) m.map.anisotropy = 8; return brush(m, { size: 3.2, ragged: .075, vertex }); } }).then(c => {
  crowd = c; herd = new Herd(gl, c); herd.clip = clip; scene.add(c.group, herd.group); gather(num('herd', 1)); $('wait').remove();
  if (ask.has('t')) { frame(0); frame(+ask.get('t')); } else gl.setAnimationLoop(() => { const dt = clock.getDelta(); ease(Math.min(dt, .2)); frame(Math.min(.05, dt)); count(); }); document.body.dataset.ready = 1;
}, e => { $('wait').textContent = 'The crab could not be loaded. Please reload the page.'; console.error(e); });
