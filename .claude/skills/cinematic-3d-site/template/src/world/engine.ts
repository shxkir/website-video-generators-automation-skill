import {
  BackSide, Color, DepthTexture, Mesh, NearestFilter, OrthographicCamera, PerspectiveCamera, RepeatWrapping, Scene, ShaderMaterial,
  TextureLoader, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, UnsignedIntType, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
  type InstancedMesh, type Material, type Object3D, type Points, type Texture,
} from 'three';
import { THEME } from '../theme';
import { ACCENT, AMBER, GATE_Z, makeNoise, makeShared, PASS, PLAZA, type Shared } from './atmosphere';
import concreteUrl from './assets/concrete.webp';
import { buildDust, buildMist, buildSky } from './air';
import { apartAt, gateAt, layersAt, liftAt, marchAt, musterAt, passOn, ringAt, shutAt, sitesAt, smooth, solidAt } from './beats';
import { Buildings, PH, toWorld } from './building';
import { Crowd, LOCKUP } from './crowd';
import { Ground } from './ground';
import { makeShot, sample } from './journey';
import { loadKit } from './kit';
import { Pass } from './pass';
import { Post } from './post';
import { SiteWorks } from './site';
import { getUi, setUi, world, type Quality } from './store';
import { Walkers } from './walkers';

interface Tier { dpr: number; samples: number; mirror: number; shadow: number; mist: number; dust: number; embers: number; crowd: number; bloom: boolean; people: [number, number, number]; near: [number, number]; busy: number }
const TIERS: Record<'high' | 'mid' | 'low', Tier> = {
  high: { dpr: 1.75, samples: 4, mirror: 0.5, shadow: 2048, mist: 22, dust: 500, embers: 11000, crowd: 900, bloom: true, people: [18, 90, 620], near: [11, 34], busy: 1 },
  mid: { dpr: 1.35, samples: 2, mirror: 0.36, shadow: 1536, mist: 14, dust: 300, embers: 7000, crowd: 640, bloom: true, people: [8, 50, 440], near: [8, 24], busy: 0.8 },
  low: { dpr: 1.0, samples: 0, mirror: 0, shadow: 1024, mist: 8, dust: 140, embers: 3000, crowd: 380, bloom: true, people: [4, 24, 280], near: [6, 16], busy: 0.6 },
};

/** What this machine should be asked to do. `?world=high|mid|low|none`
 *  overrides it, which is how the scenes are photographed for the posters. */
export function pickQuality(): Quality {
  const forced = new URLSearchParams(location.search).get('world');
  if (forced === 'high' || forced === 'mid' || forced === 'low' || forced === 'none') return forced;
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return 'none';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'none';
  const coarse = matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  const save = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (save) return 'low';
  if (coarse) return cores >= 6 ? 'mid' : 'low';
  if (/intel|uhd|iris|mali|adreno/i.test(name) && !/arc/i.test(name)) return 'mid';
  return cores >= 6 ? 'high' : 'mid';
}

const frame = () => new Promise<void>((r) => { requestAnimationFrame(() => r()); });

export class Engine {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(40, 1, 0.3, 620);
  private shared: Shared;
  private tier: Tier;
  private post: Post;
  private build!: Buildings;
  private works!: SiteWorks;
  private walkers!: Walkers;
  private pass!: Pass;
  private ground!: Ground;
  private crowd!: Crowd;
  private dust!: Points;
  private mist!: InstancedMesh;
  private detail!: Texture;
  private casters: { m: Mesh; own: Material; depth: Material }[] = [];
  private shadowCam = new OrthographicCamera(-70, 70, 70, -70, 1, 420);
  private shadowRT: WebGLRenderTarget;
  private depthMat: ShaderMaterial;

