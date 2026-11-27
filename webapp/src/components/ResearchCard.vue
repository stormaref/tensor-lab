<script setup>
import AppTextLink from './ui/AppTextLink.vue';
defineProps({ area: {type: Object, required: true}, hasPaper: Boolean });
</script>
<template>
  <article class="card">
    <div class="plate" :class="area.id">
      <img :src="'/assets/' + area.id + '.webp'" width="660" height="240" alt="" loading="lazy">
    </div>
    <div class="card-body">
      <h3>{{ area.title }}</h3><p>{{ area.question }}</p>
      <AppTextLink v-if="hasPaper" :href="'#paper-' + area.id" :aria-label="'Related paper on ' + area.title">Related paper <span aria-hidden="true">→</span></AppTextLink>
    </div>
  </article>
</template>
