import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import type { Engine } from './engine';
import { SCENES, vantageFor } from './journey-data';
import { beforeFooter, clamp, glide, PINNED, setLights } from './scroll';
import { getUi, setUi, subscribeUi, world } from './store';

const SERVER = { ready: false, progress: 0, quality: null } as const;
/** The stretch of the journey the closing band of an inner page plays. */
const GATHER = [7.3, 7.9] as const;
export const useWorldUi = () => useSyncExternalStore(subscribeUi, getUi, () => SERVER);

/**
 * The canvas behind every page. One renderer for the life of the visit: the
 * home page scrolls the camera through the world, and every other page is a
 * place to stand in it, so following a link moves you rather than reloading.
 *
 * three.js and the engine are a separate chunk, asked for after first paint.
 * Machines without a usable GPU get photographs of the same scenes instead.
 */
export function World() {
  const { pathname } = useLocation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const posters = useRef<HTMLDivElement>(null);
  const ui = useWorldUi();
  const home = pathname === '/';

  useEffect(() => {
    let live = true;
    let idle = 0;
    const boot = async () => {
      const { Engine: E, pickQuality } = await import('./engine');
      if (!live || !canvas.current) return;
      const q = pickQuality();
      setUi({ quality: q });
      if (q === 'none' || q === 'still') { setUi({ ready: true, progress: 1 }); return; }
      try {
        const e = new E(canvas.current, q);
        engine.current = e;
        if (new URLSearchParams(location.search).has('still')) (window as unknown as { __world: Engine }).__world = e;
        await e.start();
      } catch (err) {
        console.warn('The 3D world could not start; showing stills instead.', err);
        engine.current?.dispose();
        engine.current = null;
        setUi({ quality: 'none', ready: true, progress: 1 });
      }
    };
    idle = window.setTimeout(() => { void boot().catch(() => setUi({ quality: 'none', ready: true, progress: 1 })); }, 30);
    return () => { live = false; clearTimeout(idle); engine.current?.dispose(); engine.current = null; };
  }, []);

  /* Inner pages: stand at a vantage while the opening is on screen, put the
     lights out for the content, and bring them up again on the close, where
     scrolling gathers the crowd into the mark, then the words arrive, then the
     footer. The change of place happens in the dark. (The home page's scroll
     is read by useJourney.) */
  useEffect(() => {
    world.mode = home ? 'journey' : 'vantage';
    if (home) return;
    const pinned = window.matchMedia(PINNED);
    const place = (y: number) => {
      const top = (sel: string) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect().top + window.scrollY - y : Infinity; };
      const H = window.innerHeight;
      const hero = document.querySelector<HTMLElement>('main .hero');
      const close = document.querySelector<HTMLElement>('main .cta');
      const heroEnd = hero ? top('main .hero') + hero.offsetHeight : H - y;
      const opening = clamp((heroEnd / H - 0.3) / 0.55);
      const start = top('main .cta');
      const foot = top('.foot');
      const travel = pinned.matches && close ? close.offsetHeight - 2 * H : 0;
      const p = travel > 0 ? clamp(-start / travel) : 1;
      const ending = close ? clamp((0.44 - start / H) / 0.5) * beforeFooter(foot, H) : 0;
      if (opening > 0) world.u = vantageFor(pathname);
      else world.u = GATHER[0] + (GATHER[1] - GATHER[0]) * (travel > 0 ? clamp((H * 0.6 - start) / (H * 0.6 + travel * 0.6)) : 1);
      if (close) {
        const gone = clamp((H - foot) / (H * 0.16));
        close.style.setProperty('--on', travel > 0 ? (clamp((p - 0.56) / 0.14) * (1 - gone)).toFixed(3) : '1');
        close.toggleAttribute('data-said', travel <= 0 || (p > 0.6 && gone < 1));
      }
      setLights(Math.max(opening * beforeFooter(foot, H), ending), y > 24 && !(pinned.matches && start <= 0 && foot > H * 0.7));
    };
    const scroll = glide(place);
    scroll.snap();
    engine.current?.cut();
    const ro = new ResizeObserver(scroll.snap);
    ro.observe(document.body);
    return () => { ro.disconnect(); scroll.stop(); };
  }, [home, pathname]);

  /* The stills follow the reader too. */
  useEffect(() => {
    if (ui.quality !== 'none') return;
    let raf = 0;
    let shown = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const i = Math.min(SCENES.length - 1, Math.max(0, Math.floor(world.u + 0.3)));
      if (i === shown) return;
      shown = i;
      posters.current?.querySelectorAll<HTMLElement>('[data-scene]').forEach((p, n) => {
        if (n === i) { p.dataset.on = ''; const img = p.dataset.src; if (img) { p.style.backgroundImage = `url(${img})`; } } else delete p.dataset.on;
      });
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [ui.quality]);

  return (
    <div className="world" aria-hidden data-ready={ui.ready || undefined} data-quality={ui.quality ?? undefined} data-home={home || undefined}>
      {ui.quality === 'none' ? (
        <div ref={posters} className="world__stills">
          {SCENES.map((s) => <i key={s.id} data-scene={s.id} data-src={`/media/world/${s.id}.webp`} />)}
        </div>
      ) : <canvas ref={canvas} className="world__canvas" />}
    </div>
  );
}
