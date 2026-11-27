<template>
<p v-if="error" class="admin-error" role="alert">{{error}}</p><p v-if="notice" class="admin-notice" role="status">{{notice}}</p>
  <form v-if="!loggedIn" class="admin-form login" @submit.prevent="signIn">
    <h2>Administrator sign-in</h2><AppTextField label="Admin access key" v-model="token" type="password" required autocomplete="current-password" />
    <AppButton variant="primary" :disabled="busy" type="submit">{{ busy ? 'Signing in…' : 'Sign in' }}</AppButton>
  </form>
  <template v-else><div class="admin-tools">
    <AppButton type="button" :aria-pressed="tab==='people'" :disabled="busy" @click="switchTab('people')">People</AppButton>
    <AppButton type="button" :aria-pressed="tab==='dblp'" :disabled="busy" @click="switchTab('dblp')">DBLP import</AppButton>
    <AppButton type="button" :aria-pressed="tab==='papers'" :disabled="busy" @click="switchTab('papers')">Imported papers</AppButton>
    <AppButton v-if="token" type="button" class="sign-out" :disabled="busy" @click="signOut()">Sign out</AppButton>
  </div>

    <MemberManager v-show="tab === 'people'" :site="site" :busy="busy" :api="api" :run="run" :refresh="refresh" :error="error" />
    <DblpImport v-show="tab === 'dblp'" :site="site" :busy="busy" :api="api" :run="run" :refresh="refresh" />
    <PaperCategories v-show="tab === 'papers'" :site="site" :busy="busy" :api="api" :run="run" :refresh="refresh" />
  </template>
</template>

<script setup>
import AppButton from '../components/ui/AppButton.vue';
import AppTextField from '../components/ui/AppTextField.vue';
import { ref } from 'vue';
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

function signIn() {
  return run(async () => {
    await api.session();
    await refresh();
    loggedIn.value = true;
  });
}
</script>
