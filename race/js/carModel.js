// Open-wheel race car built from simple shapes. Front points along +Z.
// The body sits on springs: it squashes, leans, dives and bounces.
import * as THREE from '../vendor/three.module.min.js';
import { SPEC } from './car.js';

export const COLORS = [
  { name: 'Red', hex: 0xe02a2e }, { name: 'Blue', hex: 0x2668e8 }, { name: 'Yellow', hex: 0xf6c61c },
  { name: 'Green', hex: 0x22b25e }, { name: 'White', hex: 0xf2f2f2 }, { name: 'Black', hex: 0x24262b },
  { name: 'Orange', hex: 0xf47220 }, { name: 'Purple', hex: 0x8a46e0 },
];

function sideShape(points) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
  s.closePath();
  return s;
}
// Extrude a side profile (z forward, y up) to a given width, with big round bevels.
function extrudeSide(points, width, bevel) {
  const g = new THREE.ExtrudeGeometry(sideShape(points), { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 4 });
  g.rotateY(-Math.PI / 2);
  g.translate((width - bevel * 2) / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}

const R = SPEC.wheelR;
const shared = {};
// A box whose cross-section changes from back to front (low-poly frustum).
// back/front = [width, height, bottom y]; z runs from z0 (back) to z1 (front).
function frustum(z0, z1, back, front) {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) + 0.5, sx = p.getX(i), sy = p.getY(i) + 0.5;
    const w = back[0] + (front[0] - back[0]) * t, h = back[1] + (front[1] - back[1]) * t, y0 = back[2] + (front[2] - back[2]) * t;
    p.setXYZ(i, sx * w, y0 + sy * h, z0 + (z1 - z0) * t);
  }
  g.computeVertexNormals();
  return g;
}
function box(w, h, d, x = 0, y = 0, z = 0) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
function sharedGeo() {
  if (shared.nose) return shared;
  // Open-wheel race car, front wheels at z = +1.45, rear at z = -1.35.
  shared.nose = frustum(0.9, 2.3, [0.62, 0.4, 0.3], [0.26, 0.16, 0.2]);
  shared.tub = frustum(-0.4, 0.95, [0.8, 0.55, 0.26], [0.62, 0.42, 0.3]);
  shared.pods = frustum(-1.3, 0.45, [0.95, 0.3, 0.2], [1.5, 0.42, 0.2]);
  shared.cover = frustum(-1.9, -0.32, [0.34, 0.3, 0.34], [0.58, 0.86, 0.3]);
  shared.fin = frustum(-1.85, -0.75, [0.04, 0.42, 0.62], [0.04, 0.05, 1.12]);
  shared.floor = box(1.55, 0.05, 3.3, 0, 0.13, -0.3);
  shared.diffuser = frustum(-2.05, -1.55, [1.05, 0.28, 0.13], [1.05, 0.04, 0.13]);
  // Nitro flame: a cone pointing backwards, glowing blue.
  shared.flame = new THREE.ConeGeometry(0.13, 1.0, 10, 1, true);
  shared.flame.rotateX(-Math.PI / 2); shared.flame.translate(0, 0, -0.5);
  shared.flameMat = new THREE.MeshBasicMaterial({ color: 0x1f7dff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  shared.fwMain = box(2.0, 0.05, 0.46, 0, 0.13, 2.2);
  shared.fwFlap = box(1.9, 0.04, 0.24, 0, 0, 0);
  shared.fwEnd = box(0.04, 0.26, 0.56, 0, 0.22, 2.16);
  shared.rwMain = box(1.05, 0.05, 0.4, 0, 0, 0);
  shared.rwFlap = box(1.05, 0.04, 0.22, 0, 0, 0);
  shared.rwEnd = box(0.04, 0.62, 0.62, 0, 0, 0);
  shared.beam = box(0.9, 0.04, 0.22, 0, 0.52, -2.0);
  shared.pylon = box(0.06, 0.5, 0.12, 0, 0.75, -2.0);
  shared.inlet = box(0.04, 0.22, 0.26);
  shared.airbox = box(0.24, 0.2, 0.04, 0, 1.05, -0.3);
  shared.cockpit = box(0.44, 0.04, 0.66, 0, 0.82, 0.18);
  shared.helmet = new THREE.SphereGeometry(0.17, 12, 8);
  shared.visor = new THREE.SphereGeometry(0.175, 12, 4, -0.9, 1.8, 1.2, 0.5);
  shared.halo = new THREE.TorusGeometry(0.3, 0.035, 6, 18, Math.PI * 1.25);
  shared.halo.rotateX(Math.PI / 2); shared.halo.rotateY(Math.PI * 0.125); shared.halo.scale(1, 1, 1.2); // open at the back
  shared.haloPost = new THREE.CylinderGeometry(0.03, 0.04, 0.3, 6);
  shared.arm = new THREE.CylinderGeometry(0.025, 0.025, 1, 5); shared.arm.rotateZ(Math.PI / 2);
  shared.rain = box(0.14, 0.12, 0.05);
  shared.stripe = frustum(0.95, 2.3, [0.2, 0.012, 0.7], [0.1, 0.012, 0.36]);
  shared.coverStripe = frustum(-1.9, -0.32, [0.12, 0.012, 0.64], [0.22, 0.012, 1.16]);
  // Wheels: big and exposed, wider at the back.
  shared.tyreF = new THREE.CylinderGeometry(R, R, 0.36, 20); shared.tyreF.rotateZ(Math.PI / 2);
  shared.tyreR = new THREE.CylinderGeometry(R, R, 0.48, 20); shared.tyreR.rotateZ(Math.PI / 2);
  shared.rim = new THREE.CylinderGeometry(R * 0.62, R * 0.62, 1, 12); shared.rim.rotateZ(Math.PI / 2);
  shared.band = new THREE.TorusGeometry(R * 0.8, 0.028, 4, 20); shared.band.rotateY(Math.PI / 2);
  shared.hub = new THREE.CylinderGeometry(R * 0.18, R * 0.18, 1, 6); shared.hub.rotateZ(Math.PI / 2);
  shared.shadow = new THREE.PlaneGeometry(2.5, 5); shared.shadow.rotateX(-Math.PI / 2);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,0.6)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  shared.shadowTex = new THREE.CanvasTexture(c);
  shared.carbon = new THREE.MeshStandardMaterial({ color: 0x1c1d22, roughness: 0.45, metalness: 0.3 });
  shared.black = new THREE.MeshStandardMaterial({ color: 0x0c0c0f, roughness: 0.6 });
  shared.tyre = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.9 });
  shared.rimMat = new THREE.MeshStandardMaterial({ color: 0x2c2e33, roughness: 0.35, metalness: 0.7 });
  shared.visorMat = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.05, metalness: 0.8 });
  shared.white = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.4 });
  return shared;
}
// Tyre sidewall colours: soft red, medium yellow, hard white.
const COMPOUNDS = [0xe8262b, 0xf4cc1c, 0xf2f2f2];
let compoundNext = 0;

