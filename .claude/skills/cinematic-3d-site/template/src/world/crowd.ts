import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, Points, ShaderMaterial, type Shape,
} from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { COMMON, PLAZA, SAFE, type Shared } from './atmosphere';
import { ACCENT, MARK, SYMBOL, WORDMARK } from './brandmark';
import type { Body } from './people';

/**
 * The finale. Everyone on site walks out onto the apron and finds a place, and
 * the places are the logo: symbol above, name below, the way a crowd can spell
 * something. Their lights lift off and settle into the lockup as it is really
 * drawn, which then becomes solid.
 *
 * Every person's walk is a pure function of one number, so scrolling back
 * walks them home again. The outlines come from brandmark.ts, which
 * `npm run brand` writes from your logo.
 */

/* The formation on the ground, in metres. Seen from the building looking
   back at the gate, so screen-right is world -x and screen-up is world +z.
   DEPTH stretches it away from the camera, to undo the foreshortening. */
const DEPTH = 1.12;
const GAP = 2.2;
interface Box { x0: number; x1: number; y0: number; y1: number }
const fit = (b: Box | null, w: number, deep: number) => (b ? Math.min(w / (b.x1 - b.x0), deep / ((b.y1 - b.y0) * DEPTH)) : 0);
const both = MARK.symbol && MARK.word;
const SYM = MARK.symbol as Box | null, WORD = MARK.word as Box | null;
const kS = both ? fit(SYM, 23.5, 17.2) : fit(SYM, 28, 25);
const kW = both ? fit(WORD, 34, 8) : fit(WORD, 37, 16);
const deepS = SYM ? (SYM.y1 - SYM.y0) * kS * DEPTH : 0;
const deepW = WORD ? (WORD.y1 - WORD.y0) * kW * DEPTH : 0;
const TOP = (deepS + (both ? GAP : 0) + deepW) / 2;
/** Everything to the right of this belongs to the name. */
const SPLIT = SYM && WORD ? (SYM.x1 + WORD.x0) / 2 : SYM ? Infinity : -Infinity;

/** Lockup units → a spot on the plaza floor. */
function floorOf(x: number, y: number): [number, number] {
  const word = x > SPLIT;
  const b = (word ? WORD : SYM)!, k = word ? kW : kS;
  return [PLAZA.x - (x - (b.x0 + b.x1) / 2) * k, PLAZA.z + TOP - (word && SYM ? deepS + GAP : 0) - (y - b.y0) * k * DEPTH];
}

/** The standing lockup: where it hangs, and how wide it is. */
export const LOCKUP = { x: 0, y: 19.4, z: PLAZA.z + 30 };
const kL = Math.min(37 / MARK.w, 13 / MARK.h);

const rnd = (i: number, s: number) => { const r = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return r - Math.floor(r); };

/** 0 outside, 1 plain, 2 accent, per lockup pixel. */
function raster() {
  const k = Math.min(1610 / MARK.w, 700 / MARK.h), W = Math.ceil(MARK.w * k), H = Math.ceil(MARK.h * k);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.scale(k, k);
  x.fillStyle = '#f00'; x.fill(new Path2D(SYMBOL), 'evenodd'); x.fill(new Path2D(WORDMARK), 'evenodd');
  x.fillStyle = '#0f0'; x.fill(new Path2D(ACCENT), 'evenodd');
  const px = x.getImageData(0, 0, W, H).data;
  const at = (mx: number, my: number) => {
    const i = Math.floor(mx * k), j = Math.floor(my * k);
    if (i < 0 || j < 0 || i >= W || j >= H) return 0;
    const o = (j * W + i) * 4;
    return px[o + 3] < 128 ? 0 : px[o + 1] > 128 ? 2 : 1;
  };
  return { W, H, k, px, at };
}

/** Ranks: a close-packed lattice, clipped to the artwork, at whatever spacing
 *  gives the number of people this machine can draw. */
