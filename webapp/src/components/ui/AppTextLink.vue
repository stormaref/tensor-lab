<script setup>
defineProps({
  href: { type: String, required: true },
  arrow: { type: String, validator: value => ['right', 'up'].includes(value) }
});
</script>

<template>
  <a class="text-link" :class="{ 'directional-link': arrow }" :href="href">
    <slot />
    <svg v-if="arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"
      fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 8h10m-5-5 5 5-5 5" :transform="arrow === 'up' ? 'rotate(-90 8 8)' : undefined" />
    </svg>
  </a>
</template>
