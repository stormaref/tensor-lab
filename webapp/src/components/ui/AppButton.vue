<script setup>
import { ref } from 'vue';

defineProps({
  href: String,
  type: { type: String, default: 'button' },
  variant: String
});

const element = ref(null);
defineExpose({ element });
</script>

<template>
  <component
    :is="href ? 'a' : 'button'"
    ref="element"
    :href="href"
    :type="href ? undefined : type"
    :class="{ 'button dark': variant === 'primary', 'button light': variant === 'light' }"
  >
    <slot />
  </component>
</template>
