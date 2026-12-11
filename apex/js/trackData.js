// Jura Ring: an original Grand Prix circuit. Pure data + geometry helpers
// (no rendering), so physics and timing can use it on their own.
import * as THREE from '../vendor/three.module.min.js';

export const ROAD_HALF = 6.5;   // half the asphalt width (m)
export const KERB_W = 1.3;      // kerb width outside the white line (m)
export const GRASS_GAP = 2.2;   // grass strip between kerb and gravel (m)

// Control points on a map: [east (m), north (m), elevation (m)].
// Clockwise lap: main straight east, T1 right, downhill sweeper, uphill hairpin,
// long back straight west, chicane, climbing esses, final corner.
const RAW = [
  [0, 0, 0], [300, 0, 0], [650, 0, 0], [925, 0, 0],
  [958, -4, 0], [981, -15, -0.2], [993, -36, -0.6], [997, -62, -1],
  [996, -200, -3],
  [1012, -258, -4.2], [1060, -300, -5],
  [1300, -387, 0], [1395, -428, 3.5], [1438, -440, 6],
  [1462, -442, 7], [1487, -453, 8], [1499, -480, 8.8], [1487, -507, 9], [1460, -520, 9],
  [1100, -525, 6.5], [700, -530, 3.5], [485, -530, 2.2],
  [450, -529, 2], [432, -523, 2], [418, -513, 2], [400, -510, 2], [384, -517, 2], [368, -528, 2], [335, -534, 2],
  [250, -532, 2.5], [162, -518, 3.5], [98, -486, 4.5], [46, -432, 5.5], [-12, -376, 6],
  [-72, -332, 6], [-130, -268, 5], [-160, -185, 4],
  [-158, -100, 2.5], [-128, -38, 1], [-68, -6, 0.2],
];

const FINISH_X = 560; // start/finish line on the main straight

function boxSmooth(arr, r, n) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = -r; k <= r; k++) s += arr[(i + k + n) % n];
    out[i] = s / (2 * r + 1);
  }
  return out;
}

