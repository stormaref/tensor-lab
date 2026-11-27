<script setup>
defineProps({ title: { type: String, required: true }, description: String });
</script>

<template>
  <header class="catalogue-heading section-heading">
    <h1>{{ title }}</h1>
    <p v-if="description">{{ description }}</p>
    <slot />
  </header>
</template>
