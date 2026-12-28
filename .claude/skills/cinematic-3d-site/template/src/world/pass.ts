import {
  AdditiveBlending, CanvasTexture, DoubleSide, ExtrudeGeometry, Group, Mesh, PlaneGeometry, Path, ShaderMaterial, Shape, SRGBColorSpace,
  type Texture,
} from 'three';
import { PASS as COPY } from '../content';
import { THEME } from '../theme';
import { CLIP, COMMON, PASS, type Shared } from './atmosphere';

/**
 * One visit, as an object. Five plates, one for each stage of the record,
 * that arrive as the reader scrolls and close up into a single pass. It can
 * be picked up and turned.
 */
const W = 2.3, H = 3.5, T = 0.075;
const PX = 1024, PY = Math.round((PX * H) / W);

type Draw = (c: CanvasRenderingContext2D) => void;
const INK = '#0C1012', LIVE = THEME.accent, ON_LIVE = THEME.onAccent, WHITE = '#F4F3EE';
const sans = (n: number, w = 600) => `${w} ${n}px ${THEME.display}`;
const mono = (n: number, w = 500) => `${w} ${n}px ${THEME.data}`;

function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, fill: string, align: CanvasTextAlign = 'left') {
  c.font = font; c.fillStyle = fill; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y);
}
const round = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const tick = (c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string, w: number) => {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.36, y + s * 0.34); c.lineTo(x + s, y - s * 0.42); c.stroke();
};

/* Colour channel is printed ink; alpha is where the plate itself is solid. */
const FACES: { base: string; draw: Draw; glass?: number; metal?: number }[] = [
  { base: '#15191B', metal: 1, draw: (c) => {
    text(c, COPY.plan.tag, 84, 250, mono(40), LIVE);
    text(c, COPY.plan.name[0], 78, 1010, sans(196), WHITE); text(c, COPY.plan.name[1], 78, 1196, sans(196), WHITE);
    text(c, COPY.plan.line, 84, 1300, sans(44, 500), '#A9B0B2');
    c.fillStyle = '#2B3235'; c.fillRect(84, 1352, PX - 168, 3);
    text(c, COPY.plan.foot[0], 84, 1436, mono(34), '#879092'); text(c, COPY.plan.foot[1], PX - 84, 1436, mono(34), WHITE, 'right');
  } },
  { base: '#E9E8E2', draw: (c) => {
    text(c, COPY.brief.tag, 84, 250, mono(40), '#3A4246');
    COPY.brief.items.forEach((n, i) => {
      const y = 460 + i * 300;
      c.fillStyle = '#FFFFFF'; round(c, 78, y - 104, PX - 156, 250, 26); c.fill();
      c.strokeStyle = '#CBCBC4'; c.lineWidth = 3; c.stroke();
      text(c, n, 130, y + 44, sans(74), INK);
      c.fillStyle = '#1B7A4B'; c.beginPath(); c.arc(PX - 178, y + 20, 48, 0, 7); c.fill();
      tick(c, PX - 200, y + 22, 44, '#fff', 10);
    });
  } },
  { base: LIVE, draw: (c) => {
    text(c, COPY.arrive.tag, 84, 250, mono(40), ON_LIVE);
    /* a pattern in the manner of a code; it does not decode to anything */
    const n = 25, s = 32, x0 = (PX - n * s) / 2, y0 = 400;
    const on = (i: number, j: number) => { const r = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return r - Math.floor(r) > 0.52; };
    c.fillStyle = ON_LIVE;
    for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) {
      const eye = (a: number, b: number) => i >= a && i < a + 8 && j >= b && j < b + 8;
      if (eye(0, 0) || eye(n - 8, 0) || eye(0, n - 8)) continue;
      if (on(i, j)) c.fillRect(x0 + i * s, y0 + j * s, s + 0.5, s + 0.5);
    }
    for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      c.fillStyle = ON_LIVE; c.fillRect(x0 + a * s, y0 + b * s, 7 * s, 7 * s);
      c.fillStyle = LIVE; c.fillRect(x0 + (a + 1) * s, y0 + (b + 1) * s, 5 * s, 5 * s);
      c.fillStyle = ON_LIVE; c.fillRect(x0 + (a + 2) * s, y0 + (b + 2) * s, 3 * s, 3 * s);
    }
    text(c, COPY.arrive.time, 84, 1440, sans(150), ON_LIVE); text(c, COPY.arrive.place, PX - 84, 1436, mono(44), ON_LIVE, 'right');
  } },
  { base: '#0E1719', glass: 0.80, draw: (c) => {
    text(c, COPY.site.tag, 84, 250, mono(40), LIVE);
    c.strokeStyle = '#C9D4D6'; c.lineWidth = 7; c.strokeRect(120, 400, PX - 240, 780);
    c.lineWidth = 4;
    c.beginPath();
    for (const [a, b, d, e] of [[120, 690, 520, 690], [620, 690, 904, 690], [520, 400, 520, 560], [520, 640, 520, 690], [620, 690, 620, 900], [620, 1000, 620, 1180], [120, 930, 420, 930], [420, 930, 420, 1090]]) { c.moveTo(a, b); c.lineTo(d, e); }
    c.stroke();
    c.fillStyle = `${LIVE}38`; c.fillRect(620, 690, 284, 490);
    c.fillStyle = LIVE; c.beginPath(); c.arc(762, 930, 34, 0, 7); c.fill();
    c.strokeStyle = LIVE; c.lineWidth = 6; c.beginPath(); c.arc(762, 930, 66, 0, 7); c.stroke();
    text(c, COPY.site.place, 84, 1340, sans(104), WHITE); text(c, COPY.site.level, 84, 1436, mono(44), '#A9B0B2');
  } },
  { base: '#C9D6D8', glass: 0.16, draw: (c) => {
    text(c, COPY.leave.tag, 84, 250, mono(40), WHITE);
    c.strokeStyle = LIVE; c.lineWidth = 16; c.beginPath(); c.arc(PX / 2, 800, 290, 0, 7); c.stroke();
    tick(c, PX / 2 - 132, 806, 268, LIVE, 34);
    text(c, COPY.leave.time, 84, 1440, sans(150), WHITE); text(c, COPY.leave.line, PX - 84, 1436, mono(44), WHITE, 'right');
  } },
];