export function buildTrackData() {
  const pts = RAW.map(([e, nn, h]) => new THREE.Vector3(e, h, -nn));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const totalLen = curve.getLength();
  const N = Math.round(totalLen);
  const sp = curve.getSpacedPoints(N);
  sp.pop();

  // rotate so sample 0 sits on the finish line (main straight, x = FINISH_X)
  let i0 = 0, best = Infinity;
  for (let i = 0; i < N; i++) {
    const p = sp[i];
    const dd = Math.abs(p.x - FINISH_X) + Math.abs(p.z) * 4;
    if (dd < best) { best = dd; i0 = i; }
  }
  const P = [];
  for (let i = 0; i < N; i++) P.push(sp[(i + i0) % N]);

  const ds = totalLen / N;
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
  for (let i = 0; i < N; i++) { px[i] = P[i].x; py[i] = P[i].y; pz[i] = P[i].z; }
  const pyS = boxSmooth(py, 25, N);
  py.set(pyS);

  const tx = new Float32Array(N), tz = new Float32Array(N);
  const lx = new Float32Array(N), lz = new Float32Array(N);
  const head = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    let dx = px[b] - px[a], dz = pz[b] - pz[a];
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    tx[i] = dx; tz[i] = dz;
    lx[i] = dz; lz[i] = -dx;            // left of travel direction (y up)
    head[i] = Math.atan2(dx, dz);        // yaw: forward = (sin, cos)
  }
  const kRaw = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let dh = head[(i + 2) % N] - head[(i - 2 + N) % N];
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    kRaw[i] = dh / (4 * ds);              // + = turning left
  }
  const k = boxSmooth(kRaw, 4, N);
  const slope = new Float32Array(N);
  for (let i = 0; i < N; i++) slope[i] = (py[(i + 3) % N] - py[(i - 3 + N) % N]) / (6 * ds);

  // kerbs where the road bends, both sides
  const kerb = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (Math.abs(k[i]) > 1 / 330) {
    for (let j = -14; j <= 14; j++) kerb[(i + j + N) % N] = 1;
  }
  // gravel on the outside of slower corners, running on past the exit
  const gravL = new Uint8Array(N), gravR = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (Math.abs(k[i]) > 1 / 170) {
    const g = k[i] > 0 ? gravR : gravL;
    for (let j = -20; j <= 75; j++) g[(i + j + N) % N] = 1;
  }

  // run-off widths (road edge -> barrier), limited by tight insides and nearby track
  const wL = new Float32Array(N), wR = new Float32Array(N);
  const step = 3;
  for (let i = 0; i < N; i++) {
    let near = Infinity;
    for (let j = 0; j < N; j += step) {
      let di = Math.abs(i - j); di = Math.min(di, N - di);
      if (di < 160) continue;
      const d = (px[i] - px[j]) ** 2 + (pz[i] - pz[j]) ** 2;
      if (d < near) near = d;
    }
    near = Math.sqrt(near);
    const cap = Math.max(4, near / 2 - ROAD_HALF - 1.5);
    let baseL = gravL[i] ? 30 : 15, baseR = gravR[i] ? 30 : 15;
    const R = 1 / Math.max(Math.abs(k[i]), 1e-5);
    const inside = Math.max(4, 0.65 * (R - ROAD_HALF));
    if (k[i] > 0) baseL = Math.min(baseL, inside); else baseR = Math.min(baseR, inside);
    wL[i] = Math.min(baseL, cap); wR[i] = Math.min(baseR, cap);
  }
  // smooth: min-filter then average, so barriers flow without steps
  const minF = (w) => {
    const o = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      let m = Infinity;
      for (let j = -25; j <= 25; j++) m = Math.min(m, w[(i + j + N) % N]);
      o[i] = m;
    }
    return o;
  };
  const wallL = boxSmooth(minF(wL), 25, N), wallR = boxSmooth(minF(wR), 25, N);
  for (let i = 0; i < N; i++) { wallL[i] += ROAD_HALF; wallR[i] += ROAD_HALF; }

  return {
    N, ds, length: totalLen, px, py, pz, tx, tz, lx, lz, head, k, slope,
    kerb, gravL, gravR, wallL, wallR,
    sectors: [0, Math.round(N * 0.36), Math.round(N * 0.68)],
    startIndex: (N - 520) % N,   // standing start ~520 m before the line (flying lap)
  };
}

// Find the nearest point on the centreline. hint = last index (or -1 for a full search).
export function locate(td, x, z, hint = -1) {
  const { N, px, pz } = td;
  let bi = 0, bd = Infinity;
  if (hint < 0) {
    for (let i = 0; i < N; i++) {
      const d = (x - px[i]) ** 2 + (z - pz[i]) ** 2;
      if (d < bd) { bd = d; bi = i; }
    }
  } else {
    for (let j = -30; j <= 30; j++) {
      const i = (hint + j + N) % N;
      const d = (x - px[i]) ** 2 + (z - pz[i]) ** 2;
      if (d < bd) { bd = d; bi = i; }
    }
  }
  // project on the tangent for a smooth s and d
  const along = (x - px[bi]) * td.tx[bi] + (z - pz[bi]) * td.tz[bi];
  const d = (x - px[bi]) * td.lx[bi] + (z - pz[bi]) * td.lz[bi];
  let s = bi * td.ds + along;
  if (s < 0) s += td.length; if (s >= td.length) s -= td.length;
  return { i: bi, s, d };
}

export function heightAt(td, s) {
  const f = s / td.ds;
  const i = Math.floor(f) % td.N, j = (i + 1) % td.N;
  const t = f - Math.floor(f);
  return td.py[i] * (1 - t) + td.py[j] * t;
}

// Surface under a point d metres left (+) / right (-) of the centreline at index i.
export const SURF = { ASPHALT: 0, KERB: 1, GRASS: 2, GRAVEL: 3 };
export function surfaceAt(td, i, d) {
  const a = Math.abs(d);
  if (a <= ROAD_HALF) return SURF.ASPHALT;
  if (td.kerb[i] && a <= ROAD_HALF + KERB_W) return SURF.KERB;
  const grav = d > 0 ? td.gravL[i] : td.gravR[i];
  if (grav && a > ROAD_HALF + KERB_W + GRASS_GAP) return SURF.GRAVEL;
  return SURF.GRASS;
}
