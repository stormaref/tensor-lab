<template>
<p v-if="error" class="admin-error" role="alert">{{error}}</p><p v-if="notice" class="admin-notice" role="status">{{notice}}</p>
  <p v-if="checkingSession" role="status">Opening admin panel…</p>
  <form v-else-if="!loggedIn" class="admin-form login" @submit.prevent="signIn">
    <h2>Administrator sign-in</h2><AppTextField label="Admin access key" v-model="token" type="password" required autocomplete="current-password" />
    <AppButton variant="primary" :disabled="busy" type="submit">{{ busy ? 'Signing in…' : 'Sign in' }}</AppButton>
  </form>
  <div v-else class="admin-workspace">
    <div class="admin-tools" role="group" aria-label="Administration sections">
      <AppButton type="button" :aria-pressed="tab==='people'" :disabled="busy" @click="switchTab('people')">People</AppButton>
      <AppButton type="button" :aria-pressed="tab==='dblp'" :disabled="busy" @click="switchTab('dblp')">DBLP import</AppButton>
      <AppButton type="button" :aria-pressed="tab==='papers'" :disabled="busy" @click="switchTab('papers')">Imported papers</AppButton>
      <AppButton v-if="token" type="button" class="sign-out" :disabled="busy" @click="signOut()">Sign out</AppButton>
    </div>
    <div class="admin-panel">
      <MemberManager v-show="tab === 'people'" :site="site" :busy="busy" :api="api" :run="run" :refresh="refresh" :error="error" />
      <DblpImport v-show="tab === 'dblp'" :site="site" :busy="busy" :api="api" :run="run" :refresh="refresh" />
      <PaperCategories v-show="tab === 'papers'" :site="site" :busy="busy" :api="api" :run="run" :refresh="refresh" />
    </div>
  </div>
</template>

<script setup>
import AppButton from '../components/ui/AppButton.vue';
import AppTextField from '../components/ui/AppTextField.vue';
import { onMounted, ref } from 'vue';
import MemberManager from '../components/admin/MemberManager.vue';
import DblpImport from '../components/admin/DblpImport.vue';
import PaperCategories from '../components/admin/PaperCategories.vue';
import { createAdminApi, getSite } from '../services/api.js';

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