function print(f: typeof FACES[number]) {
  const c = document.createElement('canvas');
  c.width = PX; c.height = PY;
  const x = c.getContext('2d')!;
  x.clearRect(0, 0, PX, PY);
  f.draw(x);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export class Pass {
  group = new Group();
  /** Turned by hand; it swings back when let go. */
  spin = { x: 0, y: 0, vx: 0, vy: 0, held: false };
  private plates: { g: Group; mat: ShaderMaterial }[] = [];
  private maps: Texture[] = [];
  private halo: ShaderMaterial;

  constructor(shared: Shared) {
    const s = new Shape(), r = 0.17, w = W / 2, h = H / 2;
    s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
    s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
    s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
    const slot = new Path();
    slot.absarc(0.27, h - 0.24, 0.062, -Math.PI / 2, Math.PI / 2, false); slot.absarc(-0.27, h - 0.24, 0.062, Math.PI / 2, Math.PI * 1.5, false);
    s.holes.push(slot);
    const g = new ExtrudeGeometry(s, { depth: T - 0.024, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 3, curveSegments: 14 });
    g.translate(0, 0, -(T - 0.024) / 2);
    FACES.forEach((f, i) => {
      const map = print(f);
      this.maps.push(map);
      const mat = new ShaderMaterial({
        uniforms: { ...shared, uMap: { value: map }, uBase: { value: new Float32Array(hex(f.base)) }, uGlass: { value: f.glass ?? 1 }, uMetal: { value: f.metal ?? 0 }, uShow: { value: 0 }, uNew: { value: 0 }, uInk: { value: 1 } },
        transparent: true, side: DoubleSide,
        vertexShader: 'varying vec3 vW, vN, vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vL = position; vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `${COMMON} uniform sampler2D uMap; uniform vec3 uBase; uniform float uGlass, uMetal, uShow, uNew, uInk; varying vec3 vW, vN, vL;
          void main(){
            ${CLIP}
            vec2 uv = vL.xy / vec2(${W.toFixed(2)}, ${H.toFixed(2)}) + 0.5;
            float face = step(0.6, abs(normalize(vN).z)) * step(${(T / 2 - 0.004).toFixed(4)}, vL.z);
            vec4 ink = texture2D(uMap, uv) * face * uInk;
            vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
            vec3 alb = mix(uBase, ink.rgb / max(ink.a, 0.001), ink.a);
            float br = texture2D(uNoise, vec2(vL.x * 0.05, vL.y * 6.0)).b;
            n = normalize(n + vec3(0.0, (br - 0.5) * 0.10 * uMetal, 0.0));
            vec3 c = shade(vW, n, alb * 0.86, mix(0.55, 1.4, max(uMetal, 1.0 - uGlass)), 1.0);
            float fr = pow(1.0 - sat(dot(n, v)), 4.0);
            /* a softbox over the shoulder, so the edges are always drawn */
            vec3 rr = reflect(-v, n); float key = smoothstep(0.25, 0.95, dot(rr, normalize(vec3(-0.55, 0.62, 0.56))));
            c += vec3(1.0, 0.98, 0.94) * key * mix(0.16, 0.42, max(uMetal, 1.0 - uGlass));
            c += alb * 0.10;
            c += uHv * uNew * (0.06 + 0.9 * (1.0 - face) * step(abs(normalize(vN).z), 0.5));
            /* printed lime glows a little; so does the edge of the glass */
            c += ink.rgb * ink.a * (1.0 - uGlass) * 0.55;
            float edge = 1.0 - step(0.6, abs(normalize(vN).z));
            float a = mix(uGlass, 1.0, max(max(ink.a, edge * 0.85), fr));
            gl_FragColor = safe(vec4(c, a * uShow));
          }`,
      });
      const plate = new Group();
      const m = new Mesh(g, mat);
      m.renderOrder = 5 + i; m.frustumCulled = false;
      if ((f.glass ?? 1) >= 1) m.layers.enable(1);
      plate.add(m);
      this.group.add(plate);
      this.plates.push({ g: plate, mat });
    });
    /* the light it stands in */
    this.halo = new ShaderMaterial({
      uniforms: { ...shared, uK: { value: 0 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
      fragmentShader: `${COMMON} uniform float uK; varying vec2 vP; void main(){ if (uClip > 0.5) discard; float d = length(vP); gl_FragColor = safe(vec4((uHor * 0.8 + uHv * 0.05) * sq(sat(1.0 - d)) * uK, 1.0)); }`,
    });
    const halo = new Mesh(new PlaneGeometry(13, 13), this.halo);
    halo.position.set(PASS.x, PASS.y, PASS.z - 3); halo.renderOrder = 4;
    halo.name = 'halo';
    this.group.position.set(PASS.x, PASS.y, PASS.z);
    halo.position.sub(this.group.position);
    this.group.add(halo);
  }

  /** layers: 0 → 5 plates down. on: how present it is. shut: closed up into one. */
  update(dt: number, time: number, layers: number, on: number, shut: number, px: number, py: number) {
    this.group.visible = on > 0.004;
    if (!this.group.visible) return;
    const s = this.spin;
    if (!s.held) {
      s.vx += (-s.x * 14 - s.vx * 3.4) * dt; s.vy += (-s.y * 9 - s.vy * 2.6) * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    this.group.position.y = PASS.y + Math.sin(time * 0.8) * 0.05 - (1 - on) * 1.2;
    this.group.rotation.set(0.05 + s.x - py * 0.08 + Math.sin(time * 0.5) * 0.012, -0.62 + shut * 0.40 + s.y + px * 0.16 + Math.sin(time * 0.37) * 0.03, 0.02);
    const gap = 0.44 * (1 - shut) + (T + 0.004) * shut;
    this.plates.forEach(({ g, mat }, i) => {
      const k = Math.min(1, Math.max(0, layers - i)), e = 1 - (1 - k) ** 3;
      const mid = (Math.min(5, Math.max(1, layers)) - 1) / 2;
      g.position.set((1 - e) * 3.4, (1 - e) * (1.6 - i * 0.25) + Math.sin(time * 0.9 + i) * 0.018 * (1 - shut), (i - mid) * gap + (1 - e) * 2.2);
      g.rotation.set((1 - e) * -0.5, (1 - e) * 1.5, (1 - e) * 0.35);
      mat.uniforms.uShow.value = Math.min(1, k * 2.4) * Math.min(1, on * 1.6);
      mat.uniforms.uNew.value = k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
      /* what is under glass stops competing with what is printed on it */
      const over = Math.min(1, Math.max(0, layers - i - 1));
      mat.uniforms.uInk.value = i >= 2 ? 1 - over * (i === 3 ? 0.93 : 0.80) : 1;
      g.visible = k > 0.001;
    });
    this.halo.uniforms.uK.value = on;
  }

  dispose() { this.maps.forEach((m) => m.dispose()); }
}

function hex(h: string) {
  return [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
}
