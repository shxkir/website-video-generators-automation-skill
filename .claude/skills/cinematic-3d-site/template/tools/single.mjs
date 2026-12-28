/**
 * The whole site in one HTML file, for showing somebody before there is a host.
 *
 *   node tools/single.mjs preview.html [--no-film]
 *
 * Scripts, styles, models, pictures and fonts are all inside it. It opens from
 * a disk, an attachment or a sandboxed preview, and the menus work, because
 * the router keeps its place in memory. It is a preview, not a deployment: it
 * has no prerendered HTML and one large download.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { build } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [file = 'preview.html', ...flags] = process.argv.slice(2);
const entry = `import { createElement as h } from 'react'; import { createRoot } from 'react-dom/client'; import { MemoryRouter } from 'react-router-dom';
import { App } from '/src/App.tsx'; import '/src/styles/index.css';
createRoot(document.getElementById('root')).render(h(MemoryRouter, null, h(App)));`;
const id = `${root}/src/__single.js`;
const built = await build({
  root, configFile: false, logLevel: 'error', publicDir: false,
  plugins: [react(), { name: 'single', resolveId: (i) => (i.endsWith('single-entry') ? id : null), load: (i) => (i === id ? entry : null) }],
  build: {
    write: false, target: 'es2022', cssCodeSplit: false, assetsInlineLimit: 1e9, modulePreload: false,
    rollupOptions: { input: 'single-entry', external: [/^\/(brand|media|fonts)\//], output: { format: 'iife', inlineDynamicImports: true } },
  },
});
const { output } = Array.isArray(built) ? built[0] : built;
const mime = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', mp4: 'video/mp4' };
const data = (path) => {
  const f = `${root}/public${path}`, ext = path.split('.').pop();
  if (!existsSync(f) || !mime[ext] || (ext === 'mp4' && flags.includes('--no-film'))) return path;
  return `data:${mime[ext]};base64,${readFileSync(f).toString('base64')}`;
};
const inline = (text) => text.replace(/\/(?:brand|media|fonts)\/[\w./-]+\.(?:svg|png|jpg|webp|woff2|mp4)/g, data);
const js = inline(output.find((o) => o.type === 'chunk').code).replace(/<\/script/gi, '<\\/script');
const css = inline(output.filter((o) => o.fileName.endsWith('.css')).map((o) => o.source).join('\n'));

/* The stills' paths are put together as the page runs, so they are swapped
   when they are used; and a sandbox may refuse to fetch a data: address, so
   those are read here instead. */
const stills = Object.fromEntries(readdirSync(`${root}/public/media/world`).map((f) => [`/media/world/${f}`, data(`/media/world/${f}`)]));
const shim = `(()=>{const get=window.fetch;window.fetch=(u,o)=>{if(typeof u==='string'&&u.startsWith('data:')){const b=atob(u.slice(u.indexOf(',')+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return Promise.resolve(new Response(a))}return get.call(window,u,o)};
const S=${JSON.stringify(stills)},set=Element.prototype.setAttribute;Element.prototype.setAttribute=function(k,v){return set.call(this,k,S[v]||v)}})();`;
const title = /title: '([^']+)'/.exec(readFileSync(`${root}/src/content.ts`, 'utf8'))?.[1] ?? 'Preview';
writeFileSync(file, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${css}</style></head><body><div id="root"></div><script>${shim}${js}</script></body></html>`);
console.log(`${file}, ${((js.length + css.length) / 1e6).toFixed(1)} MB`);
