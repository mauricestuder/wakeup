// Single-seater model (original livery) used for the player (cockpit view)
// and the ghost. Local frame: +z forward, +y up, +x left. Ground at y = 0.
import * as THREE from '../vendor/three.module.min.js';
import { SPEC } from './car.js';

function taperBox(w0, h0, w1, h1, len, y0 = 0, y1 = 0) {
  // box from z=0 (w0,h0 centred at y0) to z=len (w1,h1 centred at y1)
  const g = new THREE.BoxGeometry(1, 1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) + 0.5;
    const w = w0 + (w1 - w0) * t, h = h0 + (h1 - h0) * t, yc = y0 + (y1 - y0) * t;
    p.setXYZ(i, p.getX(i) * w, p.getY(i) * h + yc, t * len);
  }
  g.computeVertexNormals();
  return g;
}

function tube(points, r, mat, closed = false) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed);
  return new THREE.Mesh(new THREE.TubeGeometry(c, 40, r, 8, closed), mat);
}

export function createCarModel({ ghost = false } = {}) {
  const root = new THREE.Group();   // yaw + position
  const body = new THREE.Group();   // pitch / roll
  root.add(body);

  const M = ghost ? (() => {
    const g = new THREE.MeshBasicMaterial({ color: '#58d5ff', transparent: true, opacity: 0.32, depthWrite: false });
    return { paint: g, carbon: g, accent: g, black: g, tyre: g, rim: g, glass: g, white: g, helmet: g, red: g };
  })() : {
    paint: new THREE.MeshStandardMaterial({ color: '#0f2236', metalness: 0.55, roughness: 0.32 }),
    carbon: new THREE.MeshStandardMaterial({ color: '#16181c', metalness: 0.3, roughness: 0.45 }),
    accent: new THREE.MeshStandardMaterial({ color: '#ff5a1f', metalness: 0.3, roughness: 0.35 }),
    black: new THREE.MeshStandardMaterial({ color: '#0a0b0d', roughness: 0.6 }),
    tyre: new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.85 }),
    rim: new THREE.MeshStandardMaterial({ color: '#2a2d33', metalness: 0.8, roughness: 0.3 }),
    glass: new THREE.MeshStandardMaterial({ color: '#7a92ad', metalness: 1, roughness: 0.08 }),
    white: new THREE.MeshStandardMaterial({ color: '#eef0f2', roughness: 0.5 }),
    helmet: new THREE.MeshStandardMaterial({ color: '#f5c400', metalness: 0.2, roughness: 0.3 }),
    red: new THREE.MeshStandardMaterial({ color: '#d2141c', roughness: 0.5 }),
  };
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = body) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m);
    if (!ghost) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  };

  // floor / plank
  add(new THREE.BoxGeometry(1.45, 0.04, 3.5), M.carbon, 0, 0.07, -0.35);
  // survival cell: front part (ahead of cockpit opening)
  add(taperBox(0.74, 0.46, 0.62, 0.40, 0.6, 0.45, 0.45), M.paint, 0, 0, 0.32);
  // cockpit side walls (driver sees their top edges)
  for (const sx of [1, -1]) {
    add(new THREE.BoxGeometry(0.09, 0.46, 0.95), M.paint, sx * 0.33, 0.44, -0.18);
    add(new THREE.BoxGeometry(0.1, 0.035, 0.95), M.black, sx * 0.33, 0.68, -0.18); // padding
  }
  add(new THREE.BoxGeometry(0.58, 0.2, 0.95), M.black, 0, 0.27, -0.18); // seat / floor
  // nose (tapering, sloping down) + orange stripe
  add(taperBox(0.62, 0.40, 0.22, 0.14, 2.05, 0.45, 0.24), M.paint, 0, 0, 0.92);
  add(taperBox(0.1, 0.02, 0.05, 0.02, 2.0, 0.66, 0.32), M.accent, 0, 0, 0.92);
  // front wing: main plane + flaps + endplates
  add(new THREE.BoxGeometry(1.9, 0.025, 0.42), M.carbon, 0, 0.1, 3.0);
  const flap1 = add(new THREE.BoxGeometry(1.75, 0.02, 0.22), M.accent, 0, 0.17, 2.85); flap1.rotation.x = 0.35;
  const flap2 = add(new THREE.BoxGeometry(1.7, 0.02, 0.18), M.carbon, 0, 0.23, 2.74); flap2.rotation.x = 0.55;
  for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.02, 0.28, 0.55), M.paint, sx * 0.95, 0.18, 2.95);
  // sidepods
  for (const sx of [1, -1]) {
    add(taperBox(0.42, 0.34, 0.5, 0.44, 1.5, 0.33, 0.38), M.paint, sx * 0.57, 0, -1.4);
    add(new THREE.BoxGeometry(0.4, 0.3, 0.04), M.black, sx * 0.57, 0.38, 0.11); // inlet
    add(taperBox(0.04, 0.05, 0.04, 0.05, 1.3, 0.55, 0.58), M.accent, sx * 0.8, 0, -1.3);
  }
  // engine cover + airbox + roll hoop
  add(taperBox(0.34, 0.25, 0.72, 0.62, 1.9, 0.48, 0.62), M.paint, 0, 0, -2.5);
  add(taperBox(0.16, 0.22, 0.24, 0.3, 0.35, 0.95, 0.95), M.paint, 0, 0, -0.95);
  add(new THREE.BoxGeometry(0.2, 0.12, 0.04), M.black, 0, 0.97, -0.6);
  add(taperBox(0.02, 0.14, 0.02, 0.06, 1.5, 0.9, 0.65), M.accent, 0, 0, -2.4);
  // rear wing
  add(new THREE.BoxGeometry(1.0, 0.03, 0.35), M.carbon, 0, 0.82, -2.6);
  const rw2 = add(new THREE.BoxGeometry(1.0, 0.02, 0.2), M.accent, 0, 0.92, -2.72); rw2.rotation.x = -0.5;
  for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.02, 0.55, 0.6), M.paint, sx * 0.5, 0.7, -2.65);
  add(new THREE.BoxGeometry(0.04, 0.5, 0.06), M.carbon, 0, 0.55, -2.55);
  // diffuser
  add(taperBox(1.0, 0.04, 1.0, 0.25, 0.4, 0.09, 0.2), M.carbon, 0, 0, -2.85).rotation.y = Math.PI;

  // halo: ring over the driver's head + centre pillar
  const haloMat = ghost ? M.carbon : new THREE.MeshStandardMaterial({ color: '#0d0f12', metalness: 0.4, roughness: 0.35 });
  body.add(tube([[0.31, 0.67, -0.62], [0.32, 0.84, -0.42], [0.29, 0.92, -0.12], [0.18, 0.94, 0.14], [0, 0.945, 0.24],
    [-0.18, 0.94, 0.14], [-0.29, 0.92, -0.12], [-0.32, 0.84, -0.42], [-0.31, 0.67, -0.62]], 0.024, haloMat));
  body.add(tube([[0, 0.945, 0.24], [0, 0.88, 0.36], [0, 0.76, 0.46], [0, 0.66, 0.52]], 0.026, haloMat));

  // mirrors on stalks
  for (const sx of [1, -1]) {
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.22), M.carbon, sx * 0.48, 0.66, 0.18).rotation.z = sx * 1.1;
    const h = add(new THREE.BoxGeometry(0.17, 0.07, 0.05), M.paint, sx * 0.58, 0.72, 0.2);
    void h;
    const g = add(new THREE.PlaneGeometry(0.15, 0.055), M.glass, sx * 0.58, 0.72, 0.174);
    g.rotation.y = Math.PI;
  }

  // suspension arms (front)
  const armMat = M.carbon;
  for (const sx of [1, -1]) {
    for (const [y0, y1] of [[0.48, 0.47], [0.22, 0.28]]) {
      body.add(tube([[sx * 0.27, y0, 1.45], [sx * 0.7, y1, SPEC.a]], 0.016, armMat));
      body.add(tube([[sx * 0.27, y0, 1.85], [sx * 0.7, y1, SPEC.a]], 0.016, armMat));
    }
    body.add(tube([[sx * 0.25, 0.25, -1.75], [sx * 0.66, 0.3, -SPEC.b]], 0.016, armMat));
    body.add(tube([[sx * 0.25, 0.48, -1.75], [sx * 0.66, 0.48, -SPEC.b]], 0.016, armMat));
  }

  // wheels
  const wheels = [];
  const R = SPEC.wheelR;
  for (let w = 0; w < 4; w++) {
    const front = w < 2, sx = w % 2 === 0 ? 1 : -1;
    const width = front ? 0.31 : 0.4;
    const steerG = new THREE.Group();
    steerG.position.set(sx * (front ? 0.82 : 0.78), R, front ? SPEC.a : -SPEC.b);
    body.add(steerG);
    const spinG = new THREE.Group(); steerG.add(spinG);
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(R, R, width, 36, 1, false), M.tyre);
    tyre.rotation.z = Math.PI / 2; spinG.add(tyre);
    // red sidewall band (soft compound) + rim with spokes so rotation shows
    const band = new THREE.Mesh(new THREE.TorusGeometry(R * 0.8, 0.012, 6, 36), M.red);
    band.rotation.y = Math.PI / 2; band.position.x = sx * (width / 2 + 0.001); spinG.add(band);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.62, width + 0.01, 24), M.rim);
    rim.rotation.z = Math.PI / 2; spinG.add(rim);
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, R * 1.15, 0.045), M.carbon);
      sp.position.x = sx * (width / 2 + 0.012); sp.rotation.x = (k / 5) * Math.PI; spinG.add(sp);
    }
    if (!ghost) steerG.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    wheels.push({ steerG, spinG, front });
  }

  // driver helmet (hidden in cockpit view)
  const helmet = add(new THREE.SphereGeometry(0.15, 20, 14), M.helmet, 0, 0.86, -0.27);
  const visor = add(new THREE.SphereGeometry(0.152, 20, 8, -0.9, 1.8, 1.2, 0.5), M.black, 0, 0.86, -0.27);

  // ---------- steering wheel with live display
  let wheelRig = null, display = null;
  if (!ghost) {
    wheelRig = new THREE.Group();
    wheelRig.position.set(0, 0.6, 0.24);
    wheelRig.rotation.x = 0.42;
    body.add(wheelRig);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3), M.carbon);
    column.rotation.x = Math.PI / 2; column.position.z = 0.15; wheelRig.add(column);
    const spin = new THREE.Group(); wheelRig.add(spin);
    // body: rounded rectangle plate, flat-bottomed like a single-seater wheel
    const sh = new THREE.Shape();
    const W = 0.15, Hh = 0.075, rr = 0.03;
    sh.moveTo(-W + rr, -Hh); sh.lineTo(W - rr, -Hh); sh.quadraticCurveTo(W, -Hh, W, -Hh + rr);
    sh.lineTo(W, Hh - rr); sh.quadraticCurveTo(W, Hh, W - rr, Hh); sh.lineTo(-W + rr, Hh);
    sh.quadraticCurveTo(-W, Hh, -W, Hh - rr); sh.lineTo(-W, -Hh + rr); sh.quadraticCurveTo(-W, -Hh, -W + rr, -Hh);
    const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }),
      new THREE.MeshStandardMaterial({ color: '#202329', metalness: 0.4, roughness: 0.5 }));
    plate.position.z = -0.0125; spin.add(plate);
    // grips
    const gripMat = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.95 });
    for (const sx of [1, -1]) {
      const g = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.1, 4, 10), gripMat);
      g.position.set(sx * 0.158, -0.005, -0.012); spin.add(g);
      // gloves wrapped round the grips
      const glove = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.05, 4, 10), new THREE.MeshStandardMaterial({ color: '#23262b', roughness: 0.9 }));
      glove.position.set(sx * 0.165, 0.0, -0.022); spin.add(glove);
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.03, 4, 8), new THREE.MeshStandardMaterial({ color: '#23262b', roughness: 0.9 }));
      thumb.position.set(sx * 0.135, 0.028, -0.03); thumb.rotation.z = sx * 1.1; spin.add(thumb);
    }
    // buttons and rotaries
    const btnCols = ['#ff5a1f', '#3ddc84', '#2f8fff', '#f5c400', '#e63946', '#ffffff'];
    for (let k = 0; k < 6; k++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), new THREE.MeshStandardMaterial({ color: btnCols[k], roughness: 0.4, emissive: btnCols[k], emissiveIntensity: 0.15 }));
      b.rotation.x = Math.PI / 2;
      const sx = k < 3 ? 1 : -1, row = k % 3;
      b.position.set(sx * 0.105, 0.04 - row * 0.032, -0.02); spin.add(b);
    }
    for (const sx of [1, -1]) {
      const rot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 16), new THREE.MeshStandardMaterial({ color: '#c0c4c9', metalness: 0.9, roughness: 0.25 }));
      rot.rotation.x = Math.PI / 2; rot.position.set(sx * 0.055, -0.052, -0.02); spin.add(rot);
    }
    // display (canvas texture)
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.075), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    scr.position.set(0, 0.012, -0.0205); scr.rotation.y = Math.PI; spin.add(scr);
    display = { canvas: cv, ctx: cv.getContext('2d'), tex };
    wheelRig.userData.spin = spin;
  }

  return { root, body, wheels, helmet: [helmet, visor], wheelRig, display };
}

