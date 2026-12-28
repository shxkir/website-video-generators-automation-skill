import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * `vite preview` answers every path with the home page's markup, which React
 * then hydrates against the wrong route. This serves the prerendered file for
 * each route, and 404.html for a miss, the way a static host does.
 */
function servePrerendered(): Plugin {
  return {
    name: 'serve-prerendered',
    configurePreviewServer(server) {
      const dist = join(server.config.root, server.config.build.outDir);
      server.middlewares.use((req, _res, next) => {
        const path = (req.url || '/').split('?')[0];
        if (path !== '/' && !path.includes('.')) {
          if (existsSync(join(dist, path, 'index.html'))) req.url = `${path.replace(/\/$/, '')}/index.html`;
          else if (existsSync(join(dist, '404.html'))) req.url = '/404.html';
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), servePrerendered()],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    /* three.js and the world are one lazy chunk, asked for after first paint. */
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (/node_modules[\\/]three[\\/]/.test(id)) return 'three';
          return id.includes('node_modules') ? 'vendor' : undefined;
        },
      },
    },
  },
});
