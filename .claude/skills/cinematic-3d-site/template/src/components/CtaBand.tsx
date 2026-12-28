import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/**
 * How every page but the home page ends. The panel holds still while the crowd
 * walks into the mark behind it, then the words arrive underneath, then the
 * lights go down and the footer comes up (see World.tsx).
 */
export function CtaBand({ title, body, primary, secondary }: {
  title: ReactNode; body: string;
  /** `to` may be an anchor on the same page. */
  primary: { to: string; label: string };
  secondary?: { to: string; label: string };
}) {
  const go = <>{primary.label}<ArrowRight size={17} strokeWidth={2.2} aria-hidden /></>;
  return (
    <section className="cta on-world">
      <div className="cta__pin">
        <div className="cta__inner">
          <h2>{title}</h2>
          <div className="cta__side">
            <p>{body}</p>
            <div className="btn-row">
              {primary.to.startsWith('#')
                ? <a className="btn btn--primary" href={primary.to}>{go}</a>
                : <Link className="btn btn--primary" to={primary.to}>{go}</Link>}
              {secondary && <Link className="btn btn--ghost" to={secondary.to}>{secondary.label}</Link>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
