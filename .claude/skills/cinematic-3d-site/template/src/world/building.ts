import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Mesh, BoxGeometry,
  ShaderMaterial, Vector4, type Texture, type Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CLIP, COMMON, type Shared } from './atmosphere';
import type { Kit } from './kit';

/**
 * Buildings you can see into.
 *
 * Every façade is made of precast panels, and every panel is its own object
 * on its own spring. Near the pointer they lift off and hang in the air, and
 * behind them are lit floors with people working on them.
 */
export const PW = 3, PH = 3.4, PD = 0.32, FX = 24, FZ = 18;
const HX = FX / 2, HZ = FZ / 2;

interface Unit { site: 0 | 1 | 2; x: number; z: number; rot: number; storeys: number; clad: [number, number]; skip?: ('l' | 'r')[] }

/** Head office, the depot, and a project still going up. */
export const SITES = [
  { x: 0, z: 0, rot: -0.44, hx: HX, hz: HZ },
  { x: -50, z: -52, rot: 0.34, hx: HX * 2, hz: HZ },
  { x: 44, z: -58, rot: -0.16, hx: HX, hz: HZ },
] as const;
/** From a building's own axes to the world's. */
export const toWorld = (site: number, x: number, z: number): [number, number] => {
  const t = SITES[site], c = Math.cos(t.rot), s = Math.sin(t.rot);
  return [t.x + x * c + z * s, t.z - x * s + z * c];
};
const side = (s: number, along: number) => {
  const a = SITES[s];
  return { x: a.x + Math.cos(a.rot) * along, z: a.z - Math.sin(a.rot) * along };
};
const UNITS: Unit[] = [
  { site: 0, x: 0, z: 0, rot: SITES[0].rot, storeys: 7, clad: [1, 6] },
  { site: 1, ...side(1, -HX), rot: SITES[1].rot, storeys: 2, clad: [0, 1], skip: ['r'] },
  { site: 1, ...side(1, HX), rot: SITES[1].rot, storeys: 2, clad: [0, 1], skip: ['l'] },
  { site: 2, x: SITES[2].x, z: SITES[2].z, rot: SITES[2].rot, storeys: 9, clad: [1, 4] },
];
export const STOREYS = UNITS[0].storeys;

const rnd = (i: number, s: number) => { const r = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return r - Math.floor(r); };

/* Both the panels and their glass move the same way. */
const MOVE = /* glsl */ `
attribute vec4 aHome;  // x y z, facing
attribute vec4 aRand;
attribute vec4 aMove;  // how far open, storey lift, storey slide, light inside
attribute float aFold; // let down on its bottom edge, like a drawbridge
uniform float uTime;
void panel(inout vec3 p, inout vec3 n){
  float o = aMove.x, k = min(o, 1.6);
  float bob = sin(uTime * 0.7 + aRand.x * 40.0) * 0.07 * min(o, 1.0);
  float ax = k * (aRand.x - 0.5) * 0.62 + bob * 0.5, ay = k * (aRand.y - 0.5) * 0.72, az = k * (aRand.z - 0.5) * 0.20 + max(o - 2.0, 0.0) * (aRand.z - 0.5) * 0.5;
  float c = cos(ax), s = sin(ax);
  p.yz = mat2(c, s, -s, c) * p.yz; n.yz = mat2(c, s, -s, c) * n.yz;
  c = cos(az); s = sin(az);
  p.xy = mat2(c, s, -s, c) * p.xy; n.xy = mat2(c, s, -s, c) * n.xy;
  c = cos(ay); s = sin(ay);
  p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz;
  if (aFold > 0.001){
    float f = aFold * 1.545; c = cos(f); s = sin(f); p.y += 1.68;
    p.yz = vec2(p.y * c - p.z * s, p.z * c + p.y * s); n.yz = vec2(n.y * c - n.z * s, n.z * c + n.y * s);
    p.y -= 1.68; p.z += 0.22 * aFold;
  }
  p += vec3((aRand.w - 0.5) * o * 0.9, (aRand.y - 0.42) * o * 1.1 + bob, o * (1.7 + aRand.x * 1.1));
  p.z += aMove.z;
  c = cos(aHome.w); s = sin(aHome.w);
  mat3 r = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  p = r * p + aHome.xyz; p.y += aMove.y; n = r * n;
}`;

const depthOf = (vertex: string, uniforms: ShaderMaterial['uniforms']) => new ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }' });

