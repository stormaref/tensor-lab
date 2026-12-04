<script setup>
import { ref } from 'vue';
import foldedT from './folded-t.svg?raw';

const palettes = [
  { id: 'forest', name: 'Forest', primary: '#173b30', secondary: '#bd592c', darkSecondary: '#ee9861' },
  { id: 'navy', name: 'Navy', primary: '#172f50', secondary: '#b57c32', darkSecondary: '#e8ba72' }
];
const active = ref(palettes[0]);
const key = 'tensor-lab-preview-palette';
function iconUrl(face, top, edge, tile = 'none') {
  const colors = `--face:${face};--top:${top};--edge:${edge};--tile:${tile}`;
  const svg = foldedT.replace('<svg ', `<svg style="${colors}" `);
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function select(id) {
  const palette = palettes.find(item => item.id === id) || palettes[0];
  active.value = palette;
  const root = document.documentElement;
  root.style.setProperty('--header', palette.primary);
  root.style.setProperty('--curve', palette.secondary);
  root.style.setProperty('--dark-curve', palette.darkSecondary);
  const face = palette.id === 'forest' ? '#104c41' : palette.primary;
  const top = palette.id === 'forest' ? '#3d987a' : `color-mix(in srgb, ${face} 58%, white)`;
  const edge = palette.id === 'forest' ? '#217158' : `color-mix(in srgb, ${face} 80%, white)`;
  root.style.setProperty('--logo-face', face);
  root.style.setProperty('--logo-top', top);
  root.style.setProperty('--logo-edge', edge);
  const logo = iconUrl(face, top, edge);
  const lightLogo = iconUrl(`color-mix(in srgb, ${face} 58%, white)`, `color-mix(in srgb, ${top} 36%, white)`, `color-mix(in srgb, ${edge} 50%, white)`);
  root.style.setProperty('--logo', `url("${logo}")`);
  root.style.setProperty('--light-logo', `url("${lightLogo}")`);
  const favicon = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  favicon.href = iconUrl(face, top, edge, '#faf8f3');
  document.head.append(favicon);
  document.querySelector('link[rel="mask-icon"]').setAttribute('color', face);
  root.dataset.preview = palette.id;
  sessionStorage.setItem(key, palette.id);
  const url = new URL(location.href);
  url.searchParams.delete('theme');
  url.searchParams.set('palette', palette.id);
  history.replaceState(history.state, '', url);
}
const initialPalette = new URLSearchParams(location.search).get('palette') || sessionStorage.getItem(key);
select(initialPalette === 'sunset' ? 'navy' : initialPalette);
</script>

<template>
  <span class="picker-label" id="preview-label">Palette</span>
  <div role="group" aria-labelledby="preview-label" class="picker-options">
    <button v-for="palette in palettes" :key="palette.id" type="button"
      :aria-pressed="active.id === palette.id" @click="select(palette.id)">
      <span class="palette-swatch" aria-hidden="true" :style="{ backgroundColor: palette.primary, borderColor: palette.secondary }"></span>
      {{ palette.name }}
    </button>
  </div>
  <select aria-labelledby="preview-label" :value="active.id" @change="select($event.target.value)">
    <option v-for="palette in palettes" :key="palette.id" :value="palette.id">{{ palette.name }}</option>
  </select>
</template>
