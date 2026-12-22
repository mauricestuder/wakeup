// The look: how every material is lit and coloured under water, the water itself, light rays, plankton, bubbles.
import * as THREE from 'three';
import { noise3, clamp, rng } from './noise.js';

// colour of the water by depth (world y)
const STOPS = [[0, '#36c2d4'], [-26, '#0f86b4'], [-60, '#0a5a8a'], [-104, '#07405c'], [-140, '#063a48'], [-190, '#052c36'], [-230, '#071e30'], [-300, '#081526']];
export const U = {
  uT: { value: 0 }, uN: { value: null }, uCam: { value: new THREE.Vector3() }, uNear: { value: 26 }, uDens: { value: .02 }, uCaust: { value: 1 },
  uY: { value: STOPS.map((s) => s[0]) }, uC: { value: STOPS.map((s) => new THREE.Color(s[1])) }, uDim: { value: 1 },
};
export const waterColor = (y, out = new THREE.Color()) => {
  for (let i = 1; i < STOPS.length; i++) if (y > STOPS[i][0]) return out.copy(U.uC.value[i]).lerp(U.uC.value[i - 1], clamp((y - STOPS[i][0]) / (STOPS[i - 1][0] - STOPS[i][0])));
  return out.copy(U.uC.value.at(-1));
};
const WATER = `
uniform float uY[${STOPS.length}]; uniform vec3 uC[${STOPS.length}]; uniform float uDim;
vec3 water(float y){ vec3 c=uC[${STOPS.length - 1}]; for(int i=${STOPS.length - 1};i>0;i--) c=mix(c,uC[i-1],smoothstep(uY[i],uY[i-1],y)); return c*uDim; }`;

// tiling noise: R clouds, G fine grain, B light net on the sea floor
export function makeNoise() {
  const S = 256, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    let r = 0, a = .5;
    for (let f = 4; f <= 64; f *= 2) { r += a * noise3(u * f, v * f, f, f); a *= .55; }
    const g = noise3(u * 64, v * 64, 3, 64) * .6 + noise3(u * 128, v * 128, 5, 128) * .5;
    const n = Math.abs(noise3(u * 8 + 0, v * 8, 9.5, 8)) + .5 * Math.abs(noise3(u * 16, v * 16, 2.5, 16));
    d[i] = clamp(.5 + r * .95) * 255; d[i + 1] = clamp(.5 + g * .7) * 255; d[i + 2] = Math.pow(clamp(1 - n * 2.1), 3) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  U.uN.value = t;
}

