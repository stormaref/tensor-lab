<script setup>
defineProps({ home: Boolean });
</script>

<template>
  <a class="brand" :href="home ? '#top' : '/'" aria-label="Tensor Lab home">
    <img src="/assets/tensor-lab-logo.svg" width="215" height="48" alt="Tensor Lab">
  </a>
</template>
