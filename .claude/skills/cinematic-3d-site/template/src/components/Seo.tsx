import { useEffect } from 'react';
import { ROUTES, SITE } from '../content';
import { THEME } from '../theme';

const metaFor = (path: string) => ROUTES.find((r) => r.path === path) ?? { path, title: `Page not found | ${SITE.name}`, description: '' };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The <head> of a prerendered route. */
export function headFor(path: string) {
  const m = metaFor(path);
  const known = ROUTES.some((r) => r.path === path);
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="theme-color" content="${THEME.ground}" />`,
    ...(known ? [
      `<meta name="description" content="${esc(m.description)}" />`,
      `<link rel="canonical" href="${SITE.url}${path}" />`,
      `<meta property="og:title" content="${esc(m.title)}" />`,
      `<meta property="og:description" content="${esc(m.description)}" />`,
      '<meta property="og:type" content="website" />',
    ] : ['<meta name="robots" content="noindex" />']),
  ].join('\n    ');
}

/** The same title, kept in step while the reader moves between pages. */
export function Seo({ path }: { path: string }) {
  useEffect(() => { document.title = metaFor(path).title; }, [path]);
  return null;
}
