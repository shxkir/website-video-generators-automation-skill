/**
 * Render every route to a real HTML file, after `vite build`. Each page is then
 * complete before any script runs: for search engines, for link previews, and
 * for the first paint. Also writes 404.html, sitemap.xml and robots.txt.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist'), ssr = join(root, '.ssr');
await build({ root, logLevel: 'warn', build: { ssr: 'src/entry-server.tsx', outDir: '.ssr', emptyOutDir: true, ssrEmitAssets: false, copyPublicDir: false } });
const { render, ROUTES, headFor } = await import(pathToFileURL(join(ssr, 'entry-server.js')).href);

const template = readFileSync(join(dist, 'index.html'), 'utf8');
/* Replacer functions, so a "$" in the copy is never read as a pattern. */
const page = (path) => template.replace('<!--app-head-->', () => headFor(path)).replace('<!--app-html-->', () => render(path));
for (const { path } of ROUTES) {
  const out = join(dist, path, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, page(path));
}
writeFileSync(join(dist, '404.html'), page('/__not-found__'));

const { SITE } = await import(pathToFileURL(join(ssr, 'entry-server.js')).href);
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ROUTES.map((r) => `  <url><loc>${SITE.url}${r.path}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
rmSync(ssr, { recursive: true });
console.log(`prerendered ${ROUTES.length} routes, 404.html, sitemap.xml and robots.txt`);
