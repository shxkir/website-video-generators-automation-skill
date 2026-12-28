import {
  HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, ShaderMaterial, Vector3,
  WebGLRenderTarget, type Scene, type Texture, type WebGLRenderer,
} from 'three';
import { COMMON, PLAZA, type Shared } from './atmosphere';

/** Seconds after rain: a working apron of poured slabs, holding the world
 *  upside down wherever water has settled, and a dull sheen everywhere else. */
const FRAG = COMMON + /* glsl */ `
varying vec3 vW; varying vec4 vP;
uniform sampler2D uMirror, uDetail; uniform float uMirrorOn, uRing, uWet, uSites;
uniform vec4 uSite[3]; uniform vec3 uSiteLit; uniform vec4 uPointer, uRipple;
float hash1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* distance outside a building's footprint */
float outside(vec2 p, vec4 s, vec2 h){ p -= s.xy; p = vec2(p.x * s.z - p.y * s.w, p.x * s.w + p.y * s.z); vec2 q = abs(p) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float line(float d, float w, float aa){ return 1.0 - smoothstep(w - aa, w + aa, abs(d)); }
void main(){
  vec2 p = vW.xz;
  vec3 v = cameraPosition - vW; float dist = length(v); v /= dist;
  float aa = clamp(dist * 0.0022, 0.004, 0.6);
  float far = smoothstep(60.0, 200.0, dist);

  /* slabs: 6 m pours, each a slightly different day's mix */
  vec2 cell = floor(p / 6.0), f = p - cell * 6.0; float id = hash1(cell);
  float joint = max(line(min(f.x, 6.0 - f.x), 0.018, aa), line(min(f.y, 6.0 - f.y), 0.018, aa)) * (1.0 - smoothstep(30.0, 110.0, dist));
  float a1 = texture2D(uNoise, p * 0.0115).r, a2 = texture2D(uNoise, p * 0.047 + 0.3).g, a3 = texture2D(uNoise, p * 0.0043 + 0.7).r;
  vec4 d1 = texture2D(uDetail, p * 0.21 + id * 3.7), d2 = texture2D(uDetail, p.yx * 0.057 + 0.4);
  float tone = (0.62 + 0.76 * d1.b) * (0.76 + 0.48 * d2.b) * (0.90 + 0.20 * id) * (0.72 + 0.56 * a1);
  vec3 alb = mix(vec3(0.200, 0.200, 0.196), vec3(0.150, 0.155, 0.158), a3) * tone;
  /* tyres have been here */
  float tr = 0.0;
  for (int i = 0; i < 2; i++){ float w = 13.5 + float(i) * 1.9 + (texture2D(uNoise, vec2(p.y * 0.006, 0.2)).r - 0.5) * 9.0; tr += line(p.x - w, 0.17, 0.12) + line(p.x + w + 1.0, 0.17, 0.12); }
  alb *= 1.0 - 0.34 * tr * smoothstep(0.35, 0.65, a2 + 0.12) * step(10.0, p.y);
  alb *= 1.0 - 0.6 * joint;

  /* paint: a way in, a line to wait at, and the point everyone meets at */
  float worn = smoothstep(0.30, 0.52, d1.b * 0.6 + a2 * 0.45); vec3 paint = uHv * 0.62; float pk = 0.0;
  float way = step(9.6, p.y) * step(p.y, 78.0) * (1.0 - step(GATE_Z - 1.2, p.y) * step(p.y, GATE_Z + 1.2));
  pk = max(pk, max(line(p.x - 4.55, 0.06, aa), line(p.x + 4.55, 0.06, aa)) * way);
  float cr = step(abs(p.x), 4.1) * step(abs(p.y - (GATE_Z + 5.0)), 1.15) * step(0.5, fract(p.x / 1.02 + 0.25));
  alb = mix(alb, vec3(0.62, 0.61, 0.58), cr * worn * 0.72);
  if (uRing > 0.01){
    vec2 q = p - vec2(${PLAZA.x.toFixed(1)}, ${(PLAZA.z - 7).toFixed(1)}); float r = length(q);
    float ring = max(line(r - 9.6, 0.10, aa), max(line(r - 1.5, 0.07, aa), 0.0));
    pk = max(pk, ring * uRing);
  }
  float dq0 = outside(p, uSite[0], vec2(12.0, 9.0)), dq1 = outside(p, uSite[1], vec2(24.0, 9.0)), dq2 = outside(p, uSite[2], vec2(12.0, 9.0));
  alb = mix(alb, paint, pk * worn * 0.92);

  /* outside the works it is asphalt and grass verge, seen only from above */
  float apron = smoothstep(0.0, 1.5, 34.0 - max(abs(p.x) - 2.0, abs(p.y - 34.0) - 40.0));
  float yard = max(apron, max(smoothstep(12.0, 11.4, dq1), smoothstep(12.0, 11.4, dq2)));
  float road = max(line(p.y + 27.0 + sin(p.x * 0.012) * 5.0, 5.0, 0.4), line(p.x - 38.0 - sin(p.y * 0.014) * 4.0, 4.5, 0.4));
  float dash = max(line(p.y + 27.0 + sin(p.x * 0.012) * 5.0, 0.11, aa) * step(0.45, fract(p.x / 6.0)), line(p.x - 38.0 - sin(p.y * 0.014) * 4.0, 0.11, aa) * step(0.45, fract(p.y / 6.0)));
  vec3 field = mix(vec3(0.060, 0.068, 0.050), vec3(0.115, 0.108, 0.086), smoothstep(0.35, 0.65, a1 * 0.6 + a2 * 0.4)) * (0.5 + d2.b);
  vec3 tar = vec3(0.060, 0.062, 0.065) * (0.6 + 0.8 * d1.b);
  alb = mix(mix(field, mix(tar, vec3(0.5), dash * 0.7), road), alb, yard);

  /* water lies in the low places */
  float low = a1 * 0.55 + a2 * 0.30 + a3 * 0.25 + (d2.b - 0.5) * 0.10;
  float pool = smoothstep(0.515, 0.565, low + (uWet - 0.5) * 0.12) * mix(0.25, 1.0, yard) * (1.0 - smoothstep(0.0, 0.03, -outside(p, uSite[0], vec2(11.5, 8.5))));
  float damp = smoothstep(0.36, 0.54, low + (uWet - 0.5) * 0.12);
  alb *= mix(1.0, 0.55, damp);
  vec2 g = vec2(d1.r - 0.5, d1.g - 0.5) * mix(0.55, 0.02, pool);
  float rip = 0.0;
  if (uRipple.w > 0.5){ float t = uTime - uRipple.z, r = distance(p, uRipple.xy); float w = r - t * 6.5; rip = exp(-w * w * 1.1) * exp(-t * 1.1) * cos(w * 5.0); }
  float near = exp(-dot(p - uPointer.xy, p - uPointer.xy) * 0.35) * uPointer.z;
  vec2 wv = vec2(texture2D(uNoise, p * 0.23 + uTime * 0.021).b - 0.5, texture2D(uNoise, p * 0.21 - uTime * 0.018).b - 0.5) * (0.018 + 0.10 * near) + normalize(p - uRipple.xy + 1e-3) * rip * 0.09;
  g += wv * pool;
  vec3 n = normalize(vec3(g.x, 1.0, g.y));

  /* light */
  vec3 up = vec3(0.0, 1.0, 0.0);
  float sh = shadow(vW, up), nl = sat(dot(n, uSunDir));
  float d0 = outside(p, uSite[0], vec2(11.6, 8.6)), dA = outside(p, uSite[1], vec2(23.6, 8.6)), dB = outside(p, uSite[2], vec2(11.6, 8.6));
  float occ = 1.0 - 0.55 * exp(-max(d0, 0.0) / 5.0) - 0.4 * exp(-max(dA, 0.0) / 3.0) - 0.4 * exp(-max(dB, 0.0) / 3.0);
  vec3 lit = uSunCol * nl * sh + mix(uHor, uZen, 0.45) * 1.15 * uAmb * max(occ, 0.2);
  lit += (gateLight(vW, up) + pointLights(vW, up));
  vec3 warm = vec3(1.0, 0.78, 0.52) * uIndoor;
  vec3 spill = vec3(exp(-max(d0, 0.0) / 4.2), exp(-max(dA, 0.0) / 3.0) * 0.6, exp(-max(dB, 0.0) / 3.6)) * uSiteLit;
  lit += warm * (spill.x + spill.y + spill.z) * 0.85;
  vec3 c = alb * lit;

  /* who may see what: a line round every site, lit for the ones in scope */
  if (uSites > 0.01){
    vec3 lim = vec3(line(dq0 - 6.5, 0.24, aa), line(dq1 - 8.5, 0.24, aa), line(dq2 - 8.5, 0.24, aa));
    vec3 glow = vec3(exp(-abs(dq0 - 6.5) * 0.9), exp(-abs(dq1 - 8.5) * 0.9), exp(-abs(dq2 - 8.5) * 0.9));
    vec3 in3 = smoothstep(0.1, 0.9, uSiteLit);
    float gl = dot(lim, mix(vec3(0.10), vec3(1.5), in3)) + dot(glow, in3) * 0.22;
    c = mix(c, c * 0.42, uSites * (1.0 - max(max(step(dq0, 6.5) * in3.x, step(dq1, 8.5) * in3.y), step(dq2, 8.5) * in3.z)));
    c += uHv * gl * uSites;
  }

  /* what it reflects */
  float fr = 0.022 + 0.978 * pow(1.0 - sat(dot(n, v)), 5.0);
  vec3 r = reflect(-v, n);
  vec3 refl = air(vec3(r.x, abs(r.y), r.z));
  float rough = mix(mix(0.85, 0.52, damp), 0.0, pool);
  if (uMirrorOn > 0.5){
    vec2 q = vP.xy / vP.w + g * vec2(0.10, 0.22);
    vec3 m = textureLod(uMirror, q, rough * 5.2).rgb;
    if (rough > 0.1){ float s = rough * 0.035; m = (m * 2.0 + textureLod(uMirror, q + vec2(0.0, s), rough * 5.2).rgb + textureLod(uMirror, q - vec2(0.0, s), rough * 5.2).rgb) * 0.25; }
    refl = m;
  }
  float k = mix(mix(0.10, 0.42, damp) * (0.5 + fr), sat(fr * 1.6 + 0.10), pool) * (1.0 - far * 0.5);
  c = mix(c, refl, sat(k) * step(0.5, yard + pool * 0.6 + road * 0.4));
  vec3 h = normalize(v + uSunDir);
  c += min(uSunCol * sh * (pow(sat(dot(n, h)), mix(24.0, 500.0, pool)) * mix(0.05 * damp, 1.6, pool)), vec3(2.5));
  gl_FragColor = safe(vec4(fog(c, vW), 1.0));
}`;

