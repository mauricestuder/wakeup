// The painted look: flat planes of warm light and cool shade with broken brush edges, then a picture filter that lays the
// pixels down as brush strokes and draws a thin dark line around shapes. Use brush(material) on any MeshStandardMaterial.
import * as THREE from 'three';

export const mood = {                                      // colours of light, one set for each place (linear)
  time: { value: 0 }, sunHi: { value: new THREE.Color() }, sunLo: { value: new THREE.Color() }, shadeUp: { value: new THREE.Color() }, shadeDown: { value: new THREE.Color() }, glint: { value: new THREE.Color() }, strokes: { value: null }
};
export function setMood(m) { for (const k in m) mood[k].value.setRGB(...m[k]); }

function strokes() {                                       // grey brush strokes, repeats on all sides
  const c = document.createElement('canvas'), w = c.width = c.height = 512, g = c.getContext('2d'); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 1500; i++) {
    const v = Math.floor(r() * 256), x = r() * w, y = r() * w, l = 26 + r() * 74, h = 7 + r() * 17, a = -.5 + (r() - .5) * .9, k = [r(), r(), r(), r()]; g.fillStyle = `rgb(${v},${v},${v})`;
    for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) { if (Math.abs(x + dx - w / 2) > w / 2 + 90 || Math.abs(y + dy - w / 2) > w / 2 + 90) continue; g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.beginPath(); g.moveTo(-l / 2, -h / 2 * k[0]); g.lineTo(l / 2 * (.7 + k[1] * .3), -h / 2); g.lineTo(l / 2, h / 2 * k[2]); g.lineTo(-l / 2 * (.7 + k[3] * .3), h / 2); g.fill(); g.restore(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

/** size: strokes in one metre; ragged: how much the edge of the light breaks up; flat: 1 = every face points to the sky (grass); ink: gets a dark line around it */
export function brush(mat, { size = 3, ragged = .3, flat = 0, ink = true, vertex } = {}) {
  mood.strokes.value ??= strokes();
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, mood); vertex?.(s);
    s.vertexShader = 'varying vec3 vStroke, vStrokeN;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvStrokeN = objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStroke = position;');
    s.fragmentShader = `varying vec3 vStroke, vStrokeN; uniform vec3 sunHi, sunLo, shadeUp, shadeDown, glint; uniform sampler2D strokes;
      float strokeAt(float k) { vec3 n = abs(vStrokeN), p = vStroke * k; return texture2D(strokes, n.z > max(n.x, n.y) ? p.xy : n.x > n.y ? p.zy : p.xz).r; }\n` + s.fragmentShader
      .replace('#include <lights_physical_fragment>', '').replace('#include <lights_fragment_begin>', '').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '').replace('#include <aomap_fragment>', '')
      .replace('#include <opaque_fragment>', `
        float st = strokeAt(${size.toFixed(2)}) - .5, fine = strokeAt(${(size * 2.7).toFixed(2)}) - .5;
        vec3 upV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), N = normalize(mix(normal, upV, ${flat.toFixed(2)})), L = directionalLights[0].direction, W = inverseTransformDirection(N, viewMatrix);
        float shade = 1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow d = directionalLightShadows[0]; vec4 at = vDirectionalShadowCoord[0]; at.xy += vec2(st, fine) * .006 * ${(ragged / .3).toFixed(2)};
          shade = receiveShadow ? smoothstep(.35, .65, getShadow(directionalShadowMap[0], d.shadowMapSize, d.shadowBias, d.shadowRadius, at)) : 1.;
        #endif
        float ao = 1.;
        #ifdef USE_AOMAP
          ao = texture2D(aoMap, vAoMapUv).r;
        #endif
        float nl = dot(N, L) + st * ${ragged.toFixed(2)}, lit = smoothstep(.13, .19, nl) * shade, high = .45 * smoothstep(.40, .45, nl + fine * .12) + .55 * smoothstep(.68, .73, nl + fine * .12);
        // shade: blue from the sky above, warm green from the ground below, in three flat steps
        float up = W.y * .5 + .5 + st * .22; vec3 dark = mix(shadeDown, shadeUp, .5 * smoothstep(.30, .36, up) + .5 * smoothstep(.72, .78, up));
        dark *= .80 + .25 * smoothstep(-.05, .05, dot(N, normalize(vec3(-.5, .3, .8))) - .45 + st * .2);
        vec3 light = mix(sunLo, sunHi, high); vec3 base = diffuseColor.rgb;
        float deep = smoothstep(.30, .62, ao + fine * .18); dark *= mix(.52, 1., deep); light *= mix(.62, 1., deep);
        // colour is richest where light turns into shade
        float turn = smoothstep(.10, .20, nl) * (1. - smoothstep(.24, .40, nl)) * shade; base = mix(base, base * base / max(.08, dot(base, vec3(.33))), turn * .15);
        vec3 col = base * mix(dark, light, lit);
        // bare metal mirrors the place in three hard bands
        vec3 V = normalize(vViewPosition), Rf = inverseTransformDirection(reflect(-V, N), viewMatrix); float ry = Rf.y + st * .22;
        vec3 band = mix(shadeDown * .55, mix(shadeUp * .75, glint, smoothstep(.42, .48, ry)), smoothstep(-.06, .0, ry));
        col = mix(col, base * band * 1.35 * mix(.72, 1.12, lit) * mix(.6, 1., deep), metalnessFactor * .75);
        float hl = pow(max(0., dot(N, normalize(L + V))), mix(160., 14., roughnessFactor)); col += sunHi * smoothstep(.45, .55, hl + fine * .25) * lit * mix(.30, .03, smoothstep(.2, .75, roughnessFactor)) * (.4 + base);
        #if NUM_SPOT_LIGHTS > 0
          vec3 to = spotLights[0].position + vViewPosition; float cone = smoothstep(spotLights[0].coneCos, spotLights[0].penumbraCos, dot(normalize(to), spotLights[0].direction)); 
          col += base * spotLights[0].color * smoothstep(.16, .24, dot(N, normalize(to)) + st * ${ragged.toFixed(2)}) * cone * deep / (1. + dot(to, to));
        #endif
        outgoingLight = col + totalEmissiveRadiance;
        #include <opaque_fragment>
        gl_FragColor.a = ${ink ? '1.' : '0.'};`);
  };
  mat.customProgramCacheKey = () => [size, ragged, flat, ink, vertex?.name].join(); return mat;
}

