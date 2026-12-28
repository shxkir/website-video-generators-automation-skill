import {
  DepthTexture, FloatType, HalfFloatType, Matrix4, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera, type WebGLRenderer,
} from 'three';
import { SAFE } from './atmosphere';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/**
 * The lens: bloom, then one pass that does everything else, so the whole
 * frame is resampled exactly once.
 *
 * Shafts only appear when the sun is in frame, focus only when a scene asks
 * for it, and the colour fringe lives at the very edge of the glass.
 */
export class Post {
  readonly target: WebGLRenderTarget;
  private bloom: UnrealBloomPass;
  private scene = new Scene();
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mat: ShaderMaterial;
  private sun = new Vector3();
  bloomOn = true;

  constructor(samples: number) {
    this.target = new WebGLRenderTarget(16, 16, { type: HalfFloatType, samples });
    this.target.depthTexture = new DepthTexture(16, 16, samples ? UnsignedIntType : FloatType);
    this.bloom = new UnrealBloomPass(new Vector2(16, 16), 0.5, 0.62, 1.25);
    const high = this.bloom.materialHighPassFilter;
    high.fragmentShader = SAFE + high.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'safe( texture2D( tDiffuse, vUv ) )');
    this.mat = new ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tScene: { value: this.target.texture }, tDepth: { value: this.target.depthTexture },
        uRes: { value: new Vector2() }, uSun: { value: new Vector3() }, uRays: { value: 0 }, uExp: { value: 1 },
        uTime: { value: 0 }, uFocus: { value: new Vector3() }, uNear: { value: 0.1 }, uFar: { value: 500 },
        uFade: { value: 0 }, uFadeCol: { value: new Vector3(0.01, 0.012, 0.013) }, uRich: { value: 1 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        precision highp float;
        ${SAFE}
        uniform sampler2D tScene; uniform highp sampler2D tDepth;
        uniform vec2 uRes; uniform vec3 uSun, uFocus, uFadeCol; uniform float uRays, uExp, uTime, uNear, uFar, uFade, uRich;
        varying vec2 vUv;
        vec3 pic(vec2 p){ return safe(texture2D(tScene, p)).rgb; }
        float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float lin(float d){ return uNear * uFar / max(uFar - d * (uFar - uNear), 1e-5); }
        /* Khronos PBR neutral: keeps a bright vest the colour it was painted. */
        vec3 tone(vec3 c){
          float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o;
          float p = max(c.r, max(c.g, c.b)); if (p < 0.72) return c;
          float d = 0.28; float np = 1.0 - d * d / (p + d - 0.72); c *= np / p;
          float g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0); return mix(c, vec3(np), g);
        }
        void main(){
          vec2 q = vUv - 0.5; float r2 = dot(q, q);
          vec3 c;
          float coc = 0.0;
          if (uFocus.y > 0.0){
            float z = lin(texture2D(tDepth, vUv).r);
            coc = clamp(abs(z - uFocus.x) / uFocus.x * uFocus.y - uFocus.z, 0.0, 1.0);
          }
          if (coc > 0.02){
            float a0 = hash(gl_FragCoord.xy) * 6.2831; vec3 s = pic(vUv); float w = 1.0;
            for (int i = 0; i < 20; i++){
              float rr = sqrt((float(i) + 0.5) / 20.0); float a = a0 + float(i) * 2.39996;
              vec2 o = vec2(cos(a), sin(a)) * rr * coc * 9.0 * uRes.y / 1000.0 / uRes;
              float z = lin(texture2D(tDepth, vUv + o).r);
              float k = clamp(abs(z - uFocus.x) / uFocus.x * uFocus.y - uFocus.z, 0.0, 1.0);
              k = max(k, 0.03); s += min(pic(vUv + o), 6.0) * k; w += k;
            }
            c = s / w;
          } else {
            vec2 f = q * r2 * 0.007 * uRich;
            c = vec3(pic(vUv + f).r, pic(vUv).g, pic(vUv - f).b);
          }
          /* Contact shade. Depth is linear across a flat surface, so the mean of
             two opposite taps only differs from the middle in a crease. */
          if (uRich > 0.5 && coc < 0.35){
            float d0 = texture2D(tDepth, vUv).r; float z0 = lin(d0);
            if (z0 < 130.0){
              float rad = clamp(1.05 / z0, 0.003, 0.055); float a0 = hash(gl_FragCoord.xy + 17.0) * 3.14159; float occ = 0.0;
              for (int i = 0; i < 7; i++){
                float a = a0 + float(i) * 0.4488; float rr = rad * (0.25 + 0.75 * fract(float(i) * 0.618 + a0));
                vec2 o = vec2(cos(a) * uRes.y / uRes.x, sin(a)) * rr;
                float dz = z0 - lin((texture2D(tDepth, vUv + o).r + texture2D(tDepth, vUv - o).r) * 0.5);
                occ += smoothstep(0.02, 0.35, dz) * (1.0 - smoothstep(1.0, 3.2, dz));
              }
              float lum = dot(c, vec3(0.3, 0.6, 0.1));
              c *= 1.0 - occ / 7.0 * 0.85 * (1.0 - smoothstep(60.0, 130.0, z0)) * (1.0 - smoothstep(0.5, 1.4, lum));
            }
          }
          if (uRays > 0.01 && uSun.z > 0.0){
            vec2 d = (uSun.xy - vUv) / 22.0 * 0.92; vec2 p = vUv + d * hash(gl_FragCoord.xy + uTime);
            float w = 1.0; vec3 s = vec3(0.0);
            for (int i = 0; i < 22; i++){
              float sky = step(0.99999, texture2D(tDepth, p).r);
              s += min(pic(p), 3.0) * sky * w; w *= 0.935; p += d;
            }
            c += s / 22.0 * uRays * uSun.z * 0.62;
          }
          c *= uExp;
          c *= 1.0 - smoothstep(0.12, 0.62, r2) * 0.55;
          c = tone(c);
          /* a print grade: cool toe, faintly warm shoulder */
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c += vec3(-0.004, 0.0, 0.005) * (1.0 - smoothstep(0.0, 0.25, l));
          c = mix(c, uFadeCol, uFade);
          c = mix(12.92 * c, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
          c += (hash(gl_FragCoord.xy + fract(uTime * 7.3) * 91.0) - 0.5) * 0.020 * (1.0 - l * 0.6);
          gl_FragColor = safe(vec4(c, 1.0));
        }`,
    });
    this.scene.add(new Mesh(new PlaneGeometry(2, 2), this.mat));
  }

  get uniforms() { return this.mat.uniforms; }

  setSize(w: number, h: number) {
    this.target.setSize(w, h);
    this.bloom.setSize(w, h);
    (this.mat.uniforms.uRes.value as Vector2).set(w, h);
  }

  /** Project the sun; z is how much of it is usefully in frame. */
  aimSun(dir: Vector3, camera: PerspectiveCamera, view: Matrix4) {
    const s = this.sun.copy(dir).transformDirection(view);
    const front = -s.z;
    if (front <= 0.05) { this.uniforms.uSun.value.set(0, 0, 0); return; }
    const p = camera.projectionMatrix.elements;
    const x = (p[0] * s.x + p[8] * s.z) / front * 0.5 + 0.5;
    const y = (p[5] * s.y + p[9] * s.z) / front * 0.5 + 0.5;
    const off = Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5));
    this.uniforms.uSun.value.set(x, y, Math.max(0, 1 - Math.max(0, off - 0.45) * 2.2));
  }

  render(renderer: WebGLRenderer, dt: number, strength: number) {
    if (this.bloomOn) {
      this.bloom.strength = strength;
      this.bloom.render(renderer, null as never, this.target, dt, false);
    }
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.cam);
  }

  dispose() { this.target.depthTexture?.dispose(); this.target.dispose(); this.bloom.dispose(); this.mat.dispose(); }
}
