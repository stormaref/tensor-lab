<script setup>
import { ref } from 'vue';

const layouts = [
  { id: 'current', name: 'Editorial' },
  { id: 'studio', name: 'Studio' },
  { id: 'classic', name: 'Gallery' }
];
const active = ref(layouts[0]);
const key = 'tensor-lab-preview-layout';
function select(id) {
  const layout = layouts.find(item => item.id === id) || layouts[0];
  active.value = layout;
  document.documentElement.dataset.preview = layout.id;
  sessionStorage.setItem(key, layout.id);
  const url = new URL(location.href);
  url.searchParams.set('theme', layout.id);
  history.replaceState(history.state, '', url);
}
select(new URLSearchParams(location.search).get('theme') || sessionStorage.getItem(key));
</script>

<template>
  <span class="picker-label" id="preview-label">Layout</span>
  <div role="group" aria-labelledby="preview-label" class="picker-options">
    <button v-for="layout in layouts" :key="layout.id" type="button"
      :aria-pressed="active.id === layout.id" @click="select(layout.id)">
      {{ layout.name }}
    </button>
  </div>
  <select aria-labelledby="preview-label" :value="active.id" @change="select($event.target.value)">
    <option v-for="layout in layouts" :key="layout.id" :value="layout.id">{{ layout.name }}</option>
  </select>
</template>
