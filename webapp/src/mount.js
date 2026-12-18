import { createApp } from 'vue';
import App from './App.vue';
import '@fontsource/stix-two-text/latin-400.css';
import '@fontsource/stix-two-text/latin-400-italic.css';
import './assets/site.css';

export function mountPage(pageView) {
  const root = document.getElementById('app');
  createApp(App, { page: root.dataset.page, pageView }).mount(root);
}
