<script setup>
import { ref } from 'vue';

const themes = [
  { id: 'current', name: 'Current', code: '00105b6061b6c9b5e0fcf9ec' },
  { id: 'carbon', name: 'Carbon', code: 'efe8dd76abae303841ff5722' },
  { id: 'studio', name: 'Studio', code: '131b2b2f4a635b91a3cfeae0' },
  { id: 'classic', name: 'Classic Green', code: '5d866cc2a68ce6d8c3f5f5f0' },
  { id: 'dune', name: 'Dune', code: '1a4c59c18652e9c5a2ffeed9' }
].map(theme => ({ ...theme, colors: theme.code.match(/.{6}/g).map(hex => '#' + hex) }));
const active = ref(themes[0]);
const key = 'tensor-lab-preview-theme';
function select(id) {
  const theme = themes.find(item => item.id === id) || themes[0];
  active.value = theme;
  document.documentElement.dataset.preview = theme.id;
  theme.colors.forEach((color, index) => document.documentElement.style.setProperty('--hunt-' + (index + 1), color));
  sessionStorage.setItem(key, theme.id);
  const url = new URL(location.href);
  url.searchParams.set('theme', theme.id);
  history.replaceState(history.state, '', url);
}
select(new URLSearchParams(location.search).get('theme') || sessionStorage.getItem(key));
</script>

<template>
  <span class="picker-label" id="preview-label">Theme</span>
  <div role="group" aria-labelledby="preview-label" class="picker-options">
    <button v-for="theme in themes" :key="theme.id" type="button"
      :aria-pressed="active.id === theme.id" @click="select(theme.id)">
      <span class="swatch" aria-hidden="true"><i v-for="color in theme.colors" :key="color" :style="{ backgroundColor: color }"></i></span>{{ theme.name }}
    </button>
  </div>
  <select aria-labelledby="preview-label" :value="active.id" @change="select($event.target.value)">
    <option v-for="theme in themes" :key="theme.id" :value="theme.id">{{ theme.name }}</option>
  </select>
  <a class="palette-source" :href="'https://colorhunt.co/palette/' + active.code" target="_blank" rel="noreferrer">Color Hunt ↗</a>
</template>
