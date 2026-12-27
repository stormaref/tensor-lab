import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const pageMetadata = {
  index: {
    title: 'Tensor Lab — AI and Optimization',
    description: 'Tensor Lab at Amirkabir University of Technology studies weak supervision, deep learning, optimal control, and numerical methods. Explore our research, people, and publications.'
  },
  people: {
    title: 'People · Tensor Lab',
    description: 'Meet the researchers at Tensor Lab, explore their work in AI and optimization, and find their publications and profiles.'
  },
  publications: {
    title: 'Publications · Tensor Lab',
    description: 'Browse Tensor Lab papers on machine learning, optimization, and numerical methods by publication year.'
  },
  admin: {
    title: 'Lab administration · Tensor Lab',
    description: 'Sign in to manage Tensor Lab member profiles and publications.'
  }
};
const pages = Object.keys(pageMetadata);
const siteOrigin = new URL(process.env.SITE_ORIGIN || 'https://tensor-lab.stormaref.workers.dev').origin;

function pageHead(_html, { filename }) {
  const page = basename(filename, '.html');
  if (!Object.hasOwn(pageMetadata, page)) return;
  const { title, description } = pageMetadata[page];
  const url = new URL(page === 'index' ? '/' : '/' + page, siteOrigin).href;
  const image = new URL('/assets/tensor-lab-preview.jpg?v=10', siteOrigin).href;
  const imageAlt = 'Tensor Lab at Amirkabir University of Technology. AI and optimization beside the cube-built T logo.';
  const openGraph = {
    'og:type': 'website', 'og:site_name': 'Tensor Lab', 'og:locale': 'en_US',
    'og:url': url, 'og:title': title, 'og:description': description,
    'og:image': image, 'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': imageAlt
  };
  const metadata = {
    description, 'color-scheme': 'light dark', 'theme-color': '#172f50',
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description,
    'twitter:image': image, 'twitter:image:alt': imageAlt
  };
  return [
    { tag: 'script', attrs: { src: '/appearance.js' } },
    { tag: 'title', children: title },
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico?v=9', type: 'image/x-icon', sizes: '16x16 32x32 48x48' } },
    { tag: 'link', attrs: { rel: 'icon', href: '/favicon.svg?v=9', type: 'image/svg+xml', sizes: 'any' } },
    { tag: 'link', attrs: { rel: 'icon', href: '/favicon-32.png?v=9', type: 'image/png', sizes: '32x32' } },
    { tag: 'link', attrs: { rel: 'mask-icon', href: '/safari-pinned-tab.svg?v=9', color: '#172f50' } },
    { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png?v=9', sizes: '180x180' } },
    ...Object.entries(openGraph).map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
    ...Object.entries(metadata).map(([name, content]) => ({ tag: 'meta', attrs: { name, content } }))
  ].map(tag => ({ ...tag, injectTo: 'head' }));
}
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
    if (/^\/people\/[^/]+\/?$/.test(path) && ['GET', 'HEAD'].includes(req.method)) {
      req.url = '/people.html' + (query < 0 ? '' : url.slice(query));
      return next();
    }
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
  plugins: [vue(), { name: 'page-metadata', transformIndexHtml: pageHead }, {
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
