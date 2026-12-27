<script setup>
import AppTextLink from './components/ui/AppTextLink.vue';
import SiteHeader from './components/layout/SiteHeader.vue';
import SiteFooter from './components/layout/SiteFooter.vue';
import PageHeading from './components/layout/PageHeading.vue';
import LabView from './views/LabView.vue';

defineProps({ page: { type: String, required: true }, pageView: Object });
const memberId = location.pathname.match(/^\/people\/([^/]+)\/?$/)?.[1];
const headings = {
  people: 'People',
  publications: 'Publications',
  admin: 'Lab administration'
};
</script>

<template>
  <a class="skip" href="#main">Skip to content</a>
  <SiteHeader :page="page" />
  <component v-if="page === 'home'" :is="pageView" />
  <main v-else id="main" class="wrap section">
    <AppTextLink v-if="memberId" class="back-to-directory" href="/people">← All members</AppTextLink>
    <PageHeading v-else :title="headings[page]">
      <AppTextLink v-if="page === 'publications'" href="https://dblp.org/pid/31/9367.html">Mostafa Shamsi on DBLP</AppTextLink>
    </PageHeading>
    <div v-if="page === 'admin'" id="admin-app"><component :is="pageView" /></div>
    <LabView v-else :view="page" :member-id="memberId" />
  </main>
  <SiteFooter :home="page === 'home'" />
</template>
