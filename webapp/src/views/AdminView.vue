<template>
<p v-if="error" class="admin-error" role="alert">{{error}}</p><p v-if="notice" class="admin-notice" role="status">{{notice}}</p>
  <p v-if="checkingSession" role="status">Opening admin panel…</p>
  <form v-else-if="!loggedIn" class="admin-form login" @submit.prevent="signIn">
    <h2>Administrator sign-in</h2><AppTextField label="Admin access key" v-model="token" type="password" required autocomplete="current-password" />
    <AppButton variant="primary" :disabled="busy" type="submit">{{ busy ? 'Signing in…' : 'Sign in' }}</AppButton>
  </form>
  <div v-else class="admin-workspace">
    <div class="admin-toolbar">
      <div class="admin-tabs" role="tablist" aria-label="Administration sections">
        <button v-for="(section, index) in sections" :key="section.id" type="button" role="tab"
          :id="'tab-' + section.id" :data-tab-id="section.id" :aria-controls="'panel-' + section.id"
          :aria-selected="tab === section.id" :tabindex="tab === section.id ? 0 : -1" :disabled="busy"
          @click="switchTab(section.id)" @keydown="navigateTabs($event, index)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="section.icon" /></svg>
          <span data-tab-label>{{ section.label }}</span>
        </button>
        <TabIndicator :active="tab" />
      </div>
      <AppButton v-if="token" type="button" class="sign-out" :disabled="busy" @click="signOut()">Sign out</AppButton>
    </div>
    <div class="admin-panel">
      <section v-for="section in sections" :key="section.id" :id="'panel-' + section.id" role="tabpanel"
        :aria-labelledby="'tab-' + section.id" :hidden="tab !== section.id" tabindex="0">
        <component :is="section.component" :site="site" :busy="busy" :api="api" :run="run" :refresh="refresh"
          v-bind="section.id === 'people' ? { error } : {}" />
      </section>
    </div>
  </div>
</template>

<script setup>
import AppButton from '../components/ui/AppButton.vue';
import AppTextField from '../components/ui/AppTextField.vue';
import TabIndicator from '../components/ui/TabIndicator.vue';
import { onMounted, ref } from 'vue';
import MemberManager from '../components/admin/MemberManager.vue';
import DblpImport from '../components/admin/DblpImport.vue';
import PaperCategories from '../components/admin/PaperCategories.vue';
import ManualPapers from '../components/admin/ManualPapers.vue';
import { createAdminApi, getSite } from '../services/api.js';

const sections = [
  { id: 'people', label: 'People', component: MemberManager, icon: 'M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m17 0v-2a4 4 0 0 0-3-3.87M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm3-4a4 4 0 0 1 0 8' },
  { id: 'dblp', label: 'DBLP import', component: DblpImport, icon: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4' },
  { id: 'papers', label: 'Imported papers', component: PaperCategories, icon: 'M7 3h13v15H7zM4 7v14h13M10 7h7m-7 4h7' },
  { id: 'manual', label: 'Manual papers', component: ManualPapers, icon: 'M13 4H4v16h16v-9m-9 1 7-7 3 3-7 7-4 1z' }
];

const token = ref('');
const loggedIn = ref(false);
const busy = ref(false);
const tab = ref('people');
const site = ref({ people: [], papers: [], groups: {} });
const notice = ref('');
const error = ref('');
const api = createAdminApi(() => token.value);
const checkingSession = ref(import.meta.env.DEV);

onMounted(async () => {
  if (!checkingSession.value) return;
  try {
    await openSession();
  } catch (e) {
    if (e.status !== 401) error.value = e.message;
  } finally {
    checkingSession.value = false;
  }
});

function switchTab(next) {
  tab.value = next;
  notice.value = error.value = '';
}

function navigateTabs(event, index) {
  const last = sections.length - 1;
  let next;
  switch (event.key) {
    case 'ArrowRight': next = (index + 1) % sections.length; break;
    case 'ArrowLeft': next = (index + last) % sections.length; break;
    case 'Home': next = 0; break;
    case 'End': next = last; break;
    default: return;
  }
  event.preventDefault();
  const id = sections[next].id;
  switchTab(id);
  document.getElementById('tab-' + id)?.focus();
}

function signOut() {
  token.value = '';
  loggedIn.value = false;
  switchTab('people');
}

async function run(action) {
  if (busy.value) return;
  busy.value = true;
  notice.value = error.value = '';
  try {
    const message = await action();
    if (typeof message === 'string') notice.value = message;
  } catch (e) {
    if (e.status === 401) signOut();
    error.value = e.message || 'Could not complete the request.';
  } finally {
    busy.value = false;
  }
}

async function refresh() {
  site.value = await getSite();
}

async function openSession() {
  await api.session();
  await refresh();
  loggedIn.value = true;
}

function signIn() {
  return run(openSession);
}
</script>
