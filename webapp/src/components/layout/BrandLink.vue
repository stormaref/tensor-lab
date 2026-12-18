<script setup>
defineProps({ home: Boolean });
</script>

<template>
  <a class="brand" :href="home ? '#top' : '/'" aria-label="Tensor Lab home">
    <img :src="'/assets/tensor-lab-logo.svg?v=8'" width="32" height="32" alt="">
    <img class="wordmark" src="/assets/tensor-lab-wordmark.svg" width="102" height="16" alt="">
  </a>
</template>
