import { useEffect } from 'react';

/**
 * The page's whole animation controller: one observer, one rAF loop, no
 * per-element listeners and no library.
 *
 * It does three things as an element arrives:
 *
 *  1. marks it revealed, so the CSS entrance runs;
 *  2. gives it a `--i` — its position among its revealing siblings — so a row
 *     of tiles staggers without every call site hand-numbering them;
 *  3. runs the count-up on any `[data-countup]` inside it.
 *
 * Every element is unobserved the moment it fires. An observer left watching a
 * long page after its animations have run does layout work forever.
 *
 * REDUCED MOTION AND NO-JS ARE THE SAME PATH: everything is marked revealed
 * immediately and nothing animates. The `.js` class is what arms the CSS, so a
 * browser that never runs this file shows the prerendered page in full rather
 * than a screen of invisible divs.
 */

const COUNT_MS = 1100;

/** Ease-out cubic. Fast first, so the number is legible almost at once and
 *  only the last few tens settle — a linear count reads as a loading bar. */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function countUp(el: HTMLElement, reduced: boolean) {
  const target = Number(el.dataset.countup);
  if (!Number.isFinite(target)) return;
  if (reduced) { el.textContent = String(target); return; }

  const started = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - started) / COUNT_MS);
    el.textContent = String(Math.round(easeOut(t) * target));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const all = () => document.querySelectorAll<HTMLElement>('.reveal, .section-head, [data-countup]');

    document.documentElement.classList.add('js');

    if (reduced || typeof IntersectionObserver === 'undefined') {
      all().forEach((el) => {
        el.classList.add('is-revealed');
        if (el.dataset.countup) countUp(el, true);
      });
      return;
    }

    /* `--i` is the element's index among the revealing children of its own
       parent — not a global counter. A global one would delay the eleventh
       tile on the page by a second and a half regardless of which section it
       is in. */
    const groups = new WeakMap<Element, number>();
    const indexOf = (el: HTMLElement) => {
      const parent = el.parentElement;
      if (!parent) return 0;
      const n = groups.get(parent) ?? 0;
      groups.set(parent, n + 1);
      return Math.min(n, 6); // cap the stagger; row seven should not wait
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          if (el.classList.contains('reveal')) el.style.setProperty('--i', String(indexOf(el)));
          el.classList.add('is-revealed');
          if (el.dataset.countup) countUp(el, false);
          io.unobserve(el);
        }
      },
      // Fire a little before the element lands, so the motion finishes as it
      // arrives rather than starting once the reader is already reading it.
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 },
    );

    const targets = all();
    targets.forEach((el) => io.observe(el));

    /* Anything already on screen at mount should not wait for a scroll that
       may never come on a tall viewport. */
    requestAnimationFrame(() => {
      targets.forEach((el) => {
        if (el.classList.contains('is-revealed')) return;
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
          if (el.classList.contains('reveal')) el.style.setProperty('--i', String(indexOf(el)));
          el.classList.add('is-revealed');
          if (el.dataset.countup) countUp(el, false);
          io.unobserve(el);
        }
      });
    });

    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