// name -> settings. vary: colour variation, bump, rust, rim (light on the edge), glow, move: how it bends
const LOOK = {
  paint: { rough: .34, metal: .05, vary: .14, bump: .03, rust: .27, sc: .45, rim: .5 },
  metal: { rough: .45, metal: .5, vary: .25, bump: .05, rust: .36, sc: .6, rim: .4 },
  rust: { rough: .85, metal: .2, vary: .6, bump: .28, rust: .75, sc: .3, rim: .15 },
  rock: { rough: .92, vary: .4, bump: .6, sc: .32, caust: 1 },
  terrain: { rough: .95, vary: .3, bump: .5, sc: .13, caust: 1, world: 1 },
  wood: { rough: .85, vary: .5, bump: .2, sc: .5, caust: .6 },
  skin: { rough: .42, vary: .12, bump: .03, sc: .9, rim: .8, caust: .25 },
  plant: { rough: .7, vary: .3, bump: .1, sc: 1, rim: .35, caust: .8, side: 2 },
  bone: { rough: .7, vary: .35, bump: .12, sc: .7, rim: .3 },
  ore: { rough: .4, metal: .3, vary: .3, bump: .12, sc: 1, rim: .7, glow: .12 },
  gold: { rough: .28, metal: .8, vary: .2, bump: .05, sc: 1, rim: .8, glow: .15 },
  crystal: { rough: .15, vary: .2, bump: .02, sc: 1, rim: 1.2, glow: .3 },
  glow: { glow: 2.6, black: 1 },
  jelly: { rough: .3, glow: .55, rim: 1.4, alpha: .78, side: 2, pulse: 1 },
  glass: { rough: .08, metal: .1, rim: 1.3, alpha: .2, vary: .15, sc: .4 },
};
const MOVE = {
  sway: `float ph=ip.x*.35+ip.z*.5; transformed.x+=w*(sin(uT*.9+ph+position.y*.35)*.9+sin(uT*1.7+ph*2.)*.3); transformed.z+=w*cos(uT*.7+ph+position.y*.3)*.5;`,
  swim: `float q=uPh;
    #ifdef USE_INSTANCING
      q+=ip.x*.6+ip.y*.9;
    #endif
    transformed.x+=w*sin(uT*uSpd+position.z*uWav+q)*uAmp;`,
  whale: `transformed.y+=w*sin(uT*uSpd-position.z*uWav+uPh)*uAmp;`,
  flap: `float s=sin(uT*uSpd+uPh-w*.9); transformed.y+=w*w*s*uAmp+w*s*uAmp*.35; transformed.x*=1.-w*abs(s)*.1;`,
  pulse: `float s=sin(uT*uSpd+uPh); float k=smoothstep(.2,.6,w); transformed.xz*=1.+k*s*.16*(1.-smoothstep(.7,1.1,w)); transformed.y+=(1.-k)*s*.06;
    transformed.x+=smoothstep(.45,1.3,w)*sin(uT*1.3+position.y*1.6+uPh+position.z*2.)*.28; transformed.z+=smoothstep(.45,1.3,w)*cos(uT*1.1+position.y*1.4+uPh)*.2;`,
};
const cache = new Map();
// opt.move: sway | swim | flap | pulse | whale. opt.spd/amp/wav/ph: motion. opt.key makes a private copy.
export function mat(name, opt = {}) {
  const key = name + JSON.stringify(opt);
  if (cache.has(key)) return cache.get(key);
  const L = LOOK[name] || LOOK.rock;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: L.rough ?? .8, metalness: L.metal ?? 0, side: opt.side ?? L.side ?? 0, transparent: !!L.alpha, opacity: L.alpha ?? 1, depthWrite: !L.alpha });
  const u = (m.userData.u = { uGlow: { value: opt.glow ?? L.glow ?? 0 }, uSpd: { value: opt.spd ?? 2 }, uAmp: { value: opt.amp ?? 1 }, uWav: { value: opt.wav ?? 1 }, uPh: { value: opt.ph ?? 0 }, uHit: { value: 0 } });
  const move = MOVE[opt.move] || (name === 'plant' || name === 'glow' ? MOVE.sway : '');
  const f = (v) => (v ?? 0).toFixed(3);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, u);
    s.vertexShader = 'uniform float uT,uSpd,uAmp,uWav,uPh; varying vec3 vP,vO,vG,vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip=instanceMatrix[3].xyz;
      #else
        vec3 ip=modelMatrix[3].xyz;
      #endif
      #ifdef USE_COLOR_ALPHA
        float w=color.a; if(w>.001){ ${move} }
      #endif
      vec4 gp=vec4(transformed,1.);
      vG=normal;
      #ifdef USE_INSTANCING
        gp=instanceMatrix*gp; vG=mat3(instanceMatrix)*vG;
      #endif
      vP=(modelMatrix*gp).xyz; vO=${L.world ? 'vP' : `position+${opt.move ? '0.' : 'ip*.37'}`}; vQ=${L.world ? 'mat3(modelMatrix)*vG' : 'normal'}; vG=mat3(modelMatrix)*vG;`);
    s.fragmentShader = `uniform float uT,uNear,uDens,uCaust,uGlow,uHit; uniform sampler2D uN; uniform vec3 uCam; varying vec3 vP,vO,vG,vQ; ${WATER}
      // edges of triangles can give values a little outside the normal range. Without these guards one bad pixel becomes a black box in the glow
      vec3 safeN(vec3 v,vec3 o){ float l=dot(v,v); return l>1e-8?v/sqrt(l):o; } bool badV(vec3 v){ return any(isnan(v))||any(isinf(v)); }
      float hN=0.; vec3 tri(vec3 p,vec3 n){ vec3 b=pow(abs(n)+.001,vec3(4.)); b/=b.x+b.y+b.z; return texture2D(uN,p.zy).rgb*b.x+texture2D(uN,p.xz).rgb*b.y+texture2D(uN,p.xy).rgb*b.z; }
      ` + s.fragmentShader
      .replace('#include <color_fragment>', L.black ? `diffuseColor.rgb=vec3(0.);` : `
        diffuseColor.rgb*=max(vColor.rgb,0.); vec3 gN=safeN(vQ,vec3(0.,1.,0.));
        vec3 n1=tri(vO*${f(L.sc)},gN), n2=tri(vO*${f((L.sc ?? 1) * 4.3)}+.37,gN);
        hN=(n1.r-.5)*1.5+(n2.r-.5)*.6+(n2.g-.5)*.22;
        diffuseColor.rgb*=1.+${f(L.vary)}*((n1.r-.5)*2.+(n2.r-.5)*1.+(n2.g-.5)*.5);
        ${L.rust ? `float rs=smoothstep(${f(1.0 - L.rust)},${f(1.12 - L.rust)},n1.r*.75+n2.r*.35); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.055,.02)*(.5+n2.g),rs*.8);` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${L.rust ? 'roughnessFactor=mix(roughnessFactor,.95,rs);' : ''}`)
      .replace('#include <normal_fragment_maps>', L.bump ? `
        { vec3 sx=dFdx(vViewPosition), sy=dFdy(vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
          vec2 dh=vec2(dFdx(hN),dFdy(hN))*${f(L.bump)}*.55; float lim=length(dh)/ (length(sx)+length(sy)+1e-5); dh*=1./(1.+lim*.35);
          vec3 nn=abs(det)*normal+sign(det)*(dh.x*r1+dh.y*r2)*(gl_FrontFacing?1.:-1.); float nl=length(nn); if(nl>1e-12&&!badV(nn)) normal=nn/nl; }` : '')
      .replace('#include <emissivemap_fragment>', `
        float fr=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
        ${L.rim ? `totalEmissiveRadiance+=water(vP.y+26.)*fr*${f(L.rim)}*(.35+diffuseColor.rgb);` : ''}
        ${L.glow ? `totalEmissiveRadiance+=max(vColor.rgb,0.)*uGlow*(.85+.15*sin(uT*1.7+vP.x*.8+vP.y));` : ''}
        ${L.caust ? `{ vec2 q=vP.xz*.055+vP.y*.02; float c1=texture2D(uN,q+vec2(uT*.012,uT*.008)).b, c2=texture2D(uN,q*1.27-vec2(uT*.01,-uT*.013)).b;
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.8,1.,.95)*min(c1,c2)*1.3*uCaust*exp(vP.y*.022)*smoothstep(.05,.7,safeN(vG,vec3(0.,1.,0.)).y)*${f(L.caust)}; }` : ''}
        totalEmissiveRadiance+=uHit*vec3(.5,.9,1.)*(.3+fr);`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        ${L.alpha ? `gl_FragColor.a=clamp(${f(L.alpha)}*(.45+fr*1.2),0.,1.);` : ''}
        { float d=max(0.,distance(vP,uCam)-uNear); float fg=1.-exp(-pow(d*uDens,1.15));
          gl_FragColor.rgb*=exp(-d*uDens*vec3(.9,.25,.12)); gl_FragColor.rgb=mix(gl_FragColor.rgb,water(vP.y+d*.08),fg);
          if(badV(gl_FragColor.rgb)) gl_FragColor.rgb=water(vP.y); gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,40.); }`)
      .replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => name + (opt.move || '') ;
  cache.set(key, m);
  return m;
}

