// The look: every material, and the fog that opens around light.
import * as THREE from 'three';
import { noise3, clamp } from './noise.js';

export const U = {
  uT: { value: 0 }, uN: { value: null },
  uOpen: { value: 6 },                                   // so far the lantern keeps the fog away
  uLit: { value: 1 },                                    // strength of the flame, 0 to 1
  uDens: { value: .15 }, uClear: { value: 0 },           // density of the fog, and 1 when the great lamp shines over the Shore
  uFog: { value: new THREE.Color('#5f7d8a') }, uFogUp: { value: new THREE.Color('#33505f') }, uWarm: { value: new THREE.Color('#ffa84a') },
  uSpots: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 0, 1, 0)) },     // x, z, radius, strength: places with a lamp
  uFlame: { value: new THREE.Vector3(.25, -.2, -.6) },
};
export const FOG = `
uniform float uT,uOpen,uLit,uDens,uClear; uniform vec3 uFog,uFogUp,uWarm; uniform vec4 uSpots[7]; uniform sampler2D uN;
vec3 fogged(vec3 c, vec3 p, float maxd){
  vec3 d=p-cameraPosition; float L=min(length(d),maxd), far=max(0.,L-uOpen); vec3 v=normalize(d);
  float k=0.; for(int i=0;i<7;i++) k=max(k,uSpots[i].w*(1.-smoothstep(uSpots[i].z*.35,uSpots[i].z,distance(p.xz,uSpots[i].xy))));
  float dn=uDens*(1.-.6*k)+uClear*.05*smoothstep(-88.,-125.,min(p.z,cameraPosition.z+v.z*L));
  float n=texture2D(uN,(cameraPosition.xz+v.xz*min(L,45.))*.011+v.y*vec2(.13,.21)+vec2(uT*.006,-uT*.004)).b; dn*=.65+.7*n;
  float a=1.-exp(-pow(far*dn,1.25));
  vec3 f=mix(uFog,uFogUp,smoothstep(-.05,.75,v.y))*(.86+.28*n);
  f+=uWarm*uLit*(.34*exp(-far*.2)+.05*exp(-far*.05))*(1.-uClear*.7); f+=uWarm*k*.16;
  return mix(c,f,a);
}`;
export function makeNoise() {
  const S = 256, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4; let r = 0, a = .5;
    for (let f = 4; f <= 64; f *= 2) { r += a * noise3(u * f, v * f, f, f); a *= .55; }
    const g = noise3(u * 64, v * 64, 3, 64) * .6 + noise3(u * 128, v * 128, 5, 128) * .5;
    d[i] = clamp(.5 + r * .95) * 255; d[i + 1] = clamp(.5 + g * .7) * 255; let q = 0; for (let f = 4, k = .5; f <= 16; f *= 2) { q += k * noise3(u * f, v * f, f + .5, f); k *= .6; } d[i + 2] = clamp(.5 + q) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.uN.value = t;
}
const LOOK = {
  paint: { vary: .3, sc: .5, bump: .1 }, metal: { vary: .35, sc: 1.1, bump: .1, spec: .5 }, rock: { vary: .5, sc: .32, bump: .5 }, terrain: { vary: .55, sc: .16, bump: .45, world: 1, wet: 1 },
  wood: { vary: .32, sc: .55, bump: .1 }, cloth: { vary: .25, sc: 1.1, bump: .06 }, skin: { vary: .3, sc: 1.2, bump: .05, spec: .2 }, plant: { vary: .25, sc: 1, side: 2 }, glow: { glow: 1 }, glass: { alpha: .2, vary: .1, sc: 1 },
};
const cache = new Map();
// opt.glow: strength, opt.held: things in your hand, opt.key: a private copy, opt.fade: can become see-through
export function mat(name, opt = {}) {
  const key = name + JSON.stringify(opt); if (cache.has(key)) return cache.get(key);
  const L = LOOK[name] || LOOK.rock, f = (v) => (v ?? 0).toFixed(3), side = L.side ?? (name === 'cloth' ? 2 : 0);
  const m = L.glow ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true, side, transparent: !!L.alpha || !!opt.fade, opacity: L.alpha ?? 1, depthWrite: !L.alpha });
  const u = (m.userData.u = { uGlow: { value: opt.glow ?? 1 }, uFade: { value: 1 } }); m.name = name;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, u);
    s.vertexShader = 'uniform float uT; varying vec3 vP,vO,vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        mat4 wIm=modelMatrix*instanceMatrix;
      #else
        mat4 wIm=modelMatrix;
      #endif
      #ifdef USE_COLOR_ALPHA
        float w=color.a; if(w>.001){ float ph=wIm[3].x*.21+wIm[3].z*.17; float g=sin(uT*1.1+ph)+.5*sin(uT*2.7+ph*2.3+position.y); transformed.x+=w*(.35+.45*g); transformed.z+=w*.3*sin(uT*1.6+ph+position.x); }
      #endif
      vP=(wIm*vec4(transformed,1.)).xyz; vO=${L.world ? 'vP' : 'position+wIm[3].xyz*.37'}; vQ=${L.world ? 'mat3(wIm)*normal' : 'normal'};`);
    let q = s.fragmentShader;
    if (L.glow) q = q.replace('#include <opaque_fragment>', `outgoingLight=vColor.rgb*uGlow*(1.+.08*sin(uT*9.+vP.x*3.)+.05*sin(uT*23.));
      #include <opaque_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogged(gl_FragColor.rgb,vP,400.),${opt.held ? '0.' : '.8'});`);
    else {
      q = q.replace('#include <color_fragment>', `diffuseColor.rgb*=max(vColor.rgb,0.);
        { vec3 b=pow(abs(normalize(vQ+vec3(1e-5)))+.001,vec3(4.)); b/=b.x+b.y+b.z;
          #define TRI(p) (texture2D(uN,(p).zy).rgb*b.x+texture2D(uN,(p).xz).rgb*b.y+texture2D(uN,(p).xy).rgb*b.z)
          vec3 n1=TRI(vO*${f(L.sc)}), n2=TRI(vO*${f(L.sc * 4.3)}+.37); hN=(n1.b-.5)*2.+(n2.b-.5)*.8;
          diffuseColor.rgb*=1.+${f(L.vary)}*((n1.r-.5)*1.8+(n2.r-.5)*1.1+(n2.g-.5)*.9); }
        ${L.wet ? 'float wt=1.-smoothstep(.12,.55,vP.y+hN*.25); diffuseColor.rgb*=1.-.45*wt;' : ''}`)
        .replace('#include <normal_fragment_maps>', L.bump && !opt.held ? `{ vec3 sx=dFdx(vViewPosition), sy=dFdy(vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
          vec2 dh=vec2(dFdx(hN),dFdy(hN))*${f(L.bump)}*.3; float lim=length(dh)/(length(sx)+length(sy)+1e-5); dh*=1./(1.+lim*.6);
          vec3 nn=abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2); float nl=length(nn); if(nl>1e-10) normal=nn/nl; }` : '')
        .replace('#include <opaque_fragment>', `
          ${opt.held ? `{ vec3 l=uFlame+vViewPosition; float ld=length(l); outgoingLight=diffuseColor.rgb*(uFog*.35+uWarm*uLit*(.35+1.5*max(dot(normal,l/ld),0.))*min(1.6,.16/(ld*ld+.05))); }` : ''}
          ${L.spec || L.wet ? `{ vec3 e=normalize(vViewPosition), l=normalize(uFlame+vViewPosition); float sp=pow(max(dot(normal,normalize(e+l)),0.),28.)/(1.+.05*dot(vViewPosition,vViewPosition)); outgoingLight+=uWarm*uLit*sp*${L.wet ? 'wt*.7' : f(L.spec)}; }` : ''}
          #include <opaque_fragment>
          ${opt.held ? '' : 'gl_FragColor.rgb=fogged(gl_FragColor.rgb,vP,400.);'} ${opt.fade ? 'gl_FragColor.a*=uFade;' : ''}`);
    }
    s.fragmentShader = `uniform float uGlow,uFade; uniform vec3 uFlame; varying vec3 vP,vO,vQ; float hN=0.; ${FOG}\n` + q.replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => `${name}|${!!opt.held}|${!!opt.fade}`; cache.set(key, m); return m;
}
// a soft round light that shines through the fog, always turned to you
const spriteTex = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.62)'); g.addColorStop(.4, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (t = new THREE.CanvasTexture(c)); }; })();
export function halo(color, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); return s; }