interface Panel { front: boolean; order: number; fold: number; unit: number; storey: number; x: number; y: number; z: number; ry: number; open: number; vel: number; held: number; mesh: number; slot: number; delay: number }

export class Buildings {
  group = new Group();
  /** Which storey the pointer is on, in the exploded view. */
  over = -1;
  private panels: Panel[] = [];
  private move: InstancedBufferAttribute[] = [];
  private fold: InstancedBufferAttribute[] = [];
  private floors: { mesh: InstancedMesh; move: InstancedBufferAttribute }[] = [];
  private storeys: { unit: number; k: number }[] = [];
  private roof: Mesh[] = [];
  private lifts: number[][] = UNITS.map((u) => new Array(u.storeys + 1).fill(0) as number[]);
  private slides = new Float32Array(16);
  private pulled = -1;
  private lit = [1, 1, 1];
  private far: { mesh: InstancedMesh; near: number; all: number }[] = [];
  private hit = new Vector4();

  constructor(private shared: Shared, kit: Kit, detail: Texture) {
    /* ── Panels ── */
    const homes: [number[], number[]] = [[], []], rands: [number[], number[]] = [[], []];
    UNITS.forEach((u, ui) => {
      const c = Math.cos(u.rot), s = Math.sin(u.rot);
      const put = (lx: number, lz: number, ry: number, k: number, i: number) => {
        const n = this.panels.length;
        /* the ribbed panel lands in runs, the way a real elevation does */
        const kind = rnd(Math.floor(i / 2) + k * 13 + ui * 71, 9) < 0.36 ? 1 : 0;
        const x = u.x + lx * c + lz * s, z = u.z - lx * s + lz * c, y = k * PH + PH / 2 - 0.14, a = ry + u.rot;
        const slot = homes[kind].length / 4;
        homes[kind].push(x, y, z, a);
        rands[kind].push(rnd(n, 1), rnd(n, 2), rnd(n, 3), rnd(n, 4));
        this.panels.push({ front: i < 8, order: (i % 28) / 28, fold: 0, unit: ui, storey: k, x, y, z, ry: a, open: 0, vel: 0, held: 0, mesh: kind, slot, delay: rnd(n, 5) * 0.35 + (k / 8) * 0.65 });
      };
      for (let k = u.clad[0]; k <= u.clad[1]; k += 1) {
        for (let i = 0; i < FX / PW; i += 1) {
          const x = -HX + (i + 0.5) * PW;
          const door = u.site === 1 && k === 0 && (i === 2 || i === 3 || i === 5);
          if (!door) put(x, HZ, 0, k, i);
          put(-x, -HZ, Math.PI, k, i + 8);
        }
        for (let i = 0; i < FZ / PW; i += 1) {
          const z = -HZ + (i + 0.5) * PW;
          if (!u.skip?.includes('r')) put(HX, -z, Math.PI / 2, k, i + 16);
          if (!u.skip?.includes('l')) put(-HX, z, -Math.PI / 2, k, i + 24);
        }
      }
    });
    [kit.mesh.panelA, kit.mesh.panelB].forEach((base, t) => {
      const n = homes[t].length / 4;
      const g = base.clone();
      const mv = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
      mv.setUsage(DynamicDrawUsage);
      g.setAttribute('aHome', new InstancedBufferAttribute(new Float32Array(homes[t]), 4));
      g.setAttribute('aRand', new InstancedBufferAttribute(new Float32Array(rands[t]), 4));
      const fo = new InstancedBufferAttribute(new Float32Array(n), 1);
      fo.setUsage(DynamicDrawUsage);
      g.setAttribute('aMove', mv); g.setAttribute('aFold', fo);
      const uniforms = { ...shared, uMap: { value: kit.panel[t].colour }, uNrm: { value: kit.panel[t].normal }, uDetail: { value: detail } };
      const mat = new ShaderMaterial({
        uniforms,
        vertexShader: `${MOVE} varying vec3 vW, vN; varying vec2 vUv; varying vec3 vL; varying vec4 vM; varying float vR;
          void main(){ vec3 p = position, n = normal.xyz; vL = position; panel(p, n); vW = p; vN = n; vUv = uv; vM = aMove; vR = aRand.z; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `${COMMON}
          uniform sampler2D uMap, uNrm, uDetail; varying vec3 vW, vN; varying vec2 vUv; varying vec3 vL; varying vec4 vM; varying float vR;
          void main(){
            ${CLIP}
            vec3 n = normalize(vN);
            vec3 t = texture2D(uNrm, vUv).xyz * 2.0 - 1.0;
            n = bend(n, vW, vUv, t, 1.0);
            vec4 d = texture2D(uDetail, vL.xy * 0.42 + vec2(vR * 7.0, vL.z * 0.6));
            vec3 alb = texture2D(uMap, vUv).rgb * mix(0.52, 0.64, vR) * (0.66 + 0.68 * d.b);
            n = normalize(n + vec3(d.r - 0.5, d.g - 0.5, 0.0) * 0.34);
            vec3 c = shade(vW, n, alb, 0.30, 1.0);
            /* the inner face, and the reveal, catch the light of the floor behind */
            float back = smoothstep(0.02, 0.16, -vL.z);
            c += alb * vec3(1.0, 0.80, 0.56) * uIndoor * vM.w * back * (0.30 + 0.55 * exp(-vM.x * 0.8));
            gl_FragColor = safe(vec4(fog(c, vW), 1.0));
          }`,
      });
      const m = new InstancedMesh(g, mat, n);
      m.frustumCulled = false;
      m.userData.depth = depthOf(`${MOVE} void main(){ vec3 p = position, n = normal.xyz; panel(p, n); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, uniforms);
      m.layers.enable(1);
      this.group.add(m);
      this.move.push(mv); this.fold.push(fo);

      if (t === 0) {
        /* the pane, just inside its frame */
        const pane = new BufferGeometry();
        const z = -(PD / 2 - 0.13);
        pane.setAttribute('position', new BufferAttribute(new Float32Array([-0.33, -0.89, z, 0.91, -0.89, z, 0.91, 1.15, z, -0.33, 1.15, z]), 3));
        pane.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
        pane.setIndex([0, 1, 2, 0, 2, 3]);
        for (const k of ['aHome', 'aRand', 'aMove', 'aFold']) pane.setAttribute(k, g.getAttribute(k));
        const glass = new InstancedMesh(pane, new ShaderMaterial({
          uniforms: shared, transparent: true, depthWrite: false,
          vertexShader: `${MOVE} varying vec3 vW, vN; void main(){ vec3 p = position, n = normal.xyz; panel(p, n); vW = p; vN = n; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
          fragmentShader: `${COMMON} varying vec3 vW, vN;
            void main(){ ${CLIP}
              vec3 n = normalize(vN + vec3(0.0, sin(vW.x * 3.0 + vW.y * 2.0) * 0.006, 0.0)); vec3 v = normalize(cameraPosition - vW);
              float fr = 0.05 + 0.95 * pow(1.0 - abs(dot(n, v)), 4.0);
              vec3 r = reflect(-v, n); vec3 c = air(vec3(r.x, abs(r.y), r.z)) * 1.25 + uSunCol * pow(sat(dot(r, uSunDir)), 260.0) * 1.4;
              float a = clamp(fr + 0.06, 0.0, 0.92);
              gl_FragColor = safe(vec4(fog(c, vW), a)); }`,
        }), n);
        glass.frustumCulled = false; glass.renderOrder = 3;
        this.group.add(glass);
      }
    });

    /* ── Storeys ── */
    UNITS.forEach((u, unit) => { for (let k = 0; k < u.storeys; k += 1) this.storeys.push({ unit, k }); });
    const n = this.storeys.length;
    const place = new Float32Array(n * 4);
    this.storeys.forEach(({ unit, k }, i) => {
      const u = UNITS[unit];
      /* every other floor turned end for end, so no two stacked floors match */
      place.set([u.x, k * PH + (k ? 0 : 0.05), u.z, u.rot + (k % 2 ? Math.PI : 0)], i * 4);
    });
    const FLOOR = /* glsl */ `
      attribute vec4 aHome, aMove; varying vec3 vW, vN; varying vec2 vUv; varying vec4 vM; varying vec3 vL;
      void main(){ float c = cos(aHome.w), s = sin(aHome.w); mat3 r = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
        vec3 p = position; vL = p; p.z += aMove.z * aMove.x; p = r * p + aHome.xyz; p.y += aMove.y; vW = p; vN = r * normal.xyz; vUv = uv; vM = aMove;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
    const fu = { ...shared, uMap: { value: kit.floorLight }, uDetail: { value: detail } };
    const fm = new ShaderMaterial({
      uniforms: fu, vertexShader: FLOOR,
      fragmentShader: `${COMMON} uniform sampler2D uMap, uDetail; varying vec3 vW, vN; varying vec2 vUv; varying vec4 vM; varying vec3 vL;
        void main(){
          ${CLIP}
          vec3 n = normalize(vN);
          vec3 L = texture2D(uMap, vUv).rgb; vec3 lit = L * 2.2;
          float lum = dot(L, vec3(0.3, 0.6, 0.1));
          vec4 d = texture2D(uDetail, (abs(n.y) > 0.5 ? vL.xz : vec2(vL.x + vL.z, vL.y)) * 0.3);
          float grain = 0.72 + 0.56 * d.b;
          vec3 c = min(lit * mix(grain, 1.0, smoothstep(0.8, 1.0, lum)) * uIndoor * vM.w, 3.2);
          c += lit * smoothstep(0.90, 1.0, lum) * vM.w * 0.5;
          /* what is left of the day, coming in from the edge */
          vec2 e = abs(vL.xz) / vec2(12.0, 9.0); float edge = sq(max(e.x, e.y));
          vec3 alb = vec3(0.34, 0.335, 0.32) * grain;
          float sh = shadow(vW, n) * sat(dot(n, uSunDir));
          c += alb * (mix(uHor, uZen, 0.5) * uAmb * (0.10 + 0.55 * edge) + uSunCol * sh * 0.9);
          gl_FragColor = safe(vec4(fog(c, vW), 1.0)); }`,
    });
    const fd = depthOf(`attribute vec4 aHome, aMove; void main(){ float c = cos(aHome.w), s = sin(aHome.w); vec3 p = position; p.z += aMove.z * aMove.x; p = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * p + aHome.xyz; p.y += aMove.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`, fu);
    const homeA = new InstancedBufferAttribute(place, 4);
    const moveA = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
    moveA.setUsage(DynamicDrawUsage);
    for (const name of ['floor', 'stuff', 'rails'] as const) {
      const g = kit.mesh[name].clone();
      g.setAttribute('aHome', homeA); g.setAttribute('aMove', moveA);
      const m = new InstancedMesh(g, fm, n);
      m.frustumCulled = false;
      m.userData.depth = fd;
      if (name === 'floor') m.layers.enable(1);
      this.group.add(m);
      this.floors.push({ mesh: m, move: moveA });
      if (name !== 'floor') this.far.push({ mesh: m, near: UNITS[0].storeys, all: n });
    }

    /* ── Roofs ── */
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z);
    const lid = mergeGeometries([
      box(FX - 0.72, 0.30, FZ - 0.72, 0, -0.13, 0),
      box(FX, 0.62, 0.22, 0, 0.17, HZ - 0.06), box(FX, 0.62, 0.22, 0, 0.17, -HZ + 0.06), box(0.22, 0.62, FZ, HX - 0.06, 0.17, 0), box(0.22, 0.62, FZ, -HX + 0.06, 0.17, 0),
      box(6.4, 2.6, 4.6, 0, 1.3, 0), box(3.2, 1.5, 2.2, 7.2, 0.8, 3.0), box(3.2, 1.5, 2.2, 7.2, 0.8, -2.4), box(0.7, 0.5, 9, -7.4, 0.35, 0), box(2.0, 1.1, 2.0, -8.6, 0.6, 5.2),
    ]);
    const roofMat = new ShaderMaterial({
      uniforms: { ...shared, uDetail: { value: detail } },
      vertexShader: `varying vec3 vW, vN, vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vL = position; vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${COMMON} uniform sampler2D uDetail; varying vec3 vW, vN, vL;
        void main(){ ${CLIP} vec3 n = normalize(vN); vec4 d = texture2D(uDetail, (abs(n.y) > 0.5 ? vL.xz : vec2(vL.x + vL.z, vL.y)) * 0.18);
          vec3 alb = vec3(0.19, 0.192, 0.19) * (0.6 + 0.8 * d.b); n = normalize(n + vec3(d.r - 0.5, 0.0, d.g - 0.5) * 0.3);
          gl_FragColor = safe(vec4(fog(shade(vW, n, alb, 0.22, 0.95), vW), 1.0)); }`,
    });
    UNITS.forEach((u, i) => {
      if (u.site === 2) return; // still going up
      const m = new Mesh(lid, roofMat);
      m.position.set(u.x, u.storeys * PH, u.z); m.rotation.y = u.rot;
      m.userData.unit = i; m.userData.cast = true;
      m.layers.enable(1);
      this.roof.push(m);
      this.group.add(m);
    });
    SITES.forEach((t, i) => shared.uSite.value[i].set(t.x, t.z, Math.cos(t.rot), Math.sin(t.rot)));
  }

  /** How far a head-office storey has been lifted, and slid out. */
  lift(k: number) { return this.lifts[0][Math.min(STOREYS, k)]; }
  slide(k: number) { return this.slides[k] ?? 0; }
  siteLift(site: number, k: number) { return site === 0 ? this.lift(k) : 0; }

  /** Where a ray from the lens first meets a building. */
  private aim(eye: Vector3, ray: Vector3) {
    let best = 1e9;
    this.hit.w = 0;
    UNITS.forEach((u, ui) => {
      const c = Math.cos(-u.rot), s = Math.sin(-u.rot);
      const ox = (eye.x - u.x) * c + (eye.z - u.z) * s, oz = -(eye.x - u.x) * s + (eye.z - u.z) * c;
      const dx = ray.x * c + ray.z * s, dz = -ray.x * s + ray.z * c;
      const top = u.storeys * PH + this.lifts[ui][u.storeys - 1], pad = 0.3;
      let t0 = 0, t1 = 1e9;
      for (const [o, d, a, b] of [[ox, dx, -HX - pad, HX + pad], [eye.y, ray.y, 0, top], [oz, dz, -HZ - pad, HZ + pad + Math.max(...this.slides) * (ui === 0 ? 1 : 0)]]) {
        const inv = 1 / (Math.abs(d) < 1e-6 ? 1e-6 : d);
        const p = (a - o) * inv, q = (b - o) * inv;
        t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
      }
      if (t0 < t1 && t0 < best && t0 > 0) { best = t0; this.hit.set(eye.x + ray.x * t0, eye.y + ray.y * t0, eye.z + ray.z * t0, ui + 1); }
    });
    return this.hit.w > 0;
  }

  /** A click: panels under it stay open until clicked again. In the exploded
   *  view a click draws the whole storey out like a drawer. */
  tap(eye: Vector3, ray: Vector3, apart: number) {
    if (!this.aim(eye, ray)) return false;
    if (apart > 0.5) {
      const k = this.storeyAt(this.hit.y);
      this.pulled = this.pulled === k ? -1 : k;
      return true;
    }
    const h = this.hit;
    let near = 0, open = 0;
    const list = this.panels.filter((p) => p.unit === h.w - 1 && Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) < 4.6);
    list.forEach((p) => { near += 1; open += p.held > 0.5 ? 1 : 0; });
    list.forEach((p) => { p.held = open > near / 2 ? 0 : 1; p.vel += p.held ? 5 : -2; });
    return near > 0;
  }

  private storeyAt(y: number) {
    for (let k = STOREYS - 1; k >= 0; k -= 1) if (y > k * PH + this.lifts[0][k] - 0.3) return k;
    return 0;
  }

  /**
   * form: 0 in pieces, 1 built. apart: the storeys drawn open.
   * scope: which sites the reader's role may see, and how much that matters.
   */
  update(dt: number, time: number, o: { form: number; apart: number; scope: readonly number[]; sites: number; muster: number; eye: Vector3; ray: Vector3 | null; still: boolean; home: boolean }) {
    const ease = 1 - Math.exp(-dt * 5);
    /* storeys */
    const hover = o.ray && this.aim(o.eye, o.ray);
    this.over = hover && o.apart > 0.5 && this.hit.w === 1 ? this.storeyAt(this.hit.y) : -1;
    if (o.apart < 0.4) this.pulled = -1;
    for (let k = 0; k <= STOREYS; k += 1) {
      const w = Math.min(1, Math.max(0, o.apart * 1.5 - (k / STOREYS) * 0.5));
      this.lifts[0][k] = w * w * (3 - 2 * w) * k * 2.15 + (k ? Math.sin(time * 0.5 + k * 0.9) * 0.10 * o.apart : 0);
      const want = this.pulled === k ? 8.5 : this.over === k ? 1.1 : 0;
      this.slides[k] += (want * o.apart - this.slides[k]) * (o.still ? 1 : ease);
    }
    this.roof.forEach((m) => { const u = m.userData.unit as number; m.position.y = UNITS[u].storeys * PH + this.lifts[u][UNITS[u].storeys]; });

    /* light inside each site */
    for (let i = 0; i < 3; i += 1) {
      const want = 1 - o.sites * (1 - o.scope[i]) * 0.94;
      this.lit[i] += (want - this.lit[i]) * (o.still ? 1 : ease);
    }
    this.shared.uSiteLit.value.set(this.lit[0], this.lit[1], this.lit[2]);

    /* panels: a stiff spring each */
    const step = Math.min(dt, 1 / 30), stiff = 46, damp = 7.2;
    const wander = time * 0.16;
    for (const p of this.panels) {
      const u = UNITS[p.unit];
      let t = 0;
      if (hover && this.hit.w - 1 === p.unit && o.apart < 0.5) {
        const d2 = (p.x - this.hit.x) ** 2 + (p.y - this.hit.y) ** 2 + (p.z - this.hit.z) ** 2;
        t = Math.max(t, 1.25 * Math.exp(-d2 / 22));
      }
      if (u.site === 0) {
        /* even untouched, somewhere on the building is always open */
        if (o.home) {
          const a = p.x * 0.10 + p.z * 0.13 - wander, b = p.y * 0.21 + wander * 0.8;
          const w = Math.sin(a * 2.1) * Math.sin(b * 1.7 + a) + Math.sin(a * 0.9 - b) * 0.5;
          t = Math.max(t, 0.85 * Math.min(1, Math.max(0, (w - 0.92) * 3)));
        }
        t = Math.max(t, p.held * 1.1 * (1 - o.apart));
        t = Math.max(t * (1 - o.apart), o.muster * 0.9 * (p.storey === 1 ? 1 : 0.2));
      } else {
        /* out of scope is shut; in scope stands open */
        t = Math.max(t * (1 - o.sites), p.held * (1 - o.sites));
      }
      /* Let down, storey by storey and one after another round the building:
         the whole site opens like a flower. Out of scope, it stays shut. */
      const at = (p.storey / u.storeys) * 0.30 + p.order * 0.30;
      const seq = (x: number) => { const w = Math.min(1, Math.max(0, x * 1.6 - at)); return w * w * (3 - 2 * w); };
      const wide = u.site === 0 ? Math.max(o.apart, o.sites * o.scope[0]) : o.sites * o.scope[u.site];
      const want = seq(wide);
      p.fold += (want - p.fold) * (o.still || u.site === 0 && o.apart > 0.02 ? 1 : 1 - Math.exp(-dt * 4.5));
      /* the building arrives in pieces */
      const f = Math.min(1, Math.max(0, (o.form * 1.55 - p.delay * 0.55)));
      if (f < 1 && u.site === 0) { const q = 1 - f; t += q * q * q * (16 + rnd(p.slot, 8) * 26); p.open = t; p.vel = 0; } else if (o.still) { p.open = t; p.vel = 0; } else {
        p.vel += ((t - p.open) * stiff - p.vel * damp) * step;
        p.open += p.vel * step;
        if (p.open < 0) { p.open = 0; p.vel *= -0.18; }
      }
      const a = this.move[p.mesh].array as Float32Array, i = p.slot * 4;
      a[i] = p.open; a[i + 1] = p.unit === 0 ? this.lifts[0][p.storey] : 0;
      a[i + 2] = p.unit === 0 && p.front ? this.slides[p.storey] : 0;
      a[i + 3] = this.lit[u.site];
      (this.fold[p.mesh].array as Float32Array)[p.slot] = p.fold;
    }
    this.move.forEach((m) => { m.needsUpdate = true; });
    this.fold.forEach((m) => { m.needsUpdate = true; });
    const f = this.floors[0].move.array as Float32Array;
    this.storeys.forEach(({ unit, k }, i) => {
      const own = unit === 0;
      f[i * 4] = k % 2 ? -1 : 1; f[i * 4 + 1] = own ? this.lifts[0][k] : 0; f[i * 4 + 2] = own ? this.slides[k] : 0;
      f[i * 4 + 3] = this.lit[UNITS[unit].site] * (this.over === k && own ? 1.35 : 1);
    });
    this.floors[0].move.needsUpdate = true;
  }

  /** Far sites keep their floors but not what is lying about on them. */
  detail(all: boolean) { this.far.forEach((f) => { f.mesh.count = all ? f.all : f.near; }); }
}

