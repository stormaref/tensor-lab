<script setup>
import BrandLink from './BrandLink.vue';
defineProps({ home: Boolean });
</script>

<template>
  <footer class="wrap">
    <BrandLink :home="home" />
    <span>Amirkabir University of Technology</span>
    <a class="text-link" href="admin.html">Lab admin</a>
    <a class="text-link" href="#top">Back to top</a>
  </footer>
</template>