export function makeSky(scene) {
  const m = new THREE.ShaderMaterial({ side: 1, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vP=position+cameraPosition; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: `varying vec3 vP; ${FOG}
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec3 v=normalize(vP-cameraPosition); float y=max(v.y,0.);
      vec3 c=mix(vec3(.23,.36,.42),vec3(.018,.045,.09),smoothstep(0.,.55,y)); c+=vec3(.5,.27,.13)*exp(-y*9.)*pow(max(0.,dot(normalize(v.xz),normalize(vec2(-.8,.6)))),3.)*.6;
      vec2 q=v.xz/(y+.12); float cl=texture2D(uN,q*.05+uT*.0012).r*.65+texture2D(uN,q*.13-uT*.001).r*.35; c=mix(c,vec3(.17,.24,.29),smoothstep(.46,.72,cl)*smoothstep(.02,.25,y)*.75);
      vec2 g=v.xz/(1.+y)*90., i=floor(g); float s=h2(i); c+=step(.985,s)*(1.-smoothstep(0.,.35,length(fract(g)-.5)))*(.5+.5*sin(uT*2.+s*900.))*smoothstep(.1,.4,y)*(1.-smoothstep(.42,.6,cl));
      float md=dot(v,normalize(vec3(.35,.42,.8))); c+=vec3(.75,.85,.9)*(smoothstep(.9988,.9992,md)*.9+pow(max(md,0.),220.)*.3);
      gl_FragColor=vec4(fogged(c,cameraPosition+v*130.,130.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), m); o.frustumCulled = false; o.renderOrder = -5; scene.add(o); return o;
}
// the sea. aD: how deep the water is there
export function makeSea(scene, height, SIZE) {
  const g = [], idx = [], D = [], step = 4, ok = new Map(); const X0 = SIZE.x0 - 120, X1 = SIZE.x1 + 120, Z0 = SIZE.z0, Z1 = SIZE.z1 + 160;
  const v = (x, z) => { const k = x * 1e4 + z; if (!ok.has(k)) { ok.set(k, D.length); g.push(x, 0, z); D.push(-height(x, z)); } return ok.get(k); };
  for (let z = Z0; z < Z1; z += step) for (let x = X0; x < X1; x += step) { if (Math.min(height(x, z), height(x + step, z), height(x, z + step), height(x + step, z + step)) > .3) continue; const a = v(x, z), b = v(x + step, z), c = v(x, z + step), d = v(x + step, z + step); idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); geo.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1)); geo.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'attribute float aD; varying float vD; varying vec3 vP; uniform float uT; void main(){ vD=aD; vP=position; float k=smoothstep(.3,2.5,aD); vP.y+=k*(.12*sin(position.x*.13+uT*.9)+.14*sin(position.z*.21-uT*1.1))+.05*sin(uT*.6+position.x*.05); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `varying float vD; varying vec3 vP; uniform vec3 uFlame; ${FOG}
    void main(){ vec2 p=vP.xz; vec2 a=p*.045+vec2(uT*.011,uT*.017), b=p*.11-vec2(uT*.019,uT*.009); float h=texture2D(uN,a).r+.5*texture2D(uN,b).r; float e=.035;
      vec3 n=normalize(vec3(h-texture2D(uN,a+vec2(e,0.)).r-.5*texture2D(uN,b+vec2(e,0.)).r,.55,h-texture2D(uN,a+vec2(0.,e)).r-.5*texture2D(uN,b+vec2(0.,e)).r));
      vec3 w=cameraPosition-vP; float dist=length(w); w/=dist; float fr=pow(1.-max(dot(n,w),0.),4.);
      vec3 c=mix(vec3(.012,.045,.055),uFog*.75,fr*.85); vec3 l=normalize(cameraPosition+vec3(0.,-.3,0.)-vP);
      c+=uWarm*uLit*(pow(max(dot(n,normalize(l+w)),0.),60.)*1.4/(1.+dist*dist*.02)+.05/(1.+dist*dist*.06)); c+=vec3(.6,.7,.75)*pow(max(dot(reflect(-w,n),normalize(vec3(.35,.42,.8))),0.),90.)*uClear;
      float d=vD+.05*sin(uT*.6+p.x*.05); float wv=sin(d*16.+uT*1.3+texture2D(uN,p*.03).r*7.); float fo=(1.-smoothstep(0.,.45,d))*smoothstep(.3,.95,wv*.5+.5)+(1.-smoothstep(.02,.13,d))*.8; fo*=smoothstep(.36,.62,texture2D(uN,p*.19+uT*.01).r+.12);
      c=mix(c,(uFog*.9+uWarm*uLit*.5/(1.+dist*dist*.05)),clamp(fo,0.,1.)*.8);
      gl_FragColor=vec4(fogged(c,vP,400.),clamp(smoothstep(-.02,.5,vD)*.82+fo+fr*.25,0.,.97)*smoothstep(-.12,.0,vD));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(geo, m); o.frustumCulled = false; scene.add(o); return o;
}
// drops and dust that float in the light
export function makeMotes(scene, n) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 600 } }, vertexShader: `uniform float uT,uOpen,uPx; varying float vA; void main(){ vec3 B=vec3(16.,7.,16.); vec3 q=position*B+vec3(uT*.35,-uT*.12+sin(uT*.7+position.x*40.)*.2,sin(uT*.4+position.y*30.)*.5); q=mod(q-cameraPosition,B)-B*.5+cameraPosition; float d=distance(q,cameraPosition); vA=smoothstep(.5,1.5,d)*(1.-smoothstep(uOpen*.6,uOpen*1.4,d)); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); gl_PointSize=min(9.,uPx*.012/d*(1.+position.z)*2.); }`,
    fragmentShader: 'uniform vec3 uWarm,uFog; uniform float uLit; varying float vA; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4((uWarm*uLit+uFog*.2)*.3*vA*(1.-smoothstep(.1,.5,r)),1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o); return m;
}
