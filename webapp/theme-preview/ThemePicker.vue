<script setup>
import { ref } from 'vue';

const palettes = [
  { id: 'forest', name: 'Forest & ember' },
  { id: 'navy', name: 'Navy & ochre' },
  { id: 'graphite', name: 'Graphite & teal' }
];
const active = ref(palettes[0]);
const key = 'tensor-lab-preview-palette';
function select(id) {
  const palette = palettes.find(item => item.id === id) || palettes[0];
  active.value = palette;
  document.documentElement.dataset.preview = palette.id;
  sessionStorage.setItem(key, palette.id);
  const url = new URL(location.href);
  url.searchParams.delete('theme');
  url.searchParams.set('palette', palette.id);
  history.replaceState(history.state, '', url);
}
select(new URLSearchParams(location.search).get('palette') || sessionStorage.getItem(key));
</script>

<template>
  <span class="picker-label" id="preview-label">Palette</span>
  <div role="group" aria-labelledby="preview-label" class="picker-options">
    <button v-for="palette in palettes" :key="palette.id" type="button"
      :aria-pressed="active.id === palette.id" @click="select(palette.id)">
      {{ palette.name }}
    </button>
  </div>
  <select aria-labelledby="preview-label" :value="active.id" @change="select($event.target.value)">
    <option v-for="palette in palettes" :key="palette.id" :value="palette.id">{{ palette.name }}</option>
  </select>
</template>
