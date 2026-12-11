// Turns a track definition (a list of straights and arcs, like a turtle drawing)
// into a dense closed centreline, and answers "where am I on the track?".
// Pure JS (no Three.js) so the physics and AI can be tested in Node.

const TAU = Math.PI * 2;
const STEP = 2; // metres between centreline samples

const smooth01 = (t) => t * t * (3 - 2 * t);
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Walk the segments without sampling: end point, end heading and the
// direction of every straight.
function trace(segs, th0) {
  let x = 0, z = 0, th = th0;
  const dirs = [];
  for (const [type, a, b] of segs) {
    if (type === 'S') { dirs.push([Math.sin(th), Math.cos(th)]); x += Math.sin(th) * a; z += Math.cos(th) * a; }
    else {
      const rad = b, dth = (type === 'R' ? -1 : 1) * a * Math.PI / 180;
      // Exact arc chord.
      const chord = 2 * rad * Math.sin(Math.abs(dth) / 2), mid = th + dth / 2;
      x += Math.sin(mid) * chord; z += Math.cos(mid) * chord;
      th += dth; dirs.push(null);
    }
  }
  return { x, z, th, dirs };
}

// def.close = [i, j]: lengthen/shorten those two straights so the loop
// ends exactly where it started.
function closeLoop(def) {
  const segs = def.segs.map((s) => s.slice());
  if (!def.close) return segs;
  const [a, b] = def.close;
  const t = trace(segs, def.startHeading || 0);
  const [ax, az] = t.dirs[a], [bx, bz] = t.dirs[b];
  const det = ax * bz - bx * az;
  const da = (-t.x * bz + bx * t.z) / det;
  const db = (-ax * t.z + t.x * az) / det;
  segs[a][1] += da; segs[b][1] += db;
  if (segs[a][1] < 20 || segs[b][1] < 20) console.warn(`${def.id}: closing straights too short`, segs[a][1], segs[b][1]);
  return segs;
}

export function generateTrack(def) {
  let x = 0, z = 0, y = 0, th = def.startHeading || 0; // heading: direction (sin th, cos th)
  const px = [0], pz = [0], py = [0], flag = [0];

  for (const seg of closeLoop(def)) {
    const [type, a, b, c, f] = seg;
    let len, rad = 0, dir = 0, dy, fl;
    if (type === 'S') { len = a; dy = b || 0; fl = c || 0; }
    else { rad = b; len = (a * Math.PI / 180) * rad; dir = type === 'R' ? -1 : 1; dy = c || 0; fl = f || 0; }
    const n = Math.max(1, Math.round(len / STEP));
    const ds = len / n, y0 = y;
    for (let i = 1; i <= n; i++) {
      const dth = rad ? dir * ds / rad : 0;
      const mid = th + dth / 2;
      x += Math.sin(mid) * ds; z += Math.cos(mid) * ds;
      th += dth;
      y = y0 + dy * smooth01(i / n);
      px.push(x); pz.push(z); py.push(y); flag.push(fl);
    }
  }

  // Close the loop: spread the leftover gap over the whole lap.
  const N = px.length - 1;
  const ex = px[N] - px[0], ez = pz[N] - pz[0], ey = py[N] - py[0];
  const turn = (th - (def.startHeading || 0)) / TAU;
  if (Math.abs(Math.abs(turn) - 1) > 0.01 && Math.abs(turn) > 0.01) console.warn(`${def.id}: total turn ${(turn * 360).toFixed(1)}°`);
  const gap = Math.hypot(ex, ez);
  for (let i = 0; i <= N; i++) { px[i] -= ex * i / N; pz[i] -= ez * i / N; py[i] -= ey * i / N; }
  px.pop(); pz.pop(); py.pop(); flag.pop();

  // Light smoothing of the plan, heavier smoothing of the height.
  smoothClosed(px, 2); smoothClosed(pz, 2); smoothClosed(py, 12);
  const tr = new Track(def, px, pz, py, flag, gap);
  tr.closeErr = { ex, ez, ey, turnDeg: turn * 360 };
  return tr;
}

function smoothClosed(arr, passes) {
  const n = arr.length, tmp = new Float64Array(n);
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < n; i++) tmp[i] = (arr[(i - 1 + n) % n] + 2 * arr[i] + arr[(i + 1) % n]) / 4;
    for (let i = 0; i < n; i++) arr[i] = tmp[i];
  }
}

