import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { App } from './App';

/** Rendered by scripts/prerender.mjs, once per route, at build time. */
export const render = (path: string) =>
  renderToString(<StrictMode><StaticRouter location={path}><App /></StaticRouter></StrictMode>);

export { headFor } from './components/Seo';
export { ROUTES, SITE } from './content';
