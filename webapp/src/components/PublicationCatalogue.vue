<script setup>
import { computed, ref } from 'vue';
import AppButton from './ui/AppButton.vue';
import AppSelect from './ui/AppSelect.vue';
import AppTextField from './ui/AppTextField.vue';
import PublicationEntry from './PublicationEntry.vue';

const props = defineProps({
  papers: { type: Array, required: true },
  groups: { type: Object, required: true }
});
const query = ref('');
const area = ref('');
const method = ref('');
const areas = computed(() => [...new Set(props.papers.flatMap(paper => paper.areas))].sort());
const methods = computed(() => [...new Set(props.papers.flatMap(paper => paper.methods))].sort());
const terms = computed(() => query.value.toLowerCase().trim().split(/\s+/).filter(Boolean));
const filtered = computed(() => Boolean(terms.value.length || area.value || method.value));
const matches = computed(() => props.papers.filter(paper => {
  const text = [paper.title, paper.authors, paper.year].join(' ').toLowerCase();
  return terms.value.every(term => text.includes(term))
    && (!area.value || paper.areas.includes(area.value))
    && (!method.value || paper.methods.includes(method.value));
}));
const sections = computed(() => Object.entries(props.groups).map(([id, title]) => ({
  id, title, papers: matches.value.filter(paper => (paper.groups ?? [paper.group]).includes(id)).sort((a, b) => b.year - a.year)
})).filter(section => section.papers.length));

function clearFilters() {
  query.value = area.value = method.value = '';
  document.getElementById('publication-search')?.focus();
}
</script>

<template>
  <form class="paper-filters" role="search" aria-label="Publication search" @submit.prevent @reset.prevent="clearFilters">
    <AppTextField id="publication-search" label="Search publications" type="search" v-model="query" placeholder="Title, author, or year" />
    <AppSelect label="Research area" v-model="area">
      <option value="">All areas</option>
      <option v-for="tag in areas" :key="tag">{{ tag }}</option>
    </AppSelect>
    <AppSelect label="Topic or method" v-model="method">
      <option value="">All topics and methods</option>
      <option v-for="tag in methods" :key="tag">{{ tag }}</option>
    </AppSelect>
    <div class="filter-results">
      <output aria-live="polite" aria-atomic="true">
        {{ filtered ? matches.length + ' of ' : '' }}{{ papers.length }} {{ papers.length === 1 ? 'publication' : 'publications' }}
      </output>
      <AppButton v-if="filtered" type="reset" class="reset-filters">Clear search and filters</AppButton>
    </div>
  </form>
  <div v-if="sections.length" class="catalogue-layout">
    <nav class="topic-index" aria-label="Publication topics">
      <a v-for="section in sections" :key="section.id" :href="'#' + section.id">{{ section.title }} <span class="topic-count">{{ section.papers.length }}</span></a>
    </nav>
    <div>
      <section v-for="section in sections" :id="section.id" :key="section.id" class="catalogue-topic">
        <h2>{{ section.title }}</h2>
        <ol class="papers"><PublicationEntry v-for="paper in section.papers" :key="paper.id" :paper="paper" :secondary="section.id !== paper.group" /></ol>
      </section>
    </div>
  </div>
  <p v-else class="catalogue-empty">
    {{ filtered ? 'No matching publications. Try another title, author, or year, or clear the filters.' : 'No publications are listed yet.' }}
  </p>
</template>
