// Builds everything you see around the track: road, kerbs, barriers, tunnel,
// terrain, sky and scenery. One theme per circuit.
import * as THREE from '../vendor/three.module.min.js';
import { TUNNEL } from './tracks.js';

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
    if (T.centre) for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 3, y, 6, 64);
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
        pos.push(track.x[i] + nx * hw * side, track.y[i] + 0.03, track.z[i] + nz * hw * side);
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
            pos.push(track.x[i] + nx * off * side, track.y[i] + h, track.z[i] + nz * off * side);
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
        const x = track.x[i] + nx * lat, z = track.z[i] + nz * lat, y = track.y[i];
        pos.push(x, y - 0.3, z, x, y + height, z);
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
        const x = track.x[i] + nx * lat, z = track.z[i] + nz * lat, y = track.y[i];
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
      m.makeTranslation(track.x[i] - track.tz[i] * lat * side, track.y[i] + h / 2 - 0.2, track.z[i] + track.tx[i] * lat * side);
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

  // ----- terrain
  const b = track.bounds, margin = quality === 'high' ? 650 : 450;
  const tx0 = b.minX - margin, tz0 = b.minZ - margin;
  const tw = b.maxX - b.minX + 2 * margin, td = b.maxZ - b.minZ + 2 * margin;
  const segs = quality === 'high' ? 260 : 180;
  const segX = segs, segZ = Math.round(segs * td / tw);
  const heights = new Float32Array((segX + 1) * (segZ + 1));
  let yMean = 0; for (let i = 0; i < n; i++) yMean += track.y[i]; yMean /= n;
  const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
  const theme = track.def.theme;
  function natural(x, z) {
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
  {
    const geo = new THREE.PlaneGeometry(tw, td, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    const g1 = new THREE.Color(T.ground[0]), g2 = new THREE.Color(T.ground[1]), rc = new THREE.Color(T.rock);
    const snow = T.snow != null ? new THREE.Color(T.snow) : null;
    const c = new THREE.Color();
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k) + tx0 + tw / 2, z = p.getZ(k) + tz0 + td / 2;
      const i = track.nearestIndex(x, z, 4);
      const d = Math.hypot(track.x[i] - x, track.z[i] - z);
      let roadH = track.y[i] - 0.12;
      let nat = natural(x, z);
      let w = smooth(wall + 3, wall + (theme === 'docks' ? 30 : 45), d);
      if (theme === 'docks' && d < wall + 30) nat = Math.max(nat, -0.15);
      if (tunnelSample(i)) { roadH = track.y[i] + 10 + fbm(x / 20, z / 20) * 6; w = smooth(wall + 25, wall + 60, d); }
      const h = roadH + (nat - roadH) * w;
      p.setY(k, h);
      p.setX(k, x); p.setZ(k, z);
      heights[k] = h;
      // colour
      const nz = fbm(x / 25, z / 25);
      c.copy(g1).lerp(g2, nz);
      if (theme === 'alpen') {
        if (h > yMean + 58 + nz * 20) c.copy(snow);
        else if (w > 0.5 && fbm(x / 60 + 3, z / 60) > 0.6) c.lerp(rc, 0.7);
      } else if (theme === 'canyon') {
        c.lerp(rc, smooth(4, 30, h) * 0.8);
      } else if (h < -1) c.set(0x10131c);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const terr = add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));
    terr.receiveShadow = shadows;
  }
  function terrainHeight(x, z) {
    const fx = (x - tx0) / tw * segX, fz = (z - tz0) / td * segZ;
    const ix = Math.max(0, Math.min(segX - 1, Math.floor(fx))), iz = Math.max(0, Math.min(segZ - 1, Math.floor(fz)));
    const ux = Math.min(1, Math.max(0, fx - ix)), uz = Math.min(1, Math.max(0, fz - iz));
    const r = segX + 1;
    const h00 = heights[iz * r + ix], h10 = heights[iz * r + ix + 1], h01 = heights[(iz + 1) * r + ix], h11 = heights[(iz + 1) * r + ix + 1];
    return (h00 * (1 - ux) + h10 * ux) * (1 - uz) + (h01 * (1 - ux) + h11 * ux) * uz;
  }

  if (theme === 'docks') {
    const water = add(new THREE.Mesh(new THREE.PlaneGeometry(tw, td), new THREE.MeshStandardMaterial({ color: 0x0b1630, roughness: 0.15, metalness: 0.6 })));
    water.rotation.x = -Math.PI / 2; water.position.set(tx0 + tw / 2, -1.6, tz0 + td / 2);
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
      if (test && !test(x, z, i, side, d)) continue;
      out.push({ x, z, y: terrainHeight(x, z), i, side, d, yaw: R() * Math.PI * 2, s: 0.7 + R() * 0.6 });
    }
    return out;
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
      m.rotation.set(-Math.PI / 2, 0, -p.heading + Math.PI); m.position.set(p.x, p.y + 0.05, p.z);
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
    const roof = new THREE.Mesh(new THREE.BoxGeometry(62, 0.4, 11), new THREE.MeshStandardMaterial({ color: theme === 'docks' ? 0x2b2b36 : 0xd9dce2 }));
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
    const si = Math.floor(n * 0.985) % n;
    const side = -1, d = wall + 12;
    stand.position.set(track.x[si] - track.tz[si] * d * side - track.tx[si] * 10, track.y[si], track.z[si] + track.tx[si] * d * side - track.tz[si] * 10);
    stand.rotation.y = Math.atan2(track.tx[si], track.tz[si]) + Math.PI / 2 * side;
    add(stand);
  }

  // ----- themed scenery
  const lamps = [];
  if (theme === 'alpen') {
    const trees = scatter(quality === 'high' ? 1400 : 700, 4, 220);
    const leaf = new THREE.MeshLambertMaterial({ color: 0x2f5a2e });
    const trunk = new THREE.MeshLambertMaterial({ color: 0x5b3a22 });
    const cone = new THREE.ConeGeometry(2.2, 7, 7); cone.translate(0, 5.2, 0);
    const cone2 = new THREE.ConeGeometry(1.6, 5, 7); cone2.translate(0, 8.2, 0);
    instanced(cone, leaf, trees);
    instanced(cone2, leaf, trees);
    const tr = new THREE.CylinderGeometry(0.25, 0.35, 2.4, 6); tr.translate(0, 1.2, 0);
    instanced(tr, trunk, trees);
    const rocks = scatter(160, 3, 120);
    instanced(new THREE.IcosahedronGeometry(1.6, 0), new THREE.MeshStandardMaterial({ color: 0x8a8882, flatShading: true, roughness: 1 }), rocks, (it) => ({ scale: [it.s * 1.6, it.s, it.s * 1.3], dy: 0.3 }));
    // Chalets.
    const chalets = scatter(14, 12, 90);
    const body = new THREE.BoxGeometry(8, 4.5, 6); body.translate(0, 2.25, 0);
    instanced(body, new THREE.MeshLambertMaterial({ color: 0xa8743f }), chalets, (it) => ({ yaw: facing(it), scale: [1, 1, 1] }));
    const roofG = new THREE.CylinderGeometry(0.01, 5.4, 3, 4, 1); roofG.rotateY(Math.PI / 4); roofG.scale(1.25, 1, 0.95); roofG.translate(0, 6, 0);
    instanced(roofG, new THREE.MeshLambertMaterial({ color: 0x6a3020 }), chalets, (it) => ({ yaw: facing(it), scale: [1, 1, 1] }));
    // Cows on the meadows.
    const cows = scatter(26, 8, 60, (x, z) => terrainHeight(x, z) < yMean + 40);
    const cowBody = new THREE.BoxGeometry(0.9, 0.9, 1.9); cowBody.translate(0, 1.05, 0);
    instanced(cowBody, new THREE.MeshLambertMaterial({ color: 0xffffff }), cows, (it, k) => ({ scale: [1, 1, 1], color: new THREE.Color(k % 3 ? 0x6b4a2b : 0xf2f0ea) }));
    const cowHead = new THREE.BoxGeometry(0.5, 0.5, 0.6); cowHead.translate(0, 1.45, 1.15);
    instanced(cowHead, new THREE.MeshLambertMaterial({ color: 0xe9e4da }), cows, () => ({ scale: [1, 1, 1] }));
    const legs = new THREE.BoxGeometry(0.75, 0.6, 1.5); legs.translate(0, 0.3, 0);
    instanced(legs, new THREE.MeshLambertMaterial({ color: 0x3a2b20 }), cows, () => ({ scale: [1, 1, 1] }));
    // Big snowy peaks on the horizon.
    const peaks = [];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + R() * 0.3, d = 1200 + R() * 300;
      peaks.push({ x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, y: -20, s: 1, yaw: R() * 6, h: 260 + R() * 260, r: 260 + R() * 160 });
    }
    const pg = new THREE.ConeGeometry(1, 1, 6); pg.translate(0, 0.5, 0);
    const pm = new THREE.MeshLambertMaterial({ color: 0x6f7c8f, fog: false, flatShading: true });
    instanced(pg, pm, peaks, (it) => ({ scale: [it.r, it.h, it.r] }));
    const cap = new THREE.ConeGeometry(1, 1, 6); cap.translate(0, 0.5, 0);
    instanced(cap, new THREE.MeshLambertMaterial({ color: 0xf6f8fb, fog: false, flatShading: true }), peaks, (it) => ({ scale: [it.r * 0.36, it.h * 0.36, it.r * 0.36], dy: it.h * 0.645 }));
  } else if (theme === 'docks') {
    // City blocks with lit windows.
    const winTex = canvasTex(64, 128, (g, w, h) => {
      g.fillStyle = '#050509'; g.fillRect(0, 0, w, h);
      for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) {
        const r = Math.random();
        g.fillStyle = r < 0.35 ? '#ffd890' : r < 0.45 ? '#7fd8ff' : r < 0.5 ? '#ff7ad9' : '#0d0d16';
        g.fillRect(x, y, 6, 6);
      }
    });
    const bmat = new THREE.MeshStandardMaterial({ color: 0x1a1b24, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.9, map: winTex, roughness: 0.8 });
    const bldg = scatter(quality === 'high' ? 260 : 150, 8, 140, (x, z) => terrainHeight(x, z) > -1);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    instanced(box, bmat, bldg, (it) => {
      const h = 12 + R() * 50, w = 10 + R() * 14;
      return { yaw: facing(it), scale: [w, h, 10 + R() * 12] };
    });
    // Containers on the quay.
    const cont = scatter(140, 6, 70, (x, z) => terrainHeight(x, z) > -1);
    const cbox = new THREE.BoxGeometry(2.4, 2.6, 6); cbox.translate(0, 1.3, 0);
    const pal = [0xc0392b, 0x2471a3, 0x1e8449, 0xd68910, 0x7d3c98];
    instanced(cbox, new THREE.MeshStandardMaterial({ roughness: 0.7 }), cont, (it, k) => ({ yaw: facing(it), scale: [1, 1, 1], dy: (k % 3 === 0 ? 2.6 : 0), color: new THREE.Color(pal[k % pal.length]) }));
    // Street lamps along the walls (bulbs glow, plus a light pool on the road).
    const poleList = [];
    for (let i = 0; i < n; i += 22) for (const side of [-1, 1]) {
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
    // Neon signs on some buildings.
    const signs = scatter(40, 5, 12, (x, z) => terrainHeight(x, z) > -1);
    const sg = new THREE.PlaneGeometry(6, 1.6);
    const neonCols = [0xff2bd6, 0x21e6ff, 0xfff23a, 0x7cff6b];
    instanced(sg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), signs, (it, k) => ({ yaw: facing(it), dy: 5 + (k % 4) * 2, scale: [1, 1, 1], color: new THREE.Color(neonCols[k % 4]) }));
    // Harbour cranes in the distance.
    const cranes = [];
    for (let k = 0; k < 6; k++) { const a = R() * Math.PI * 2, d = 500 + R() * 250; cranes.push({ x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, y: 0, s: 1, yaw: R() * 6 }); }
    const legG = new THREE.BoxGeometry(14, 40, 1.5); legG.translate(0, 20, 0);
    const craneM = new THREE.MeshLambertMaterial({ color: 0x9b2e1f, emissive: 0x220000 });
    instanced(legG, craneM, cranes, () => ({ scale: [1, 1, 1] }));
    const armG = new THREE.BoxGeometry(2, 2, 60); armG.translate(0, 41, 14);
    instanced(armG, craneM, cranes, () => ({ scale: [1, 1, 1] }));
  } else {
    // Canyon: red rock spires, mesas, cacti, bushes.
    const rocks = scatter(quality === 'high' ? 220 : 130, 6, 220);
    const rg = new THREE.IcosahedronGeometry(1, 0);
    instanced(rg, new THREE.MeshStandardMaterial({ color: 0xb0583a, flatShading: true, roughness: 1 }), rocks, (it) => {
      const w = 3 + R() * 9, h = 4 + R() * 22 * Math.min(1, it.d / 60);
      return { scale: [w, h, w * (0.6 + R() * 0.8)], dy: h * 0.3 };
    });
    const mesas = [];
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2 + R() * 0.3, d = 900 + R() * 400; mesas.push({ x: cx + Math.sin(a) * d, z: cz + Math.cos(a) * d, y: -5, s: 1, yaw: R() * 6 }); }
    const mg = new THREE.CylinderGeometry(1, 1.25, 1, 7); mg.translate(0, 0.5, 0);
    instanced(mg, new THREE.MeshLambertMaterial({ color: 0xb45a36, fog: false, flatShading: true }), mesas, () => ({ scale: [90 + R() * 120, 70 + R() * 110, 90 + R() * 120] }));
    const cacti = scatter(quality === 'high' ? 380 : 220, 3, 150);
    const cg = new THREE.CylinderGeometry(0.35, 0.4, 4.5, 7); cg.translate(0, 2.25, 0);
    const cm = new THREE.MeshLambertMaterial({ color: 0x3f6b35 });
    instanced(cg, cm, cacti);
    const arm = new THREE.CylinderGeometry(0.25, 0.25, 1.8, 6); arm.translate(0.9, 2.8, 0);
    instanced(arm, cm, cacti);
    const bush = scatter(300, 2, 120);
    instanced(new THREE.IcosahedronGeometry(0.8, 0), new THREE.MeshLambertMaterial({ color: 0x7c6a3a, flatShading: true }), bush, (it) => ({ scale: [it.s, it.s * 0.6, it.s], dy: 0.2 }));
  }

  return {
    group, sun, sunDir, hemi, gantryLights, terrainHeight, theme: T, tunnelRuns,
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
