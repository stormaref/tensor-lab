<script setup>
import AppTextLink from './components/ui/AppTextLink.vue';
import { defineAsyncComponent } from 'vue';
import SiteHeader from './components/layout/SiteHeader.vue';
import SiteFooter from './components/layout/SiteFooter.vue';
import PageHeading from './components/layout/PageHeading.vue';
import LabView from './views/LabView.vue';

defineProps({ page: { type: String, required: true } });
const HomeView = defineAsyncComponent(() => import('./views/HomeView.vue'));
const AdminView = defineAsyncComponent(() => import('./views/AdminView.vue'));
const headings = {
  people: {title: 'People', description: 'Researchers at Tensor Lab at Amirkabir University of Technology.'},
  publications: {title: 'Publications', description: 'Browse lab publications by research area, topic, and method.'},
  admin: {title: 'Lab administration'}
};
</script>

<template>
  <a class="skip" href="#main">Skip to content</a>
  <SiteHeader :page="page" />
  <HomeView v-if="page === 'home'" />
  <main v-else id="main" class="wrap section">
    <PageHeading v-bind="headings[page]">
      <AppTextLink v-if="page === 'publications'" href="https://dblp.org/pid/31/9367.html">Mostafa Shamsi on DBLP</AppTextLink>
    </PageHeading>
    <div v-if="page === 'admin'" id="admin-app"><AdminView /></div>
    <LabView v-else :view="page" />
  </main>
  <SiteFooter :home="page === 'home'" />
</template>