const NOFOG = { fog: false, toneMapped: true };
// Backdrop, water surface seen from below, light rays
export function makeSea(scene) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(460, 300), new THREE.ShaderMaterial({ ...NOFOG, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `uniform float uT; uniform sampler2D uN; uniform vec3 uCam; varying vec3 vP; ${WATER}
      void main(){ float y=uCam.y+(vP.y-uCam.y)*.55; float n=texture2D(uN,vP.xy*.0035+uT*.0012).r+texture2D(uN,vP.xy*.009-uT*.002).r-1.;
      gl_FragColor=vec4(water(y+7.+n*14.)*(1.+n*.35),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  const top = new THREE.Mesh(new THREE.PlaneGeometry(460, 130).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ ...NOFOG, side: 2, transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `uniform float uT,uDens; uniform sampler2D uN; uniform vec3 uCam; varying vec3 vP; ${WATER}
      void main(){ vec2 q=vP.xz*vec2(.012,.02); float a=texture2D(uN,q+uT*.012).r, b=texture2D(uN,q*1.7-uT*.016).r, c=min(texture2D(uN,q*1.3+uT*.01).b,texture2D(uN,q*1.6-uT*.012).b);
      float d=distance(vP,uCam); vec3 col=mix(water(0.)*1.1,vec3(.85,1.,1.)*1.5,smoothstep(.45,.85,a*.6+b*.5)*.6+c*1.4); 
      gl_FragColor=vec4(mix(col,water(-4.),1.-exp(-d*.011)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  top.position.set(0, .5, -30); scene.add(top);

  const rays = new THREE.Group(), r = rng(3);
  const rm = new THREE.ShaderMaterial({ ...NOFOG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: { ...U, uK: { value: 1 } },
    vertexShader: 'varying vec2 vU; varying vec3 vP; attribute float aS; varying float vS; void main(){ vU=uv; vS=aS; vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
    fragmentShader: `uniform float uT,uK; varying vec2 vU; varying vec3 vP; varying float vS;
      void main(){ float e=sin(vU.x*3.1416); float f=e*e*(.55+.45*sin(uT*.5+vS*20.))*(.6+.4*sin(vU.x*9.+uT*.7+vS*9.)); f*=smoothstep(0.,.75,vU.y)*uK;
      gl_FragColor=vec4(vec3(.55,.95,1.)*f*.16,1.); }` });
  for (let i = 0; i < 8; i++) {
    const w = 3 + r() * 8, h = 52 + r() * 22, g = new THREE.PlaneGeometry(w, h);
    const p = g.attributes.position, s = new Float32Array(p.count).fill(r());
    for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) * (p.getY(k) < 0 ? 1.7 : .7) - p.getY(k) * .28);
    g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Mesh(g, rm); m.userData.x = i * 24 + r() * 10; m.position.set(0, -h / 2 + 2, -4 - r() * 24); m.renderOrder = 5; rays.add(m);
  }
  scene.add(rays);

  // plankton: points that wrap around the camera
  const N = 380, pos = new Float32Array(N * 3), sd = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos[i * 3] = r() * 80; pos[i * 3 + 1] = r() * 50; pos[i * 3 + 2] = r() * 46; sd[i] = r(); }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(sd, 1));
  const pm = new THREE.ShaderMaterial({ ...NOFOG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...U, uSub: { value: new THREE.Vector3() }, uAim: { value: new THREE.Vector2(1, 0) }, uLit: { value: 1 }, uRange: { value: 25 }, uPx: { value: 1 } },
    vertexShader: `uniform float uT,uLit,uRange,uPx; uniform vec3 uCam,uSub; uniform vec2 uAim; attribute float aS; varying float vA; varying vec3 vC; ${WATER}
      void main(){ vec3 p=position+vec3(sin(uT*.13+aS*40.)*1.5,-uT*(.12+aS*.25),cos(uT*.1+aS*70.)); vec3 b=vec3(uCam.x-40.,uCam.y-25.,-34.);
      p=b+mod(p-b,vec3(80.,50.,46.)); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=max(1.,uPx*(7.+17.*aS*aS)/-v.z);
      vec2 d=p.xy-uSub.xy; float L=length(d); float c=smoothstep(.86,.97,dot(d/L,uAim))*smoothstep(uRange,0.,L)*exp(-abs(p.z)*.12)*uLit;
      vC=water(p.y+30.)*.9+vec3(1.,.95,.8)*c*1.6; vA=(.35+.65*aS)*(.5+c); if(p.y>-1.) vA=0.; }`,
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*vA*smoothstep(.5,.1,d),1.); }' });
  const snow = new THREE.Points(pg, pm); snow.frustumCulled = false; snow.renderOrder = 6; scene.add(snow);

  return { snow: pm, update(cam) {
    sky.position.set(cam.x, cam.y, -72); top.position.x = cam.x; top.visible = cam.y > -75;
    rays.visible = cam.y > -78; rm.uniforms.uK.value = clamp(1 + cam.y / 78);
    for (const m of rays.children) m.position.x = cam.x + (((m.userData.x - cam.x * .92) % 195) + 195) % 195 - 97;
  } };
}

