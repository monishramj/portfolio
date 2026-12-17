import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LOW_END } from '../perf';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// Post-processing that roughens the too-clean render: light CRT (RGB split + scanlines), glow, and a crunchy dither.
// Everything scales by the pixel's alpha, so the transparent stage edge is never touched. `?fx=off` or low-end turns it off.
export const FX = !LOW_END && !/[?&]fx=off\b/.test(window.location.href);

const shader = {
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 uRes; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float lum(vec4 t) { return dot(t.rgb, vec3(.3, .59, .11)) + t.a * .5; } // premultiplied, so silhouettes count too
    float bayer(vec2 p) { // 4x4 ordered dither threshold, 0..1
      ivec2 i = ivec2(mod(p, 4.0));
      int idx = i.x + i.y * 4;
      float m[16] = float[16](0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
      return (m[idx] + .5) / 16.;
    }
    vec3 glow(vec2 uv) { // cheap bloom: average of bright taps in a ring
      vec3 sum = vec3(0.);
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 0.5236;
        vec2 o = vec2(cos(a), sin(a)) * 9. / uRes;
        vec3 s = texture2D(tDiffuse, uv + o).rgb;
        sum += max(s - .55, 0.);
        s = texture2D(tDiffuse, uv + o * .45).rgb;
        sum += max(s - .55, 0.);
      }
      return sum / 24.;
    }
    void main() {
      vec2 uv = vUv;
      // Closeness to the model's silhouette (alpha edges only, never the picture inside): 1 at the outline, fading to 0 about 14px inward/outward.
      // The soft stage fade changes alpha slowly, so it never reads as an edge.
      vec2 e = 1. / uRes;
      float edge = 0.;
      float a0 = texture2D(tDiffuse, uv).a;
      for (int k = 0; k < 4; k++) {
        float rad = k == 0 ? 2. : k == 1 ? 5. : k == 2 ? 9. : 14.;
        float lo = a0, hi = a0;
        for (int i = 0; i < 8; i++) {
          float ang = float(i) * .7854;
          float sa = texture2D(tDiffuse, uv + vec2(cos(ang), sin(ang)) * rad * e).a;
          lo = min(lo, sa); hi = max(hi, sa);
        }
        edge = max(edge, step(.5, hi - lo) * (1. - (rad - 2.) / 14.));
      }
      vec2 jit = (vec2(hash(gl_FragCoord.xy), hash(gl_FragCoord.yx + 17.)) - .5) * 4.5 * e * edge; // crumbles the outline
      uv += jit;
      vec4 c = texture2D(tDiffuse, uv);
      vec2 r = e * 2.2; // soften the outline: blend in a small blur, only on hard-edge pixels
      vec4 soft = (c + texture2D(tDiffuse, uv + vec2(r.x, 0.)) + texture2D(tDiffuse, uv - vec2(r.x, 0.)) + texture2D(tDiffuse, uv + vec2(0., r.y)) + texture2D(tDiffuse, uv - vec2(0., r.y))) * .2;
      c = mix(c, soft, edge * .75);
      vec2 d = (uv - .5) * .0035; // RGB split, growing toward the corners
      c.r = texture2D(tDiffuse, uv + d).r;
      c.b = texture2D(tDiffuse, uv - d).b;
      c.rgb *= 1. - .09 * (.5 + .5 * sin(gl_FragCoord.y * 3.14159 * .5)); // scanlines
      c.rgb += glow(uv) * .75 * c.a; // glow stays on the model: alpha is untouched
      c.rgb += (hash(gl_FragCoord.xy + 3.) - .5) * .55 * edge * c.a; // grain on the edges
      float lv = 6.; // colour levels per channel: lower is crunchier
      vec3 v = c.rgb / max(c.a, .001);
      c.rgb = floor(v * lv + bayer(gl_FragCoord.xy) * .999) / lv * c.a;
      c.rgb = min(c.rgb, vec3(c.a)); // premultiplied: colour can never exceed alpha, or edges fringe
      gl_FragColor = c;
    }`,
};

export default function TvFx() {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(size.width, size.height, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new OutputPass()); // tone mapping + sRGB, so the look below works on what you actually see
    const pass = new ShaderPass(shader);
    c.addPass(pass);
    return c;
  }, [gl, scene, camera]); // eslint-disable-line react-hooks/exhaustive-deps -- size is applied in the effect below

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
    composer.passes[2].uniforms.uRes.value.set(size.width * dpr, size.height * dpr);
  }, [composer, gl, size]);

  useFrame(() => composer.render(), 1); // a positive priority takes over rendering from R3F
  return null;
}
