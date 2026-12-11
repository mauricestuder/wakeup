// 3D scenery for the Jura Ring: road, kerbs, run-off, barriers, terrain,
// grandstands, pit building, gantry, boards, trees, sky.
import * as THREE from '../vendor/three.module.min.js';
import { ROAD_HALF, KERB_W, GRASS_GAP } from './trackData.js';

let seed = 1234567;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function canvasTex(w, h, draw, { repeat = true, nearest = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  t.anisotropy = 8;
  return t;
}

function noiseFill(g, w, h, base, amp, n = 1) {
  const img = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = (rnd() - 0.5) * amp;
    img.data[i * 4] = base[0] + v * n; img.data[i * 4 + 1] = base[1] + v * n; img.data[i * 4 + 2] = base[2] + v * n;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

// value noise for hills
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3) * 0.17;

export function buildWorld(scene, td, renderer) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const N = td.N;
  const P = (i) => (i + N) % N;

  // ---------- textures
  const asphaltTex = canvasTex(512, 1024, (g, w, h) => {
    noiseFill(g, w, h, [58, 60, 64], 26);
    // darker rubbered band along the middle, subtle patches
    for (let k = 0; k < 140; k++) {
      g.fillStyle = `rgba(${20 + rnd() * 30},${20 + rnd() * 30},${24 + rnd() * 30},${0.05 + rnd() * 0.08})`;
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 30, 20 + rnd() * 90, 0, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(15,15,18,0.22)'; g.fillRect(w * 0.3, 0, w * 0.4, h);
    // white edge lines
    g.fillStyle = '#e9e9e4';
    const lw = Math.round(w * 0.2 / 13);
    g.fillRect(0, 0, lw, h); g.fillRect(w - lw, 0, lw, h);
  });
  asphaltTex.anisotropy = maxAniso;
  const kerbTex = canvasTex(2, 2, (g) => {
    g.fillStyle = '#d6211b'; g.fillRect(0, 0, 2, 1);
    g.fillStyle = '#f2f2ee'; g.fillRect(0, 1, 2, 1);
  }, { nearest: true });
  const groundTex = canvasTex(256, 256, (g, w, h) => noiseFill(g, w, h, [200, 200, 200], 70));
  groundTex.anisotropy = maxAniso;

  // ---------- road
  {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const j = i % N;
      for (const side of [1, -1]) {
        pos.push(td.px[j] + td.lx[j] * ROAD_HALF * side, td.py[j] + 0.02, td.pz[j] + td.lz[j] * ROAD_HALF * side);
        uv.push(side > 0 ? 0 : 1, i * td.ds / 26);
      }
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const road = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92, metalness: 0 }));
    road.receiveShadow = true;
    scene.add(road);
  }

  // ---------- kerbs (raised, striped)
  {
    const pos = [], uv = [], idx = [];
    let vi = 0;
    for (const side of [1, -1]) {
      let i = 0;
      while (i < N) {
        if (!td.kerb[i]) { i++; continue; }
        let j = i; while (j < N && td.kerb[j]) j++;
        const start = vi;
        for (let q = i; q <= Math.min(j, N - 1) + 1 && q <= N; q++) {
          const k = q % N;
          const fade = Math.min(1, (q - i) / 6, (j - q) / 6 + 0.01);
          const lift = 0.05 * Math.max(0, fade);
          for (const [off, h] of [[0, 0.025], [KERB_W * 0.55, 0.025 + lift], [KERB_W, 0.02]]) {
            const o = (ROAD_HALF + off) * side;
            pos.push(td.px[k] + td.lx[k] * o, td.py[k] + h, td.pz[k] + td.lz[k] * o);
            uv.push(off / KERB_W, q * td.ds / 3);
          }
          if (q > i) {
            const a = vi - 3, b = vi;
            const tri = side > 0 ? [[a, b, a + 1], [a + 1, b, b + 1], [a + 1, b + 1, a + 2], [a + 2, b + 1, b + 2]]
                                 : [[a, a + 1, b], [a + 1, b + 1, b], [a + 1, a + 2, b + 1], [a + 2, b + 2, b + 1]];
            for (const t of tri) idx.push(...t);
          }
          vi += 3;
        }
        i = j;
        void start;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.6, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    scene.add(m);
  }

  // ---------- run-off (grass + gravel), one ribbon per side, vertex coloured
  const grassCol = new THREE.Color('#4f7a32'), gravelCol = new THREE.Color('#c9b48c');
  {
    const pos = [], uv = [], col = [], idx = [];
    let vi = 0;
    for (const side of [1, -1]) {
      for (let i = 0; i <= N; i++) {
        const k = i % N;
        const wall = side > 0 ? td.wallL[k] : td.wallR[k];
        const grav = side > 0 ? td.gravL[k] : td.gravR[k];
        const offs = [ROAD_HALF, ROAD_HALF + KERB_W, ROAD_HALF + KERB_W + GRASS_GAP, ROAD_HALF + KERB_W + GRASS_GAP + 0.3, wall + 1.5];
        offs.forEach((o, n) => {
          const oo = Math.min(o, wall + 1.5) * side;
          pos.push(td.px[k] + td.lx[k] * oo, td.py[k] - 0.01, td.pz[k] + td.lz[k] * oo);
          uv.push(oo / 6, i * td.ds / 6);
          const c = (grav && n >= 3) ? gravelCol : grassCol;
          col.push(c.r, c.g, c.b);
        });
        if (i < N) {
          for (let n = 0; n < 4; n++) {
            const a = vi + n, b = vi + 5 + n;
            if (side > 0) idx.push(a, b, a + 1, a + 1, b, b + 1);
            else idx.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
        vi += 5;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: groundTex, roughness: 1 }));
    m.receiveShadow = true;
    scene.add(m);
  }

  // ---------- barriers: armco + tyre band + catch fence
  {
    const barrierTex = canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = '#b9bec4'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#8d9399'; g.fillRect(0, h * 0.45, w, h * 0.1);
      const cols = ['#1d4ed8', '#f2f2ee'];
      for (let x = 0; x < 8; x++) { g.fillStyle = cols[x % 2]; g.fillRect(x * w / 8, 0, w / 8, h * 0.28); }
    });
    const fenceTex = canvasTex(64, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = 'rgba(70,75,80,0.9)'; g.lineWidth = 2;
      for (let x = -w; x < w * 2; x += 16) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke();
        g.beginPath(); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke();
      }
      g.fillStyle = 'rgba(60,64,70,1)'; g.fillRect(0, 0, 4, h);
    });
    const bPos = [], bUv = [], bIdx = [], fPos = [], fUv = [], fIdx = [];
    let bv = 0, fv = 0;
    for (const side of [1, -1]) {
      for (let i = 0; i <= N; i++) {
        const k = i % N;
        const o = (side > 0 ? td.wallL[k] : td.wallR[k]) * side;
        const x = td.px[k] + td.lx[k] * o, z = td.pz[k] + td.lz[k] * o, y = td.py[k];
        bPos.push(x, y - 0.4, z, x, y + 1.05, z);
        bUv.push(i * td.ds / 12, 0, i * td.ds / 12, 1);
        fPos.push(x, y + 1.05, z, x, y + 4.2, z);
        fUv.push(i * td.ds / 4, 0, i * td.ds / 4, 3.15 / 4 * 4);
        if (i < N) {
          const a = bv, b = bv + 2;
          if (side > 0) bIdx.push(a, b, a + 1, a + 1, b, b + 1); else bIdx.push(a, a + 1, b, a + 1, b + 1, b);
          const c = fv, d = fv + 2;
          fIdx.push(c, d, c + 1, c + 1, d, d + 1);
        }
        bv += 2; fv += 2;
      }
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    bg.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
    bg.setIndex(bIdx); bg.computeVertexNormals();
    const bm = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ map: barrierTex, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }));
    bm.receiveShadow = true; bm.castShadow = true;
    scene.add(bm);
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
    fg.setIndex(fIdx);
    fg.computeVertexNormals();
    scene.add(new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: fenceTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.8, metalness: 0.4 })));
  }

  // ---------- terrain
  const sub = [];
  for (let i = 0; i < N; i += 6) sub.push(i);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, td.px[i]); maxX = Math.max(maxX, td.px[i]); minZ = Math.min(minZ, td.pz[i]); maxZ = Math.max(maxZ, td.pz[i]); }
  const M = 900;
  const tx0 = minX - M, tx1 = maxX + M, tz0 = minZ - M, tz1 = maxZ + M;
  const nearest = (x, z) => {
    let bd = Infinity, bi = 0;
    for (const i of sub) { const d = (x - td.px[i]) ** 2 + (z - td.pz[i]) ** 2; if (d < bd) { bd = d; bi = i; } }
    return [Math.sqrt(bd), bi];
  };
  const hillH = (x, z) => fbm(x / 420, z / 420) * 55 - 12;
  const terrainHeight = (x, z) => {
    const [dist, i] = nearest(x, z);
    const wall = Math.max(td.wallL[i], td.wallR[i]);
    const t = THREE.MathUtils.smoothstep(dist, wall + 10, wall + 220);
    return td.py[i] - 0.45 + t * (hillH(x, z) - td.py[i] + 0.45) * 1.0 + t * 8;
  };
  {
    const cell = 9;
    const nx = Math.ceil((tx1 - tx0) / cell), nz = Math.ceil((tz1 - tz0) / cell);
    const geo = new THREE.PlaneGeometry(tx1 - tx0, tz1 - tz0, nx, nz);
    geo.rotateX(-Math.PI / 2);
    geo.translate((tx0 + tx1) / 2, 0, (tz0 + tz1) / 2);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    const c1 = new THREE.Color('#4c7630'), c2 = new THREE.Color('#6b8a3a'), c3 = new THREE.Color('#3b5f2a');
    const tmp = new THREE.Color();
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v), z = p.getZ(v);
      const h = terrainHeight(x, z);
      p.setY(v, h);
      const n = fbm(x / 90 + 7, z / 90);
      tmp.copy(c1).lerp(c2, THREE.MathUtils.clamp(n * 1.6 - 0.4, 0, 1)).lerp(c3, THREE.MathUtils.clamp(fbm(x / 40, z / 40 + 3) - 0.45, 0, 0.6));
      col[v * 3] = tmp.r; col[v * 3 + 1] = tmp.g; col[v * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const gt = groundTex.clone(); gt.repeat.set((tx1 - tx0) / 14, (tz1 - tz0) / 14); gt.needsUpdate = true;
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: gt, roughness: 1 }));
    m.receiveShadow = true;
    scene.add(m);
  }

  // ---------- distant mountains (Jura ridges and Alps far away)
  {
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const seg = 220;
    const geo = new THREE.CylinderGeometry(4200, 4200, 1, seg, 6, true);
    const p = geo.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v), z = p.getZ(v), y = p.getY(v);
      const a = Math.atan2(z, x);
      const hgt = 160 + fbm(Math.cos(a) * 6 + 10, Math.sin(a) * 6) * 520 + Math.max(0, Math.sin(a * 1 + 0.7)) * 380;
      const f = y + 0.5; // 0..1
      const r = 4200 + f * -380;
      p.setXYZ(v, Math.cos(a) * r + cx, f * hgt - 60, Math.sin(a) * r + cz);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#4d6278', roughness: 1, side: THREE.BackSide, fog: true }));
    scene.add(m);
  }

  // ---------- sky dome
  {
    const geo = new THREE.SphereGeometry(9000, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color('#2f6db5') }, mid: { value: new THREE.Color('#8fb8e0') }, bot: { value: new THREE.Color('#c9dbe8') } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h=vP.y; vec3 c = h>0.0 ? mix(mid, top, pow(clamp(h*1.6,0.0,1.0),0.7)) : bot; c = mix(bot, c, smoothstep(-0.02,0.08,h)); gl_FragColor=vec4(c,1.0);} ',
    });
    scene.add(new THREE.Mesh(geo, mat));
    // soft clouds
    const cloudTex = canvasTex(256, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let n = 0; n < 40; n++) {
        const x = w * (0.15 + rnd() * 0.7), y = h * (0.35 + rnd() * 0.35), r = 14 + rnd() * 30;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }, { repeat: false });
    const cm = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false });
    for (let n = 0; n < 26; n++) {
      const a = rnd() * Math.PI * 2, r = 2500 + rnd() * 3500;
      const s = 700 + rnd() * 900;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.45), cm);
      pl.position.set(Math.cos(a) * r + 700, 700 + rnd() * 700, Math.sin(a) * r + 260);
      pl.lookAt(700, 0, 260);
      scene.add(pl);
    }
  }

  // helper: world position at index i, offset o (left +)
  const at = (i, o, up = 0) => new THREE.Vector3(td.px[P(i)] + td.lx[P(i)] * o, td.py[P(i)] + up, td.pz[P(i)] + td.lz[P(i)] * o);
  const yawAt = (i) => td.head[P(i)];

  // ---------- start/finish: chequered line, grid boxes, gantry
  {
    const cheq = canvasTex(16, 2, (g) => {
      for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4'; g.fillRect(x, y, 1, 1); }
    }, { nearest: true, repeat: false });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, 1.0), new THREE.MeshStandardMaterial({ map: cheq, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
    line.rotation.x = -Math.PI / 2;
    const g0 = new THREE.Group(); g0.add(line);
    g0.position.copy(at(0, 0, 0.035)); g0.rotation.y = yawAt(0);
    scene.add(g0);
    // grid slots
    const slotMat = new THREE.MeshStandardMaterial({ color: '#efefea', roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    for (let n = 0; n < 12; n++) {
      const i = -16 - n * 8;
      const o = (n % 2 ? -2.6 : 2.6);
      const g = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.25), slotMat); bar.rotation.x = -Math.PI / 2;
      g.add(bar);
      for (const sx of [-1.1, 1.1]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 1.2), slotMat); s.rotation.x = -Math.PI / 2; s.position.set(sx, 0, -0.5); g.add(s); }
      g.position.copy(at(i, o, 0.03)); g.rotation.y = yawAt(i);
      scene.add(g);
    }
    // gantry over the line
    const steel = new THREE.MeshStandardMaterial({ color: '#2a2e35', metalness: 0.6, roughness: 0.4 });
    const gantry = new THREE.Group();
    const span = td.wallL[0] + td.wallR[0];
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span, 1.3, 1.0), steel);
    beam.position.set((td.wallL[0] - td.wallR[0]) / 2, 7.6, 0);
    gantry.add(beam);
    for (const o of [td.wallL[0], -td.wallR[0]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 8.3, 0.8), steel);
      post.position.set(o, 4.1, 0); gantry.add(post);
    }
    const lightMat = new THREE.MeshStandardMaterial({ color: '#330000', emissive: '#220000', roughness: 0.3 });
    for (let n = 0; n < 5; n++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.3), new THREE.MeshStandardMaterial({ color: '#111' }));
      box.position.set(-2 + n, 6.2, -0.55);
      gantry.add(box);
      for (const yy of [-0.35, 0.35]) {
        const l = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), lightMat);
        l.position.set(-2 + n, 6.2 + yy, -0.71); l.rotation.y = Math.PI; gantry.add(l);
      }
    }
    const banner = canvasTex(1024, 128, (g, w, h) => {
      g.fillStyle = '#0d1b2a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ff5a1f'; g.font = 'italic 900 86px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('JURA RING', w / 2, h / 2 + 4);
    }, { repeat: false });
    for (const zz of [-0.51, 0.51]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.7, span * 0.7 / 8), new THREE.MeshBasicMaterial({ map: banner }));
      b.position.set(beam.position.x, 7.6, zz); if (zz < 0) b.rotation.y = Math.PI;
      gantry.add(b);
    }
    gantry.position.copy(at(0, 0, 0)); gantry.rotation.y = yawAt(0);
    gantry.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(gantry);
  }

  // ---------- pit building (left of the main straight) and grandstands (right)
  {
    const pitTex = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#dfe3e8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1b2430'; g.fillRect(0, h * 0.06, w, h * 0.22);
      for (let n = 0; n < 8; n++) {
        g.fillStyle = ['#2b3442', '#3b4555'][n % 2];
        g.fillRect(n * w / 8 + 8, h * 0.42, w / 8 - 16, h * 0.58);
        g.fillStyle = '#ff5a1f'; g.fillRect(n * w / 8 + 8, h * 0.42, w / 8 - 16, 6);
      }
    });
    pitTex.repeat.set(1, 1);
    const from = -330, to = 260;
    const i0 = from, i1 = to;
    const mid = Math.round((i0 + i1) / 2);
    const len = (i1 - i0) * td.ds;
    const off = td.wallL[P(mid)] + 14;
    const geo = new THREE.BoxGeometry(len, 12, 16);
    const mats = [
      new THREE.MeshStandardMaterial({ color: '#cfd5dc' }), new THREE.MeshStandardMaterial({ color: '#cfd5dc' }),
      new THREE.MeshStandardMaterial({ color: '#9aa3ad' }), new THREE.MeshStandardMaterial({ color: '#9aa3ad' }),
      new THREE.MeshStandardMaterial({ color: '#cfd5dc' }),
      new THREE.MeshStandardMaterial({ map: (() => { const t = pitTex.clone(); t.repeat.set(len / 130, 1); t.needsUpdate = true; return t; })() }),
    ];
    const pit = new THREE.Mesh(geo, mats);
    const c = at(mid, off, 6);
    pit.position.copy(c);
    pit.rotation.y = yawAt(mid) + Math.PI / 2;
    pit.castShadow = true; pit.receiveShadow = true;
    scene.add(pit);
    // pit lane asphalt in front of the garages
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(len, off - td.wallL[P(mid)] - 6), new THREE.MeshStandardMaterial({ color: '#4a4c50', roughness: 0.95 }));
    lane.rotation.x = -Math.PI / 2; lane.rotation.z = yawAt(mid) + Math.PI / 2;
    lane.position.copy(at(mid, (off - 8 + td.wallL[P(mid)]) / 2 + 0.5, -0.3));
    lane.receiveShadow = true;
    scene.add(lane);
  }

  const crowdTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#3a3f48'; g.fillRect(0, 0, w, h);
    const cols = ['#e63946', '#f1faee', '#ffb703', '#219ebc', '#023047', '#fb8500', '#8ecae6', '#2a9d8f', '#f4a261', '#ffffff'];
    for (let r = 0; r < 16; r++) for (let x = 0; x < 64; x++) {
      if (rnd() < 0.85) { g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x * 4 + 1, r * 8 + 2, 3, 4); }
      g.fillStyle = '#e8c4a0'; if (rnd() < 0.8) g.fillRect(x * 4 + 1, r * 8, 3, 2);
    }
  });
  function grandstand(i, side, length, rows = 10) {
    const g = new THREE.Group();
    const depth = rows * 0.9;
    const roofMat = new THREE.MeshStandardMaterial({ color: '#e9edf1', metalness: 0.3, roughness: 0.5 });
    const concrete = new THREE.MeshStandardMaterial({ color: '#9ca3ab', roughness: 0.9 });
    const ct = crowdTex.clone(); ct.repeat.set(length / 30, 1); ct.needsUpdate = true;
    const seats = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.9 });
    // sloped seating as a wedge
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(depth, 0); shape.lineTo(depth, rows * 0.55 + 2); shape.lineTo(0, 2); shape.lineTo(0, 0);
    const wedge = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
    wedge.translate(0, 0, -length / 2);
    const wm = new THREE.Mesh(wedge, [concrete, concrete]);
    g.add(wm);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(length, Math.hypot(depth, rows * 0.55)), seats);
    face.rotation.y = -Math.PI / 2;
    face.rotation.x = 0;
    const ang = Math.atan2(rows * 0.55, depth);
    face.position.set(depth / 2 - 0.05, 2 + rows * 0.275 + 0.05, 0);
    face.rotateOnAxis(new THREE.Vector3(1, 0, 0), 0);
    face.rotation.set(0, -Math.PI / 2, 0); face.rotateX(-ang);
    g.add(face);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(depth + 2, 0.3, length), roofMat);
    roof.position.set(depth / 2, rows * 0.55 + 7, 0);
    g.add(roof);
    for (let z = -length / 2 + 4; z <= length / 2 - 4; z += 16) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, rows * 0.55 + 7, 0.4), concrete);
      col.position.set(depth + 0.5, (rows * 0.55 + 7) / 2, z); g.add(col);
    }
    const o = (side > 0 ? td.wallL[P(i)] + 5 : -(td.wallR[P(i)] + 5));
    g.position.copy(at(i, o, -0.4));
    g.rotation.y = yawAt(i) + (side > 0 ? 0 : Math.PI); // local +x points away from the track
    // keep the whole footprint behind the barriers of every part of the track:
    // a straight stand next to a bending section can otherwise poke onto the road
    const away = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
    const margin = () => {
      let worst = Infinity;
      for (let fx = -1; fx <= depth + 2; fx += 2) for (let fz = -length / 2 - 1; fz <= length / 2 + 1; fz += 4) {
        const x = g.position.x + away.x * fx + fwd.x * fz, z = g.position.z + away.z * fx + fwd.z * fz;
        let bd = Infinity, bi = 0;
        for (let k = 0; k < N; k += 2) { const d = (x - td.px[k]) ** 2 + (z - td.pz[k]) ** 2; if (d < bd) { bd = d; bi = k; } }
        worst = Math.min(worst, Math.sqrt(bd) - (Math.max(td.wallL[bi], td.wallR[bi]) + 3));
      }
      return worst;
    };
    let tries = 0, mg = margin();
    while (mg < 0 && tries++ < 12) { g.position.addScaledVector(away, -mg + 1); mg = margin(); }
    if (mg < 0) return; // no room here: leave this stand out
    g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(g);
  }
  grandstand(-60, -1, 150, 14);
  grandstand(-250, -1, 130, 12);
  grandstand(150, -1, 120, 12);

  // corner grandstands: outside of the tightest corners
  const corners = [];
  for (let i = 0; i < N; i++) {
    if (Math.abs(td.k[i]) > 1 / 45 && (corners.length === 0 || i - corners[corners.length - 1].i > 150)) corners.push({ i, k: td.k[i] });
  }
  for (const c of corners) grandstand(c.i + 10, c.k > 0 ? -1 : 1, 80, 10);

  // ---------- braking boards before big stops
  {
    const boardTex = {};
    for (const n of [150, 100, 50]) {
      boardTex[n] = canvasTex(128, 128, (g, w, h) => {
        g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#c1121f'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
        g.fillStyle = '#111'; g.font = 'bold 64px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(n), w / 2, h / 2 + 2);
      }, { repeat: false });
    }
    const poleMat = new THREE.MeshStandardMaterial({ color: '#555' });
    for (let i = 0; i < N; i++) {
      const sharp = Math.abs(td.k[i]) > 1 / 55;
      if (!sharp) continue;
      // previous 300 m mostly straight?
      let straight = true;
      for (let j = 40; j < 300; j += 5) if (Math.abs(td.k[P(i - j)]) > 1 / 400) { straight = false; break; }
      if (!straight) continue;
      // turn-in point: where curvature first rises
      let ti = i; while (Math.abs(td.k[P(ti - 1)]) > 1 / 300) ti--;
      const side = td.k[i] > 0 ? -1 : 1; // boards on the outside
      for (const n of [150, 100, 50]) {
        const bi = ti - Math.round(n / td.ds);
        const o = side * (ROAD_HALF + 3.2);
        const g = new THREE.Group();
        const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshStandardMaterial({ map: boardTex[n], roughness: 0.6, side: THREE.DoubleSide }));
        b.position.y = 1.3; g.add(b);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8), poleMat); pole.position.y = 0.4; g.add(pole);
        g.position.copy(at(bi, o, 0)); g.rotation.y = yawAt(bi) + Math.PI;
        scene.add(g);
      }
      i += 200;
    }
  }

  // ---------- advertising boards on the barriers (made-up brands)
  {
    const brands = [['NORDWERK', '#0b3d91', '#fff'], ['VOLTA', '#111', '#ffd60a'], ['KAPPA OIL', '#c1121f', '#fff'], ['ALPINO', '#fff', '#1d3557'], ['FERRO TYRES', '#ffb703', '#111'], ['APEX', '#0d1b2a', '#ff5a1f']];
    const texs = brands.map(([t, bg, fg]) => canvasTex(512, 96, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = fg; g.font = 'italic 900 64px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(t, w / 2, h / 2 + 3);
    }, { repeat: false }));
    const mats = texs.map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
    let n = 0;
    for (let i = 40; i < N; i += 90) {
      for (const side of [1, -1]) {
        if (rnd() < 0.35) continue;
        const o = side * ((side > 0 ? td.wallL[i] : td.wallR[i]) - 0.15);
        const b = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.0), mats[n++ % mats.length]);
        b.position.copy(at(i, o, 0.55));
        b.rotation.y = yawAt(i) + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
        scene.add(b);
      }
    }
  }

  // ---------- trees (instanced)
  {
    const count = 2600;
    const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 3, 6); trunkGeo.translate(0, 1.5, 0);
    const crownGeo = new THREE.ConeGeometry(2.6, 9, 8); crownGeo.translate(0, 7, 0);
    const roundGeo = new THREE.IcosahedronGeometry(3.2, 1); roundGeo.translate(0, 5.5, 0);
    const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: '#5a4030' }), count);
    const firs = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: '#2f5426', roughness: 1 }), count);
    const leafy = new THREE.InstancedMesh(roundGeo, new THREE.MeshStandardMaterial({ color: '#4a7a2e', roughness: 1, flatShading: true }), count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3();
    let nf = 0, nl = 0, nt = 0, tries = 0;
    while (nt < count && tries < count * 8) {
      tries++;
      const x = tx0 + rnd() * (tx1 - tx0), z = tz0 + rnd() * (tz1 - tz0);
      const [dist, i] = nearest(x, z);
      const wall = Math.max(td.wallL[i], td.wallR[i]);
      if (dist < wall + 14) continue;
      // keep the grandstand / pit areas clear-ish
      if (fbm(x / 160, z / 160) < 0.42 && dist > wall + 40) continue;
      const h = terrainHeight(x, z);
      const sc = 0.7 + rnd() * 0.7;
      pv.set(x, h - 0.2, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28); s.set(sc, sc * (0.85 + rnd() * 0.4), sc);
      m.compose(pv, q, s);
      trunks.setMatrixAt(nt++, m);
      if (rnd() < 0.55) firs.setMatrixAt(nf++, m); else leafy.setMatrixAt(nl++, m);
    }
    trunks.count = nt; firs.count = nf; leafy.count = nl;
    for (const im of [trunks, firs, leafy]) { im.castShadow = true; im.receiveShadow = true; scene.add(im); }
  }

  return { terrainHeight };
}