// The visible light beam: a soft cone, brightest at the lamp. Lies along +X.
export function makeBeam(color = '#ffeccc') {
  const g = new THREE.CylinderGeometry(1, .02, 1, 40, 12, true).rotateZ(-Math.PI / 2).translate(.5, 0, 0);
  const m = new THREE.ShaderMaterial({ ...NOFOG, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { ...U, uCol: { value: new THREE.Color(color) }, uK: { value: 1 } },
    vertexShader: `varying float vL; varying vec3 vN,vV,vP; void main(){ vL=position.x; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vec4 v=viewMatrix*w; vV=-v.xyz; vN=normalMatrix*normalize(vec3(-.3,position.y,position.z)+1e-4); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK,uT; uniform sampler2D uN; varying float vL; varying vec3 vN,vV,vP;
      void main(){ float f=min(1.,abs(dot(vN,vV))/max(1e-5,length(vN)*length(vV))); float e=pow(f,2.6)*pow(clamp(1.-vL,0.,1.),1.9)*smoothstep(0.,.03,vL); float n=texture2D(uN,vP.xy*.03+uT*.01).r;
      gl_FragColor=vec4(uCol*e*uK*(.35+1.1*n)*.30,1.); }` });
  const b = new THREE.Mesh(g, m); b.renderOrder = 7; b.frustumCulled = false; return b;
}

