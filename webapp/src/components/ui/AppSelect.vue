<script setup>
defineOptions({ inheritAttrs: false });
defineProps({ label: { type: String, required: true } });
const value = defineModel();
</script>

<template>
  <label>
    {{ label }}
    <select v-model="value" v-bind="$attrs"><slot /></select>
  </label>
</template>
