import { Color, Vector3 } from 'three';

/**
 * The script: where the camera is and what time it is, as a function of `u`.
 *
 * One working day. The sun comes up behind the building and goes down on the
 * other side of the gate, so the reader walks in at dawn and looks back out at
 * dusk.
 */

interface Cam { u: number; p: [number, number, number]; l: [number, number, number]; fov: number; s?: [number, number]; sp?: [number, number]; d?: number }

/* s: where the subject sits on a wide screen, in half-screens from centre.
   sp: the same on a portrait one, where copy takes the lower half.
   d: how much further back a portrait camera stands, to keep a wide subject in;
   negative widens the lens instead, where there is a wall behind it. */
const CAMS: Cam[] = [
  { u: 0.00, p: [-1.5, 2.5, 96], l: [0, 11.6, 0], fov: 30, s: [0.46, 0.10], sp: [0, 0.34] },
  { u: 0.50, p: [1.4, 2.9, 91], l: [0.6, 10.8, 0], fov: 31, s: [0.10, 0.10], sp: [0, 0.32] },
  { u: 1.00, p: [4.0, 3.2, 88.6], l: [7.4, 3.15, 80], fov: 34, s: [0.36, 0], sp: [0, 0.46], d: 0.34 },
  { u: 1.45, p: [5.6, 3.5, 88.2], l: [7.4, 3.15, 80], fov: 34, s: [0.36, 0], sp: [0, 0.46], d: 0.34 },
  { u: 1.90, p: [7.0, 3.3, 88.0], l: [7.4, 3.15, 80], fov: 34, s: [0.36, 0], sp: [0, 0.46], d: 0.34 },
  { u: 2.05, p: [6.2, 3.0, 76], l: [2.2, 2.0, 62], fov: 38, s: [0.26, 0], sp: [0, 0.40] },
  { u: 2.16, p: [8.4, 2.7, 65.5], l: [1.6, 1.5, 65.0], fov: 36, s: [0.30, -0.16], sp: [0, 0.44] },
  { u: 2.32, p: [5.6, 1.95, 56.4], l: [1.4, 1.24, 64.2], fov: 34, s: [0.33, -0.26], sp: [0, 0.46] },
  { u: 2.80, p: [4.2, 1.7, 55.2], l: [1.4, 1.2, 64.2], fov: 33, s: [0.31, -0.26], sp: [0, 0.46] },
  { u: 2.96, p: [15, 5.4, 55], l: [-3, 4.0, 40], fov: 42, s: [0.2, 0], sp: [0, 0.2] },
  { u: 3.14, p: [30, 15, 50], l: [0, 13, 4], fov: 40, s: [0.28, 0], sp: [0, 0.3], d: 0.2 },
  { u: 3.42, p: [43, 33, 64], l: [0, 17.6, 0], fov: 38.5, s: [0.34, -0.06], sp: [0, 0.40], d: 0.42 },
  { u: 3.80, p: [59, 35, 49], l: [0, 17.6, 0], fov: 38.5, s: [0.34, -0.06], sp: [0, 0.40], d: 0.42 },
  { u: 4.02, p: [42, 62, 60], l: [0, 6, -14], fov: 42, s: [0.24, 0], sp: [0, 0.3], d: 0.2 },
  { u: 4.30, p: [20, 84, 84], l: [-3, 2, -26], fov: 45, s: [0.30, -0.16], sp: [0, 0.40], d: 0.5 },
  { u: 4.84, p: [-2, 80, 88], l: [-3, 2, -26], fov: 45, s: [0.30, -0.16], sp: [0, 0.40], d: 0.5 },
  { u: 5.08, p: [-22, 30, 68], l: [0, 2, 30], fov: 40, s: [0.28, 0], sp: [0, 0.42], d: 0.2 },
  { u: 5.36, p: [-15, 13.5, 60], l: [0, 1.4, 33], fov: 40, s: [0.32, 0], sp: [0, 0.44], d: 0.3 },
  { u: 5.90, p: [-6, 15.5, 62], l: [0, 1.4, 33], fov: 40, s: [0.32, 0], sp: [0, 0.44], d: 0.3 },
  { u: 6.10, p: [16, 3.4, 58], l: [-4, 11, 0], fov: 40, s: [0.1, 0.05], sp: [0, 0.2] },
  { u: 6.90, p: [20, 3.0, 54], l: [-4, 11, 0], fov: 40, s: [0.1, 0.05], sp: [0, 0.2] },
  { u: 7.00, p: [22, 24, 12], l: [0, 3, 46], fov: 44, s: [0, 0], sp: [0, 0.1], d: 0.2 },
  { u: 7.18, p: [10, 38, 9], l: [0, 0, 44], fov: 39, s: [0, 0], sp: [0, 0.1], d: 0.4 },
  { u: 7.35, p: [0, 45, 12], l: [0, 0, 42], fov: 35, s: [0, 0], sp: [0, 0.1], d: 0.46 },
  { u: 7.45, p: [0, 43, 12], l: [0, 0, 42], fov: 35, s: [0, 0], sp: [0, 0.1], d: 0.46 },
  { u: 7.68, p: [0, 9.4, 14.5], l: [0, 13.4, 70], fov: 41, s: [0, 0.18], sp: [0, 0.3], d: -0.24 },
  { u: 8.00, p: [0, 8.8, 15.5], l: [0, 13.4, 70], fov: 41, s: [0, 0.18], sp: [0, 0.3], d: -0.24 },
];

