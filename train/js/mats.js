// Materials. The Blender models carry their colours per vertex; the alpha channel means "metallic" for solid and "bends in the wind" for plant.
import * as THREE from 'three';
import { look, pixel } from './look.js';
export const time = { value: 0 }, wind = { value: 1 };
let low = false; export const setLow = (v) => { low = v; };
const cache = new Map();
export function mat(n, own = '') {
  const k = n + own; if (cache.has(k)) return cache.get(k); let m;
  if (n === 'glow') m = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7) });
  else if (n === 'glass') m = new THREE.MeshStandardMaterial({ color: '#cfe8f0', transparent: true, opacity: .22, roughness: .1, depthWrite: false });
  else if (n === 'plant') {
    m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.uniforms.uW = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uW;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 wp = vec4(transformed, 1.); 
        #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
        #endif
        float a = sin(uT * 1.7 + wp.x * .35 + wp.z * .5) + .5 * sin(uT * 3.9 + wp.x * 1.3); transformed.x += a * color.a * .09 * uW; transformed.z += a * color.a * .04 * uW; }`); };
  } else if (low || look.pixel) m = new THREE.MeshLambertMaterial({ vertexColors: true });
  else {
    m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vColor.a * .62; roughnessFactor = mix(.88, .34, vColor.a);'); };
  }
  m.name = n; pixel(m); cache.set(k, m); return m;
}