export class Ground {
  mesh: Mesh;
  target: WebGLRenderTarget;
  uniforms: ShaderMaterial['uniforms'];
  private material: ShaderMaterial;
  private cam = new PerspectiveCamera();
  private texM = new Matrix4();
  private view = new Vector3();
  private look = new Vector3();

  constructor(private shared: Shared, detail: Texture) {
    this.target = new WebGLRenderTarget(16, 16, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
    this.uniforms = {
      ...shared, uMirror: { value: this.target.texture }, uMirrorOn: { value: 0 }, uTexM: { value: this.texM }, uDetail: { value: detail },
      uRing: { value: 0 }, uSites: { value: 0 }, uWet: { value: 0.5 },
    };
    this.material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        uniform mat4 uTexM; varying vec3 vW; varying vec4 vP;
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vP = uTexM * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: FRAG,
    });
    this.mesh = new Mesh(new PlaneGeometry(1100, 1100, 8, 8).rotateX(-Math.PI / 2), this.material);
    this.mesh.frustumCulled = false;
  }

  setSize(w: number, h: number) { this.target.setSize(Math.max(8, w), Math.max(8, h)); }

  renderMirror(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    const e = camera.matrixWorld.elements;
    this.view.set(e[12], -e[13], e[14]);
    this.look.set(e[12] - e[8], -(e[13] - e[9]), e[14] - e[10]);
    const c = this.cam;
    c.position.copy(this.view);
    c.up.set(-e[4], e[5], -e[6]);
    c.lookAt(this.look);
    c.near = camera.near; c.far = camera.far;
    c.updateMatrixWorld();
    c.projectionMatrix.copy(camera.projectionMatrix);
    /* the lens shift is vertical too, and the mirror is upside down */
    c.projectionMatrix.elements[9] *= -1;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.texM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.texM.multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.mesh.visible = false;
    this.shared.uClip.value = 1;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, c);
    renderer.setRenderTarget(null);
    this.shared.uClip.value = 0;
    this.mesh.visible = true;
  }

  set mirrorOn(v: boolean) { this.uniforms.uMirrorOn.value = v ? 1 : 0; }
  dispose() { this.mesh.geometry.dispose(); this.material.dispose(); this.target.dispose(); }
}