interface Light {
  u: number;
  /** Sun: degrees from -z towards +x, and elevation. */
  az: number; el: number;
  sun: string; sunK: number; zen: string; zenK: number; hor: string; horK: number;
  amb: number; fog: number; fall: number; lamp: number; cloud: number; exp: number; rays: number; bloom: number;
  /** The buildings' own lights, and how much water is lying about. */
  indoor: number; wet: number;
}

const LIGHTS: Light[] = [
  { u: 0.0, az: 58, el: 14, sun: '#FFDDB6', sunK: 3.6, zen: '#5F7D90', zenK: 0.52, hor: '#B4C0C6', horK: 0.56, amb: 1.15, fog: 0.0064, fall: 0.016, lamp: 1.0, cloud: 0.7, exp: 1.0, rays: 0.10, bloom: 0.34, indoor: 3.0, wet: 0.56 },
  { u: 0.6, az: 60, el: 15, sun: '#FFDFBC', sunK: 3.6, zen: '#5F7D90', zenK: 0.52, hor: '#B4C0C6', horK: 0.52, amb: 1.15, fog: 0.0070, fall: 0.016, lamp: 1.0, cloud: 0.7, exp: 1.0, rays: 0.10, bloom: 0.34, indoor: 3.0, wet: 0.56 },
  { u: 1.4, az: 58, el: 20, sun: '#FFE6CB', sunK: 3.0, zen: '#54697A', zenK: 0.36, hor: '#8E9AA0', horK: 0.27, amb: 1.0, fog: 0.0115, fall: 0.026, lamp: 0.9, cloud: 0.6, exp: 1.0, rays: 0.0, bloom: 0.32, indoor: 2.6, wet: 0.56 },
  { u: 2.4, az: 46, el: 30, sun: '#FFE9CF', sunK: 3.0, zen: '#6A808E', zenK: 0.50, hor: '#A3AFB4', horK: 0.38, amb: 1.1, fog: 0.0075, fall: 0.026, lamp: 1.0, cloud: 0.6, exp: 1.0, rays: 0.0, bloom: 0.32, indoor: 2.6, wet: 0.54 },
  { u: 3.4, az: 118, el: 36, sun: '#FFF1E0', sunK: 2.5, zen: '#62788A', zenK: 0.42, hor: '#97A4AB', horK: 0.32, amb: 0.95, fog: 0.0066, fall: 0.022, lamp: 0.9, cloud: 0.6, exp: 1.0, rays: 0.0, bloom: 0.34, indoor: 3.0, wet: 0.52 },
  { u: 4.3, az: 128, el: 38, sun: '#FFF4E6', sunK: 2.1, zen: '#6C818F', zenK: 0.42, hor: '#9AA6AC', horK: 0.34, amb: 0.95, fog: 0.0036, fall: 0.012, lamp: 0.9, cloud: 0.6, exp: 0.95, rays: 0.0, bloom: 0.32, indoor: 3.0, wet: 0.50 },
  { u: 4.85, az: 134, el: 36, sun: '#FFF4E6', sunK: 2.1, zen: '#6C818F', zenK: 0.42, hor: '#9AA6AC', horK: 0.34, amb: 0.95, fog: 0.0036, fall: 0.012, lamp: 0.9, cloud: 0.6, exp: 0.95, rays: 0.0, bloom: 0.32, indoor: 3.0, wet: 0.50 },
  { u: 5.3, az: 226, el: 34, sun: '#D8E2E6', sunK: 1.5, zen: '#465966', zenK: 0.34, hor: '#77858C', horK: 0.25, amb: 1.1, fog: 0.0085, fall: 0.026, lamp: 0.9, cloud: 0.9, exp: 1.0, rays: 0.0, bloom: 0.36, indoor: 3.0, wet: 0.58 },
  { u: 5.9, az: 230, el: 30, sun: '#E2DDD2', sunK: 1.6, zen: '#465966', zenK: 0.34, hor: '#7B868A', horK: 0.25, amb: 1.1, fog: 0.0085, fall: 0.026, lamp: 0.9, cloud: 0.9, exp: 1.0, rays: 0.0, bloom: 0.36, indoor: 3.0, wet: 0.58 },
  { u: 6.4, az: 210, el: 12, sun: '#FFC592', sunK: 2.6, zen: '#3A4F5F', zenK: 0.30, hor: '#7F7F80', horK: 0.22, amb: 0.9, fog: 0.0085, fall: 0.03, lamp: 1.0, cloud: 0.9, exp: 1.0, rays: 0.0, bloom: 0.42, indoor: 3.2, wet: 0.58 },
  { u: 7.0, az: 192, el: 9, sun: '#FFB582', sunK: 2.6, zen: '#30495C', zenK: 0.32, hor: '#8A8B90', horK: 0.30, amb: 1.1, fog: 0.0052, fall: 0.03, lamp: 1.1, cloud: 1.0, exp: 1.0, rays: 0.08, bloom: 0.42, indoor: 3.0, wet: 0.56 },
  { u: 7.45, az: 196, el: 7, sun: '#FFB88C', sunK: 2.8, zen: '#46687E', zenK: 0.46, hor: '#959BA3', horK: 0.36, amb: 1.4, fog: 0.0048, fall: 0.03, lamp: 1.2, cloud: 1.0, exp: 1.0, rays: 0.10, bloom: 0.38, indoor: 3.0, wet: 0.60 },
  { u: 7.7, az: 181, el: 2.4, sun: '#FFA470', sunK: 1.9, zen: '#1C4866', zenK: 0.46, hor: '#8E7468', horK: 0.24, amb: 0.8, fog: 0.0050, fall: 0.03, lamp: 1.2, cloud: 1.0, exp: 1.0, rays: 0.10, bloom: 0.42, indoor: 3.0, wet: 0.72 },
  { u: 8.0, az: 180, el: 1.8, sun: '#FFA470', sunK: 1.9, zen: '#1C4866', zenK: 0.46, hor: '#8E7468', horK: 0.24, amb: 0.8, fog: 0.0050, fall: 0.03, lamp: 1.2, cloud: 1.0, exp: 1.0, rays: 0.10, bloom: 0.42, indoor: 3.0, wet: 0.72 },
];

