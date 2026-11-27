<script setup>
defineProps({ paper: { type: Object, required: true }, featured: Boolean });
</script>

<template>
  <li :id="paper.id">
    <span class="year">{{ paper.year }}</span>
    <div>
      <p v-if="featured" class="venue">{{ paper.venue }}</p>
      <component :is="featured ? 'h4' : 'h3'"><a :href="paper.url">{{ paper.title }}</a></component>
      <p class="authors">{{ paper.authors }}</p>
      <template v-if="!featured">
        <p class="venue">{{ paper.venue }}</p>
        <div class="paper-tags">
          <span v-for="area in paper.areas" :key="area" class="area-tag">{{ area }}</span>
          <span v-for="method in paper.methods" :key="method" class="method-tag">{{ method }}</span>
        </div>
      </template>
      <details v-if="paper.summary"><summary>Research summary</summary><p>{{ paper.summary }}</p></details>
    </div>
  </li>
</template>
