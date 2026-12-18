<script setup>
import AppTextLink from '../ui/AppTextLink.vue';
import BrandLink from './BrandLink.vue';
defineProps({ home: Boolean });
</script>

<template>
  <footer class="wrap">
    <div class="footer-identity">
      <BrandLink :home="home" />
      <p v-if="home">Theoretical Exploration of Neural Systems, Spatial Vision, Optimization and Representation Learning.</p>
      <p>Amirkabir University of Technology</p>
    </div>
    <div class="footer-links">
      <AppTextLink href="#top" arrow="up">Back to top</AppTextLink>
    </div>
  </footer>
</template>
