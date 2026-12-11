// Builds everything you see around the track: road, kerbs, barriers, tunnel,
// terrain, sky and scenery. One theme per circuit.
import * as THREE from '../vendor/three.module.min.js';
import { TUNNEL, BRIDGE } from './tracks.js';

// ---------- small helpers
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += vnoise(x * f, z * f) * amp; f *= 2.03; amp *= 0.5; }
  return s;
}
// Sharp ridges (mountain crests) from folded noise.
function ridged(x, z, oct = 5) {
  let s = 0, amp = 0.5, f = 1, w = 1;
  for (let i = 0; i < oct; i++) {
    let r = 1 - Math.abs(vnoise(x * f, z * f) * 2 - 1);
    r *= r * w; w = Math.min(1, r * 2);
    s += r * amp; f *= 2.07; amp *= 0.5;
  }
  return s;
}
const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- themes
export const THEMES = {
  alpen: {
    skyTop: 0x2f6fca, skyHorizon: 0xd4e6f5, fog: [0xc9dcec, 160, 950],
    hemi: [0xdcefff, 0x5a7040, 1.05], sun: [0xfff3dc, 2.2], sunDir: [-0.5, 0.8, 0.35],
    asphalt: '#4a4c50', line: '#f2f2f2', centre: true,
    ground: [0x5f8f3a, 0x48702c], rock: 0x7d7d78, snow: 0xf4f7fb, barrier: 'armco',
    dust: 0x9a8a62,
    exposure: 1.0,
  },
  docks: {
    skyTop: 0x04050c, skyHorizon: 0x2a1452, fog: [0x150c2c, 70, 480],
    hemi: [0x7a82d0, 0x2a2030, 1.25], sun: [0xa8b8ff, 1.0], sunDir: [0.4, 0.7, -0.3],
    asphalt: '#3a3c46', line: '#e8e8ee', centre: false,
    ground: [0x2c2d33, 0x232429], rock: 0x3a3a40, snow: null, barrier: 'concrete',
    dust: 0x6a6a74,
    night: true, wet: true, exposure: 1.3,
  },
  canyon: {
    skyTop: 0x34407e, skyHorizon: 0xffa364, fog: [0xec9d6c, 220, 1250],
    hemi: [0xffd2a8, 0x8a4a2a, 1.0], sun: [0xffb070, 2.6], sunDir: [0.75, 0.32, -0.45],
    asphalt: '#55504c', line: '#f6efe2', centre: true,
    ground: [0xd08a4c, 0xb8703c], rock: 0xa8502e, snow: null, barrier: 'tyres',
    dust: 0xd8a06a,
    exposure: 1.0,
  },
  city: {
    skyTop: 0x02030a, skyHorizon: 0x1e1444, fog: [0x140c2a, 60, 560],
    hemi: [0x8088d8, 0x241c30, 1.3], sun: [0xa8b8ff, 0.9], sunDir: [-0.3, 0.7, 0.4],
    asphalt: '#34363f', line: '#e8e8ee', centre: true,
    ground: [0x26272d, 0x1e1f24], rock: 0x34343a, snow: null, barrier: 'concrete',
    dust: 0x6a6a74, bridge: 0x6c6d76,
    night: true, wet: true, exposure: 1.35,
  },
  ridge: {
    skyTop: 0x3a7fd6, skyHorizon: 0xcfe5f2, fog: [0xc4dceb, 180, 1050],
    hemi: [0xe0f2ff, 0x4c6a34, 1.05], sun: [0xfff1d6, 2.3], sunDir: [0.45, 0.75, 0.4],
    asphalt: '#47494d', line: '#f2f2f2', centre: true,
    ground: [0x6a9a3c, 0x4f7a2e], rock: 0x85827a, snow: null, barrier: 'armco',
    dust: 0x8f7d55, bridge: 0xa49c8c,
    exposure: 1.0,
  },
  monaco: {
    skyTop: 0x2a78d8, skyHorizon: 0xd8ecf8, fog: [0xcfe4f2, 220, 1150],
    hemi: [0xeef6ff, 0x9a8c74, 1.1], sun: [0xfff4e0, 2.4], sunDir: [-0.4, 0.8, -0.35],
    asphalt: '#3f4146', line: '#f4f4f4', centre: false,
    ground: [0xcdbfa6, 0xb9a98e], rock: 0xe8dcc4, snow: null, barrier: 'armco',
    dust: 0xb8a888, bridge: 0xb0a898,
    exposure: 1.0,
  },
  valley: { // autumn, late afternoon
    skyTop: 0x3a6ab4, skyHorizon: 0xf0d2ac, fog: [0xe2cdb0, 190, 1150],
    hemi: [0xffead2, 0x6a5232, 1.05], sun: [0xffd49c, 2.4], sunDir: [-0.6, 0.48, 0.5],
    asphalt: '#4a4a4e', line: '#f2f2f2', centre: true,
    ground: [0x7c8a3c, 0x66702e], rock: 0x8c8478, snow: null, barrier: 'armco',
    dust: 0x8f7a55, bridge: 0xb0a48e,
    exposure: 1.0,
  },
  speedway: { // sunny afternoon at the oval
    skyTop: 0x2c6fd2, skyHorizon: 0xd6e8f6, fog: [0xcfe0ee, 260, 1400],
    hemi: [0xeaf4ff, 0x6a7a48, 1.1], sun: [0xfff2d8, 2.5], sunDir: [0.5, 0.75, -0.4],
    asphalt: '#3e4045', line: '#f4f4f4', centre: false,
    ground: [0x5f9a3a, 0x4e8630], rock: 0x8a8a84, snow: null, barrier: 'safer',
    dust: 0x8f8a70, runoffPaint: 0x3e4045,
    exposure: 1.0,
  },
  yas: { // dusk under the floodlights
    skyTop: 0x1c1a4a, skyHorizon: 0xff8a52, fog: [0x8a5a6a, 160, 1100],
    hemi: [0xffc8a8, 0x5a4048, 1.25], sun: [0xffa060, 1.4], sunDir: [-0.7, 0.22, 0.4],
    asphalt: '#3c3e44', line: '#f4f4f4', centre: false,
    ground: [0xd6b384, 0xc49f70], rock: 0xb89468, snow: null, barrier: 'concrete',
    dust: 0xc8a878,
    night: true, exposure: 1.2,
  },
};

