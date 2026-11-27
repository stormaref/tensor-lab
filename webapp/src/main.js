import { createApp } from 'vue';
import App from './App.vue';
import './assets/site.css';

const root = document.getElementById('app');
createApp(App, { page: root.dataset.page }).mount(root);
