<script setup>
defineProps({ paper: { type: Object, required: true }, featured: Boolean });
</script>

<template>
  <li :id="paper.id">
    <span v-if="featured" class="year">{{ paper.year }}</span>
    <div>
      <p v-if="featured" class="venue">{{ paper.venue }}</p>
      <h3><a v-if="paper.url || paper.doi" :href="paper.url || paper.doi">{{ paper.title }}</a><template v-else>{{ paper.title }}</template></h3>
      <p class="authors">{{ paper.authors }}</p>
      <p v-if="!featured" class="venue">{{ paper.venue }}</p>
      <details v-if="paper.summary"><summary>Research summary</summary><p>{{ paper.summary }}</p></details>
    </div>
  </li>
</template>
