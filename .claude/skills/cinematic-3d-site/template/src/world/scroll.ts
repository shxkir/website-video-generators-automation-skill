import { world } from './store';

/**
 * The page's scroll position, damped.
 *
 * Scrolling is the browser's own; nothing here intercepts it. `frame` is
 * handed a copy that follows it, so a notched mouse wheel glides as a trackpad
 * does. A jump (a link, the End key) is taken at once.
 */
export function glide(frame: (y: number) => void) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0;
  let last = 0;
  let eased = window.scrollY;
  const tick = (now: number) => {
    raf = 0;
    const want = window.scrollY;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const gap = want - eased;
    if (calm.matches || Math.abs(gap) < 0.4 || Math.abs(gap) > window.innerHeight * 2.5) eased = want;
    else { eased += gap * (1 - Math.exp(-dt * 9)); raf = requestAnimationFrame(tick); }
    frame(eased);
  };
  const ask = () => { if (!raf) { last = performance.now() - 16; raf = requestAnimationFrame(tick); } };
  const snap = () => { eased = window.scrollY; frame(eased); };
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', snap);
  return {
    snap,
    stop() {
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', snap);
      if (raf) cancelAnimationFrame(raf);
    },
  };
}

export const clamp = (x: number) => Math.min(1, Math.max(0, x));

/**
 * The house lights. The site has one ground colour, and the world is faded up
 * out of it and back down into it; nothing is ever wiped across it. So there
 * is no edge between the world and the page to be caught halfway. At zero
 * nothing is drawn at all. `reading` says that copy is passing under the bar.
 */
export function setLights(v: number, reading: boolean) {
  const dark = v < 0.004;
  world.covered = dark;
  const el = document.querySelector<HTMLElement>('.world');
  if (el) { el.style.opacity = v.toFixed(3); el.style.visibility = dark ? 'hidden' : ''; }
  document.documentElement.toggleAttribute('data-reading', reading);
}
/** How much light is left once the footer has started to come up. */
export const beforeFooter = (footTop: number, H: number) => clamp((footTop / H - 0.6) / 0.38);

/** Pinned scenes need height and motion; without either they are plain sections. */
export const PINNED = '(min-height: 541px) and (prefers-reduced-motion: no-preference)';
