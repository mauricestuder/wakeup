// The pixel look: the 3D scene is drawn very small, lit in three steps, outlined, and every pixel gets a colour from one fixed palette.
// To look drawn and not filtered: no pixel is ever a mix of two things, everything moves in whole pixels, single stray pixels are cleaned away,
// and people move with 24 pictures a second (pose.js).
// The train is drawn like one flat picture: moving the camera shifts it by whole pixels and never shows it from another side, so its walls never
// flicker (TRAIN). The rails are part of that picture (TRACK). Everything else, from people to trees and houses, is drawn like a stamp: always as if the
// camera stood right in front of it (ACTOR, SPRITE). So nothing changes its form while it moves past.
// People and small things are layers (FLAT): in depth they are as thin as paper, so one is always fully in front of the other and nothing cuts through
// a body. Who is in front is decided by LANES in data.js.
// Dark lines have one rule: the train, people, attackers and things to pick up always have one all around, the land never has.
// All materials go through pixel(). They write the colour to the first picture and the surface direction to the second one, which the outlines need.
import * as THREE from 'three';

// clean: flat colours. big: the same with bigger pixels. dots: colours are mixed with patterns of dots
export const STYLES = ['clean', 'big', 'dots'];
export const look = { style: 'clean', px: .06, w: 427 };      // px: how big a game pixel is at the train, in metres
const SNAP = `
  #if defined(TRAIN) || defined(TRACK)
  { vec3 p = mvPosition.xyz + uD;
  #ifdef TRACK
  p.x += uG;
  #endif
  float w = -p.z, d = gl_Position.z / gl_Position.w; gl_Position = vec4(projectionMatrix[0][0] * p.x / uWd * w, projectionMatrix[1][1] * p.y + uAy * w, d * w, w); }
  #elif defined(ACTOR) || defined(SPRITE)
  { vec4 a = vec4(0., 0., 0., 1.);
  #ifdef USE_INSTANCING
  a = instanceMatrix * a;
  #endif
  vec3 o = (modelViewMatrix * a).xyz, r = uE + viewMatrix[2].xyz * (modelMatrix * a).z, p = mvPosition.xyz - o + r; vec2 P = vec2(projectionMatrix[0][0], projectionMatrix[1][1]); float w = -p.z, d = gl_Position.z / gl_Position.w;
  #ifdef FLAT
  { float e = mvPosition.z - dot(viewMatrix[2].xyz, mvPosition.xyz - o) * viewMatrix[2].z * .95; d = -projectionMatrix[2][2] - projectionMatrix[3][2] / e; }
  #endif
    if (o.z < -1.) gl_Position = vec4((P * p.xy / w + P * r.xy / r.z + floor(P * o.xy / -o.z * uPix + .5) / uPix) * w, d * w, w); }
  #elif !defined(NOSNAP)
  { vec4 so = vec4(0., 0., 0., 1.);
  #ifdef USE_INSTANCING
  so = instanceMatrix * so;
  #endif
  so = projectionMatrix * modelViewMatrix * so; if (so.w > 1.) { vec2 sp = so.xy / so.w * uPix; gl_Position.xy += (floor(sp + .5) - sp) / uPix * gl_Position.w; } }
  #endif`;
