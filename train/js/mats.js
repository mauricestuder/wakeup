// Materials. The Blender models carry their colours per vertex; the alpha channel means "metallic" for solid and "bends in the wind" for plant.
import * as THREE from 'three';
import { pixel } from './look.js';
export const time = { value: 0 }, wind = { value: 1 };
// snow lies on all that looks up, but not inside the wagons and not on things to pick up
export const snow = { value: 0 };
const snowy = (s) => { s.uniforms.uSnow = snow; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow;').replace('#include <color_fragment>', `#include <color_fragment>
  if (uSnow > 0.) { vec3 wp = cameraPosition - vViewPosition * mat3(viewMatrix), up = normalize(vNormal) * mat3(viewMatrix); float k = smoothstep(.5, .7, up.y); if (abs(wp.z) < 1.75 && wp.y > -.1 && wp.y < 3.98 || wp.z > 1.8 && wp.z < 3.6 && wp.y > -.24 && wp.y < 1.3) k = 0.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82, .9, .98), k * uSnow); }`); };
const cache = new Map();
// own: 'train' / 'burnt' parts of the train, 'track' rails, 'prop' land, 'thing' everything that matters (it gets a dark line), 'flat' the same as a thin layer, '' land that is seen from the side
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
        float t = floor(uT * 3.) / 3., a = sin(t * 1.7 + wp.x * .35 + wp.z * .5) + .5 * sin(t * 3.9 + wp.x * 1.3); transformed.x += a * color.a * .09 * uW; transformed.z += a * color.a * .04 * uW; }`); };
  } else { m = new THREE.MeshLambertMaterial({ vertexColors: true }); if (n === 'solid') m.onBeforeCompile = snowy; if (own === 'burnt') m.color.set('#c6b2b6'); }
  m.name = n; pixel(m, '', own); cache.set(k, m); return m;
}
