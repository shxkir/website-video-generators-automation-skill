import {
  CustomBlending, DstColorFactor, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, PlaneGeometry, ShaderMaterial, Vector3, ZeroFactor,
  NormalBlending,
} from 'three';
import { FLOOR_PLAN } from './journey-data';
import { COMMON, GATE_Z, PLAZA, SAFE, type Shared } from './atmosphere';
import { PH, SITES, STOREYS, toWorld, type Buildings } from './building';
import type { Crowd } from './crowd';
import type { Kit } from './kit';
import { People, trait, type Body } from './people';
import { smooth } from './beats';

/**
 * Who is where. Nobody stands about: people arrive through the gate, go up,
 * walk their floors, cross the apron and use the road between sites, all day.
 * Every position is a function of time along a path, so nothing accumulates.
 */
type P = [number, number];
interface Path { p: P[]; at: number[]; len: number; loop: boolean }
const path = (p: P[], loop = false): Path => {
  const q = loop ? [...p, p[0]] : p;
  const at = [0];
  for (let i = 1; i < q.length; i += 1) at.push(at[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  return { p: q, at, len: at[at.length - 1], loop };
};
const on = (t: Path, s: number, out: P) => {
  const d = t.loop ? ((s % t.len) + t.len) % t.len : Math.min(t.len, Math.max(0, s));
  let i = 1;
  while (i < t.at.length - 1 && d > t.at[i]) i += 1;
  const k = (d - t.at[i - 1]) / (t.at[i] - t.at[i - 1] || 1);
  out[0] = t.p[i - 1][0] + (t.p[i][0] - t.p[i - 1][0]) * k;
  out[1] = t.p[i - 1][1] + (t.p[i][1] - t.p[i - 1][1]) * k;
};

export const LANES = [-3.5, -2.1, -0.7, 3.5];
const FIRST_X = 0.7, SECOND_X = 2.1;
const LIFT = [-1.6, 1.0];

export class Walkers {
  group = new Group();
  first = new Vector3(FIRST_X, 0, GATE_Z + 10);
  second = new Vector3(SECOND_X, 0, GATE_Z + 11);
  private people: People;
  private blob: InstancedMesh;
  private blobAt: Float32Array;
  private blobs = 0;
  private marks: InstancedMesh;
  private lanes: Path[];
  private outer = path([[9.6, 6.55], [-9.6, 6.55], [-9.6, -6.55], [9.6, -6.55]], true);
  private inner = path([[4.5, -2.95], [4.5, 2.95], [-4.5, 2.95], [-4.5, -2.95]], true);
  private yard = [
    path([[12.4, 15], [12.4, 55], [-12.4, 55], [-12.4, 15]], true),
    path([[-15.0, 20], [-15.0, -14], [15.0, -14], [15.0, 20]], true),
    path([[9, 24], [-9, 27], [-10, 47], [9.5, 44]], true),
  ];
  private ways = [path([[-46, -24.5], [32, -24.5], [32, -29.5], [-46, -29.5]], true), path([[36, -20], [36, 60], [40.5, 60], [40.5, -20]], true)];
  private slots: { x: number; z: number; way: Path; delay: number }[] = [];
  private actor = [{ s: 0, v: 0 }, { s: 0, v: 0 }];
  private b: Body = { x: 0, y: 0, z: 0, heading: 0, walked: 0, idle: 0, scale: 1, inside: 0, id: 0 };
  private a: P = [0, 0];
  private c: P = [0, 0];
  private eye = new Vector3();
  private ahead = new Vector3();

  constructor(shared: Shared, kit: Kit, cap: [number, number, number], near: [number, number]) {
    this.people = new People(shared, kit, cap, near);
    this.group.add(this.people.group);
    this.lanes = LANES.map((x) => path([[x + Math.sign(x) * 2.2, 104], [x + Math.sign(x) * 1.4, 84], [x, GATE_Z + 7], [x, GATE_Z - 5], [x * 0.85 - 1, 30], toWorld(0, LIFT[x < 0 ? 0 : 1] * 1.6, 10), toWorld(0, LIFT[x < 0 ? 0 : 1], 2.2)]));

    /* Muster places: three rings about the warden */
    let i = 0;
    for (const [r, n] of [[3.6, 8], [5.7, 13], [7.8, 17]] as const) {
      for (let k = 0; k < n; k += 1, i += 1) {
        const a = ((k + (r > 5 ? 0.5 : 0)) / n) * Math.PI * 2 + trait(i, 21) * 0.10;
        const x = PLAZA.x + Math.sin(a) * r, z = PLAZA.z - 7 + Math.cos(a) * r;
        const d = LIFT[i % 2];
        this.slots.push({ x, z, delay: 0, way: path([toWorld(0, d, 2.4), toWorld(0, d * 1.4 + (trait(i, 22) - 0.5) * 6, 11), [x, z]]) });
      }
    }
    /* the far side of the ring fills first */
    [...this.slots].sort((a, b) => b.z - a.z + (trait(Math.round(a.x * 9), 3) - 0.5) * 3).forEach((s, k) => { s.delay = k / (this.slots.length - 1); });

    const n = cap[0] + cap[1] + cap[2];
    this.blobAt = new Float32Array(n * 4);
    const quad = () => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const g = quad();
    const at = new InstancedBufferAttribute(this.blobAt, 4);
    at.setUsage(DynamicDrawUsage);
    g.setAttribute('aAt', at);
    this.blob = new InstancedMesh(g, new ShaderMaterial({
      uniforms: shared, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      blending: CustomBlending, blendSrc: DstColorFactor, blendDst: ZeroFactor,
      vertexShader: 'attribute vec4 aAt; varying vec2 vP; varying float vK; varying vec3 vW; void main(){ vP = position.xz * 2.0; vK = aAt.w; vec3 p = position * 1.25 + aAt.xyz + vec3(0.0, 0.012, 0.0); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: `precision highp float; ${SAFE} varying vec2 vP; varying float vK; varying vec3 vW; uniform float uClip; void main(){ if (uClip > 0.5) discard; float d = length(vP); float f = 1.0 - smoothstep(30.0, 90.0, distance(vW, cameraPosition)); gl_FragColor = safe(vec4(vec3(1.0 - 0.62 * vK * f * pow(max(0.0, 1.0 - d), 1.6)), 1.0)); }`,
    }), n);
    this.blob.frustumCulled = false; this.blob.renderOrder = 1;
    this.group.add(this.blob);

    const mg = quad();
    mg.setAttribute('aAt', new InstancedBufferAttribute(new Float32Array(this.slots.length * 4), 4).setUsage(DynamicDrawUsage));
    this.marks = new InstancedMesh(mg, new ShaderMaterial({
      uniforms: shared, transparent: true, depthWrite: false, blending: NormalBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: 'attribute vec4 aAt; varying vec2 vP; varying float vK; varying vec3 vW; void main(){ vP = position.xz * 2.0; vK = aAt.w; vec3 p = position * (1.5 + (1.0 - vK) * 1.6) + aAt.xyz + vec3(0.0, 0.02, 0.0); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: `${COMMON} varying vec2 vP; varying float vK; varying vec3 vW; void main(){ if (uClip > 0.5) discard; float d = length(vP); float r = smoothstep(0.10, 0.03, abs(d - 0.80)) + 0.22 * (1.0 - smoothstep(0.7, 0.8, d)); gl_FragColor = safe(vec4(fog(uHv * 1.1, vW), sat(r) * vK)); }`,
    }), this.slots.length);
    this.marks.frustumCulled = false; this.marks.renderOrder = 2;
    this.group.add(this.marks);
  }

  private draw = (b: Body) => {
    this.people.add(b, this.eye, this.ahead);
    if (this.blobs < this.blobAt.length / 4) { this.blobAt.set([b.x, b.y, b.z, 1], this.blobs * 4); this.blobs += 1; }
  };

  /** Someone `s` metres along a path. Corners are cut and the turn is eased. */
  private put(t: Path, s: number, id: number, o: { site?: number; y?: number; inside?: number; slide?: number; flip?: boolean; idle?: number; face?: number } = {}) {
    const { a, c, b } = this;
    on(t, s - 0.35, a); on(t, s + 0.35, c);
    let x = (a[0] + c[0]) / 2, z = (a[1] + c[1]) / 2, dx = c[0] - a[0], dz = c[1] - a[1];
    if (o.flip) { x = -x; z = -z; dx = -dx; dz = -dz; }
    const off = (trait(id, 11) - 0.5) * 0.5, l = Math.hypot(dx, dz) || 1;
    x += (dz / l) * off; z -= (dx / l) * off;
    z += o.slide ?? 0;
    if (o.site !== undefined) {
      const t2 = SITES[o.site], k = Math.cos(t2.rot), q = Math.sin(t2.rot);
      const X = t2.x + x * k + z * q, Z = t2.z - x * q + z * k;
      const DX = dx * k + dz * q, DZ = -dx * q + dz * k;
      x = X; z = Z; dx = DX; dz = DZ;
    }
    b.x = x; b.y = o.y ?? 0; b.z = z;
    b.heading = o.face ?? Math.atan2(dx, dz);
    b.idle = o.idle ?? 0;
    b.walked = s + trait(id, 12) * 4;
    b.scale = 0.95 + trait(id, 13) * 0.09; b.inside = o.inside ?? 0; b.id = id; b.glow = undefined;
    this.draw(b);
  }

  update(dt: number, time: number, u: number, o: {
    eye: Vector3; ahead: Vector3; build: Buildings; gate: number; muster: number; march: number; lift: number; crowd: Crowd; form: number; still: boolean; busy: number;
  }) {
    this.eye.copy(o.eye); this.ahead.copy(o.ahead);
    this.people.begin();
    this.blobs = 0;
    const day = u < 4.98, fin = u > 6.62, muster = u >= 4.98 && u < 6.0;
    const night = u >= 6.0 && !fin;

    if (day || night) {
      /* Arriving. Even spacing along each lane, so nobody catches anybody. */
      this.lanes.forEach((t, l) => {
        if (l === 3 && u > 1.96 && u < 3) return; // the held lane needs to be seen
        const gap = 4.6 / o.busy, n = Math.floor(t.len / gap), v = 1.05 + l * 0.05;
        for (let i = 0; i < n; i += 1) {
          const id = l * 40 + i;
          const s = (((i + trait(id, 1) * 0.5) * gap + time * v) % (n * gap));
          if (s > t.len) continue;
          this.put(t, s, id, { inside: smooth(t.len - 9, t.len - 4, s) });
        }
      });
      /* About the yard, in twos */
      this.yard.forEach((t, l) => {
        const n = Math.round((l === 2 ? 5 : 8) * o.busy);
        for (let i = 0; i < n * 2; i += 1) {
          const id = 300 + l * 40 + i, pair = Math.floor(i / 2);
          const s = (pair + trait(pair + l * 9, 2) * 0.5) * (t.len / n) + (i % 2) * 0.35 + time * (1.0 + l * 0.06);
          this.put(t, s, id, l === 1 ? { site: 0 } : {});
        }
      });
    }

    /* On their floors. The muster empties the building. */
    const evac = muster ? smooth(5.0, 5.12, u) : 0;
    if (!fin && evac < 1) {
      let id = 500;
      for (let k = 1; k < STOREYS; k += 1) {
        const n = FLOOR_PLAN[k], y = k * PH + o.build.lift(k), slide = o.build.slide(k);
        for (let i = 0; i < n; i += 1, id += 1) {
          if (trait(id, 5) < evac) continue;
          const ring = i < n - 2 ? this.outer : this.inner, m = i < n - 2 ? n - 2 : 2;
          const way = k % 2 ? 1 : -1;
          const s = (i / m) * ring.len + trait(id, 1) * 3 + time * (0.92 + trait(k, 6) * 0.2);
          this.put(ring, s, id, { site: 0, y, slide, inside: 1, flip: way < 0 });
        }
      }
    }
    /* The other sites */
    if (u > 3.7 && u < 5.05 || u < 1) {
      let id = 700;
      for (let k = 0; k < 9; k += 1) {
        for (let i = 0; i < 4; i += 1, id += 1) {
          const s = (i / 4) * this.outer.len + trait(id, 1) * 5 + time * (0.95 + trait(k, 7) * 0.15);
          this.put(this.outer, s, id, { site: 2, y: k * PH, inside: 1, flip: k % 2 === 0 });
        }
      }
      if (u > 3.7) this.ways.forEach((t, l) => { for (let i = 0; i < 26; i += 1, id += 1) this.put(t, (i + trait(id, 1) * 0.6) * (t.len / 26) + time * 1.12, id + l); });
    }

    /* The two at the gate */
    if (u > 1.9 && u < 3.1) {
      const go = (i: number, want: number) => {
        const a = this.actor[i];
        const d = want - a.s;
        const step = o.still ? d : Math.sign(d) * Math.min(Math.abs(d), Math.max(1.25, Math.abs(d) * 1.4) * dt);
        a.s += step;
        a.v += (Math.min(1, Math.abs(step) / Math.max(dt, 1e-3) / 0.9) - a.v) * (o.still ? 1 : 1 - Math.exp(-dt * 8));
        return a;
      };
      const g = o.gate;
      const p = go(0, smooth(0.0, 0.52, g) * 9.6 + g * 2.6 + smooth(0.88, 1, g) * 6);
      this.first.set(FIRST_X, 0, GATE_Z + 9.5 - p.s);
      this.b.scale = 1;
      this.hero(this.first, Math.PI, p.s, 1 - Math.min(1, p.v * 1.5), 5, o.still);
      const d = go(1, smooth(0.02, 0.46, g) * 9.3);
      this.second.set(SECOND_X, 0, GATE_Z + 11 - d.s);
      this.hero(this.second, Math.PI, d.s, 1 - Math.min(1, d.v * 1.5), 0, o.still);
    } else this.actor.forEach((a) => { a.s = 0; a.v = 0; });

    /* The muster */
    const at = this.marks.geometry.getAttribute('aAt') as InstancedBufferAttribute;
    this.marks.visible = muster;
    if (muster) {
      this.put(path([[PLAZA.x, PLAZA.z - 7.01], [PLAZA.x, PLAZA.z - 7]]), 0, 6, { idle: 1, face: Math.PI + Math.sin(time * 0.2) * 0.8 });
      this.slots.forEach((s, i) => {
        const t = Math.min(1, Math.max(0, o.muster * 1.5 - s.delay * 0.5));
        const e = t < 1 ? t * (1.12 - 0.12 * t) : 1;
        const there = smooth(0.94, 1, t);
        const face = Math.atan2(PLAZA.x - s.x, PLAZA.z - 7 - s.z);
        if (t > 0) this.put(s.way, e * s.way.len, 500 + i, there > 0.6 ? { idle: 1, face } : {});
        at.setXYZW(i, s.x, 0, s.z, there);
      });
      at.needsUpdate = true;
    }

    /* The end of the day */
    if (fin) o.crowd.walk(o.march, o.lift, time, this.draw);

    this.people.end();
    this.blob.count = this.blobs;
    const ba = this.blob.geometry.getAttribute('aAt') as InstancedBufferAttribute;
    ba.clearUpdateRanges(); ba.addUpdateRange(0, this.blobs * 4); ba.needsUpdate = true;
  }

  private hero(v: Vector3, heading: number, s: number, idle: number, id: number, still: boolean) {
    const b = this.b;
    const k = still ? (idle > 0.5 && id === 0 ? 1 : 0) : idle;
    b.x = v.x; b.y = 0; b.z = v.z; b.heading = heading; b.idle = k; b.walked = s; b.scale = 1; b.inside = 0; b.id = id; b.glow = undefined;
    this.draw(b);
  }

  dispose() { this.people.dispose(); }
}
