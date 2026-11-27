<script setup>
import { computed, ref, watch } from 'vue';
import AppButton from '../ui/AppButton.vue';
import AppSelect from '../ui/AppSelect.vue';

const props = defineProps({
  site: { type: Object, required: true },
  busy: Boolean,
  api: { type: Object, required: true },
  run: { type: Function, required: true },
  refresh: { type: Function, required: true }
});

const papers = computed(() => props.site.papers.filter(paper => paper.key));
const key = ref('');
const selected = computed(() => papers.value.find(paper => paper.key === key.value));
const group = ref('');
watch(selected, paper => { group.value = paper?.group || ''; });

function save() {
  return props.run(async () => {
    await props.api.updatePaperCategory(key.value, group.value);
    await props.refresh();
    return 'Publication category saved.';
  });
}
</script>

<template>
  <section>
    <h2>Imported papers</h2>
    <p v-if="!papers.length">No imported papers yet. Use DBLP import to add publications.</p>
    <form v-else class="admin-form paper-category-form" @submit.prevent="save">
      <AppSelect label="Imported paper" v-model="key" :disabled="busy" required>
        <option disabled value="">Choose a paper</option>
        <option v-for="paper in papers" :key="paper.key" :value="paper.key">
          {{ paper.title }} ({{ paper.year }})
        </option>
      </AppSelect>
      <template v-if="selected">
        <p><strong>{{ selected.title }}</strong><br>{{ selected.authors }}</p>
        <AppSelect label="Catalogue category" v-model="group" :disabled="busy" required>
          <option disabled value="">Choose a category</option>
          <option v-for="(label, id) in site.groups" :key="id" :value="id">{{ label }}</option>
        </AppSelect>
        <AppButton type="submit" variant="primary" :disabled="busy || !group || group === selected.group">
          Save category
        </AppButton>
      </template>
    </form>
  </section>
</template>

<style scoped>
.paper-category-form { grid-template-columns: minmax(0, 1fr); overflow-wrap: anywhere; }
</style>
