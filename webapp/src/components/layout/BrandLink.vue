<script setup>
defineProps({ home: Boolean });
</script>

<template>
  <a class="brand" :href="home ? '#top' : '/'" aria-label="Tensor Lab home">
    <img :src="'/assets/tensor-lab-logo.svg?v=7'" width="32" height="32" alt="">
    <span>Tensor <i>Lab</i></span>
  </a>
</template>
