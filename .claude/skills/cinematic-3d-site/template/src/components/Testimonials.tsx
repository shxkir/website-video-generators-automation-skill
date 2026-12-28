import { useEffect, useRef, type CSSProperties } from 'react';
import { VOICES } from '../content';
import { headline } from './headline';
import { clamp, glide, PINNED } from '../world/scroll';

const TESTIMONIALS = VOICES.people;
/** Room for one quote beside the list of who said what. */
const STAGE = `${PINNED} and (min-width: 1080px) and (orientation: landscape)`;

/**
 * Real, named people from content.ts. Renders nothing when the list is empty.
 *
 * The panel holds still and the reader's scroll reads each quote out: its words
 * light up in turn, then the next person has the floor. The names down the left
 * say who is speaking, and jump to them. Where there is no room or no motion
 * for that, the quotes are simply set one after another.
 */
export function Testimonials() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const quotes = Array.from(el.querySelectorAll<HTMLElement>('figure'));
    const names = Array.from(el.querySelectorAll<HTMLElement>('.said__who li'));
    const stage = window.matchMedia(STAGE);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const at = (n: number, i: number, q: number) => {
      for (const e of [quotes[n], names[n]]) {
        e.style.setProperty('--q', (n < i ? 1 : n > i ? 0 : q).toFixed(3));
        e.toggleAttribute('data-on', n === i);
      }
    };
    const scroll = glide((y) => {
      const H = window.innerHeight;
      const off = window.scrollY - y;
      if (stage.matches) {
        const lead = H * 0.3;
        const p = clamp((lead - el.getBoundingClientRect().top - off) / (el.offsetHeight - H + lead)) * quotes.length;
        const i = Math.min(quotes.length - 1, Math.floor(p));
        quotes.forEach((_, n) => at(n, i, p - i));
      } else {
        quotes.forEach((f, n) => at(n, n, calm.matches ? 1 : clamp((H * 0.86 - f.getBoundingClientRect().top - off) / (H * 0.5))));
      }
    });
    scroll.snap();
    stage.addEventListener('change', scroll.snap);
    return () => { scroll.stop(); stage.removeEventListener('change', scroll.snap); };
  }, []);

  const show = (n: number) => {
    const el = root.current;
    if (!el || !window.matchMedia(STAGE).matches) return;
    const H = window.innerHeight;
    const lead = H * 0.3;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top - lead + ((n + 0.72) / TESTIMONIALS.length) * (el.offsetHeight - H + lead), behavior: 'smooth' });
  };

  if (TESTIMONIALS.length === 0) return null;
  return (
    <div className="said" ref={root} style={{ '--count': TESTIMONIALS.length } as CSSProperties}>
      <div className="said__pin">
        <div className="said__head">
          <header>
            <p className="label">{VOICES.label}</p>
            <h2>{headline(VOICES.title)}</h2>
            <p>{VOICES.body}</p>
          </header>
          <ol className="said__who">
            {TESTIMONIALS.map((t, n) => (
              <li key={t.name}><button type="button" onClick={() => show(n)}><i aria-hidden /><strong>{t.name}</strong><span>{t.role}</span></button></li>
            ))}
          </ol>
        </div>
        <div className="said__stage">
          {TESTIMONIALS.map((t) => {
            const words = t.quote.split(' ');
            return (
              <figure key={t.name} style={{ '--n': words.length } as CSSProperties}>
                <span className="said__mark" aria-hidden><i /><i /></span>
                <blockquote>
                  <p>{words.map((w, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{w}{i < words.length - 1 ? ' ' : ''}</span>)}</p>
                </blockquote>
                <figcaption>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </div>
  );
}
