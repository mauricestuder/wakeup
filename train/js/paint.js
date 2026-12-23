// The paintings on the outside of the wagons (art.js). Every cell of a painting is a whole number of game pixels, so it is as sharp as if drawn by hand.
import * as THREE from 'three';
import { INK, ART } from './art.js';
import { pixel, look } from './look.js';

const plane = new THREE.PlaneGeometry(1, 1), cache = new Map();
function make(R, strip, burnt) {
  const w = R[0].length, h = R.length, d = new Uint8Array(w * h * 4); R.forEach((r, y) => [...r].forEach((c, x) => { if (c !== ' ') { const n = parseInt(INK[c].slice(1), 16); d.set([n >> 16, n >> 8 & 255, n & 255, 255], (y * w + x) * 4); } }));
  const t = new THREE.DataTexture(d, w, h); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; const m = new THREE.MeshLambertMaterial({ color: burnt ? '#7a6a70' : '#ffffff' }), n = { value: 1 }; m.userData.n = n; m.name = 'paint';
  m.onBeforeCompile = (s) => {
    s.uniforms.uArt = { value: t }; s.uniforms.uN = n; s.uniforms.uStrip = { value: strip ? 1 : 0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying vec2 vAt;').replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec3 p = (modelViewMatrix * vec4(0., 0., 0., 1.)).xyz + uD; vAt = floor((vec2(projectionMatrix[0][0] * p.x / uWd, projectionMatrix[1][1] * p.y / -p.z + uAy) + 1.) * uPix + .01); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec2 vAt; uniform sampler2D uArt; uniform float uN, uStrip, uSs;').replace('#include <map_fragment>', `
      ivec2 z = textureSize(uArt, 0); vec2 q = floor((floor(gl_FragCoord.xy / uSs) - vAt + floor(vec2(z) * uN * .5)) / uN); if (uStrip > .5) q.x = mod(q.x, float(z.x));
      if (q.x < 0. || q.y < 0. || q.x >= float(z.x) || q.y >= float(z.y)) discard; vec4 ink = texelFetch(uArt, ivec2(int(q.x), z.y - 1 - int(q.y)), 0); if (ink.a < .5) discard; diffuseColor.rgb *= ink.rgb;`);
  };
  return pixel(m, 'paint', 'train');
}
const paint = (k, i, q, burnt) => { const id = [k, i, q, burnt].join(); if (!cache.has(id)) cache.set(id, make(ART[k][i][4 + q], !ART[k][i][2], burnt)); return cache.get(id); };
// puts the paintings of a wagon on its front wall
export function hang(k, wall) { return (ART[k] || []).map(([x, y], i) => { const m = new THREE.Mesh(plane, paint(k, i, 0, 0)); m.position.set(x, y, 1.556); m.userData = { k, i, burnt: 0 }; wall.add(m); return m; }); }
export const burn = (L, burnt) => { for (const m of L) m.userData.burnt = burnt ? 1 : 0; };
// the biggest size that fits, in whole pixels. Small walls of few pixels get the small version of a picture
export function fit(L, c, w) {
  for (const m of L) {
    const { k, i, burnt } = m.userData, [, , w, h, ...R] = ART[k][i]; let q = 0, n = 1, best = 0;
    R.forEach((r, j) => { const c = Math.min(Math.floor(h / (r.length * look.px)), w ? Math.floor(w / (r[0].length * look.px)) : 99); if (c * r.length > best) { best = c * r.length; q = j; n = c; } });
    m.position.x = (Math.floor((c + ART[k][i][0]) / look.px) + (w % 2 ? 0 : .5)) * look.px - c;      // its middle is never on the edge between two pixels
    m.material = paint(k, i, q, burnt); m.material.userData.n.value = n; m.scale.set(w ? (R[q][0].length * n + 4) * look.px : 6.9, (R[q].length * n + 4) * look.px * 1.1, 1);
  }
}