function ranks(at: (x: number, y: number) => number, want: number) {
  const fill = (d: number) => {
    const out: [number, number, number][] = [];
    const patch = (x0: number, y0: number, w: number, h: number, k: number) => {
      const dx = d / k, dy = (d * 0.866) / (k * DEPTH);
      let row = 0;
      for (let y = y0 + dy * 0.3; y < y0 + h; y += dy, row += 1) {
        for (let x = x0 + (row % 2 ? dx / 2 : 0); x < x0 + w; x += dx) { const t = at(x, y); if (t) out.push([x, y, t]); }
      }
    };
    for (const [b, k] of [[SYM, kS], [WORD, kW]] as const) if (b) patch(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, k);
    return out;
  };
  let lo = 0.3, hi = 2.5;
  for (let i = 0; i < 12; i += 1) { const m = (lo + hi) / 2; if (fill(m).length > want) lo = m; else hi = m; }
  return fill(hi);
}

export class Crowd {
  group = new Group();
  readonly count: number;
  private from: Float32Array;
  private to: Float32Array;
  private body: Body = { x: 0, y: 0, z: 0, heading: 0, walked: 0, idle: 0, scale: 1, inside: 0, id: 0 };
  private embers: Points;
  private solid = new Group();
  private light: ShaderMaterial;
  private faces: ShaderMaterial[] = [];

