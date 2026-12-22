// The pixel look: the 3D scene is drawn very small, lit in three steps, outlined, and every pixel gets a colour from one fixed palette.
// All materials go through pixel(). They write the colour to the first picture and the surface direction to the second one, which the outlines need.
import * as THREE from 'three';

export const look = { pixel: true };
const PAL = 'be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db 2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 68386c b55088 f6757a e8b796 c28569 a8ca58 75a743'.split(' ');
const U = { uFull: { value: 1 }, uNight: { value: 0 } };
// second picture: rgb = direction, a = 1 solid, .5 plant, 2 somebody. Smoke fades rgb, so nothing is outlined behind it
const OUT = 'layout(location = 1) out highp vec4 gN;\n';
export function pixel(m, kind = '') {
  if (!look.pixel) return m;
  const old = m.onBeforeCompile, k = kind || m.name || m.type; m.fog = false; if (kind === 'actor') m.defines = { ...m.defines, ACTOR: '' };
  if (m.isShaderMaterial) { m.fragmentShader = OUT + m.fragmentShader.replace(/\}\s*$/, k === 'sky' ? ' gN = vec4(0.); }' : ' gN = vec4(0., 0., 0., gl_FragColor.a); }'); return m; }
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r); Object.assign(s.uniforms, U); let f = s.fragmentShader; const clear = m.transparent, basic = m.isMeshBasicMaterial;
    if (!basic) f = f.replace('#include <opaque_fragment>', `{ vec3 al = diffuseColor.rgb, li = min((reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(al, vec3(.0005)), vec3(uFull * 2.2)); float t = dot(li, vec3(.2126, .7152, .0722)) / uFull;
      float r = t < .36 ? .48 : t < .72 ? .82 : 1.22; vec3 c = al * r * mix(vec3(.75, .85, 1.25), vec3(1.08, 1.02, .92), smoothstep(.3, .8, t)); c *= mix(vec3(1.), vec3(.5, .66, 1.1), uNight);
      #ifdef ACTOR
      c *= 1.3;
      #elif defined(USE_COLOR_ALPHA)
      ${k === 'solid' ? 'c *= 1. + .55 * step(.4, vColor.a) * step(.93, dot(normalize(vNormal), normalize(vec3(.1, .75, .65))));' : ''}
      #endif
      outgoingLight = c + al * max(vec3(0.), li - uFull * 1.1) * .25 + totalEmissiveRadiance; }\n#include <opaque_fragment>`);
    const n = basic ? 'vec3(0., 0., 1.)' : 'normalize(vNormal)', a = k === 'actor' ? '2.' : k === 'plant' ? '.5' : '1.';
    s.fragmentShader = 'uniform float uFull, uNight;\n' + OUT + f.replace(/\}\s*$/, clear ? ' gN = vec4(0., 0., 0., gl_FragColor.a); }' : ` gN = vec4(${n}, ${a}); }`);
  };
  m.customProgramCacheKey = () => 'pixel-' + k + m.transparent; return m;
}