// ---------- builder
export function buildWorld(scene, track, quality, renderer) {
  const T = THEMES[track.def.theme];
  const R = rng(track.def.id.length * 977 + track.n);
  const n = track.n, hw = track.halfWidth, wall = track.wall;
  const group = new THREE.Group(); scene.add(group);
  const disposables = [];
  const add = (m) => { group.add(m); return m; };
  const shadows = quality === 'high';
  let envTex = null;

  // ----- sky, fog, light
  scene.background = new THREE.Color(T.skyHorizon);
  scene.fog = new THREE.Fog(T.fog[0], T.fog[1], T.fog[2]);
  {
    const g = new THREE.SphereGeometry(1800, 32, 16);
    const col = [], top = new THREE.Color(T.skyTop), hor = new THREE.Color(T.skyHorizon);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 1800;
      const c = hor.clone().lerp(top, Math.pow(Math.max(0, y), 0.55));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    sky.renderOrder = -1;
    sky.name = 'sky';
    add(sky);
    // Environment map from the sky (plus a few bright panels) so paint and
    // wet asphalt have something to reflect.
    if (renderer) {
      const envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(g, sky.material));
      const panelCols = T.night ? [0xff2bd6, 0x21e6ff, 0xffd890, 0xffd890] : [0xffffff, 0xffffff];
      panelCols.forEach((c, k) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(500, 160), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
        const a = k / panelCols.length * Math.PI * 2;
        m.position.set(Math.sin(a) * 900, T.night ? 120 : 700, Math.cos(a) * 900);
        m.lookAt(0, 0, 0);
        envScene.add(m);
      });
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(envScene, 0.02).texture;
      pmrem.dispose();
      scene.environment = envTex;
    }
  }
  const hemi = add(new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2]));
  const sun = new THREE.DirectionalLight(T.sun[0], T.sun[1]);
  const sunDir = new THREE.Vector3(...T.sunDir).normalize();
  sun.position.copy(sunDir).multiplyScalar(80);
  if (shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  }
  add(sun); add(sun.target);

  // ----- textures
  const asphalt = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = T.asphalt; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = (Math.random() * 40 - 20) | 0;
      g.fillStyle = `rgba(${128 + v},${128 + v},${128 + v},0.09)`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    // Racing-line rubber darkening in the middle.
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0.25, 'rgba(0,0,0,0)'); grd.addColorStop(0.5, 'rgba(0,0,0,0.18)'); grd.addColorStop(0.75, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = T.line;
    g.fillRect(6, 0, 6, h); g.fillRect(w - 12, 0, 6, h);
    if (T.barrier === 'safer') { g.fillStyle = '#f2c81c'; g.fillRect(16, 0, 4, h); g.fillRect(24, 0, 4, h); } // ovals: double yellow on the inside
  });
  asphalt.repeat.set(1, 1);
  const kerbTex = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#d42a24'; g.fillRect(0, 0, w, h / 2);
    g.fillStyle = '#f4f4f4'; g.fillRect(0, h / 2, w, h / 2);
  });

  // ----- road ribbon
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt, roughness: T.wet ? 0.38 : 0.92, metalness: T.wet ? 0.35 : 0,
    color: 0xffffff, envMapIntensity: T.wet ? 1.0 : 0.3,
  });
  {
    const pos = [], uv = [], idx = [];
    for (let k = 0; k <= n; k++) {
      const i = k % n, s = k === n ? track.length : track.s[i];
      const nx = -track.tz[i], nz = track.tx[i];
      for (const side of [-1, 1]) {
        pos.push(track.x[i] + nx * hw * side, track.yAt(i, hw * side) + 0.03, track.z[i] + nz * hw * side);
        uv.push(side < 0 ? 0 : 1, s / (hw * 2) * 0.5);
      }
      if (k < n) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const road = add(new THREE.Mesh(g, roadMat));
    road.receiveShadow = shadows;
  }

  // ----- kerbs on bends
  {
    const pos = [], uv = [], idx = [];
    let vcount = 0;
    const kerbOn = (i) => Math.abs(track.curv[i]) > 1 / 130 && !(track.flag[i] & TUNNEL);
    for (const side of [-1, 1]) {
      let prev = false;
      for (let k = 0; k <= n; k++) {
        const i = k % n, on = kerbOn(i);
        if (on) {
          const nx = -track.tz[i], nz = track.tx[i];
          const s = k === n ? track.length : track.s[i];
          for (const off of [hw, hw + 1.1]) {
            const h = off === hw ? 0.05 : 0.09;
            pos.push(track.x[i] + nx * off * side, track.yAt(i, off * side) + h, track.z[i] + nz * off * side);
            uv.push(off === hw ? 0 : 1, s / 3);
          }
          if (prev) { const a = vcount - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
          vcount += 2;
        }
        prev = on;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const kerb = add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.7, side: THREE.DoubleSide })));
    kerb.receiveShadow = shadows;
  }

  // ----- barriers (skip inside tunnels)
  function wallStrip(lat, height, mat, inset = 0) {
    const pos = [], idx = [];
    let vc = 0, prev = false;
    for (let k = 0; k <= n; k++) {
      const i = k % n;
      const on = !(track.flag[i] & TUNNEL);
      if (on) {
        const nx = -track.tz[i], nz = track.tx[i];
        const x = track.x[i] + nx * lat, z = track.z[i] + nz * lat, y = track.yAt(i, lat);
        pos.push(x, y - 0.3 - Math.abs(track.bank[i]) * 8, z, x, y + height, z);
        if (prev) { const a = vc - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        vc += 2;
      }
      prev = on;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = add(new THREE.Mesh(g, mat));
    m.castShadow = false; m.receiveShadow = shadows;
    return m;
  }
  if (T.barrier === 'armco') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xd4d8de, metalness: 0.15, roughness: 0.45, side: THREE.DoubleSide });
    for (const side of [-1, 1]) wallStrip(side * (wall + 0.05), 0.85, mat);
    posts(wall + 0.15, 4, 0.9, 0x6b6e73);
  } else if (T.barrier === 'safer') {
    // Oval walls: white concrete with a SAFER-style padded face, scuffed by tyres.
    const tex = canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#eef0f2'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1d5fd0'; g.fillRect(0, h * 0.1, w, h * 0.09);
      g.fillStyle = 'rgba(30,30,34,0.35)'; g.fillRect(0, h * 0.68, w, h * 0.32);
      for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(20,20,24,0.25)'; g.fillRect(Math.random() * w, h * (0.55 + Math.random() * 0.4), 6 + Math.random() * 20, 2); }
      for (let x = 0; x < w; x += 32) { g.fillStyle = '#c6c9ce'; g.fillRect(x, 0, 1, h); }
    });
    tex.repeat.set(40, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide });
    for (const side of [-1, 1]) wallStrip(side * (wall + 0.05), 1.2, mat);
  } else if (T.barrier === 'concrete') {
    const tex = canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#8b8c92'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1b1b22'; g.fillRect(0, h * 0.72, w, h * 0.06);
      for (let x = 0; x < w; x += 64) { g.fillStyle = '#6c6d73'; g.fillRect(x, 0, 2, h); }
    });
    tex.repeat.set(30, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
    for (const side of [-1, 1]) wallStrip(side * (wall + 0.05), 1.25, mat);
    // Neon strip along the top of the walls.
    const neon = [new THREE.MeshBasicMaterial({ color: 0xff2bd6 }), new THREE.MeshBasicMaterial({ color: 0x21e6ff })];
    for (const side of [-1, 1]) {
      add(new THREE.Mesh(stripBand(side * (wall - 0.02), 1.0, 1.08), neon[side > 0 ? 1 : 0]));
    }
  } else {
    const mat = new THREE.MeshStandardMaterial({ color: 0x24221f, roughness: 0.95, side: THREE.DoubleSide });
    for (const side of [-1, 1]) wallStrip(side * (wall + 0.05), 0.8, mat);
    // White/red painted tyre-wall band.
    const band = [new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.8, side: THREE.DoubleSide })];
    for (const side of [-1, 1]) add(new THREE.Mesh(stripBand(side * (wall - 0.01), 0.35, 0.55), band[0]));
  }

  function stripBand(lat, y0, y1) {
    const pos = [], idx = []; let vc = 0, prev = false;
    for (let k = 0; k <= n; k++) {
      const i = k % n, on = !(track.flag[i] & TUNNEL);
      if (on) {
        const nx = -track.tz[i], nz = track.tx[i];
        const x = track.x[i] + nx * lat, z = track.z[i] + nz * lat, y = track.yAt(i, lat);
        pos.push(x, y + y0, z, x, y + y1, z);
        if (prev) { const a = vc - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        vc += 2;
      }
      prev = on;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  function posts(lat, every, h, color) {
    const list = [];
    for (let i = 0; i < n; i += every) if (!(track.flag[i] & TUNNEL)) for (const side of [-1, 1]) list.push([i, side]);
    const geo = new THREE.BoxGeometry(0.12, h, 0.12);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), list.length);
    const m = new THREE.Matrix4();
    list.forEach(([i, side], k) => {
      m.makeTranslation(track.x[i] - track.tz[i] * lat * side, track.yAt(i, lat * side) + h / 2 - 0.2, track.z[i] + track.tx[i] * lat * side);
      im.setMatrixAt(k, m);
    });
    add(im);
  }

  // ----- tunnels
  const tunnelRuns = [];
  {
    let start = -1;
    for (let i = 0; i <= n; i++) {
      const on = i < n && (track.flag[i] & TUNNEL);
      if (on && start < 0) start = i;
      if (!on && start >= 0) { tunnelRuns.push([start, i - 1]); start = -1; }
    }
    const prof = [[-hw, 0.0], [-wall - 0.2, 0.0], [-wall - 0.2, 4.6], [-wall * 0.55, 7.2], [wall * 0.55, 7.2], [wall + 0.2, 4.6], [wall + 0.2, 0.0], [hw, 0.0]];
    const rockTex = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#5b5852'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { const v = (Math.random() * 60) | 0; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    });
    rockTex.repeat.set(1, 1);
    const tMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 1, side: THREE.DoubleSide, color: 0x9a948a });
    for (const [a, b] of tunnelRuns) {
      const pos = [], uv = [], idx = [];
      const ring = prof.length;
      for (let i = a - 1, k = 0; i <= b + 1; i++, k++) {
        const j = (i + n) % n, nx = -track.tz[j], nz = track.tx[j];
        prof.forEach(([l, h], p) => {
          pos.push(track.x[j] + nx * l, track.y[j] + h, track.z[j] + nz * l);
          uv.push(p / (ring - 1) * 4, track.s[j] / 8);
        });
        if (i > a - 1) for (let p = 0; p < ring - 1; p++) {
          const c = (k - 1) * ring + p, d = k * ring + p;
          idx.push(c, d, c + 1, c + 1, d, d + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      add(new THREE.Mesh(g, tMat));
      // Ceiling lights.
      const lights = [];
      for (let i = a; i <= b; i += 6) lights.push(i);
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.12, 2.2), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), lights.length * 2);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      lights.forEach((i, k) => {
        for (const side of [-1, 1]) {
          e.set(0, Math.atan2(track.tx[i], track.tz[i]), 0); q.setFromEuler(e);
          m4.compose(new THREE.Vector3(track.x[i] - track.tz[i] * side * hw * 0.5, track.y[i] + 7.0, track.z[i] + track.tx[i] * side * hw * 0.5), q, new THREE.Vector3(1, 1, 1));
          im.setMatrixAt(k * 2 + (side > 0 ? 1 : 0), m4);
        }
      });
      add(im);
      // Portals: a concrete frame and a rock face above it.
      for (const [i, dir] of [[a, -1], [b, 1]]) {
        const yaw = Math.atan2(track.tx[i], track.tz[i]);
        const port = new THREE.Group();
        const conc = new THREE.MeshStandardMaterial({ color: 0x9c9a95, roughness: 0.9 });
        const face = new THREE.MeshStandardMaterial({ color: T.rock, roughness: 1, flatShading: true });
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(wall * 2 + 3, 1.6, 1.2), conc); lintel.position.y = 7.9; port.add(lintel);
        for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 8, 1.2), conc); p.position.set(s * (wall + 0.9), 3.8, 0); port.add(p); }
        const rock = new THREE.Mesh(new THREE.BoxGeometry(wall * 2 + 30, 14, 6), face); rock.position.set(0, 15.5, dir * 2.4); port.add(rock);
        for (const s of [-1, 1]) { const r2 = new THREE.Mesh(new THREE.BoxGeometry(14, 22, 6), face); r2.position.set(s * (wall + 8.4), 9, dir * 2.4); port.add(r2); }
        port.position.set(track.x[i], track.y[i], track.z[i]);
        port.rotation.y = yaw;
        add(port);
      }
    }
  }
  const tunnelSample = (i) => {
    for (const [a, b] of tunnelRuns) if (i >= a + 6 && i <= b - 6) return true;
    return false;
  };

  // ----- bridges: where the road runs on a deck (it may cross over itself)
  const bridgeRuns = [];
  const bridgeIn = new Uint8Array(n); // 1 = well inside a bridge (not near its ends)
  {
    let start = -1;
    for (let i = 0; i <= n; i++) {
      const on = i < n && (track.flag[i] & BRIDGE);
      if (on && start < 0) start = i;
      if (!on && start >= 0) { bridgeRuns.push([start, i - 1]); start = -1; }
    }
    for (const [a, b] of bridgeRuns) for (let i = a + 6; i <= b - 6; i++) bridgeIn[i] = 1;
  }
  const notBridge = bridgeRuns.length ? (k) => !(track.flag[k] & BRIDGE) : null;
  const inBridge = (k) => bridgeIn[k] === 1;

  // ----- terrain
  const b = track.bounds, margin = quality === 'high' ? 650 : 450;
  const tx0 = b.minX - margin, tz0 = b.minZ - margin;
  const tw = b.maxX - b.minX + 2 * margin, td = b.maxZ - b.minZ + 2 * margin;
  const segs = quality === 'high' ? 340 : 210;
  const segX = segs, segZ = Math.round(segs * td / tw);
  const heights = new Float32Array((segX + 1) * (segZ + 1));
  let yMean = 0; for (let i = 0; i < n; i++) yMean += track.y[i]; yMean /= n;
  const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
  const theme = track.def.theme;
  // Point inside the loop? (for Monaco's harbour)
  const poly = [];
  for (let i = 0; i < n; i += 3) poly.push([track.x[i], track.z[i]]);
  function insideLoop(x, z) {
    let c = false;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [xa, za] = poly[a], [xb, zb] = poly[b];
      if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) c = !c;
    }
    return c;
  }
  // River for High & Low: flows under the shortest bridge, at right angles to it.
  let river = null;
  if (theme === 'ridge' && bridgeRuns.length) {
    const [a, b] = bridgeRuns.reduce((m, r) => (r[1] - r[0] < m[1] - m[0] ? r : m));
    const mid = (a + b) >> 1;
    river = { x: track.x[mid], z: track.z[mid], tx: track.tx[mid], tz: track.tz[mid], bed: track.y[mid] - 9 };
  }
  function riverDist(x, z) {
    const dx = x - river.x, dz = z - river.z;
    const along = dx * -river.tz + dz * river.tx; // along the river
    const across = dx * river.tx + dz * river.tz;
    return Math.abs(across + Math.sin(along / 70) * 14 * Math.min(1, Math.abs(along) / 60));
  }
  function natural(x, z, roadH) {
    if (theme === 'ridge') {
      const far = Math.hypot(x - cx, z - cz);
      return roadH - 3 + (fbm(x / 130, z / 130) - 0.45) * 40 + smooth(300, 900, far) * 70 * fbm(x / 260 + 3, z / 260);
    }
    if (theme === 'valley') {
      const far = Math.hypot(x - cx, z - cz);
      return roadH - 2 + (fbm(x / 140, z / 140) - 0.45) * 34 + smooth(320, 900, far) * 110 * fbm(x / 280 + 5, z / 280);
    }
    if (theme === 'monaco') {
      if (roadH < 8 && insideLoop(x, z)) return -3; // the harbour
      return roadH + 1.2 + fbm(x / 40, z / 40) * 3;
    }
    if (theme === 'city') return -0.15;
    if (theme === 'speedway') return -0.15 + (fbm(x / 300, z / 300) - 0.5) * 3 * smooth(80, 400, Math.hypot(x - cx, z - cz) - 400);
    if (theme === 'yas') {
      if (roadH < 4 && insideLoop(x, z)) return -3; // the marina
      const far = Math.hypot(x - cx, z - cz);
      return roadH * 0.6 + (fbm(x / 110, z / 110) - 0.4) * 8 + smooth(350, 950, far) * 35 * fbm(x / 200 + 5, z / 200); // dunes
    }
    if (theme === 'alpen') {
      const far = Math.hypot(x - cx, z - cz);
      return yMean - 4 + fbm(x / 160, z / 160) * 40 + smooth(250, 900, far) * 160 * fbm(x / 300 + 7, z / 300);
    }
    if (theme === 'canyon') {
      const far = Math.hypot(x - cx, z - cz);
      return -1 + fbm(x / 90, z / 90) * 6 + smooth(500, 1000, far) * 70 * smooth(0.45, 0.6, fbm(x / 260, z / 260));
    }
    // docks: flat, with harbour water on low ground
    return fbm(x / 220, z / 220) < 0.42 ? -4 : -0.15;
  }
  // Where the woods are (trees cluster there and the ground under them is darker).
  const forestAt = (x, z) => fbm(x / 170 + 11.3, z / 170 - 4.7);
  // Small mountain lakes (Alpen): bowls carved into low ground away from the road.
  const lakes = [];
  if (theme === 'alpen') {
    for (let t = 0; t < 400 && lakes.length < 3; t++) {
      const i = Math.floor(R() * n), side = R() < 0.5 ? -1 : 1, r = 26 + R() * 34;
      const d = wall + 70 + r + R() * 220;
      const x = track.x[i] - track.tz[i] * d * side, z = track.z[i] + track.tx[i] * d * side;
      if (track.distanceTo(x, z) < wall + 60 + r) continue;
      if (lakes.some((L) => Math.hypot(L.x - x, L.z - z) < L.r + r + 120)) continue;
      let y = Infinity;
      for (let a = 0; a < 16; a++) for (const f of [0.9, 1.0, 1.15]) {
        y = Math.min(y, natural(x + Math.sin(a / 16 * Math.PI * 2) * r * f, z + Math.cos(a / 16 * Math.PI * 2) * r * f, 0));
      }
      lakes.push({ x, z, r, y: y - 0.6 });
    }
  }
  // Viaduct Valley: a lake under the first part of the longest bridge, on the side with more room.
  if (theme === 'valley' && bridgeRuns.length) {
    const [a, b] = bridgeRuns.reduce((m, r) => (r[1] - r[0] > m[1] - m[0] ? r : m));
    const i = a + Math.round((b - a) * 0.28), r = 70;
    let best = null;
    for (const side of [-1, 1]) for (const off of [40, 60, 80]) {
      const x = track.x[i] - track.tz[i] * off * side, z = track.z[i] + track.tx[i] * off * side;
      const room = track.distanceTo(x, z, notBridge);
      if (!best || room > best.room) best = { x, z, room };
    }
    let y = Infinity;
    for (let k = 0; k < n; k++) if (!(track.flag[k] & BRIDGE) && Math.hypot(track.x[k] - best.x, track.z[k] - best.z) < r * 1.6 + 40) y = Math.min(y, track.y[k]);
    if (!isFinite(y)) y = track.y[i] - 18;
    lakes.push({ x: best.x, z: best.z, r, y: y - 2.5, keep: true });
  }
  const inLake = (x, z) => lakes.some((L) => Math.hypot(x - L.x, z - L.z) < L.r + 3);
  {
    const geo = new THREE.PlaneGeometry(tw, td, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const dist = new Float32Array(p.count), wts = new Float32Array(p.count);
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k) + tx0 + tw / 2, z = p.getZ(k) + tz0 + td / 2;
      const i = track.nearestIndex(x, z, 4, notBridge);
      const d = Math.hypot(track.x[i] - x, track.z[i] - z);
      const latV = (x - track.x[i]) * -track.tz[i] + (z - track.z[i]) * track.tx[i];
      let roadH = track.yAt(i, Math.max(-wall - 0.5, Math.min(wall + 0.5, latV))) - 0.12;
      let nat = natural(x, z, roadH);
      const urban = theme === 'docks' || theme === 'city' || theme === 'monaco';
      let w = smooth(wall + 3, wall + (urban ? 30 : 45), d);
      if (theme === 'docks' && d < wall + 30) nat = Math.max(nat, -0.15);
      if (tunnelSample(i)) { roadH = track.y[i] + 10 + fbm(x / 20, z / 20) * 6; w = smooth(wall + 25, wall + 60, d); }
      let h = roadH + (nat - roadH) * w;
      if (river) { // carve the river valley (never under the road)
        const rd = riverDist(x, z), keep = smooth(wall + 1, wall + 14, d);
        const bed = river.bed + smooth(7, 30, rd) * 40;
        if (bed < h) h += (bed - h) * keep;
      }
      for (const L of lakes) { // round bowl, a few metres deep in the middle
        const q = Math.hypot(x - L.x, z - L.z) / L.r;
        if (q < 1.6) {
          const bowl = L.y - 4 + q * q * 6;
          if (bowl < h) h += (bowl - h) * (L.keep ? smooth(wall + 1, wall + 14, d) : 1); // never under the road
        }
      }
      if (bridgeRuns.length) { // keep the ground well under bridge decks
        const ib = track.nearestIndex(x, z, 4, inBridge);
        if (ib >= 0) {
          const db = Math.hypot(track.x[ib] - x, track.z[ib] - z);
          h = Math.min(h, track.y[ib] - 7 + smooth(wall + 2, wall + 30, db) * 300);
        }
      }
      p.setY(k, h);
      p.setX(k, x); p.setZ(k, z);
      heights[k] = h; dist[k] = d; wts[k] = w;
    }
    // The ground grid is much coarser than the road, so a high corner of a cell can poke up through
    // the road or the run-off. Pull down every cell under the drivable area to just below the road.
    {
      const cw0 = tw / segX, cd0 = td / segZ, row0 = segX + 1, W = wall + 0.6;
      const m = Math.ceil(2 * W / (Math.min(cw0, cd0) * 0.5));
      for (let i = 0; i < n; i++) {
        if (track.flag[i] & TUNNEL) continue;
        for (let j = 0; j <= m; j++) {
          const lat = -W + 2 * W * j / m, yMax = track.yAt(i, lat) - 0.15;
          const x = track.x[i] - track.tz[i] * lat, z = track.z[i] + track.tx[i] * lat;
          const ix = Math.floor((x - tx0) / cw0), iz = Math.floor((z - tz0) / cd0);
          if (ix < 0 || iz < 0 || ix >= segX || iz >= segZ) continue;
          for (const k of [iz * row0 + ix, iz * row0 + ix + 1, (iz + 1) * row0 + ix, (iz + 1) * row0 + ix + 1]) {
            if (heights[k] > yMax) { heights[k] = yMax; p.setY(k, yMax); }
          }
        }
      }
    }
    // Near a tunnel's ends the ground ramps from road level up over the tunnel, and that ramp
    // would cut through the tunnel tube (a wall of grass inside the portal). Leave those cells
    // out of the ground: the tube and the rock face above the portal cover the opening.
    if (tunnelRuns.length) {
      const cw0 = tw / segX, cd0 = td / segZ, row0 = segX + 1, W = wall + 0.4;
      const m = Math.ceil(2 * W / (Math.min(cw0, cd0) * 0.5));
      const holes = new Set();
      for (const [a, b] of tunnelRuns) for (let i = a; i <= b; i++) {
        const y = track.y[i];
        for (let j = 0; j <= m; j++) {
          const lat = -W + 2 * W * j / m;
          const x = track.x[i] - track.tz[i] * lat, z = track.z[i] + track.tx[i] * lat;
          const ix = Math.floor((x - tx0) / cw0), iz = Math.floor((z - tz0) / cd0);
          if (ix < 0 || iz < 0 || ix >= segX || iz >= segZ) continue;
          const hs = [heights[iz * row0 + ix], heights[iz * row0 + ix + 1], heights[(iz + 1) * row0 + ix], heights[(iz + 1) * row0 + ix + 1]];
          if (Math.max(...hs) > y - 0.05 && Math.min(...hs) < y + 7.9) holes.add(iz * segX + ix);
        }
      }
      if (holes.size) {
        const old = geo.index.array, keep = [];
        for (let c = 0; c < old.length / 6; c++) if (!holes.has(c)) for (let q = 0; q < 6; q++) keep.push(old[c * 6 + q]);
        geo.setIndex(keep);
      }
    }
    // Colour from height, slope, patches of meadow and forest, and streaks of sand.
    const col = new Float32Array(p.count * 3);
    const g1 = new THREE.Color(T.ground[0]), g2 = new THREE.Color(T.ground[1]), rc = new THREE.Color(T.rock);
    const snow = T.snow != null ? new THREE.Color(T.snow) : null;
    const meadow = new THREE.Color(theme === 'ridge' ? 0x8fb24c : theme === 'valley' ? 0xb0a44c : 0x86a948), bloom = new THREE.Color(theme === 'valley' ? 0xd49a3c : 0xc9c25a);
    const floor = new THREE.Color(theme === 'valley' ? 0x6a4a26 : 0x34522a), dirt = new THREE.Color(0x8a7454), shore = new THREE.Color(0xa89a74);
    const sandLight = new THREE.Color(theme === 'yas' ? 0xe6c99a : 0xe0a066), scrub = new THREE.Color(0x76845a);
    const band = new THREE.Color(0x8c3e22);
    const c = new THREE.Color();
    const cw = tw / segX, cd = td / segZ, row = segX + 1;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k), h = heights[k], w = wts[k];
      const ix = k % row, iz = (k / row) | 0;
      const hx = (heights[iz * row + Math.min(segX, ix + 1)] - heights[iz * row + Math.max(0, ix - 1)]) / (2 * cw);
      const hz = (heights[Math.min(segZ, iz + 1) * row + ix] - heights[Math.max(0, iz - 1) * row + ix]) / (2 * cd);
      const slope = Math.hypot(hx, hz) * w; // the road's own banks stay grassy
      const nz = fbm(x / 25, z / 25), big = fbm(x / 90 + 2, z / 90);
      c.copy(g1).lerp(g2, nz * 0.7 + big * 0.5);
      if (theme === 'alpen' || theme === 'ridge' || theme === 'valley') {
        const m = smooth(0.55, 0.68, fbm(x / 70 - 9, z / 70 + 4));
        c.lerp(meadow, m * 0.75);
        c.lerp(bloom, m * smooth(0.6, 0.75, fbm(x / 14, z / 14)) * 0.45);
        c.lerp(floor, smooth(0.46, 0.6, forestAt(x, z)) * 0.7 * w);
        c.lerp(dirt, smooth(0.45, 0.8, slope) * 0.6);
        c.lerp(rc, smooth(0.75, 1.3, slope) * 0.85);
        if (snow && h > yMean + 95 + nz * 30 && slope < 1.1) c.copy(snow);
        if (river && riverDist(x, z) < 16 && h < river.bed + 4) c.set(0xb9a77a);
        for (const L of lakes) if (Math.hypot(x - L.x, z - L.z) < L.r * 1.25 && h < L.y + 1.5) c.copy(shore);
      } else if (theme === 'monaco' || theme === 'yas') {
        if (theme === 'monaco') c.lerp(scrub, smooth(0.5, 0.65, fbm(x / 45, z / 45)) * 0.6 * w);
        else c.lerp(sandLight, smooth(0.45, 0.7, fbm(x / 10, z / 70)) * 0.5);
        c.lerp(rc, smooth(0.6, 1.2, slope) * 0.6);
        if (h < -1) c.set(theme === 'yas' ? 0x10263a : 0x0d2c48);
      } else if (theme === 'canyon') {
        c.lerp(sandLight, smooth(0.45, 0.7, fbm(x / 12, z / 60)) * 0.45);
        c.lerp(rc, smooth(4, 30, h) * 0.8);
        // Rock layers on the slopes.
        const layer = 0.5 + 0.5 * Math.sin(h * 0.55 + fbm(x / 40, z / 40) * 3);
        c.lerp(band, smooth(0.5, 1.0, slope) * layer * 0.5);
      } else if (theme === 'speedway') {
        c.copy(g1).lerp(g2, big * 0.5);
        if (Math.floor((x + z * 0.4) / 10) % 2) c.multiplyScalar(1.1); // mowing stripes
        c.lerp(dirt, smooth(0.6, 1.2, slope) * 0.3);
      } else if (theme === 'city') {
        // plain dark ground
      } else if (h < -1) c.set(0x10131c);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    // Grainy detail texture so the ground isn't one flat colour up close.
    const urbanT = theme === 'city' || theme === 'docks';
    const grain = urbanT ? null : canvasTex(256, 256, (g, W, H) => {
      g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 2600; k++) {
        const v = 170 + Math.random() * 85 | 0, s = 1 + Math.random() * 3;
        g.fillStyle = `rgba(${v},${v},${v},0.5)`;
        g.fillRect(Math.random() * W, Math.random() * H, s, s);
      }
      for (let k = 0; k < 60; k++) {
        const v = 205 + Math.random() * 50 | 0;
        g.fillStyle = `rgba(${v},${v},${v},0.35)`;
        g.beginPath(); g.arc(Math.random() * W, Math.random() * H, 6 + Math.random() * 18, 0, Math.PI * 2); g.fill();
      }
    }, { srgb: false });
    if (grain) { grain.repeat.set(tw / 9, td / 9); grain.anisotropy = 4; }
    const terrMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: grain });
    if (grain) terrMat.color.setScalar(1.1); // the grain darkens a little on average
    const terr = add(new THREE.Mesh(geo, terrMat));
    terr.receiveShadow = shadows;
  }
  for (const L of lakes) {
    const lw = add(new THREE.Mesh(new THREE.CircleGeometry(L.r * 1.3, 40), new THREE.MeshStandardMaterial({ color: 0x2f6f8f, roughness: 0.08, metalness: 0.4 })));
    lw.rotation.x = -Math.PI / 2; lw.position.set(L.x, L.y, L.z);
  }
  function terrainHeight(x, z) {
    const fx = (x - tx0) / tw * segX, fz = (z - tz0) / td * segZ;
    const ix = Math.max(0, Math.min(segX - 1, Math.floor(fx))), iz = Math.max(0, Math.min(segZ - 1, Math.floor(fz)));
    const ux = Math.min(1, Math.max(0, fx - ix)), uz = Math.min(1, Math.max(0, fz - iz));
    const r = segX + 1;
    const h00 = heights[iz * r + ix], h10 = heights[iz * r + ix + 1], h01 = heights[(iz + 1) * r + ix], h11 = heights[(iz + 1) * r + ix + 1];
    return (h00 * (1 - ux) + h10 * ux) * (1 - uz) + (h01 * (1 - ux) + h11 * ux) * uz;
  }

  // ----- horizon: one ring of mountains, hills, mesas or dunes around the whole map.
  // It starts under the edge of the ground (same height there, so no seam) and rises
  // further out. Lighting and haze are baked into its colours (fog would hide it).
  const RING = {
    alpen: { amp: 760, ramp: 380, lo: 0x4e6a4a, mid: 0x6d7888, hi: 0xf4f7fb, h: (x, z) => Math.pow(ridged(x / 560, z / 560) * 0.85 + fbm(x / 300, z / 300) * 0.3, 1.35) },
    ridge: { amp: 300, ramp: 420, lo: 0x5f8a4e, mid: 0x7f9c86, hi: 0x9db3a4, h: (x, z) => Math.pow(fbm(x / 520, z / 520) * 1.25, 1.8) + ridged(x / 900, z / 900) * 0.2 },
    canyon: { amp: 190, ramp: 300, lo: 0xc8743e, mid: 0xb45a36, hi: 0xd08850, mesa: true,
      h: (x, z) => { const v = fbm(x / 420, z / 420) * 1.6 - 0.55; if (v <= 0) return 0; const s = Math.floor(v * 4), f = v * 4 - s; return (s + smooth(0.55, 0.8, f)) / 4 * 0.9 + fbm(x / 60, z / 60) * 0.04; } },
    monaco: { amp: 430, ramp: 340, lo: 0x6f8058, mid: 0x8f9c8a, hi: 0xb4b8ae, h: (x, z) => Math.pow(fbm(x / 480, z / 480) * 0.9 + ridged(x / 700, z / 700) * 0.45, 1.5) },
    valley: { amp: 520, ramp: 380, lo: 0x6f6a3a, mid: 0x857868, hi: 0xc4bcb2, h: (x, z) => Math.pow(fbm(x / 480, z / 480) * 0.8 + ridged(x / 620, z / 620) * 0.45, 1.5) },
    speedway: { amp: 120, ramp: 420, lo: 0x4f7a3c, mid: 0x6d8a6a, hi: 0x9db0a0, h: (x, z) => Math.pow(fbm(x / 400, z / 400), 1.6) },
    yas: { amp: 60, ramp: 400, lo: 0xc79a6c, mid: 0xb98a62, hi: 0xd8b088, h: (x, z) => Math.pow(fbm(x / 260, z / 260), 1.3) },
  }[theme];
  if (RING) {
    const A = quality === 'high' ? 200 : 140, Rn = quality === 'high' ? 44 : 30;
    const r0 = Math.min(tw, td) * 0.42, r1 = 1720;
    const pos = new Float32Array((A + 1) * (Rn + 1) * 3), idx = [];
    const cl = new Float32Array(pos.length);
    for (let ia = 0; ia <= A; ia++) for (let ir = 0; ir <= Rn; ir++) {
      const a = ia / A * Math.PI * 2, t = ir / Rn, r = r0 + (r1 - r0) * Math.pow(t, 0.8);
      const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
      const ox = Math.max(0, tx0 - x, x - (tx0 + tw)), oz = Math.max(0, tz0 - z, z - (tz0 + td));
      const out = Math.hypot(ox, oz);
      const inx = Math.min(x - tx0, tx0 + tw - x), inz = Math.min(z - tz0, tz0 + td - z);
      let y = terrainHeight(x, z);
      if (out === 0) y -= Math.min(8, Math.min(inx, inz) * 0.3); // tucked under the ground
      else y += RING.amp * RING.h(x, z) * smooth(0, RING.ramp, out);
      const k = (ia * (Rn + 1) + ir) * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
    }
    for (let ia = 0; ia < A; ia++) for (let ir = 0; ir < Rn; ir++) {
      const a = ia * (Rn + 1) + ir, b = a + Rn + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const nrm = g.attributes.normal;
    const lo = new THREE.Color(RING.lo), mid = new THREE.Color(RING.mid), hi = new THREE.Color(RING.hi);
    const fogC = new THREE.Color(T.fog[0]), skyC = new THREE.Color(T.skyHorizon), sunC = new THREE.Color(T.sun[0]);
    const hazeFoot = Math.min(0.85, Math.max(0.3, (margin - T.fog[1]) / (T.fog[2] - T.fog[1])));
    const c = new THREE.Color();
    for (let v = 0; v < pos.length / 3; v++) {
      const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      const ox = Math.max(0, tx0 - x, x - (tx0 + tw)), oz = Math.max(0, tz0 - z, z - (tz0 + td));
      const rise = Math.max(0, y - terrainHeight(x, z)) / RING.amp; // 0 at the foot, ~1 at the top
      const ny = nrm.getY(v);
      c.copy(lo).lerp(mid, smooth(0.05, 0.35, rise) * 0.6 + smooth(0.85, 0.55, ny) * 0.5);
      if (theme === 'alpen') { if (rise > 0.28 + fbm(x / 90, z / 90) * 0.16 && ny > 0.35) c.copy(hi); }
      else if (RING.mesa) c.lerp(hi, (0.5 + 0.5 * Math.sin(y * 0.22)) * 0.35 * smooth(0.9, 0.5, ny)).lerp(lo, smooth(0.8, 0.98, ny) * 0.5);
      else c.lerp(hi, smooth(0.4, 0.9, rise) * 0.6);
      // Simple sun and sky light.
      const lit = Math.max(0, nrm.getX(v) * sunDir.x + ny * sunDir.y + nrm.getZ(v) * sunDir.z);
      const amb = T.night ? 0.42 : 0.55;
      c.multiplyScalar(amb + (1 - amb) * lit * 0.95);
      c.r += sunC.r * lit * 0.06; c.g += sunC.g * lit * 0.06; c.b += sunC.b * lit * 0.06;
      // Haze: strongest at the foot (where it meets the fogged ground), thinner up high.
      const far = smooth(0, 1300, Math.hypot(ox, oz));
      const haze = Math.min(0.9, hazeFoot * (1 - smooth(0, 0.35, rise) * 0.75) + far * 0.1);
      c.lerp(rise > 0.2 ? skyC.clone().lerp(fogC, 0.5) : fogC, haze);
      cl[v * 3] = c.r; cl[v * 3 + 1] = c.g; cl[v * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const ring = add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
    ring.renderOrder = -0.5;
  }

  if (theme === 'docks' || theme === 'monaco' || theme === 'yas') {
    const col = theme === 'docks' ? 0x0b1630 : theme === 'yas' ? 0x1b3f66 : 0x1d5f8c;
    const water = add(new THREE.Mesh(new THREE.PlaneGeometry(tw, td), new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, metalness: theme === 'docks' ? 0.6 : 0.3 })));
    water.rotation.x = -Math.PI / 2; water.position.set(tx0 + tw / 2, -1.6, tz0 + td / 2);
  }
  if (river) {
    const rw = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 160), new THREE.MeshStandardMaterial({ color: 0x3f7fa6, roughness: 0.2, metalness: 0.3, side: THREE.DoubleSide })));
    // A ribbon that follows the meander, ending just inside the edge of the ground.
    const inside = (a) => { const x = river.x - river.tz * a, z = river.z + river.tx * a; return x > tx0 + 30 && x < tx0 + tw - 30 && z > tz0 + 30 && z < tz0 + td - 30; };
    let rA0 = 0, rA1 = 0;
    while (rA0 > -2000 && inside(rA0 - 10)) rA0 -= 10;
    while (rA1 < 2000 && inside(rA1 + 10)) rA1 += 10;
    const g = rw.geometry, p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k), v = p.getY(k); // u: -0.5..0.5 across, v: -0.5..0.5 along
      const along = rA0 + (v + 0.5) * (rA1 - rA0), across = u * 26 - Math.sin(along / 70) * 14 * Math.min(1, Math.abs(along) / 60);
      p.setXYZ(k, river.x - river.tz * along + river.tx * across, river.bed + 2.2, river.z + river.tx * along + river.tz * across);
    }
    g.computeVertexNormals();
  }

  // ----- bridge decks and pillars
  if (bridgeRuns.length) {
    const deckMat = new THREE.MeshStandardMaterial({ color: T.bridge ?? 0x8f9096, roughness: 0.85, side: THREE.DoubleSide });
    const W = wall + 1.3, th = 1.7;
    // Four faces (top, two sides, bottom), each with its own edge vertices for flat shading.
    const faces = [[[-W, -0.02], [W, -0.02]], [[W, -0.02], [W, -th]], [[W, -th], [-W, -th]], [[-W, -th], [-W, -0.02]]];
    for (const [a, b] of bridgeRuns) {
      const pos = [], idx = [];
      const ring = faces.length * 2;
      for (let i = a - 3, k = 0; i <= b + 3; i++, k++) {
        const j = (i + n) % n, nx = -track.tz[j], nz = track.tx[j];
        for (const f of faces) for (const [l, h] of f) pos.push(track.x[j] + nx * l, track.y[j] + h, track.z[j] + nz * l);
        if (k > 0) for (let f = 0; f < faces.length; f++) {
          const c = (k - 1) * ring + f * 2, d = k * ring + f * 2;
          idx.push(c, d, c + 1, c + 1, d, d + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      const m = add(new THREE.Mesh(g, deckMat)); m.receiveShadow = shadows;
    }
    const cols = [], caps = [];
    const stone = theme === 'ridge' || theme === 'valley';
    for (const [a, b] of bridgeRuns) for (let i = a + 4; i <= b - 4; i += stone ? 9 : 7) {
      const top = track.y[i] - th, yaw = Math.atan2(track.tx[i], track.tz[i]);
      let any = false;
      for (const side of stone ? [0] : [-1, 1]) {
        const l = side * hw * 0.55;
        const px = track.x[i] - track.tz[i] * l, pz = track.z[i] + track.tx[i] * l;
        if (notBridge && track.distanceTo(px, pz, notBridge) < wall + 1.5) continue; // a road runs underneath
        const base = terrainHeight(px, pz) - 1;
        if (top - base < 1.5) continue;
        cols.push({ x: px, y: base, z: pz, s: 1, yaw, h: top - base }); any = true;
      }
      if (any && !stone) caps.push({ x: track.x[i], y: top - 1.1, z: track.z[i], s: 1, yaw });
    }
    const colGeo = stone ? new THREE.BoxGeometry(3.2, 1, 2.4) : new THREE.CylinderGeometry(0.9, 1.0, 1, 10);
    colGeo.translate(0, 0.5, 0);
    instanced(colGeo, deckMat, cols, (it) => ({ scale: [1, it.h, 1] }));
    if (caps.length) instanced(new THREE.BoxGeometry(wall * 1.5, 1.1, 1.8), deckMat, caps, () => ({ scale: [1, 1, 1] }));
  }

  // ----- scenery placement helper
  function scatter(count, minD, maxD, test) {
    const out = [];
    let tries = 0;
    while (out.length < count && tries < count * 30) {
      tries++;
      const i = Math.floor(R() * n), side = R() < 0.5 ? -1 : 1;
      const d = wall + minD + R() * (maxD - minD);
      const x = track.x[i] - track.tz[i] * d * side, z = track.z[i] + track.tx[i] * d * side;
      if (track.distanceTo(x, z) < wall + minD - 0.5) continue;
      if (tunnelSample(track.nearestIndex(x, z, 4)) && d < wall + 40) continue;
      if (reserved.some((r) => Math.hypot(x - r.x, z - r.z) < r.r)) continue;
      if (test && !test(x, z, i, side, d)) continue;
      out.push({ x, z, y: terrainHeight(x, z), i, side, d, yaw: R() * Math.PI * 2, s: 0.7 + R() * 0.6 });
    }
    return out;
  }
  // Is there road within r metres that runs more than dy metres above the ground here?
  // (Tall things with wide tops, like palms, would hang over it.)
  function roadAbove(x, z, r, dy) {
    const h = terrainHeight(x, z), cx0 = Math.floor(x / track.cell), cz0 = Math.floor(z / track.cell);
    for (let a = -1; a <= 1; a++) for (let b2 = -1; b2 <= 1; b2++) {
      for (const k of track.grid.get(track.key(cx0 + a, cz0 + b2)) || []) {
        if (track.y[k] > h + dy && Math.hypot(track.x[k] - x, track.z[k] - z) < r) return true;
      }
    }
    return false;
  }
  function instanced(geo, mat, items, fn) {
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    items.forEach((it, k) => {
      const r = fn ? fn(it, k) : {};
      e.set(0, r.yaw ?? it.yaw, 0); q.setFromEuler(e);
      v.set(it.x, it.y + (r.dy ?? 0), it.z);
      const s = r.scale ?? [it.s, it.s, it.s];
      sc.set(s[0], s[1], s[2]);
      m.compose(v, q, sc); im.setMatrixAt(k, m);
      if (r.color) im.setColorAt(k, r.color);
    });
    im.castShadow = shadows && items.length < 400;
    add(im);
    return im;
  }
  const facing = (it) => Math.atan2(-track.tz[it.i] * -it.side, track.tx[it.i] * -it.side); // face the road
  // Gives each block a size and keeps only those whose whole footprint stays off the road (not just its centre).
  function placeBlocks(items, size) {
    return items.filter((it) => {
      const [w, h, dp] = size(it), yaw = facing(it), c = Math.cos(yaw), sn = Math.sin(yaw);
      for (const fx of [-0.5, 0, 0.5]) for (const fz of [-0.5, 0, 0.5]) {
        const lx = fx * w, lz = fz * dp;
        if (track.distanceTo(it.x + lx * c + lz * sn, it.z - lx * sn + lz * c) < wall + 1.5) return false;
      }
      it.size = [w, h, dp]; it.yaw = yaw;
      return true;
    });
  }

  // Does a box (local x from x0 to x1, z from z0 to z1) placed at pos with yaw keep `clear` metres
  // from the centreline of every part of the track?
  function footprintClear(px, pz, yaw, x0, x1, z0, z1, clear) {
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    for (let lx = x0; lx <= x1 + 1e-6; lx += Math.max(1, (x1 - x0) / Math.ceil((x1 - x0) / 3))) {
      for (let lz = z0; lz <= z1 + 1e-6; lz += Math.max(1, (z1 - z0) / Math.ceil((z1 - z0) / 3))) {
        if (track.distanceTo(px + lx * c + lz * sn, pz - lx * sn + lz * c) < clear) return false;
      }
    }
    return true;
  }
  let standAt = null;

  // ----- start/finish gantry with start lights
  const gantryLights = [];
  {
    const i0 = 0, yaw = Math.atan2(track.tx[i0], track.tz[i0]);
    const g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x23252b, roughness: 0.6, metalness: 0.3 });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.5, 0.6), dark); p.position.set(s * (wall + 0.6), 3.75, 0); g.add(p); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(wall * 2 + 1.8, 1.4, 0.8), dark); beam.position.y = 7.2; g.add(beam);
    const chk = canvasTex(256, 32, (c, w, h) => {
      for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 16) { c.fillStyle = ((x + y) / 16) % 2 ? '#111' : '#f4f4f4'; c.fillRect(x, y, 16, 16); }
    });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(wall * 2, 0.9), new THREE.MeshBasicMaterial({ map: chk, side: THREE.DoubleSide }));
    banner.position.set(0, 6.2, -0.42); g.add(banner);
    for (let k = 0; k < 5; k++) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), new THREE.MeshBasicMaterial({ color: 0x220404 }));
      l.position.set((k - 2) * 0.9, 7.2, -0.41); l.rotation.y = Math.PI;
      g.add(l); gantryLights.push(l);
    }
    // Chequered line on the road.
    const line = new THREE.Mesh(new THREE.PlaneGeometry(track.def.width, 1.6), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.8 }));
    chk.repeat.set(1, 1);
    line.rotation.x = -Math.PI / 2; line.position.y = 0.05;
    g.add(line);
    g.position.set(track.x[i0], track.y[i0], track.z[i0]); g.rotation.y = yaw;
    add(g);
    // Grid boxes.
    const gridMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
    for (let k = 0; k < 6; k++) {
      const row = Math.floor(k / 2), col = k % 2;
      const s = track.length - 12 - row * 9 - col * 4.5 + 2.4;
      const p = track.pointAt(s, col ? 2.8 : -2.8);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.25), gridMat);
      m.rotation.set(-Math.PI / 2, 0, p.heading); m.position.set(p.x, p.y + 0.05, p.z);
      add(m);
    }
    // Grandstand by the straight.
    const stand = new THREE.Group();
    const standMat = new THREE.MeshStandardMaterial({ color: 0x8d9099, roughness: 0.8 });
    for (let r = 0; r < 6; r++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(60, 0.95 * (r + 1), 1.45), standMat);
      step.position.set(0, 0.95 * (r + 1) / 2, 3.6 - r * 1.45);
      stand.add(step);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(60, 10, 0.4), standMat); back.position.set(0, 5, -5.2); stand.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(62, 0.4, 11), new THREE.MeshStandardMaterial({ color: T.night ? 0x2b2b36 : 0xd9dce2 }));
    roof.position.set(0, 10.2, -0.5); stand.add(roof);
    // Crowd dots.
    const crowd = [];
    for (let k = 0; k < 360; k++) crowd.push({ x: (R() - 0.5) * 58, y: 0, z: 0, row: Math.floor(R() * 6) });
    const cim = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.8, 0.5), new THREE.MeshLambertMaterial(), crowd.length);
    const m4 = new THREE.Matrix4(), cc = new THREE.Color();
    crowd.forEach((c, k) => {
      m4.makeTranslation(c.x, 0.95 * (c.row + 1) + 0.4, 3.6 - c.row * 1.45);
      cim.setMatrixAt(k, m4);
      cim.setColorAt(k, cc.setHSL(R(), 0.6, 0.55));
    });
    stand.add(cim);
    // By the straight just before the line, on the left; somewhere it does not touch any road.
    const s0 = track.s[Math.floor(n * 0.985) % n];
    for (const off of theme === 'speedway' ? [] : [-10, -30, 10, -50, 25, -75, -100, 40]) { // ovals build their own
      for (const d of [wall + 12, wall + 18]) {
        const sc = s0 + off, p = track.pointAt(sc, -d);
        const yaw = p.heading - Math.PI / 2;
        if (!footprintClear(p.x, p.z, yaw, -31.5, 31.5, -6.2, 5.2, wall + 1.5)) continue;
        if (Math.abs(track.pointAt(sc).y - track.pointAt(sc + 30).y) > 2 || Math.abs(track.pointAt(sc).y - track.pointAt(sc - 30).y) > 2) continue;
        standAt = { x: p.x, z: p.z, y: track.pointAt(sc).y, yaw };
        break;
      }
      if (standAt) break;
    }
    if (standAt) {
      stand.position.set(standAt.x, standAt.y, standAt.z);
      stand.rotation.y = standAt.yaw;
      add(stand);
    }
  }

  // ----- race-circuit details: run-off, debris fence, trackside boards, pit building, braking boards
  const wallTop = T.barrier === 'concrete' ? 1.25 : T.barrier === 'safer' ? 1.2 : T.barrier === 'armco' ? 0.85 : 0.8;
  const runoff = wall - hw;
  // Which side the centre of the bend is on (+1 / -1) and how tight it is, smoothed along the track.
  const bendSide = new Float32Array(n), bendK = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const d = (track.tx[j] - track.tx[i]) * -track.tz[i] + (track.tz[j] - track.tz[i]) * track.tx[i];
    bendSide[i] = Math.sign(d);
  }
  for (let i = 0; i < n; i++) {
    let k = 0, sd = 0;
    for (let o = -14; o <= 14; o++) { const j = (i + o + n) % n; const c = Math.abs(track.curv[j]); if (c > k) { k = c; sd = bendSide[j]; } }
    bendK[i] = k; bendSide[i] = sd;
  }
  // Run-off between the kerbs and the wall: tarmac, a painted band and gravel on the outside of tight bends.
  {
    const paint = new THREE.Color(T.runoffPaint ?? 0x2f8f4e), tar = new THREE.Color(T.asphalt).multiplyScalar(1.12);
    const gravel = new THREE.Color(T.gravel ?? 0xcdb98e);
    const bands = runoff >= 3.2 ? [[hw, hw + 1.15, 'tar'], [hw + 1.15, hw + 2.2, 'paint'], [hw + 2.2, wall - 0.05, 'outer']] : [[hw, wall - 0.05, 'tar']];
    const pos = [], col = [], idx = [];
    let vc = 0;
    const c = new THREE.Color();
    for (const side of [-1, 1]) for (const [l0, l1, kind] of bands) {
      let prev = false;
      for (let k = 0; k <= n; k++) {
        const i = k % n, on = !(track.flag[i] & TUNNEL);
        if (on) {
          const nx = -track.tz[i], nz = track.tx[i];
          const g = kind === 'outer' && bendSide[i] === -side ? Math.min(1, Math.max(0, (bendK[i] - 1 / 140) * 160)) : 0;
          c.copy(kind === 'paint' ? paint : tar).lerp(gravel, g);
          for (const l of [l0, l1]) {
            pos.push(track.x[i] + nx * l * side, track.yAt(i, l * side) + 0.025, track.z[i] + nz * l * side);
            col.push(c.r, c.g, c.b);
          }
          if (prev) { const a = vc - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
          vc += 2;
        }
        prev = on;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })));
    m.receiveShadow = shadows;
  }
  // A strip that follows the track at a lateral offset, with u running along the track (for textures).
  function texStrip(lat, y0, y1, keep, uScale, flip) {
    const pos = [], uv = [], idx = []; let vc = 0, prev = false;
    for (let k = 0; k <= n; k++) {
      const i = k % n, on = !(track.flag[i] & TUNNEL) && keep(i);
      if (on) {
        const nx = -track.tz[i], nz = track.tx[i], s = k === n ? track.length : track.s[i];
        const x = track.x[i] + nx * lat, z = track.z[i] + nz * lat, y = track.yAt(i, lat);
        pos.push(x, y + y0, z, x, y + y1, z);
        const u = s / uScale * (flip ? -1 : 1);
        uv.push(u, 0, u, 1);
        if (prev) { const a = vc - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        vc += 2;
      }
      prev = on;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // Debris fence on top of the walls.
  {
    const fenceTex = canvasTex(64, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = 'rgba(200,205,212,0.55)'; g.lineWidth = 2;
      for (let o = -64; o < 128; o += 16) { g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 64, 64); g.moveTo(o + 64, 0); g.lineTo(o, 64); g.stroke(); }
      g.fillStyle = 'rgba(120,124,130,0.9)'; g.fillRect(0, 0, w, 3);
    }, { srgb: true });
    fenceTex.repeat.set(1, 1);
    const fh = T.barrier === 'safer' ? 4.5 : 2.6; // ovals: tall catch fence
    const mat = new THREE.MeshBasicMaterial({ map: fenceTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: T.night ? 0x9a9aa6 : 0xffffff });
    for (const side of [-1, 1]) {
      const g = texStrip(side * (wall + 0.15), wallTop, wallTop + fh, () => true, 1.5);
      add(new THREE.Mesh(g, mat)).renderOrder = 2;
    }
    posts(wall + 0.18, 5, wallTop + fh + 0.2, 0x5a5d63);
  }
  // Trackside advertising boards on the straights (made-up sponsors).
  {
    const brands = [
      ['LATE BRAKE', '#e8262b', '#fff'], ['APEX OIL', '#111318', '#ffcc1c'], ['TURBO COLA', '#d01f3c', '#fff'],
      ['GRID ENERGY', '#1c58d6', '#fff'], ['PIT STOP TYRES', '#f4f4f4', '#111'], ['SLIPSTREAM AIR', '#0aa37f', '#fff'],
      ['CHICANE WATCHES', '#2a2a30', '#e9c46a'], ['POLE POSITION BANK', '#ff7a1a', '#111'],
    ];
    const adTex = canvasTex(2048, 64, (g, w, h) => {
      const pw = w / brands.length;
      brands.forEach(([txt, bg, fg], k) => {
        g.fillStyle = bg; g.fillRect(k * pw, 0, pw, h);
        g.fillStyle = fg; g.font = 'italic 900 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(txt, k * pw + pw / 2, h / 2 + 2, pw - 16);
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(k * pw, 0, 2, h);
      });
    });
    const mat = new THREE.MeshStandardMaterial({ map: adTex, roughness: 0.6, side: THREE.DoubleSide, emissive: T.night ? 0xffffff : 0x000000, emissiveMap: T.night ? adTex : null, emissiveIntensity: 0.55 });
    const straight = (i) => bendK[i] < 1 / 160;
    const top = Math.min(0.95, wallTop - 0.08);
    for (const side of [-1, 1]) add(new THREE.Mesh(texStrip(side * (wall - 0.03), 0.08, top, straight, 64, side > 0), mat));
  }
  // Keep scenery out of these circles (pit building, grandstand).
  const reserved = [];
  if (standAt) reserved.push({ x: standAt.x, z: standAt.z, r: 38 });
  let pitsAt = null;
  // Pit building with garages along the start straight (on the other side from the grandstand).
  {
    const L = 84, lane = 8, depth = 13, h = 7;
    const ps = theme === 'speedway' ? -1 : 1; // ovals: pits in the infield
    const fits = (c) => {
      for (let a = -L / 2 - 6; a <= L / 2 + 6; a += 6) {
        if (bendK[track.indexAt(((c + a) % track.length + track.length) % track.length)] > 1 / 250) return false;
        for (let l = wall + 1; l <= wall + lane + depth + 4; l += 3) {
          const p = track.pointAt(c + a, l * ps);
          if (track.distanceTo(p.x, p.z) < l - 1.5) return false;
        }
      }
      return true;
    };
    const c = [-34, -60, 14, 44, 70, 100, 130, -90].find(fits);
    pitsAt = c ?? null;
    if (c !== undefined) {
      const p = track.pointAt(c, ps * (wall + lane + depth / 2));
      const yaw = Math.atan2(p.tx, p.tz) + ps * Math.PI / 2; // local +z faces the track
      const g = new THREE.Group();
      g.position.set(p.x, track.pointAt(c, ps * wall).y, p.z); g.rotation.y = yaw;
      const garTex = canvasTex(1024, 64, (x, w, hh) => {
        x.fillStyle = '#d9dce2'; x.fillRect(0, 0, w, hh);
        const doors = 12, dw = w / doors;
        const teams = ['#e8262b', '#1c58d6', '#f6c61c', '#22b25e', '#f2f2f2', '#24262b', '#f47220', '#8a46e0', '#0aa37f', '#d01f3c', '#2a2a30', '#ff7a1a'];
        for (let k = 0; k < doors; k++) {
          x.fillStyle = '#15161b'; x.fillRect(k * dw + 6, 14, dw - 12, hh - 14);
          x.fillStyle = teams[k]; x.fillRect(k * dw + 6, 6, dw - 12, 7);
          x.fillStyle = T.night ? '#f4e2b0' : '#3a3d45'; x.fillRect(k * dw + 14, 22, dw - 28, hh - 30);
        }
      });
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9dce2, roughness: 0.7 });
      const front = new THREE.MeshStandardMaterial({ map: garTex, roughness: 0.7, emissive: T.night ? 0xffffff : 0, emissiveMap: T.night ? garTex : null, emissiveIntensity: 0.5 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(L, h + 8, depth), [wallMat, wallMat, wallMat, wallMat, wallMat, wallMat]);
      body.position.y = h / 2 - 4; g.add(body);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(L, h - 1.4), front); face.position.set(0, (h - 1.4) / 2, depth / 2 + 0.02); g.add(face);
      // Glass upper floor and a roof overhang.
      const glass = new THREE.MeshStandardMaterial({ color: 0x223044, roughness: 0.1, metalness: 0.6, emissive: T.night ? 0x6a5a40 : 0, emissiveIntensity: 0.6 });
      const upper = new THREE.Mesh(new THREE.BoxGeometry(L - 4, 3.6, depth - 2), glass); upper.position.set(0, h + 1.8, -0.4); g.add(upper);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(L + 2, 0.5, depth + 3), wallMat); roof.position.set(0, h + 3.8, 0.8); g.add(roof);
      // Race control tower at one end.
      const tower = new THREE.Mesh(new THREE.BoxGeometry(9, 18, 9), wallMat); tower.position.set(L / 2 + 5, 5, -1); g.add(tower);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(11, 4, 11), glass); cab.position.set(L / 2 + 5, 16, -1); g.add(cab);
      // Pit lane: tarmac with a white line, and the pit wall gantry.
      const laneMesh = new THREE.Mesh(new THREE.PlaneGeometry(L + 30, lane), new THREE.MeshStandardMaterial({ color: new THREE.Color(T.asphalt).multiplyScalar(1.1), roughness: 0.95 }));
      laneMesh.rotation.x = -Math.PI / 2; laneMesh.position.set(0, 0.04, depth / 2 + lane / 2); g.add(laneMesh);
      const line = new THREE.Mesh(new THREE.PlaneGeometry(L + 30, 0.25), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      line.rotation.x = -Math.PI / 2; line.position.set(0, 0.06, depth / 2 + lane - 1.2); g.add(line);
      const pw = new THREE.Mesh(new THREE.BoxGeometry(L, 0.6, 1.4), new THREE.MeshStandardMaterial({ color: 0x2a2c33, roughness: 0.6 }));
      pw.position.set(0, wallTop + 1.6, depth / 2 + lane - 0.8); g.add(pw); // timing stands on the pit wall
      add(g);
      for (let a = -L / 2; a <= L / 2 + 12; a += 16) { const q = track.pointAt(c + a, ps * (wall + lane + depth / 2)); reserved.push({ x: q.x, z: q.z, r: 18 }); }
    }
  }
  // Braking boards (3, 2, 1) before the big stops.
  {
    const numTex = [3, 2, 1].map((num) => canvasTex(64, 96, (g, w, h) => {
      g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8262b'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
      g.fillStyle = '#111'; g.font = '900 64px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(num), w / 2, h / 2 + 3);
    }, { repeat: false }));
    const mats = numTex.map((t) => new THREE.MeshBasicMaterial({ map: t }));
    const plane = new THREE.PlaneGeometry(1.1, 1.6);
    const postGeo = new THREE.BoxGeometry(0.1, 1.2, 0.1), postMat = new THREE.MeshStandardMaterial({ color: 0x55585e });
    let last = -1e9;
    for (let i = 1; i < n; i++) {
      const s = track.s[i];
      // A bend that starts after at least 140 m of near-straight road.
      if (!(bendK[i] >= 1 / 45 && bendK[i - 1] < 1 / 45)) continue;
      if (s - last < 250) continue;
      let ok = true;
      for (let d = 160; d > 40; d -= 10) if (bendK[track.indexAt((s - d + track.length) % track.length)] > 1 / 120) ok = false;
      if (!ok) continue;
      last = s;
      // Boards on the outside of the bend.
      const side = -bendSide[i] || 1;
      [150, 100, 50].forEach((d, k) => {
        const p = track.pointAt(s - d, side * (wall + 0.9));
        const m = new THREE.Mesh(plane, mats[k]);
        m.position.set(p.x, p.y + 1.25 + wallTop, p.z);
        m.rotation.y = Math.atan2(p.tx, p.tz) + Math.PI; // facing the cars that come towards it
        add(m);
        const post = new THREE.Mesh(postGeo, postMat); post.position.set(p.x, p.y + wallTop - 0.1, p.z); add(post);
      });
    }
  }

  // ----- themed scenery
  const lamps = [];
  // ----- city helpers: lit towers, street lamps, neon signs (docks and city)
  const tallRoofs = [];
  function cityBlocks(count, minD, maxD, hMin, hMax, test) {
    const winTex = canvasTex(64, 128, (g, w, h) => {
      g.fillStyle = '#050509'; g.fillRect(0, 0, w, h);
      for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) {
        const r = Math.random();
        g.fillStyle = r < 0.35 ? '#ffd890' : r < 0.45 ? '#7fd8ff' : r < 0.5 ? '#ff7ad9' : '#0d0d16';
        g.fillRect(x, y, 6, 6);
      }
    });
    winTex.repeat.set(1, Math.max(1, Math.round(hMax / 60)));
    const bmat = new THREE.MeshStandardMaterial({ color: 0x1a1b24, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.9, map: winTex, roughness: 0.8 });
    const bldg = placeBlocks(scatter(count, minD, maxD, test), () => [10 + R() * 14, hMin + R() * R() * (hMax - hMin), 10 + R() * 12]);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    instanced(box, bmat, bldg, (it) => {
      tallRoofs.push({ x: it.x, y: it.y, z: it.z, s: 1, yaw: 0, h: it.size[1] });
      return { scale: it.size };
    });
  }
  function streetLamps(every) {
    const poleList = [];
    for (let i = 0; i < n; i += every) for (const side of [-1, 1]) {
      if (track.flag[i] & TUNNEL) continue;
      const d = wall + 0.8;
      poleList.push({ x: track.x[i] - track.tz[i] * d * side, z: track.z[i] + track.tx[i] * d * side, y: track.y[i], i, side, s: 1, yaw: 0 });
    }
    const pole = new THREE.CylinderGeometry(0.1, 0.14, 8, 6); pole.translate(0, 4, 0);
    instanced(pole, new THREE.MeshStandardMaterial({ color: 0x3a3c44 }), poleList);
    const bulb = new THREE.SphereGeometry(0.35, 8, 6);
    instanced(bulb, new THREE.MeshBasicMaterial({ color: 0xfff0c8 }), poleList, () => ({ dy: 8, scale: [1, 1, 1] }));
    const poolTex = canvasTex(128, 128, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, 'rgba(255,220,160,0.55)'); grd.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    }, { repeat: false });
    const pools = poleList.map((p) => ({ ...p, x: p.x + track.tz[p.i] * p.side * 3.2, z: p.z - track.tx[p.i] * p.side * 3.2 }));
    const poolG = new THREE.PlaneGeometry(11, 11); poolG.rotateX(-Math.PI / 2);
    const poolM = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    instanced(poolG, poolM, pools, () => ({ dy: 0.08, scale: [1, 1, 1] })).castShadow = false;
    lamps.push(...poleList);
  }
  function neonSigns(count, test) {
    const signs = scatter(count, 5, 12, test);
    const sg = new THREE.PlaneGeometry(6, 1.6);
    const neonCols = [0xff2bd6, 0x21e6ff, 0xfff23a, 0x7cff6b];
    instanced(sg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), signs, (it, k) => ({ yaw: facing(it), dy: 5 + (k % 4) * 2, scale: [1, 1, 1], color: new THREE.Color(neonCols[k % 4]) }));
  }

  // ----- nature: smooth trees, boulders, bushes and grass, grouped into woods and clearings
  function mergeGeos(list) {
    const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
    let count = 0; for (const g of parts) count += g.attributes.position.count;
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
    let o = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }
  // A lumpy ball with smooth normals (for tree crowns, bushes and boulders).
  function lumpy(detail, amount, seed) {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, nr = g.attributes.normal, v = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k).normalize();
      const f = 1 + (vnoise(v.x * 1.7 + seed, v.z * 1.7 + v.y * 1.3) - 0.5) * amount * 2;
      nr.setXYZ(k, v.x, v.y, v.z);
      p.setXYZ(k, v.x * f, v.y * f, v.z * f);
    }
    return g;
  }
  const greenTint = (k, a, b) => new THREE.Color(a).lerp(new THREE.Color(b), hash2(k * 1.7, 3.1));
  function woods(count, { pineShare = 1, minD = 4, maxD = 220, test = null, pineCols = [0x2a5228, 0x3d6a32], leafCols = [0x4a7f2e, 0x7a9a36] } = {}) {
    const items = scatter(count, minD, maxD, (x, z) => !inLake(x, z) && (!test || test(x, z)) && !roadAbove(x, z, wall + 5, 3)
      && R() < 0.12 + 0.88 * smooth(0.36, 0.5, forestAt(x, z)));
    for (const it of items) it.h = it.s * (0.8 + R() * 0.45);
    const pines = items.filter((it, k) => hash2(k, 9.1) < pineShare), round = items.filter((it, k) => hash2(k, 9.1) >= pineShare);
    const white = () => new THREE.MeshLambertMaterial({ color: 0xffffff });
    const trunk = new THREE.MeshLambertMaterial({ color: 0x5b3a22 });
    if (pines.length) {
      const pine = mergeGeos([[2.3, 4.0, 3.3], [1.8, 3.5, 5.5], [1.2, 3.0, 7.6], [0.6, 2.0, 9.3]].map(([r, h, y]) => {
        const c = new THREE.ConeGeometry(r, h, quality === 'high' ? 10 : 7, 1, true); c.translate(0, y, 0); return c;
      }));
      instanced(pine, white(), pines, (it, k) => ({ scale: [it.s, it.h, it.s], color: greenTint(k, pineCols[0], pineCols[1]) }));
      const tr = new THREE.CylinderGeometry(0.22, 0.34, 2.4, 7); tr.translate(0, 1.2, 0);
      instanced(tr, trunk, pines, (it) => ({ scale: [it.s, it.h, it.s] }));
    }
    if (round.length) {
      const a = lumpy(quality === 'high' ? 2 : 1, 0.14, 1.3); a.scale(2.6, 2.2, 2.6); a.translate(0, 5.6, 0);
      const b = lumpy(1, 0.12, 4.1); b.scale(1.7, 1.5, 1.7); b.translate(1.2, 7.0, 0.5);
      const c = lumpy(1, 0.12, 7.7); c.scale(1.6, 1.4, 1.6); c.translate(-1.1, 6.8, -0.6);
      instanced(mergeGeos([a, b, c]), white(), round, (it, k) => ({ scale: [it.s, it.h, it.s], color: greenTint(k + 50, leafCols[0], leafCols[1]) }));
      const tr = new THREE.CylinderGeometry(0.28, 0.4, 4.2, 7); tr.translate(0, 2.1, 0);
      instanced(tr, trunk, round, (it) => ({ scale: [it.s, it.h, it.s] }));
    }
    return items;
  }
  function boulders(count, minD, maxD, colA, colB) {
    const rocks = scatter(count, minD, maxD, (x, z) => !inLake(x, z));
    const g = lumpy(quality === 'high' ? 2 : 1, 0.22, 2.2);
    instanced(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), rocks, (it, k) => ({
      scale: [it.s * 1.7, it.s * (0.7 + hash2(k, 1) * 0.6), it.s * 1.3], dy: 0.1, color: greenTint(k, colA, colB),
    }));
  }
  function bushes(count, minD, maxD, colA, colB, flat = 0.6, test = null) {
    const items = scatter(count, minD, maxD, (x, z) => !inLake(x, z) && (!test || test(x, z)));
    const g = lumpy(1, 0.18, 5.5);
    instanced(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), items, (it, k) => ({
      scale: [it.s * 1.1, it.s * flat, it.s * 1.1], dy: it.s * flat * 0.45, color: greenTint(k, colA, colB),
    }));
  }
  function grass(count, maxD, colA, colB) {
    const items = scatter(count, 1.2, maxD, (x, z) => !inLake(x, z));
    const blades = [];
    for (let k = 0; k < 7; k++) {
      const c = new THREE.ConeGeometry(0.07, 0.8 + hash2(k, 2) * 0.5, 3, 1, true);
      c.translate(0, 0.4, 0); c.rotateZ((hash2(k, 5) - 0.5) * 0.7); c.rotateX((hash2(k, 7) - 0.5) * 0.7);
      c.translate((hash2(k, 11) - 0.5) * 0.7, 0, (hash2(k, 13) - 0.5) * 0.7);
      blades.push(c);
    }
    instanced(mergeGeos(blades), new THREE.MeshLambertMaterial({ color: 0xffffff }), items, (it, k) => ({ scale: [it.s, it.s, it.s], color: greenTint(k, colA, colB) }));
  }
  const many = (hi, lo) => (quality === 'high' ? hi : lo);
  // Palm crown: drooping fronds (two bent segments each) and a few coconuts.
  function palmCrown() {
    const parts = [];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + hash2(k, 3) * 0.4, len = 2.2 + hash2(k, 4) * 0.8;
      const s1 = new THREE.BoxGeometry(0.9, 0.06, len); s1.translate(0, 0, len / 2); s1.rotateX(0.18);
      const s2 = new THREE.BoxGeometry(0.6, 0.06, len * 0.8); s2.translate(0, 0, len * 0.4); s2.rotateX(0.75);
      s2.translate(0, -Math.sin(0.18) * len, Math.cos(0.18) * len);
      for (const g of [s1, s2]) { g.rotateY(a); g.translate(0, 7.3, 0); parts.push(g); }
    }
    for (let k = 0; k < 3; k++) { const c = new THREE.SphereGeometry(0.22, 6, 4); c.translate(Math.sin(k * 2.1) * 0.3, 7.0, Math.cos(k * 2.1) * 0.3); parts.push(c); }
    return mergeGeos(parts);
  }

  if (theme === 'alpen') {
    woods(many(1500, 750), { pineShare: 0.85 });
    boulders(many(200, 110), 3, 160, 0x8a8882, 0xa29e94);
    bushes(many(260, 130), 2, 40, 0x3f6a2c, 0x5f8a34);
    grass(many(900, 350), 30, 0x5f8f3a, 0x9ab04c);
    // Chalets.
    const chalets = scatter(14, 12, 90, (x, z) => !inLake(x, z));
    const body = new THREE.BoxGeometry(8, 4.5, 6); body.translate(0, 2.25, 0);
    instanced(body, new THREE.MeshLambertMaterial({ color: 0xa8743f }), chalets, (it) => ({ yaw: facing(it), scale: [1, 1, 1] }));
    const roofG = new THREE.CylinderGeometry(0.01, 5.4, 3, 4, 1); roofG.rotateY(Math.PI / 4); roofG.scale(1.25, 1, 0.95); roofG.translate(0, 6, 0);
    instanced(roofG, new THREE.MeshLambertMaterial({ color: 0x6a3020 }), chalets, (it) => ({ yaw: facing(it), scale: [1, 1, 1] }));
    // Cows on the meadows.
    const cows = scatter(26, 8, 60, (x, z) => terrainHeight(x, z) < yMean + 40 && forestAt(x, z) < 0.45);
    const cowBody = new THREE.BoxGeometry(0.9, 0.9, 1.9); cowBody.translate(0, 1.05, 0);
    instanced(cowBody, new THREE.MeshLambertMaterial({ color: 0xffffff }), cows, (it, k) => ({ scale: [1, 1, 1], color: new THREE.Color(k % 3 ? 0x6b4a2b : 0xf2f0ea) }));
    const cowHead = new THREE.BoxGeometry(0.5, 0.5, 0.6); cowHead.translate(0, 1.45, 1.15);
    instanced(cowHead, new THREE.MeshLambertMaterial({ color: 0xe9e4da }), cows, () => ({ scale: [1, 1, 1] }));
    const legs = new THREE.BoxGeometry(0.75, 0.6, 1.5); legs.translate(0, 0.3, 0);
    instanced(legs, new THREE.MeshLambertMaterial({ color: 0x3a2b20 }), cows, () => ({ scale: [1, 1, 1] }));
  } else if (theme === 'docks') {
    cityBlocks(quality === 'high' ? 260 : 150, 8, 140, 12, 62, (x, z) => terrainHeight(x, z) > -1);
    // Containers on the quay.
    const cont = scatter(140, 6, 70, (x, z) => terrainHeight(x, z) > -1);
    const cbox = new THREE.BoxGeometry(2.4, 2.6, 6); cbox.translate(0, 1.3, 0);
    const pal = [0xc0392b, 0x2471a3, 0x1e8449, 0xd68910, 0x7d3c98];
    instanced(cbox, new THREE.MeshStandardMaterial({ roughness: 0.7 }), cont, (it, k) => ({ yaw: facing(it), scale: [1, 1, 1], dy: (k % 3 === 0 ? 2.6 : 0), color: new THREE.Color(pal[k % pal.length]) }));
    streetLamps(22);
    neonSigns(40, (x, z) => terrainHeight(x, z) > -1);
    // Harbour cranes in the distance.
    const cranes = [];
    for (let k = 0; k < 6; k++) { const a = R() * Math.PI * 2, d = 500 + R() * 250; cranes.push({ x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, y: 0, s: 1, yaw: R() * 6 }); }
    const legG = new THREE.BoxGeometry(14, 40, 1.5); legG.translate(0, 20, 0);
    const craneM = new THREE.MeshLambertMaterial({ color: 0x9b2e1f, emissive: 0x220000 });
    instanced(legG, craneM, cranes, () => ({ scale: [1, 1, 1] }));
    const armG = new THREE.BoxGeometry(2, 2, 60); armG.translate(0, 41, 14);
    instanced(armG, craneM, cranes, () => ({ scale: [1, 1, 1] }));
  } else if (theme === 'city') {
    // Downtown: towers close to the road, a taller skyline further out.
    cityBlocks(quality === 'high' ? 380 : 220, 5, 120, 22, 120);
    cityBlocks(quality === 'high' ? 140 : 80, 130, 330, 60, 200);
    streetLamps(18);
    neonSigns(90);
    // Billboards on poles.
    const boards = scatter(18, 4, 10);
    const bg = new THREE.PlaneGeometry(9, 4);
    const boardCols = [0x21e6ff, 0xff2bd6, 0xffb02e, 0x7cff6b, 0xffffff];
    instanced(bg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), boards, (it, k) => ({ yaw: facing(it), dy: 9, scale: [1, 1, 1], color: new THREE.Color(boardCols[k % boardCols.length]) }));
    const bp = new THREE.CylinderGeometry(0.25, 0.25, 7, 6); bp.translate(0, 3.5, 0);
    instanced(bp, new THREE.MeshStandardMaterial({ color: 0x2a2b33 }), boards, () => ({ scale: [1, 1, 1] }));
    // Red aircraft lights on the tallest roofs.
    const tops = tallRoofs.filter((t) => t.h > 70);
    instanced(new THREE.SphereGeometry(0.8, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 }), tops, (it) => ({ dy: it.h + 0.8, scale: [1, 1, 1] }));
  } else if (theme === 'ridge') {
    const dry = (x, z) => !river || riverDist(x, z) > 12;
    woods(many(1400, 700), { pineShare: 0.55, test: dry });
    boulders(many(170, 90), 3, 140, 0x8a8882, 0x9c968a);
    bushes(many(280, 140), 2, 40, 0x46762c, 0x6f9a38);
    grass(many(900, 350), 30, 0x6a9a3c, 0xa2b850);
    // Farmhouses with red roofs.
    const farms = scatter(12, 14, 90, (x, z) => (!river || riverDist(x, z) > 30) && forestAt(x, z) < 0.5);
    const body = new THREE.BoxGeometry(9, 4.5, 6.5); body.translate(0, 2.25, 0);
    instanced(body, new THREE.MeshLambertMaterial({ color: 0xece4d2 }), farms, (it) => ({ yaw: facing(it), scale: [1, 1, 1] }));
    const roofG = new THREE.CylinderGeometry(0.01, 5.8, 3, 4, 1); roofG.rotateY(Math.PI / 4); roofG.scale(1.25, 1, 0.95); roofG.translate(0, 6, 0);
    instanced(roofG, new THREE.MeshLambertMaterial({ color: 0xa23a26 }), farms, (it) => ({ yaw: facing(it), scale: [1, 1, 1] }));
  } else if (theme === 'valley') {
    // Autumn woods: mostly broadleaf trees in reds, oranges and yellows, with dark pines between.
    woods(many(1500, 750), { pineShare: 0.3, pineCols: [0x24452a, 0x35583a], leafCols: [0xc4421c, 0xe8b232] });
    boulders(many(170, 90), 3, 150, 0x8c8478, 0xa09888);
    bushes(many(260, 130), 2, 40, 0x9a5a22, 0xc08a30);
    grass(many(900, 350), 30, 0x8a8a40, 0xb8a452);
    // Log cabins with slate roofs.
    const cabins = scatter(12, 14, 90, (x, z) => forestAt(x, z) < 0.55 && !inLake(x, z));
    const body = new THREE.BoxGeometry(8, 4, 6); body.translate(0, 2, 0);
    instanced(body, new THREE.MeshLambertMaterial({ color: 0x7a4a26 }), cabins, (it) => ({ yaw: facing(it), scale: [1, 1, 1], dy: -0.4 }));
    const roofG = new THREE.CylinderGeometry(0.01, 5.4, 3, 4, 1); roofG.rotateY(Math.PI / 4); roofG.scale(1.25, 1, 0.95); roofG.translate(0, 5.1, 0);
    instanced(roofG, new THREE.MeshLambertMaterial({ color: 0x4a4a52 }), cabins, (it) => ({ yaw: facing(it), scale: [1, 1, 1], dy: -0.4 }));
    // Rowing boats on the lake.
    const boats = [];
    for (const L of lakes) for (let t = 0; t < 600 && boats.length < 7; t++) {
      const a = R() * Math.PI * 2, q = Math.sqrt(R()) * L.r * 0.85;
      const x = L.x + Math.sin(a) * q, z = L.z + Math.cos(a) * q;
      if (terrainHeight(x, z) > L.y - 0.8 || boats.some((o) => Math.hypot(o.x - x, o.z - z) < 12)) continue;
      boats.push({ x, z, y: L.y, s: 1, yaw: R() * Math.PI * 2 });
    }
    if (boats.length) {
      const hull = new THREE.BoxGeometry(1.5, 0.55, 4.2); hull.translate(0, 0.1, 0);
      instanced(hull, new THREE.MeshLambertMaterial({ color: 0xffffff }), boats, (it, k) => ({ color: new THREE.Color([0xb5442a, 0xe8e2d4, 0x2f5f8a][k % 3]) }));
    }
    // A castle on high ground, looking down on the valley.
    {
      let spot = null;
      for (let t = 0; t < 900; t++) {
        const i = Math.floor(R() * n), side = R() < 0.5 ? -1 : 1, d = wall + 45 + R() * 140;
        const x = track.x[i] - track.tz[i] * d * side, z = track.z[i] + track.tx[i] * d * side;
        if (track.distanceTo(x, z) < wall + 30 || inLake(x, z) || reserved.some((r) => Math.hypot(x - r.x, z - r.z) < r.r + 20)) continue;
        const h = terrainHeight(x, z);
        if (!spot || h > spot.h) spot = { x, z, h, i };
      }
      if (spot) {
        const g = new THREE.Group();
        const stoneM = new THREE.MeshLambertMaterial({ color: 0x9c9284 });
        const roofM = new THREE.MeshLambertMaterial({ color: 0x6a3426 });
        const keep = new THREE.Mesh(new THREE.BoxGeometry(11, 24, 11), stoneM); keep.position.y = 9; g.add(keep);
        const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 8, 4), roofM); keepRoof.position.y = 25; keepRoof.rotation.y = Math.PI / 4; g.add(keepRoof);
        for (const [tx, tz] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) {
          const tw2 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 21, 12), stoneM); tw2.position.set(tx, 7.5, tz); g.add(tw2);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(3.7, 6, 12), roofM); cap.position.set(tx, 21, tz); g.add(cap);
        }
        for (const [wx, wz, ry] of [[0, -13, 0], [0, 13, 0], [-13, 0, Math.PI / 2], [13, 0, Math.PI / 2]]) {
          const wl = new THREE.Mesh(new THREE.BoxGeometry(26, 11, 1.8), stoneM); wl.position.set(wx, 2.5, wz); wl.rotation.y = ry; g.add(wl);
        }
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.8), new THREE.MeshLambertMaterial({ color: 0xc8202a, side: THREE.DoubleSide }));
        flag.position.set(1.5, 31.5, 0); g.add(flag);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 5), stoneM); pole.position.set(0, 31, 0); g.add(pole);
        g.position.set(spot.x, spot.h - 3, spot.z);
        g.rotation.y = R() * Math.PI;
        g.traverse((m) => { if (m.isMesh) { m.castShadow = shadows; m.receiveShadow = shadows; } });
        add(g);
      }
    }
    // Hot-air balloons drifting high over the valley.
    const balloons = [];
    for (let k = 0; k < 7; k++) {
      const a = R() * Math.PI * 2, d = 120 + R() * 420;
      balloons.push({ x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, y: yMean + 70 + R() * 110, s: 0.8 + R() * 0.5, yaw: R() * 6 });
    }
    const env = new THREE.SphereGeometry(7, 18, 12); env.scale(1, 1.2, 1);
    const balCols = [0xe8262b, 0xf6c61c, 0x1c58d6, 0x22b25e, 0xf47220, 0x8a46e0, 0xf2f2f2];
    instanced(env, new THREE.MeshLambertMaterial({ color: 0xffffff }), balloons, (it, k) => ({ color: new THREE.Color(balCols[k % balCols.length]) })).castShadow = false;
    const basket = new THREE.BoxGeometry(2, 1.5, 2); basket.translate(0, -11, 0);
    instanced(basket, new THREE.MeshLambertMaterial({ color: 0x7a5232 }), balloons).castShadow = false;
    const ropes = new THREE.CylinderGeometry(1.1, 2.8, 4, 8, 1, true); ropes.translate(0, -8.4, 0);
    instanced(ropes, new THREE.MeshBasicMaterial({ color: 0x3a3028, wireframe: true }), balloons).castShadow = false;
  } else if (theme === 'monaco') {
    bushes(many(160, 90), 3, 60, 0x55683a, 0x7d8a4e, 0.6, (x, z) => terrainHeight(x, z) > -0.5);
    // Pastel apartment blocks stepping up the hill.
    const dayWin = canvasTex(64, 128, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      for (let y = 6; y < h - 4; y += 12) for (let x = 5; x < w - 4; x += 11) {
        g.fillStyle = Math.random() < 0.15 ? '#5f7f99' : '#3d4a57'; g.fillRect(x, y, 6, 8);
        g.fillStyle = '#c9b48f'; g.fillRect(x - 1, y + 8, 8, 1.5); // little balconies
      }
    });
    const bm = new THREE.MeshStandardMaterial({ map: dayWin, roughness: 0.85 });
    const pastel = [0xf2d9b3, 0xf0c4a8, 0xe8e0cc, 0xf5e6c8, 0xd9b8a0, 0xf2efe6, 0xe3c9a6, 0xd8c4b0, 0xf4d0c0];
    const blocks = placeBlocks(scatter(quality === 'high' ? 460 : 260, 3, 110, (x, z) => terrainHeight(x, z) > -1), () => [10 + R() * 12, 12 + R() * 28, 9 + R() * 10]);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    instanced(box, bm, blocks, (it, k) => ({ scale: it.size, color: new THREE.Color(pastel[k % pastel.length]) }));
    // Yachts in the harbour.
    const yachts = [];
    for (let t = 0; t < 4000 && yachts.length < 70; t++) {
      const x = b.minX + R() * (b.maxX - b.minX), z = b.minZ + R() * (b.maxZ - b.minZ);
      if (terrainHeight(x, z) > -2.4 || track.distanceTo(x, z) < wall + 12) continue;
      if (yachts.some((y) => Math.hypot(y.x - x, y.z - z) < 16)) continue;
      yachts.push({ x, z, y: -1.6, s: 0.8 + R() * 0.6, yaw: 0.6 + (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.2 });
    }
    const hull = new THREE.BoxGeometry(4, 1.8, 13); hull.translate(0, 0.6, 0);
    instanced(hull, new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.4 }), yachts, (it) => ({ scale: [it.s, it.s, it.s] }));
    const cabin = new THREE.BoxGeometry(3, 1.5, 6); cabin.translate(0, 2.2, -1);
    instanced(cabin, new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.2, metalness: 0.4 }), yachts, (it) => ({ scale: [it.s, it.s, it.s] }));
    // Palm trees along the road.
    const palms = scatter(110, 1.5, 7, (x, z) => terrainHeight(x, z) > -1 && !roadAbove(x, z, wall + 8, 2));
    const pt = new THREE.CylinderGeometry(0.18, 0.3, 7, 8); pt.translate(0, 3.5, 0);
    instanced(pt, new THREE.MeshLambertMaterial({ color: 0x8a6a48 }), palms);
    instanced(palmCrown(), new THREE.MeshLambertMaterial({ color: 0xffffff }), palms, (it, k) => ({ color: greenTint(k, 0x3a7a30, 0x5f8f38) }));
    // The casino at the top of the hill, on the outside of the bend.
    let top = 0;
    for (let i = 0; i < n; i++) if (track.y[i] > track.y[top]) top = i;
    {
      // On the outside of the bend at the top of the hill, or wherever it fits nearby.
      let spot = null;
      const outside = track.curv[top] > 0 ? -1 : 1;
      for (const o of [0, -20, 20, -40, 40, -60, 60]) {
        for (const side of [outside, -outside]) for (const d of [wall + 20, wall + 30, wall + 42]) {
          if (spot) break;
          const i = (top + Math.round(o / 2) + n) % n;
          const x = track.x[i] - track.tz[i] * d * side, z = track.z[i] + track.tx[i] * d * side;
          const yaw = Math.atan2(-track.tz[i] * -side, track.tx[i] * -side);
          if (footprintClear(x, z, yaw, -19, 19, -11, 16, wall + 3)) spot = { x, z, yaw };
        }
      }
      if (spot) {
        const { x, z } = spot;
        const g = new THREE.Group();
        const cream = new THREE.MeshStandardMaterial({ color: 0xf1e6cc, roughness: 0.7 });
        const roof = new THREE.MeshStandardMaterial({ color: 0x5c8a7a, roughness: 0.5, metalness: 0.3 });
        const main = new THREE.Mesh(new THREE.BoxGeometry(36, 14, 20), cream); main.position.y = 7; g.add(main);
        for (const sx of [-1, 1]) {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 24, 5), cream); tower.position.set(sx * 15.5, 12, 8); g.add(tower);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(3.8, 5, 4), roof); cap.position.set(sx * 15.5, 26.5, 8); cap.rotation.y = Math.PI / 4; g.add(cap);
        }
        const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), roof); dome.position.y = 14; g.add(dome);
        const steps = new THREE.Mesh(new THREE.BoxGeometry(20, 1, 6), cream); steps.position.set(0, 0.5, 12); g.add(steps);
        g.position.set(x, terrainHeight(x, z), z);
        g.rotation.y = spot.yaw;
        add(g);
      }
    }
  } else if (theme === 'yas') {
    bushes(many(160, 90), 3, 80, 0x8f8a52, 0xb0a068, 0.5, (x, z) => terrainHeight(x, z) > -0.5);
    // Abu Dhabi skyline far away, lit up at dusk.
    cityBlocks(quality === 'high' ? 90 : 50, 260, 520, 50, 170);
    // Low sand-coloured buildings near the track.
    const sandWin = canvasTex(64, 128, (g, w, h) => {
      g.fillStyle = '#e9d6b4'; g.fillRect(0, 0, w, h);
      for (let y = 6; y < h - 4; y += 12) for (let x = 5; x < w - 4; x += 11) {
        g.fillStyle = Math.random() < 0.55 ? '#ffd08a' : '#4a4456'; g.fillRect(x, y, 6, 8);
      }
    });
    const lowMat = new THREE.MeshStandardMaterial({ map: sandWin, emissive: 0x6a4a20, emissiveMap: sandWin, emissiveIntensity: 0.35, roughness: 0.85 });
    const low = placeBlocks(scatter(quality === 'high' ? 110 : 60, 14, 120, (x, z) => terrainHeight(x, z) > -1), () => [14 + R() * 18, 6 + R() * 12, 12 + R() * 14]);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    instanced(box, lowMat, low, (it) => ({ scale: it.size, dy: -2 }));
    // Floodlight masts along the track.
    streetLamps(22);
    const masts = [];
    for (let i = 0; i < n; i += 45) {
      if (track.flag[i] & TUNNEL) continue;
      const side = (i / 45) % 2 ? 1 : -1, d = wall + 6;
      masts.push({ x: track.x[i] - track.tz[i] * d * side, z: track.z[i] + track.tx[i] * d * side, y: track.y[i], i, side, s: 1, yaw: 0 });
    }
    const mg = new THREE.CylinderGeometry(0.25, 0.4, 24, 6); mg.translate(0, 12, 0);
    instanced(mg, new THREE.MeshStandardMaterial({ color: 0x5a5c66 }), masts);
    const hg = new THREE.BoxGeometry(4, 2.2, 1.6); hg.translate(0, 24, 0);
    instanced(hg, new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), masts, (it) => ({ yaw: facing(it), scale: [1, 1, 1] }));
    // Palms.
    const palms = scatter(130, 2, 10, (x, z) => terrainHeight(x, z) > -1 && !roadAbove(x, z, wall + 8, 2));
    const pt = new THREE.CylinderGeometry(0.18, 0.3, 7, 8); pt.translate(0, 3.5, 0);
    instanced(pt, new THREE.MeshLambertMaterial({ color: 0x8a6a48 }), palms);
    instanced(palmCrown(), new THREE.MeshLambertMaterial({ color: 0xffffff }), palms, (it, k) => ({ color: greenTint(k, 0x3a7a30, 0x5f8f38) }));
    // Yachts in the marina.
    const yachts = [];
    for (let t = 0; t < 4000 && yachts.length < 45; t++) {
      const x = b.minX + R() * (b.maxX - b.minX), z = b.minZ + R() * (b.maxZ - b.minZ);
      if (terrainHeight(x, z) > -2.4 || track.distanceTo(x, z) < wall + 12) continue;
      if (yachts.some((y) => Math.hypot(y.x - x, y.z - z) < 16)) continue;
      yachts.push({ x, z, y: -1.6, s: 0.8 + R() * 0.6, yaw: R() < 0.5 ? 0.3 : 0.3 + Math.PI });
    }
    const hull = new THREE.BoxGeometry(4, 1.8, 13); hull.translate(0, 0.6, 0);
    instanced(hull, new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.4 }), yachts, (it) => ({ scale: [it.s, it.s, it.s] }));
    const cabin = new THREE.BoxGeometry(3, 1.5, 6); cabin.translate(0, 2.2, -1);
    instanced(cabin, new THREE.MeshStandardMaterial({ color: 0x2b3440, emissive: 0xffc070, emissiveIntensity: 0.25 }), yachts, (it) => ({ scale: [it.s, it.s, it.s] }));
    // The hotel that spans the track: a block on each side, a bridge over the road
    // and a glowing lattice roof over everything.
    if (track.def.hotelAt != null) {
      const i = track.indexAt(track.def.hotelAt), y0 = track.y[i];
      const g = new THREE.Group();
      const winTex = canvasTex(64, 128, (gc, w, h) => {
        gc.fillStyle = '#f2f0ea'; gc.fillRect(0, 0, w, h);
        for (let y = 4; y < h; y += 8) { gc.fillStyle = Math.random() < 0.7 ? '#ffd9a0' : '#3a3f55'; gc.fillRect(0, y, w, 5); }
      });
      winTex.repeat.set(2, 3);
      const wall0 = new THREE.MeshStandardMaterial({ map: winTex, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.45, roughness: 0.6 });
      const side = wall + 12, blockW = 18, blockH = 34;
      for (const sx of [-1, 1]) {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(blockW, blockH + 8, 30), wall0);
        blk.position.set(sx * (side + blockW / 2 - 3), (blockH + 8) / 2 - 8, 0); g.add(blk);
      }
      const span = 2 * (side + blockW - 3);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(span, 5, 14), wall0);
      bridge.position.set(0, 16, 0); g.add(bridge);
      const under = new THREE.Mesh(new THREE.BoxGeometry(span - 2 * blockW + 6, 0.4, 14), new THREE.MeshBasicMaterial({ color: 0xbfe2ff }));
      under.position.set(0, 13.4, 0); g.add(under);
      // Lattice roof: a wide, flat dome made of glowing lines.
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x8fd0ff, wireframe: true, transparent: true, opacity: 0.85 }));
      dome.scale.set(span / 2 + 6, 12, 34); dome.position.y = blockH - 6; g.add(dome);
      const glow = new THREE.Mesh(dome.geometry, new THREE.MeshBasicMaterial({ color: 0x3a6fa8, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
      glow.scale.copy(dome.scale).multiplyScalar(0.98); glow.position.copy(dome.position); g.add(glow);
      g.position.set(track.x[i], y0, track.z[i]);
      g.rotation.y = Math.atan2(track.tx[i], track.tz[i]);
      g.traverse((m) => { if (m.isMesh && !m.material.wireframe) { m.castShadow = shadows; m.receiveShadow = shadows; } });
      add(g);
    }
  } else if (theme === 'speedway') {
    const L = track.length;
    const sRel = (i) => (track.s[i] > L / 2 ? track.s[i] - L : track.s[i]); // -L/2..L/2, 0 at the line
    // A ribbon between two lateral offsets over a run of samples; ya/yb give the heights.
    function ribbon(idxs, la, lb, ya, yb, mat, uScale = 24) {
      const pos = [], uv = [], idx = [];
      idxs.forEach((i, k) => {
        const nx = -track.tz[i], nz = track.tx[i], u = track.s[i] / uScale;
        pos.push(track.x[i] + nx * la, ya(i), track.z[i] + nz * la, track.x[i] + nx * lb, yb(i), track.z[i] + nz * lb);
        uv.push(u, 0, u, 1);
        if (k) { const a0 = (k - 1) * 2; idx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3); }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const m = add(new THREE.Mesh(g, mat)); m.receiveShadow = shadows;
      return m;
    }
    // ---- the big grandstand along the front stretch, packed with fans
    const crowdTex = canvasTex(256, 512, (g, w, h) => {
      const rows = 40, rh = h / rows;
      const shirts = ['#e8262b', '#f4f4f4', '#1c58d6', '#f6c61c', '#2a2c33', '#22b25e', '#f47220', '#c9cdd4', '#8a2030', '#3a6fd0'];
      for (let r = 0; r < rows; r++) {
        g.fillStyle = '#7c8088'; g.fillRect(0, r * rh, w, rh); // seat row
        g.fillStyle = '#5c6068'; g.fillRect(0, (r + 1) * rh - 2, w, 2);
        for (let x = 0; x < w; x += 6) if (Math.random() < 0.8) {
          g.fillStyle = shirts[Math.random() * shirts.length | 0];
          g.fillRect(x + 1, r * rh + 4, 4, rh - 6);
          g.fillStyle = '#e0b48c'; g.fillRect(x + 1.5, r * rh + 1.5, 3, 3); // heads
        }
      }
      g.fillStyle = '#a4a8b0'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 6, h); // aisles
    });
    const standMat = new THREE.MeshStandardMaterial({ map: crowdTex, roughness: 0.9, side: THREE.DoubleSide });
    const concrete = new THREE.MeshStandardMaterial({ color: 0xc4c7cd, roughness: 0.85, side: THREE.DoubleSide });
    const glass = new THREE.MeshStandardMaterial({ color: 0x1e2a3a, roughness: 0.1, metalness: 0.6, side: THREE.DoubleSide });
    const SL0 = wall + 7, SL1 = wall + 50, SH0 = 3, SH1 = 30;
    const front = [];
    for (let k = 0; k < n; k++) { const i = (k + Math.floor(n / 2)) % n, sr = sRel(i); if (sr > -540 && sr < 110) front.push(i); }
    const base = new Float32Array(n);
    for (const i of front) base[i] = Math.max(terrainHeight(track.x[i] - track.tz[i] * SL0, track.z[i] + track.tx[i] * SL0), track.yAt(i, wall));
    ribbon(front, SL0, SL1, (i) => base[i] + SH0, (i) => base[i] + SH1, standMat, 24);
    ribbon(front, SL0, SL0, (i) => base[i] - 3, (i) => base[i] + SH0, concrete);
    ribbon(front, SL1, SL1, (i) => base[i] - 3, (i) => base[i] + SH1 + 9, concrete);
    // Suites along the top and a press box in the middle.
    ribbon(front, SL1 - 0.2, SL1 - 0.2, (i) => base[i] + SH1 + 1, (i) => base[i] + SH1 + 7, glass);
    ribbon(front, SL1 - 5, SL1 + 0.3, (i) => base[i] + SH1 + 9, (i) => base[i] + SH1 + 9, concrete);
    const mid = front.filter((i) => Math.abs(sRel(i) + 200) < 70);
    if (mid.length > 2) {
      ribbon(mid, SL1 - 6, SL1 - 6, (i) => base[i] + SH1 + 9, (i) => base[i] + SH1 + 17, glass);
      ribbon(mid, SL1 - 7, SL1 + 0.3, (i) => base[i] + SH1 + 17, (i) => base[i] + SH1 + 17, concrete);
    }
    for (let k = 0; k < front.length; k += 10) { const p = track.pointAt(track.s[front[k]], (SL0 + SL1) / 2); reserved.push({ x: p.x, z: p.z, r: 36 }); }
    // Flags along the top of the grandstand.
    const flags = [];
    for (let k = 0; k < front.length; k += 12) {
      const i = front[k];
      flags.push({ x: track.x[i] - track.tz[i] * (SL1 - 1), z: track.z[i] + track.tx[i] * (SL1 - 1), y: base[i] + SH1 + 9, i, side: 1, s: 1, yaw: Math.atan2(track.tx[i], track.tz[i]) });
    }
    const pole = new THREE.CylinderGeometry(0.08, 0.08, 6, 5); pole.translate(0, 3, 0);
    instanced(pole, new THREE.MeshStandardMaterial({ color: 0xdddddd }), flags);
    const flagG = new THREE.PlaneGeometry(2.4, 1.4); flagG.translate(1.2, 5.2, 0);
    const flagCols = [0xe8262b, 0x1c58d6, 0xf6c61c, 0x22b25e, 0xf2f2f2, 0xf47220];
    instanced(flagG, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), flags, (it, k) => ({ color: new THREE.Color(flagCols[k % flagCols.length]) }));
    // ---- infield: team haulers behind the pits, then rows of motorhomes
    const inside = (x, z) => insideLoop(x, z) && track.distanceTo(x, z) > wall + 14;
    const haulers = [];
    for (let k = 0; k < front.length; k += 4) {
      const i = front[k];
      if (Math.abs(sRel(i) + 40) > 150) continue;
      for (const d of [wall + 44, wall + 64]) {
        const x = track.x[i] + track.tz[i] * d, z = track.z[i] - track.tx[i] * d;
        if (!inside(x, z) || reserved.some((r) => Math.hypot(x - r.x, z - r.z) < r.r)) continue;
        if (haulers.some((h) => Math.hypot(h.x - x, h.z - z) < 7)) continue;
        haulers.push({ x, z, y: terrainHeight(x, z), i, side: -1, s: 1, yaw: Math.atan2(track.tx[i], track.tz[i]) + Math.PI / 2 });
      }
    }
    const haulG = new THREE.BoxGeometry(2.6, 4, 17); haulG.translate(0, 2, 0);
    const teamCols = [0xe8262b, 0x1c58d6, 0xf6c61c, 0x22b25e, 0xf2f2f2, 0x24262b, 0xf47220, 0x8a46e0, 0x0aa37f];
    instanced(haulG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.2 }), haulers, (it, k) => ({ color: new THREE.Color(teamCols[k % teamCols.length]) }));
    for (const h of haulers) reserved.push({ x: h.x, z: h.z, r: 10 });
    const rvs = [];
    const bx = track.bounds;
    for (let gx = bx.minX; gx < bx.maxX; gx += 7) for (let gz = bx.minZ; gz < bx.maxZ; gz += 16) {
      const x = gx + (R() - 0.5) * 2, z = gz + (R() - 0.5) * 3;
      if (R() < 0.35 || !inside(x, z) || track.distanceTo(x, z) < wall + 60) continue;
      if (reserved.some((r) => Math.hypot(x - r.x, z - r.z) < r.r)) continue;
      rvs.push({ x, z, y: terrainHeight(x, z), s: 1, yaw: (R() - 0.5) * 0.2 });
      if (rvs.length >= many(520, 300)) break;
    }
    const rvG = new THREE.BoxGeometry(2.5, 3.1, 11); rvG.translate(0, 1.6, 0);
    const rvCols = [0xf4f2ec, 0xe8e2d4, 0xdfe4ea, 0xf0ece0, 0xd8cfbc];
    instanced(rvG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), rvs, (it, k) => ({ color: new THREE.Color(rvCols[k % rvCols.length]) }));
    const awnG = new THREE.BoxGeometry(2.2, 0.1, 7); awnG.translate(2.3, 2.6, 0);
    instanced(awnG, new THREE.MeshLambertMaterial({ color: 0xffffff }), rvs, (it, k) => ({ color: new THREE.Color(flagCols[(k * 7) % flagCols.length]) }));
    // Scoreboard pylon in the infield, facing the grandstand.
    {
      const i = track.indexAt(L - 200), d = wall + 26;
      const px = track.x[i] + track.tz[i] * d, pz = track.z[i] - track.tx[i] * d;
      const tex = canvasTex(128, 512, (g, w, h) => {
        g.fillStyle = '#101216'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#e8262b'; g.fillRect(0, 0, w, 64);
        g.fillStyle = '#fff'; g.font = 'italic 900 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('LAP', w / 2, 33);
        const nums = [7, 14, 22, 31, 42, 77, 9, 3];
        g.font = '900 40px system-ui, sans-serif';
        nums.forEach((num, k) => { g.fillStyle = k % 2 ? '#ffd45a' : '#f4f4f4'; g.fillText(String(num), w / 2, 100 + k * 52); });
      }, { repeat: false });
      const pyl = new THREE.Group();
      const face = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.6 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x2a2c33, roughness: 0.6 });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 34, 2.6), [dark, dark, dark, dark, face, face]);
      tower.position.y = 21; pyl.add(tower);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2, 5, 2), dark); leg.position.y = 2.5; pyl.add(leg);
      pyl.position.set(px, terrainHeight(px, pz), pz);
      pyl.rotation.y = Math.atan2(track.tx[i], track.tz[i]) - Math.PI / 2; // face out towards the stands
      pyl.traverse((m) => { if (m.isMesh) m.castShadow = shadows; });
      add(pyl);
      reserved.push({ x: px, z: pz, r: 8 });
    }
    // ---- outside: parking lots full of cars, then woods
    const carG = new THREE.BoxGeometry(1.9, 1.4, 4.4); carG.translate(0, 0.7, 0);
    const lotMat = new THREE.MeshStandardMaterial({ color: 0x55575c, roughness: 0.95 });
    const parked = [];
    let lots = 0;
    for (let t = 0; t < 400 && lots < many(9, 6); t++) {
      const i = Math.floor(R() * n), d = wall + 80 + R() * 160;
      const x = track.x[i] - track.tz[i] * d, z = track.z[i] + track.tx[i] * d;
      const yaw = Math.atan2(track.tx[i], track.tz[i]), W = 90, D = 60;
      if (insideLoop(x, z) || !footprintClear(x, z, yaw, -W / 2, W / 2, -D / 2, D / 2, wall + 40)) continue;
      if (reserved.some((r) => Math.hypot(x - r.x, z - r.z) < r.r + 50)) continue;
      const y = terrainHeight(x, z) + 0.08;
      const lot = new THREE.Mesh(new THREE.PlaneGeometry(W, D), lotMat);
      lot.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ');
      lot.position.set(x, y, z); lot.receiveShadow = shadows; add(lot);
      const c = Math.cos(yaw), sn = Math.sin(yaw);
      for (let lx = -W / 2 + 3; lx < W / 2 - 2; lx += 3) for (const lz of [-22, -16, -6, 0, 10, 16]) {
        if (R() < 0.25) continue;
        parked.push({ x: x + lx * c + lz * sn, z: z - lx * sn + lz * c, y, s: 1, yaw: yaw + (R() < 0.5 ? 0 : Math.PI) });
      }
      reserved.push({ x, z, r: 58 });
      lots++;
    }
    const carCols = [0xc8ccd2, 0x24262b, 0xf2f2f2, 0x8a1a1a, 0x1c3f7a, 0x6a6e74, 0xb8a27a, 0x2a5a3a];
    instanced(carG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.3 }), parked, (it, k) => ({ color: new THREE.Color(carCols[(k * 13) % carCols.length]) }));
    woods(many(900, 500), { pineShare: 0.35, minD: 60, maxD: 420, test: (x, z) => !insideLoop(x, z) });
    bushes(many(140, 80), 12, 200, 0x4f7a34, 0x6a8a3c, 0.6);
    // A blimp over the track.
    {
      const g = new THREE.Group();
      const blimpTex = canvasTex(512, 128, (c, w, h) => {
        c.fillStyle = '#f4f4f4'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#e8262b'; c.font = 'italic 900 56px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('LATE BRAKE', w / 4, h / 2); c.fillText('LATE BRAKE', w * 3 / 4, h / 2);
      }, { repeat: false });
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshStandardMaterial({ map: blimpTex, roughness: 0.5 }));
      body.scale.set(9, 9, 34); body.rotation.y = Math.PI / 2; g.add(body);
      const gond = new THREE.Mesh(new THREE.BoxGeometry(6, 2.4, 2.6), new THREE.MeshStandardMaterial({ color: 0x2a2c33 })); gond.position.y = -9.6; g.add(gond);
      for (const sx of [-1, 1]) { const fin = new THREE.Mesh(new THREE.BoxGeometry(6, 0.4, 7), new THREE.MeshStandardMaterial({ color: 0xe8262b })); fin.position.set(-30, 0, sx * 5); fin.rotation.x = sx * 0.5; g.add(fin); }
      const vfin = new THREE.Mesh(new THREE.BoxGeometry(6, 9, 0.4), new THREE.MeshStandardMaterial({ color: 0xe8262b })); vfin.position.set(-30, 4, 0); g.add(vfin);
      g.position.set(cx + 60, 110, cz - 40); g.rotation.y = 0.6;
      add(g);
    }
  } else {
    // Canyon: layered rock spires, boulders, cacti and dry shrubs.
    const spireG = new THREE.CylinderGeometry(0.62, 1, 1, 12, 12);
    {
      const p = spireG.attributes.position, cols = [];
      const dark = new THREE.Color(0x9c4a30), light = new THREE.Color(0xc9784c), c = new THREE.Color();
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k) + 0.5, z = p.getZ(k), a = Math.atan2(x, z);
        const f = 1 + (vnoise(Math.cos(a) * 1.6 + y * 2.5, Math.sin(a) * 1.6 + 7) - 0.5) * 0.5 - Math.max(0, y - 0.85) * 0.8;
        p.setXYZ(k, x * f, y, z * f);
        c.copy(dark).lerp(light, 0.5 + 0.5 * Math.sin(y * 24 + vnoise(a * 2, y * 4) * 2)).multiplyScalar(0.8 + y * 0.25);
        cols.push(c.r, c.g, c.b);
      }
      spireG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      spireG.computeVertexNormals();
    }
    const spires = scatter(many(170, 100), 8, 220);
    instanced(spireG, new THREE.MeshLambertMaterial({ vertexColors: true }), spires, (it) => {
      const w = Math.min(3 + R() * 8, Math.max(1.2, (track.distanceTo(it.x, it.z) - wall - 1) / 1.3)), h = 6 + R() * 30 * Math.min(1, it.d / 60);
      return { scale: [w, h, w * (0.6 + R() * 0.7)], dy: -1 };
    });
    boulders(many(160, 90), 4, 200, 0xa8502e, 0xc0683a);
    const cacti = scatter(many(380, 220), 3, 150);
    const cg = new THREE.CylinderGeometry(0.35, 0.4, 4.5, 8); cg.translate(0, 2.25, 0);
    const top = new THREE.SphereGeometry(0.35, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2); top.translate(0, 4.5, 0);
    const arm = new THREE.CylinderGeometry(0.25, 0.25, 1.8, 7); arm.translate(0.9, 2.8, 0);
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff });
    instanced(mergeGeos([cg, top, arm]), cm, cacti, (it, k) => ({ color: greenTint(k, 0x3f6b35, 0x5f8040) }));
    bushes(many(320, 180), 2, 120, 0x7c6a3a, 0x9a8a4a, 0.55);
  }

  return {
    group, sun, sunDir, hemi, gantryLights, terrainHeight, theme: T, tunnelRuns, pitsAt,
    // Keep the sun's shadow box centred on the player.
    follow(x, y, z) {
      sun.position.set(x + sunDir.x * 80, y + sunDir.y * 80, z + sunDir.z * 80);
      sun.target.position.set(x, y, z);
    },
    dispose() {
      scene.remove(group);
      if (envTex) { if (scene.environment === envTex) scene.environment = null; envTex.dispose(); }
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) for (const m of [].concat(o.material)) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }
      });
    },
  };
}
