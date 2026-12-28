import {
  Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, RepeatWrapping, RGBAFormat,
  UnsignedByteType, Vector3, Vector4, type Texture,
} from 'three';
import { THEME } from '../theme';

/**
 * Everything the materials agree on.
 *
 * There are no three.js lights in this world. Every shader calls the same
 * `shade()` with the same sun, sky and gate light, and every shader dissolves
 * into the same `sky()` with distance. That is what makes rock, water, people
 * and mist read as one photograph rather than as objects placed in a scene.
 */

/* ── Where things are ──
   Metres, y up. The day starts outside the gate, looking down -z. */
export const GATE_Z = 64;
export const PLAZA = { x: 0, z: 42 };
/** The pass, standing in the forecourt. */
export const PASS = { x: 7.4, y: 3.15, z: 80 };

/** A tileable 256² field: R and G are fbm at two scales, B is fine grain,
 *  A is ridged. Generated once, sampled everywhere, instead of evaluating
 *  noise per pixel. */
export function makeNoise(size = 256): DataTexture {
  const hash = (x: number, y: number, s: number) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const noise = (x: number, y: number, period: number, s: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const w = (n: number) => ((n % period) + period) % period;
    const a = hash(w(xi), w(yi), s), b = hash(w(xi + 1), w(yi), s);
    const c = hash(w(xi), w(yi + 1), s), d = hash(w(xi + 1), w(yi + 1), s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x: number, y: number, base: number, oct: number, s: number, ridge = false) => {
    let sum = 0, amp = 0.5, f = base, norm = 0;
    for (let o = 0; o < oct; o += 1) {
      let n = noise((x / size) * f, (y / size) * f, f, s + o);
      if (ridge) n = 1 - Math.abs(n * 2 - 1);
      sum += n * amp; norm += amp; amp *= 0.5; f *= 2;
    }
    return sum / norm;
  };
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      data[i] = fbm(x, y, 4, 5, 1) * 255;
      data[i + 1] = fbm(x, y, 8, 4, 17) * 255;
      data[i + 2] = fbm(x, y, 48, 2, 31) * 255;
      data[i + 3] = fbm(x, y, 6, 4, 53, true) * 255;
    }
  }
  const t = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** The one accent. `npm run brand` sets it. */
export const ACCENT = new Color(THEME.accent);
export const AMBER = new Color('#FF8A3C');

export interface Shared {
  [uniform: string]: { value: unknown };
  uTime: { value: number };
  uForm: { value: number };
  uSunDir: { value: Vector3 };
  uSunCol: { value: Color };
  uZen: { value: Color };
  uHor: { value: Color };
  uAmb: { value: number };
  uFogDen: { value: number };
  uFogFall: { value: number };
  uLamp: { value: number };
  uCloud: { value: number };
  uNoise: { value: Texture };
  uHv: { value: Color };
  uShadow: { value: Texture | null };
  uShadowM: { value: Matrix4 };
  uShadowOn: { value: number };
  uClip: { value: number };
  uIndoor: { value: number };
  uTape: { value: number };
  uHold: { value: Vector4 };
  uSite: { value: Vector4[] };
  uSiteLit: { value: Vector3 };
  uPt: { value: Vector4[] };
  uPtC: { value: Color[] };
  uPointer: { value: Vector4 };
  uRipple: { value: Vector4 };
}

export const makeShared = (noise: Texture): Shared => ({
  uTime: { value: 0 },
  uForm: { value: 0 },
  uSunDir: { value: new Vector3(0, 0.1, -1) },
  uSunCol: { value: new Color(1, 1, 1) },
  uZen: { value: new Color() },
  uHor: { value: new Color() },
  uAmb: { value: 1 },
  uFogDen: { value: 0.01 },
  uFogFall: { value: 0.06 },
  uLamp: { value: 0 },
  uCloud: { value: 0.5 },
  uNoise: { value: noise },
  uHv: { value: ACCENT },
  uShadow: { value: null },
  uShadowM: { value: new Matrix4() },
  uShadowOn: { value: 0 },
  uClip: { value: 0 },
  uIndoor: { value: 1 },
  uTape: { value: 0 },
  uHold: { value: new Vector4(0, 0, 0, 0) },
  uSite: { value: [new Vector4(), new Vector4(), new Vector4()] },
  uSiteLit: { value: new Vector3(1, 1, 1) },
  uPt: { value: [new Vector4(), new Vector4(), new Vector4()] },
  uPtC: { value: [new Color(0, 0, 0), new Color(0, 0, 0), new Color(0, 0, 0)] },
  uPointer: { value: new Vector4(0, 0, 0, 0) },
  uRipple: { value: new Vector4(0, 0, -100, 0) },
});

/** The last word on every colour written. One invalid number in a half-float
 *  buffer is spread over the whole frame by the bloom, so it is stopped here,
 *  by its bits: compilers are allowed to optimise isnan() away. */
export const SAFE = /* glsl */ `
float okf(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u ? 0.0 : clamp(x, 0.0, 64.0); }
vec4 safe(vec4 c){ return vec4(okf(c.r), okf(c.g), okf(c.b), min(okf(c.a), 1.0)); }
`;

