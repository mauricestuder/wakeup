// What the camera can see. Only that is drawn, with a safe edge around it, so that nothing can ever be missing in the picture.
// Everything is measured along the line (s), like the land itself: x + D.
import * as THREE from 'three';

export const EDGE = 6, REACH = 150;      // metres kept around the picture; how far behind the track the land goes (seen from the track)
const SUN = { w: 34 + 7, top: 24 + 7, low: -18 - 7 };                      // what the shadow picture covers (see world.js), and a little more
const v = new THREE.Vector3(), L = new THREE.Matrix4(), O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export class View {
  constructor() { this.P = new Float64Array(20); this.C = new Float64Array(24); this.on = false; this.X = new THREE.Vector3(); this.Y = new THREE.Vector3(); this.dir = new THREE.Vector3(0, 1, 0); }
  // the eight corners of the picture, from the lens to the end of the land
  corners(cam, D) {
    const t = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, C = this.C; let q = 0; cam.updateMatrixWorld(); this.s = cam.position.x + D;
    for (const d of [cam.near, cam.position.z + REACH]) for (const x of [-1, 1]) for (const y of [-1, 1]) { v.set(x * t * cam.aspect * d, y * t * d, -d).applyMatrix4(cam.matrixWorld); C[q++] = v.x + D; C[q++] = v.y; C[q++] = v.z; }
  }
  // is the picture of this moment still inside the edge that was used to choose?
  holds(cam, D) {
    this.corners(cam, D); if (!this.on || Math.abs(this.s - this.s0) > 5) return false; const { P, C } = this;
    for (let p = 0; p < 20; p += 4) for (let q = 0; q < 24; q += 3) if (P[p] * C[q] + P[p + 1] * C[q + 1] + P[p + 2] * C[q + 2] + P[p + 3] < .6) return false; return true;
  }
  // choose anew around the picture of this moment (after corners)
  take(cam, dir, low) {
    const m = cam.matrixWorld.elements, t = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, w = t * cam.aspect, P = this.P, c = this.C; let q = 0; this.on = true; this.s0 = this.s; const D = this.s - cam.position.x;
    const plane = (x, y, z, back = 0) => { const l = Math.hypot(x, y, z), a = (m[0] * x + m[4] * y + m[8] * z) / l, b = (m[1] * x + m[5] * y + m[9] * z) / l, e = (m[2] * x + m[6] * y + m[10] * z) / l; P[q++] = a; P[q++] = b; P[q++] = e; P[q++] = -(a * (m[12] + D) + b * m[13] + e * m[14]) + EDGE + back; };
    plane(1, 0, -w); plane(-1, 0, -w); plane(0, 1, -t); plane(0, -1, -t); plane(0, 0, -1);
    this.min = Infinity; this.max = -Infinity; for (let i = 0; i < 24; i += 3) { this.min = Math.min(this.min, c[i]); this.max = Math.max(this.max, c[i]); }
    this.min = Math.min(this.min - EDGE * 1.3, this.s - 60); this.max = Math.max(this.max + EDGE * 1.3, this.s + 60);
    this.dir.copy(dir); this.low = low; L.lookAt(dir, O, UP); this.X.setFromMatrixColumn(L, 0); this.Y.setFromMatrixColumn(L, 1);
  }
  // a ball: 0 = not needed, 1 = in the picture, 2 = also needed for shadows (its own shadow may fall into the picture although it stands outside)
  see(x, y, z, r, casts) {
    const P = this.P; let shade = false; if (casts) { const a = x - this.s, b = y - 2, X = this.X, Y = this.Y, u = a * X.x + b * X.y + z * X.z, w = a * Y.x + b * Y.y + z * Y.z; shade = Math.abs(u) < SUN.w + r && w < SUN.top + r && w > SUN.low - r; }
    const k = shade ? Math.max(0, y + r - this.low) / this.dir.y : 0, x2 = x - this.dir.x * k, y2 = y - this.dir.y * k, z2 = z - this.dir.z * k; let inside = true;
    for (let p = 0; p < 20; p += 4) { const a = P[p], b = P[p + 1], c = P[p + 2], d = P[p + 3]; if (a * x + b * y + c * z + d < -r) { if (!shade) return 0; inside = false; if (a * x2 + b * y2 + c * z2 + d < -r) return 0; } }
    return shade ? 2 : inside ? 1 : 0;
  }
}
