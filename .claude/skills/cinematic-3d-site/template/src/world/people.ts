import {
  DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, ShaderMaterial, Color, type Vector3,
} from 'three';
import { COMMON, type Shared } from './atmosphere';
import type { Kit } from './kit';

/**
 * Everyone on site.
 *
 * Three real figures, three levels of detail, one skeleton pose texture each.
 * The CPU decides where a person is and how far through a stride; the vertex
 * shader bends the body. Feet do not slide: the walk is authored so the planted
 * foot crosses the ground at one speed, and the stride is driven by distance.
 */
export const CLIP_WALK = 0;
export const CLIP_IDLE = 1;

const TINT = [new Color('#FF6A1C'), new Color('#D9F22E'), new Color('#FF7A2A'), new Color('#CFEA2A')];
const HAT = [new Color('#F3F1EA'), new Color('#F3F1EA'), new Color('#F2C230'), new Color('#F3F1EA'), new Color('#2F6DB5')];
const rnd = (i: number, s: number) => { const r = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return r - Math.floor(r); };

const SKIN = /* glsl */ `
attribute vec4 aBone, aWeight;
attribute vec4 aPos;    // x y z, heading
attribute vec4 aGait;   // phase, idle blend, scale, inside light
attribute vec4 aLook;   // vest rgb, hat index
uniform sampler2D uPoses; uniform float uFrames, uTime;
mat4 bone(float b, float row){
  int x = int(b) * 3, y = int(row);
  vec4 r0 = texelFetch(uPoses, ivec2(x, y), 0), r1 = texelFetch(uPoses, ivec2(x + 1, y), 0), r2 = texelFetch(uPoses, ivec2(x + 2, y), 0);
  return mat4(r0.x, r1.x, r2.x, 0.0, r0.y, r1.y, r2.y, 0.0, r0.z, r1.z, r2.z, 0.0, r0.w, r1.w, r2.w, 1.0);
}
mat4 pose(float row){
  return bone(aBone.x, row) * aWeight.x + bone(aBone.y, row) * aWeight.y + bone(aBone.z, row) * aWeight.z + bone(aBone.w, row) * aWeight.w;
}
void person(out vec3 wp, out vec3 wn){
  float f = fract(aGait.x) * uFrames; float a = floor(f), b = mod(a + 1.0, uFrames), k = f - a;
  mat4 m = pose(a) * (1.0 - k) + pose(b) * k;
  if (aGait.y > 0.001){
    float q = fract(uTime * 0.14 + aPos.x * 0.37 + aPos.z * 0.21) * uFrames; float a2 = floor(q);
    m = m * (1.0 - aGait.y) + (pose(uFrames + a2) * (1.0 - q + a2) + pose(uFrames + mod(a2 + 1.0, uFrames)) * (q - a2)) * aGait.y;
  }
  vec3 p = (m * vec4(position, 1.0)).xyz * aGait.z; vec3 n = mat3(m) * normal.xyz;
  float c = cos(aPos.w), s = sin(aPos.w);
  mat3 r = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
  wp = r * p + aPos.xyz; wn = normalize(r * n);
}`;

export interface Body {
  x: number; y: number; z: number; heading: number;
  /** Metres walked, which is what drives the stride. */
  walked: number;
  idle: number; scale: number;
  /** 0 outdoors, 1 under the building's lights. */
  inside: number;
  id: number;
  /** Overrides the vest colour. */
  tint?: Color;
  /** Stand-in for `inside` in the finale: below zero, the lamp on a hat.
   *  -1..0 is white, -2..-1 a bright vest. */
  glow?: number;
}

const LODS = 3;

export class People {
  group = new Group();
  private meshes: InstancedMesh[] = [];
  private depth: ShaderMaterial[] = [];
  private pos: Float32Array[] = [];
  private gait: Float32Array[] = [];
  private look: Float32Array[] = [];
  private n: number[] = [];
  private cap: number[];
  private near: number[];

