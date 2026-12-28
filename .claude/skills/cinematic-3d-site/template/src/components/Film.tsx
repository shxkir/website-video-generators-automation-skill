import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { FILM } from '../content';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * The film, as wide as the page's own columns and never taller than the
 * window. Until it plays, the frame shows one chapter after another; the row
 * underneath says which, and pressing a chapter starts the film there.
 */
export function Film({ film }: { film: NonNullable<typeof FILM> }) {
  const CHAPTERS = film.chapters;
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [at, setAt] = useState(0);
  const play = (from?: number) => {
    const v = video.current;
    if (!v) return;
    setStarted(true);
    const seek = () => { if (from !== undefined) v.currentTime = from; };
    if (v.readyState > 0) seek(); else v.addEventListener('loadedmetadata', seek, { once: true });
    void v.play().then(() => v.focus()).catch(() => setStarted(false));
  };
  const follow = () => {
    const t = video.current?.currentTime ?? 0;
    setAt(Math.max(0, CHAPTERS.filter((c) => t >= c.at - 0.2).length - 1));
  };
  return (
    <figure className="product-film" aria-label={film.label}>
      <div className={`product-film__stage${started ? ' is-playing' : ''}`}>
        <video ref={video} tabIndex={started ? 0 : -1} controls={started} controlsList="nodownload" onContextMenu={(event) => event.preventDefault()} onTimeUpdate={follow} playsInline preload="none" poster={film.poster} aria-label={film.label}>
          <source src={film.src} type="video/mp4" />
          Your browser does not support this video. Please try a current browser.
        </video>
        {!started && (
          <>
            <div className="product-film__stills" aria-hidden>
              {CHAPTERS.length === 0 && <img src={film.poster} alt="" loading="lazy" width={1600} height={900} data-on />}
              {CHAPTERS.map((c, i) => <img key={c.name} src={c.still} alt="" loading="lazy" width={1600} height={900} data-on={i === at || undefined} />)}
            </div>
            <button className="product-film__play" onClick={() => play()} aria-label={`Play the film, ${film.length}`}>
              <span><Play size={26} fill="currentColor" aria-hidden /></span>
              <strong>Watch the film<small>{film.length}</small></strong>
            </button>
          </>
        )}
      </div>
      <ol className="product-film__chapters">
        {CHAPTERS.map((c, i) => (
          <li key={c.name}>
            <button type="button" data-on={i === at || undefined} aria-label={`Play from ${c.name}, ${clock(c.at)}`} onClick={() => play(c.at)} onPointerEnter={() => { if (!started) setAt(i); }}>
              <i aria-hidden onAnimationEnd={() => { if (!started) setAt((i + 1) % CHAPTERS.length); }} />
              <span>{c.name}</span><small>{clock(c.at)}</small>
            </button>
          </li>
        ))}
      </ol>
    </figure>
  );
}
