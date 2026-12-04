import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import siteConfig from '../vite.config.mjs';

export default defineConfig(env => {
  const site = siteConfig(env);
  const catalogue = readFileSync(new URL('../../api/internal/services/seed.json', import.meta.url));
  return {
    ...site,
    resolve: { alias: { '@hero-figure': fileURLToPath(new URL('./ModelAgreement.vue', import.meta.url)) } },
    server: { host: '127.0.0.1', port: 4178, strictPort: true },
    plugins: [...site.plugins, {
      name: 'local-theme-preview',
      configureServer(server) {
        server.middlewares.use('/api', (req, res) => {
          res.setHeader('Content-Type', 'application/json');
          if (req.method === 'GET' && req.url === '/site') return res.end(catalogue);
          res.writeHead(401);
          res.end(JSON.stringify({ error: 'This theme preview uses the sample catalogue.' }));
        });
      },
      transformIndexHtml() {
        return [{ tag: 'script', attrs: { type: 'module', src: '/theme-preview/main.js' }, injectTo: 'body' }];
      }
    }]
  };
});
