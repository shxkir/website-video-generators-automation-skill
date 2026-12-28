import { Link } from 'react-router-dom';
import { NAV, SITE } from '../content';
import { Logo } from './Logo';

/** As tall as the window and the same ground as everything else: it comes up
 *  out of the dark the closing scene goes down into. */
export function Footer() {
  return (
    <footer className="foot on-world">
      <div className="grid">
        <div className="col foot__brand">
          <Link to="/" aria-label={`${SITE.name} home`}><Logo height={36} /></Link>
          <div className="foot__app"><p>{SITE.strapline.map((l, i) => <span key={l}>{i > 0 && <br />}{l}</span>)}</p></div>
        </div>
        <div className="col-4 foot__col">
          <h2 className="foot__col-head">Contact</h2>
          <ul>
            <li><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
          </ul>
        </div>
        {NAV.map((group) => (
          <nav key={group.label} className="col-4 foot__col" aria-label={group.label}>
            <h2 className="foot__col-head">{group.label}</h2>
            <ul>{group.items.map((l) => <li key={l.path}><Link to={l.path}>{l.label}</Link></li>)}</ul>
          </nav>
        ))}
        <div className="col foot__base">
          <p>© {new Date().getFullYear()} {SITE.legal}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
