import type { ReactNode } from 'react';

/** The opening block on every page but the home page, set over its own view of
 *  the world. */
export function PageHero({ kicker, title, tail, lede, actions }: {
  kicker?: string; title: string; tail?: string; lede: string; actions?: ReactNode;
}) {
  return (
    <section className="hero on-world">
      <div className="grid hero__inner">
        <div className="col-center-12 hero__copy">
          <h1>
            {kicker && <span className="hero__kicker">{kicker}</span>}
            {title}{tail && <><br /><span className="hl-2">{tail}</span></>}
          </h1>
          <p className="hero__lead">{lede}</p>
          {actions && <div className="btn-row hero__actions">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

/** A section: the heading holds still on column one, the detail runs past it
 *  from column seven. */
export function Band({ id, eyebrow, title, lede, children }: {
  id?: string; eyebrow: string; title: string; lede?: string; children: ReactNode;
}) {
  return (
    <section id={id} className="band">
      <div className="grid">
        <div className="col-9 head reveal">
          <span className="label">{eyebrow}</span>
          <h2>{title}</h2>
          {lede && <p className="lead">{lede}</p>}
        </div>
        <div className="col band__body">{children}</div>
      </div>
    </section>
  );
}

export function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 12.5 10 17.5 19 6.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