/** Uniform block + sky, light and fog. Prepended to every fragment shader. */
export const COMMON = /* glsl */ `
precision highp float;
#define GATE_Z ${GATE_Z.toFixed(1)}
${SAFE}
uniform float uTime, uAmb, uFogDen, uFogFall, uLamp, uShadowOn, uClip, uCloud, uIndoor, uTape;
uniform vec4 uHold;
uniform vec3 uSunDir, uSunCol, uZen, uHor, uHv;
uniform sampler2D uNoise;
uniform sampler2D uShadow;
uniform mat4 uShadowM;
uniform vec4 uPt[3];
uniform vec3 uPtC[3];

float sat(float x){ return clamp(x, 0.0, 1.0); }
float sq(float x){ return x * x; }

/* The air itself. Used for the dome and for everything's distance colour. */
vec3 air(vec3 rd){
  float y = max(rd.y, 0.0);
  vec3 c = mix(uHor, uZen, 1.0 - exp(-y * 3.4));
  float s = sat(dot(rd, uSunDir));
  float low = 1.0 - smoothstep(0.0, 0.5, uSunDir.y);
  c += uSunCol * (pow(s, 8.0) * 0.032 + pow(s, 40.0) * 0.16) * mix(0.35, 1.0, low);
  return c;
}

vec3 fog(vec3 c, vec3 wp){
  vec3 v = wp - cameraPosition;
  float d = length(v);
  vec3 rd = v / max(d, 1e-4);
  float k = uFogFall * rd.y;
  float path = abs(k) > 1e-4 ? (1.0 - exp(-d * k)) / k : d;
  float amt = uFogDen * exp(-uFogFall * max(cameraPosition.y, 0.0)) * path;
  float f = 1.0 - exp(-max(amt, 0.0));
  return mix(c, air(normalize(vec3(rd.x, max(rd.y, 0.015), rd.z))), f);
}

float shadow(vec3 wp, vec3 n){
  if (uShadowOn < 0.5) return 1.0;
  vec4 p = uShadowM * vec4(wp + n * 0.12, 1.0);
  vec3 q = p.xyz / p.w;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831;
  float sum = 0.0;
  for (int i = 0; i < 6; i++){
    float r = sqrt((float(i) + 0.5) / 6.0) * 0.0021;
    float t = a + float(i) * 2.39996;
    sum += step(q.z - 0.0009, texture2D(uShadow, q.xy + vec2(cos(t), sin(t)) * r).r);
  }
  return sum / 6.0;
}

/* The gate's luminous edges, as real line lights: closest point on each
   segment, inverse-square, lambert. */
vec3 gateLight(vec3 wp, vec3 n){
  vec3 sum = vec3(0.0);
  if (abs(wp.z - GATE_Z) > 30.0 || uLamp < 0.01) return sum;
  for (int i = 0; i < 3; i++){
    vec3 a = i == 2 ? vec3(-4.4, 4.1, GATE_Z) : vec3(i == 0 ? -4.56 : 4.56, 0.2, GATE_Z);
    vec3 b = i == 2 ? vec3(4.4, 4.1, GATE_Z) : vec3(a.x, 4.1, GATE_Z);
    vec3 ab = b - a;
    vec3 l = a + ab * sat(dot(wp - a, ab) / dot(ab, ab)) - wp;
    float d2 = dot(l, l);
    sum += (0.2 + 0.8 * sat(dot(n, l) / sqrt(d2 + 0.01))) / (0.9 + d2 * 0.55);
  }
  return uHv * sum * uLamp * 0.55;
}

/* Tangent-space detail without tangents: the frame comes from how position
   and uv change across the pixel. */
vec3 bend(vec3 n, vec3 p, vec2 uv, vec3 t, float k){
  vec2 q = vec2(uv.x, 1.0 - uv.y);
  vec3 dp1 = dFdx(p), dp2 = dFdy(p); vec2 d1 = dFdx(q), d2 = dFdy(q);
  vec3 a = cross(dp2, n), b = cross(n, dp1);
  vec3 T = a * d1.x + b * d2.x, B = a * d1.y + b * d2.y;
  float m = max(dot(T, T), dot(B, B));
  if (m < 1e-12) return n;
  float inv = 1.0 / sqrt(m);
  return normalize(n + (T * t.x + B * t.y) * inv * k);
}

vec3 pointLights(vec3 wp, vec3 n){
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 3; i++){
    vec3 l = uPt[i].xyz - wp;
    float d2 = dot(l, l);
    sum += uPtC[i] * (0.2 + 0.8 * sat(dot(n, l) / sqrt(d2 + 0.01))) / (1.0 + d2 * uPt[i].w);
  }
  return sum;
}

vec3 shade(vec3 wp, vec3 n, vec3 alb, float gloss, float ao){
  vec3 v = normalize(cameraPosition - wp);
  float nl = dot(n, uSunDir);
  float sh = nl > 0.0 ? shadow(wp, n) : 0.0;
  vec3 c = alb * uSunCol * sat(nl) * sh;
  vec3 up = mix(uHor, uZen, 0.45) * 1.15;
  vec3 amb = mix(uHor * 0.34, up, n.y * 0.5 + 0.5);
  /* the bright side of the sky, even when the sun itself is not on it */
  amb += (uSunCol * 0.035 + uHor * 0.22) * sq(sat(dot(n, normalize(vec3(uSunDir.x, 0.25, uSunDir.z))) * 0.5 + 0.5));
  c += alb * amb * uAmb * ao;
  c += alb * (gateLight(wp, n) + pointLights(wp, n)) * mix(0.4, 1.0, ao);
  /* a little mirror of the actual sky, plus the sun's glint */
  float fr = 0.03 + 0.97 * pow(1.0 - sat(dot(n, v)), 5.0);
  vec3 r = reflect(-v, n);
  c += air(vec3(r.x, abs(r.y), r.z)) * fr * gloss * ao * 0.85;
  vec3 h = normalize(v + uSunDir);
  c += uSunCol * pow(sat(dot(n, h)), 70.0) * gloss * sh * 1.6;
  return c;
}
`;

/** Nothing below the ground appears in its reflection. */
export const CLIP = 'if (uClip > 0.5 && vW.y < 0.015) discard;';
