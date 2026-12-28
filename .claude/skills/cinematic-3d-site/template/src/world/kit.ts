import {
  BufferAttribute, BufferGeometry, DataTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter,
  NoColorSpace, RGBAFormat, SRGBColorSpace, type Texture, TextureLoader,
} from 'three';
import kitUrl from './assets/kit.bin?url';
import floorL from './assets/floor_l.webp';
import panelAc from './assets/panelA_c.webp';
import panelAn from './assets/panelA_n.webp';
import panelBc from './assets/panelB_c.webp';
import panelBn from './assets/panelB_n.webp';
import m1c from './assets/m1_c.webp';
import m1m from './assets/m1_m.webp';
import m1n from './assets/m1_n.webp';
import m2c from './assets/m2_c.webp';
import m2m from './assets/m2_m.webp';
import m2n from './assets/m2_n.webp';
import f1c from './assets/f1_c.webp';
import f1m from './assets/f1_m.webp';
import f1n from './assets/f1_n.webp';

/**
 * The modelled world. Everything here was built and lit offline (see
 * tools/world/README.md), then quantised into one binary: 16-bit positions,
 * 8-bit normals, and skeletal poses as half floats for the vertex shader.
 */
type Span = [offset: number, length: number];
interface MeshHead { n: number; c: number[]; h: number[]; p: Span; nr: Span; uv: Span; i: Span; w32: number; col?: Span; si?: Span; sw?: Span }
interface PersonHead { bones: number; frames: number; cycle: number; lod: MeshHead[]; anim: Span }

export interface Person { lod: BufferGeometry[]; poses: DataTexture; bones: number; frames: number; cycle: number; colour: Texture; mask: Texture; normal: Texture }
export interface Kit {
  mesh: Record<'panelA' | 'panelB' | 'floor' | 'stuff' | 'rails' | 'gate' | 'kiosk' | 'barrier' | 'cone' | 'mast' | 'jib', BufferGeometry> & Record<string, BufferGeometry>;
  people: Person[];
  floorLight: Texture;
  panel: { colour: Texture; normal: Texture }[];
}

/** An inlined file is decoded here, so a page that forbids fetching data: still works. */
async function bytes(url: string): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) {
    const s = atob(url.slice(url.indexOf(',') + 1));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
    return out.buffer;
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`The world's geometry did not load (${r.status})`);
  return r.arrayBuffer();
}

function geometry(b: ArrayBuffer, base: number, h: MeshHead): BufferGeometry {
  const g = new BufferGeometry();
  const at = (s: Span) => base + s[0];
  /* Positions are unpacked to floats: the shaders then need no per-mesh scale. */
  const q = new Int16Array(b, at(h.p), h.p[1]);
  const p = new Float32Array(h.n * 3);
  for (let i = 0; i < h.n; i += 1) for (let k = 0; k < 3; k += 1) p[i * 3 + k] = (q[i * 4 + k] / 32767) * h.h[k] + h.c[k];
  g.setAttribute('position', new BufferAttribute(p, 3));
  g.setAttribute('normal', new BufferAttribute(new Int8Array(b, at(h.nr), h.nr[1]), 4, true));
  g.setAttribute('uv', new BufferAttribute(new Uint16Array(b, at(h.uv), h.uv[1]), 2, true));
  if (h.col) g.setAttribute('aCol', new BufferAttribute(new Uint8Array(b, at(h.col), h.col[1]), 4, true));
  if (h.si && h.sw) {
    g.setAttribute('aBone', new BufferAttribute(new Uint8Array(b, at(h.si), h.si[1]), 4));
    g.setAttribute('aWeight', new BufferAttribute(new Uint8Array(b, at(h.sw), h.sw[1]), 4, true));
  }
  g.setIndex(new BufferAttribute(h.w32 ? new Uint32Array(b, at(h.i), h.i[1]) : new Uint16Array(b, at(h.i), h.i[1]), 1));
  return g;
}

export async function loadKit(onStep: (p: number) => void): Promise<Kit> {
  const loader = new TextureLoader();
  const urls = [floorL, panelAc, panelAn, panelBc, panelBn, m1c, m1m, m1n, m2c, m2m, m2n, f1c, f1m, f1n];
  const colour = new Set([floorL, panelAc, panelBc, m1c, m2c, f1c]);
  let done = 0;
  const tick = () => { done += 1; onStep(done / (urls.length + 1)); };
  const tex = (u: string) => loader.loadAsync(u).then((t) => {
    t.colorSpace = colour.has(u) ? SRGBColorSpace : NoColorSpace;
    t.flipY = false;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
    t.anisotropy = 8;
    tick();
    return t;
  });
  const [bin, ...t] = await Promise.all([bytes(kitUrl).then((b) => { tick(); return b; }), ...urls.map(tex)] as const) as [ArrayBuffer, ...Texture[]];
  const n = new Uint32Array(bin, 4, 1)[0];
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 8, n))) as { mesh: Record<string, MeshHead>; people: Record<string, PersonHead> };
  const base = 8 + n;
  const mesh = Object.fromEntries(Object.entries(head.mesh).map(([k, h]) => [k, geometry(bin, base, h)])) as Kit['mesh'];
  const people = ['m1', 'm2', 'f1'].map((k, i) => {
    const h = head.people[k];
    /* one row per frame, three texels per bone */
    const src = new Uint16Array(bin, base + h.anim[0], h.anim[1]);
    const rows = src.length / (h.bones * 12);
    const poses = new DataTexture(src, h.bones * 3, rows, RGBAFormat, HalfFloatType);
    poses.minFilter = NearestFilter; poses.magFilter = NearestFilter; poses.needsUpdate = true;
    return {
      lod: h.lod.map((l) => geometry(bin, base, l)), poses, bones: h.bones, frames: h.frames, cycle: h.cycle,
      colour: t[5 + i * 3], mask: t[6 + i * 3], normal: t[7 + i * 3],
    };
  });
  return { mesh, people, floorLight: t[0], panel: [{ colour: t[1], normal: t[2] }, { colour: t[3], normal: t[4] }] };
}
