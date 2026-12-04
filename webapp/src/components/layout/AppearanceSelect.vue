<script setup>
import { onMounted, onUnmounted, ref, watchEffect } from 'vue';

const key = 'tensor-lab-appearance';
const system = matchMedia('(prefers-color-scheme: dark)');
const systemDark = ref(system.matches);
const preference = ref('system');

function readPreference() {
  try {
    const saved = localStorage.getItem(key);
    preference.value = saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    // The control still works when browser storage is unavailable.
  }
}
function choose(event) {
  preference.value = event.target.value;
  try {
    if (preference.value === 'system') localStorage.removeItem(key);
    else localStorage.setItem(key, preference.value);
  } catch { /* Keep this page's choice in memory. */ }
}
function syncSystem(event) { systemDark.value = event.matches; }
function syncStorage(event) { if (event.key === key || event.key === null) readPreference(); }

readPreference();
watchEffect(() => {
  const scheme = preference.value === 'system' ? (systemDark.value ? 'dark' : 'light') : preference.value;
  document.documentElement.dataset.scheme = scheme;
  document.querySelector('meta[name="theme-color"]').content = scheme === 'dark' ? '#181a24' : '#273daf';
});
onMounted(() => {
  system.addEventListener('change', syncSystem);
  window.addEventListener('storage', syncStorage);
});
onUnmounted(() => {
  system.removeEventListener('change', syncSystem);
  window.removeEventListener('storage', syncStorage);
});
</script>

<template>
  <label class="appearance">
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6">
      <circle cx="10" cy="10" r="7.4" />
      <path d="M10 2.6a7.4 7.4 0 0 1 0 14.8Z" fill="currentColor" stroke="none" />
    </svg>
    <select aria-label="Appearance" title="Appearance" :value="preference" @change="choose">
      <option value="system">System</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  </label>
</template>
