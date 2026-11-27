import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const pages = ['index', 'people', 'publications', 'admin'];
const redirects = new Map([['/index', '/']]);
for (const page of pages) {
  const path = page === 'index' ? '/' : '/' + page;
  redirects.set('/' + page + '.html', path);
  redirects.set('/' + page + '/', path);
}

function redirectPageAliases(server) {
  server.middlewares.use((req, res, next) => {
    const url = req.url || '/';
    const query = url.indexOf('?');
    const path = query < 0 ? url : url.slice(0, query);
    const canonical = redirects.get(path);
    if (!canonical || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
    res.writeHead(308, { Location: canonical + (query < 0 ? '' : url.slice(query)) });
    res.end();
  });
}

const apiTarget = 'http://127.0.0.1:8080';
const apiDir = fileURLToPath(new URL('../api/', import.meta.url));

function localAdminProxy(proxy) {
  proxy.on('proxyReq', (upstream, req) => {
    if (req.headers.authorization || !req.url?.startsWith('/api/admin/')) return;
    const peer = req.socket.remoteAddress;
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer)) return;
    const host = req.headers.host || '';
    if (!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host)) return;
    if (req.headers['sec-fetch-site'] === 'cross-site' ||
        (req.headers.origin && req.headers.origin !== 'http://' + host)) return;

    let token = process.env.TENSOR_ADMIN_TOKEN;
    if (!token) {
      const path = resolve(apiDir, process.env.TENSOR_DATA_DIR || '../.data', 'admin-token');
      try {
        token = readFileSync(path, 'utf8').trim();
      } catch {
        return; // The API creates the key on first startup.
      }
    }
    upstream.setHeader('Authorization', 'Bearer ' + token);
  });
}

export default defineConfig(({ command, isPreview }) => ({
  plugins: [vue(), {
    name: 'canonical-page-urls',
    configureServer: redirectPageAliases,
    configurePreviewServer: redirectPageAliases
  }],
  appType: 'mpa',
  server: {
    host: '127.0.0.1',
    proxy: { '/api/': {
      target: apiTarget,
      changeOrigin: false,
      configure: command === 'serve' && !isPreview ? localAdminProxy : undefined
    } }
  },
  build: {
    rolldownOptions: {
      input: Object.fromEntries(pages.map(page => [
        page, fileURLToPath(new URL('./' + page + '.html', import.meta.url))
      ]))
    }
  }
}));
