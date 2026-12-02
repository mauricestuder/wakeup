// Low-poly race car built from simple shapes. Front points along +Z.
import * as THREE from '../vendor/three.module.min.js';
import { SPEC } from './car.js';

export const COLORS = [
  { name: 'Red', hex: 0xd7262b }, { name: 'Blue', hex: 0x1f5fd6 }, { name: 'Yellow', hex: 0xf2c218 },
  { name: 'Green', hex: 0x1f9e55 }, { name: 'White', hex: 0xeeeeee }, { name: 'Black', hex: 0x1d1e22 },
  { name: 'Orange', hex: 0xf06a1a }, { name: 'Purple', hex: 0x7b3fd1 },
];

function sideShape(points) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
  s.closePath();
  return s;
}
function extrudeSide(points, width, bevel = 0.06) {
  const g = new THREE.ExtrudeGeometry(sideShape(points), { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
  // Shape is drawn in (z, y); extrusion goes along +X. Turn it so the profile's x becomes world z.
  g.rotateY(-Math.PI / 2);
  g.translate((width - bevel * 2) / 2, 0, 0);
  return g;
}

const shared = {};
function sharedGeo() {
  if (shared.body) return shared;
  // Side profile (z forward, y up), wheel centres at z = ±1.3.
  shared.body = extrudeSide([
    [-2.15, 0.28], [2.12, 0.28], [2.2, 0.5], [2.05, 0.72], [1.0, 0.86], [-1.7, 0.92], [-2.18, 0.86], [-2.22, 0.5],
  ], 1.86);
  shared.cabin = extrudeSide([
    [0.95, 0.84], [0.2, 1.3], [-1.05, 1.32], [-1.65, 0.92],
  ], 1.5, 0.05);
  shared.wheel = new THREE.CylinderGeometry(SPEC.wheelR, SPEC.wheelR, 0.26, 16); shared.wheel.rotateZ(Math.PI / 2);
  shared.rim = new THREE.CylinderGeometry(SPEC.wheelR * 0.62, SPEC.wheelR * 0.62, 0.27, 10); shared.rim.rotateZ(Math.PI / 2);
  shared.spoiler = new THREE.BoxGeometry(1.7, 0.06, 0.38);
  shared.strut = new THREE.BoxGeometry(0.06, 0.22, 0.2);
  shared.lamp = new THREE.BoxGeometry(0.42, 0.1, 0.05);
  shared.shadow = new THREE.PlaneGeometry(2.2, 4.6); shared.shadow.rotateX(-Math.PI / 2);
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  shared.shadowTex = new THREE.CanvasTexture(c);
  shared.glass = new THREE.MeshStandardMaterial({ color: 0x0d1118, roughness: 0.15, metalness: 0.6 });
  shared.tyre = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
  shared.rimMat = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, roughness: 0.35, metalness: 0.8 });
  shared.dark = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.6 });
  shared.head = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  return shared;
}

export class CarModel {
  constructor(color, { shadows = false, number = 0 } = {}) {
    const S = sharedGeo();
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.body);
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.45 });
    const body = new THREE.Mesh(S.body, paint); body.castShadow = shadows;
    const cabin = new THREE.Mesh(S.cabin, S.glass); cabin.castShadow = shadows;
    this.body.add(body, cabin);
    // Roof stripe in paint colour.
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 1.0), paint); roof.position.set(0, 1.33, -0.45); this.body.add(roof);
    const sp = new THREE.Mesh(S.spoiler, S.dark); sp.position.set(0, 1.12, -2.0); this.body.add(sp);
    for (const x of [-0.6, 0.6]) { const st = new THREE.Mesh(S.strut, S.dark); st.position.set(x, 0.98, -1.98); this.body.add(st); }
    this.brakeMat = new THREE.MeshBasicMaterial({ color: 0x550000 });
    for (const x of [-0.62, 0.62]) {
      const t = new THREE.Mesh(S.lamp, this.brakeMat); t.position.set(x, 0.72, -2.2); this.body.add(t);
      const h = new THREE.Mesh(S.lamp, S.head); h.position.set(x, 0.62, 2.17); this.body.add(h);
    }
    this.wheels = [];
    for (const [x, z] of [[-0.9, 1.3], [0.9, 1.3], [-0.9, -1.3], [0.9, -1.3]]) {
      const pivot = new THREE.Group(); pivot.position.set(x, SPEC.wheelR, z);
      const spin = new THREE.Group();
      spin.add(new THREE.Mesh(S.wheel, S.tyre), new THREE.Mesh(S.rim, S.rimMat));
      spin.children[0].castShadow = shadows;
      pivot.add(spin);
      this.root.add(pivot);
      this.wheels.push({ pivot, spin, front: z > 0 });
    }
    // Soft blob shadow (always, cheap).
    const blob = new THREE.Mesh(S.shadow, new THREE.MeshBasicMaterial({ map: S.shadowTex, transparent: true, depthWrite: false }));
    blob.position.y = 0.04; this.root.add(blob);
    this.paint = paint;
  }

  // Copy the physics state onto the model.
  sync(car) {
    this.root.position.set(car.x, car.y, car.z);
    this.root.rotation.set(-car.pitch, car.h, 0, 'YXZ'); // yaw, then tilt with the slope
    // Body dive under braking, squat under power, roll in corners.
    const roll = Math.max(-0.07, Math.min(0.07, car.u * car.r * 0.006));
    const dive = Math.max(-0.05, Math.min(0.05, -car.ax * 0.005));
    this.body.rotation.set(dive, 0, -roll);
    for (const w of this.wheels) {
      w.spin.rotation.x = car.wheelRot;
      w.pivot.rotation.y = w.front ? -car.delta : 0;
    }
    const braking = car.input.brake > 0.05 && !car.reverse;
    this.brakeMat.color.setHex(braking ? 0xff2020 : 0x550000);
  }
}
