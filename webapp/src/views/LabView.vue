<script>
import AppButton from '../components/ui/AppButton.vue';
import PublicationEntry from "../components/PublicationEntry.vue";
import { nextTick } from 'vue';
import MemberProfile from '../components/MemberProfile.vue';
import PublicationCatalogue from '../components/PublicationCatalogue.vue';
import { getSite } from '../services/api.js';

export default {
  components: { AppButton, MemberProfile, PublicationCatalogue, PublicationEntry },
  emits: ['loaded'],
  props: { view: {type: String, required: true} },
  data: () => ({site: null, error: ''}),
    computed:{
      featuredGroups(){
        return Object.entries(this.site.groups).map(([id,title])=>({id,title,papers:this.site.papers.filter(p=>p.group===id && ['paper-learning','paper-numerical','paper-control'].includes(p.id))})).filter(group=>group.papers.length);
      },
      current(){return this.site.people.filter(p=>p.current);},
      former(){return this.site.people.filter(p=>!p.current);}
    },
  methods: {
    async load() {
      this.error = '';
      try {
        this.site = await getSite();
        this.$emit('loaded', this.site);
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
      <PublicationCatalogue v-else-if="view==='publications'" :papers="site.papers" :groups="site.groups"></PublicationCatalogue>
      <template v-else>
        <teleport v-if="view==='home'" to="#featured-list">
          <section class="publication-topic" v-for="group in featuredGroups" :key="group.id"><h3>{{group.title}}</h3>
            <ol class="papers"><PublicationEntry v-for="p in group.papers" :key="p.id" :paper="p" featured /></ol>
          </section>
        </teleport>
        <div :class="view === 'home' ? 'members' : 'directory'"><MemberProfile v-for="p in current" :key="p.id" :person="p" :papers="site.papers" :compact="view==='home'"></MemberProfile></div>
        <p v-if="!current.length">No current members listed.</p>
        <template v-if="view==='people' && former.length"><h2 class="former-heading">Former members</h2>
          <div class="directory"><MemberProfile v-for="p in former" :key="p.id" :person="p" :papers="site.papers"></MemberProfile></div></template>
      </template>
</template>
