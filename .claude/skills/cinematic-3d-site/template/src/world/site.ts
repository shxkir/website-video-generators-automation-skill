import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Quaternion,
  ShaderMaterial, Vector3, type Texture,
} from 'three';
import { CLIP, COMMON, GATE_Z, type Shared } from './atmosphere';
import { SITES } from './building';
import type { Kit } from './kit';

/**
 * Everything on site that is not a building or a person: the gate, the
 * barriers either side of it, two cranes, and the rest of the city in fog.
 */
const VERT = /* glsl */ `
attribute vec4 aCol; varying vec3 vW, vN; varying vec4 vC; varying vec3 vL;
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.0); vL = position; vW = w.xyz; vN = normalize(mat3(m) * normal.xyz); vC = aCol;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `${COMMON} uniform sampler2D uDetail; uniform float uGloss, uGrain; varying vec3 vW, vN; varying vec4 vC; varying vec3 vL;
void main(){
  ${CLIP}
  vec3 n = normalize(vN);
  vec4 d = texture2D(uDetail, (abs(n.y) > 0.5 ? vL.xz : vec2(vL.x + vL.z, vL.y)) * 0.55);
  vec3 alb = vC.rgb * vC.rgb; // stored as a square root, for the darks
  alb *= mix(1.0, 0.6 + 0.8 * d.b, uGrain);
  vec3 c = shade(vW, normalize(n + vec3(d.r - 0.5, d.g - 0.5, 0.0) * 0.25 * uGrain), alb, uGloss, 1.0);
  if (vC.a > 0.5){
    /* a lane that has said no goes amber */
    float no = uHold.z * exp(-sq((vW.x - uHold.x) * 1.15) * 1.4) * step(abs(vW.z - uHold.y), 1.6) * step(vW.y, 1.4);
    c = mix(uHv * 1.25, vec3(1.0, 0.30, 0.05) * 2.6, sat(no * 1.6)) * (0.25 + uLamp);
  }
  else if (vC.a > 0.2) c = mix(vec3(0.05, 0.06, 0.06), vec3(0.55, 0.62, 0.62), 0.5 + 0.5 * smoothstep(0.3, 0.7, fract(vL.y * 3.0))) * 0.9;
  else if (vC.a > 0.08) c = vC.rgb * vC.rgb * (0.6 + 2.6 * uLamp); // lit in its own colour: see tools/world/addmodel.py
  gl_FragColor = safe(vec4(fog(c, vW), 1.0));
}`;

const DEPTH = 'void main(){ mat4 m = modelMatrix;\n#ifdef USE_INSTANCING\nm = modelMatrix * instanceMatrix;\n#endif\ngl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }';
const rnd = (i: number, s: number) => { const r = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return r - Math.floor(r); };

export class SiteWorks {
  group = new Group();
  gate: Mesh;
  private jibs: { g: Group; speed: number; at: number }[] = [];
  private load = new Group();
  private city: InstancedMesh;

  constructor(shared: Shared, kit: Kit, detail: Texture) {
    const depth = new ShaderMaterial({ uniforms: {}, vertexShader: DEPTH, fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }' });
    const mat = (gloss: number, grain: number) => new ShaderMaterial({ uniforms: { ...shared, uDetail: { value: detail }, uGloss: { value: gloss }, uGrain: { value: grain } }, vertexShader: VERT, fragmentShader: FRAG });
    const steel = mat(0.55, 0.25), stone = mat(0.12, 1), paint = mat(0.25, 0.3);
    const cast = <T extends Mesh>(m: T) => { m.userData.depth = depth; m.layers.enable(1); m.frustumCulled = false; this.group.add(m); return m; };

    this.gate = cast(new Mesh(kit.mesh.gate, steel));
    this.gate.position.set(0, 0, GATE_Z);

    const many = (g: BufferGeometry, m: ShaderMaterial, at: [number, number, number, number?][]) => {
      const mesh = new InstancedMesh(g, m, at.length);
      const q = new Quaternion(), up = new Vector3(0, 1, 0), M = new Matrix4(), one = new Vector3(1, 1, 1);
      at.forEach(([x, y, z, r = 0], i) => mesh.setMatrixAt(i, M.compose(new Vector3(x, y, z), q.setFromAxisAngle(up, r), one)));
      return cast(mesh);
    };
    const rail: [number, number, number, number?][] = [];
    for (const s of [-1, 1]) for (let i = 1; i < 12; i += 1) rail.push([s * (6.8 + i * 3.12), 0, GATE_Z + (rnd(i, s + 3) - 0.5) * 0.10, (rnd(i, s + 5) - 0.5) * 0.03]);
    for (let i = 0; i < 5; i += 1) rail.push([-16.5 - rnd(i, 1) * 0.2, 0, 16 + i * 3.14, Math.PI / 2], [17.2, 0, 14 + i * 3.14, Math.PI / 2]);
    many(kit.mesh.barrier, stone, rail);
    const cones: [number, number, number, number?][] = [];
    for (let i = 0; i < 7; i += 1) cones.push([-5.6, 0, 71 + i * 3.1], [5.6, 0, 71 + i * 3.1]);
    for (let i = 0; i < 5; i += 1) cones.push([14.4 + (rnd(i, 7) - 0.5) * 0.3, 0, 15.5 + i * 2.6]);
    many(kit.mesh.cone, paint, cones);
    many(kit.mesh.kiosk, steel, [[-6.5, 0, 66.8, 0.35], [6.5, 0, 66.8, -0.35]]);

    /* Cranes. One of them is carrying a panel, very slowly. */
    ([[-23, -15, 1, 0.022, 0.5], [SITES[2].x + 19, SITES[2].z - 8, 1.16, -0.017, 2.6]] as const).forEach(([x, z, k, speed, at], i) => {
      const mast = cast(new Mesh(kit.mesh.mast, paint));
      mast.position.set(x, 0, z); mast.scale.setScalar(k);
      const top = new Group();
      top.position.set(x, 40 * k, z); top.scale.setScalar(k);
      const jib = cast(new Mesh(kit.mesh.jib, paint));
      top.add(jib);
      this.group.add(top);
      if (i === 0) {
        const panel = cast(new Mesh(kit.mesh.panelB.clone(), stone));
        const n = panel.geometry.getAttribute('position').count, c = new Uint8Array(n * 4);
        for (let v = 0; v < n; v += 1) c.set([150, 149, 146, 0], v * 4);
        panel.geometry.setAttribute('aCol', new BufferAttribute(c, 4, true));
        panel.position.y = -13;
        const wire = (h: number, x2: number, tilt: number, y: number) => {
          const g = new CylinderGeometry(0.03, 0.03, h, 4), cc = new Uint8Array(g.getAttribute('position').count * 4).fill(40);
          for (let v = 3; v < cc.length; v += 4) cc[v] = 0;
          g.setAttribute('aCol', new BufferAttribute(cc, 4, true));
          const m = new Mesh(g, steel); m.position.set(x2, y, 0); m.rotation.z = tilt; m.frustumCulled = false;
          return m;
        };
        this.load.add(panel, wire(10, 0, 0, -4), wire(2.7, -0.62, -0.5, -10.2), wire(2.7, 0.62, 0.5, -10.2));
        this.load.position.set(27, 0.4, 0);
        top.add(this.load);
      }
      this.jibs.push({ g: top, speed, at });
    });

    /* The rest of the city */
    const spots: [number, number, number, number, number][] = [];
    for (let i = 0; i < 80; i += 1) {
      const a = (i / 80) * Math.PI * 2 + rnd(i, 1) * 0.08, r = 270 + rnd(i, 2) * 170;
      /* low where the mark will stand, so nothing but sky is behind it */
      const open = Math.max(0, Math.cos(a)) ** 6;
      const h = (18 + rnd(i, 3) ** 2 * 74) * (1 - open * 0.82), w = 18 + rnd(i, 4) * 30;
      spots.push([Math.sin(a) * r, h, Math.cos(a) * r + 20, w, a + rnd(i, 5) * 0.5]);
    }
    const cg = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const seed = new Float32Array(spots.length * 4);
    spots.forEach(([, h, , w], i) => seed.set([rnd(i, 6), w, h, rnd(i, 7)], i * 4));
    cg.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4));
    this.city = new InstancedMesh(cg, new ShaderMaterial({
      uniforms: shared,
      vertexShader: 'attribute vec4 aSeed; varying vec3 vW, vN, vL; varying vec4 vS; void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vL = vec3(position.x + position.z, position.y, 0.0) * vec3(aSeed.y, aSeed.z, 1.0); vS = aSeed; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${COMMON} varying vec3 vW, vN, vL; varying vec4 vS;
        void main(){ ${CLIP} vec3 n = normalize(vN);
          vec2 g = vec2(vL.x / 2.3, vL.y / 3.3), f = fract(g), id = floor(g);
          float win = step(0.24, f.x) * step(f.x, 0.76) * step(0.30, f.y) * step(f.y, 0.70) * step(abs(n.y), 0.5);
          float on = step(0.88, fract(sin(dot(id, vec2(12.98, 78.2)) + vS.x * 91.0) * 43758.5));
          vec3 c = shade(vW, n, vec3(0.13, 0.135, 0.14) * mix(1.0, 0.45, win), 0.12, 1.0);
          c += vec3(1.0, 0.74, 0.44) * win * on * uIndoor * 0.16;
          gl_FragColor = safe(vec4(fog(c, vW), 1.0)); }`,
    }), spots.length);
    const q = new Quaternion(), up = new Vector3(0, 1, 0), M = new Matrix4();
    spots.forEach(([x, h, z, w, a], i) => this.city.setMatrixAt(i, M.compose(new Vector3(x, 0, z), q.setFromAxisAngle(up, a), new Vector3(w, h, w * (0.5 + rnd(i, 8) * 0.4)))));
    this.city.frustumCulled = false;
    this.group.add(this.city);
  }

  update(time: number) {
    this.jibs.forEach((j) => { j.g.rotation.y = j.at + Math.sin(time * j.speed) * 0.7; });
    this.load.rotation.set(Math.sin(time * 0.6) * 0.012, time * 0.05, Math.sin(time * 0.47) * 0.014);
  }
}
