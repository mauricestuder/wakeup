// The picture: renderer, glow, quality. q 0: phone, 1: normal, 2: beautiful
import * as THREE from 'three';
import { EffectComposer } from '../vendor/post/EffectComposer.js'; import { RenderPass } from '../vendor/post/RenderPass.js'; import { UnrealBloomPass } from '../vendor/post/UnrealBloomPass.js'; import { ShaderPass } from '../vendor/post/ShaderPass.js';
export const coarse = matchMedia('(pointer:coarse)').matches;
const FINISH = {
  uniforms: { tDiffuse: { value: null }, hit: { value: 0 }, dark: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, t: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float hit, dark, t; uniform vec3 tint; varying vec2 v;
    vec3 film(vec3 x){ x *= .82; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main(){ vec2 d = v - .5; float r = dot(d, d); vec3 c; if (hit > .01) { float k = hit * .012; c = vec3(texture2D(tDiffuse, v - d * k).r, texture2D(tDiffuse, v).g, texture2D(tDiffuse, v + d * k).b); } else c = texture2D(tDiffuse, v).rgb;
      c *= tint * (1. - dark); c = film(c); c = mix(c, c * c * (3. - 2. * c), .22); c *= 1. - r * .75; c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(gl_FragCoord.xy + t, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .016; gl_FragColor = vec4(c, 1.); }`,
};
export class View {
  constructor(canvas, q) {
    this.q = q; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: q === 0, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = q > 1 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 400);
    if (q) { this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q > 1 ? 4 : 2 })); this.comp.addPass(new RenderPass(this.scene, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .38, .6, .95); this.comp.addPass(this.bloom); this.fin = new ShaderPass(FINISH); this.comp.addPass(this.fin); r.toneMapping = THREE.NoToneMapping; } else { r.toneMapping = THREE.ACESFilmicToneMapping; }
    this.rim = { rc1: { value: new THREE.Color() }, rd1: { value: new THREE.Vector3(0, 1, 0) }, rc2: { value: new THREE.Color(0, 0, 0) }, rd2: { value: new THREE.Vector3(0, 1, 0) } }; this.exposure = 1; this.scale = 1; this.size(); addEventListener('resize', () => this.size());
  }
  size() { const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, [1.25, 1.5, 2][this.q]) * this.scale; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); if (this.comp) { this.comp.setPixelRatio(pr); this.comp.setSize(w, h); } this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  // the glow of a hit: 0 to 1
  draw(t = 0, o = {}) { if (this.before) this.before(); this.r.toneMappingExposure = this.exposure; if (!this.comp) { this.r.render(this.scene, this.cam); return; } const u = this.fin.uniforms; u.hit.value = o.hit || 0; u.dark.value = o.dark || 0; u.t.value = t % 10; u.tint.value.setScalar(this.exposure); this.comp.render(); }
}