export class PixelView {
  constructor(R, scene, cam) {
    Object.assign(this, { R, scene, cam, ss: 2, w: 0 }); R.toneMapping = THREE.NoToneMapping;
    const hex = (h) => `vec3(${[0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4))})`;
    this.u = { tC: { value: null }, tN: { value: null }, tD: { value: null }, uR: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uHz: { value: new THREE.Color() }, uS: { value: 2 } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
      uniform sampler2D tC, tN, tD; uniform vec2 uR, uC; uniform vec3 uHz; uniform int uS;
      vec3 srgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      ivec2 at(ivec2 p){ return clamp(p, ivec2(0), ivec2(uR) - 1) * uS; }
      float iz(ivec2 p){ float d = texelFetch(tD, at(p), 0).x; return (uC.y - d * (uC.y - uC.x)) / (uC.x * uC.y); }
      vec4 nn(ivec2 p){ return texelFetch(tN, at(p), 0); }
      float bayer(ivec2 p){ int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[(p.x & 3) + (p.y & 3) * 4]) + .5) / 16. - .5; }
      void main(){
        ivec2 p = ivec2(gl_FragCoord.xy); vec3 c = vec3(0.); for (int i = 0; i < uS * uS; i++) c += srgb(texelFetch(tC, p * uS + ivec2(i % uS, i / uS), 0).rgb); c /= float(uS * uS);
        float z = iz(p), d = 1. / z, o = 0., cr = 0., who = 0.; vec4 n = nn(p); float see = min(1., length(n.rgb)); bool sky = texelFetch(tD, at(p), 0).x > .9999;
        if (!sky) c = mix(c, uHz, smoothstep(50., 240., d) * .55 * see);
        ivec2 e[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1)); float q[4]; float pl = n.a; for (int i = 0; i < 4; i++) { q[i] = iz(p + e[i]); vec4 v = nn(p + e[i]); cr = max(cr, 1. - dot(n.rgb, v.rgb) / max(.05, length(n.rgb) * length(v.rgb))); if (q[i] > z * 1.02 && v.a < .8) pl = .5; if (v.a > 1.6 && n.a < 1.6 && q[i] > z * .97) who = max(who, length(v.rgb)); }
        // a line on the far side of an edge, none in thin gaps between planks
        float ex = q[0] + q[1] - 2. * z - 2. * max(0., min(q[0], q[1]) - z), ey = q[2] + q[3] - 2. * z - 2. * max(0., min(q[2], q[3]) - z); o = smoothstep(.015, .045, max(ex, ey) / z);
        float ln = max(o, smoothstep(.3, .7, cr) * .3) * smoothstep(75., 40., d) * see; c *= 1. - .62 * ln * (pl < .8 ? .25 : n.a > 1.6 ? .35 : 1.); c = mix(c, vec3(.094, .078, .145), who * .9);
        c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.12); c += bayer(p) * .05;
        vec3 pal[${PAL.length}] = vec3[${PAL.length}](${PAL.map(hex).join(',')}); float bd = 9.; vec3 b = c; for (int i = 0; i < ${PAL.length}; i++) { vec3 v = pal[i] - c; float s = dot(v * v, vec3(.7, 1.2, .6)) + abs(dot(v, vec3(.3, .6, .1))) * .05; if (s < bd) { bd = s; b = pal[i]; } }
        gl_FragColor = vec4(b, 1.); }` }));
    this.m.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.m); this.c = new THREE.Camera();
  }
  // whole screen pixels per game pixel, so that every block is equally big
  size(W, H, dpr) {
    const el = this.R.domElement, f = Math.max(1, Math.round(H * dpr / (W / H < .8 ? 380 : 225))), w = Math.ceil(W * dpr / f), h = Math.ceil(H * dpr / f); this.R.setPixelRatio(1); this.R.setSize(w, h, false); el.style.width = w * f / dpr + 'px'; el.style.height = h * f / dpr + 'px';
    this.w = w; this.h = h; this.rt?.dispose(); const k = this.ss; this.rt = new THREE.WebGLMultipleRenderTargets(w * k, h * k, 2, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w * k, h * k, THREE.UnsignedIntType) });
    this.u.tC.value = this.rt.texture[0]; this.u.tN.value = this.rt.texture[1]; this.u.tD.value = this.rt.depthTexture; this.u.uR.value.set(w, h); this.u.uS.value = k; if (this.ok === undefined) { this.R.setRenderTarget(this.rt); const g = this.R.getContext(); this.ok = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE; this.R.setRenderTarget(null); } return h * k;
  }
  // the camera moves in whole pixels, so that the train does not shimmer
  render(world, dist) {
    const { R, scene, cam } = this, g = 2 * dist * Math.tan(cam.fov * Math.PI / 360) / this.h, x = cam.position.x, y = cam.position.y, S = world.S, l = (c) => .2126 * c.r + .7152 * c.g + .0722 * c.b;
    U.uFull.value = (l(world.sun.color) * S.k * .85 + l(world.hemi.color) * S.amb) / Math.PI; U.uNight.value = S.night ? 1 : 0; this.u.uC.value.set(cam.near, cam.far); this.u.uHz.value.copy(scene.fog.color).lerp(world.sky.material.uniforms.uA.value, world.id === 'hills' ? .45 : 0).convertLinearToSRGB();
    cam.position.x = Math.round(x / g) * g; cam.position.y = Math.round(y / g) * g; R.setRenderTarget(this.rt); R.clear(); R.render(scene, cam); R.setRenderTarget(null); R.render(this.s, this.c); cam.position.x = x; cam.position.y = y;
  }
}
