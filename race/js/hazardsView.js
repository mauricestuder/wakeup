// Meshes for oil slicks and nitro pads. Each one is a small grid that follows
// the road surface, so it sits flat on hills and crests.
import * as THREE from '../vendor/three.module.min.js';

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Dark glossy puddle with a faint rainbow sheen and a ragged edge.
function oilTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.translate(w / 2, h / 2);
    const blob = (r, n, wob) => {
      g.beginPath();
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * Math.PI * 2;
        const rr = r * (1 + wob * (Math.sin(a * 3 + 1) * 0.5 + Math.sin(a * 5 + 2) * 0.3 + Math.sin(a * 7) * 0.2));
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 1.15);
      }
      g.closePath();
    };
    g.fillStyle = 'rgba(6,6,10,0.92)'; blob(98, 64, 0.18); g.fill();
    for (const [x, y, r] of [[-88, 70, 18], [92, -64, 14], [70, 96, 10], [-60, -100, 12]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const sheen = g.createLinearGradient(-90, -90, 90, 90);
    sheen.addColorStop(0, 'rgba(120,60,200,0.35)'); sheen.addColorStop(0.35, 'rgba(40,160,200,0.3)');
    sheen.addColorStop(0.65, 'rgba(200,180,60,0.25)'); sheen.addColorStop(1, 'rgba(200,60,120,0.3)');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = sheen; blob(60, 48, 0.25); g.fill();
  });
}

// Glowing cyan chevrons pointing in the direction of travel (+v).
function nitroTexture() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = 'rgba(0,90,150,0.6)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#5fe8ff'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = '#00c8ff'; g.shadowBlur = 12;
    for (const y of [h * 0.3, h * 0.8]) {
      g.beginPath(); g.moveTo(w * 0.18, y + 16); g.lineTo(w * 0.5, y - 16); g.lineTo(w * 0.82, y + 16); g.stroke();
    }
  });
}

// A grid of (nu × nv) vertices across (lat) and along (s) the road.
function patch(track, h, nu = 4, nv = 6) {
  const pos = [], uv = [], idx = [], p = {};
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    track.pointAt(h.s + (v - 0.5) * h.len, h.lat + (u - 0.5) * h.wid, p);
    pos.push(p.x, p.y + 0.06, p.z); uv.push(u, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

export function buildHazards(scene, track, hazards) {
  const group = new THREE.Group();
  const oilMat = new THREE.MeshStandardMaterial({ map: oilTexture(), transparent: true, roughness: 0.08, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2 });
  const nitroTex = nitroTexture();
  nitroTex.wrapS = nitroTex.wrapT = THREE.RepeatWrapping;
  nitroTex.repeat.set(1, 2);
  const nitroMat = new THREE.MeshBasicMaterial({ map: nitroTex, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2 });
  for (const h of hazards) {
    const m = new THREE.Mesh(patch(track, h), h.type === 'oil' ? oilMat : nitroMat);
    m.renderOrder = 1;
    group.add(m);
  }
  scene.add(group);
  let t = 0;
  return {
    update(dt) {
      t += dt;
      nitroTex.offset.y = -t * 1.6; // chevrons rush forward
      nitroMat.opacity = 0.8 + Math.sin(t * 8) * 0.2;
    },
    dispose() {
      scene.remove(group);
      for (const m of group.children) m.geometry.dispose();
      oilMat.map.dispose(); oilMat.dispose(); nitroTex.dispose(); nitroMat.dispose();
    },
  };
}
