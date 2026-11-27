<template>
<section class="admin-import"><h2>Import publications</h2>
    <form class="admin-form" @submit.prevent="lookup"><AppTextField label="DBLP author profile or PID" v-model.trim="source" required placeholder="https://dblp.org/pid/31/9367.html" />
      <div class="links"><AppButton variant="primary" :disabled="busy" type="submit">Preview from DBLP</AppButton><label class="file-label">Upload DBLP XML<input type="file" accept=".xml,text/xml,application/xml" :disabled="busy" @change="upload"></label></div>
    </form>
    <p role="status" v-if="busy">Working…</p>
    <div v-if="preview" class="import-review"><h3>{{preview.author}}</h3><p>{{preview.records.length}} records · {{available.length}} new · {{preview.records.length-available.length}} already listed</p>
      <AppSelect label="Catalogue category" v-model="group"><option v-for="(label,id) in site.groups" :key="id" :value="id">{{label}}</option></AppSelect>
      <div class="links"><AppButton @click="chosen=available" :disabled="busy">Select all new</AppButton><AppButton @click="chosen=[]" :disabled="busy">Clear selection</AppButton></div>
      <ul class="import-list"><li v-for="r in visibleRecords" :key="r.key"><label><input type="checkbox" v-model="chosen" :value="r.key" :disabled="r.exists||busy"><span>{{r.title}}<small>{{r.year}} · {{r.venue}} {{r.exists?' · Already listed':''}}</small></span></label></li></ul>
      <div v-if="pages>1" class="links"><AppButton :disabled="!page" @click="page--">Previous</AppButton><span>Page {{page+1}} of {{pages}}</span><AppButton :disabled="page+1===pages" @click="page++">Next</AppButton></div>
      <AppButton variant="primary" :disabled="!chosen.length||busy" @click="commitImport">Import selected ({{chosen.length}})</AppButton>
    </div>
  </section>
</template>

<script setup>
import AppButton from '../ui/AppButton.vue';
import AppSelect from '../ui/AppSelect.vue';
import AppTextField from '../ui/AppTextField.vue';
import { computed, ref } from 'vue';
import { parseBibliography } from '../../utils/dblp.js';

const props = defineProps({
  site: { type: Object, required: true },
  busy: Boolean,
  api: { type: Object, required: true },
  run: { type: Function, required: true },
  refresh: { type: Function, required: true }
});
const source = ref('https://dblp.org/pid/31/9367.html');
const preview = ref(null);
const chosen = ref([]);
const group = ref('other');
const page = ref(0);
const pages = computed(() => Math.ceil((preview.value?.records.length || 0) / 25));
const visibleRecords = computed(() => preview.value?.records.slice(page.value * 25, (page.value + 1) * 25) || []);
const available = computed(() => preview.value?.records.filter(r => !r.exists).map(r => r.key) || []);

function titleKey(paper) {
  return paper.year + ':' + paper.title.normalize('NFKC').toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu, '');
}

function showPreview(parsed) {
  const urls = new Set(props.site.papers.map(p => p.url.toLowerCase()));
  const dois = new Set(props.site.papers.map(p => p.doi?.toLowerCase()).filter(Boolean));
  const titles = new Set(props.site.papers.map(titleKey));
  for (const record of parsed.records) {
    record.exists = urls.has('https://dblp.org/rec/' + record.key.toLowerCase()) ||
      (record.doi && (dois.has(record.doi.toLowerCase()) || urls.has(record.doi.toLowerCase()))) || titles.has(titleKey(record));
  }
  preview.value = parsed;
  page.value = 0;
  chosen.value = [...available.value];
}

function lookup() {
  preview.value = null;
  return props.run(async () => {
    const result = await props.api.bibliography(source.value);
    showPreview(typeof result === 'string' ? parseBibliography(result) : result);
  });
}

function upload(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  preview.value = null;
  return props.run(async () => {
    if (file.size > 8 * 1024 * 1024) throw new Error('Choose an XML file smaller than 8 MB.');
    showPreview(parseBibliography(await file.text()));
  });
}

function commitImport() {
  return props.run(async () => {
    const keys = new Set(chosen.value);
    const records = preview.value.records.filter(r => keys.has(r.key));
    const { added, skipped } = await props.api.importPapers(records, group.value);
    preview.value = null;
    chosen.value = [];
    await props.refresh();
    return 'Imported ' + added + ' publication' + (added === 1 ? '' : 's') + '. ' + skipped + ' already in the catalogue.';
  });
}
</script>