const PAL = 'be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db 2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 68386c b55088 f6757a e8b796 c28569 a8ca58 75a743'.split(' ');
const U = { uFull: { value: 1 }, uNight: { value: 0 }, uPix: { value: new THREE.Vector2(200, 112) }, uD: { value: new THREE.Vector3() }, uE: { value: new THREE.Vector3() }, uWd: { value: 23 }, uAy: { value: 0 }, uG: { value: 0 }, uSs: { value: 2 } };
// second picture: rgb = direction, a = 1 land, .5 plant, 1.5 train and things, 2 somebody. Smoke fades rgb, so nothing is outlined behind it
const OUT = 'layout(location = 1) out highp vec4 gN;\n';
export function pixel(m, kind = '', mode = '') {
  const old = m.onBeforeCompile, k = kind || m.name || m.type; m.fog = false; const def = { train: 'TRAIN', burnt: 'TRAIN', track: 'TRACK', prop: 'SPRITE', thing: 'SPRITE', flat: 'SPRITE' }[mode]; if (def) m.defines = { ...m.defines, [def]: '' }; if (mode === 'flat' || kind === 'actor') m.defines = { ...m.defines, FLAT: '' }; if (kind === 'actor') m.defines = { ...m.defines, ACTOR: '' }; if (['ground', 'far', 'water'].includes(kind)) m.defines = { ...m.defines, NOSNAP: '' };
  if (m.isShaderMaterial) { m.uniforms.uPix = U.uPix; m.fragmentShader = OUT + m.fragmentShader.replace(/\}\s*$/, k === 'sky' ? ' gN = vec4(0.); }' : ' gN = vec4(0., 0., 0., gl_FragColor.a); }'); return m; }
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r); Object.assign(s.uniforms, U); s.vertexShader = 'uniform vec2 uPix; uniform vec3 uD, uE; uniform float uWd, uAy, uG;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + SNAP); let f = s.fragmentShader; const clear = m.transparent, basic = m.isMeshBasicMaterial;
    if (!basic) f = f.replace('#include <opaque_fragment>', `{ vec3 al = diffuseColor.rgb, li = min((reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(al, vec3(.0005)), vec3(uFull * 2.2)); float t = dot(li, vec3(.2126, .7152, .0722)) / uFull;
      float r = t < .36 ? .48 : t < .72 ? .82 : 1.22; vec3 c = al * r * mix(vec3(.75, .85, 1.25), vec3(1.08, 1.02, .92), smoothstep(.3, .8, t)); c *= mix(vec3(1.), vec3(.5, .66, 1.1), uNight);
      #ifdef ACTOR
      c *= 1.3;
      #elif defined(USE_COLOR_ALPHA)
      ${k === 'solid' ? 'c *= 1. + .55 * step(.4, vColor.a) * step(.93, dot(normalize(vNormal), normalize(vec3(.1, .75, .65))));' : ''}
      #endif
      ${k === 'paint' ? 'c = al * (t < .36 ? .68 : t < .72 ? .86 : 1.08) * mix(vec3(1.), vec3(.66, .66, .8), uNight);' : ''}
      outgoingLight = c + al * max(vec3(0.), li - uFull * 1.1) * .25 + totalEmissiveRadiance; }\n#include <opaque_fragment>`);
    const n = basic ? 'vec3(0., 0., 1.)' : 'normalize(vNormal)', a = k === 'actor' ? '2.' : k === 'text' ? '.9' : ['train', 'burnt', 'thing', 'flat'].includes(mode) ? '1.5' : k === 'plant' ? '.5' : '1.';
    s.fragmentShader = 'uniform float uFull, uNight;\n' + OUT + f.replace(/\}\s*$/, clear ? ' gN = vec4(0., 0., 0., gl_FragColor.a); }' : ` gN = vec4(${n}, ${a}); }`);
  };
  m.customProgramCacheKey = () => 'pixel-' + k + m.transparent + mode; return m;
}

