// Tyre smoke, dust and sparks. Cartoon style: solid low-poly puffs that swell
// and then shrink away (no transparency to sort), and bright stretched sparks.
import * as THREE from '../vendor/three.module.min.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const _v = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _c = new THREE.Color(), _e = new THREE.Euler();

class Pool {
  constructor(n) {
    this.n = n; this.i = 0;
    for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'age', 'life', 'size', 'rot']) this[k] = new Float32Array(n);
  }
  next() { const i = this.i; this.i = (this.i + 1) % this.n; return i; }
}

export class Effects {
  constructor(scene, quality, dustColor = 0xa08a68) {
    const hi = quality === 'high';
    this.scene = scene;
    this.rate = hi ? 1 : 0.55;
    this.dust = new THREE.Color(dustColor);
    this.smokeP = new Pool(hi ? 280 : 150);
    this.sparkP = new Pool(hi ? 160 : 90);
    this.smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x5a5a5a, flatShading: true }), this.smokeP.n);
    this.spark = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.6),
      new THREE.MeshBasicMaterial({ color: 0xffd060 }), this.sparkP.n);
    for (const mesh of [this.smoke, this.spark]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      _m.makeScale(0, 0, 0);
      for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, _m);
      scene.add(mesh);
    }
    for (let i = 0; i < this.smokeP.n; i++) this.smoke.setColorAt(i, _c.set(0xffffff));
  }

  puff(x, y, z, vx, vy, vz, size, life, color) {
    const P = this.smokeP, i = P.next();
    P.x[i] = x; P.y[i] = y; P.z[i] = z; P.vx[i] = vx; P.vy[i] = vy; P.vz[i] = vz;
    P.age[i] = 0; P.life[i] = life; P.size[i] = size; P.rot[i] = Math.random() * 6;
    this.smoke.setColorAt(i, color);
  }

  sparks(x, y, z, vx, vz, count) {
    const P = this.sparkP;
    for (let k = 0; k < count; k++) {
      const i = P.next();
      P.x[i] = x; P.y[i] = y; P.z[i] = z;
      P.vx[i] = vx * 0.6 + (Math.random() - 0.5) * 9;
      P.vy[i] = 2 + Math.random() * 5;
      P.vz[i] = vz * 0.6 + (Math.random() - 0.5) * 9;
      P.age[i] = 0; P.life[i] = 0.25 + Math.random() * 0.25;
    }
  }

  // Emit from every car near the player, then move everything.
  update(dt, cars, player) {
    for (const c of cars) {
      if (Math.abs(c.x - player.x) > 140 || Math.abs(c.z - player.z) > 140) continue;
      const fx = Math.sin(c.h), fz = Math.cos(c.h), rx = -fz, rz = fx;
      const [vx, vz] = c.worldVel();
      const sp = c.speed;
      const slide = Math.abs(c.slideAngle);
      let smoke = 0;
      if (slide > 0.22) smoke = c.oilT > 0 ? 8 + slide * 14 : 26 + slide * 30;
      if (c.spin > 0.4) smoke = Math.max(smoke, 16 * c.spin);
      if (c.lock > 0) smoke = Math.max(smoke, 10);
      const dusty = c.offroad && sp > 6;
      if (dusty) smoke = Math.max(smoke, 22);
      c._fxAcc = (c._fxAcc || 0) + smoke * this.rate * dt;
      while (c._fxAcc >= 1) {
        c._fxAcc -= 1;
        for (const side of [-1, 1]) {
          const px = c.x - fx * 1.35 + rx * side * 0.95, pz = c.z - fz * 1.35 + rz * side * 0.95;
          _c.set(dusty ? this.dust : 0xffffff).multiplyScalar(0.88 + Math.random() * 0.12);
          this.puff(px + (Math.random() - 0.5) * 0.4, c.y + 0.35, pz + (Math.random() - 0.5) * 0.4,
            vx * 0.25 + (Math.random() - 0.5) * 2, 0.8 + Math.random(), vz * 0.25 + (Math.random() - 0.5) * 2,
            0.45 + Math.random() * 0.3 + slide * 0.4, 0.7 + Math.random() * 0.5, _c);
        }
      }
      // Sparks: scraping a wall, and a burst on every hard hit.
      if (c.scrape > 0.9 && sp > 5) {
        c._spAcc = (c._spAcc || 0) + 70 * this.rate * dt;
        const side = Math.sign(c.q.lat) || 1;
        const wx = -c.q.tz * side, wz = c.q.tx * side;
        const n = Math.floor(c._spAcc); c._spAcc -= n;
        if (n) this.sparks(c.x + wx * 0.95, c.y + 0.45, c.z + wz * 0.95, vx, vz, n);
      }
      if (c.impact > 3) this.sparks(c.x, c.y + 0.6, c.z, vx, vz, Math.min(18, Math.round(c.impact * 1.5)));
    }

    // Smoke: slide, rise, swell, then shrink to nothing.
    const S = this.smokeP;
    const drag = Math.exp(-2.2 * dt);
    for (let i = 0; i < S.n; i++) {
      if (S.life[i] <= 0) continue;
      S.age[i] += dt;
      const t = S.age[i] / S.life[i];
      if (t >= 1) { S.life[i] = 0; _m.makeScale(0, 0, 0); this.smoke.setMatrixAt(i, _m); continue; }
      S.vx[i] *= drag; S.vz[i] *= drag; S.vy[i] = S.vy[i] * drag + 0.9 * dt;
      S.x[i] += S.vx[i] * dt; S.y[i] += S.vy[i] * dt; S.z[i] += S.vz[i] * dt;
      const k = S.size[i] * (0.5 + 1.2 * t) * (1 - t * t * t);
      _p.set(S.x[i], S.y[i], S.z[i]); _s.set(k, k * 0.85, k);
      _q.setFromEuler(_e.set(S.rot[i], S.rot[i] * 0.7 + t, 0));
      this.smoke.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    this.smoke.instanceMatrix.needsUpdate = true;
    if (this.smoke.instanceColor) this.smoke.instanceColor.needsUpdate = true;

    // Sparks: fly, fall, shrink.
    const P = this.sparkP;
    for (let i = 0; i < P.n; i++) {
      if (P.life[i] <= 0) continue;
      P.age[i] += dt;
      const t = P.age[i] / P.life[i];
      if (t >= 1) { P.life[i] = 0; _m.makeScale(0, 0, 0); this.spark.setMatrixAt(i, _m); continue; }
      P.vy[i] -= 14 * dt;
      P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt;
      _v.set(P.vx[i], P.vy[i], P.vz[i]);
      const len = _v.length();
      if (len > 0.01) _q.setFromUnitVectors(_z, _v.multiplyScalar(1 / len));
      const k = 1 - t;
      _p.set(P.x[i], P.y[i], P.z[i]); _s.set(k * 1.4, k * 1.4, k * (0.5 + len * 0.06));
      this.spark.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    this.spark.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const mesh of [this.smoke, this.spark]) {
      this.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.();
    }
  }
}
