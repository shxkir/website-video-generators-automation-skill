import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4,
  Mesh, PlaneGeometry, Points, ShaderMaterial, SphereGeometry,
} from 'three';
import { COMMON, SAFE, type Shared } from './atmosphere';

/** Sky dome: the same `air()` everything fades into, plus sun disc and cloud. */
export function buildSky(shared: Shared): Mesh {
  const m = new Mesh(new SphereGeometry(400, 40, 24), new ShaderMaterial({
    uniforms: shared, side: BackSide, depthWrite: false,
    vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: COMMON + /* glsl */ `
      varying vec3 vD;
      void main(){
        vec3 rd = normalize(vD);
        vec3 c = air(rd);
        float s = sat(dot(rd, uSunDir));
        c += uSunCol * (smoothstep(0.99955, 0.99985, s) * 2.4 * vec3(1.0, 0.92, 0.74) + pow(s, 420.0) * 0.9) * smoothstep(-0.02, 0.03, rd.y);
        /* long, layered cloud, lit from the sun's side */
        float y = max(rd.y, 0.02);
        vec2 p = rd.xz / (y + 0.16);
        float n = texture2D(uNoise, p * vec2(0.055, 0.12) + vec2(uTime * 0.0012, 0.0)).r;
        float n2 = texture2D(uNoise, p * vec2(0.16, 0.34) - vec2(uTime * 0.002, 0.0)).g;
        float d = smoothstep(0.50, 0.80, n * 0.72 + n2 * 0.34) * smoothstep(0.0, 0.16, rd.y);
        vec3 lit = mix(uHor * 0.75, uSunCol * 0.42 + uHor * 0.5, pow(s, 3.0) * 0.8);
        c = mix(c, lit, d * 0.62 * uCloud);
        gl_FragColor = safe(vec4(c, 1.0));
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}

/** Banks of mist: soft cards standing in the low ground. */
export function buildMist(shared: Shared, count: number): InstancedMesh {
  const g = new PlaneGeometry(1, 1);
  const seed = new Float32Array(count * 4);
  const m = new Matrix4();
  const spots: [number, number, number, number, number][] = [];
  const rnd = (i: number, k: number) => { const r = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return r - Math.floor(r); };
  for (let i = 0; i < count; i += 1) {
    const z = 62 - (i / count) * 250;
    const x = (rnd(i, 1) - 0.5) * 120;
    spots.push([x, 1.2 + rnd(i, 2) * 4, z, 46 + rnd(i, 3) * 50, 9 + rnd(i, 4) * 12]);
  }
  const mesh = new InstancedMesh(g, new ShaderMaterial({
    uniforms: { ...shared, uMist: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed; uniform float uTime; varying vec2 vUv; varying vec4 vS; varying vec3 vW;
      void main(){ vUv = uv; vS = aSeed;
        vec3 c = instanceMatrix[3].xyz; c.x += sin(uTime * 0.03 + aSeed.x * 20.0) * 7.0;
        vec3 r = vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]); r = normalize(r);
        vec3 w = c + r * position.x * aSeed.y + vec3(0.0, 1.0, 0.0) * position.y * aSeed.z;
        vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: COMMON + /* glsl */ `
      uniform float uMist; varying vec2 vUv; varying vec4 vS; varying vec3 vW;
      void main(){
        vec2 q = vUv * 2.0 - 1.0;
        float n = texture2D(uNoise, vUv * vec2(1.1, 0.5) + vS.x + vec2(uTime * 0.004, 0.0)).r;
        float n2 = texture2D(uNoise, vUv * vec2(2.4, 1.3) - vS.x - vec2(uTime * 0.007, 0.0)).g;
        float a = smoothstep(1.0, 0.15, length(q * vec2(1.0, 1.05)));
        a *= smoothstep(0.30, 0.75, n * 0.65 + n2 * 0.4);
        float d = distance(vW, cameraPosition);
        a *= smoothstep(9.0, 34.0, d) * uMist * 0.22;
        vec3 rd = normalize(vW - cameraPosition);
        vec3 c = air(vec3(rd.x, abs(rd.y) * 0.4 + 0.02, rd.z)) * 1.04;
        gl_FragColor = safe(vec4(c, a));
      }`,
  }), count);
  spots.forEach(([x, y, z, w, h], i) => {
    m.makeTranslation(x, y, z);
    mesh.setMatrixAt(i, m);
    seed.set([rnd(i, 5), w, h, 0], i * 4);
  });
  g.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

/** Dust in the light. A box of motes that travels with the camera. */
export function buildDust(shared: Shared, count: number): Points {
  const g = new BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i += 1) { const r = Math.sin(i * 91.17 + 3.1) * 43758.5453; pos[i] = r - Math.floor(r); }
  g.setAttribute('position', new BufferAttribute(pos, 3));
  const p = new Points(g, new ShaderMaterial({
    uniforms: { ...shared, uPx: { value: 1 } },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uPx; varying float vA;
      void main(){
        vec3 b = vec3(34.0, 16.0, 34.0);
        vec3 p = position * b + vec3(uTime * 0.35, sin(uTime * 0.2 + position.x * 30.0) * 0.6 - uTime * 0.06, uTime * 0.16);
        p = mod(p - cameraPosition, b) - b * 0.5 + cameraPosition;
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
        gl_PointSize = min(uPx * (0.6 + position.z) * 26.0 / -v.z, 7.0 * uPx);
        vA = smoothstep(17.0, 7.0, -v.z) * smoothstep(0.6, 2.5, -v.z) * step(${(-0.9).toFixed(1)}, p.y);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; ${SAFE} uniform vec3 uSunCol, uHor; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = safe(vec4((uSunCol * 0.22 + uHor * 0.25) * smoothstep(0.5, 0.0, d) * vA, 1.0)); }`,
  }));
  p.frustumCulled = false;
  p.renderOrder = 8;
  return p;
}
