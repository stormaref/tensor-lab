<script setup>
import AppButton from '../ui/AppButton.vue';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import BrandLink from './BrandLink.vue';

const props = defineProps({ page: { type: String, required: true } });
const home = computed(() => props.page === 'home');
const header = ref(null);
const button = ref(null);
const open = ref(false);
const active = ref('');
const links = computed(() => [
  { id: 'research', label: 'Research', href: (home.value ? '' : 'index.html') + '#research' },
  { id: 'publications', label: 'Publications', href: 'publications.html' },
  { id: 'people', label: 'People', href: 'people.html' },
  { id: 'contact', label: 'Get in touch', href: (home.value ? '' : 'index.html') + '#contact' }
]);
function close() { open.value = false; }
function onEscape(event) {
  if (event.key === 'Escape' && open.value) { close(); button.value.element.focus(); }
}
function clickOutside(event) { if (!header.value.contains(event.target)) close(); }
function updateSection() {
  if (!home.value) return;
  const threshold = header.value.offsetHeight + 36;
  active.value = ['research', 'contact'].find(id => {
    const bounds = document.getElementById(id)?.getBoundingClientRect();
    return bounds && bounds.top <= threshold && bounds.bottom > threshold;
  }) || '';
  const contact = document.getElementById('contact');
  if (contact && contact.getBoundingClientRect().top < innerHeight &&
      window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active.value = 'contact';
}
let breakpoint;
let frame = 0;
function scheduleUpdate() {
  if (!frame) frame = requestAnimationFrame(() => { frame = 0; updateSection(); });
}
onMounted(() => {
  breakpoint = matchMedia('(max-width: 42.5em)');
  breakpoint.addEventListener('change', close);
  document.addEventListener('keydown', onEscape);
  document.addEventListener('click', clickOutside);
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  document.addEventListener('toggle', scheduleUpdate, true);
  updateSection();
});
onUnmounted(() => {
  breakpoint.removeEventListener('change', close);
  document.removeEventListener('keydown', onEscape);
  document.removeEventListener('click', clickOutside);
  window.removeEventListener('scroll', scheduleUpdate);
  window.removeEventListener('resize', scheduleUpdate);
  document.removeEventListener('toggle', scheduleUpdate, true);
  cancelAnimationFrame(frame);
});
</script>

<template>
  <header ref="header" class="masthead with-menu">
    <div class="wrap bar">
      <BrandLink :home="home" @click="close" />
      <AppButton ref="button" class="menu-button" aria-controls="main-nav" :aria-expanded="open" @click="open = !open">
        {{ open ? 'Close menu' : 'Menu' }} <span aria-hidden="true">{{ open ? '×' : '☰' }}</span>
      </AppButton>
      <nav id="main-nav" aria-label="Main navigation" :class="{ 'is-open': open }">
        <a v-for="link in links" :key="link.id" :href="link.href" :class="{ 'contact-nav': link.id === 'contact' }"
          :aria-current="page === link.id ? 'page' : active === link.id ? 'location' : undefined"
          @click="close">{{ link.label }}</a>
      </nav>
    </div>
  </header>
</template>