// Bubbles, smoke of the vents, sparks and dust, in one point cloud
export function makePuffs(scene, max = 520) {
  const pos = new Float32Array(max * 3), a = new Float32Array(max * 4), col = new Float32Array(max * 3), P = [];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 4)); g.setAttribute('aC', new THREE.BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({ ...NOFOG, transparent: true, depthWrite: false, uniforms: { uPx: { value: 1 } },
    vertexShader: 'attribute vec4 aA; attribute vec3 aC; varying vec4 vA; varying vec3 vC; uniform float uPx; void main(){ vA=aA; vC=aC; vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=aA.x*uPx*900./-v.z; }',
    fragmentShader: `varying vec4 vA; varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q)*2.; if(d>1.) discard; float al;
      if(vA.z<.5){ al=(smoothstep(.55,.92,d)*smoothstep(1.,.92,d)*.9+smoothstep(.3,0.,length(q-vec2(-.17,-.2)))*.9+.06)*vA.y; } else al=smoothstep(1.,0.,d)*vA.y;
      gl_FragColor=vec4(vC,al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; scene.add(o);
  const C = new THREE.Color();
  return { mat: m,
    // type 0 = bubble, 1 = soft puff
    add(x, y, z, vx, vy, vz, size, life, type = 0, color = '#c8f4ff', alpha = .8, grow = 0) {
      if (P.length >= max) P.shift();
      C.set(color); P.push({ x, y, z, vx, vy, vz, size, life, t: 0, type, r: C.r, g: C.g, b: C.b, alpha, grow, w: Math.random() * 6 });
    },
    update(dt) {
      let n = 0;
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        if ((p.t += dt) > p.life || (p.type === 0 && p.y > -.3)) { P.splice(i, 1); continue; }
        p.x += (p.vx + (p.type ? 0 : Math.sin(p.t * 5 + p.w) * .4)) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt; p.vz *= 1 - dt;
        if (!p.type) p.vy += (2.4 - p.vy) * dt * 1.5;
        pos.set([p.x, p.y, p.z], n * 3); col.set([p.r, p.g, p.b], n * 3);
        const k = p.t / p.life; a.set([p.size + p.grow * p.t, p.alpha * Math.min(1, k * 8) * (1 - k), p.type, 0], n * 4); n++;
      }
      g.setDrawRange(0, n); for (const k in g.attributes) g.attributes[k].needsUpdate = true;
    } };
}