const V = new THREE.Vector3();
export class PixelView {
  constructor(R, scene, cam) {
    Object.assign(this, { R, scene, cam, ss: 2, w: 0 }); R.toneMapping = THREE.NoToneMapping;
    const hex = (h) => `vec3(${[0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4))})`;
    this.u = { tC: { value: null }, tN: { value: null }, tD: { value: null }, uR: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uHz: { value: new THREE.Color() }, uS: { value: 2 }, uDot: { value: 0 }, uKey: { value: 0 } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
      uniform sampler2D tC, tN, tD; uniform vec2 uR, uC; uniform vec3 uHz; uniform int uS; uniform float uDot, uKey;
      vec3 srgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      // one of the small samples stands for the whole pixel: the one nearest to the camera, so that thin things stay whole
      ivec2 at(ivec2 p){ p = clamp(p, ivec2(0), ivec2(uR) - 1) * uS; ivec2 b = p; float m = 2.; for (int i = 0; i < uS * uS; i++) { ivec2 q = p + ivec2(i % uS, i / uS); float d = texelFetch(tD, q, 0).x; if (d < m - 1e-5) { m = d; b = q; } } return b; }
      float iz(ivec2 p){ float d = texelFetch(tD, at(p), 0).x; return (uC.y - d * (uC.y - uC.x)) / (uC.x * uC.y); }
      int kind(float a){ return a > 1.75 ? 2 : a > 1.25 ? 1 : 0; }
      vec4 nn(ivec2 p){ return texelFetch(tN, at(p), 0); }
      float bayer(ivec2 p){ int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[(p.x & 3) + (p.y & 3) * 4]) + .5) / 16. - .5; }
      void main(){
        ivec2 p = ivec2(gl_FragCoord.xy); vec3 c = vec3(0.); bool text = abs(nn(p).a - .9) < .05; if (uDot < .5 && !text) c = srgb(texelFetch(tC, at(p), 0).rgb); else { for (int i = 0; i < uS * uS; i++) c += srgb(texelFetch(tC, p * uS + ivec2(i % uS, i / uS), 0).rgb); c /= float(uS * uS); }
        float z = iz(p), d = 1. / z, o = 0., cr = 0., who = 0.; vec4 n = nn(p); float see = min(1., length(n.rgb)); bool sky = texelFetch(tD, at(p), 0).x > .9999;
        if (!sky) c = mix(c, uHz, smoothstep(50., 240., d) * .55 * see);
        // the line lies outside of the thing, whatever is behind it: grass, a house or the sky
        ivec2 e[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1)); float q[4]; int me = kind(n.a); for (int i = 0; i < 4; i++) { q[i] = iz(p + e[i]); vec4 v = nn(p + e[i]); int you = kind(v.a); if (you > me && q[i] > z * .97) who = max(who, length(v.rgb)); if (you != me) q[i] = z; else cr = max(cr, 1. - dot(n.rgb, v.rgb) / max(.05, length(n.rgb) * length(v.rgb))); }
        // softer lines inside of it, on the far side of an edge, none in thin gaps between planks
        if (me > 0) { float ex = q[0] + q[1] - 2. * z - 2. * max(0., min(q[0], q[1]) - z), ey = q[2] + q[3] - 2. * z - 2. * max(0., min(q[2], q[3]) - z); o = smoothstep(.015, .045, max(ex, ey) / z); c *= 1. - .62 * max(o, smoothstep(.3, .7, cr) * .3) * see * (me > 1 ? .35 : 1.); }
        if (who > .5) c = vec3(.094, .078, .145);
        c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.12); c += bayer(p) * .05 * uDot;
        vec3 pal[${PAL.length}] = vec3[${PAL.length}](${PAL.map(hex).join(',')}); float bd = 9.; vec3 b = c; for (int i = 0; i < ${PAL.length}; i++) { vec3 v = pal[i] - c; float s = dot(v * v, vec3(.7, 1.2, .6)) + abs(dot(v, vec3(.3, .6, .1))) * .05; if (s < bd) { bd = s; b = pal[i]; } }
        gl_FragColor = vec4(b, n.a > .2 && n.a < 1.6 && !text ? 1. : 0.); if (uKey > .5 && sky && who < .5) gl_FragColor = vec4(1., 0., 1., 0.); }` }));
    // a pixel that is alone among others takes their colour. Snow, sparks, stars and faces stay
    this.m2 = new THREE.Mesh(this.m.geometry, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u2 = { t: { value: null }, uDot: this.u.uDot }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
      uniform sampler2D t; uniform float uDot; bool eq(vec3 a, vec3 b){ return all(lessThan(abs(a - b), vec3(.004))); }
      void main(){ ivec2 p = ivec2(gl_FragCoord.xy), z = textureSize(t, 0) - 1; vec4 c = texelFetch(t, p, 0); vec3 r = c.rgb; if (uDot < .5 && c.a > .5) { vec3 q[4]; ivec2 e[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1)); bool same = false; for (int i = 0; i < 4; i++) { q[i] = texelFetch(t, clamp(p + e[i], ivec2(0), z), 0).rgb; same = same || eq(q[i], c.rgb); }
        if (!same) for (int i = 0; i < 4; i++) { int n = 0; for (int j = 0; j < 4; j++) if (eq(q[i], q[j])) n++; if (n > 2) r = q[i]; } } gl_FragColor = vec4(r, 1.); }` })); this.m2.frustumCulled = false; this.s2 = new THREE.Scene(); this.s2.add(this.m2);
    this.m.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.m); this.c = new THREE.Camera();
  }
  // whole screen pixels per game pixel, so that every block is equally big
  size(W, H, dpr) {
    const el = this.R.domElement, f = Math.max(1, Math.round(H * dpr / ((W / H < .8 ? 380 : 225) * (look.style === 'big' ? .68 : 1)))), w = Math.ceil(W * dpr / f), h = Math.ceil(H * dpr / f); this.R.setPixelRatio(1); this.R.setSize(w, h, false); el.style.width = w * f / dpr + 'px'; el.style.height = h * f / dpr + 'px';
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();      // of the pixels, not of the window: else a step of one pixel is not quite one pixel
    this.w = w; this.h = h; U.uPix.value.set(w / 2, h / 2); U.uSs.value = this.ss; look.w = w; this.u.uDot.value = look.style === 'dots' ? 1 : 0; this.rt?.dispose(); this.r2?.dispose(); this.r2 = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); this.u2.t.value = this.r2.texture; const k = this.ss; this.rt = new THREE.WebGLMultipleRenderTargets(w * k, h * k, 2, { type: this.plain ? THREE.UnsignedByteType : THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w * k, h * k, THREE.UnsignedIntType) });
    this.u.tC.value = this.rt.texture[0]; this.u.tN.value = this.rt.texture[1]; this.u.tD.value = this.rt.depthTexture; this.u.uR.value.set(w, h); this.u.uS.value = k; if (this.plain === undefined) { this.R.setRenderTarget(this.rt); const g = this.R.getContext(); this.plain = g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE; this.R.setRenderTarget(null); if (this.plain) return this.size(W, H, dpr); } return h * k;      // old devices cannot draw into fine colours: then simple ones
  }
  // a small picture of o (the train) alone, seen from the side and in the same style. x0, y0: its lower left corner in metres, px: metres per pixel
  mini(o, x0, y0, w, h, px) {
    const { R, u, u2 } = this, k = this.ss, home = o.parent, D = 23, Y = 5.6, N = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, keep = [U.uFull.value, U.uNight.value, U.uPix.value.clone()], was = Object.fromEntries(Object.entries(u).map(([q, v]) => [q, v.value])), t = u2.t.value; let L = this.studio;
    if (!L) { L = this.studio = new THREE.Scene(); const s = new THREE.DirectionalLight('#fff0d8', 3), a = new THREE.HemisphereLight('#cfe0ff', '#6a5a4a', 1.5); s.position.set(3, 8, 9); L.add(s, a); }
    const cam = new THREE.PerspectiveCamera(2 * Math.atan(h * px / 2 / D) * 180 / Math.PI, w / h, 5, 60); cam.position.set(x0 + w * px / 2, Y, D); cam.updateMatrixWorld();
    const rt = new THREE.WebGLMultipleRenderTargets(w * k, h * k, 2, { ...N, type: this.plain ? THREE.UnsignedByteType : THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(w * k, h * k, THREE.UnsignedIntType) }), a = new THREE.WebGLRenderTarget(w, h, { ...N, depthBuffer: false }), b = a.clone();
    U.uFull.value = (3 * .75 + 1.5 * .8) / Math.PI; U.uNight.value = 0; U.uPix.value.set(w / 2, h / 2); U.uD.value.set(0, 0, 0); U.uWd.value = D; U.uAy.value = (Y - y0) / (h * px / 2) - 1; Object.entries({ tC: rt.texture[0], tN: rt.texture[1], tD: rt.depthTexture, uR: new THREE.Vector2(w, h), uC: new THREE.Vector2(5, 60), uDot: 0, uKey: 1 }).forEach(([q, v]) => { u[q].value = v; }); u2.t.value = a.texture;
    L.add(o); R.setRenderTarget(rt); R.clear(); R.render(L, cam); R.setRenderTarget(a); R.render(this.s, this.c); R.setRenderTarget(b); R.render(this.s2, this.c); const d = new Uint8Array(w * h * 4); R.readRenderTargetPixels(b, 0, 0, w, h, d); R.setRenderTarget(null); home.add(o);
    for (const q in was) u[q].value = was[q]; u2.t.value = t; [U.uFull.value, U.uNight.value] = keep; U.uPix.value.copy(keep[2]); rt.dispose(); rt.depthTexture.dispose(); a.dispose(); b.dispose();
    const v = document.createElement('canvas'), g = v.getContext('2d'), I = g.createImageData(v.width = w, v.height = h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, j = (y * w + x) * 4; if (d[i] > 250 && d[i + 1] < 5 && d[i + 2] > 250) continue; I.data.set([d[i], d[i + 1], d[i + 2], 255], j); } g.putImageData(I, 0, 0); return v;
  }
  // the camera moves in whole pixels, so that the train does not shimmer
  render(world, dist, still = true) {
    const { R, scene, cam } = this, t = Math.tan(cam.fov * Math.PI / 360), REF = 5.6 + (cam.aspect < .8 ? 1.8 : 0), turn = (v) => v.applyQuaternion(cam.quaternion.clone().invert()), W = -turn(V.set(0, 2.5 - REF, -dist)).z, g = look.px = 2 * W * t / this.h, x = cam.position.x, y = cam.position.y, S = world.S, l = (c) => .2126 * c.r + .7152 * c.g + .0722 * c.b;
    U.uFull.value = (l(world.sun.color) * S.k * .85 + l(world.hemi.color) * S.amb) / Math.PI; U.uNight.value = Math.max(S.night ? 1 : 0, world.storm || 0); this.u.uC.value.set(cam.near, cam.far); this.u.uHz.value.copy(scene.fog.color).lerp(world.sky.material.uniforms.uA.value, world.id === 'hills' ? .45 : 0).convertLinearToSRGB();
    if (still) { cam.position.x = Math.round(x / g) * g; cam.position.y = Math.round(y / g) * g; }
    // as if the camera always stood at the same height: only the place on the screen changes
    const ref = turn(V.set(0, 2.5 - REF, -dist)).y / W; turn(V.set(0, 2.5 - cam.position.y, -dist)); U.uWd.value = W; U.uAy.value = (still ? Math.round(V.y / -V.z / t * this.h / 2) / (this.h / 2) : V.y / -V.z / t) - ref / t; turn(U.uD.value.set(0, cam.position.y - REF, 0)); turn(U.uE.value.set(0, 1.8 - REF, -dist)); { const d = world.g.position.x; U.uG.value = still ? Math.round(d / g) * g - d : 0; } R.setRenderTarget(this.rt); R.clear(); R.render(scene, cam); R.setRenderTarget(this.r2); R.render(this.s, this.c); R.setRenderTarget(null); R.render(this.s2, this.c); cam.position.x = x; cam.position.y = y;
  }
}