// Damped spring toward a target; returns nothing, updates s.x / s.v.
function spring(s, target, k, c, dt) {
  s.v += (-(s.x - target) * k - s.v * c) * dt;
  s.x += s.v * dt;
}

export class CarModel {
  constructor(color, { shadows = false } = {}) {
    const S = sharedGeo();
    this.root = new THREE.Group();
    this.body = new THREE.Group();   // sprung part
    this.root.add(this.body);
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2 });
    const hsl = new THREE.Color(color).getHSL({});
    const accent = hsl.l < 0.55 || hsl.s < 0.2 && hsl.l < 0.9 ? S.white : S.carbon;
    const helmetMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL((hsl.h + 0.12) % 1, 0.75, 0.55), roughness: 0.3 });
    const add = (geo, mat, x = 0, y = 0, z = 0, cast = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadows && cast; this.body.add(m); return m;
    };
    // Bodywork
    add(S.nose, paint); add(S.tub, paint); add(S.pods, paint); add(S.cover, paint); add(S.fin, paint, 0, 0, 0, false);
    add(S.stripe, accent, 0, 0.005, 0, false); add(S.coverStripe, accent, 0, 0.005, 0, false);
    add(S.floor, S.carbon); add(S.diffuser, S.carbon, 0, 0, 0, false);
    for (const x of [-0.74, 0.74]) add(S.inlet, S.black, x, 0.44, 0.46, false);
    add(S.airbox, S.black, 0, 0, 0, false);
    // Cockpit, driver and halo
    add(S.cockpit, S.black, 0, 0, 0, false);
    add(S.helmet, helmetMat, 0, 0.92, -0.02);
    add(S.visor, S.visorMat, 0, 0.92, -0.02, false);
    add(S.halo, S.carbon, 0, 1.04, 0.0, false);
    const post = add(S.haloPost, S.carbon, 0, 0.93, 0.4, false); post.rotation.x = -0.35;
    // Front wing: main plane, two flaps and end plates
    add(S.fwMain, S.carbon);
    const f1 = add(S.fwFlap, paint, 0, 0.22, 2.08, false); f1.rotation.x = 0.35;
    const f2 = add(S.fwFlap, accent, 0, 0.3, 1.95, false); f2.rotation.x = 0.6; f2.scale.set(0.95, 1, 0.7);
    for (const x of [-1.0, 1.0]) add(S.fwEnd, paint, x, 0, 0, false);
    // Rear wing: main plane, flap, end plates, beam wing and pylon
    add(S.rwMain, S.carbon, 0, 1.0, -2.02);
    const rf = add(S.rwFlap, paint, 0, 1.13, -2.08, false); rf.rotation.x = 0.4;
    for (const x of [-0.545, 0.545]) add(S.rwEnd, paint, x, 0.86, -2.02);
    add(S.beam, S.carbon, 0, 0, 0, false); add(S.pylon, S.carbon, 0, 0, 0, false);
    // Rain light (also the brake light)
    this.brakeMat = new THREE.MeshBasicMaterial({ color: 0x661010 });
    add(S.rain, this.brakeMat, 0, 0.42, -2.08, false);

    // Nitro flame out of the back (betting races), hidden until it burns.
    this.flame = new THREE.Mesh(S.flame, S.flameMat);
    this.flame.position.set(0, 0.45, -2.2); this.flame.visible = false;
    this.body.add(this.flame);

    // Wheels and suspension arms
    const compound = new THREE.MeshStandardMaterial({ color: COMPOUNDS[compoundNext++ % 3], roughness: 0.6 });
    this.wheels = [];
    for (const [x, z] of [[-0.86, 1.45], [0.86, 1.45], [-0.84, -1.35], [0.84, -1.35]]) {
      const front = z > 0, wide = front ? 0.36 : 0.48;
      const pivot = new THREE.Group(); pivot.position.set(x, R, z);
      const spin = new THREE.Group();
      const tyre = new THREE.Mesh(front ? S.tyreF : S.tyreR, S.tyre); tyre.castShadow = shadows;
      const rim = new THREE.Mesh(S.rim, S.rimMat); rim.scale.x = wide + 0.02;
      const hub = new THREE.Mesh(S.hub, compound); hub.scale.x = wide + 0.04;
      spin.add(tyre, rim, hub);
      for (const sx of [-1, 1]) { const b = new THREE.Mesh(S.band, compound); b.position.x = sx * (wide / 2 + 0.005); spin.add(b); }
      pivot.add(spin);
      this.root.add(pivot);
      this.wheels.push({ pivot, spin, front });
      // Upper and lower wishbones from the body to the wheel centre.
      const inner = front ? 0.3 : 0.42, len = Math.abs(x) - wide / 2 - inner;
      for (const [dy, dz] of [[0.12, 0.12], [-0.08, -0.1]]) {
        const a = add(S.arm, S.carbon, Math.sign(x) * (inner + len / 2), R + dy, z + dz, false);
        a.scale.x = len + 0.04; a.rotation.y = Math.sign(x) * dz * 0.9;
      }
    }
    const blob = new THREE.Mesh(S.shadow, new THREE.MeshBasicMaterial({ map: S.shadowTex, transparent: true, depthWrite: false }));
    blob.position.y = 0.04; this.root.add(blob);
    this.paint = paint;
    // Springs: bounce (vertical), pitch, roll.
    this.sb = { x: 0, v: 0 }; this.sp = { x: 0, v: 0 }; this.sr = { x: 0, v: 0 };
    this.lastY = null; this.lastVy = 0;
  }

  // Copy the physics state onto the model.
  sync(car, dt = 1 / 60) {
    dt = Math.min(dt, 0.05);
    this.root.position.set(car.x, car.y, car.z);
    this.root.rotation.set(-car.pitch, car.h, 0, 'YXZ');
    // Ground going up or down fast (crests, dips) kicks the suspension.
    if (this.lastY !== null) {
      const vy = (car.y - this.lastY) / dt;
      this.sb.v -= (vy - this.lastVy) * 0.35;
      this.lastVy = vy;
    }
    this.lastY = car.y;
    // Hits make the car jump on its springs; grass makes it jiggle.
    if (car.impact > 1.5) { this.sb.v += Math.min(4, car.impact * 0.35); this.sr.v += (Math.random() - 0.5) * car.impact * 0.3; }
    if (car.offroad && car.speed > 4) this.sb.v += (Math.random() - 0.5) * car.speed * 0.03;
    const lat = car.speed * car.r; // sideways acceleration
    spring(this.sr, Math.max(-0.16, Math.min(0.16, lat * 0.011)), 160, 9, dt);
    spring(this.sp, Math.max(-0.1, Math.min(0.1, -car.ax * 0.009)), 140, 8, dt);
    spring(this.sb, 0, 220, 7, dt);
    this.sb.x = Math.max(-0.25, Math.min(0.35, this.sb.x));
    this.body.rotation.set(this.sp.x, 0, -this.sr.x);
    // Squash and stretch: up = taller and thinner, down = flatter and wider.
    const b = this.sb.x;
    this.body.position.y = b * 0.4;
    this.body.scale.set(1 - b * 0.12, 1 + b * 0.3, 1 - b * 0.06);
    for (const w of this.wheels) {
      w.spin.rotation.x = car.wheelRot;
      w.pivot.rotation.y = w.front ? -car.delta : 0;
    }
    const braking = car.input.brake > 0.05 && !car.reverse;
    this.brakeMat.color.setHex(braking ? 0xff2a2a : 0x661010);
    this.flame.visible = car.nitroT > 0;
    if (this.flame.visible) { const f = 0.8 + Math.random() * 0.45; this.flame.scale.set(f, f, 0.9 + Math.random() * 0.5); }
  }
}
