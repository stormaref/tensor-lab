import { createApp } from 'vue';
import ThemePicker from './ThemePicker.vue';
import './themes.css';

const picker = document.createElement('aside');
picker.className = 'theme-picker';
picker.setAttribute('aria-label', 'Local theme preview');
document.body.append(picker);
createApp(ThemePicker).mount(picker);
