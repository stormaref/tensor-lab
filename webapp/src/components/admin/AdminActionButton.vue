<script setup>
import AppButton from '../ui/AppButton.vue';

defineProps({
  action: { type: String, required: true, validator: value => ['edit', 'remove'].includes(value) },
  label: { type: String, required: true }
});
</script>

<template>
  <AppButton class="admin-action" :class="{ 'remove-action': action === 'remove' }"
    :aria-label="label" :title="label">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path v-if="action === 'edit'" d="m4 16-1 5 5-1L20 8a2.8 2.8 0 0 0-4-4L4 16Zm10-10 4 4" />
      <path v-else d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
    </svg>
  </AppButton>
</template>