export class Track {
  constructor(def, px, pz, py, flag, gap) {
    const n = px.length;
    this.def = def; this.n = n; this.closeGap = gap;
    this.x = Float64Array.from(px); this.z = Float64Array.from(pz); this.y = Float64Array.from(py);
    this.flag = Uint8Array.from(flag);
    this.halfWidth = def.width / 2;
    this.wall = def.width / 2 + def.runoff; // lateral distance of the barriers
    this.s = new Float64Array(n);       // distance along the lap at each sample
    this.tx = new Float64Array(n); this.tz = new Float64Array(n); // unit tangent
    this.curv = new Float64Array(n);    // signed curvature, + = right-hand bend
    this.grade = new Float64Array(n);   // rise per metre

    let s = 0;
    for (let i = 0; i < n; i++) {
      this.s[i] = s;
      const j = (i + 1) % n;
      s += Math.hypot(this.x[j] - this.x[i], this.z[j] - this.z[i]);
    }
    this.length = s;
    const head = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = (i - 1 + n) % n, b = (i + 1) % n;
      const dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], d = Math.hypot(dx, dz);
      this.tx[i] = dx / d; this.tz[i] = dz / d;
      head[i] = Math.atan2(dx, dz);
      this.grade[i] = (this.y[b] - this.y[a]) / d;
    }
    for (let i = 0; i < n; i++) {
      const a = (i - 2 + n) % n, b = (i + 2) % n;
      this.curv[i] = -wrapAngle(head[b] - head[a]) / (4 * STEP);
    }
    // Smooth curvature a little (it is the basis for kerbs, AI line and speeds).
    const c = Array.from(this.curv); smoothClosed(c, 4); this.curv = Float64Array.from(c);

    // Banking (ovals): the outside of every bend is raised. bank[i] = rise per metre to the
    // right; def.bank is the angle (degrees) in bends of radius def.bankR or tighter.
    this.bank = new Float64Array(n);
    if (def.bank) {
      const full = Math.tan(def.bank * Math.PI / 180), R0 = def.bankR || 250;
      const bk = Array.from(this.curv, (k) => -Math.sign(k) * full * Math.min(1, Math.abs(k) * R0));
      smoothClosed(bk, 500); // long, smooth transitions in and out of the banking
      this.bank = Float64Array.from(bk);
      // Lift the centreline so the low (inside) barrier stays at the original height.
      for (let i = 0; i < n; i++) this.y[i] += Math.abs(this.bank[i]) * this.wall;
      for (let i = 0; i < n; i++) {
        const a = (i - 1 + n) % n, b = (i + 1) % n;
        this.grade[i] = (this.y[b] - this.y[a]) / Math.hypot(this.x[b] - this.x[a], this.z[b] - this.z[a]);
      }
    }

    // Spatial hash for full searches.
    this.cell = 25;
    this.grid = new Map();
    for (let i = 0; i < n; i++) {
      const k = this.key(Math.floor(this.x[i] / this.cell), Math.floor(this.z[i] / this.cell));
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(i);
    }
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < n; i++) {
      minX = Math.min(minX, this.x[i]); maxX = Math.max(maxX, this.x[i]);
      minZ = Math.min(minZ, this.z[i]); maxZ = Math.max(maxZ, this.z[i]);
    }
    this.bounds = { minX, maxX, minZ, maxZ };
  }

  key(cx, cz) { return cx * 100003 + cz; }

  // Nearest sample index to (x, z), searched over the whole track.
  // `accept(k)` can rule samples out (e.g. ignore bridge decks).
  nearestIndex(x, z, maxCells = 3, accept = null) {
    const cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
    let best = -1, bd = Infinity;
    for (let r = 0; r <= maxCells; r++) {
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const list = this.grid.get(this.key(cx + i, cz + j));
        if (!list) continue;
        for (const k of list) {
          if (accept && !accept(k)) continue;
          const d = (this.x[k] - x) ** 2 + (this.z[k] - z) ** 2;
          if (d < bd) { bd = d; best = k; }
        }
      }
      if (best >= 0 && r >= 1) break;
    }
    if (best < 0) { // far away: brute force
      for (let k = 0; k < this.n; k += 1) {
        if (accept && !accept(k)) continue;
        const d = (this.x[k] - x) ** 2 + (this.z[k] - z) ** 2;
        if (d < bd) { bd = d; best = k; }
      }
    }
    return best;
  }

  distanceTo(x, z, accept = null) {
    const i = this.nearestIndex(x, z, 6, accept);
    return i < 0 ? Infinity : Math.hypot(this.x[i] - x, this.z[i] - z);
  }

  // Where is (x, z) relative to the centreline? `hint` keeps the search local
  // so a car never jumps to a different part of the track.
  query(x, z, hint = -1, out = {}) {
    const n = this.n;
    let bi;
    if (hint < 0) bi = this.nearestIndex(x, z);
    else {
      bi = hint; let bd = Infinity;
      for (let o = -30; o <= 30; o++) {
        const k = (hint + o + n) % n;
        const d = (this.x[k] - x) ** 2 + (this.z[k] - z) ** 2;
        if (d < bd) { bd = d; bi = k; }
      }
    }
    // Project onto the segment before or after the nearest sample.
    let i = bi, j = (bi + 1) % n;
    let t = this.proj(x, z, i, j);
    if (t < 0) { j = i; i = (bi - 1 + n) % n; t = this.proj(x, z, i, j); }
    t = Math.min(1, Math.max(0, t));
    const sx = this.x[i] + (this.x[j] - this.x[i]) * t, sz = this.z[i] + (this.z[j] - this.z[i]) * t;
    const tx = this.tx[i] + (this.tx[j] - this.tx[i]) * t, tz = this.tz[i] + (this.tz[j] - this.tz[i]) * t;
    const tl = Math.hypot(tx, tz);
    out.index = bi; out.i = i; out.t = t;
    out.tx = tx / tl; out.tz = tz / tl;
    // Right-hand normal of direction (tx, tz) is (-tz, tx).
    out.lat = (x - sx) * (-out.tz) + (z - sz) * out.tx;
    let s = this.s[i] + t * (j === 0 ? this.length - this.s[i] : this.s[j] - this.s[i]);
    out.s = s % this.length;
    out.bank = this.bank[i] + (this.bank[j] - this.bank[i]) * t;
    out.y = this.y[i] + (this.y[j] - this.y[i]) * t + out.bank * out.lat;
    out.grade = this.grade[i] + (this.grade[j] - this.grade[i]) * t;
    out.curv = this.curv[i];
    out.flag = this.flag[i];
    return out;
  }

  proj(x, z, i, j) {
    const dx = this.x[j] - this.x[i], dz = this.z[j] - this.z[i];
    return ((x - this.x[i]) * dx + (z - this.z[i]) * dz) / (dx * dx + dz * dz);
  }

  // Road height at sample i, `lat` metres right of the centreline (banking included).
  yAt(i, lat) { return this.y[i] + this.bank[i] * lat; }

  // Sample index for a distance along the lap.
  indexAt(s) {
    s = ((s % this.length) + this.length) % this.length;
    let lo = 0, hi = this.n - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.s[m] <= s) lo = m; else hi = m - 1; }
    return lo;
  }

  // World point at distance s along the lap, shifted `lat` metres to the right.
  pointAt(s, lat = 0, out = {}) {
    s = ((s % this.length) + this.length) % this.length;
    const i = this.indexAt(s), j = (i + 1) % this.n;
    const segLen = (j === 0 ? this.length : this.s[j]) - this.s[i];
    const t = segLen > 0 ? (s - this.s[i]) / segLen : 0;
    const tx = this.tx[i] + (this.tx[j] - this.tx[i]) * t, tz = this.tz[i] + (this.tz[j] - this.tz[i]) * t;
    const tl = Math.hypot(tx, tz);
    out.tx = tx / tl; out.tz = tz / tl;
    out.x = this.x[i] + (this.x[j] - this.x[i]) * t - out.tz * lat;
    out.z = this.z[i] + (this.z[j] - this.z[i]) * t + out.tx * lat;
    out.bank = this.bank[i] + (this.bank[j] - this.bank[i]) * t;
    out.y = this.y[i] + (this.y[j] - this.y[i]) * t + out.bank * lat;
    out.heading = Math.atan2(out.tx, out.tz);
    out.index = i;
    return out;
  }
}
