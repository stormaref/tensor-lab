<script>
import AppButton from '../components/ui/AppButton.vue';
import PublicationEntry from "../components/PublicationEntry.vue";
import { nextTick } from 'vue';
import MemberProfile from '../components/MemberProfile.vue';
import PublicationCatalogue from '../components/PublicationCatalogue.vue';
import { getSite } from '../services/api.js';

export default {
  components: { AppButton, MemberProfile, PublicationCatalogue, PublicationEntry },
  props: { view: {type: String, required: true}, memberId: String },
  data: () => ({site: null, error: ''}),
    computed:{
      person() { return this.site?.people.find(p => encodeURIComponent(p.id) === this.memberId); },
      chronologicalPapers() {
        return [...this.site.papers].sort((a, b) => (b.year || 0) - (a.year || 0));
      },
      current(){return this.site.people.filter(p=>p.current);},
      former(){return this.site.people.filter(p=>!p.current);}
    },
  methods: {
    async load() {
      this.error = '';
      try {
        this.site = await getSite();
        if (this.memberId) {
          document.title = (this.person?.name || 'Member not found') + ' · Tensor Lab';
          document.querySelector('link[rel="canonical"]').href = location.origin + location.pathname.replace(/\/$/, '');
        }
        await nextTick();
        if (location.hash) {
          const hash = location.hash.slice(1);
          // Imported paper IDs may keep percent escapes in the fragment itself.
          let target = document.getElementById(hash);
          if (!target) {
            try { target = document.getElementById(decodeURIComponent(hash)); } catch (error) {
              if (!(error instanceof URIError)) throw error;
            }
          }
          target?.scrollIntoView();
        }
      } catch {
        this.error = 'Could not load ' + (this.view === 'publications' ? 'the publications.' : 'the member directory.');
      }
    }
  },
  mounted() { this.load(); }
};
</script>

<template>
<Teleport defer v-if="view === 'home' && !site" to="#featured-list">
  <p v-if="!error" role="status">Loading publications…</p>
  <p v-else>Could not load the publications. <AppButton class="text-link plain" @click="load">Try again</AppButton></p>
</Teleport>
<div v-if="error" role="alert">{{error}} <AppButton class="text-link plain" @click="load">Try again</AppButton></div>
      <p v-else-if="!site" role="status">{{ view === 'publications' ? 'Loading publications…' : 'Loading members…' }}</p>
      <template v-else-if="memberId">
        <MemberProfile v-if="person" :person="person" :papers="site.papers" personal />
        <h1 v-else>Member not found</h1>
      </template>
      <PublicationCatalogue v-else-if="view==='publications'" :papers="chronologicalPapers"></PublicationCatalogue>
      <template v-else>
        <teleport v-if="view==='home'" to="#featured-list">
          <ol v-if="chronologicalPapers.length" class="papers recent-papers">
            <PublicationEntry v-for="paper in chronologicalPapers.slice(0, 3)" :key="paper.id" :paper="paper" featured />
          </ol>
          <p v-else>No publications yet.</p>
        </teleport>
        <div :class="view === 'home' ? 'members' : 'directory'"><MemberProfile v-for="p in current" :key="p.id" :person="p" :papers="site.papers" :compact="view==='home'"></MemberProfile></div>
        <p v-if="!current.length">No current members listed.</p>
        <template v-if="view==='people' && former.length"><h2 class="former-heading">Former members</h2>
          <div class="directory"><MemberProfile v-for="p in former" :key="p.id" :person="p" :papers="site.papers"></MemberProfile></div></template>
      </template>
</template>
