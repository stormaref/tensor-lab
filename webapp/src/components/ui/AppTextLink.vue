<script setup>
defineProps({ href: { type: String, required: true } });
</script>

<template>
  <a class="text-link" :href="href"><slot /></a>
</template>
