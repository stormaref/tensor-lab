<script setup>
import { computed, ref } from 'vue';
import AppButton from './ui/AppButton.vue';
import AppTextField from './ui/AppTextField.vue';
import PublicationEntry from './PublicationEntry.vue';

const props = defineProps({ papers: { type: Array, required: true } });
const query = ref('');
const terms = computed(() => query.value.toLowerCase().trim().split(/\s+/).filter(Boolean));
const matches = computed(() => props.papers.filter(paper => {
  const text = [paper.title, paper.authors, paper.venue, paper.year].join(' ').toLowerCase();
  return terms.value.every(term => text.includes(term));
}));
const sections = computed(() => {
  const byYear = new Map();
  for (const paper of matches.value) {
    const year = paper.year || 'Undated';
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push(paper);
  }
  return byYear;
});

function clearSearch() {
  query.value = '';
  document.getElementById('publication-search')?.focus();
}
</script>

<template>
  <form class="paper-filters" role="search" aria-label="Publication search" @submit.prevent @reset.prevent="clearSearch">
    <AppTextField id="publication-search" label="Search publications" type="search" v-model="query" placeholder="Title, author, venue, or year" />
    <div class="filter-results">
      <output aria-live="polite" aria-atomic="true">
        {{ terms.length ? matches.length + ' of ' : '' }}{{ papers.length }} {{ papers.length === 1 ? 'publication' : 'publications' }}
      </output>
      <AppButton v-if="terms.length" type="reset" class="reset-filters">Clear search</AppButton>
    </div>
  </form>
  <div v-if="sections.size" class="catalogue-layout">
    <nav class="topic-index" aria-label="Publication years">
      <a v-for="[year, entries] in sections" :key="year" :href="'#year-' + year">{{ year }} <span class="topic-count">{{ entries.length }}</span></a>
    </nav>
    <div>
      <section v-for="[year, entries] in sections" :id="'year-' + year" :key="year" class="catalogue-topic">
        <h2>{{ year }}</h2>
        <ol class="papers"><PublicationEntry v-for="paper in entries" :key="paper.id" :paper="paper" /></ol>
      </section>
    </div>
  </div>
  <p v-else class="catalogue-empty">
    {{ terms.length ? 'No matches. Try a different search.' : 'No publications yet.' }}
  </p>
</template>
