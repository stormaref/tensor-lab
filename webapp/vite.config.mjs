import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const pages = ['index', 'people', 'publications', 'admin'];
export default defineConfig({
  plugins: [vue()],
  appType: 'mpa',
  server: {
    host: '127.0.0.1',
    proxy: { '/api/': { target: 'http://127.0.0.1:8080', changeOrigin: false } }
  },
  build: {
    rolldownOptions: {
      input: Object.fromEntries(pages.map(page => [
        page, fileURLToPath(new URL('./' + page + '.html', import.meta.url))
      ]))
    }
  }
});
