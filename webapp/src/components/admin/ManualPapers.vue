<script setup>
import { computed, nextTick, ref } from 'vue';
import AdminActionButton from './AdminActionButton.vue';
import AppButton from '../ui/AppButton.vue';
import AppSelect from '../ui/AppSelect.vue';
import AppTextField from '../ui/AppTextField.vue';

const props = defineProps({
  site: { type: Object, required: true },
  busy: Boolean,
  api: { type: Object, required: true },
  run: { type: Function, required: true },
  refresh: { type: Function, required: true }
});
const query = ref('');
const editing = ref(null);
const removing = ref(null);
const papers = computed(() => props.site.papers.filter(paper => !paper.key));
const matches = computed(() => {
  const term = query.value.trim().toLowerCase();
  return papers.value.filter(p => [p.title, p.authors, p.year].join(' ').toLowerCase().includes(term));
});

async function focus(id) {
  await nextTick();
  (document.getElementById(id) || document.getElementById('manual-add'))?.focus();
}

function edit(paper) {
  removing.value = null;
  editing.value = paper
    ? { ...paper, areas: paper.areas.join('\n'), methods: paper.methods.join('\n') }
    : { title: '', year: '', authors: '', venue: '', url: '', doi: '', group: 'other', areas: '', methods: '', summary: '' };
  focus('manual-title');
}

function cancelEdit() {
  const id = editing.value.id;
  editing.value = null;
  return props.run(async () => {
    await props.refresh();
    await focus('manual-edit-' + id);
  });
}

function save() {
  return props.run(async () => {
    const p = editing.value;
    const { id } = await props.api.saveManualPaper({
      ...p, year: Number(p.year), areas: p.areas.split('\n'), methods: p.methods.split('\n')
    });
    editing.value = null;
    await props.refresh();
    await focus('manual-edit-' + id);
    return 'Paper saved.';
  });
}

function confirmRemoval(paper) {
  removing.value = paper;
  focus('manual-keep');
}
function cancelRemoval() {
  const id = removing.value.id;
  removing.value = null;
  focus('manual-remove-' + id);
}
function remove() {
  return props.run(async () => {
    await props.api.removeManualPaper(removing.value);
    removing.value = null;
    await props.refresh();
    await focus('manual-add');
    return 'Paper removed.';
  });
}
</script>

<template>
  <section>
    <template v-if="!editing">
      <div class="people-heading">
        <h2>Manual papers</h2>
        <AppButton id="manual-add" variant="primary" :disabled="busy" @click="edit(null)">Add paper</AppButton>
      </div>
      <div v-if="papers.length" class="admin-form">
        <AppTextField label="Find a paper" type="search" v-model="query" placeholder="Title, author, or year" />
      </div>
      <p v-if="!matches.length">{{ papers.length ? 'No matching papers.' : 'No manual papers yet.' }}</p>
      <article v-for="paper in matches" :key="paper.id" class="admin-row">
        <div class="admin-member"><strong>{{ paper.title }}</strong><p>{{ [paper.year, paper.venue].filter(Boolean).join(' · ') }}</p></div>
        <span class="member-status">{{ site.groups[paper.group] }}</span>
        <div class="member-actions">
          <AdminActionButton action="edit" :id="'manual-edit-' + paper.id" :label="'Edit ' + paper.title" :disabled="busy" @click="edit(paper)" />
          <AdminActionButton action="remove" :id="'manual-remove-' + paper.id" :label="'Remove ' + paper.title" :disabled="busy" @click="confirmRemoval(paper)" />
        </div>
        <div v-if="removing?.id === paper.id" class="confirm" role="group" aria-labelledby="manual-question">
          <p id="manual-question">Remove “{{ paper.title }}” from the catalogue?</p>
          <AppButton class="destructive" :disabled="busy" @click="remove">Confirm removal</AppButton>
          <AppButton id="manual-keep" :disabled="busy" @click="cancelRemoval">Cancel</AppButton>
        </div>
      </article>
    </template>
    <form v-else class="admin-form" @submit.prevent="save">
      <h2>{{ editing.id ? 'Edit paper' : 'Add paper' }}</h2>
      <fieldset :disabled="busy">
        <AppTextField id="manual-title" label="Paper title" v-model.trim="editing.title" maxlength="4000" required />
        <AppTextField label="Publication year" type="number" min="1000" max="2999" v-model="editing.year" required />
        <AppSelect label="Catalogue category" v-model="editing.group" required>
          <option v-for="(label,id) in site.groups" :key="id" :value="id">{{ label }}</option>
        </AppSelect>
        <AppTextField label="Authors" v-model.trim="editing.authors" maxlength="50000" />
        <AppTextField label="Venue" v-model.trim="editing.venue" maxlength="2000" />
        <AppTextField label="Publication URL" type="url" v-model.trim="editing.url" maxlength="1800" />
        <AppTextField label="DOI" v-model.trim="editing.doi" maxlength="500" placeholder="10.1234/example" />
        <AppTextField label="Research areas (one per line)" multiline rows="2" v-model="editing.areas" />
        <AppTextField label="Topics or methods (one per line)" multiline rows="2" v-model="editing.methods" />
        <AppTextField label="Research summary" multiline rows="3" v-model.trim="editing.summary" maxlength="10000" />
        <div class="links"><AppButton variant="primary" type="submit">Save paper</AppButton><AppButton @click="cancelEdit">Cancel</AppButton></div>
      </fieldset>
    </form>
  </section>
</template>
