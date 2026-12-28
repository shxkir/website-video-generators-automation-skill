import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { NAV, SITE } from '../content';
import { Logo } from './Logo';

/**
 * The masthead: the mark, the menus and one action.
 *
 * The phone menu is a sibling of the header, not a child: a filtered or
 * transformed ancestor becomes the containing block for a `position: fixed`
 * descendant, which would collapse the panel to the header's height.
 */
export function Masthead() {
  const { pathname } = useLocation();
  /* A page listed under two menus belongs to the first. */
  const current = NAV.find((group) => group.items.some((item) => item.path === pathname))?.label;
  const navRef = useRef<HTMLElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  /* Both menus close on navigation, derived from the route rather than reset
     in an effect, so a browser back taken with a menu open closes it too. */
  const [menu, setMenu] = useState<{ at: string; group: string | null; mobile: boolean }>({
    at: pathname, group: null, mobile: false,
  });
  const here = menu.at === pathname;
  const open = here ? menu.group : null;
  const mobileOpen = here ? menu.mobile : false;

  const setOpen = (group: string | null) => setMenu({ at: pathname, group, mobile: false });
  const closeGroup = useCallback(() => setMenu((m) => ({ ...m, group: null })), []);
  const closeMobile = () => setMenu({ at: pathname, group: null, mobile: false });
  const toggleMobile = () => setMenu({ at: pathname, group: null, mobile: !mobileOpen });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) closeGroup();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const trigger = navRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]');
      closeGroup();
      trigger?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, closeGroup]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = mobileRef.current;
    dialog?.querySelector<HTMLButtonElement>('button')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenu(current => ({ ...current, mobile: false }));
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const nodes = Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]'));
      const first = nodes[0];
      const last = nodes.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const trigger = burgerRef.current;
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="mast on-world-bar">
        <div className="grid mast__inner">
          <Link to="/" className="mast__brand" aria-label={`${SITE.name} home`}><Logo height={30} /></Link>

          <nav className="mast__nav" ref={navRef} aria-label="Main">
            {NAV.map((group) => (
              <div key={group.label} className="mast__group">
                <button
                  type="button"
                  className="mast__trigger"
                  data-active={group.label === current || undefined}
                  aria-expanded={open === group.label}
                  onClick={() => setOpen(open === group.label ? null : group.label)}
                >
                  {group.label}
                  <ChevronDown size={14} strokeWidth={2} aria-hidden />
                </button>
                {open === group.label && (
                  <div className="mast__menu">
                    {group.items.map((item) => (
                      <Link key={item.label} to={item.path} className="mast__menu-item" aria-current={item.path === pathname ? 'page' : undefined} onClick={() => setOpen(null)}>
                        <span className="mast__menu-text"><span className="mast__menu-label">{item.label}</span><span className="mast__menu-blurb">{item.blurb}</span></span>
                        <ArrowUpRight size={16} aria-hidden />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="mast__actions">
            <Link className="mast__cta" to={SITE.action.to}>{SITE.action.label}</Link>
            <button
              type="button"
              className="mast__burger"
              ref={burgerRef}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              onClick={toggleMobile}
            >
              <Menu size={19} strokeWidth={2} aria-hidden />
              <span className="sr-only">Open menu</span>
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="mobnav" id="mobile-nav" ref={mobileRef} role="dialog" aria-modal="true" aria-label="Site navigation">
          <div className="mobnav__bar">
            <Logo height={30} />
            <button type="button" className="mobnav__close" onClick={closeMobile}>
              <X size={19} strokeWidth={2} aria-hidden />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          <div className="mobnav__scroll">
            {NAV.map((group) => (
              <section key={group.label} className="mobnav__group">
                <h2 className="mobnav__heading">{group.label}</h2>
                {group.items.map((item) => (
                  <Link key={item.label} to={item.path} className="mobnav__item" aria-current={item.path === pathname ? 'page' : undefined} onClick={closeMobile}>
                    <span className="mobnav__label">{item.label}</span>
                    <span className="mobnav__blurb">{item.blurb}</span>
                  </Link>
                ))}
              </section>
            ))}
            <div className="mobnav__foot">
              <Link className="btn btn--primary" to={SITE.action.to} onClick={closeMobile}>{SITE.action.label}</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