const prep = LIGHTS.map((k) => ({
  ...k,
  sunC: new Color(k.sun).multiplyScalar(k.sunK),
  zenC: new Color(k.zen).multiplyScalar(k.zenK),
  horC: new Color(k.hor).multiplyScalar(k.horK),
}));

export interface Shot {
  pos: Vector3; look: Vector3; fov: number; dolly: number; sx: number; sy: number; px: number; py: number;
  sunDir: Vector3; sun: Color; zen: Color; hor: Color;
  amb: number; fog: number; fall: number; lamp: number; cloud: number; exp: number; rays: number; bloom: number; indoor: number; wet: number;
}
export const makeShot = (): Shot => ({
  pos: new Vector3(), look: new Vector3(), fov: 40, dolly: 0, sx: 0, sy: 0, px: 0, py: 0,
  sunDir: new Vector3(), sun: new Color(), zen: new Color(), hor: new Color(),
  amb: 1, fog: 0, fall: 0, lamp: 0, cloud: 0, exp: 1, rays: 0, bloom: 0, indoor: 1, wet: 0.5,
});

/** A cubic through uneven knots that never overshoots one, so the camera
 *  comes to rest where it was told to instead of swinging past and back. */
const slope = (a: number, b: number, c: number, ua: number, ub: number, uc: number) => {
  const d0 = (b - a) / (ub - ua), d1 = (c - b) / (uc - ub);
  if (d0 * d1 <= 0) return 0;
  const w0 = 2 * (uc - ub) + (ub - ua), w1 = (uc - ub) + 2 * (ub - ua);
  return (w0 + w1) / (w0 / d0 + w1 / d1);
};
const cubic = (p0: number, p1: number, p2: number, p3: number, u0: number, u1: number, u2: number, u3: number, t: number) => {
  const d = u2 - u1;
  const m1 = slope(p0, p1, p2, u0, u1, u2) * d;
  const m2 = slope(p1, p2, p3, u1, u2, u3) * d;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
};
const seg = (keys: { u: number }[], u: number) => {
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1].u) i += 1;
  return i;
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function sample(uIn: number, out: Shot): Shot {
  const u = Math.min(8, Math.max(0, uIn));
  {
    const i = seg(CAMS, u);
    const k1 = CAMS[i], k2 = CAMS[i + 1], k0 = CAMS[Math.max(0, i - 1)], k3 = CAMS[Math.min(CAMS.length - 1, i + 2)];
    const u0 = i === 0 ? k1.u - 0.5 : k0.u, u3 = i + 2 > CAMS.length - 1 ? k2.u + 0.5 : k3.u;
    const t = (u - k1.u) / (k2.u - k1.u);
    const c = (a: number, b: number, d: number, e: number) => cubic(a, b, d, e, u0, k1.u, k2.u, u3, t);
    out.pos.set(c(k0.p[0], k1.p[0], k2.p[0], k3.p[0]), c(k0.p[1], k1.p[1], k2.p[1], k3.p[1]), c(k0.p[2], k1.p[2], k2.p[2], k3.p[2]));
    out.look.set(c(k0.l[0], k1.l[0], k2.l[0], k3.l[0]), c(k0.l[1], k1.l[1], k2.l[1], k3.l[1]), c(k0.l[2], k1.l[2], k2.l[2], k3.l[2]));
    const e = t * t * (3 - 2 * t);
    out.fov = mix(k1.fov, k2.fov, e);
    out.dolly = mix(k1.d ?? 0, k2.d ?? 0, e);
    const s1 = k1.s ?? [0, 0], s2 = k2.s ?? [0, 0], q1 = k1.sp ?? [0, 0.1], q2 = k2.sp ?? [0, 0.1];
    out.sx = mix(s1[0], s2[0], e); out.sy = mix(s1[1], s2[1], e);
    out.px = mix(q1[0], q2[0], e); out.py = mix(q1[1], q2[1], e);
  }
  {
    const i = seg(prep, u);
    const a = prep[i], b = prep[i + 1];
    const t0 = Math.min(1, Math.max(0, (u - a.u) / (b.u - a.u)));
    const t = t0 * t0 * (3 - 2 * t0);
    const az = (mix(a.az, b.az, t) * Math.PI) / 180, el = (mix(a.el, b.el, t) * Math.PI) / 180;
    out.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    out.sun.lerpColors(a.sunC, b.sunC, t);
    out.zen.lerpColors(a.zenC, b.zenC, t);
    out.hor.lerpColors(a.horC, b.horC, t);
    out.amb = mix(a.amb, b.amb, t); out.fog = mix(a.fog, b.fog, t); out.fall = mix(a.fall, b.fall, t);
    out.lamp = mix(a.lamp, b.lamp, t); out.cloud = mix(a.cloud, b.cloud, t); out.exp = mix(a.exp, b.exp, t);
    out.rays = mix(a.rays, b.rays, t); out.bloom = mix(a.bloom, b.bloom, t);
    out.indoor = mix(a.indoor, b.indoor, t); out.wet = mix(a.wet, b.wet, t);
  }
  return out;
}