  constructor(shared: Shared, want: number, embers: number) {
    const art = raster();

    /* ── People ── */
    const spots = ranks(art.at, want);
    const n = spots.length;
    this.count = n;
    const from = new Float32Array(n * 4), to = new Float32Array(n * 4);
    const zs = spots.map(([x, y]) => floorOf(x, y)[1]);
    const zMin = Math.min(...zs), zMax = Math.max(...zs);
    spots.forEach(([x, y, tone], i) => {
      const [tx, tz] = floorOf(x, y);
      to.set([tx + (rnd(i, 1) - 0.5) * 0.08, tz + (rnd(i, 2) - 0.5) * 0.08, tone, rnd(i, 3)], i * 4);
      const order = (tz - zMin) / (zMax - zMin);
      const delay = Math.min(1, order * 0.72 + rnd(i, 4) * 0.28);
      if (rnd(i, 5) < 0.3) {
        /* already on site, somewhere around the plaza */
        from.set([PLAZA.x + (rnd(i, 6) - 0.5) * 50, PLAZA.z + (rnd(i, 7) - 0.4) * 40, 0, delay], i * 4);
      } else from.set([(rnd(i, 6) - 0.5) * 22, 8 - (delay * 0.8 + rnd(i, 7) * 0.2) * 40, 1, delay], i * 4);
    });
    this.from = from; this.to = to;

    /* ── Their light ── */
    const hits: number[] = [];
    for (let i = 0; i < art.W * art.H; i += 1) if (art.px[i * 4 + 3] > 128) hits.push(i);
    const a0 = new Float32Array(embers * 3), a1 = new Float32Array(embers * 3), info = new Float32Array(embers * 2);
    for (let i = 0; i < embers; i += 1) {
      const h = hits[Math.floor(((i + rnd(i, 1)) / embers) * hits.length)] ?? 0;
      const mx = ((h % art.W) + rnd(i, 2)) / art.k, my = (Math.floor(h / art.W) + rnd(i, 3)) / art.k;
      const [fx, fz] = floorOf(mx, my);
      a0.set([fx, 1.8, fz], i * 3);
      a1.set([LOCKUP.x - (mx - MARK.w / 2) * kL, LOCKUP.y - (my - MARK.h / 2) * kL, LOCKUP.z + (rnd(i, 4) - 0.5) * 1.1], i * 3);
      info.set([rnd(i, 8), art.px[h * 4 + 1] > 128 ? 1 : 0], i * 2);
    }
    const eg = new BufferGeometry();
    eg.setAttribute('position', new BufferAttribute(a1, 3));
    eg.setAttribute('aFrom', new BufferAttribute(a0, 3));
    eg.setAttribute('aInfo', new BufferAttribute(info, 2));
    this.light = new ShaderMaterial({
      uniforms: { ...shared, uLift: { value: 0 }, uSolid: { value: 0 }, uPx: { value: 1 } },
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aFrom; attribute vec2 aInfo; uniform float uLift, uSolid, uTime, uPx;
        varying float vA; varying float vTip;
        void main(){
          float t = clamp(uLift * 1.5 - aInfo.x * 0.5, 0.0, 1.0); t = t * t * (3.0 - 2.0 * t);
          vec3 p = mix(aFrom, position, t);
          float mid = sin(t * 3.14159);
          float th = aInfo.x * 50.0 + t * 5.0;
          p += vec3(sin(th) * 2.6, 3.2 * (aInfo.x - 0.2), cos(th) * 2.6) * mid;
          p += vec3(sin(uTime * 0.9 + aInfo.x * 40.0), sin(uTime * 0.7 + aInfo.x * 70.0), 0.0) * 0.045;
          vec4 v = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * v;
          gl_PointSize = uPx * (2.9 + 2.2 * aInfo.x) * 58.0 / -v.z;
          vA = smoothstep(0.0, 0.08, t) * (0.55 + 0.45 * t) * (0.8 + 0.2 * sin(uTime * 2.0 + aInfo.x * 90.0)) * (1.0 - uSolid * 0.94);
          vTip = aInfo.y;
        }`,
      fragmentShader: /* glsl */ `
        precision highp float; ${SAFE} uniform vec3 uHv; varying float vA; varying float vTip;
        void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.12, d) * vA;
          vec3 c = mix(vec3(1.0, 0.96, 0.90), uHv * 1.9, vTip); gl_FragColor = safe(vec4(c * a, 1.0)); }`,
    });
    this.embers = new Points(eg, this.light);
    this.embers.frustumCulled = false;
    this.embers.renderOrder = 9;
    this.group.add(this.embers);

    /* ── The mark, solid ── */
    const loader = new SVGLoader();
    const shapes = (d: string): Shape[] => loader
      .parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`)
      .paths.flatMap((p) => p.toShapes());
    for (const [d, tip] of [[SYMBOL, 0], [WORDMARK, 0], [ACCENT, 1]] as const) {
      if (!d) continue;
      const geo = new ExtrudeGeometry(shapes(d), { depth: 260, bevelEnabled: true, bevelThickness: 16, bevelSize: 9, bevelOffset: -9, bevelSegments: 2, curveSegments: 10 });
      geo.translate(-MARK.w / 2, -MARK.h / 2, -130);
      const mat = new ShaderMaterial({
        uniforms: { ...shared, uSolid: { value: 0 }, uTip: { value: tip } },
        side: DoubleSide,
        vertexShader: /* glsl */ `varying vec3 vW; varying vec3 vN; varying vec3 vL;
          void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: COMMON + /* glsl */ `
          uniform float uSolid, uTip; varying vec3 vW; varying vec3 vN; varying vec3 vL;
          void main(){
            if (uClip > 0.5 && vW.y < 0.02) discard;
            float g = texture2D(uNoise, vL.xy * 0.0011).g * 0.75 + texture2D(uNoise, vL.xy * 0.006).b * 0.25;
            float edge = uSolid * 1.25 - g;
            if (edge < 0.0) discard;
            vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
            if (dot(n, v) < 0.0) n = -n;
            vec3 base = mix(vec3(0.93, 0.925, 0.90), uHv, uTip);
            float front = smoothstep(0.75, 0.95, abs(vL.z) / 146.0) * step(0.6, abs(n.z));
            vec3 c = shade(vW, n, base * 0.8, 0.9, 1.0);
            c += base * mix(0.03, 0.62, front);
            /* sun wrapping round the edges from behind */
            c += uSunCol * pow(1.0 - sat(dot(n, v)), 3.0) * 0.30;
            /* one slow sweep of light across the face */
            float sw = exp(-sq((vL.x * 0.00024 + vL.y * 0.00022 - fract(uTime * 0.09) * 5.0 + 2.2) * 7.0));
            c += base * sw * front * 0.55;
            c += mix(vec3(1.0, 0.93, 0.82), uHv, uTip) * smoothstep(0.10, 0.0, edge) * 2.4 * (1.0 - step(0.999, uSolid));
            gl_FragColor = safe(vec4(c, 1.0));
          }`,
      });
      this.solid.add(new Mesh(geo, mat));
      this.faces.push(mat);
    }
    /* Mirrored in x and y: drawings run right and down, and we face +z. */
    this.solid.scale.set(-kL, -kL, kL);
    this.solid.position.set(LOCKUP.x, LOCKUP.y, LOCKUP.z);
    this.solid.traverse((o) => { o.frustumCulled = false; });
    this.group.add(this.solid);
  }

  /** Where everyone is when the day is `march` of the way to over. */
  walk(march: number, lift: number, time: number, draw: (b: Body) => void) {
    const { from, to, body: b } = this;
    for (let i = 0; i < this.count; i += 1) {
      const o = i * 4, fx = from[o], fz = from[o + 1], inside = from[o + 2] > 0.5, tx = to[o], tz = to[o + 1], r = to[o + 3];
      const t = Math.min(1, Math.max(0, march * 1.75 - from[o + 3] * 0.75));
      /* out through the open ground floor, then straight to a place */
      const dx = fx * 0.9, dz = 10.5;
      const l1 = inside ? Math.hypot(dx - fx, dz - fz) : 0, ax = inside ? dx : fx, az = inside ? dz : fz;
      const l2 = Math.hypot(tx - ax, tz - az);
      const s = (t * t * (3 - 2 * t) * 0.5 + t * 0.5) * (l1 + l2);
      let gx: number, gz: number;
      if (s < l1) { const k = s / l1; b.x = fx + (dx - fx) * k; b.z = fz + (dz - fz) * k; gx = dx - fx; gz = dz - fz; } else { const k = (s - l1) / Math.max(l2, 1e-3); b.x = ax + (tx - ax) * k; b.z = az + (tz - az) * k; gx = tx - ax; gz = tz - az; }
      if (inside && b.z < 2.4 && Math.abs(b.x) < 12) continue; // still indoors, behind the core
      const there = Math.min(1, Math.max(0, (t - 0.93) / 0.07));
      const n = Math.hypot(gx, gz) || 1;
      gx = (gx / n) * (1 - there); gz = (gz / n) * (1 - there) - there; // everyone ends up facing the building
      b.heading = t > 0 ? Math.atan2(gx, gz) : r * 6.283;
      b.y = 0; b.id = i; b.scale = 0.95 + r * 0.09;
      b.idle = t <= 0 || there > 0 ? (t <= 0 ? 1 : there) : 0;
      b.walked = s + r * 3;
      const run = Math.exp(-(((((time * 0.16) % 1) * 60 - 28 - (tz - PLAZA.z)) * 0.22) ** 2));
      const g = there * (0.62 + 0.36 * run) * (1 - 0.6 * lift);
      b.glow = -(to[o + 2] > 1.5 ? 1 + g : g);
      draw(b);
    }
  }

  set px(v: number) { this.light.uniforms.uPx.value = v; }

  /** lift: light leaving the ground. solid: the mark itself. */
  update(on: boolean, lift: number, solid: number, px: number, py: number) {
    this.group.visible = on;
    if (!on) return;
    this.light.uniforms.uLift.value = lift;
    this.light.uniforms.uSolid.value = solid;
    this.embers.visible = lift > 0.001;
    this.solid.visible = solid > 0.001;
    this.faces.forEach((m) => { m.uniforms.uSolid.value = solid; });
    this.solid.rotation.set(py * 0.10, (1 - solid) * 0.22 - px * 0.20, 0);
  }
}