/** draws the scene into a picture and paints that on the screen */
export function painter(gl) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { pic: { value: rt.texture }, deep: { value: rt.depthTexture }, px: { value: new THREE.Vector2() }, near: { value: .05 }, far: { value: 60 }, wide: { value: 1 }, strokes: mood.strokes },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 at; uniform sampler2D pic, deep, strokes; uniform vec2 px; uniform float near, far, wide;
      float dist(vec2 p) { float z = texture2D(deep, p).r * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }
      vec3 see(vec2 p) { return sqrt(clamp(texture2D(pic, p).rgb, 0., 4.)); }
      void main() {
        float ang = (texture2D(strokes, at / px / 900.).r - .5) * 1.6; vec3 best = vec3(0.); float sum = 0.; mat2 turn = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
        for (int q = 0; q < 4; q++) {                      // four corners around the pixel: the calmest one gives the colour
          vec2 way = vec2(q == 0 || q == 3 ? 1. : -1., q < 2 ? 1. : -1.); vec3 m = vec3(0.), v = vec3(0.);
          for (int i = 0; i <= 3; i++) for (int j = 0; j <= 3; j++) { vec3 c = see(at + turn * (vec2(i, j) * way) * px * wide); m += c; v += c * c; }
          m /= 16.; v = abs(v / 16. - m * m); float w = 1. / pow(.0004 + v.r + v.g + v.b, 3.); best += m * w; sum += w;
        }
        vec3 c = best / sum; c = mix(c, see(at), .22);
        float d = dist(at), w = 1.15 * wide; vec2 x = vec2(px.x, 0.) * w, y = vec2(0., px.y) * w;
        float step2 = max(abs(dist(at + x) + dist(at - x) - 2. * d), abs(dist(at + y) + dist(at - y) - 2. * d)); // a bend in depth, not a slope
        float line = smoothstep(.010, .028, step2 / d) * (1. - smoothstep(3., 5., d)); c = mix(c, c * vec3(.36, .33, .40), line * .42 * texture2D(pic, at).a);
        c = c * c; c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, .99); c = mix(c, 1. - exp(-(c - .6) / .4) * .4, step(.6, c));   // soft top end
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), flat = new THREE.Scene(), eye = new THREE.Camera(); quad.frustumCulled = false; flat.add(quad);
  return {
    size(w, h) { gl.setSize(w, h, false); const v = gl.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(v.x, v.y); mat.uniforms.px.value.set(1 / v.x, 1 / v.y); mat.uniforms.wide.value = Math.max(.75, gl.getPixelRatio() * .8); },
    render(scene, cam) { mat.uniforms.near.value = cam.near; mat.uniforms.far.value = cam.far; gl.setRenderTarget(rt); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(flat, eye); }
  };
}