  constructor(shared: Shared, private kit: Kit, cap: [number, number, number], near: [number, number]) {
    this.cap = cap;
    this.near = near;
    kit.people.forEach((p, t) => {
      const uniforms = {
        ...shared, uPoses: { value: p.poses }, uFrames: { value: p.frames },
        uMap: { value: p.colour }, uMask: { value: p.mask }, uNrm: { value: p.normal },
      };
      for (let l = 0; l < LODS; l += 1) {
        const mat = new ShaderMaterial({
          uniforms, defines: { LOD: l },
          vertexShader: `${SKIN}
            varying vec3 vW, vN; varying vec2 vUv; varying vec4 vLook; varying float vIn;
            void main(){ person(vW, vN); vUv = uv; vLook = aLook; vIn = aGait.w; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
          fragmentShader: `${COMMON}
            uniform sampler2D uMap, uMask, uNrm;
            varying vec3 vW, vN; varying vec2 vUv; varying vec4 vLook; varying float vIn;
            void main(){
              float inside = max(vIn, 0.0), glow = max(-vIn, 0.0), tip = step(1.0001, glow); glow -= tip;
              if (uClip > 0.5 && vW.y < 0.02) discard;
              vec3 alb = texture2D(uMap, vUv).rgb; vec3 mk = texture2D(uMask, vUv).rgb;
              vec3 n = normalize(vN);
              #if LOD == 0
              vec3 t = texture2D(uNrm, vUv).xyz * 2.0 - 1.0;
              n = bend(n, vW, vUv, t, 0.9);
              #endif
              vec3 hat = vLook.w < 0.5 ? vec3(0.70, 0.69, 0.66) : vLook.w < 1.5 ? vec3(0.86, 0.60, 0.07) : vec3(0.06, 0.18, 0.42);
              alb = mix(alb, alb * mix(vLook.rgb * 1.55, mix(vec3(1.5), uHv * 1.4, tip), sat(glow * 1.4)), sat(mk.r));
              alb = mix(alb, alb * hat * 1.2, sat(mk.g));
              float tape = smoothstep(0.35, 0.75, mk.b);
              vec3 v = normalize(cameraPosition - vW);
              vec3 c = shade(vW, n, alb, mix(0.10, 0.55, mk.g), 1.0);
              c += alb * uIndoor * inside * (0.62 + 0.45 * n.y);
              /* cloth catches the light behind it */
              float rim = pow(1.0 - sat(dot(n, v)), 3.0);
              c += (uSunCol * 0.10 + uHor * 0.25) * rim * (1.0 - 0.6 * inside) * (0.4 + alb);
              /* high-vis is brighter than what falls on it, and tape throws light back */
              c += alb * mk.r * (0.10 + 0.10 * uLamp);
              float back = pow(sat(dot(n, v)), 2.0);
              c += vec3(0.95, 0.97, 1.0) * tape * back * (0.16 + 0.5 * uTape);
              /* in place: the lamp on every hat comes on, and the mark is made of them */
              c += mix(vec3(1.0, 0.985, 0.95), uHv, tip) * (mk.g * 1.1 + mk.r * 0.22 + tape * 0.5) * glow;
              gl_FragColor = safe(vec4(fog(c, vW), 1.0));
            }`,
        });
        const g = p.lod[l].clone();
        const make = (k: number) => {
          const a = new InstancedBufferAttribute(new Float32Array(cap[l] * k), k);
          a.setUsage(DynamicDrawUsage);
          return a;
        };
        const a = make(4), b = make(4), c = make(4);
        g.setAttribute('aPos', a); g.setAttribute('aGait', b); g.setAttribute('aLook', c);
        const m = new InstancedMesh(g, mat, cap[l]);
        m.frustumCulled = false; m.count = 0;
        const depth = new ShaderMaterial({
          uniforms, vertexShader: `${SKIN} void main(){ vec3 w, n; person(w, n); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
          fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }',
        });
        this.depth.push(depth);
        m.userData.depth = depth;
        m.layers.enable(1);
        this.meshes[t * LODS + l] = m;
        this.pos[t * LODS + l] = a.array as Float32Array;
        this.gait[t * LODS + l] = b.array as Float32Array;
        this.look[t * LODS + l] = c.array as Float32Array;
        this.n[t * LODS + l] = 0;
        this.group.add(m);
      }
    });
  }

  begin() { this.n.fill(0); }

  /** Draw one person this frame. */
  add(b: Body, eye: Vector3, ahead: Vector3) {
    const dx = b.x - eye.x, dy = b.y - eye.y, dz = b.z - eye.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    /* behind the lens: only shadows and reflections could show them */
    if (dx * ahead.x + dy * ahead.y + dz * ahead.z < -6) return;
    const t = b.id % 7 < 3 ? 0 : b.id % 7 < 5 ? 1 : 2;
    let l = d < this.near[0] ? 0 : d < this.near[1] ? 1 : 2;
    while (l < LODS - 1 && this.n[t * LODS + l] >= this.cap[l]) l += 1;
    const k = t * LODS + l, i = this.n[k];
    if (i >= this.cap[l]) return;
    this.n[k] = i + 1;
    const p = this.kit.people[t], o = i * 4;
    const P = this.pos[k], G = this.gait[k], L = this.look[k];
    P[o] = b.x; P[o + 1] = b.y; P[o + 2] = b.z; P[o + 3] = b.heading;
    G[o] = b.walked / (p.cycle * b.scale);
    G[o + 1] = b.idle; G[o + 2] = b.scale; G[o + 3] = b.glow ?? b.inside;
    const c = b.tint ?? TINT[Math.floor(rnd(b.id, 3) * TINT.length)];
    L[o] = c.r; L[o + 1] = c.g; L[o + 2] = c.b;
    const h = Math.floor(rnd(b.id, 4) * HAT.length);
    L[o + 3] = h === 2 ? 1 : h === 4 ? 2 : 0;
  }

  end() {
    this.meshes.forEach((m, k) => {
      const n = this.n[k];
      m.count = n; m.visible = n > 0;
      if (!n) return;
      for (const name of ['aPos', 'aGait', 'aLook']) {
        const a = m.geometry.getAttribute(name) as InstancedBufferAttribute;
        a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true;
      }
    });
  }

  dispose() { this.depth.forEach((m) => m.dispose()); }
}

/** Someone with a place of their own in the crowd: size, pace, which side they keep to. */
export const trait = rnd;