  private shot = makeShot();
  private raf = 0;
  private last = 0;
  private time = 0;
  private form = 0;
  /** The smoothed journey position; `world.u` is where the page says we are. */
  private u = 0;
  private fade = 1;
  private pendingCut = false;
  private started = false;
  private disposed = false;
  private W = 1;
  private H = 1;
  private scale = 1;
  private sinceLook = 0;
  private lookIn = 1;
  private black = 0;
  private slow = 0;
  private mean = 0;
  private before = 0;
  private settled = false;
  private unseen = false;
  private photo = false;
  private frames = 0;
  private px = 0;
  private py = 0;
  private hover = 0;
  private tags = new WeakMap<Element, number>();
  private role = world.scope;
  private dirty = 2;
  private seenScope = world.scope;
  private shadowAt = -10;
  private motion = matchMedia('(prefers-reduced-motion: reduce)');
  private v = new Vector3();
  private v2 = new Vector3();
  private ray = new Vector3();
  private ahead = new Vector3();
  private rayOn = false;
  private touch = { id: -1, x: 0, y: 0, moved: 0 };
  private offs: (() => void)[] = [];
  private textures: Texture[] = [];

  constructor(private canvas: HTMLCanvasElement, quality: 'high' | 'mid' | 'low') {
    this.tier = TIERS[quality];
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.autoClear = true;
    this.renderer.setClearColor(new Color('#101415'));
    this.renderer.info.autoReset = true;
    this.shared = makeShared(makeNoise());
    this.post = new Post(this.tier.samples);
    this.post.bloomOn = this.tier.bloom;
    this.shadowRT = new WebGLRenderTarget(this.tier.shadow, this.tier.shadow);
    this.shadowRT.depthTexture = new DepthTexture(this.tier.shadow, this.tier.shadow, UnsignedIntType);
    this.shadowRT.depthTexture.minFilter = NearestFilter;
    this.shadowRT.depthTexture.magFilter = NearestFilter;
    this.shared.uShadow.value = this.shadowRT.depthTexture;
    this.depthMat = new ShaderMaterial({
      side: BackSide,
      vertexShader: `void main(){ mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = modelMatrix * instanceMatrix;
        #endif
        gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }`,
      fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }',
    });
    this.shadowCam.layers.set(1);
  }

  async start() {
    const step = async (p: number) => { setUi({ progress: p }); await frame(); };
    await step(0.08);
    await Promise.race([
      Promise.all([`600 40px ${THEME.display}`, `500 40px ${THEME.data}`].map((f) => document.fonts.load(f))),
      new Promise((r) => { setTimeout(r, 900); }),
    ]).catch(() => undefined);
    if (this.disposed) return;
    const s = this.shared, sc = this.scene;
    const [kit, detail] = await Promise.all([
      loadKit((p) => setUi({ progress: 0.08 + p * 0.42 })),
      new TextureLoader().loadAsync(concreteUrl),
    ]);
    if (this.disposed) return;
    detail.wrapS = RepeatWrapping; detail.wrapT = RepeatWrapping; detail.colorSpace = NoColorSpace; detail.anisotropy = 8;
    detail.minFilter = LinearMipmapLinearFilter; detail.magFilter = LinearFilter;
    this.detail = detail;
    this.textures = [kit.floorLight, ...kit.panel.flatMap((p) => [p.colour, p.normal]), ...kit.people.flatMap((p) => [p.poses, p.colour, p.mask, p.normal])];
    this.build = new Buildings(s, kit, detail); sc.add(this.build.group);
    this.works = new SiteWorks(s, kit, detail); sc.add(this.works.group);
    await step(0.56);
    if (this.disposed) return;
    this.walkers = new Walkers(s, kit, this.tier.people, this.tier.near); sc.add(this.walkers.group);
    this.pass = new Pass(s); sc.add(this.pass.group);
    this.ground = new Ground(s, detail); sc.add(this.ground.mesh);
    sc.add(buildSky(s));
    this.mist = buildMist(s, this.tier.mist); sc.add(this.mist);
    this.dust = buildDust(s, this.tier.dust); sc.add(this.dust);
    await step(0.64);
    if (this.disposed) return;
    this.crowd = new Crowd(s, this.tier.crowd, this.tier.embers); sc.add(this.crowd.group);
    sc.traverse((o: Object3D) => {
      const m = o as Mesh;
      if (!m.isMesh || !m.layers.isEnabled(1)) return;
      this.casters.push({ m, own: m.material as Material, depth: (m.userData.depth as Material | undefined) ?? this.depthMat });
    });
    this.listen();
    this.resize();
    await step(0.74);
    if (this.disposed) return;
    this.u = world.u;
    this.compose(0);
    /* Compiled for the target they are drawn into, or they compile twice. */
    this.crowd.group.visible = true;
    this.renderer.setRenderTarget(this.post.target);
    const compiled = this.renderer.compileAsync(sc, this.camera).catch(() => undefined);
    this.renderer.setRenderTarget(null);
    await compiled;
    await step(0.96);
    if (this.disposed) return;
    this.started = true;
    if (this.motion.matches) this.form = 1;
    const still = new URLSearchParams(location.search).has('still');
    if (still) { this.form = 1; this.time = 14; }
    setUi({ progress: 1, ready: true });
    if (still) return; // photographed frame by frame instead
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  private listen() {
    const on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void) => {
      window.addEventListener(k, f, { passive: true });
      this.offs.push(() => window.removeEventListener(k, f));
    };
    on('resize', () => this.resize());
    on('pointermove', (e) => {
      world.pointer.x = (e.clientX / this.W) * 2 - 1;
      world.pointer.y = 1 - (e.clientY / this.H) * 2;
      world.pointer.active = true;
    });
    /* Hands on. The pass can be turned, a panel can be left open, a storey
       can be drawn out, and the water answers. A drag is never a click. */
    on('pointerdown', (e) => {
      if (world.covered || (e.target as Element | null)?.closest?.('a,button,input,select,textarea,label,video,[role=dialog]')) return;
      this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
      world.pointer.x = (e.clientX / this.W) * 2 - 1; world.pointer.y = 1 - (e.clientY / this.H) * 2; world.pointer.active = true;
      if (this.onPass(e.clientX, e.clientY)) { this.pass.spin.held = true; this.hand(); }
    });
    on('pointermove', (e) => {
      const t = this.touch;
      if (e.pointerId === t.id) {
        const dx = e.clientX - t.x, dy = e.clientY - t.y;
        t.moved += Math.abs(dx) + Math.abs(dy); t.x = e.clientX; t.y = e.clientY;
        const q = this.pass.spin;
        if (q.held) { q.y += dx * 0.009; q.x = Math.max(-0.9, Math.min(0.9, q.x + dy * 0.006)); q.vy = dx * 0.35; q.vx = dy * 0.2; }
      }
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== this.touch.id) return;
      const click = e.type === 'pointerup' && this.touch.moved < 9 && !this.pass.spin.held;
      this.touch.id = -1; this.pass.spin.held = false;
      if (click) {
        this.cast();
        const u = this.u;
        const hit = this.rayOn && (u < 0.95 || u > 2.95) && u < 6 && this.build.tap(this.camera.position, this.ray, apartAt(u));
        const p = this.shared.uPointer.value;
        if (!hit && this.hover > 0.05) this.shared.uRipple.value.set(p.x, p.y, this.time, 1);
      }
      if (e.pointerType !== 'mouse') world.pointer.active = false;
      this.hand();
    };
    on('pointerup', up); on('pointercancel', up);
    document.documentElement.addEventListener('pointerleave', this.leave);
    this.offs.push(() => document.documentElement.removeEventListener('pointerleave', this.leave));
    const mo = () => { this.dirty = 3; };
    this.motion.addEventListener('change', mo);
    this.offs.push(() => this.motion.removeEventListener('change', mo));
    this.canvas.addEventListener('webglcontextlost', this.lost);
  }
  /** Is this spot on the glass on the pass? */
  private onPass(x: number, y: number) {
    if (world.mode !== 'journey' || passOn(this.u) < 0.5) return false;
    this.v.set(PASS.x, PASS.y, PASS.z).project(this.camera);
    const h = this.H / (Math.tan((this.camera.fov * Math.PI) / 360) * 2 * 8.4);
    return Math.abs(x - (this.v.x * 0.5 + 0.5) * this.W) < h * 1.9 && Math.abs(y - (0.5 - this.v.y * 0.5) * this.H) < h * 2.1;
  }
  /** Say what a hand would do here. */
  private hand() {
    const t = document.documentElement.dataset;
    const x = (world.pointer.x * 0.5 + 0.5) * this.W, y = (0.5 - world.pointer.y * 0.5) * this.H;
    const want = this.pass.spin.held ? 'held' : !world.pointer.active ? '' : this.onPass(x, y) ? 'turn' : this.build.over >= 0 ? 'pull' : '';
    if ((t.hand ?? '') === want) return;
    if (want) t.hand = want; else delete t.hand;
  }
  /** The pointer as a direction into the world. */
  private cast() {
    this.ray.set(world.pointer.x, world.pointer.y, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    this.rayOn = true;
  }
  private leave = () => { world.pointer.active = false; };
  private lost = (e: Event) => { e.preventDefault(); this.dispose(); setUi({ quality: 'none', ready: true, progress: 1 }); };
  private release() {
    world.anchors.forEach((l) => { delete l.el.dataset.on; });
    delete document.documentElement.dataset.hand;
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.W = w; this.H = h;
    const forced = Number(new URLSearchParams(location.search).get('dpr'));
    const dpr = forced || Math.min(devicePixelRatio || 1, this.tier.dpr) * this.scale;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const b = this.renderer.getDrawingBufferSize(new Vector2());
    this.post.setSize(b.x, b.y);
    if (this.tier.mirror) this.ground?.setSize(Math.round(b.x * this.tier.mirror), Math.round(b.y * this.tier.mirror));
    if (this.crowd) this.crowd.px = b.y / 900;
    if (this.dust) (this.dust.material as ShaderMaterial).uniforms.uPx.value = dpr;
    this.dirty = 3;
  }

  /** Jump: dip to dark, change place, come back up. */
  cut() { if (this.started && !this.motion.matches) this.pendingCut = true; else { this.u = world.u; this.dirty = 3; } }

  private loop = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    const real = now - this.last;
    this.last = now;
    if (document.hidden) return;
    if (world.covered) {
      /* Out of sight is the time to change place: no dip, no travelling. */
      if (this.u !== world.u) { this.u = world.u; this.dirty = 14; }
      /* And for the building to finish going up: left half built, its loose
         walls would hang in front of the mark at the foot of the page. */
      if (this.started) { this.form = 1; this.unseen = true; }
      this.pendingCut = false; this.fade = 0;
      delete document.documentElement.dataset.hand;
      return;
    }
    const calm = this.motion.matches;
    if (calm) {
      /* No scrubbing and no ambient motion: a still per scene. */
      const rest = [0.12, 1.74, 2.62, 3.6, 4.55, 5.86, 6.5, 7.78];
      const want = world.mode === 'journey' ? rest[Math.min(7, Math.floor(world.u + 0.35))] : world.u;
      if (Math.abs(want - this.u) > 1e-3) { this.u = want; this.dirty = 14; }
      if (this.seenScope !== world.scope) { this.seenScope = world.scope; this.dirty = 40; }
      this.fade = 0; this.time = 14;
      this.place();
      if (this.dirty <= 0) return;
      this.dirty -= 1;
      this.compose(0.016);
      this.draw(0.016);
      return;
    }
    this.adapt(real);
    this.time += dt;
    this.form = Math.min(1, this.form + dt / 4.2);

    if (this.pendingCut) {
      this.fade += dt / 0.28;
      if (this.fade >= 1) { this.fade = 1; this.u = world.u; this.pendingCut = false; }
    } else this.fade = Math.max(0, this.fade - dt / 0.7);

    if (!this.pendingCut) {
      const gap = world.u - this.u;
      if (Math.abs(gap) > 1.4) this.pendingCut = true;
      else this.u += gap * (1 - Math.exp(-dt * 10));
      if (Math.abs(world.u - this.u) < 1e-5) this.u = world.u;
    }
    this.compose(dt);
    this.draw(dt);
    this.watch(dt);
  };

  /** A picture that has gone completely black is a fault, never a scene. Drop
   *  the bloom first; if that was not it, hand over to the stills. */
  private watch(dt: number) {
    this.sinceLook += dt;
    if (this.sinceLook < this.lookIn || this.form < 0.9 || this.fade > 0) return;
    this.sinceLook = 0;
    const gl = this.renderer.getContext();
    /* One row, one read: asking the GPU for pixels is not free. */
    const w = gl.drawingBufferWidth, px = new Uint8Array(w * 4);
    gl.readPixels(0, Math.floor(gl.drawingBufferHeight * 0.55), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (px.some((v, k) => k % 4 !== 3 && v > 2)) { this.black = 0; this.lookIn = 3; return; }
    this.lookIn = 0.5;
    this.black += 1;
    if (this.black === 2) { console.warn('[world] black frame at', this.u.toFixed(2)); this.post.bloomOn = false; }
    if (this.black >= 4) { this.dispose(); setUi({ quality: 'none', ready: true, progress: 1 }); }
  }

  /** Ease resolution down until the frame rate holds. Never up: a scene that
   *  breathes between two sharpnesses is worse than one that settles. */
  private adapt(ms: number) {
    this.frames += 1;
    if (this.frames < 40 || ms > 400) return;
    this.slow = this.slow * 0.95 + (ms > 20 ? 1 : 0) * 0.05;
    this.mean = this.mean ? this.mean * 0.95 + ms * 0.05 : ms;
    if (this.settled || this.frames < 90) return;
    if (this.before && this.mean > this.before * 0.92) {
      /* The last step bought nothing: the display or the CPU is the limit
         (a 30 fps battery saver, say), so give the pixels back and stop. */
      this.scale = Math.min(1, this.scale / 0.82);
      this.settled = true;
      this.resize();
      return;
    }
    if (this.slow > 0.6 && this.scale > 0.5) {
      this.before = this.mean;
      this.scale *= 0.82; this.slow = 0; this.frames = 0; this.mean = 0;
      if (this.scale < 0.7) this.tier = { ...this.tier, mirror: 0 };
      this.resize();
    }
  }

  private compose(dt: number) {
    const s = this.shared, u = this.u, sh = sample(u, this.shot);
    s.uTime.value = this.time;
    s.uForm.value = this.form;
    s.uSunDir.value.copy(sh.sunDir);
    s.uSunCol.value.copy(sh.sun);
    s.uZen.value.copy(sh.zen);
    s.uHor.value.copy(sh.hor);
    s.uAmb.value = sh.amb; s.uFogDen.value = sh.fog; s.uFogFall.value = sh.fall; s.uCloud.value = sh.cloud;
    s.uLamp.value = sh.lamp * smooth(0.5, 1, this.form);

    /* Camera */
    const a = this.W / this.H;
    const tall = 1 - smooth(0.8, 1.2, a);
    const c = this.camera;
    const half = Math.tan((sh.fov * Math.PI) / 360) * (1.6 * 0.66);
    c.fov = Math.max(sh.fov, Math.min(60, (Math.atan(half / a) * 360) / Math.PI)) * (1 + tall * Math.max(0, -sh.dolly));
    c.aspect = a;
    const k = 1 - Math.exp(-dt * 3);
    const active = world.pointer.active && !this.motion.matches;
    this.px += ((active ? world.pointer.x : 0) - this.px) * k;
    this.py += ((active ? world.pointer.y : 0) - this.py) * k;
    const back = 1 + tall * Math.max(0, sh.dolly);
    const reach = this.v.subVectors(sh.look, sh.pos).length();
    c.position.copy(sh.pos).sub(sh.look).multiplyScalar(back).add(sh.look);
    const drift = this.motion.matches ? 0 : 1;
    c.position.x += this.px * reach * 0.016 + Math.sin(this.time * 0.23) * 0.09 * drift;
    c.position.y += this.py * reach * 0.007 + Math.sin(this.time * 0.31) * 0.06 * drift;
    const intro = (1 - Math.min(1, this.form)) ** 3 * (u < 1 ? 1 : 0);
    c.position.y += intro * 2.2; c.position.z += intro * 9.0;
    c.up.set(0, 1, 0);
    c.lookAt(sh.look);
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    const dx = sh.sx * (1 - tall) + sh.px * tall, dy = sh.sy * (1 - tall) + sh.py * tall;
    c.projectionMatrix.elements[8] = -dx;
    c.projectionMatrix.elements[9] = -dy;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();

    this.ahead.set(0, 0, -1).transformDirection(c.matrixWorld);

    /* The pointer, on the ground and on the building */
    let near = 0;
    this.rayOn = false;
    if (active) {
      this.cast();
      if (this.ray.y < -0.01) {
        const t = -c.position.y / this.ray.y;
        if (t < 130) {
          this.v.copy(this.ray).multiplyScalar(t).add(c.position);
          const p = s.uPointer.value;
          const q = 1 - Math.exp(-dt * 9);
          if (this.hover < 0.02) p.set(this.v.x, this.v.z, p.z, 0);
          p.x += (this.v.x - p.x) * q; p.y += (this.v.z - p.y) * q;
          near = 1;
        }
      }
    }
    this.hover += (near - this.hover) * k;
    s.uPointer.value.z = this.hover;

    /* The story */
    const still = this.motion.matches || !this.started || this.photo;
    const g = gateAt(u), on = passOn(u), lift = liftAt(u), solid = solidAt(u), sites = sitesAt(u), apart = apartAt(u);
    /* By the end of the day the building is up, however fast the reader came
       down the page: a wall still flying in would cross the mark. */
    const built = u > 6.9 ? 1 : this.form;
    this.build.update(dt, this.time, {
      form: built, apart, scope: world.scope, sites, muster: ringAt(u) * smooth(0, 0.25, musterAt(u)), still: still || this.unseen || built > this.form,
      eye: c.position, ray: this.rayOn && u < 5 && on < 0.5 ? this.ray : null, home: u < 0.98 || (u > 5.9 && u < 7),
    });
    this.unseen = false;
    this.build.detail(u > 3.75 && u < 5.05);
    this.works.update(this.time);
    this.pass.update(dt, this.time, layersAt(u), on, shutAt(u), this.px, this.py);
    this.walkers.update(dt, this.time, u, {
      eye: c.position, ahead: this.ahead, build: this.build, gate: g, muster: musterAt(u), march: marchAt(u), lift, crowd: this.crowd, form: this.form, still, busy: this.tier.busy,
    });
    this.crowd.update(u > 6.9, lift, solid, this.px, this.py);
    s.uIndoor.value = sh.indoor * smooth(0.25, 0.9, this.form);
    s.uTape.value = smooth(6.2, 7, u) * 0.6;
    const held = smooth(0.50, 0.58, g) * (u > 1.95 && u < 3.05 ? 1 : 0);
    s.uHold.value.set(this.walkers.second.x, GATE_Z, held, 0);
    this.ground.uniforms.uRing.value = ringAt(u); this.ground.uniforms.uWet.value = sh.wet; this.ground.uniforms.uSites.value = sites;
    const mist = (this.mist.material as ShaderMaterial).uniforms.uMist;
    mist.value = (1 - smooth(3.7, 4.1, u) * 0.8 + smooth(5, 5.3, u) * 0.6) * (1 - on * 0.6) * smooth(0.05, 0.6, this.form);

    const pt = s.uPt.value, col = s.uPtC.value;
    pt[0].set(PASS.x - 2.6, PASS.y + 2.6, PASS.z + 4.2, 0.10);
    col[0].set('#FFF4E4').multiplyScalar(1.5 * on);
    pt[1].set(this.walkers.second.x, 1.35, GATE_Z + 0.75, 0.9);
    col[1].copy(AMBER).multiplyScalar(2.4 * held * (0.8 + 0.2 * Math.sin(this.time * 4)));
    if (solid > 0.01) { pt[2].set(LOCKUP.x, LOCKUP.y - 4, LOCKUP.z - 8, 0.008); col[2].set('#FFF3DF').multiplyScalar(0.9 * solid); }
    else { pt[2].set(PLAZA.x, 6, PLAZA.z - 7, 0.02); col[2].copy(ACCENT).multiplyScalar(0.12 * ringAt(u)); }

    /* Lens */
    const pu = this.post.uniforms;
    const close = on * (1 - smooth(1.93, 2.0, u)), gate = smooth(2.18, 2.36, u) * (1 - smooth(2.82, 2.94, u));
    const focus = close > gate ? this.v.set(PASS.x, PASS.y, PASS.z).distanceTo(c.position) : this.v.set(1.4, 1.5, GATE_Z).distanceTo(c.position);
    pu.uFocus.value.set(focus, Math.max(close * 1.15, gate * 0.55), 0.16);
    pu.uRays.value = sh.rays * smooth(0.35, 1, this.form);
    pu.uExp.value = sh.exp; pu.uTime.value = this.time; pu.uNear.value = c.near; pu.uFar.value = c.far;
    pu.uFade.value = this.started && this.form < 0.12 ? 1 - this.form * 8.3 : Math.min(1, Math.max(0, this.fade)) * (this.form >= 0.12 ? 1 : 0);
    this.post.aimSun(sh.sunDir, c, c.matrixWorldInverse);
    this.place();
    this.hand();
  }

  /** Pin DOM labels to the things they name. */
  private place() {
    const c = this.camera;
    if (this.role !== world.scope) { this.role = world.scope; this.tags = new WeakMap(); }
    for (const l of world.anchors) {
      const vis = world.mode === 'journey' && this.u > l.from && this.u < l.to;
      if (!vis) { if (l.el.dataset.on) delete l.el.dataset.on; continue; }
      const f = l.el.dataset.follow;
      const at = f === 'first' ? this.v.copy(this.walkers.first).setY(2.05)
        : f === 'second' ? this.v.copy(this.walkers.second).setY(2.05) : this.v.set(...l.at);
      /* A storey is longer than it slides, so its label can stay where it is. */
      if (f?.startsWith('storey')) { const n = Number(f.slice(6)); const [wx, wz] = toWorld(0, l.at[0], l.at[2]); at.set(wx, n * PH + 1.7 + this.build.lift(n), wz); l.el.dataset.near = this.build.over === n || this.build.slide(n) > 3 ? '1' : ''; }
      at.project(c);
      if (at.z > 1) { delete l.el.dataset.on; continue; }
      const x = (at.x * 0.5 + 0.5) * this.W, y = (-at.y * 0.5 + 0.5) * this.H;
      /* A label never sits on the copy, or runs off the glass. */
      const flat = this.W >= 900 && innerWidth > innerHeight;
      const copy = flat && this.u > 1 && this.u < 6 ? this.W * 0.42 : 0;
      const left = l.el.classList.contains('pin--left');
      let wide = this.tags.get(l.el);
      if (wide === undefined) this.tags.set(l.el, wide = ((l.el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) + (left || l.el.classList.contains('pin--right') ? 44 : 0));
      if ((left ? x - wide + this.W * 0.06 : x) < copy || x > this.W - 70 || y < 96 || y > this.H - 40 || (!flat && (y > this.H * 0.44 || y < 120))) { delete l.el.dataset.on; continue; }
      /* Near the right edge the tag slides back into frame; its stem stays put. */
      l.el.style.setProperty('--dx', `${Math.min(0, this.W - 12 - x - wide).toFixed(0)}px`);
      l.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      l.el.dataset.on = '1';
    }
  }

  private shadows() {
    const f = this.v2.copy(this.shot.look).sub(this.shot.pos).setY(0);
    const aerial = smooth(26, 60, this.shot.pos.y), u = this.u;
    const end = u > 6.98;
    const size = end ? 46 : 50 + aerial * 62;
    if (end) f.set(PLAZA.x, 0, PLAZA.z - 6);
    else f.normalize().multiplyScalar(30 + aerial * 62).add(this.shot.pos).setY(6);
    const cam = this.shadowCam;
    cam.left = -size; cam.right = size; cam.top = size; cam.bottom = -size;
    cam.position.copy(this.shot.sunDir).multiplyScalar(210).add(f);
    cam.up.set(0, 1, 0);
    cam.lookAt(f);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    this.shared.uShadowM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    this.casters.forEach((k) => { k.m.material = k.depth; });
    this.shared.uShadowOn.value = 0;
    this.renderer.setRenderTarget(this.shadowRT);
    this.renderer.clear();
    this.renderer.render(this.scene, cam);
    this.casters.forEach((k) => { k.m.material = k.own; });
    this.shared.uShadowOn.value = 1;
  }

  private draw(dt: number) {
    /* Shadows crawl with the sun, so every other frame is plenty. */
    this.shadowAt += 1;
    if (this.shadowAt % 2 === 0 || this.shadowAt < 4) this.shadows();
    const mirror = this.tier.mirror > 0 && (this.shot.pos.y < 30 || this.u > 7);
    this.ground.mirrorOn = mirror;
    if (mirror) this.ground.renderMirror(this.renderer, this.scene, this.camera);
    this.renderer.setRenderTarget(this.post.target);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.post.render(this.renderer, dt, this.shot.bloom);
    if (this.canvas.dataset.drawn !== '1') this.canvas.dataset.drawn = '1';
  }

  /** For photographing a scene: settle everything at `u` and draw it. */
  still(u: number) {
    world.u = u; this.u = u; this.fade = 0; this.pendingCut = false; this.form = 1;
    this.photo = true;
    for (let i = 0; i < 24; i += 1) this.compose(0.05);
    this.shadowAt = 0;
    this.draw(0.016);
  }

  /** One frame of film: `dt` seconds later, at `u`. */
  frame(u: number, dt: number) {
    world.u = u; this.u = u; this.photo = true;
    this.compose(dt);
    this.draw(dt);
  }

  /** Draw wherever the page has scrolled to. For the checks in tools/qa. */
  settle() { if (!world.covered) this.still(world.u); }
  stop() { cancelAnimationFrame(this.raf); }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.release();
    this.offs.forEach((f) => f());
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.scene.traverse((o) => {
      const mesh = o as Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
    });
    this.casters.forEach((k) => k.depth.dispose());
    this.walkers?.dispose();
    this.pass?.dispose();
    this.ground?.dispose();
    this.detail?.dispose();
    this.textures.forEach((t) => t.dispose());
    this.post.dispose();
    this.shared.uNoise.value.dispose();
    this.shadowRT.depthTexture?.dispose();
    this.shadowRT.dispose();
    this.depthMat.dispose();
    this.renderer.dispose();
    if (getUi().ready) setUi({ ready: false, progress: 0 });
  }
}
