<script setup>
import { ref } from 'vue';

const themes = [
  { id: 'current', name: 'Current', code: '1b262c0f4c753282b8bbe1fa' },
  { id: 'carbon', name: 'Carbon', code: '2c36393f4e4fa27b5cdcd7c9' },
  { id: 'studio', name: 'Studio', code: '27374d526d829db2bfdde6ed' },
  { id: 'classic', name: 'Classic Green', code: 'edf1d69dc08b60996640513b' },
  { id: 'dune', name: 'Dune', code: '8d7b68a4907cc8b6a6f1dec9' }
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
