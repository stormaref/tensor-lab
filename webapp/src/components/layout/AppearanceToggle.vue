<script setup>
import { computed, onMounted, onUnmounted, ref, watchEffect } from 'vue';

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
const scheme = computed(() => preference.value === 'system' ? (systemDark.value ? 'dark' : 'light') : preference.value);
const nextMode = computed(() => scheme.value === 'light' ? 'dark' : 'light');

function choose(mode) {
  preference.value = mode;
  try {
    if (preference.value === 'system') localStorage.removeItem(key);
    else localStorage.setItem(key, preference.value);
  } catch { /* Keep this page's choice in memory. */ }
}
function syncSystem(event) { systemDark.value = event.matches; }
function syncStorage(event) { if (event.key === key || event.key === null) readPreference(); }

readPreference();
watchEffect(() => {
  document.documentElement.dataset.scheme = scheme.value;
  document.querySelector('meta[name="theme-color"]').content = scheme.value === 'dark' ? '#10192b' : '#294bd0';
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
  <button class="appearance" type="button" :aria-label="'Switch to ' + nextMode + ' mode'"
    :title="'Switch to ' + nextMode + ' mode'" @click="choose(nextMode)">
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
      <path class="moon" d="M20.2 14.3A8.6 8.6 0 0 1 9.7 3.8a8.6 8.6 0 1 0 10.5 10.5Z"/>
    </svg>
  </button>
  <Teleport defer to="#device-appearance">
    <label><input type="checkbox" :checked="preference === 'system'"
      @change="choose($event.target.checked ? 'system' : scheme)"> Use device appearance</label>
  </Teleport>
</template>
