<script setup>
import { ref } from 'vue';

const themes = [
  { id: 'current', name: 'Current', swatch: '#3449bb' },
  { id: 'letterpress', name: 'Letterpress', swatch: '#862941' },
  { id: 'signal', name: 'Signal', swatch: '#d44525' },
  { id: 'observatory', name: 'Observatory', swatch: '#1e344d' }
];
const active = ref('');
const key = 'tensor-lab-preview-theme';
function select(id) {
  active.value = themes.some(theme => theme.id === id) ? id : 'letterpress';
  document.documentElement.dataset.preview = active.value;
  sessionStorage.setItem(key, active.value);
  const url = new URL(location.href);
  url.searchParams.set('theme', active.value);
  history.replaceState(history.state, '', url);
}
select(new URLSearchParams(location.search).get('theme') || sessionStorage.getItem(key));
</script>

<template>
  <span class="picker-label" id="preview-label">Theme</span>
  <div role="group" aria-labelledby="preview-label" class="picker-options">
    <button v-for="theme in themes" :key="theme.id" type="button"
      :aria-pressed="active === theme.id" @click="select(theme.id)">
      <span class="swatch" :style="{ backgroundColor: theme.swatch }" aria-hidden="true"></span>{{ theme.name }}
    </button>
  </div>
  <select aria-labelledby="preview-label" :value="active" @change="select($event.target.value)">
    <option v-for="theme in themes" :key="theme.id" :value="theme.id">{{ theme.name }}</option>
  </select>
</template>
