// Builds the museum from level.js: floors, walls, props. Also collision, line of sight and pathfinding.
import * as THREE from 'three';
import { T, WALL_H, MAP, ROOMS, CORRIDOR, PROPS, LOOT, ROPE_AREA, CRATES, VAN } from './level.js';
import { part, toonMat, wholeModel } from './assets.js';

export const W = MAP[0].length, H = MAP.length;
export const colliders = []; // props: {minX, maxX, minZ, maxZ, see: true if it does not block sight}
const sightOnly = []; // boxes that block sight but not walking

export function isWallTile(tx, tz) {
  if (tx < 0 || tz < 0 || tx >= W || tz >= H) return true;
  const c = MAP[tz][tx];
  return c === '#' || c === 'E' || c === 'G';
}
export const isWallAt = (x, z) => isWallTile(Math.floor(x / T), Math.floor(z / T));

export function roomAt(x, z) {
  const tx = Math.floor(x / T), tz = Math.floor(z / T);
  return ROOMS.find((r) => tx >= r.x0 && tx <= r.x1 && tz >= r.y0 && tz <= r.y1) || null;
}

function pushOut(p, r, minX, maxX, minZ, maxZ) {
  const cx = Math.max(minX, Math.min(p.x, maxX)), cz = Math.max(minZ, Math.min(p.z, maxZ));
  const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return false;
  if (d2 > 1e-9) {
    const d = Math.sqrt(d2);
    p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r;
  } else {
    const l = p.x - minX, rr = maxX - p.x, t = p.z - minZ, b = maxZ - p.z, m = Math.min(l, rr, t, b);
    if (m === l) p.x = minX - r; else if (m === rr) p.x = maxX + r; else if (m === t) p.z = minZ - r; else p.z = maxZ + r;
  }
  return true;
}

// Push a circle (p.x, p.z, radius r) out of walls and props. Returns true if it hit something.
export function collide(p, r, extra = null) {
  let hit = false;
  for (let k = 0; k < 2; k++) {
    const tx0 = Math.floor((p.x - r) / T), tx1 = Math.floor((p.x + r) / T);
    const tz0 = Math.floor((p.z - r) / T), tz1 = Math.floor((p.z + r) / T);
    for (let tz = tz0; tz <= tz1; tz++) for (let tx = tx0; tx <= tx1; tx++) {
      if (isWallTile(tx, tz)) hit = pushOut(p, r, tx * T, tx * T + T, tz * T, tz * T + T) || hit;
    }
    for (const c of colliders) {
      if (p.x + r < c.minX || p.x - r > c.maxX || p.z + r < c.minZ || p.z - r > c.maxZ) continue;
      hit = pushOut(p, r, c.minX, c.maxX, c.minZ, c.maxZ) || hit;
    }
    if (extra) for (const c of extra) hit = pushOut(p, r, c.minX, c.maxX, c.minZ, c.maxZ) || hit;
  }
  return hit;
}

// Where a ray (x,z)+(dx,dz)*t enters box c, or Infinity. Starting inside a box does not count.
function rayBox(x, z, dx, dz, c) {
  if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) return Infinity;
  let t0 = 0, t1 = Infinity;
  if (Math.abs(dx) < 1e-9) { if (x < c.minX || x > c.maxX) return Infinity; }
  else {
    let a = (c.minX - x) / dx, b = (c.maxX - x) / dx;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
  }
  if (Math.abs(dz) < 1e-9) { if (z < c.minZ || z > c.maxZ) return Infinity; }
  else {
    let a = (c.minZ - z) / dz, b = (c.maxZ - z) / dz;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
  }
  return t0 <= t1 ? t0 : Infinity;
}

// Distance along a ray until something blocks sight: walls, and every solid object
// (columns, cases, crates, plants, benches, the van...).
export function rayDist(x, z, dx, dz, max) {
  for (const list of [colliders, sightOnly]) for (const c of list) {
    if (c.see) continue;
    const t = rayBox(x, z, dx, dz, c);
    if (t < max) max = t;
  }
  for (let d = 0.15; d < max; d += 0.15) if (isWallAt(x + dx * d, z + dz * d)) return d;
  return max;
}
export function los(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  if (L < 0.01) return true;
  return rayDist(ax, az, dx / L, dz / L, L) >= L;
}