// --- draw the steering-wheel screen
export function drawDisplay(dsp, st) {
  const g = dsp.ctx, W = 512, H = 256;
  g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H);
  // rev lights: 15 LEDs (5 green, 5 red, 5 blue)
  const n = 15, lo = 9000, hi = 12100;
  const lit = Math.max(0, Math.min(n, Math.round((st.rpm - lo) / (hi - lo) * n)));
  const flash = st.rpm >= 12150 && (Math.floor(performance.now() / 70) % 2 === 0);
  for (let k = 0; k < n; k++) {
    const x = 26 + k * 31.5, on = flash || k < lit;
    const col = k < 5 ? '#29e05a' : k < 10 ? '#ff2a2a' : '#3a7bff';
    g.fillStyle = on ? (flash ? '#3a7bff' : col) : '#1a1d22';
    g.beginPath(); g.arc(x, 20, 11, 0, Math.PI * 2); g.fill();
  }
  // panels
  g.fillStyle = '#10141a'; g.fillRect(8, 44, W - 16, H - 52);
  g.textBaseline = 'middle'; g.textAlign = 'center';
  // gear
  g.fillStyle = st.limiter ? '#3a7bff' : '#ffffff';
  g.font = 'bold 150px ui-monospace, Menlo, Consolas, monospace';
  g.fillText(st.gear, W / 2, 140);
  // speed
  g.textAlign = 'left'; g.fillStyle = '#e8eaee';
  g.font = 'bold 60px ui-monospace, Menlo, Consolas, monospace';
  g.fillText(String(Math.round(st.kmh)).padStart(3, ' '), 22, 110);
  g.font = 'bold 22px system-ui, sans-serif'; g.fillStyle = '#8a93a2'; g.fillText('KM/H', 26, 150);
  g.fillText(`${Math.round(st.rpm / 100) * 100} RPM`, 26, 180);
  // delta
  g.textAlign = 'right';
  if (st.delta == null) { g.fillStyle = '#8a93a2'; g.font = 'bold 40px ui-monospace, monospace'; g.fillText('--.---', W - 22, 110); }
  else {
    g.fillStyle = st.delta <= 0 ? '#29e05a' : '#ff3b3b';
    g.font = 'bold 50px ui-monospace, Menlo, Consolas, monospace';
    g.fillText((st.delta <= 0 ? '-' : '+') + Math.abs(st.delta).toFixed(3), W - 22, 110);
  }
  g.font = 'bold 22px system-ui, sans-serif'; g.fillStyle = '#8a93a2'; g.fillText('DELTA', W - 26, 150);
  g.fillText(st.lapText, W - 26, 180);
  // bottom tags
  g.textAlign = 'center'; g.font = 'bold 22px system-ui, sans-serif';
  const tags = [['ABS', st.abs], ['TC', st.tc], [st.auto ? 'AUTO' : 'MAN', true]];
  tags.forEach(([t, on], k) => {
    const x = W / 2 - 120 + k * 120;
    g.fillStyle = on ? '#1e3a5f' : '#1a1d22'; g.fillRect(x - 48, 214, 96, 30);
    g.fillStyle = on ? '#cfe3ff' : '#4a515c'; g.fillText(t, x, 230);
  });
  if (st.invalid) { g.fillStyle = '#ff3b3b'; g.fillRect(8, 44, W - 16, 8); }
  dsp.tex.needsUpdate = true;
}
