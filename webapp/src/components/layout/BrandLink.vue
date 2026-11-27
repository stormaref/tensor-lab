<script setup>
defineProps({ home: Boolean });
</script>

<template>
  <a class="brand" :href="home ? '#top' : 'index.html'" aria-label="Tensor Lab home">
    <span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>Tensor Lab
  </a>
</template>
