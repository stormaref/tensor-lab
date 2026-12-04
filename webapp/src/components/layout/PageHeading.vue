<script setup>
defineProps({ title: { type: String, required: true } });
</script>

<template>
  <header class="catalogue-heading section-heading">
    <h1>{{ title }}</h1>
    <slot />
  </header>
</template>
