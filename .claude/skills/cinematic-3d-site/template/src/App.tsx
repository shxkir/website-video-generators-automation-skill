import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Masthead } from './components/Masthead';
import { Seo } from './components/Seo';
import { PAGES } from './content';
import { useReveal } from './lib/useReveal';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { InfoPage } from './pages/InfoPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { World } from './world/World';

/** A new page starts at its top, and so does the keyboard. */
function RouteChange() {
  const { pathname, hash, key } = useLocation();
  useReveal([pathname]);
  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : document.getElementById('main');
    if (hash && target) target.scrollIntoView({ block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
    if (!target) return;
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.removeAttribute('tabindex');
  }, [pathname, hash, key]);
  return <Seo path={pathname} />;
}

export function App() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <RouteChange />
      <World />
      <Masthead />
      <main id="main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          {PAGES.map((p) => <Route key={p.path} path={p.path} element={<InfoPage key={p.path} page={p} />} />)}
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
