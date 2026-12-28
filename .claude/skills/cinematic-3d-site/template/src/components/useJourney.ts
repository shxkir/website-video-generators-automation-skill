import { useEffect, type RefObject } from 'react';
import { beforeFooter, clamp, glide, PINNED, setLights } from '../world/scroll';
import { world } from '../world/store';

/**
 * Turns the page's scroll position into a place in the world.
 *
 * Each scene is a tall section with a pinned panel, and `u` is read from where those sections
 * really are, so copy that wraps differently on a phone cannot drift out of
 * step with the camera. The camera's smoothing happens in the engine.
 */
export function useJourney(root: RefObject<HTMLElement | null>, onFrame?: (u: number) => void) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const scenes = Array.from(el.querySelectorAll<HTMLElement>('[data-scene]'));
    const turns = scenes.map((s) => (s.dataset.turns ?? '').split(' ').filter(Boolean).map(Number));
    const foot = document.querySelector<HTMLElement>('.foot');
    let tops: number[] = [];
    let heights: number[] = [];
    let vh = window.innerHeight;
    let footTop = Infinity;
    const flow = scenes.findIndex((s) => s.dataset.flow !== undefined);

    const pinned = window.matchMedia(PINNED);
    const measure = () => {
      vh = window.innerHeight;
      const y = window.scrollY;
      tops = scenes.map((s) => s.getBoundingClientRect().top + y);
      heights = scenes.map((s) => s.offsetHeight);
      /* The last scene holds still while the footer closes over it. */
      const z = scenes.length - 1;
      if (foot) { footTop = foot.getBoundingClientRect().top + y; heights[z] = Math.min(heights[z], footTop - tops[z]); }
    };
    const update = (y: number) => {
      let i = 0;
      while (i < scenes.length - 1 && y >= tops[i + 1]) i += 1;
      const u = i + clamp((y - tops[i]) / heights[i]);
      world.u = u;
      scenes.forEach((s, n) => {
        if (n < i - 1 || n > i + 1) {
          const side = n < i ? 'past' : 'ahead';
          if (s.dataset.near !== side) {
            s.dataset.near = side; delete s.dataset.live;
            s.style.setProperty('--in', n < i ? '1' : '0'); s.style.setProperty('--out', n < i ? '1' : '0'); s.style.setProperty('--p', n < i ? '1' : '0');
          }
          return;
        }
        s.dataset.near = '';
        const enter = n === 0 ? 1 : clamp((y - tops[n] + vh * 0.42) / (vh * 0.40));
        const end = tops[n] + heights[n];
        const leave = n === scenes.length - 1 ? 0 : clamp((y - (end - vh * 1.28)) / (vh * 0.36));
        s.style.setProperty('--in', enter.toFixed(3));
        s.style.setProperty('--out', leave.toFixed(3));
        const p = clamp((y - tops[n]) / heights[n]);
        s.style.setProperty('--p', p.toFixed(4));
        if (turns[n].length) {
          const beat = String(turns[n].filter((t) => p >= t).length);
          if (s.dataset.beat !== beat) s.dataset.beat = beat;
        }
        if (n === scenes.length - 1) {
          const gone = clamp((y + vh - footTop) / (vh * 0.16));
          s.style.setProperty('--gone', gone.toFixed(3));
          s.toggleAttribute('data-said', (y - tops[n]) / heights[n] > 0.66 && gone < 1);
        }
        const live = enter > 0.35 && leave < 0.6;
        if (live !== (s.dataset.live !== undefined)) { if (live) s.dataset.live = ''; else delete s.dataset.live; }
      });
      /* The opening is the headline and nothing else. */
      document.documentElement.toggleAttribute('data-opening', u < 0.16);
      /* The lights go down for the part that reads like a page, come up for
         the finale, and go down again as the footer arrives. */
      const before = clamp(((tops[flow] - y) / vh - 0.3) / 0.6);
      const next = tops[flow + 1] - y;
      const after = clamp((0.44 - next / vh) / 0.5);
      setLights(Math.max(before, after * beforeFooter(footTop - y, vh)), (!pinned.matches && y > 24) || (tops[flow] - y < vh * 0.4 && next > 0) || footTop - y < vh * 0.7);
      onFrame?.(u);
    };
    /* Tabbing into a scene that has not faded in yet brings it into view. */
    const onFocus = (e: FocusEvent) => {
      const s = (e.target as HTMLElement).closest<HTMLElement>('[data-scene]');
      if (!s || s.dataset.flow !== undefined || !(e.target as HTMLElement).matches(':focus-visible')) return;
      const n = scenes.indexOf(s);
      const block = (e.target as HTMLElement).closest('.beat');
      const beat = block?.parentElement ? Array.from(block.parentElement.children).indexOf(block) : -1;
      if (beat >= 0 && turns[n].length && s.dataset.beat !== String(beat)) {
        window.scrollTo({ top: tops[n] + heights[n] * (beat === 0 ? Math.min(0.1, turns[n][0] / 2) : turns[n][beat - 1] + 0.04), behavior: 'instant' });
      } else if (s.dataset.live === undefined) window.scrollTo({ top: tops[n] + vh * 0.12, behavior: 'instant' });
    };

    measure();
    window.addEventListener('resize', measure);
    const scroll = glide(update);
    scroll.snap();
    const ro = new ResizeObserver(() => { measure(); scroll.snap(); });
    ro.observe(el);
    el.addEventListener('focusin', onFocus);
    return () => {
      ro.disconnect();
      scroll.stop();
      window.removeEventListener('resize', measure);
      el.removeEventListener('focusin', onFocus);
      document.documentElement.removeAttribute('data-reading');
      document.documentElement.removeAttribute('data-opening');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Scroll so that the journey sits at `u`. */
export function goTo(u: number) {
  const scenes = document.querySelectorAll<HTMLElement>('.j [data-scene]');
  const i = Math.min(scenes.length - 1, Math.floor(u));
  const s = scenes[i];
  if (!s) return;
  const from = s.getBoundingClientRect().top + window.scrollY;
  const foot = i === scenes.length - 1 ? document.querySelector('.foot') : null;
  const tall = foot ? Math.min(s.offsetHeight, foot.getBoundingClientRect().top + window.scrollY - from) : s.offsetHeight;
  const top = from + tall * (u - i);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: Math.ceil(top), behavior: calm || Math.abs(world.u - u) > 1.2 ? 'instant' : 'smooth' });
}