// ---------- navigation grid (1 m cells) ----------
const NC = 1, NW = W * T, NH = H * T;
let blocked = null;
const GUARD_R = 0.38;

function buildNav() {
  blocked = new Uint8Array(NW * NH);
  for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) {
    const p = { x: i + 0.5, z: j + 0.5 };
    let b = false;
    for (let a = 0; a < 8 && !b; a++) {
      const ang = (a / 8) * Math.PI * 2;
      if (isWallAt(p.x + Math.cos(ang) * GUARD_R, p.z + Math.sin(ang) * GUARD_R)) b = true;
    }
    if (isWallAt(p.x, p.z)) b = true;
    for (const c of colliders) {
      if (p.x > c.minX - GUARD_R && p.x < c.maxX + GUARD_R && p.z > c.minZ - GUARD_R && p.z < c.maxZ + GUARD_R) { b = true; break; }
    }
    blocked[j * NW + i] = b ? 1 : 0;
  }
}
const cellFree = (i, j) => i >= 0 && j >= 0 && i < NW && j < NH && !blocked[j * NW + i];

function nearestFree(i, j) {
  if (cellFree(i, j)) return [i, j];
  for (let r = 1; r < 6; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) === r && cellFree(i + di, j + dj)) return [i + di, j + dj];
  }
  return [i, j];
}

// Can a guard walk straight from a to b?
export function walkable(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), n = Math.ceil(L / 0.25);
  for (let k = 0; k <= n; k++) {
    const t = n ? k / n : 0;
    if (!cellFree(Math.floor(ax + dx * t), Math.floor(az + dz * t))) return false;
  }
  return true;
}

// A* on the grid, then string-pulled. Returns [[x,z],...] ending at the goal.
export function findPath(ax, az, bx, bz) {
  const [si, sj] = nearestFree(Math.floor(ax), Math.floor(az));
  const [gi, gj] = nearestFree(Math.floor(bx), Math.floor(bz));
  const start = sj * NW + si, goal = gj * NW + gi;
  const g = new Float32Array(NW * NH).fill(Infinity);
  const came = new Int32Array(NW * NH).fill(-1);
  const closed = new Uint8Array(NW * NH);
  const heap = [];
  const h = (i, j) => { const dx = Math.abs(i - gi), dz = Math.abs(j - gj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  const push = (n, f) => {
    heap.push([f, n]);
    let k = heap.length - 1;
    while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
      }
    }
    return top[1];
  };
  g[start] = 0;
  push(start, h(si, sj));
  let found = false;
  while (heap.length) {
    const n = pop();
    if (closed[n]) continue;
    closed[n] = 1;
    if (n === goal) { found = true; break; }
    const i = n % NW, j = (n / NW) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj;
      if (!cellFree(ni, nj)) continue;
      if (di && dj && (!cellFree(i + di, j) || !cellFree(i, j + dj))) continue;
      const m = nj * NW + ni;
      const cost = g[n] + (di && dj ? 1.414 : 1);
      if (cost < g[m]) { g[m] = cost; came[m] = n; push(m, cost + h(ni, nj)); }
    }
  }
  if (!found) return [[bx, bz]];
  const cells = [];
  for (let n = goal; n !== -1; n = came[n]) cells.push([(n % NW) + 0.5, ((n / NW) | 0) + 0.5]);
  cells.reverse();
  cells[cells.length - 1] = cellFree(Math.floor(bx), Math.floor(bz)) ? [bx, bz] : cells[cells.length - 1];
  // string pulling
  const out = [];
  let cur = [ax, az], k = 0;
  while (k < cells.length - 1) {
    let far = k + 1;
    for (let m = cells.length - 1; m > k + 1; m--) if (walkable(cur[0], cur[1], cells[m][0], cells[m][1])) { far = m; break; }
    out.push(cells[far]);
    cur = cells[far];
    k = far;
  }
  if (!out.length) out.push(cells[cells.length - 1]);
  return out;
}

