<script setup>
import { computed, ref, watch } from 'vue';
import AdminActionButton from './AdminActionButton.vue';
import AppButton from '../ui/AppButton.vue';
import AppSelect from '../ui/AppSelect.vue';
import AppTextField from '../ui/AppTextField.vue';

const props = defineProps({
  site: { type: Object, required: true }, busy: Boolean,
  api: { type: Object, required: true }, run: { type: Function, required: true }, refresh: { type: Function, required: true }
});
const papers = computed(() => props.site.papers.filter(paper => paper.key));
const categories = computed(() => Object.entries(props.site.groups).filter(([id]) => id !== 'other'));
const key = ref('');
const selected = computed(() => papers.value.find(paper => paper.key === key.value));
const assigned = computed(() => selected.value ? (selected.value.groups ?? [selected.value.group]).filter(id => id !== 'other') : []);
const groups = ref([]);
const label = ref('');
const removing = ref('');
watch(assigned, ids => { groups.value = [...ids]; });
const changed = computed(() => groups.value.length !== assigned.value.length || groups.value.some(id => !assigned.value.includes(id)));

function save() {
  return props.run(async () => {
    await props.api.updatePaperCategories(key.value, groups.value);
    await props.refresh();
    return 'Publication categories saved.';
  });
}
function add() {
  return props.run(async () => {
    await props.api.addCategory(label.value);
    label.value = '';
    await props.refresh();
    return 'Category added.';
  });
}
function remove() {
  return props.run(async () => {
    await props.api.removeCategory(removing.value);
    removing.value = '';
    await props.refresh();
    return 'Category removed.';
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
        <option v-for="paper in papers" :key="paper.key" :value="paper.key">{{ paper.title }} ({{ paper.year }})</option>
      </AppSelect>
      <template v-if="selected">
        <p>{{ selected.authors }}</p>
        <fieldset class="category-options" :disabled="busy">
          <legend>Paper categories</legend>
          <label v-for="[id, name] in categories" :key="id">
            <input type="checkbox" :value="id" v-model="groups"> {{ name }}
          </label>
        </fieldset>
        <p v-if="!groups.length">This paper will appear in Other publications.</p>
        <AppButton type="submit" variant="primary" :disabled="busy || !changed">Save categories</AppButton>
      </template>
    </form>

    <h3>Manage categories</h3>
    <form class="admin-form" @submit.prevent="add">
      <AppTextField label="New category name" maxlength="100" v-model.trim="label" required :disabled="busy" />
      <AppButton type="submit" :disabled="busy || !label">Add category</AppButton>
    </form>
    <ul class="category-list">
      <li v-for="[id, name] in categories" :key="id">
        {{ name }}
        <AdminActionButton action="remove" :label="'Remove '+name" :disabled="busy" @click="removing = id" />
      </li>
    </ul>
    <div v-if="removing" class="confirm">
      <p>Remove {{ site.groups[removing] }}? Papers with no remaining category will move to Other publications.</p>
      <AppButton class="destructive" :disabled="busy" @click="remove">Confirm removal</AppButton>
      <AppButton :disabled="busy" @click="removing = ''">Cancel</AppButton>
    </div>
  </section>
</template>

<style scoped>
.paper-category-form { overflow-wrap: anywhere; }
.admin-form .category-options { display: flex; flex-wrap: wrap; gap: .5rem 1rem; }
.category-options legend { margin-bottom: .4rem; font-weight: 550; }
.admin-form .category-options label, .category-list li { display: flex; align-items: center; gap: .45rem; }
.category-options input[type=checkbox] { width: 1rem; height: 1rem; margin: 0; accent-color: var(--accent); }
.category-list { list-style: none; padding: 0; max-width: 46rem; }
.category-list li { justify-content: space-between; border-bottom: 1px solid var(--rule); padding: .35rem 0; }
</style>
