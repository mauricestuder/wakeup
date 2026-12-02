// Chunky cartoon race car built from simple shapes. Front points along +Z.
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
function sharedGeo() {
  if (shared.body) return shared;
  // Short, tall, rounded body; wheels at z = ±1.3.
  shared.body = extrudeSide([
    [-1.9, 0.42], [1.95, 0.42], [2.05, 0.62], [1.85, 0.86], [0.9, 0.98], [-1.55, 1.02], [-1.98, 0.92], [-2.02, 0.6],
  ], 1.78, 0.2);
  shared.cabin = extrudeSide([
    [0.85, 0.94], [0.25, 1.48], [-0.95, 1.5], [-1.45, 0.98],
  ], 1.36, 0.16);
  shared.wheel = new THREE.CylinderGeometry(R, R, 0.38, 18); shared.wheel.rotateZ(Math.PI / 2);
  shared.rim = new THREE.CylinderGeometry(R * 0.58, R * 0.58, 0.4, 8); shared.rim.rotateZ(Math.PI / 2);
  shared.hub = new THREE.CylinderGeometry(R * 0.2, R * 0.2, 0.42, 6); shared.hub.rotateZ(Math.PI / 2);
  shared.spoiler = new THREE.BoxGeometry(1.9, 0.1, 0.5);
  shared.fin = new THREE.BoxGeometry(0.08, 0.42, 0.55);
  shared.lamp = new THREE.SphereGeometry(0.17, 10, 6); shared.lamp.scale(1, 0.75, 0.45);
  shared.tail = new THREE.BoxGeometry(0.46, 0.14, 0.08);
  shared.pipe = new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8); shared.pipe.rotateX(Math.PI / 2);
  shared.stripe = new THREE.BoxGeometry(0.34, 0.03, 1);
  shared.shadow = new THREE.PlaneGeometry(2.4, 4.4); shared.shadow.rotateX(-Math.PI / 2);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,0.6)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  shared.shadowTex = new THREE.CanvasTexture(c);
  shared.glass = new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: 0.1, metalness: 0.5 });
  shared.tyre = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.85 });
  shared.rimMat = new THREE.MeshStandardMaterial({ color: 0xe9ebef, roughness: 0.3, metalness: 0.6 });
  shared.dark = new THREE.MeshStandardMaterial({ color: 0x222327, roughness: 0.55 });
  shared.white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  shared.chrome = new THREE.MeshStandardMaterial({ color: 0xcfd2d8, roughness: 0.2, metalness: 0.9 });
  shared.head = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  return shared;
}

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
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15 });
    const add = (geo, mat, x, y, z, cast = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadows && cast; this.body.add(m); return m;
    };
    add(S.body, paint, 0, 0, 0);
    add(S.cabin, S.glass, 0, 0, 0);
    // Racing stripes over the bonnet and roof.
    const darkPaint = new THREE.Color(color).getHSL({}).l < 0.5;
    const stripeMat = darkPaint ? S.white : S.dark;
    for (const x of [-0.24, 0.24]) {
      const a = add(S.stripe, stripeMat, x, 1.0, 1.35, false); a.scale.z = 1.0; a.rotation.x = 0.12;
      const b = add(S.stripe, stripeMat, x, 1.52, -0.35, false); b.scale.z = 1.1;
    }
    add(S.spoiler, paint, 0, 1.42, -1.8);
    for (const x of [-0.7, 0.7]) add(S.fin, S.dark, x, 1.2, -1.78);
    this.brakeMat = new THREE.MeshBasicMaterial({ color: 0x661010 });
    for (const x of [-0.6, 0.6]) {
      add(S.lamp, S.head, x, 0.7, 2.02, false);
      add(S.tail, this.brakeMat, x, 0.78, -2.06, false);
    }
    for (const x of [-0.35, 0.35]) add(S.pipe, S.chrome, x, 0.5, -2.05, false);

    this.wheels = [];
    for (const [x, z] of [[-0.98, 1.3], [0.98, 1.3], [-0.98, -1.3], [0.98, -1.3]]) {
      const pivot = new THREE.Group(); pivot.position.set(x, R, z);
      const spin = new THREE.Group();
      const tyre = new THREE.Mesh(S.wheel, S.tyre); tyre.castShadow = shadows;
      spin.add(tyre, new THREE.Mesh(S.rim, S.rimMat), new THREE.Mesh(S.hub, S.dark));
      pivot.add(spin);
      this.root.add(pivot);
      this.wheels.push({ pivot, spin, front: z > 0 });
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
    this.body.position.y = b * 0.6;
    this.body.scale.set(1 - b * 0.35, 1 + b * 0.8, 1 - b * 0.2);
    for (const w of this.wheels) {
      w.spin.rotation.x = car.wheelRot;
      w.pivot.rotation.y = w.front ? -car.delta : 0;
    }
    const braking = car.input.brake > 0.05 && !car.reverse;
    this.brakeMat.color.setHex(braking ? 0xff2a2a : 0x661010);
  }
}
