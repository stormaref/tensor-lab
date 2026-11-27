<script setup>
defineProps({ area: {type: Object, required: true} });
</script>
<template>
  <article class="card">
    <div class="plate" :class="area.id">
      <img :src="'/assets/' + area.id + '.webp'" width="660" height="240" alt="" loading="lazy">
    </div>
    <div class="card-body">
      <h3>{{ area.title }}</h3><p>{{ area.question }}</p>
      <a class="text-link" :href="'#paper-' + area.id" :aria-label="'Related paper on ' + area.title">Related paper</a>
    </div>
  </article>
</template>
