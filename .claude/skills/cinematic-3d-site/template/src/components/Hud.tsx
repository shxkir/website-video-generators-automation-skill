import { useEffect, useRef } from 'react';
import { SCENES } from '../world/journey-data';
import { goTo } from './useJourney';

const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const TIMES = SCENES.map((s) => mins(s.time));

/** The site clock: the hour the light in the world corresponds to. */
export const clockAt = (u: number) => {
  const i = Math.min(TIMES.length - 1, Math.floor(u));
  const next = TIMES[i + 1] ?? TIMES[i] + 14;
  const t = Math.round(TIMES[i] + (next - TIMES[i]) * (u - i));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

/** Where to land in each scene: once its content has settled. */
const REST = [0, 1.13, 2.3, 3.4, 4.35, 5.18, 6.0, 7.38];

export function Hud({ register }: { register: (f: (u: number) => void) => void }) {
  const clock = useRef<HTMLElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    let shown = -1;
    register((u) => {
      if (clock.current) clock.current.textContent = clockAt(u);
      const i = Math.min(SCENES.length - 1, Math.floor(u + 0.12));
      if (i !== shown) {
        shown = i;
        if (name.current) name.current.textContent = SCENES[i].label;
        nav.current?.querySelectorAll('button').forEach((b, k) => {
          if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        });
      }
      nav.current?.style.setProperty('--day', (u / 8).toFixed(4));
    });
  }, [register]);

  return (
    <div className="hud">
      <div className="hud__clock" aria-hidden>
        <b ref={clock}>{SCENES[0].time}</b>
        <span ref={name}>{SCENES[0].label}</span>
      </div>
      <nav ref={nav} className="hud__day" aria-label="Scenes">
        {SCENES.map((s, i) => (
          <button key={s.id} type="button" onClick={() => goTo(REST[i])} aria-current={i === 0 ? 'step' : undefined}>
            <span>{s.label}<small>{s.time}</small></span>
          </button>
        ))}
      </nav>
    </div>
  );
}
