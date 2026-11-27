<script setup>
import AppTextLink from '../ui/AppTextLink.vue';
import BrandLink from './BrandLink.vue';
defineProps({ home: Boolean });
</script>

<template>
  <footer class="wrap">
    <BrandLink :home="home" />
    <span>Amirkabir University of Technology</span>
    <AppTextLink href="admin.html">Lab admin</AppTextLink>
    <AppTextLink href="#top">Back to top</AppTextLink>
  </footer>
</template>