// ---------- building the scene ----------
function addColliderFromObject(obj, shrink = 0.04) {
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3();
  obj.traverse((o) => { if (o.isMesh && !o.userData.outline) b.expandByObject(o); });
  colliders.push({ minX: b.min.x + shrink, maxX: b.max.x - shrink, minZ: b.min.z + shrink, maxZ: b.max.z - shrink });
}

export function place(scene, model, name, x, z, { r = 0, s = 1, y = 0, col = false, cut = true } = {}) {
  const o = part(model, name, cut);
  o.position.set(x, y, z);
  o.rotation.y = r;
  o.scale.setScalar(s);
  scene.add(o);
  if (col) addColliderFromObject(o);
  return o;
}

export function buildWorld(scene) {
  colliders.length = 0;
  sightOnly.length = 0;
  // floor tiles
  const floorGeo = new THREE.BoxGeometry(T, 0.2, T);
  const floor = new THREE.InstancedMesh(floorGeo, toonMat(0xffffff, { roughness: 0.35 }), W * H);
  const wallGeo = new THREE.BoxGeometry(T, WALL_H, T);
  const walls = new THREE.InstancedMesh(wallGeo, toonMat(0xe8e0d0, { roughness: 0.85, cut: true }), W * H);
  const capGeo = new THREE.BoxGeometry(T + 0.04, 0.1, T + 0.04);
  const caps = new THREE.InstancedMesh(capGeo, toonMat(0x6b5a4a, { roughness: 0.5, cut: true }), W * H);
  // dark skirting board along the bottom of every wall
  const skirtGeo = new THREE.BoxGeometry(T + 0.06, 0.22, T + 0.06);
  const skirts = new THREE.InstancedMesh(skirtGeo, toonMat(0x3b302a, { roughness: 0.5, cut: true }), W * H);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  let nf = 0, nw = 0;
  for (let tz = 0; tz < H; tz++) for (let tx = 0; tx < W; tx++) {
    const ch = MAP[tz][tx];
    if (ch === '#') {
      // skip walls that are completely surrounded (saves draw work, looks the same from above)
      m.makeTranslation(tx * T + 1, WALL_H / 2, tz * T + 1);
      walls.setMatrixAt(nw, m);
      m.makeTranslation(tx * T + 1, WALL_H + 0.05, tz * T + 1);
      caps.setMatrixAt(nw, m);
      m.makeTranslation(tx * T + 1, 0.11, tz * T + 1);
      skirts.setMatrixAt(nw, m);
      nw++;
      continue;
    }
    const room = roomAt(tx * T + 1, tz * T + 1);
    const checker = (tx + tz) % 2 === 0;
    c.set(room ? (checker ? room.color : room.alt) : CORRIDOR);
    if (ch === 'E' || ch === 'G') c.set('#3a3a40');
    m.makeTranslation(tx * T + 1, -0.1, tz * T + 1);
    floor.setMatrixAt(nf, m);
    floor.setColorAt(nf, c);
    nf++;
  }
  floor.count = nf; walls.count = nw; caps.count = nw; skirts.count = nw;
  floor.receiveShadow = true;
  walls.castShadow = true; walls.receiveShadow = true;
  scene.add(floor, walls, caps, skirts);

  // outside ground so the edges are not empty
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toonMat(0x1d2a22));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(W, -0.25, H);
  scene.add(ground);

  // front door: two closed doors in the 'E' tile
  for (let tz = 0; tz < H; tz++) for (let tx = 0; tx < W; tx++) if (MAP[tz][tx] === 'E') {
    const d1 = place(scene, 'props', 'door', tx * T + 0.02, tz * T + 0.3, { s: 0.82 });
    const d2 = place(scene, 'props', 'door', tx * T + T - 0.02, tz * T + 0.3, { s: 0.82, r: Math.PI });
    d1.children[0].position.x = 0; d2.children[0].position.x = 0;
  }
  // garage door
  const gx = [];
  for (let tx = 0; tx < W; tx++) if (MAP[H - 1][tx] === 'G') gx.push(tx);
  const garage = new THREE.Group();
  const gw = gx.length * T;
  for (let k = 0; k < 6; k++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.3, 0.12), toonMat(k % 2 ? 0xb8bcc4 : 0xa4a9b2));
    slat.position.set(0, 0.15 + k * 0.3, 0);
    slat.castShadow = true;
    garage.add(slat);
  }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.12, 0.14), toonMat(0xf2c230));
  stripe.position.y = 0.06;
  garage.add(stripe);
  garage.position.set(gx[0] * T + gw / 2, 0, (H - 1) * T + 0.3);
  scene.add(garage);

  // props
  for (const p of PROPS) place(scene, p.m || 'props', p.n, p.x, p.z, { r: p.r || 0, s: p.s || 1, y: p.y || 0, col: p.col });
  // dino barrier
  const ra = ROPE_AREA;
  const posts = [[ra.x0, ra.z0], [ra.x1, ra.z0], [ra.x0, ra.z1], [ra.x1, ra.z1], [(ra.x0 + ra.x1) / 2, ra.z0], [(ra.x0 + ra.x1) / 2, ra.z1]];
  posts.forEach(([x, z]) => place(scene, 'props', 'rope_post', x, z));
  const half = (ra.x1 - ra.x0) / 2;
  for (const z of [ra.z0, ra.z1]) for (const x0 of [ra.x0, ra.x0 + half]) {
    const r = place(scene, 'props', 'rope', x0, z);
    r.scale.x = half;
  }
  for (const x of [ra.x0, ra.x1]) {
    const r = place(scene, 'props', 'rope', x, ra.z0, { r: -Math.PI / 2 });
    r.scale.x = ra.z1 - ra.z0;
  }
  // you can see across the rope barrier, but the dinosaur's body blocks sight
  colliders.push({ minX: ra.x0 - 0.15, maxX: ra.x1 + 0.15, minZ: ra.z0 - 0.15, maxZ: ra.z1 + 0.15, see: true });
  sightOnly.push({ minX: 27.4, maxX: 30.6, minZ: 5.6, maxZ: 8.4 });

  // crates in the dock
  const crateMat = toonMat(0xa0703c, { roughness: 0.9, cut: true }), crateEdge = toonMat(0x6e4823, { roughness: 0.8, cut: true });
  for (const [x, z] of CRATES) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), crateMat);
    b.position.y = 0.6; b.castShadow = true; b.receiveShadow = true;
    g.add(b);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 1.44), crateEdge);
      e.position.y = 0.6 + s * 0.48;
      g.add(e);
    }
    g.position.set(x, 0, z);
    g.rotation.y = (x * 7 + z) % 0.4 - 0.2;
    scene.add(g);
    colliders.push({ minX: x - 0.75, maxX: x + 0.75, minZ: z - 0.75, maxZ: z + 0.75 });
  }
  // hazard stripes where the van waits
  const hz = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.2), new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: 0.25 }));
  hz.rotation.x = -Math.PI / 2;
  hz.position.set(VAN.x, 0.01, VAN.z);
  scene.add(hz);

  // cases and plinths under the loot
  const extras = {};
  for (const l of LOOT) {
    if (l.case || l.plinth) {
      place(scene, 'props', 'case_base', l.x, l.z, { col: true });
      if (l.case) extras[l.id] = place(scene, 'props', 'case_glass', l.x, l.z);
    }
  }

  // the van
  const van = wholeModel('van', true);
  van.position.set(VAN.x, 0, VAN.z);
  scene.add(van);
  colliders.push({ minX: VAN.x - 1.0, maxX: VAN.x + 1.0, minZ: VAN.z - 2.3, maxZ: VAN.z + 2.3 });

  buildNav();
  return { glass: extras, van, garage };
}

// Tile map drawn once for the minimap.
export function drawMinimap(canvas) {
  const g = canvas.getContext('2d');
  const s = canvas.width / (W * T);
  g.fillStyle = '#120f18';
  g.fillRect(0, 0, canvas.width, canvas.height);
  for (let tz = 0; tz < H; tz++) for (let tx = 0; tx < W; tx++) {
    if (isWallTile(tx, tz)) continue;
    const room = roomAt(tx * T + 1, tz * T + 1);
    g.fillStyle = room ? room.color : CORRIDOR;
    g.fillRect(tx * T * s, tz * T * s, T * s + 0.5, T * s + 0.5);
  }
  return s;
}
